'use strict'
// Offline source checks. Run with Node before syncing, including on a fresh checkout.
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const text=name=>fs.readFileSync(path.join(root,name),'utf8')
const config=JSON.parse(text('capacitor.config.json'))
const web=config.webDir
assert.equal(web,'www')
const asset=name=>{
 const location=path.resolve(root,web,name)
 assert.ok(location.startsWith(path.resolve(root,web)+path.sep),name)
 const item=fs.statSync(location)
 assert(item.isFile()&&item.size>0,'Missing web asset '+name)
 return location
}
const rootEntry=text('index.html')
assert(rootEntry.includes('content="0;url=./www/index.html"')&&rootEntry.includes('href="./www/index.html"'),'Root web entry')
assert(text('Forma.cmd').includes('www\\index.html'),'Windows entry')
const html=text(web+'/index.html')
const src=Array.from(html.matchAll(/<script\s+defer\s+src="([^"]+)"/g),m=>m[1])
const css=Array.from(html.matchAll(/<link[^>]+rel="stylesheet"\s+href="([^"]+)"/g),m=>m[1])
assert(src.includes('app.js')&&src.at(-1)==='app.js','Missing application entry')
assert(src.includes('atlas.js')&&css.includes('atlas.css'),'Missing body map')
assert(src.includes('motion.js')&&css.includes('motion.css'),'Missing motion')
for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g))asset(match[1])
const code=src.map(file=>{
 const script=fs.readFileSync(asset(file),'utf8')
 new vm.Script(script,{filename:file})
 return file==='assets/gsap.min.js'?'':script
})
new vm.Script(code.join('\n;\n'),{filename:'forma-scripts.js'})
for(const file of css){
 const styles=fs.readFileSync(asset(file),'utf8')
 for(const match of styles.matchAll(/url\(([^)]+)\)/g)){
  const name=match[1].replace(/['"]/g,'')
  if(!name.startsWith('#')&&!name.startsWith('data:'))asset(name)
 }
}
for(const file of ['assets/icon.png','assets/icon.svg','assets/word.svg','assets/plate.png'])asset(file)
const context=vm.createContext({structuredClone,document:{addEventListener(){}}})
for(const file of ['exercises.js','atlas.js'])vm.runInContext(text(web+'/'+file),context,{filename:file})
const {plan,catalog,zones,byExercise,anatomy}=vm.runInContext('({plan:initialPlan,catalog,...formaAtlas})',context)
const exercises=Object.keys(catalog)
assert.equal(exercises.length,30)
assert.equal(plan.length,3)
assert.equal(new Set(plan.map(p=>p.day)).size,3)
for(const entry of plan){
 assert(entry.items.length&&new Set(entry.items.map(x=>x.id)).size===entry.items.length)
 for(const x of entry.items)assert(catalog[x.id]&&x.sets>0&&x.min>0&&x.min<=x.max,'Invalid plan item '+x.id)
}
const files=new Set()
for(const ex of Object.values(catalog)){
 const demo=ex.demo||ex.id
 const file='assets/video/'+demo+'.mp4'
 const input=fs.readFileSync(asset(file))
 assert.equal(input.toString('ascii',4,8),'ftyp',file)
 files.add(demo)
 const relation=byExercise[ex.id]
 assert(relation?.primary.length>0,ex.id)
 const keys=[...relation.primary,...relation.secondary]
 assert(new Set(keys).size===keys.length&&keys.every(k=>Object.hasOwn(zones,k)),ex.id)
}
assert.equal(files.size,28)
assert(!fs.readdirSync(path.join(root,web),{recursive:true}).some(name=>/(?:Forma-\d{4}-\d\d-\d\d\.json$|fixture|node_modules|example\.js$)/i.test(name)),'Unexpected test data in application')
const regions=new Set(Object.values(anatomy).flatMap(side=>Object.keys(side)))
assert.equal(regions.size,48)
assert.deepEqual([...regions].sort(),Object.keys(zones).sort())
assert.match(text(web+'/app.js'),/logs:\[\],active:null/)
assert(!src.some(v=>/sample|fixtures|example|seed/.test(v)))
const pbx=text('ios/App/App.xcodeproj/project.pbxproj')
assert(pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = '+config.appId+';'),'iOS bundle identifier')
assert(pbx.includes('PrivacyInfo.xcprivacy in Resources'))
assert(text('ios/App/App/PrivacyInfo.xcprivacy').includes('CA92.1'))
assert(text('android/app/build.gradle').includes('applicationId "'+config.appId+'"'),'Android applicationId')
assert(text('android/app/src/main/AndroidManifest.xml').includes('android:exported="true"'))
assert(fs.statSync(path.join(root,'android/gradle/wrapper/gradle-wrapper.jar')).size>1000,'Gradle Wrapper')
for(const file of ['android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png','ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png']){
 const data=fs.readFileSync(path.join(root,file))
 assert.equal(data.readUInt32BE(0),0x89504e47)
 if(file.startsWith('ios/')){assert.equal(data.readUInt32BE(16),1024);assert.equal(data[25],2)}
}
if(process.argv.includes('--synced')){
 const plugins=JSON.parse(text('android/app/src/main/assets/capacitor.plugins.json'))
 const classes=JSON.parse(text('ios/App/App/capacitor.config.json')).packageClassList
 for(const name of ['App','Filesystem','Haptics','Preferences','Share']){
  assert(plugins.some(plugin=>plugin.pkg==='@capacitor/'+name.toLowerCase()),'Android plugin '+name)
  assert(classes.includes(name+'Plugin'),'iOS plugin '+name)
 }
 for(const [target,configDir] of [['android','android/app/src/main/assets'],['ios','ios/App/App']]){
  assert.equal(JSON.parse(text(configDir+'/capacitor.config.json')).appId,config.appId)
  for(const name of fs.readdirSync(path.join(root,web),{recursive:true})){
   const input=path.join(root,web,name)
   if(fs.statSync(input).isDirectory()||path.basename(name).startsWith('.'))continue
   const dest=path.join(root,configDir,'public',name)
   assert(fs.readFileSync(input).equals(fs.readFileSync(dest)),'Out of sync '+target+' '+name)
  }
  console.log(target+' ✓ веб-файлы совпадают с www')
 }
}
console.log('Forma ✓ '+plan.length+' тренировки, '+exercises.length+' упражнений, '+files.size+' видео, '+regions.size+' зон. Синтаксис скриптов и структура проектов проверены.')
