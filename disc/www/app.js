'use strict';
const $ = s=>document.querySelector(s);
const main=$('#main'), dlg=$('#dialog');
const icons={
 map:'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M3 9l6 1h6l6-1m-12 1 1 5-2 7m7-12-1 5 2 7m-6-7h4',
 award:'M19 8a7 7 0 1 1-14 0 7 7 0 0 1 14 0M8 14l-2 8 6-3 6 3-2-8M10 8l1.5 1.5 3-3',
 profile:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2',
 coach:'M10 3c1 6 2 7 8 8-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-8zm9-1v6m-3-3h6m-2 11v5m-2.5-2.5h5',
 swap:'M4 7h16l-4-4M20 17H4l4 4',
 home:'M4 3h6v7H3V3zm10 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
 dumb:'M6 4v16M3 7v10M1 12h2m3 0h12m0-8v16m3-13v10m0-5h2',
 history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
 progress:'M3 20V4m0 16h18M7 15l4-5 4 2 6-7m-5 0h5v5',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18',
 time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 settings:'M10 2h4l.7 2.4 2.3 1.3 2.5-.5 2 3.5-1.8 1.9v2.8l1.8 1.9-2 3.5-2.5-.5-2.3 1.3L14 22h-4l-.7-2.4L7 18.3l-2.5.5-2-3.5 1.8-1.9v-2.8L2.5 8.7l2-3.5 2.5.5 2.3-1.3zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 edit:'M4 16 16.5 3.5a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1zm10-10 4 4',
 play:'M6 4q0-2 2-1l13 8q1.5 1 0 2L8 21q-2 1-2-1z',
 left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',arrow:'M4 12h16m-7-7 7 7-7 7',
 back:'M20 12H4m7-7-7 7 7 7',close:'M6 6l12 12M6 18 18 6',check:'M4 12l5 5L20 6',
 plus:'M4 12h16M12 4v16',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',
 sliders:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0m-5 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0m-5 0h.01'
};
const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(a,ic,title,x='',cls='square')=>`<button class="${cls}" data-act="${a}" data-x="${x}" title="${title}" aria-label="${title}">${icon(ic,18)}</button>`;
const dayNames=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const day=(date,n)=>new Date(date.getFullYear(),date.getMonth(),date.getDate()+n,12);
const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const fmt=(d,long=true)=>d.toLocaleDateString('ru',{month:long?'long':'short',day:'numeric'}).replace('.','');
const monday=(d=new Date())=>day(d,-((d.getDay()+6)%7));
const scheduled=(p,w=0)=>day(monday(),w*7+(p.day+6)%7);
const count=(n,forms=['упражнение','упражнения','упражнений'])=>n+' '+forms[n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2];
const len=p=>5*Math.round((8+p.items.reduce((t,i)=>t+i.sets*(i.min<9?4:2.5),0))/5);
const storageKey='forma.disc.v1';let journalChanged=false,lastRevision=0;
let db={plan:structuredClone(initialPlan),logs:[],active:null}, memoryOnly=false;
let page='home',week=0,draft,selected=0,group='Все',query='',metric='',toastTimer;
function notify(msg){
 if(dlg.open){
  dlg.querySelector('.modalError')?.remove();
  const alert=document.createElement('p');
  alert.className='modalError';alert.role='alert';alert.textContent=msg;dlg.append(alert);
  return;
 }
 $('#toast').textContent=msg; $('#toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',3200)}
