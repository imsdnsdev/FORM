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
 p.on('dialog',d=>d.accept());
 await p.goto(url);await shot('first');await click('next41');await shot('slots');await click('save41');
 await p.locator('.card').first().waitFor();
 await shot('home');
 assert(await p.evaluate(()=>db.logs.length===0&&db.body.height===null&&db.body.points.length===0&&!db.active&&db.plan.length===3&&chestTemplate.items.slice(0,5).every(x=>loadFor(x).kg===null)));
 console.log('Offline launch',await p.locator('#offline').innerText());
 const ok=async(fn)=>assert(await p.evaluate(fn),String(fn));
 const fits=async()=>await ok(()=>document.documentElement.scrollWidth<=window.innerWidth+1);
 await click('preview',2);await click('move4');
 const dest=await p.evaluate(()=>key(day(monday(),13)));
 await p.fill('#newDay',dest);await click('shift4');await ok(()=>week===1&&scheduleWeek(1).length===4&&scheduleWeek(0).length===2);
 await p.locator('[data-act=preview][data-x="2"]').last().click();await p.locator('dialog [data-act=start]').click();
 for(const m of [30,45,60,90]){await click('time4',m);assert(await p.evaluate(m=>len(pendingStart.plan)<=m&&pendingStart.plan.items.some(x=>catalog[x.id].group==='Пресс'),m))}
 await click('ready','regular');await click('notes4');await p.fill('#device4','Тренажёр № 2');await p.fill('#remark4','Узкий хват <тест>');await click('saveNotes4');
 await p.locator('[data-field=weight]').fill('40');await click('warm');await click('warmPick');await click('saveWarm');
 await ok(()=>db.active.ex[0].warm.length===1);
 await click('pairs4');await click('pair4',1);await click('done');await ok(()=>db.active.position===1&&db.active.restUntil===0);
 await click('eff4');await click('undo4');await ok(()=>db.active.position===0&&!db.active.ex[0].rows[0].done);
 await click('done');await p.locator('[data-field=weight]').fill('20');await click('done');await ok(()=>db.active.position===0&&db.active.restUntil>Date.now());
 await click('pairs4');await click('pair4',-1);await click('drop4');await ok(()=>db.active.ex[0].rows[1].drop);
 await click('done');await click('copy4');await p.locator('[data-field=weight]').fill('42.5');await click('done');await p.locator('[data-act=eff4][data-v=hard]').click();
 await shot('sets');await fits();await click('finish');await click('save');
 await ok(()=>db.copies.length===1&&workHistory(incline)[0].rows.length===2&&db.logs[0].ex[0].rows.length===3&&db.logs[0].ex[0].machine==='Тренажёр № 2');
 await ok(()=>loadFor(chestTemplate.items[0]).weights[1]===40);
 await p.locator('.journal4 summary').first().click();await shot('history');await click('logEdit');await p.locator('[data-log=weight]').first().fill('45');await shot('editor');await click('logSave');
 await ok(()=>recordsFor(incline).best.weight==='45'&&db.copies.length===1);
 await click('openRecords');await shot('records');await fits();await click('month4',-1);await click('month4',1);
 await click('map');await ok(()=>muscleData('Грудь').volume===4);await shot('map');await fits();
 await click('moreNav');await click('history');await p.locator('.journal4 summary').first().click();await click('logDelete');await ok(()=>db.logs.length===0&&db.copies.length===2);
 await click('moreNav');await p.locator('dialog [data-act=settings]').click();await p.locator('dialog .fold summary').click();await click('recover4',0);await p.waitForFunction(()=>db.logs.length===1);await ok(()=>recordsFor(incline).best.weight==='45');
 await click('coach');await click('coachTab','Практика');await click('weekLight','0');await ok(()=>isLightWeek(new Date()));
 await p.evaluate(()=>{gymMode=true;start(2,key(new Date()))});await click('ready','regular');await ok(()=>db.active.light&&db.active.plan.items[0].sets===2);
 await p.setViewportSize({width:320,height:698});await fits();await shot('small');
 await p.evaluate(()=>{db.active=null; db.lightWeek=null;db.moves={};db.logs=[];go('home')});
 await click('preview',2);await p.locator('dialog [data-act=start]').click();await click('ready','regular');
 await p.locator('[data-field=weight]').first().fill('40');for(let n=0;n<3;n++)await click('done');
 await ok(()=>db.active.position===1);
 await p.reload();await ok(()=>db.active.position===1&&db.active.ex[0].rows.every(t=>t.done));
 await click('start');await click('table');await fits();
 // Synthetic export from Forma 4.0. Keep it recent so the layoff rule does not affect migration.
 const fixture=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'tests/fixtures/forma-4.0.json'),'utf8'));
 const now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 Object.assign(fixture.logs[0],{started:+now-400000,ended:+now-10000,scheduled:date});
 fixture.body.points[0].date=date;
 const migrated=JSON.stringify(fixture);
 const upgradeTest=await b.newContext({...devices['iPhone 14'],offline:true});
 const up=await upgradeTest.newPage();up.on('pageerror',err=>errors.push(err.message));
 await up.addInitScript(v=>{window.formaStored=v},migrated);
 await up.goto(url);
 console.log('migrated',await up.evaluate(()=>[db.logs.length,db.body.points[0]?.kg,db.copies?.length,db.restRules[incline],loadFor(chestTemplate.items[0]).kg]));
 assert(await up.evaluate(()=>db.setupDone&&db.slots[0].day===1&&!wizard&&db.logs.length===1&&db.body.points[0].kg===78&&db.copies.length===0&&db.restRules[incline]===180&&loadFor(chestTemplate.items[0]).kg===42.5));
 const matrix=await up.evaluate(()=>{
 const x=chestTemplate.items[0],now=Date.now();
 const s=n=>({ended:now-86400000*n,ex:[{id:x.id,effort:'easy',rows:[40,45,42.5].map(k=>({weight:String(k),reps:'10',done:true,effort:'easy'}))}]});
 db.logs=[s(0),s(7)];const two=loadFor(x).weights;
 db.logs[0].ex[0].rows[1].effort='hard';const tough=loadFor(x).weights;
 db.logs[0].ex[0].machine='Б';db.logs[1].ex[0].machine='Б';const other=loadFor(x).kg;
 db.machines[x.id]='Б';const light=loadFor({...x,deload:true}).weights;
 db.logs=[s(0),s(0)];db.machines={};const one=loadFor(x).weights;
 return [two,tough,other,light,one];
 });
 assert.deepEqual(matrix,[[42.5,47.5,45],[40,42.5,42.5],null,[37.5,42.5,40],[40,45,42.5]]);
 console.log('PASS 4.0 → 4.1, mixed weights, equipment separation, same-day guard, light week');
 assert.deepEqual(errors,[]);console.log('PASS v4 schedule, durations, notes, warmup, pair, undo, drop, varying loads, history, month, map, recovery, deload, auto, reload, narrow layout');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
