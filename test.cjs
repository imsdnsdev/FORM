const {webkit,chromium,devices}=require('playwright-core'),assert=require('node:assert/strict');
const which=process.argv[2]||'webkit';
(async()=>{
 const b=await (which==='webkit'?webkit.launch({headless:true}):chromium.launch({channel:'msedge',headless:true}));
 try{
 const c=await b.newContext({...devices['iPhone 14'],viewport:{width:390,height:844},deviceScaleFactor:1,locale:'ru-RU'});
 const p=await c.newPage(),errors=[];
 p.setDefaultTimeout(5200);p.on('pageerror',err=>{errors.push(err.message);console.log(String(err))});p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,200))});
 const click=(a,x)=>p.locator('[data-act="'+a+'"]'+(x!==undefined?'[data-x="'+x+'"]':'')).filter({visible:true}).first().click();
 const shot=async n=>{
  await p.evaluate(()=>document.fonts.ready);
  const bytes=await p.screenshot();
  if(process.env.FORMA_SCREENSHOTS){
   const fs=require('node:fs'),path=require('node:path');
   fs.mkdirSync(process.env.FORMA_SCREENSHOTS,{recursive:true});
   fs.writeFileSync(path.join(process.env.FORMA_SCREENSHOTS,'ios-'+which+n+'.png'),bytes);
  }
 };
 await c.setOffline(true);
 const url=require("node:url").pathToFileURL(require("node:path").resolve("Payload/Forma.app/www/index.html")).href;
 await p.addInitScript(()=>{window.webkit={messageHandlers:{saveJournal:{postMessage:v=>window.testJournal=v},exportJournal:{postMessage:v=>window.exportData=v}}}});
 let accept=true;p.on('dialog',d=>accept?d.accept():d.dismiss());
 await p.goto(url);
 const ok=async(fn)=>assert(await p.evaluate(fn),String(fn));
 await click('preset41','');
 await ok(()=>wizard.slots.length===0&&document.querySelector('[data-act=next41]').disabled);
 await click('preset41','135');await click('day41',0);await click('next41');
 await p.locator('[data-slot41="3"]').selectOption('2');
 await p.locator('[data-time41="1"]').fill('19:30');await shot('edited');
 await click('back41');await click('next41');await click('save41');await p.reload();
 await ok(()=>db.setupDone&&!wizard&&scheduleWeek(0).length===4&&db.slots[1].time==='19:30'&&db.slots[3].id===2);
 await p.locator('main [data-act="schedule41"]').click();
 await click('preset41','246');await click('cancelSetup');await ok(()=>db.slots.length===4);
 await p.locator('main [data-act="schedule41"]').click();
 await click('day41',0);await click('next41');await click('save41');
 await ok(()=>db.slots.map(t=>t.day).join('')==='135'&&scheduleWeek(0).length===3);

 await p.locator('.card').first().waitFor();
 await shot('home');
 assert(await p.evaluate(()=>db.logs.length===0&&db.body.height===null&&db.body.points.length===0&&!db.active&&db.plan.length===3&&chestTemplate.items.slice(0,5).every(x=>loadFor(x).kg===null)));
 console.log('Offline launch',await p.locator('#offline').innerText());
 await click('preview',2);await shot('day');await p.locator('dialog [data-act="start"]').click();
 await shot('ready');await click('ready','regular');await shot('gym');
 assert.equal(await p.locator('[data-field=weight]').first().inputValue(),'');
 await p.locator('[data-field=weight]').first().fill('37.5');await p.locator('[data-field=reps]').first().fill('8');await click('done');assert.equal(await p.locator('#restSelect').inputValue(),'150');
 await click('skipRest');await click('finish');await click('save');await p.locator('.summary41 .reason41 summary').first().click();await shot('summary');
 await click('coach');await click('coachTab','Практика');await shot('coach');
 await click('map');await click('progress');await click('moreNav');await click('profile');await click('measure');await p.fill('#mass','77.8');await click('saveMeasure');
 await click('moreNav');await p.locator('dialog [data-act=settings]').click();await p.locator('dialog [data-act=export]').click();await p.waitForFunction(()=>window.exportData);assert(await p.evaluate(()=>JSON.parse(exportData).logs.length===1));await p.evaluate(()=>document.querySelector('dialog').close());await p.locator('nav [data-act=home]').click();await click('start');await click('ready','light');
 assert(await p.evaluate(()=>db.active.light&&db.active.plan.items[0].sets===2));
 const result=await p.evaluate(()=>{
 const stamp=Date.now(),x=chestTemplate.items[0];
 function sample(days,rep='10',effort='easy'){return {ended:stamp-days*86400000,ex:[{id:x.id,effort,rows:Array(3).fill({weight:'40',reps:rep})}]}}
 const old=db.logs;
 const data=[[sample(0),sample(1)],[sample(0),sample(0)],[sample(15)],[sample(32)],[sample(0,'5')],[sample(0,'8','limit')],[sample(0,'8','ok'),sample(1,'8','ok'),sample(2,'8','ok')]].map(logs=>{db.logs=logs;return loadFor(x).kg});
 db.logs=old;return data;
 });
 console.log('progression',result);assert.deepEqual(result,[42.5,40,37.5,null,37.5,40,40]);

 const saved=await p.evaluate(()=>window.testJournal);
 assert(saved);
 const c2=await b.newContext({...devices['iPhone 14'],offline:true});
 const q=await c2.newPage();
 q.on('pageerror',err=>errors.push(err.message));
 await q.addInitScript("window.formaStored = new TextDecoder().decode(Uint8Array.from(atob('"+Buffer.from(saved).toString('base64')+"'),v=>v.charCodeAt(0)));");
 await q.goto(url);assert(await q.evaluate(()=>db.body.points.length===1&&db.active.light&&db.logs.length===1));
 assert(await q.evaluate(()=>db.logs[0].ex[0].rows[0].weight==='37.5'));
 await click('moreNav');await click('reset41');await shot('reset');
 accept=false;await click('wipe41');await ok(()=>db.logs.length===1&&db.active&&db.copies.length===1);accept=true;
 await click('clearJournal');
 assert(await p.evaluate(()=>{let d=JSON.parse(window.testJournal);return !d.active&&d.logs.length===0&&d.body.points.length===0&&d.plan.length===3&&loadFor(chestTemplate.items[0]).kg===null}));
 await p.reload();assert(await p.evaluate(()=>db.logs.length===0&&db.body.points.length===0&&!db.active));
 console.log('PASS blank profile, split, manual load, reset, reload');
 await ok(()=>db.slots[1].time==='19:30'&&db.copies.length===0&&!wizard);
 await p.evaluate(()=>{db.plan[0].name='TEST';db.moves={'1_2030-01-01':'2030-01-02'};db.machines[incline]='A';db.increments[incline]=5;db.likes[incline]=-1;persist()});
 await click('moreNav');await click('settings');await click('reset41');await click('wipe41');await ok(()=>!db.setupDone&&wizard&&db.plan[0].name!=='TEST'&&!Object.keys(db.moves).length&&!Object.keys(db.likes).length&&!Object.keys(db.machines).length&&db.slots.map(t=>t.day).join('')==='246');
 await p.reload();await ok(()=>!!wizard&&!db.logs.length&&!db.active&&db.copies.length===0);
 await p.setViewportSize({width:320,height:680});await shot('tiny');await ok(()=>document.documentElement.scrollWidth<=321);
 await click('next41');await click('save41');await p.reload();await ok(()=>!wizard&&!db.active&&db.setupDone);
 const checks=await p.evaluate(()=>{
 const x=chestTemplate.items[0],now=Date.now();const set=(ago,reps,effort='easy',light=false)=>({ended:now-ago*86400000,light,ex:[{id:x.id,effort,rows:reps.map(r=>({weight:'40',reps:String(r)}))}]});
 const test=(...logs)=>{db.logs=logs;let r=loadFor(x);return [r.kg,r.goals,r.stage]};
 const ready=set(0,[10,10,10]);
 return [test(set(0,[9,8,7])),test(ready),test(ready,set(7,[10,10,10])),test(set(0,[10,10,10],'limit'),ready),test(set(0,[10,10,10],'easy',true),set(7,[10,10,10])),test(set(0,[10,10,10],'')),test(set(0,[10,10])),test(set(0,[6,6,5]),set(7,[6,6,5]))]});
 assert.deepEqual(checks,[[40,[9,8,8],0],[40,[10,10,10],1],[42.5,[6,6,6],2],[40,[10,10,10],0],[40,[10,10,10],0],[40,[10,10,10],0],[40,[10,10,6],0],[37.5,[6,6,6],0]]);
 const broken=await (await b.newContext({...devices['iPhone 14'],offline:true})).newPage();
 await broken.addInitScript(()=>window.formaStored='{"plan":null}');broken.on('dialog',d=>d.accept());
 await broken.goto(url);await broken.locator('[data-act=wipe41]').click();await broken.reload();assert(await broken.evaluate(()=>!readError&&!!wizard));
 console.log('PASS new user; custom week and time; cancel; soft and full reset; damaged state; 8 progression cases');
 assert.equal(errors.length,0);
 console.log('PASS offline save, export, recovery with simulated native bridge');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
