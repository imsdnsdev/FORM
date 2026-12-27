'use strict';
const compactDay=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const newIcons={
 zoomZone:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6m-3-3v6',
 minus:'M4 12h16',
 muteTime:'M3 3l18 18M6 6a9 9 0 0 0 12 12M9 3.5a9 9 0 0 1 11.5 11.5M12 7v2',
 reset:'M4 5v5h5M4 10A8.3 8.3 0 1 1 6 18',
 table:'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1M3 9h18M3 14.5h18M9 4v16',
 menu:'M5 11a1 1 0 1 1-.01 2A1 1 0 1 1 5 11M12 11a1 1 0 1 1 0 2 1 1 0 1 1 0-2M19 11a1 1 0 1 1 0 2 1 1 0 1 1 0-2',
 northeast:'M6 18 18 6M6 6h12v12',
 graph:'M4 20v-6a1.5 1.5 0 0 1 3 0v6H4ZM10.5 20V9a1.5 1.5 0 0 1 3 0v11h-3ZM17 20V4a1.5 1.5 0 0 1 3 0v16h-3Z',
 layer:'M2 7 12 2l10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
 timer:'M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 1h4m-2 0v4m0 9 4-4M18 7l2-2',
 list:'M9 5h12M9 12h12M9 19h12M2 5l1 1 2-2m-3 8 1 1 2-2m-3 8 1 1 2-2',
};
function workoutActions(p,d,ongoing){
 const attrs=`data-x="${p.id}" data-date="${key(d)}"`;
 return `<div class="launch">
 <button class="primary" data-act="gymStart" ${attrs} title="По одному подходу с таймером отдыха">${icon('play',15)}${ongoing?'Продолжить':'Начать в зале'}</button>
 <button class="outline glass" data-act="start" ${attrs} title="Все подходы одной таблицей">${icon('table',17)}Все подходы</button>
 </div>`
}
function exerciseQueue(){
 const a=db.active,i=restActive()?nextPosition()[0]:a.position;
 return `<div class="exerciseQueue">${a.ex.map((v,k)=>{
 const n=v.rows.filter(r=>r.done).length;
 return `<button class="exercise ${k===i?'picked':''}" data-act="focusExercise" data-x="${k}" aria-current="${k===i?'step':'false'}"><span class="queueN">${n===v.rows.length?icon('check',16):k+1}</span><b>${catalog[v.id].name}</b><span>${n} / ${v.rows.length}</span>${icon('right',16)}</button>`}).join('')}</div>`
}
// The four metrics share the current period and the same workout journal.
let statMetric=0;
let chartSeries=[];
let trendData=null
const formatMetric=(n,index)=>index===3?fmtVolume(n):asKg(n)
// Bucket once per period. Switching the plotted metric leaves the journal, calendar
// and the four focusable controls intact.
function totalsArt(values,previous,names,logs){
 const daily=Array.from({length:spanDays},()=>[0,0,0,0])
 const today=todayDay()
 for(const log of logs){
  const row=daily[spanDays-ageOf(log,today)-1]
  if(!row)continue
  row[0]++;row[1]+=setsOf([log]).length;row[2]+=repsOf([log]);row[3]+=tonnage([log])
 }
 const grouped=spanDays===90
 const buckets=grouped?Array.from({length:13},()=>[0,0,0,0]):daily
 if(grouped)daily.forEach((v,i)=>v.forEach((amount,k)=>buckets[Math.floor(i/7)][k]+=amount))
 const stamps=buckets.map((v,k)=>{
  const d=day(new Date(),1-spanDays+k*(grouped?7:1))
  return grouped?fmt(d,false)+' – '+fmt(day(d,Math.min(6,spanDays-1-k*7)),false):fmt(d,false)
 })
 trendData={values,previous,names,buckets,grouped,stamps,today}
 const pills=values.map((n,k)=>`<button data-act="statMetric" data-x="${k}" aria-pressed="${statMetric===k}"><span>${names[k]}</span><b>${formatMetric(n,k)}</b></button>`).join('')
 return '<section class="trend">'+drawTrend()+'</section><div class="trendMetrics" role="group" aria-label="Показатель на графике">'+pills+'</div>'
}
function drawTrend(){
 const {values,previous,names,grouped,buckets,stamps}=trendData
 const index=statMetric
 const format=n=>formatMetric(n,index)
 const numbers=buckets.map(r=>r[index])
 chartSeries=numbers.map((n,k)=>{
  const stamp=stamps[k]
  const position=(6+324*(k+.5)/numbers.length)/342
  return {position,stamp,value:format(n)};
 });
 const max=Math.max(1,...numbers),width=336;
 const y=n=>88-82*n/max;
 const unit=(width-12)/numbers.length,w=Math.min(23,unit*.68);
 const bars=numbers.map((n,k)=>{
  const left=6+unit*(k+.5)-w*.5,h=Math.max(2,88-y(n));
  const top=90-h;
  const r=Math.min(w/2,h/2);
  return `<rect class="${n?'activeBar':'noBar'}" x="${left}" y="${top}" width="${w}" height="${h}" rx="${r}"/>`
 }).join('');
 const axis=[1-spanDays,-Math.floor(spanDays/2),0].map(n=>`<span>${fmt(day(new Date(),n),false)}</span>`).join('');
 const delta=+(values[index]-previous[index]).toFixed(2);
 const caption=grouped?'По неделям':'По дням'
 const msg=values[index]===0?'<p class="zeroLine">Пока нет данных за этот период</p>':'';
 return `<div class="trendTop"><span>${names[index]}</span><small>${caption}</small></div>
 <div class="trendValue" aria-live="polite"><b>${format(values[index])}</b>${delta?`<span>${delta>0?'+':'−'}${format(Math.abs(delta))}</span>`:''}
 <small>Ранее ${format(previous[index])}</small></div>
 <div class="silk" ${values[index]===0?'':`role="slider" aria-label="${names[index]}. ${caption}" tabindex="0" aria-valuemin="1" aria-valuemax="${chartSeries.length}" aria-valuenow="${chartSeries.length}" aria-valuetext="${chartSeries.at(-1).stamp}, ${chartSeries.at(-1).value}"`}><svg viewBox="0 0 342 94" preserveAspectRatio="none" aria-hidden="true">
 <path d="M2 8H340 M2 49H340 M2 90H340" fill="none" stroke="currentColor" opacity=".18" stroke-dasharray="2 4"/>
 ${bars}</svg>${msg}${values[index]?'<span class="trace" aria-hidden="true"></span><span class="reading" aria-hidden="true"></span>':''}</div>
 <div class="trendAxis">${axis}</div>
`
}
function switchMetric(index){
 if(index===statMetric)return
 statMetric=index
 const trend=main.querySelector('.trend')
 if(!trend||!trendData||todayDay()!==trendData.today){render();return}
 const prior=formaMotion.snapshot()
 for(const button of main.querySelectorAll('.trendMetrics button'))button.setAttribute('aria-pressed',String(+button.dataset.x===index))
 trend.innerHTML=drawTrend()
 const chart=trend.querySelector('.silk[role=slider]')
 if(chart)bindChart(chart)
 formaMotion.play(prior)
}
function routineChoice(){
 const a=db.active;
 if(!a)return;
 modal(`<h2>${esc(a.plan.name)}</h2><p>${restActive()?'Выбери следующее упражнение. Таймер продолжит отсчёт.':'Выбери упражнение. Введённые подходы сохранятся.'}</p>${exerciseQueue()}`)
}
document.addEventListener('click',e=>{
 const action=e.target.closest('button[data-act]')?.dataset.act;
 if(action==='showQueue')routineChoice()
 if(action==='historyTab')go('history');
 if(action==='statMetric')switchMetric(+e.target.closest('button').dataset.x)
});

