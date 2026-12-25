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
const storageKey='forma.local.v1';
let db,memoryOnly=false;
let page= 'home',week=0,draft,selected=0,group='Все',query='',metric='',toastTimer;
function notify(msg){
 if(dlg.open){
  dlg.querySelector('.modalError')?.remove();
  const alert=document.createElement('p');
  alert.className='modalError';alert.role='alert';alert.textContent=msg;dlg.append(alert);
  return;
 }
 $('#toast').textContent=msg; $('#toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',3200)}
function persist(){
 db.savedAt=Math.max(Date.now(),(Number(db.savedAt)||0)+1);
 archiveLocal(db);
 try{window.webkit?.messageHandlers?.saveJournal?.postMessage(JSON.stringify(db))}catch{}
 try {localStorage.setItem(storageKey,JSON.stringify(db));memoryOnly=false}
 catch{memoryOnly=true;notify('Не удалось сохранить данные. Сделай копию в настройках.')}
 warning();
}
function warning(){
 $('#warning')?.remove();
 if(memoryOnly)main.insertAdjacentHTML('afterbegin','<p id="warning">Хранилище недоступно. Перед закрытием выгрузи копию в настройках.</p>');
}
function modal(html,wide=false){
 dlg.className=wide?'wide':'';
 dlg.innerHTML=btn('close','close','Закрыть','','square closer')+html;
 if(!dlg.open)dlg.showModal();
 dlg.scrollTop=0;
}
dlg.addEventListener('close',()=>{if(!dlg.open)dlg.innerHTML=''});
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}});
const logged=(p,d)=>db.logs.some(l=>l.planId===p.id&&(l.scheduled===key(d)||(l.oneOff&&key(monday(new Date(l.ended)))===key(monday(d))&&scheduleWeek(Math.round((monday(d)-monday())/604800000)).filter(s=>s.p.id===p.id).length===1)));
function upcoming(){return nextSlot()}
const sections=[['home','home','Мой план'],['coach','coach','ИИ-центр'],['map','map','Карта мышц'],['library','dumb','Упражнения'],['history','history','История'],['progress','progress','Статистика'],['profile','profile','Профиль']];
function render(){try{renderPage41()}catch(err){console.error(err);readError=true;dlg.close();repair41()}}
function renderPage41(){
 if(readError)return repair41();
 if (!db.setupDone&&!wizard)return beginSetup();
 if (wizard)return showSetup();
 document.body.classList.remove('setup41');
   document.body.classList.toggle('training',page==='session');$('#nav').innerHTML=sections.filter(([id])=>!['library','profile','history'].includes(id)).concat([['moreNav','sliders','Ещё']]).map(([a,i,t])=>`<button aria-label="${t}" title="${t}" class="nav ${page===a||a==='home'&&page==='session'||a==='moreNav'&&['profile','library','history'].includes(page)?'active':''}" data-act="${a}">${icon(i)}<span>${t}</span></button>`).join('');
 $('.settings').innerHTML=icon('settings')+'<span>Настройки</span>';
 const done=scheduleWeek(0).filter(({p,d})=>logged(p,d)).length;
 $('#weekly').innerHTML=`<div class="row"><b>За эту неделю</b>${icon('target',18)}</div><div class="bars">${scheduleWeek(0).map((_,i)=>`<i class="${i<done?'filled':''}"></i>`).join('')}</div><span><strong>${done}</strong> из ${scheduleWeek(0).length} тренировок</span>`;
 main.innerHTML=({home,library,history:journal4,progress:stats,session,profile,coach:center,map:bodyMap})[page]();warning();tick();
}
function go(where){clearTimeout(toastTimer);$('#toast').className='';if (where==='coach'){proposal=null;reply='';temporary=null;coachTab='Подбор'}if(where==='progress'&&page!=='progress'&&statTab!=='По упражнениям')statTab='Обзор';page=where;dlg.close();render();window.scrollTo(0,0)}
const meta=p=>`<span>${icon('dumb',17)}${count(p.items.length)}</span><span>${icon('time',16)}~${len(p)} мин</span>`;
const cover=(idx)=>`<div class="photo pic${idx}"></div>`;
const press=p=>p.items.some(x=>catalog[x.id].group==='Пресс')?'<span class="abs">+ пресс</span>':'';
function home(){
 const next=upcoming(),a=db.active,p=a?a.plan:next.p,d=a?new Date(a.scheduled+'T12:00'):next.d;
 const m=day(monday(),week*7),s=day(m,6);
 return `<header><h1>Мой план</h1><button data-act="edit" class="outline">${icon('sliders',18)}Упражнения</button></header>
 <section class="hero">
 <div class="eyebrow"><i></i>${a?'Тренировка начата':key(d)===key(new Date())?'Сегодня по плану':'Ближайшая тренировка'}</div>
 <h2>${esc(p.name)}</h2>
 <div class="meta"><span>${icon('calendar',17)}${dayNames[d.getDay()]}, ${fmt(d)}${scheduleTime(p,d)}</span>${meta(p)}</div>
 <div class="actions"><button class="primary" data-act="start">${icon('play',16)}${a?'Продолжить':'Начать в зале'}</button>
 <button class="ghost" data-act="preview" data-x="${p.id}" data-date="${key(d)}">Подробнее</button></div>
 </section>
 <div class="row schedule"><h2>Неделя</h2><div class="week">${week?'<button data-act="today" class="link">Сегодня</button>':''}${'<button class="square" data-act="prev" aria-label="Предыдущая неделя">−</button>'}<b>${m.getMonth()===s.getMonth()?m.getDate():fmt(m,false)} – ${fmt(s)}, ${s.getFullYear()}</b>${'<button class="square" data-act="next" aria-label="Следующая неделя">+</button>'}</div></div>
 ${weekBar(scheduleWeek(week))}
 <button class="weekEdit41" data-act="schedule41">${icon('calendar',16)} Дни и время <b>${db.slots.map(s=>abbr41[s.day]).join(' · ')}</b>${icon('right',15)}</button>
 <div class="cards">${scheduleWeek(week).map(({p:x,d:date,base})=>{
   const done=logged(x,date),current=x.id===p.id&&key(date)===key(d);
  return `<button class="card ${current?'current':''}" data-act="preview" data-x="${x.id}" data-date="${key(date)}">
  <div class="pic">${cover(x.cover)}<div class="badge">${done?icon('check',15):''}${base?'↪ ':''}${dayNames[date.getDay()]}<em></em>${fmt(date,false)}${scheduleTime(x,date)}</div></div>
  <div class="desc"><div class="row"><h3>${esc(x.name)}</h3><span class="round">${icon('dumb',18)}</span></div>${press(x)}
  <div class="meta">${meta(x)}</div></div></button>`
 }).join('')}</div>`;
}
const planById=id=>db.plan.find(p=>p.id===Number(id));
const target=x=>x.min===x.max?`${x.sets} × ${x.min}`:`${x.sets} × ${x.min}–${x.max}`;
function preview(id,date){
 const p=db.active?.plan.id===+id&&db.active.scheduled===date?db.active.plan:planById(id);
 modal(`<div class="eyebrow">${dayNames[fromDay(date).getDay()]} · ${fmt(new Date(date+'T12:00'))}${scheduleTime(p,fromDay(date))}</div><h2>${esc(p.name)}</h2>
 <div class="meta">${meta(p)}</div>${!logged(p,fromDay(date))&&!db.active?`<button class="link alternate" data-act="move4" data-x="${id}" data-date="${date}">${icon('calendar',16)} Перенести занятие</button>`:''}${alternative(p,date)}<div class="list">${p.items.map((x,i)=>`<button class="exercise" data-act="tech" data-x="${x.id}" data-return="${id}" data-date="${date}"><small>${i+1}</small><b>${catalog[x.id].name}<small>${loadFor(x).label}</small></b><span>${target(x)}</span>${icon('play',14)}</button>`).join('')}</div>
 <div class="actions"><button class="primary" data-act="start" data-x="${id}" data-date="${date}">${icon('play',15)}${db.active?.plan.id===+id?'Продолжить':'Начать тренировку'}</button><button class="outline" data-act="edit" data-x="${id}">Изменить</button></div>`);
}
function technique(id,back,date){
 const e=catalog[id];
 modal(`${back?`<button class="link" data-act="preview" data-x="${back}" data-date="${date}">К тренировке</button>`:''}
 <h2>${e.name}</h2><p>${e.group} · ${e.gear}</p>
 <div class="guide"><div><video controls autoplay muted loop playsinline src="assets/video/${e.demo||id}.mp4"></video>
 <a href="https://www.strengthlog.com/${e.demo||id}/" target="_blank" rel="noopener noreferrer">Демонстрация · StrengthLog ↗</a></div>
 <div>${['Подготовка','Движение','На что обратить внимание'].map((t,i)=>`<b>${t}</b><p>${[e.setup,e.move,e.tip][i]}</p>`).join('')}</div></div>`,true);
}
function library(){
 return `<header><h1>Упражнения</h1></header><label class="search">${icon('search')}<input type="search" placeholder="Поиск по названию или оборудованию" value="${esc(query)}" aria-label="Поиск"></label>
 <div class="pills">${['Все',...new Set(movements.map(m=>m[2]))].map(g=>`<button data-act="group" data-x="${g}" class="${g===group?'chosen':''}">${g}</button>`).join('')}</div><div class="list" id="results">${results()}</div>`;
}
const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim();
function results(){
 return Object.values(catalog).filter(e=>(group==='Все'||e.group===group)&&normalize(e.name+' '+e.gear+' '+e.group).includes(normalize(query))).map(e=>`<button class="exercise" data-act="tech" data-x="${e.id}"><span class="round">${icon('play',14)}</span><b>${e.name}<small>${e.group} · ${e.gear}</small></b><span>Техника</span></button>`).join('')||'<p>Ничего не найдено. Попробуй другую группу или название.</p>';
}

