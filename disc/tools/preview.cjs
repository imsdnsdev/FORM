'use strict'
// A local, read-only preview of exactly the web directory that Capacitor copies.
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const root=fs.realpathSync(path.resolve(__dirname,'../www'))
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'}
function handle(req,res){
 const fail=code=>{res.writeHead(code);res.end()}
 if(!['GET','HEAD'].includes(req.method))return fail(405)
 if(!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(req.headers.host||''))return fail(403)
 let file,stat
 try{
  const request=decodeURIComponent(new URL(req.url,'http://127.0.0.1/').pathname)
  if(request.includes('\\')||request.split('/').some(s=>s.startsWith('.')))return fail(403)
  const relative=request==='/'?'index.html':request.substring(1)
  file=fs.realpathSync(path.resolve(root,relative))
  if(!file.startsWith(root+path.sep))return fail(403)
  stat=fs.statSync(file)
  if(!stat.isFile())return fail(404)
 }catch{return fail(404)}
 const type=types[path.extname(file).toLowerCase()]
 if(!type)return fail(404)
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type',type)
 res.setHeader('Accept-Ranges','bytes')
 const range=req.headers.range
 const size=stat.size
 let start=0,end=size-1
 if(range){
  const pair=range.match(/^bytes=(\d*)-(\d*)$/)
  if(pair&&(pair[1]||pair[2])){
   if(pair[1]){
    start=Number(pair[1])
    if(pair[2])end=Math.min(end,Number(pair[2]))
   }else start=Math.max(0,size-Number(pair[2]))
  }else start=size
  if(start>=size||start>end){res.setHeader('Content-Range','bytes */'+size);return fail(416)}
  res.statusCode=206
  res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 }
 res.setHeader('Content-Length',String(end-start+1))
 if(req.method==='HEAD'||!size)return res.end()
 fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
}
const server=http.createServer(handle)
if(require.main===module){
 const port=Number(process.env.PORT??4173)
 server.once('error',e=>{
  console.error(e.code==='EADDRINUSE'?'Порт занят. Выбери другой порт в переменной PORT.':e.message)
  process.exitCode=1
 })
 server.listen(port,'127.0.0.1',()=>console.log('Forma  http://127.0.0.1:'+server.address().port+'/'))
}
module.exports=server