function bindChart(node){
 const trace=node.querySelector('.trace'),reading=node.querySelector('.reading');
 let current=chartSeries.length-1;
 function show(n){
  if(n===current&&node.classList.contains('readingValue'))return
  current=Math.max(0,Math.min(n,chartSeries.length-1));
  const point=chartSeries[current];
  node.classList.add('readingValue');
  trace.style.left=(100*point.position)+'%';
  reading.textContent=point.stamp+' · '+point.value;
  reading.style.left=Math.max(0,Math.min(node.clientWidth-reading.offsetWidth,node.clientWidth*point.position-reading.offsetWidth/2))+'px';
  node.setAttribute('aria-valuenow',current+1);
  node.setAttribute('aria-valuetext',point.stamp+', '+point.value)
 }
 function select(e){
  const bounds=node.getBoundingClientRect();
  const t=(e.clientX-bounds.left)/bounds.width;
  let which=0;
  chartSeries.forEach((v,i)=>{if(Math.abs(v.position-t)<Math.abs(chartSeries[which].position-t))which=i});
  show(which)
 }
 function hide(){node.classList.remove('readingValue')}
 node.addEventListener('keydown',e=>{
  const delta={ArrowRight:1,ArrowLeft:-1,ArrowUp:1,ArrowDown:-1,Home:-chartSeries.length,End:chartSeries.length};
  if(e.key==='Escape')hide();
  if(Object.hasOwn(delta,e.key)){e.preventDefault();show(current+delta[e.key])}
 });
 node.addEventListener('pointerdown',e=>{node.setPointerCapture(e.pointerId);select(e)});
 node.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||node.hasPointerCapture(e.pointerId))select(e)});
 node.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hide()});
 node.addEventListener('pointercancel',hide);
 node.addEventListener('blur',hide);
}
function prefersLessMotion(){return window.matchMedia('(prefers-reduced-motion: reduce)').matches}
Object.assign(newIcons,{
 home:'M3 9.8L10.8 3a1.8 1.8 0 0 1 2.4 0L21 9.8v9.4a2 2 0 0 1-2 2h-4.3v-6a1.6 1.6 0 0 0-1.6-1.6h-2.2a1.6 1.6 0 0 0-1.6 1.6v6H5a2 2 0 0 1-2-2Z',
 coach:'M20.8 10.7c0 5.3-4 9.1-9.2 9.1h-1.4l-6.7 2 .9-5.6A9.2 9.2 0 1 1 20.8 10.7ZM7.9 11h.3m3.7 0h.3m3.7 0h.3',
 graph:'M4 20v-6M12 20V4M20 20V9',list:'M9 5h12M9 12h12M9 19h12M3 5h.3M3 12h.3M3 19h.3',
 pause:'M8 5v14M16 5v14',undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',flag:'M5 21V4q3-2.2 7-.6t8 .1v10q-4 1.5-8-.1t-7 .6',
 book:'M12 6q-4-4-10-2v15q5-2 10 2 5-4 10-2V4q-6-2-10 2v15',
 save:'M4 15v4q0 2 2 2h12q2 0 2-2v-4M7 10l5 5 5-5M12 15V3',restore:'M4 15v4q0 2 2 2h12q2 0 2-2v-4M7 8l5-5 5 5M12 3v12'
})
const discNav=[['home','home','План'],['library','dumb','Упражнения'],['coach','coach','Тренер'],['progress','graph','Прогресс']]
const scheduleLabels=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const ringGeometry=(r,angle)=>[170+Math.sin(angle*Math.PI/180)*r,170-Math.cos(angle*Math.PI/180)*r]
const ringArc=(r,start,end)=>`M${ringGeometry(r,start).join(' ')} A${r} ${r} 0 ${end-start>180?1:0} 1 ${ringGeometry(r,end).join(' ')}`
let pickedDate='',viewingMonth=false;
function plate(done,total,kind='week',active=0){
 const isWeek=kind==='week',ticks=isWeek?90:0
 const marks=Array.from({length:ticks},(_,i)=>{
  let angle=i*360/ticks,big=i%5===0,lit=i/ticks<done/total
  return `<path d="M${ringGeometry(153,angle).join(' ')}L${ringGeometry(big?161:157,angle).join(' ')}" stroke="${lit?(big?'#dbfc46':'#99aa54'):(big?'#9ca1a5':'#515960')}" stroke-width="${big?1.35:1}"/>`
 }).join('')
 const segments=Math.min(40,total),gap=Math.min(3.2,46/segments)
 const rim=Array.from({length:segments},(_,j)=>{
  const path=ringArc(144,j*360/segments+gap,(j+1)*360/segments-gap)
  const on=j<done/total*segments,current=!isWeek&&active-1===j,waiting=isWeek&&!done&&j===0
  return `<path class="rimBase" d="${path}"/>`+(on||current?`<path class="rim ${on&&!isWeek?'was':''} ${waiting?'waiting':''}" d="${path}" pathLength="100" stroke-dasharray="${waiting?'7 100':'100 100'}"/>`:'')
 }).join('')
 return `<div class="plate ${isWeek?'weekPlate':'gymPlate'}" aria-hidden="true">
   <div class="aura"></div><img class="steel" src="assets/plate.png" alt="" draggable="false">
   <svg viewBox="0 0 340 340" fill="none" stroke-linecap="round">${marks}${rim}${isWeek&&!done?'<circle cx="170" cy="26" r="3.4" fill="#dafa42"/>':''}</svg>
   <div class="hub">${isWeek?`<strong>${done}<em>/</em>${total}</strong> <small>за неделю</small>`:`<small>${active?'Подход':'Готово'}</small> <strong>${active||done}<em>/</em>${total}</strong>`}</div>
 </div>`
}
const rowButton=([act,ic,text,x=''])=>`<button data-act="${act}" data-x="${esc(x)}" class="menuRow">${icon(ic,21)}<span>${text}</span>${icon('right',17)}</button>`
function chromeUI(){
 Object.assign(icons,newIcons)
 document.body.dataset.page=page
 document.body.dataset.layout=page==='session'?gymMode?restActive()?'rest':'gym':'table':page==='home'?'home':'regular'
 document.title='Forma · '+(sections.find(a=>a[0]===page)?.[2]||(gymMode?'В зале':'Все подходы'))
 const active=({history:'progress',map:'library',profile:'home'})[page]||page
 const dock=$('#dock')
 dock.hidden=page==='session'
 if(!dock.children.length)dock.innerHTML='<i class="navLens" aria-hidden="true"></i>'+discNav.map(([act,ic,label])=>`<button class="nav" data-act="${act}" aria-label="${label}">${icon(ic,22)}<span>${label}</span></button>`).join('')
 for(const link of dock.querySelectorAll('button')){
  if(active===link.dataset.act)link.setAttribute('aria-current','page')
  else link.removeAttribute('aria-current')
 }
 $('#return').innerHTML=db.active&&page!=='session'&&page!=='home'
 ?`<button class="resume" data-act="gymStart" title="Продолжить тренировку · ${esc(db.active.plan.name)}">${icon('play',15)}<span>Продолжить<span class="returnTitle"> · ${esc(db.active.plan.name)}</span><span class="returnShort"> тренировку</span></span>${icon('arrow',17)}</button>`:''
}
function afterRender(){
 formaControls.bind(main)
 const plot=$('.plot')
 if(plot)plot.scrollLeft=plot.scrollWidth
 const chart=main.querySelector('.silk[role=slider]')
 if(chart)bindChart(chart)
 for(const el of main.querySelectorAll('.pills button.chosen,.pills button[data-act="statsTab"],.pills button[data-act="coachTab"],.pills button[data-act="region"]'))el.setAttribute('aria-pressed',el.classList.contains('chosen'))
 for(const bar of main.querySelectorAll('progress:not([aria-label])'))bar.setAttribute('aria-label',bar.closest('.barGroup')?.innerText||bar.closest('article')?.querySelector('h3')?.textContent||'Выполнено')
 for(const button of main.querySelectorAll('.pills .chosen,.musclePicker [aria-pressed=true]')){
   const row=button.parentElement
   if(row.scrollWidth>row.clientWidth)row.scrollLeft=Math.max(0,button.offsetLeft-row.offsetLeft+(button.offsetWidth-row.clientWidth)/2)
 }
 const el=$('#dock [aria-current]')
 if(el)formaMotion.lens(el)
}
function dayContext(){
 const open=db.active,next=upcoming(),now=new Date()
 const showWeek=!open&&!pickedDate&&key(monday(next.d))!==key(monday(now))&&db.plan.every(item=>logged(item,scheduled(item)))
 const recent=showWeek?db.plan.map(item=>scheduled(item)).sort((a,b)=>b-a)[0]:null
 let stamp=pickedDate||open?.scheduled||key(recent||next.d)
 let d=new Date(stamp+'T12:00')
 let m=monday(d)
 const planToday=db.plan.find(x=>x.day===d.getDay())
 let ongoing=!!open&&open.scheduled===stamp
 let p=ongoing?open.plan:planToday
 const plans=db.plan.map(x=>{
  const date=day(m,(x.day+6)%7)
  return {p:x,d:date,done:logged(x,date)}
 })
 let countDone=plans.filter(x=>x.done).length
 const done=p&&logged(p,d)&&!ongoing
 const current=stamp===key(now),tomorrow=stamp===key(day(now,1))
 const label=ongoing?'В процессе':done?'Выполнено':current?'Сегодня':tomorrow?'Завтра':dayNames[d.getDay()]
 return {stamp,d,m,p,plans,done,countDone,current,label,ongoing,showWeek,next}
}
const workoutMeta=p=>`<div class="discMeta"><span>${icon('time',17)}${len(p)} мин</span><span>${icon('dumb',17)}${count(p.items.length)}</span></div>`
const cta=(act,label,attrs='',symbol='arrow')=>`<button class="cta primary" data-act="${act}" ${attrs}><span>${label}</span><i>${icon(symbol,22)}</i></button>`
function homeScreen(){
 const {d,m,p,stamp,plans,done,countDone,label,ongoing,showWeek,next}=dayContext()
 const today=key(new Date())
 const header=`<div class="mast"><button class="brand" data-act="home" aria-label="Forma · К ближайшей тренировке"><img alt="" class="mark" src="assets/icon.png"><img alt="Forma" class="signature" src="assets/word.svg"></button><div class="aux">${btn('openWeek','calendar','Моя неделя','','square clear')}${btn('profile','profile','Профиль','','square glass')}</div></div>`
 const calendar=`<div class="days" role="group" aria-label="Дни недели">${scheduleLabels.map((t,i)=>{
  const date=day(m,i),k=key(date),chosen=k===stamp,actual=k===today,item=plans.find(x=>key(x.d)===k)
  return `<button data-act="pickDay" data-date="${k}" data-x="${i}" ${actual?'aria-current="date"':''} aria-pressed="${chosen}" aria-label="${t} ${fmt(date)}, ${dayNames[date.getDay()]}, ${esc(item?.p.name||'Отдых')}${item?.done?', выполнено':''}">
   <span>${t}</span> <b>${date.getDate()}</b><i class="dayDot ${item?.done?'checked':item?'scheduled':''}">${item?.done?icon('check',10):''}</i></button>`
 }).join('')}</div>`
 const attrs=p?`data-x="${p.id}" data-date="${stamp}"`:''
 let details='',controls=''
 if(showWeek){
  const logs=db.logs.filter(l=>key(monday(l.oneOff?new Date(l.ended):new Date(l.scheduled+'T12:00')))===key(m))
  details='<h1>План выполнен</h1><div class="discMeta"><span>'+icon('check',16)+setCount(setsOf(logs).length)+'</span><span>'+icon('dumb',17)+fmtVolume(tonnage(logs))+'</span></div>'
  controls=cta('pickDay','План на '+fmt(next.d,false),'data-date="'+key(next.d)+'"')+btn('progress','graph','Мой прогресс','','roundAction glass')
 }else if(p){
  details=`<h1 class="${p.name.length>17?'longName':''}">${esc(p.name)}</h1>${workoutMeta(p)}`
  const info=ongoing?'data-act="showQueue"':`data-act="preview" ${attrs}`
  controls=(db.active&&!ongoing?cta('gymStart','Продолжить занятие'):done?cta('reviewDay','Итоги тренировки',attrs,'graph'):cta('gymStart',ongoing?'Продолжить':'Начать тренировку',attrs))+`<button ${info} class="roundAction glass" aria-label="Состав тренировки" title="Состав тренировки">${icon('list',22)}</button>`
 }else{
  const next=upcoming(day(d,1))
  details=`<h1>День отдыха</h1><div class="discMeta">${db.active?'Есть начатая тренировка':fmt(next.d,false)+' · '+esc(next.p.name)}</div>`
  controls=cta(db.active?'gymStart':'pickDay',db.active?'Продолжить':'К тренировке',db.active?'':`data-date="${key(next.d)}"`)+btn('openWeek','calendar','Моя неделя','','roundAction glass')
 }
 return `<div class="landing">${header}${calendar}
  <button class="plateTap" data-act="openWeek" aria-label="${countDone}/${plans.length} за неделю. Моя неделя, открыть план">${plate(countDone,plans.length)}</button>
  <div class="todayTitle"><span class="overline">${showWeek?(m.getMonth()===day(m,6).getMonth()?m.getDate()+'–':fmt(m,false)+' – ')+fmt(day(m,6)):label+', '+fmt(d)}</span>${details}</div>
  <div class="bigActions">${controls}</div></div>`
}
function openWeek(){
 const {m,plans,countDone}=dayContext(),end=day(m,6)
 const list=plans.map(({p,d,done})=>`<button class="agenda" data-act="preview" data-date="${key(d)}" data-x="${p.id}"><span class="miniDate"><small>${compactDay[p.day]}</small>${d.getDate()}</span>
 <span><b>${esc(p.name)}</b><small>${done?'Выполнено':count(p.items.length)+' · '+len(p)+' мин'}</small></span>${done?icon('check',20):icon('right',18)}</button>`).join('')
 modal(`<h2>Моя неделя</h2><div class="row weekHeader">${btn('prev','left','Предыдущая неделя')}<button class="link" data-act="today">${fmt(m,false)} – ${fmt(end,false)}</button>${btn('next','right','Следующая неделя')}</div>
 <div class="list">${list}</div>
 <div class="row weekEdit"><span>${countDone} из ${plans.length} выполнено</span><button class="link" data-act="edit">${icon('edit',16)} Изменить план</button></div>
 <div class="menuLinks">${[['history','history','История'],['progress','graph','Прогресс'],['map','map','Карта мышц']].map(rowButton).join('')}</div>`)
}
function switchWeek(delta){
 const prev=dayContext()
 if(delta==='today')pickedDate=key(new Date())
 else pickedDate=key(day(prev.d,7*delta))
 const active=dlg.open
 render()
 if(active)openWeek()
}
function reviewDay(id,date){
 const l=db.logs.find(l=>l.planId===+id&&(l.scheduled===date||l.oneOff&&key(monday(new Date(l.ended)))===key(monday(new Date(date+'T12:00')))))
 if(l)return showSummary(l)
 preview(id,date)
}
function showSummary(l){
 const stats=[[setCount(setsOf([l]).length),'Работа'],[fmtVolume(tonnage([l])),'Тоннаж'],[Math.max(1,Math.round((l.ended-l.started-(l.pauseMs||0))/60000))+' мин','Время']]
 modal(`<div class="successMark">${icon('check',35)}</div><h2>Тренировка записана</h2>
  <p>${esc(l.name)} · ${dateLabel(l)}</p>
  <div class="resultStats">${stats.map(([value,k])=>`<div><small>${k}</small><b>${value}</b></div>`).join('')}</div>
  ${l.ex.map(x=>`<div class="record"><b>${catalog[x.id].name}</b><span>${describeSets(x)}</span></div>`).join('')}
  <div class="actions"><button class="primary" data-act="progress">Мой прогресс</button><button class="outline" data-act="home">К плану</button></div>`)
}
const restActive=()=>!!db.active&&(db.active.restUntil>Date.now()||db.active.frozen>0)
const leftRest=a=>a.frozen||Math.max(0,Math.ceil(((a.restUntil||0)-Date.now())/1000))
function clearRest(){
 const a=db.active
 if(!a)return
 a.restUntil=0;a.frozen=0;a.restDuration=0;a.lastSet=null
}
function runRest(seconds,source=null){
 const a=db.active
 a.lastSet=source
 a.restDuration=seconds;a.restUntil=seconds?Date.now()+1000*seconds:0;a.frozen=0
}
function nextPosition(){
 const a=db.active
 const length=a.ex.length
 for(let k=0;k<length;k++){
   let i=(a.position+k)%length
   const j=a.ex[i].rows.findIndex(r=>!r.done)
   if(j>=0)return [i,j]
 }
 return [a.position,-1]
}
function stopRest(advance=true,complete=false){
 const a=db.active
 if(!a)return
 const running=page==='session'&&gymMode
 if(advance&&a.lastSet&&a.position===a.lastSet[0])a.position=nextPosition()[0]
 clearRest()
 persist()
 if(running){
  if($('#choiceSheet'))formaControls.dismiss(true)
  render()
  if(!dlg.open)window.scrollTo(0,0)
 }
 if(complete){
  phone.pulse('success')
  if(!dlg.open)notify('Отдых завершён')
 }
}
function restTick(){
 const a=db.active
 if(!a)return
 const until=a.restUntil||0,left=leftRest(a)
 if(until&&!left&&!a.frozen){stopRest(true,true);return}
 const clock=$('#restClock')
 if(!clock)return
 const progress=Math.min(1,Math.max(0,(a.frozen||(a.restUntil-Date.now())/1000)/Math.max(1,a.restDuration||db.rest||90)))
 formaControls.clock(clock,secLabel(left))
 const ring=$('.runningArc')
 if(ring){
  ring.style.strokeDashoffset=String(100-100*progress)
  $('.orbitTip').style.transform='rotate('+(progress*360)+'deg)'
 }
}
const restChoices=()=>`<select id="restSelect" aria-label="Время отдыха">${[0,30,60,90,120,150,180,240,300].map(s=>`<option value="${s}" ${s===db.rest?'selected':''}>${s?secLabel(s):'Выкл.'}</option>`).join('')}</select>`
function breakView(){
 const a=db.active,[i,j]=nextPosition(),x=a.ex[i],r=x.rows[j],left=leftRest(a)
 const total=Math.max(1,a.restDuration||db.rest||90)
 const ratio=Math.min(1,left/total)
 const lastIndex=a.lastSet?.[0],lastExercise=a.ex[lastIndex],lastRow=lastExercise?.rows[a.lastSet?.[1]]
 const rate=lastExercise?.rows.every(row=>row.done)
 return `<div class="restView running" id="restPanel">
  <div class="gymTop">${btn('skipRest','left','Вернуться к упражнению','','square glass')}<h1>Отдых</h1>${btn('restStart','reset','Начать отсчёт заново','','square glass')}</div>
  ${lastRow?`<div class="savedLine"><i>${icon('check',15)}</i><b>${asKg(number(lastRow.weight))} кг × ${esc(lastRow.reps)}</b><button data-act="undoSet" aria-label="Отменить последний подход">${icon('undo',17)} Отменить</button></div>`:`<div class="savedLine">Ручной таймер</div>`}
  <div class="restFace">
   <div class="aura"></div><svg viewBox="0 0 300 300" aria-hidden="true">
   <defs><linearGradient id="limeRing" x1="0%" y1="0%" x2="95%" y2="100%"><stop stop-color="#f8ff95"/><stop offset="1" stop-color="#bff421"/></linearGradient></defs>
   <circle class="restWell" cx="150" cy="150" r="141"/>
   <circle class="underArc" cx="150" cy="150" r="127"/>
   <circle class="runningArc" cx="150" cy="150" r="127" transform="rotate(-90 150 150)" pathLength="100" stroke-dasharray="100 100" style="stroke-dashoffset:${100-100*ratio}"/>
   <g class="orbitTip" style="transform:rotate(${360*ratio}deg)"><circle cx="150" cy="23" r="7"/></g></svg>
   <div class="restText"><span class="overline">${a.frozen?'На паузе':'Осталось'}</span><div class="clockWindow"><strong id="restClock" role="timer">${secLabel(left)}</strong></div><small>из ${secLabel(total)}</small></div>
  </div>
  <div class="restKeys"><button data-act="adjust" data-x="-15" class="glass" aria-label="−15 с, сократить отдых">−15 с</button>
   <button class="primary" data-act="holdRest" aria-label="${a.frozen?'Продолжить отсчёт':'Пауза'}">${icon(a.frozen?'play':'pause',27)}</button>
   <button class="glass" data-act="adjust" data-x="15" aria-label="+15 с, продлить отдых">+15 с</button></div>
  <button class="upNext panel" data-act="showQueue"><span><small>${j<0?'Все подходы выполнены':`Дальше · Подход ${j+1} из ${x.rows.length}`}</small><b>${catalog[x.id].name}</b>
  ${r?`<em>${r.weight!==''&&Number.isFinite(number(r.weight))?asKg(number(r.weight))+' кг × ':''}${esc(r.reps)||'—'} повт.</em>`:''}</span>${icon('right',19)}</button>
  ${cta('skipRest','Закончить отдых')}
  ${rate?effortPicker(lastExercise,lastIndex):`<label class="restSetup">Отдых между подходами${restChoices()}</label>`}
 </div>`
}
function gym(){
 if(restActive())return breakView()
 const a=db.active,i=a.position||0,x=a.ex[i],e=catalog[x.id],item=a.plan.items[i]
 const all=a.ex.flatMap(x=>x.rows),total=all.length,done=all.filter(r=>r.done).length
 const j=x.rows.findIndex(r=>!r.done),row=x.rows[j],complete=x.rows.filter(r=>r.done).length
 const step=stepFor(x.id),prev=lastSets(x.id)[0],previous=prev?.rows[Math.min(j<0?0:j,prev.rows.length-1)]
 const knob=(field,label,delta)=>`<div class="knob"><small>${label}</small><div>
  <button data-act="bump" data-k="${field}" data-n="${-delta}" aria-label="Уменьшить ${label}">${icon('minus',19)}</button>
  <span class="numberWindow"><input data-field="${field}" data-i="${i}" data-j="${j}" inputmode="${field==='reps'?'numeric':'decimal'}" aria-label="${label}" placeholder="—" maxlength="${field==='weight'?8:3}" autocomplete="off" value="${esc(row[field]).replace('.',',')}"></span>
  <button data-act="bump" data-k="${field}" data-n="${delta}" aria-label="Увеличить ${label}">${icon('plus',19)}</button></div></div>`
 const last=previous?`Прошлый раз · ${asKg(number(previous.weight))} кг × ${esc(previous.reps)}`:loadFor(item).kg===null?'Подобрать рабочий вес':'Ориентир · '+loadFor(item).label
 const active=j!==-1?j+1:0
 return `<div class="gymMain" data-focus="${x.id}">
  <div class="gymTop">${btn('home','down','Свернуть тренировку','','square glass')}
   <button class="watch" data-act="freezeSession" aria-labelledby="timer pauseLabel">${icon('pause',16)}<span class="elapsedWindow"><b id="timer" role="timer"></b></span><span id="pauseLabel" class="spoken">Приостановить тренировку</span></button>
   ${btn('showQueue','list','Упражнения тренировки','','square glass')}</div>
  <button class="gymPath" data-act="showQueue" aria-labelledby="exerciseNumber exerciseTally"><span class="pathMarks">${a.ex.map((v,k)=>`<i class="${i===k?'currentMove':''}" style="--pct:${100*v.rows.filter(r=>r.done).length/v.rows.length}%"></i>`).join('')}</span>
  <span class="spoken" id="exerciseTally">Выбрать упражнение, выполнено ${done} из ${total} подходов</span><span id="exerciseNumber" class="overline">Упражнение ${i+1} из ${a.ex.length} · ${item.min===item.max?item.min:item.min+'–'+item.max} повт.</span></button>
  <h1 class="exerciseTitle ${e.name.length>26?'longExercise':''}">${e.name}</h1>
  <button data-act="setLog" class="phase" aria-label="${active?'Подход':'Готово'} ${active||complete}/${x.rows.length}. Посмотреть записи">${plate(complete,x.rows.length,'session',active)}</button>
  ${row?`<button class="lastTry" data-act="${previous||loadFor(item).kg!==null?'targets':'calibrate'}" data-x="${i}">${last}${icon('right',15)}</button>
  <div class="knobs">${knob('weight',liftUnit(x.id)==='кг'?'Вес, кг':liftUnit(x.id),step)}${knob('reps','Повторы',1)}</div>
  <div class="tuneRow"><button class="adjustStep" data-act="step" data-x="${i}">Шаг <b>${asKg(step)} кг</b>${icon('down',15)}</button><label>${icon('timer',18)}Отдых ${restChoices()}</label></div>
  ${cta('done','Подход выполнен',`data-x="${i}" data-j="${j}"`,'check')}`:
  `<div class="completed"><h2>Все подходы отмечены</h2>${effortPicker(x,i)}<button class="link" data-act="setLog">Мои подходы ${icon('right',15)}</button></div>
  ${cta(done===total?'finish':'nextExercise',done===total?'Завершить тренировку':'Дальше')}`}
  <div class="gymFooter"><button data-act="tech" data-x="${x.id}">${icon('book',19)}Техника</button><button data-act="tools">${icon('menu',22)}Ещё</button><button data-act="finish">${icon('flag',17)}Завершить</button></div>
 </div>`
}
function setLog(){
 const a=db.active,i=a.position,x=a.ex[i]
 const list=x.rows.map((r,j)=>`<div class="record" data-key="set${j}"><span>${j+1}</span><b>${r.done?asKg(number(r.weight))+' кг × '+esc(r.reps):'Впереди'}</b>
 ${r.done?`<button class="link" data-act="undoRow" data-x="${i}" data-j="${j}">Исправить ${icon('undo',16)}</button>`:''}</div>`).join('')
 modal(`<h2>Мои подходы</h2><p>${catalog[x.id].name}</p>${list}
 ${(x.warm||[]).map((w,n)=>`<button data-act="undoWarm" data-x="${n}" class="exercise"><b>Разминка · ${esc(w.weight)} × ${esc(w.reps)}</b>${icon('close',17)}</button>`).join('')}
 <div class="actions"><button class="primary" data-act="more" data-x="${i}">${icon('plus',17)} Добавить подход</button><button class="outline" data-act="table">Все подходы</button></div>`)
}
function gymTools(){
 const a=db.active
 modal(`<h2>В зале</h2><div class="menuLinks">${[['table','table','Все подходы'],['setLog','check','Подходы упражнения'],['targets','target','Цель и рабочий вес'],['warm','plus','Добавить разминку'],['plates','dumb','Калькулятор блинов'],['busy','swap','Тренажёр занят'],['restStart','timer','Запустить отдых'],['discard','close','Отменить тренировку']].map(rowButton).join('')}</div>`)
}
function sessionElapsed(a){
 return Math.max(0,Math.floor(((a.pausedAt||Date.now())-a.started-(a.pauseMs||0))/1000))
}
function pauseWorkout(){
 const a=db.active
 if(!a)return
 if(!a.pausedAt){a.pausedAt=Date.now();persist()}
 tick()
 modal(`<h2>Тренировка на паузе</h2><p>${esc(a.plan.name)} · ${secLabel(sessionElapsed(a))}</p>${cta('resumeSession','Продолжить','','play')}<div class="actions pauseActions"><button class="outline" data-act="home">${icon('home',17)} К плану</button><button class="outline" data-act="finish">${icon('flag',17)} Завершить</button></div>`)
 dlg.dataset.paused='true'
}
function resumeWorkout(){
 const a=db.active
 if(!a?.pausedAt)return
 a.pauseMs=(a.pauseMs||0)+Math.max(0,Date.now()-a.pausedAt);a.pausedAt=0;persist();tick()
}
function adjustRest(amount){
 const a=db.active
 if(!a||!restActive())return
 if(amount===0){
  if(a.frozen){a.restUntil=Date.now()+1000*a.frozen;a.frozen=0}
  else {a.frozen=leftRest(a);a.restUntil=0}
 }else{
  const left=leftRest(a),next=Math.min(3599,left+amount)
  if(next<=0){stopRest();return}
  if(a.frozen)a.frozen=next
  else a.restUntil+=1000*(next-left)
  a.restDuration=Math.min(3599,Math.max(next,(a.restDuration||left)+next-left))
 }
 persist()
 if(!amount)render()
 else {
  $('.restText small').textContent='из '+secLabel(a.restDuration)
  restTick()
 }
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button[data-act]')
 if(!el)return
 const {act,x,date,j}=el.dataset
 switch(act){
 case 'pickDay':pickedDate=date;render();break
 case 'reviewDay':reviewDay(x,date);break
 case 'openWeek':openWeek();break
 case 'tools':gymTools();break
 case 'setLog':setLog();break
 case 'undoRow':dlg.close();toggle(+x,+j);break
 case 'undoSet':{
  const prev=db.active?.lastSet
  if(prev&&db.active.ex[prev[0]]?.rows[prev[1]]?.done)toggle(...prev)
  else stopRest(false)
  break
 }
 case 'targets':{
  const a=db.active,i=a.position,item=a.plan.items[i]
  modal(`<h2>Цель и вес</h2><p>${catalog[item.id].name}</p>${smartInfo(item)}${advice(item,i)}<button class="outline" data-act="setLog">Мои подходы ${icon('right',17)}</button>`)
  break
 }
 case 'freezeSession':pauseWorkout();break
 case 'resumeSession':resumeWorkout();dlg.close();break
 case 'holdRest':adjustRest(0);break
 case 'adjust':adjustRest(+x);break
 }
})
let swipe
document.addEventListener('touchstart',ev=>{
 swipe=null
 if(ev.touches.length!==1||!ev.target.closest('.days,.plateTap')||dlg.open)return
 swipe={x:ev.touches[0].clientX,y:ev.touches[0].clientY}
},{passive:true})
document.addEventListener('touchcancel',()=>swipe=null,{passive:true})
document.addEventListener('touchend',ev=>{
 if(!swipe||page!=='home'||dlg.open)return
 const delta=ev.changedTouches[0].clientX-swipe.x,dy=ev.changedTouches[0].clientY-swipe.y
 swipe=null
 if(Math.abs(delta)>58&&Math.abs(delta)>2.3*Math.abs(dy))switchWeek(delta<0?1:-1)
},{passive:true})
function confirmAction(message){
 return new Promise(resolve=>{
  const pop=document.createElement('dialog')
  pop.id='approval';pop.setAttribute('aria-labelledby','approvalLabel')
  const destructive=/удалить|отменить начатое/i.test(message)
  const label=destructive?'Удалить':message.startsWith('Сохранить')?'Сохранить':'Заменить'
  pop.innerHTML=`<h2 id="approvalLabel">${esc(message)}</h2><div class="actions"><button class="outline" value="cancel" autofocus>Назад</button><button class="${destructive?'danger':'primary'}" value="ok">${label}</button></div>`
  document.body.append(pop)
  pop.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pop.close(b.value)})
  pop.addEventListener('close',()=>{pop.remove();resolve(pop.returnValue==='ok')},{once:true})
  pop.showModal()
  formaMotion.pop(pop)
 })
}
function handleBack(){
 if($('#approval')?.open){$('#approval').close();return true}
 if($('#choiceSheet')?.open){formaControls.dismiss();return true}
 if(dlg.open){formaMotion.close();return true}
 if(page==='session'&&!gymMode){gymMode=true;go('session');return true}
 if(page==='map'){formaAtlas.back();return true}
 if(page!=='home'){go('home');return true}
 if(pickedDate){pickedDate='';render();return true}
 return false
}