function start(id,date,temporaryPlan,approved,light=false){
 if(!db.active&&!approved)return readiness(id,date,temporaryPlan);
 if(db.active){
  if(temporaryPlan||(id&&db.active.plan.id!==+id)){
   modal(`<h2>Есть начатая тренировка</h2><p>${esc(db.active.plan.name)}. Заверши её или отмени перед началом другой.</p><button class="primary" data-act="start">Продолжить</button>`);return;
  }
 }else{
  const next=upcoming(),plan=structuredClone(approved||(id?planById(id):next.p));
  if(temporaryPlan)plan.day=new Date().getDay();
  db.active={plan,light,oneOff:!!temporaryPlan,scheduled:date||key(next.d),started:Date.now(),position:0,restUntil:0,ex:plan.items.map(x=>({id:x.id,machine:db.machines[x.id]||"",rows:newRows(x),warm:[]}))};
  persist();
 }
 go('session');
}
function session(){
 if(gymMode)return gym();
 const a=db.active;
 return `<button data-act="home" class="link">Мой план</button><header><h1>${esc(a.plan.name)}</h1><div class="actions"><b id="timer"></b><button class="outline" data-act="gym">${icon('dumb',17)}В зале</button></div></header>
 <p>Перед рабочими подходами разомнись. Введи фактический вес. Для штанги указывай вес с грифом, для гантелей — одной гантели, в Хаммере — на одну сторону, для собственного веса ставь 0. Отмечай выполненные подходы галочкой.</p>
 <div class="stack">${a.ex.map((x,i)=>`<section class="panel"><div class="row"><h3>${i+1}. ${catalog[x.id].name}</h3><button data-act="tech" data-x="${x.id}" class="link">${icon('play',14)} Техника</button></div><p>${catalog[x.id].group} · План ${target(a.plan.items[i])}</p>${smartInfo(a.plan.items[i])}${advice(a.plan.items[i],i)}
 <div class="set labels"><span>Подход</span><span>Вес, кг</span><span>Повторы</span><span></span></div>
 ${x.rows.map((r,j)=>`<div class="set ${r.done?'complete':''}"><span>${j+1}</span>${['weight','reps'].map(k=>`<input data-i="${i}" data-j="${j}" data-field="${k}" aria-label="${k==='weight'?'Вес':'Повторы'} подход ${j+1}" inputmode="${k==='weight'?'decimal':'numeric'}" maxlength="7" placeholder="—" value="${esc(r[k])}" ${r.done?'disabled':''}>`).join('')}<button class="square" data-act="done" data-x="${i}" data-j="${j}" aria-label="Подход ${j+1} выполнен" aria-pressed="${r.done}">${icon('check')}</button></div>${r.done?`<div class="rate4"><small>${r.drop?'Дроп-сет':'Запас · '+(j+1)}</small>${effortSelect(r.effort,'data-rowrate="'+i+'" data-j="'+j+'"')}</div>`:''}`).join('')}
  <button class="link" data-act="more" data-x="${i}">${icon('plus',15)} Подход</button></section>`).join('')}</div>
 <div class="row sticky"><button class="link" data-act="discard">Отменить</button><button class="primary" data-act="finish">Завершить · ${a.ex.flatMap(x=>x.rows).filter(r=>r.done).length} / ${a.ex.flatMap(x=>x.rows).length}</button></div>`;
}
const number=v=>Number(String(v).replace(',','.'));
const validRow= r=>/^\d{1,4}([.,]\d{1,3})?$/.test(r.weight)&&/^\d{1,3}$/.test(r.reps)&&number(r.reps)>0;
function tick(){
 restTick();
 if($('#timer')&&db.active){
  const secs=Math.max(0,Math.floor((Date.now()-db.active.started)/1000));
  $('#timer').textContent=[Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(v=>String(v).padStart(2,'0')).join(':');
 }
}
setInterval(tick,1000);
function toggle(i,j){toggle4(i,j)}
function finish(save=false){
 const a=db.active,ex=a.ex.map(x=>({...x,rows:x.rows.filter(r=>r.done)})).filter(x=>x.rows.length);
 if(!ex.length)return notify('Сначала отметь хотя бы один выполненный подход');
 if(!save)return modal(`<h2>Завершить тренировку?</h2><p>В историю попадут только отмеченные подходы. Выполнено ${ex.flatMap(x=>x.rows).length} из ${a.ex.flatMap(x=>x.rows).length}.</p><button class="primary" data-act="save">Сохранить в историю</button>`);
 const before=badges().filter(b=>b[2]>=b[3]).length;
 db.logs.unshift({light:!!a.light,oneOff:!!a.oneOff,name:a.plan.name,planId:a.plan.id,scheduled:a.scheduled,started:a.started,ended:Date.now(),ex});
 db.active=null;gymMode=false;snapshot('После занятия');persist();go('history');
 const won=badges().filter(b=>b[2]>=b[3]).length-before;
 if(won)notify('Открыто достижений — '+won+' · Смотри в статистике');
}
const dateLabel=l=>new Date(l.ended).toLocaleDateString('ru',{day:'numeric',month:'short',year:'numeric'});
const empty=()=>`<section class="panel empty">${icon('history',38)}<h2>Здесь появятся твои результаты</h2><p>Заверши первую тренировку и сохрани отмеченные подходы.</p><button class="primary" data-act="home">К плану</button></section>`;

function progress(){
 const ids=[...new Set(db.logs.flatMap(l=>l.ex.map(x=>x.id)))];
 if(!ids.length)return '<header><h1>Прогресс</h1></header>'+empty();
 if(!ids.includes(metric))metric=ids[0];
 const machine=recordsFor(metric)?.machine||'';
 const series=db.logs.filter(l=>l.ex.some(x=>x.id===metric&&(x.machine||'')===machine)).map(l=>{
 const best=l.ex.find(x=>x.id===metric).rows.slice().sort((a,b)=>number(b.weight)-number(a.weight)||number(b.reps)-number(a.reps))[0];
 return {date:dateLabel(l),kg:number(best.weight),reps:number(best.reps)}});
 const last=series.slice(0,10).reverse(),max=Math.max(...last.map(s=>s.kg)),unit=max?'кг':'повт.';
 return `<header><h1>Прогресс</h1></header><select aria-label="Упражнение" id="metric">${ids.map(id=>`<option value="${id}" ${id===metric?'selected':''}>${catalog[id].name}</option>`).join('')}</select>
 <section class="panel chart"><h3>${max?'Максимальный рабочий вес':'Максимум повторов'} за занятие</h3><p>Последние занятия · ${max?liftUnit(metric):unit}${machine?' · '+esc(machine):''}</p>
 <div class="plot">${last.map(s=>{const val=max?s.kg:s.reps;return `<div><b>${val}</b><i style="height:${Math.max(2,150*val/(max||Math.max(...last.map(n=>n.reps))))}px"></i><small>${s.date.split(' ').slice(0,2).join(' ')}</small></div>`}).join('')}</div>
 ${series.map(s=>`<div class="record"><span>${s.date}</span><b>${s.kg} кг × ${s.reps}</b></div>`).join('')}</section>`;
}
function edit(id){
 draft=structuredClone(db.plan);selected=Math.max(0,draft.findIndex(p=>p.id===+id));editor();
}
function editor(){
 const p=draft[selected];
 const field=(k,i)=>`<input type="number" min="1" max="${k==='sets'?12:99}" data-index="${i}" data-param="${k}" value="${p.items[i][k]}" aria-label="${{sets:'Подходы',min:'Минимум повторов',max:'Максимум повторов'}[k]}">`;
 modal(`<h2>Изменить план</h2><div class="pills">${draft.map((x,i)=>`<button data-act="tab" data-x="${i}" class="${i===selected?'chosen':''}">${esc(x.name)}</button>`).join('')}</div>
 <div class="planName41"><label>Название тренировки</label><input id="planname" aria-label="Название" maxlength="30" value="${esc(p.name)}"></div>
 <div class="editgrid labels"><span>Упражнение</span><span>Подх.</span><span>От</span><span>До</span><span></span></div>
 ${p.items.map((x,i)=>`<div class="editgrid"><b>${catalog[x.id].name}</b>${field('sets',i)}${field('min',i)}${field('max',i)}<div>${i?btn('raise','up','Выше',i,'link'):''}${btn('remove','close','Убрать',i,'link')}</div></div>`).join('')}
 <select id="add" aria-label="Добавить упражнение"><option value="">＋ Добавить упражнение</option>${Object.values(catalog).filter(e=>!p.items.some(x=>x.id===e.id)).map(e=>`<option value="${e.id}">${e.group} · ${e.name}</option>`).join('')}</select>
 <p>«От» и «До» задают диапазон повторов. Изменения действуют для всех недель. Начатое занятие останется прежним.</p>
 <button class="primary" data-act="apply">Сохранить план</button>`,true);
}
function validPlan(p){
 return [1,2,3].includes(p.id)&&!!dayNames[p.day]&&Number.isInteger(p.day)&&typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<=30&&[0,1,2,3,4,5].includes(p.cover)&&Array.isArray(p.items)&&p.items.length&&new Set(p.items.map(x=>x.id)).size===p.items.length&&p.items.every(x=>typeof x.id==='string'&&Object.hasOwn(catalog,x.id)&&[x.sets,x.min,x.max].every(n=>Number.isInteger(n)&&n>=1)&&x.sets<=12&&x.min<=x.max&&x.max<=99);
}
const validSplit=plan=>Array.isArray(plan)&&plan.length===3&&plan.every(validPlan)&&new Set(plan.map(p=>p.day)).size===3&&new Set(plan.map(p=>p.id)).size===3;
function apply(){
 if(!validSplit(draft))return notify('Проверь дни без повторов, названия, упражнения и диапазоны (1–12 подходов, 1–99 повторов).');
 if(Object.keys(db.moves).length&&draft.some(p=>p.day!==planById(p.id).day)){
  if(!confirm('Смена дней недели сбросит разовые переносы. Продолжить?'))return;
  db.moves={};
 }
 db.plan=draft.sort((a,b)=>(a.day||7)-(b.day||7));persist();go('home');
}
function settings(){
 modal(`<h2>Настройки</h2><button class="outline full4" data-act="schedule41">${icon('calendar')} Дни и время</button><div class="actions"><button data-act="profile" class="outline">Рост, вес и график</button><button data-act="template" class="link">Вернуть грудь и бицепс</button></div><h3>Данные на устройстве</h3><p>Тренировок — ${db.logs.length} · замеров — ${db.body.points.length}. ${db.active?"Есть начатая тренировка.":""}</p><p>Подходы и замеры сохраняются на этом iPhone автоматически. Для резервной копии сохрани JSON и перенеси его из «На iPhone → Forma» в другую папку до удаления приложения.</p>
 <div class="actions"><button class="primary" data-act="export">Сохранить в Файлы</button><button class="outline" data-act="import">Загрузить копию</button><input id="file" type="file" accept=".json,application/json" hidden></div>
 <button class="outline danger4 full4" data-act="reset41">Начать заново</button>${copiesPanel()}<h3>В зале</h3><label class="switch"><input id="advance4" type="checkbox" ${db.advance!==false?'checked':''}>Автопереход к следующему упражнению</label><h3>Приложение</h3><button data-act="offlineInfo" class="link">О приложении и переносе</button><h3>Инструменты</h3><button data-act="plates" class="outline">Калькулятор блинов</button>
 <h3>О программе</h3><p>Сила и форма · ${count(db.slots.length,['занятие','занятия','занятий'])} в неделю. Вес подбирай так, чтобы сохранять технику. При боли остановись. Для жима и приседаний используй страховку.</p>
 <a href="https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842" target="_blank" rel="noopener">Техника и безопасность · Mayo Clinic ↗</a>
 <p>Все видео встроены в приложение. Ссылки на источники открываются в интернете. Для личного некоммерческого использования.</p>
 <a href="https://www.strengthlog.com/exercise-directory/" target="_blank" rel="noopener">Демонстрации · StrengthLog ↗</a>`);
}
function backup(){
 if(window.webkit?.messageHandlers?.exportJournal){
   if(confirm('Сохранить копию в «На iPhone → Forma»? Предыдущий файл Forma-backup.json будет заменён.'))window.webkit.messageHandlers.exportJournal.postMessage(JSON.stringify(db));
   return;
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='Forma-'+key(new Date())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
async function restore(file){
 if(!file)return;
 try{
 const data=JSON.parse(await file.text());
 validate41(data);
 upgrade(data);
 if(confirm('Заменить текущий план, журнал и начатую тренировку данными из копии?')){if(!readError&&db.setupDone){snapshot('До восстановления');data.copies=db.copies}db=data;readError=false;wizard=null;db.setupDone=true;persist();go('home');notify('Журнал загружен')}
 }catch{notify('Не удалось прочитать копию Forma')}
}

document.addEventListener('click',event=>{
 const el=event.target.closest('button[data-act]');if(!el)return;
 const {act,x,date,j}=el.dataset;
 if(act==='home'&&wizard&&!wizard.first)wizard=null;
  if(act!=='done')$('#toast').className='';
 if(sections.some(s=>s[0]===act)){if(act==='progress')statTab='Обзор';week=0;go(act);return}
 const p=draft?.[selected];
 switch(act){
 case 'ready':confirmReady(x);break;
 case 'moreNav':showMore();break;
 case 'offlineInfo':installHelp();break;
 case 'close':dlg.close();break;
 case 'prev':week--;render();break;
 case 'next':week++;render();break;
 case 'today':week=0;render();break;
 case 'preview':preview(x,date);break;
 case 'tech':technique(x,el.dataset.return,date);break;
 case 'group':group=x;render();break;
 case 'start':gymMode=true;start(x,date);break;
 case 'done':toggle(+x,+j);break;
 case 'more':{
  const rows=db.active.ex[x].rows;
  const prev=rows.findLast(t=>!t.drop)||rows.at(-1);rows.push({weight:prev.weight,reps:prev.reps,done:false});delete db.active.undo;persist();render();break;
 }
 case 'finish':finish();break;
 case 'save':finish(true);break;
 case 'discard':if(confirm('Отменить начатое занятие и удалить его подходы?')){db.active=null;persist();go('home')}break;
 case 'edit':edit(x);break;
 case 'tab':selected=+x;editor();break;
 case 'raise':p.items.splice(x-1,0,p.items.splice(x,1)[0]);editor();break;
 case 'remove':p.items.splice(x,1);editor();break;
 case 'apply':apply();break;
 case 'settings':settings();break;
 case 'clearJournal':reset41(false);break;
 case 'export':backup();break;
 case 'import':$('#file').click();break;
 }
});
document.addEventListener('input',({target:t})=> {
 if(t.type==='search'){query=t.value;$('#results').innerHTML=results()}
 if(t.dataset.field){
  const {i,j,field}=t.dataset;
  db.active.ex[i].rows[j][field]=t.value;db.active.ex[i].rows[j].touched=true;persist();
 }
 if(t.id==='planname')draft[selected].name=t.value;
 if(t.dataset.param)draft[selected].items[t.dataset.index][t.dataset.param]=Number(t.value);
});
document.addEventListener('change',({target:t})=>{

 if(t.id==='add'&&t.value){
  draft[selected].items.push({id:t.value,sets:3,min:8,max:12});editor();dlg.scrollTop=dlg.scrollHeight;
 }
 if(t.id==='metric'){metric=t.value;render()}
 if(t.id==='file'){restore(t.files[0]);t.value=''}
});
db=readJournal();
coachId=db.slots[0].id;
render();
restoreLocal();