function persist(){
 // A native snapshot can be newer after a quota failure in the web view.
 lastRevision=Math.max(Date.now(),lastRevision+1);
 db.revision=lastRevision;
 const json=JSON.stringify(db);journalChanged=true;phone.mirror(storageKey,json);
 try {localStorage.setItem(storageKey,json);memoryOnly=false}
 catch{memoryOnly=true;notify('Не удалось сохранить данные. Сделай копию в настройках.')}
 warning();
}
function warning(){
 $('#warning')?.remove();
 if(memoryOnly)main.insertAdjacentHTML('afterbegin','<p id="warning">Хранилище недоступно. Перед закрытием выгрузи копию в настройках.</p>');
}
function modal(html,wide=false){
 const prior=formaMotion.snapshot();
 delete dlg.dataset.paused;dlg.className=wide?'wide':'';
 dlg.innerHTML=btn('close','close','Закрыть','','square closer')+html;
 dlg.querySelectorAll('button[data-act="tab"]').forEach(el=>el.setAttribute('aria-pressed',el.classList.contains('chosen')));
 formaControls.bind(dlg);
 const first=dlg.querySelector('h2');
 if(first){first.id='dialog-title';dlg.setAttribute('aria-labelledby',first.id)}
 else dlg.removeAttribute('aria-labelledby');
 if(!dlg.open)dlg.showModal();
 else dlg.querySelector('.closer')?.focus({preventScroll:true});
 dlg.scrollTop=0;
 formaMotion.play(prior,true);
}
dlg.addEventListener('close',()=>{if(!dlg.open){if(dlg.dataset.paused==='true'&&page==='session')resumeWorkout();delete dlg.dataset.paused;dlg.innerHTML=''}});
dlg.addEventListener('cancel',e=>{e.preventDefault();formaMotion.close()});
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)formaMotion.close()}});
const logged=(p,d)=>db.logs.some(l=>l.planId===p.id&&(l.scheduled===key(d)||(l.oneOff&&key(monday(new Date(l.ended)))===key(monday(d)))));
function upcoming(from=new Date()){
 for(let n=0;n<28;n++){
  let d=day(from,n),p=db.plan.find(x=>x.day===d.getDay());
  if(p&&!logged(p,d))return {p,d};
 }
 const p=db.plan[0];return {p,d:scheduled(p,4)};
}
const sections=[['home','home','Мой план'],['coach','coach','Тренер'],['map','map','Карта мышц'],['library','dumb','Упражнения'],['history','history','История'],['progress','progress','Статистика'],['profile','profile','Профиль']];
function render(){
 journalMore?.disconnect()
 const prior=formaMotion.snapshot();
 const focus=document.activeElement,token=focus?.dataset.act,extra=focus?.dataset.x;
 chromeUI();
 main.innerHTML=({home:homeScreen,library,history:historyPage,progress:stats,session,profile,coach:center,map:bodyMap})[page]();warning();tick();
 if(!dlg.open&&focus?.tagName==='SELECT'&&focus.id&&document.getElementById(focus.id))document.getElementById(focus.id).focus({preventScroll:true});
 if(!dlg.open&&token&&focus&&!focus.isConnected){
  const found=Array.from(document.querySelectorAll('button[data-act]')).find(el=>el.offsetWidth&&el.dataset.act===token&&el.dataset.x===extra&&el.dataset.j===focus.dataset.j&&el.dataset.k===focus.dataset.k&&el.dataset.n===focus.dataset.n);
  if(token==='done'&&page==='session'&&gymMode&&focus.classList.contains('large'))main.querySelector('.large')?.focus({preventScroll:true});
  else if(found) found.focus({preventScroll:true});
 }
 afterRender();
 const more=main.querySelector('.journalMore');if(more)journalMore?.observe(more)
 formaMotion.play(prior);
}
function go(where){if(where==='home'){pickedDate='';week=0}if(where==='coach'){if(!db.plan.some(p=>p.id===coachId))coachId=upcoming().p.id;proposal=null;reply='';temporary=null;coachTab='Подбор'}if(where==='progress'&&page!=='progress'&&statTab!=='По упражнениям')statTab='Обзор';page=where;dlg.close();render();window.scrollTo(0,0);main.focus({preventScroll:true})}
const meta=p=>`<span>${icon('dumb',17)}${count(p.items.length)}</span><span>${icon('time',16)}~${len(p)} мин</span>`;
const planById=id=>db.plan.find(p=>p.id===Number(id));
const target=x=>x.min===x.max?`${x.sets} × ${x.min}`:`${x.sets} × ${x.min}–${x.max}`;
function preview(id,date){
 const p=db.active?.plan.id===+id&&db.active.scheduled===date?db.active.plan:planById(id);
 const entry=db.logs.find(l=>l.planId===+id&&(l.scheduled===date||(l.oneOff&&key(monday(new Date(l.ended)))===key(monday(new Date(date+'T12:00'))))));
 modal(`<div class="previewArt">${formaFigure(motif(p))}</div><div class="eyebrow">${dayNames[p.day]} · ${fmt(new Date(date+'T12:00'))}</div><h2>${esc(p.name)}</h2>
 <div class="meta">${meta(p)}</div>${entry?`<button class="loggedSummary" data-act="daily" data-x="${key(new Date(entry.ended))}">${icon('check',16)} Выполнено · ${setCount(setsOf([entry]).length)} ${icon('right',16)}</button>`:''}${alternative(p,date)}<div class="list">${p.items.map((x,i)=>`<button class="exercise" data-act="tech" data-x="${x.id}" data-return="${id}" data-date="${date}"><small>${i+1}</small><b>${catalog[x.id].name}<small>${loadFor(x).label}</small></b><span>${target(x)}</span>${icon('play',14)}</button>`).join('')}</div>
 <div class="previewBottom">${workoutActions(p,new Date(date+'T12:00'),db.active?.plan.id===+id)}<button class="link" data-act="edit" data-x="${id}">${icon('edit',16)} Изменить план</button></div>`);
}
function technique(id,back,date){
 const e=catalog[id];
 modal(`${back?`<button class="link" data-act="preview" data-x="${back}" data-date="${date}">${icon('back',17)} К тренировке</button>`:''}
 <h2>${e.name}</h2><p>${e.group} · ${e.gear}</p>
 <div class="guide"><div><video controls ${prefersLessMotion()?'':'autoplay'} muted loop playsinline src="assets/video/${e.demo||id}.mp4"></video>
 <a href="https://www.strengthlog.com/${e.demo||id}/" target="_blank" rel="noopener noreferrer">Демонстрация · StrengthLog ↗</a></div>
 <div>${['Подготовка','Движение','На что обратить внимание'].map((t,i)=>`<b>${t}</b><p>${[e.setup,e.move,e.tip][i]}</p>`).join('')}</div></div>${formaAtlas.exerciseStrip(id)}`,true);
}
function library(){
 const groups=['Все',...new Set(movements.map(m=>m[2]))];
 return `<header><h1>Упражнения</h1><button data-act="map" class="outline">${icon('map',17)}Карта мышц</button></header>
 <label class="search">${icon('search')}<input type="search" placeholder="Название или оборудование" value="${esc(query)}" aria-label="Найти упражнение"></label>
 <div class="musclePicker" role="group" aria-label="Фильтр по группе мышц">${groups.map(g=>`<button data-act="group" data-x="${g}" aria-pressed="${group===g}">${libraryStamp(g)}<span>${g}</span></button>`).join('')}</div>
 <div id="results">${results()}</div>`;
}
const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim();
function results(){
 const found=Object.values(catalog).filter(e=>(group==='Все'||e.group===group)&&normalize(e.name+' '+e.gear+' '+e.group).includes(normalize(query)));
 if(!found.length)return `<section class="panel empty"><h3>Ничего не найдено</h3><p>Попробуй другую группу или название.</p><button class="outline" data-act="resetFilter">Сбросить фильтры</button></section>`;
 const grouped=new Map();
 found.forEach(e=>{if(!grouped.has(e.group))grouped.set(e.group,[]);grouped.get(e.group).push(e)});
 return `<div class="catalogNote"><b role="status">${count(found.length)}</b><span>Видео и техника</span></div>
 <div class="catalogGroups">${[...grouped].map(([g,items])=>`<section class="exerciseCategory"><h2>${g}</h2><div class="list">${items.map(e=>`<button class="exercise" data-act="tech" data-x="${e.id}" aria-description="Видео и техника"><b>${e.name} <small>${e.gear}</small></b><span class="round">${icon('play',15)}</span></button>`).join('')}</div></section>`).join('')}</div>`;
}
function start(id,date,temporaryPlan){
 if(db.active){
  if(temporaryPlan||(id&&db.active.plan.id!==+id)||(date&&date!==db.active.scheduled)){
   modal(`<h2>Есть начатая тренировка</h2><p>${esc(db.active.plan.name)}. Заверши её или отмени перед началом другой.</p><button class="primary" data-act="gymStart">Продолжить</button>`);return;
  }
 }else{
  const next=upcoming(),plan=structuredClone(temporaryPlan||(id?planById(id):next.p));
  if(temporaryPlan)plan.day=new Date().getDay();
  db.active={plan,oneOff:!!temporaryPlan,scheduled:date||key(next.d),started:Date.now(),position:0,restUntil:0,ex:plan.items.map(x=>({id:x.id,rows:newRows(x),warm:[]}))};
  persist();
 }
 resumeWorkout();go('session');
}
const tableRow=(x,i,r,j)=>`<div data-key="${x.id}-${j}" class="set ${r.done?'complete':''}"><span>${j+1}</span>${['weight','reps'].map(k=>`<input data-i="${i}" data-j="${j}" data-field="${k}" aria-label="${k==='weight'?'Вес':'Повторы'} подход ${j+1}" inputmode="${k==='weight'?'decimal':'numeric'}" maxlength="8" placeholder="—" value="${esc(r[k]).replace('.',',')}" ${r.done?'disabled':''}>`).join('')}<button class="square" data-act="done" data-x="${i}" data-j="${j}" aria-label="Подход ${j+1} выполнен" aria-pressed="${r.done}">${icon('check')}</button></div>`;
function tableTotal(workout){
 let done=0,total=0
 for(const x of workout.ex)for(const r of x.rows){total++;if(r.done)done++}
 return 'Завершить · '+done+' / '+total
}
// Mutate the one set in place. Other rows retain focus, scroll and running animations.
function presentSet(i,j,insert=false){
 const a=db.active,x=a.ex[i],r=x.rows[j]
 const more=main.querySelector('[data-act=more][data-x="'+i+'"]')
 const footer=main.querySelector('.sticky [data-act=finish]')
 if(!more||!footer){render();return}
 if(insert){
  more.insertAdjacentHTML('beforebegin',tableRow(x,i,r,j))
  formaMotion.insertRow(more.previousElementSibling,more)
 }else{
  const check=main.querySelector('.set [data-act=done][data-x="'+i+'"][data-j="'+j+'"]')
  if(!check){render();return}
  const row=check.closest('.set')
  for(const field of row.querySelectorAll('input')){
   field.disabled=r.done
   field.value=String(r[field.dataset.field]).replace('.',',')
   field.removeAttribute('aria-invalid')
  }
  if(r.done)for(const field of more.parentElement.querySelectorAll('input[data-field=weight]:enabled')){
    const next=+field.dataset.j
    if(next>j&&!field.value&&x.rows[next].weight)field.value=String(x.rows[next].weight).replace('.',',')
  }
  check.setAttribute('aria-pressed',String(r.done))
  row.classList.toggle('complete',r.done)
  formaMotion.markRow(row)
 }
 footer.textContent=tableTotal(a)
}
function session(){
 if(gymMode)return gym();
 const a=db.active;
 return `<button data-act="home" class="link">${icon('back',17)} Мой план</button><header><h1>${esc(a.plan.name)}</h1><div class="actions"><span class="elapsedWindow"><b id="timer"></b></span><button class="outline" data-act="gym">${icon('dumb',17)}В зале</button></div></header>
 <details class="sessionHelp"><summary>Как записывать подходы</summary><p>Перед рабочими подходами разомнись. Введи фактический вес. Для штанги указывай вес с грифом, для гантелей — одной гантели, в Хаммере — на одну сторону, для собственного веса ставь 0. Отмечай выполненные подходы галочкой.</p></details>
 <div class="stack">${a.ex.map((x,i)=>`<section class="panel"><div class="row"><h3>${i+1}. ${catalog[x.id].name}</h3><button data-act="tech" data-x="${x.id}" class="link">${icon('play',14)} Техника</button></div><p>${catalog[x.id].group} · План ${target(a.plan.items[i])}</p>${smartInfo(a.plan.items[i])}${advice(a.plan.items[i],i)}
 <div class="set labels"><span>Подход</span><span>Вес, кг</span><span>Повторы</span><span></span></div>
 ${x.rows.map((r,j)=>tableRow(x,i,r,j)).join('')}
 <button class="link" data-act="more" data-x="${i}">${icon('plus',15)} Подход</button>${effortPicker(x,i)}</section>`).join('')}</div>
 <div class="row sticky"><button class="link" data-act="discard">Отменить</button><button class="primary" data-act="finish">${tableTotal(a)}</button></div>`;
}
const number=v=>Number(String(v).replace(',','.'));
const validRow=r=>/^\d{1,4}([.,]\d{1,3})?$/.test(r.weight)&&/^\d{1,3}$/.test(r.reps)&&number(r.reps)>0;
let clockTask=0
// Absolute end times keep the display correct after a background pause. No idle polling.
function tick(){
 clearTimeout(clockTask);clockTask=0
 const a=db.active
 if(!a||document.hidden)return
 if(a.restUntil||a.frozen)restTick()
 // A completed rest can already have replaced this view and scheduled a new tick.
 if(clockTask||a!==db.active)return
 const timer=$('#timer')
 if(timer){
  const secs=sessionElapsed(a)
  const parts=secs>=3600?[Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60]:[Math.floor(secs/60),secs%60]
  formaControls.clock(timer,parts.map(v=>String(v).padStart(2,'0')).join(':'))
 }
 let wait=Infinity
 if(timer&&!a.pausedAt)wait=1000-(Math.max(0,Date.now()-a.started-(a.pauseMs||0))%1000)
 if(a.restUntil&&!a.frozen){
  const left=a.restUntil-Date.now()
  wait=Math.min(wait,left,$('#restClock')?250:Infinity)
 }
 if(Number.isFinite(wait))clockTask=setTimeout(tick,Math.max(16,wait))
}
document.addEventListener('visibilitychange',tick)
window.addEventListener('pageshow',tick)
 function toggle(i,j){
 const rows=db.active.ex[i].rows,r=rows[j];
 if(!r.done&&!validRow(r)){
  const field=!validRow({weight:r.weight,reps:'1'})?'weight':'reps';
  const input=main.querySelector(`input[data-i="${i}"][data-j="${j}"][data-field="${field}"]`);
  input?.setAttribute('aria-invalid','true');
  input?.focus();
  notify('Введи вес в кг (можно 0) и целое число повторов от 1 до 999');return}
 r.done=!r.done;
 db.active.position=i;
 if(gymMode){
  if(r.done&&db.rest&&db.active.ex.some(e=>e.rows.some(t=>!t.done)))runRest(db.rest,[i,j]);else clearRest();
 }
 if(r.done)for(const after of rows.slice(+j+1))if(!after.done&&!after.weight)after.weight=r.weight;
 persist();
 if(gymMode){render();window.scrollTo(0,0)}else presentSet(i,j);
 if(r.done)phone.pulse('success');
}
function finish(save=false){
 const a=db.active,ex=a.ex.map(x=>({...x,rows:x.rows.filter(r=>r.done)})).filter(x=>x.rows.length);
 if(!ex.length)return notify('Сначала отметь хотя бы один выполненный подход');
 if(!save)return modal(`<h2>Завершить тренировку?</h2><p>В историю попадут только отмеченные подходы. Выполнено ${ex.flatMap(x=>x.rows).length} из ${a.ex.flatMap(x=>x.rows).length}.</p><button class="primary" data-act="save">Сохранить в историю</button>`);
 const before=badges().filter(b=>b[2]>=b[3]).length;
 if(a.pausedAt)resumeWorkout();db.logs.unshift({pauseMs:a.pauseMs||0,oneOff:!!a.oneOff,name:a.plan.name,planId:a.plan.id,scheduled:a.scheduled,started:a.started,ended:Date.now(),ex});
 db.active=null;gymMode=false;persist();go('history');showSummary(db.logs[0]);
 const won=badges().filter(b=>b[2]>=b[3]).length-before;
 if(won)dlg.querySelector('.resultStats')?.insertAdjacentHTML('afterend',`<button class="outline" data-act="progress">Новых достижений · ${won}</button>`);
}
const logDate=new Intl.DateTimeFormat('ru',{day:'numeric',month:'short',year:'numeric'});
const dateLabel=l=>logDate.format(l.ended);
const empty=()=>`<section class="panel empty">${icon('history',38)}<h2>Здесь появятся твои результаты</h2><p>Заверши первую тренировку и сохрани отмеченные подходы.</p><button class="primary" data-act="home">К плану</button></section>`;
const journalChunk=18
const journalMore=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
 for(const item of entries){
  if(!item.isIntersecting||!item.target.isConnected)continue
  if(page==='history')appendJournal(item.target)
  if(page==='progress')appendRecords(item.target)
 }
},{rootMargin:'650px 0px'})
function historyPage(){
 const heading=`<header><h1>История</h1><button class="outline" data-act="progress">${icon('graph',16)} Статистика</button></header>`
 return heading+(db.logs.length?journalRange(0):empty())
}
function journalRange(from){
 const to=Math.min(from+journalChunk,db.logs.length)
 let lastWeek=from?key(monday(new Date(db.logs[from-1].ended))):''
 const entries=db.logs.slice(from,to).map((l,k)=>{
  const date=new Date(l.ended),weekStart=monday(date)
  const title=lastWeek===key(weekStart)?'':`<h2 class="journalHeading">${fmt(weekStart,false)} – ${fmt(day(weekStart,6),false)} ${day(weekStart,6).getFullYear()}</h2>`
  lastWeek=key(weekStart)
  return title+`<details class="panel journal" data-log="${from+k}">
  <summary><span class="tileArt">${formaFigure(motif({items:l.ex}))}</span><span class="journalMeta"><small>${compactDay[date.getDay()]}, ${fmt(date)}</small>
  <b>${esc(l.name)}</b><small>${count(l.ex.length)} · ${fmtVolume(tonnage([l]))} · ${Math.max(1,Math.round((l.ended-l.started-(l.pauseMs||0))/60000))} мин</small></span>${icon('down',18)}</summary>
  <div class="journalList"></div></details>`
 }).join('')
 return entries+(to<db.logs.length?`<button class="outline journalMore" data-act="journalMore" data-x="${to}">Показать ещё ${icon('down',15)}</button>`:'')
}
function appendJournal(button){
 if(!button?.isConnected||page!=='history')return
 journalMore?.unobserve(button)
 const from=+button.dataset.x,focused=document.activeElement===button
 button.insertAdjacentHTML('beforebegin',journalRange(from));button.remove()
 const next=main.querySelector('.journalMore')
 if(next)journalMore?.observe(next)
 if(focused)main.querySelector('[data-log="'+from+'"] summary')?.focus({preventScroll:true})
}
function fillJournal(node){
 if(!node||!node.isConnected)return
 const list=node.querySelector('.journalList'),l=db.logs[+node.dataset.log]
 if(!l||!list||list.childElementCount)return
 list.innerHTML=l.ex.map(x=>`<div class="journalEntry"><b>${catalog[x.id].name}</b>
  ${x.warm?.length?`<small>Разминка · ${describeSets({rows:x.warm})}</small>`:''}
  <span>${x.rows.map(r=>`<span>${asKg(number(r.weight))} кг × ${esc(r.reps)}</span>`).join('')}</span></div>`).join('')
}
main.addEventListener('click',e=>{
 const row=e.target.closest('.journal>summary')
 if(row)fillJournal(row.parentElement)
})
main.addEventListener('toggle',e=>{
 if(e.target.matches('details.journal[open]'))fillJournal(e.target)
},true)
function resultFor(entry,i){
 const best=entry.history[i].rows.reduce(strongerRow)
 return {date:dateLabel(entry.sessions[i]),kg:number(best.weight),reps:number(best.reps)}
}
function recordRange(entry,from){
 const length=entry.history.length,to=Math.min(from+24,length)
 let rows=''
 for(let i=from;i<to;i++){
  const result=resultFor(entry,i)
  rows+=`<div class="record"><span>${result.date}</span><b>${asKg(result.kg)} кг × ${result.reps}</b></div>`
 }
 return rows+(to<length?`<button class="outline journalMore" data-act="recordMore" data-x="${to}">Показать ещё ${icon('down',15)}</button>`:'')
}
function appendRecords(button){
 if(!button?.isConnected||page!=='progress'||statTab!=='По упражнениям')return
 const entry=indexSessions().byId.get(metric)
 if(!entry)return
 journalMore?.unobserve(button)
 const chart=button.parentElement,first=+button.dataset.x,focused=document.activeElement===button
 button.insertAdjacentHTML('beforebegin',recordRange(entry,first))
 button.remove()
 const next=chart.querySelector('.journalMore')
 if(next)journalMore?.observe(next)
 if(focused){
  const row=chart.querySelectorAll('.record')[first]
  if(row){row.tabIndex=-1;row.focus({preventScroll:true})}
 }
}
function progress(){
 const {byId}=indexSessions()
 if(!byId.size)return empty()
 const ids=[...byId.keys()]
 if(!byId.has(metric))metric=ids[0]
 const entry=byId.get(metric)
 const last=Array.from({length:Math.min(10,entry.history.length)},(_,i)=>resultFor(entry,i)).reverse()
 const max=Math.max(...last.map(s=>s.kg)),unit=max?'кг':'повт.'
 const scale=max||Math.max(...last.map(s=>s.reps))
 return `<select aria-label="Упражнение" id="metric">${ids.map(id=>`<option value="${id}" ${id===metric?'selected':''}>${catalog[id].name}</option>`).join('')}</select>
 <section class="panel chart"><h3>${max?'Максимальный рабочий вес':'Максимум повторов'} за занятие</h3><p>Последние занятия · ${unit}</p>
 <div class="plot" role="region" aria-label="Последние десять занятий" tabindex="0">${last.map(s=>{const val=max?s.kg:s.reps;return `<div><b>${asKg(val)}</b><i style="height:${Math.max(2,150*val/scale)}px"></i><small>${s.date.split(' ').slice(0,2).join(' ')}</small></div>`}).join('')}</div>
 ${recordRange(entry,0)}</section>`
}
 function edit(id){
 draft=structuredClone(db.plan);selected=Math.max(0,draft.findIndex(p=>p.id===+id));editor();
}
function editor(){
 const p=draft[selected];
 const field=(k,i)=>`<input type="number" min="1" max="${k==='sets'?12:99}" data-index="${i}" data-param="${k}" value="${p.items[i][k]}" aria-label="${{sets:'Подходы',min:'Минимум повторов',max:'Максимум повторов'}[k]}">`;
 modal(`<h2>Изменить план</h2><div class="pills">${draft.map((x,i)=>`<button data-act="tab" data-x="${i}" aria-pressed="${i===selected}" class="${i===selected?'chosen':''}">${dayNames[x.day]}</button>`).join('')}</div>
 <div class="edithead"><select aria-label="День недели" id="weekday">${dayNames.map((d,i)=>`<option value="${i}" ${p.day===i?'selected':''}>${d}</option>`).join('')}</select><input id="planname" aria-label="Название" maxlength="30" value="${esc(p.name)}"></div>
 <div class="editgrid labels"><span>Упражнение</span><span>Подх.</span><span>От</span><span>До</span><span></span></div>
 ${p.items.map((x,i)=>`<div class="editgrid" data-key="${x.id}"><b>${catalog[x.id].name}</b>${field('sets',i)}${field('min',i)}${field('max',i)}<div>${i?btn('raise','up','Выше',i,'link'):''}${btn('remove','close','Убрать',i,'link')}</div></div>`).join('')}
 <select id="add" aria-label="Добавить упражнение"><option value="">＋ Добавить упражнение</option>${Object.values(catalog).filter(e=>!p.items.some(x=>x.id===e.id)).map(e=>`<option value="${e.id}">${e.group} · ${e.name}</option>`).join('')}</select>
 <p>«От» и «До» задают диапазон повторов. Изменения действуют для всех недель. Начатое занятие останется прежним.</p>
 <div class="editSave"><button class="primary" data-act="apply">Сохранить план</button></div>`,true);
}
function validPlan(p){
 return [1,2,3].includes(p.id)&&!!dayNames[p.day]&&Number.isInteger(p.day)&&typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<=30&&[0,1,2,3,4,5].includes(p.cover)&&Array.isArray(p.items)&&p.items.length&&new Set(p.items.map(x=>x.id)).size===p.items.length&&p.items.every(x=>typeof x.id==='string'&&Object.hasOwn(catalog,x.id)&&[x.sets,x.min,x.max].every(n=>Number.isInteger(n)&&n>=1)&&x.sets<=12&&x.min<=x.max&&x.max<=99);
}
const validSplit=plan=>Array.isArray(plan)&&plan.length===3&&plan.every(validPlan)&&new Set(plan.map(p=>p.day)).size===3&&new Set(plan.map(p=>p.id)).size===3;
function apply(){
 if(!validSplit(draft))return notify('Проверь дни без повторов, названия, упражнения и диапазоны (1–12 подходов, 1–99 повторов).');
 db.plan=draft.sort((a,b)=>(a.day||7)-(b.day||7));persist();go('home');
}
function settings(){
 modal(`<h2>Настройки</h2>
  <div class="menuLinks">${[['profile','profile','Профиль и замеры'],['edit','calendar','Изменить план'],['plates','dumb','Калькулятор блинов']].map(rowButton).join('')}</div>
  ${phone.native?`<label class="switch"><span>Тактильный отклик</span><input id="haptics" type="checkbox" role="switch" ${db.haptics!==false?'checked':''}><span aria-hidden="true" class="switchTrack"><i></i></span></label>`:''}
  <h3>Данные на устройстве</h3><p>Тренировки и замеры хранятся ${phone.native?'на этом устройстве':'в этом браузере'}. Сохрани файл перед переносом или очисткой данных.</p>
  <div class="menuLinks">${rowButton(['export','save','Скачать копию'])}${rowButton(['import','restore','Загрузить копию'])}</div>
  <input id="file" type="file" accept=".json,application/json" hidden>
  <button data-act="template" class="link">Вернуть исходный план четверга</button>
  <details><summary>О приложении</summary>
   <p>Forma · Диск 1.0. Вес подбирай так, чтобы сохранять технику. При боли остановись. Для жима и приседаний используй страховку.</p>
   <a href="https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842" target="_blank" rel="noopener noreferrer">Техника и безопасность · Mayo Clinic ↗</a>
   <p>Видео упражнений доступны без сети. Ссылки на источники открываются в интернете. Для личного некоммерческого использования.</p>
   <a href="https://www.strengthlog.com/exercise-directory/" target="_blank" rel="noopener noreferrer">Демонстрации · StrengthLog ↗</a></details>`)
}
async function backup(){
 const filename='Forma-'+key(new Date())+'.json',json=JSON.stringify(db)
 if(await phone.exportCopy(filename,json))return
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download=filename
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function readJournal(json){
 const data=JSON.parse(json)
 const timestamp=n=>Number.isSafeInteger(n)&&Number.isFinite(new Date(n).getTime())
 const dated=l=>dateOK(l.scheduled)&&timestamp(l.started)
 const validEx=(l,active)=>Array.isArray(l.ex)&&l.ex.length&&l.ex.every((x,i)=>
  typeof x.id==='string'&&Object.hasOwn(catalog,x.id)&&(!active||x.id===l.plan.items[i].id)&&
  (!x.warm||(Array.isArray(x.warm)&&x.warm.every(validWarm)))&&
  Array.isArray(x.rows)&&x.rows.length&&x.rows.every(r=>
   typeof r.weight==='string'&&typeof r.reps==='string'&&
   (active&&r.done===false||r.done===true&&validRow(r))))
 const a=data.active
 const validLog=l=>dated(l)&&typeof l.name==='string'&&timestamp(l.ended)&&validEx(l,false)
 if(!validSplit(data.plan)||!Array.isArray(data.logs)||!data.logs.every(validLog)||
   a!==null&&!(dated(a)&&validPlan(a.plan)&&a.ex.length===a.plan.items.length&&validEx(a,true)))throw Error('Неверные данные журнала')
 if(!timestamp(data.revision)||data.revision<0)data.revision=0
 if(typeof data.haptics!=='boolean')delete data.haptics
 return upgrade(data)
}
async function restore(file){
 if(!file)return
 try{
 const data=readJournal(await file.text())
  if(await confirmAction('Заменить текущий план, журнал и начатую тренировку данными из копии?')){db=data;persist();gymMode=false;go('home');notify('Журнал восстановлен')}
 }catch{notify('Не удалось прочитать копию Forma')}
}

document.addEventListener('click',async event=>{
 const el=event.target.closest('button[data-act]');if(!el)return;
 const {act,x,date,j}=el.dataset;
 if(sections.some(s=>s[0]===act)){if(act==='progress')statTab='Обзор';week=0;go(act);return}
 const p=draft?.[selected];
 switch(act){
 case 'journalMore':appendJournal(el);break;
 case 'recordMore':appendRecords(el);break;
 case 'close':formaMotion.close();break;
 case 'prev':switchWeek(-1);break;
 case 'next':switchWeek(1);break;
 case 'today':switchWeek('today');break;
 case 'preview':preview(x,date);break;
 case 'tech':technique(x,el.dataset.return,date);break;
 case 'group':group=x;render();break;
 case 'resetFilter':group='Все';query='';go('library');break;
 case 'start':gymMode=false;start(x,date);break;
 case 'done':toggle(+x,+j);break;
 case 'more':{
  const rows=db.active.ex[x].rows;
  rows.push({...rows.at(-1),done:false});persist();if(dlg.open)dlg.close();
  if(gymMode)render();else presentSet(+x,rows.length-1,true);break;
 }
 case 'finish':finish();break;
 case 'save':finish(true);break;
 case 'discard':if(await confirmAction('Отменить начатое занятие и удалить его подходы?')){db.active=null;gymMode=false;persist();go('home')}break;
 case 'edit':edit(x);break;
 case 'tab':selected=+x;editor();break;
 case 'raise':p.items.splice(x-1,0,p.items.splice(x,1)[0]);editor();break;
 case 'remove':p.items.splice(x,1);editor();break;
 case 'apply':apply();break;
 case 'settings':settings();break;
 case 'export':backup();break;
 case 'import':$('#file').click();break;
 }
});
document.addEventListener('input',({target:t})=>{
 if(t.type==='search'&&t.closest('.search')&&!t.closest('dialog')){query=t.value;$('#results').innerHTML=results();formaMotion.list($('#results'),'.exercise')}
 if(t.id==='haptics'){db.haptics=t.checked;persist();if(t.checked)phone.pulse()}
 if(t.dataset.field){
  t.removeAttribute('aria-invalid');
  if(t.closest('.knob'))formaControls.typed(t);
  const {i,j,field}=t.dataset;
  db.active.ex[i].rows[j][field]=t.value;persist();
 }
 if(t.id==='planname')draft[selected].name=t.value;
 if(t.dataset.param)draft[selected].items[t.dataset.index][t.dataset.param]=Number(t.value);
});
document.addEventListener('change',({target:t})=>{
 if(t.id==='weekday'){
  const p=draft[selected],other=draft.find(x=>x.day===+t.value);
  if(other)other.day=p.day;
  p.day=+t.value;editor();
 }
 if(t.id==='add'&&t.value){
  draft[selected].items.push({id:t.value,sets:3,min:8,max:12});editor();dlg.scrollTop=dlg.scrollHeight;
 }
 if(t.id==='metric'){metric=t.value;render()}
 if(t.id==='file'){restore(t.files[0]);t.value=''}
});
try{
 const saved=localStorage.getItem(storageKey)
 db=saved?readJournal(saved):upgrade(db)
 lastRevision=db.revision||0
}catch{
 memoryOnly=true
 db=upgrade({plan:structuredClone(initialPlan),logs:[],active:null})
}
render();phone.start();
