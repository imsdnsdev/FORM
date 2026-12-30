'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {Writable}=require('node:stream')
const preview=require('./preview.cjs')
const web=path.resolve(__dirname,'../www')
const script=name=>fs.readFileSync(path.join(web,name),'utf8')

// Exercise the shipped functions with an isolated store. Only the DOM bootstrap
// at the very end of app.js is omitted. No fixture is bundled into www.
function logic(){
 const element={addEventListener(){}}
 const document={...element,querySelector:()=>element}
 const store=new Map()
 const context=vm.createContext({
  structuredClone,document,window:element,
  localStorage:{getItem:key=>store.get(key),setItem:(k,v)=>store.set(k,v)}
 })
 const run=code=>vm.runInContext(code,context)
 for(const file of ['exercises.js','coach.js','gym.js','atlas.js','app.js']){
  const code=script(file)
  const entry=file==='app.js'?code.lastIndexOf('render();phone.start();'):code.length
  assert.ok(entry>0,'Missing bootstrap in '+file)
  vm.runInContext(code.slice(0,entry),context,{filename:file})
 }
 return run
}

test('A clean journal has three independent plans and a 90-second rest',()=>{
 const run=logic()
 assert.equal(run('validSplit(db.plan)'),true)
 assert.equal(run('db.logs.length'),0)
 assert.equal(run('db.active'),null)
 assert.equal(run('db.rest'),90)
 assert.equal(run('readJournal(JSON.stringify(db)).plan.length'),3)
})

test('Imported dates, references and completed rows are validated',()=>{
 const run=logic()
 run(`const workout={
  planId:3,name:'Ноги',scheduled:'2026-02-28',
  started:Date.UTC(2026,1,28,12),ended:Date.UTC(2026,1,28,13),
  ex:[{id:'squat',warm:[{weight:'20',reps:'12'}],rows:[{done:true,weight:'62,5',reps:'8'}]}]
 };db.logs=[workout]`)
 assert.equal(run('readJournal(JSON.stringify(db)).logs[0].ex[0].rows[0].weight'),'62,5')
 for(const change of [
  'data.logs[0].scheduled="2026-02-31"',
  'data.logs[0].ex[0].id="unknown"',
  'data.logs[0].ex[0].rows[0].reps="0"',
  'data.logs[0].ex[0].warm[0].weight="-1"',
  'data.plan[1].day=data.plan[0].day'
 ]){
  assert.throws(()=>run(`{const data=structuredClone(db);${change};readJournal(JSON.stringify(data))}`))
 }
 assert.equal(run('db.logs[0].ex[0].rows[0].reps'),'8')
})

test('New sets, weight ties and imported history invalidate cached results',()=>{
 const run=logic()
 run(`const addLog=(kg,reps)=>db.logs.unshift({
  planId:3,ended:Date.now(),ex:[{id:'squat',rows:[{weight:kg,reps,done:true}]}]
 })`)
 assert.equal(run(`badges()[0][2]`),0)
 run(`addLog('40','10');addLog('60','5');addLog('60','7')`)
 assert.equal(run(`bestSet('squat').reps`),'7')
 assert.equal(run('tonnage(db.logs)'),1120)
 assert.equal(run('badges()[0][2]'),3)
 run(`addLog('50','12')`)
 assert.equal(run(`lastSets('squat')[0].rows[0].weight`),'50')
 assert.equal(run(`bestSet('squat').weight`),'60')
 assert.equal(run('badges()[0][2]'),4)
 run(`db.logs=[]`)
 assert.equal(run(`bestSet('squat')`),undefined)
 assert.equal(run('badges()[0][2]'),0)
})

test('Paused sessions and warm-up rows round-trip through JSON',()=>{
 const run=logic()
 run(`const plan=structuredClone(db.plan[0]),now=Date.now()
 db.active={
  plan,started:now-600000,pausedAt:now-5000,scheduled:key(new Date()),
  ex:plan.items.map(x=>({id:x.id,rows:newRows(x),warm:[]}))
 }
 db.active.ex[0].warm=[{weight:'20',reps:'10'}]
 db.active.ex[0].rows[0].weight='37,5'
 const restored=readJournal(JSON.stringify(db)).active`)
 assert.equal(run('restored.ex[0].warm[0].reps'),'10')
 assert.equal(run('restored.ex[0].rows[0].weight'),'37,5')
 assert.equal(run('restored.pausedAt===db.active.pausedAt'),true)
})

// Exercise the same HTTP handlers as npm start, including media seeking,
// without opening any socket during an offline check.
function request(url,{method='GET',host='127.0.0.1:4173',range}={}){
 return new Promise((resolve,reject)=>{
  const chunks=[],headers={}
  const res=new Writable({write(data,encoding,done){chunks.push(Buffer.from(data));done()}})
  res.statusCode=200
  res.setHeader=(k,v)=>{headers[k.toLowerCase()]=String(v)}
  res.writeHead=status=>{res.statusCode=status}
  res.once('finish',()=>resolve({status:res.statusCode,headers,body:Buffer.concat(chunks)}))
  res.once('error',reject)
  preview.emit('request',{method,url,headers:{host,range}},res)
 })
}
test('Preview serves the offline entry and video byte ranges',async()=>{
 const root=await request('/')
 assert.equal(root.status,200)
 assert.equal(root.body.toString(),script('index.html'))
 const path='/assets/video/squat.mp4'
 const first=await request(path,{range:'bytes=0-7'})
 assert.equal(first.status,206)
 assert.equal(first.headers['content-type'],'video/mp4')
 assert.equal(first.body.toString('ascii',4),'ftyp')
 const head=await request(path,{method:'HEAD'})
 assert.equal(head.body.length,0)
 const size=Number(head.headers['content-length'])
 assert.equal(first.headers['content-range'],'bytes 0-7/'+size)
 assert.equal((await request(path,{range:'bytes='+size+'-'})).status,416)
 assert.equal((await request(path,{range:'bytes=-7'})).body.length,7)
 assert.equal((await request('/',{method:'POST'})).status,405)
 assert.equal((await request('/',{host:'example.com'})).status,403)
 assert.equal((await request('/package.json')).status,404)
})
