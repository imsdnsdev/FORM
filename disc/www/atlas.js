'use strict';
// Forma body map. Zone IDs are stable and never written to workout history.
// A zone is a training area, a muscle or a part of one, not a medical measurement.
const formaAtlas=(()=>{
 const sections=[
  ['Шея и плечи',[
   ['neck','Шея спереди','Грудино-ключично-сосцевидная мышца','кивательная'],
   ['nape','Шея сзади','Разгибатели шеи','затылок ременная'],
   ['deltA','Передняя дельта','Передний пучок дельтовидной мышцы'],
   ['deltM','Средняя дельта','Средний пучок дельтовидной мышцы','боковые дельты'],
   ['deltP','Задняя дельта','Задний пучок дельтовидной мышцы'],
   ['cuff','Вращательная манжета','Подостная и малая круглая мышцы','ротаторы плеча ротаторная манжета']
  ]],
  ['Грудь и корпус',[
   ['pecHi','Верх груди','Ключичная часть большой грудной мышцы'],
   ['pec','Середина груди','Грудинная часть большой грудной мышцы'],
   ['pecLo','Низ груди','Нижние пучки большой грудной мышцы'],
   ['serratus','Передняя зубчатая','Зубчатая мышца у рёбер','кор'],
   ['abs','Пресс','Прямая мышца живота','верх нижний пресс кор'],
   ['oblique','Косые мышцы','Боковая стенка живота','косая пресс кор'],
   ['core','Глубокий пресс','Поперечная мышца живота','живот кор']
  ]],
  ['Спина',[
   ['trapHi','Верх трапеции','Верхние пучки трапециевидной мышцы','трапеция'],
   ['trapMid','Середина трапеции','Средние пучки трапециевидной мышцы','трапеция'],
   ['trapLo','Низ трапеции','Нижние пучки трапециевидной мышцы','трапеция'],
   ['rhomboid','Ромбовидные','Большая и малая ромбовидные мышцы','лопатки'],
   ['teres','Большая круглая','Область у нижнего края лопатки'],
   ['lat','Широчайшие','Широчайшие мышцы спины','крылья'],
   ['erector','Разгибатели спины','Мышцы, выпрямляющие позвоночник','поясница поясничные']
  ]],
  ['Руки',[
   ['biceps','Бицепс','Двуглавая мышца плеча'],
   ['brachial','Брахиалис','Плечевая мышца под бицепсом'],
   ['tricepsLong','Трицепс · длинная','Длинная головка трёхглавой мышцы плеча'],
   ['tricepsL','Трицепс · наружная','Латеральная головка трицепса'],
   ['tricepsM','Трицепс · внутренняя','Медиальная головка трицепса'],
   ['brachio','Плечелучевая','Наружный край предплечья','брахиорадиалис предплечья'],
   ['flex','Сгибатели кисти','Внутренняя сторона предплечья','предплечья запястья'],
   ['ext','Разгибатели кисти','Наружная сторона предплечья','предплечья запястья'],
   ['grip','Кисть и хват','Мышцы кисти и пальцев','ладони']
  ]],
  ['Таз и бёдра',[
   ['glute','Большая ягодичная','Основная часть ягодиц','ягодицы'],
   ['gluteM','Средняя ягодичная','Верхнебоковая часть ягодиц','ягодицы отводящие'],
   ['gluteS','Малая ягодичная','Глубокая мышца сбоку таза','ягодицы отводящие'],
   ['hip','Сгибатели бедра','Подвздошно-поясничная мышца','тазобедренные'],
   ['tfl','Наружная часть бедра','Напрягатель широкой фасции бедра','отводящие'],
   ['adductor','Приводящие','Внутренняя поверхность бедра','аддукторы'],
   ['sartorius','Портняжная','Косая полоса на передней стороне бедра'],
   ['rectus','Квадрицепс · центр','Прямая мышца бедра','передняя поверхность бедра'],
   ['vastusL','Квадрицепс · снаружи','Латеральная широкая мышца бедра','передняя поверхность бедра внешняя'],
   ['vastusM','Квадрицепс · изнутри','Медиальная широкая мышца бедра','передняя поверхность бедра внутренняя'],
   ['vastusI','Квадрицепс · глубже','Промежуточная широкая мышца бедра','передняя поверхность бедра'],
   ['hamL','Бицепс бедра','Двуглавая мышца бедра','задняя поверхность бедра'],
   ['hamM','Задняя часть бедра','Полусухожильная и полуперепончатая мышцы','задняя поверхность бедра']
  ]],
  ['Голени и стопы',[
   ['calfM','Икры · внутри','Медиальная головка икроножной мышцы'],
   ['calfL','Икры · снаружи','Латеральная головка икроножной мышцы'],
   ['soleus','Камбаловидная','Глубокая мышца под икроножной','икры голень'],
   ['shin','Передняя голень','Передняя большеберцовая мышца','голень'],
   ['fibula','Наружная голень','Малоберцовые мышцы','голень перонеальные'],
   ['foot','Стопа','Короткие мышцы стопы','стопы пальцы']
  ]]
 ]
 const zones=Object.fromEntries(sections.flatMap(([section,items])=>items.map(([id,label,full,keywords=''])=>[id,{id,section,label,full,keywords}])))
 // Only these links drive the map. Indirect work is always labelled separately.
 const chest='pecHi pec pecLo',tri='tricepsLong tricepsL tricepsM',quad='rectus vastusL vastusM vastusI',ham='hamL hamM'
 const press=[chest,`deltA ${tri} serratus`],overhead=['deltA deltM',`${tri} trapHi trapLo serratus`]
 const curl=['biceps brachial','brachio flex grip']
 const row=['lat rhomboid trapMid','deltP teres trapLo biceps brachial brachio flex grip']
 const load={
  'bench-press':press,'incline-bench-press':['pecHi pec',`deltA ${tri} serratus`],
  'dumbbell-incline-press':['pecHi pec',`deltA ${tri} serratus`],
  'machine-chest-fly':[chest,'deltA'],'machine-chest-press':press,'hammer-chest':press,
  'lat-pulldown-with-pronated-grip':['lat teres','rhomboid trapMid trapLo deltP biceps brachial brachio grip'],
  'cable-close-grip-seated-row':row,'dumbbell-row':[row[0],row[1]+' oblique erector'],
  'straight-arm-lat-pulldown':['lat teres','deltP tricepsLong abs'],
  'squat':[quad+' glute','adductor erector abs oblique core gluteM gluteS soleus'],
  'leg-press':[quad+' glute','adductor'],'leg-extension':[quad],
  'romanian-deadlift':[ham+' glute','erector adductor lat core grip flex'],
  'seated-leg-curl':[ham,'calfL calfM sartorius'],
  'standing-calf-raise':['calfM calfL soleus','fibula foot'],
  'seated-dumbbell-shoulder-press':overhead,'machine-shoulder-press':overhead,
  'dumbbell-lateral-raise':['deltM','trapHi trapLo serratus cuff'],
  'reverse-machine-fly':['deltP','trapMid rhomboid cuff'],
  'barbell-curl':curl,'barbell-preacher-curl':curl,
  'hammer-curl':['brachial brachio biceps','flex grip'],
  'reverse-barbell-curl':['brachio brachial','biceps ext grip'],
  'tricep-pushdown-with-rope':[tri],'overhead-cable-triceps-extension':[tri],
  'crunch':['abs','oblique'],'weighted-crunch':['abs','oblique'],
  'cable-crunch':['abs','oblique'],'hanging-knee-raise':['hip abs','oblique tfl sartorius grip']
 }
 const byExercise=Object.fromEntries(Object.entries(load).map(([id,[a,b]])=>[id,{primary:a.split(' '),secondary:b?b.split(' '):[]}]))
 const connections=Object.fromEntries(Object.keys(zones).map(id=>[id,Object.entries(byExercise).filter(([,v])=>v.primary.includes(id)||v.secondary.includes(id)).map(([key,v])=>({id:key,direct:v.primary.includes(id)})).sort((a,b)=>+b.direct-+a.direct)]))
// One half per view. Both halves share the same focus and hit target.
 const base={
  head:'M132 45Q131 13 160 13Q189 13 188 45L185 66 172 82Q160 90 148 82L135 66Z',
  backHead:'M132 45Q131 13 160 13Q189 13 188 45L184 64 169 73H151L136 64Z',
  knee:'M99 462L112 454 132 459 137 472 128 486 111 482Z',
  ankle:'M94 584L112 587 114 604 92 607Z',
  elbow:'M41 225L63 228 66 239 52 247 37 237Z',
  wrist:'M20 300L37 304 36 311 17 308Z'
 }
 const common={
  deltM:'M87 112Q61 110 56 136L51 166 65 156Q69 127 87 112Z',
  brachio:'M42 228Q24 237 21 265L18 299 26 300 43 257 51 238Z',
  grip:'M17 306L9 320 8 341 17 353 26 352 22 330 27 324 30 339Q35 342 36 333L36 311Z'
 }
 const front={
  neck:'M139 75L148 83 159 88V119L142 105Z',
  trapHi:'M138 85L140 106 151 118 92 110 126 98Z',
  ...common,
  deltA:'M92 111L109 115 93 141 87 158 66 156Q73 125 92 111Z',
  pecHi:'M109 115L148 120 159 127 159 143 96 138Z',
  pec:'M96 139L159 144 159 168 112 172 89 158Z',
  pecLo:'M91 160L112 173 159 170 159 182Q126 195 102 181Z',
  serratus:'M99 180L128 190 130 207 106 199Z M106 200L130 210 130 225 110 217Z',
  abs:'M130 190L159 185 159 211 133 210Z M133 212L159 213 159 235 135 233Z M135 235L159 237 159 258 135 256Z M135 258L159 260 159 295 135 276Z',
  oblique:'M110 219L132 227 133 278 108 264 113 245Z',
  core:'M108 266L133 280 159 299 159 319 119 290Z',
  biceps:'M66 159L87 161Q87 196 63 223L51 215Q48 185 66 159Z',
  brachial:'M52 167L63 161Q47 192 49 216L54 222 42 228 44 199Z M84 195Q82 219 67 232L60 226 70 219Z',
  flex:'M53 238L65 233Q62 259 36 302L27 300 47 254Z',
  hip:'M107 268L121 293 153 319 132 326 102 290Z',
  tfl:'M101 291L120 316 97 350 92 341Z',
  adductor:'M133 328L158 321 157 370 146 411 140 370Z',
  sartorius:'M122 314L132 329 141 384 147 412 138 439 136 390Z',
  rectus:'M122 320Q135 357 133 384L119 424 105 371Z',
  vastusL:'M92 344L97 353 111 334 103 372 116 425 111 456 97 437Q83 386 92 344Z',
  vastusM:'M135 387L136 433 139 445 132 458 121 446 120 427Z',
  vastusI:'M116 430L120 429 120 447 128 456 112 453Z',
  shin:'M107 483L130 489 124 528 111 585 101 583 108 526Z',
  fibula:'M101 470L106 484 106 531 99 583 92 582 90 522Z',
  soleus:'M130 491L135 512 122 555 114 580 119 545Z',
  foot:'M91 603L112 603 117 627 113 641 81 640 74 634 76 626Z'
 }
 const back={
  nape:'M139 66L151 75 159 75 159 105 138 88Z',
  trapHi:'M138 90L159 108 159 140 97 112 127 99Z',
  ...common,
  deltP:'M91 112Q71 130 66 155L90 159 108 121Z',
  trapMid:'M106 118L159 143 159 171 128 153 113 132Z',
  trapLo:'M129 156L159 174 159 222 145 210Z',
  rhomboid:'M113 136L126 155 140 202 118 184 111 164Z',
  cuff:'M109 122L112 160 91 158Z',
  teres:'M91 160L111 163 118 185 99 178Z',
  lat:'M99 180L119 187 143 209 132 270 112 253 109 217Z',
  erector:'M145 213L159 226 159 302 133 275Z',
  tricepsLong:'M71 160L88 163 83 194 68 220 62 211Z',
  tricepsL:'M52 168L69 158 61 207 49 223 42 225 44 199Z',
  tricepsM:'M61 211L68 222 64 232 51 227Z',
  ext:'M52 239L65 233Q64 257 37 302L28 300Z',
  gluteM:'M110 255L132 273 151 298 119 291 102 302Z',
  gluteS:'M102 304L118 294 103 326 95 332Z',
  glute:'M120 293L159 304 159 340 145 355Q116 351 95 335L105 327Z',
  tfl:'M94 338L103 345 95 383 88 374Z',
  hamL:'M105 345L130 354 121 402 108 459 97 447 89 378 96 385Z',
  hamM:'M132 355L144 357 153 387 134 458 116 451Z',
  adductor:'M146 356L159 344 155 381Z',
  calfL:'M100 462L114 456 116 512 100 537 90 526 91 496Z',
  calfM:'M116 456L133 463 138 509 123 539 117 515Z',
  soleus:'M91 528L101 541 116 518 123 542 113 584 92 582Z',
  foot:'M91 603L113 603 118 626 114 641 88 641 74 635 78 620Z'
 }
 const anatomy={front,back}
 const isLower=id=>['Таз и бёдра','Голени и стопы'].includes(zones[id].section)
 const ordered=Object.keys(zones)
 let selected='pec',view='both',half='top',snapshot={}
 const hasSide=(id,side)=>Object.hasOwn(anatomy[side],id)
 function collect(){
  const stats={},today=todayDay()
  for(const id of ordered)stats[id]={direct:0,indirect:0,sessions:[],age:null,shade:'never'}
  for(const l of db.logs){
   const age=ageOf(l,today)
   if(age<0)continue
   const byZone=new Map()
   for(const e of l.ex){
    const roles=byExercise[e.id]
    if(!roles||!e.rows.length)continue
    for(const [role,ids] of Object.entries(roles))for(const id of ids){
     const s=stats[id]
     if(age<7)s[role==='primary'?'direct':'indirect']+=e.rows.length
     if(!byZone.has(id))byZone.set(id,[])
     byZone.get(id).push(e)
    }
   }
   for(const [id,ex] of byZone){
    const s=stats[id]
    if(s.age===null||age<s.age){
     s.age=age;s.shade=age<=1?'fresh':age<=3?'recent':'older'
    }
    if(s.sessions.length<3||l.ended>s.sessions.at(-1).l.ended){
     s.sessions.push({l,ex})
     s.sessions.sort((a,b)=>b.l.ended-a.l.ended)
     s.sessions.length=Math.min(3,s.sessions.length)
    }
   }
  }
  return stats
 }
const sideLabel={both:'Обзор',front:'Спереди',back:'Сзади'}
 const dot=s=>`<i class="dot ${s}" aria-hidden="true"></i>`
 const recent=s=>s.age===null?'Нет записей':s.age===0?'Сегодня':s.age===1?'Вчера':fmt(new Date(s.sessions[0].l.ended),false)
 const summary=s=>`${recent(s)} · ${setCount(s.direct+s.indirect)} за 7 дней`
 const visibleZones=(side,part)=>ordered.filter(id=>!side||side==='both'||hasSide(id,side)&&isLower(id)===(part==='bottom'))
 const twin=d=>`<path d="${d}"/><path d="${d}" transform="translate(320 0) scale(-1 1)"/>`
 const mirror=(side,active,part,preview=false)=>{
  const all=part==='all',top=part==='top'
  const box=all?'0 4 320 644':top?'0 7 320 354':'32 243 256 410'
  const body=`<g class="joint"><path d="${side==='front'?base.head:base.backHead}"/>${twin(base.knee+base.ankle+base.elbow+base.wrist)}</g>`
  const regions=Object.entries(anatomy[side]).map(([id,path])=>{
   const focus=active===id,other=!all&&isLower(id)===top,s=snapshot[id],z=zones[id]
   if(preview)return `<g class="${active.includes(id)?'miniLit':''}">${twin(path)}</g>`
   if(other)return `<g class="outOfFrame" aria-hidden="true">${twin(path)}</g>`
   return `<g class="${s.shade}${focus?' focused':''}" data-region="${id}" data-side="${side}" role="button" aria-pressed="${focus}" aria-label="${z.label}, ${summary(s)}" tabindex="${focus?0:-1}"><title>${z.label}</title>${twin(path)}</g>`
  }).join('')
  return `<svg class="${preview?'miniBody':'anatomy'}" viewBox="${box}" preserveAspectRatio="xMidYMid meet" ${preview?'aria-hidden="true"':`role="group" aria-label="${sideLabel[side]}" data-view="${side}"`}>${body}${regions}</svg>`
 }
 function stage(){
  const both=view==='both'
  const pair=both?['front','back']:[view]
  return `<div class="atlasField${both?'':' magnified'}">${pair.map(side=>mirror(side,selected,both?'all':half)).join('')}</div>
  <div class="atlasFoot">${both?pair.map(side=>`<button data-act="enlargeZone" data-x="${side}">${sideLabel[side]}${icon('zoomZone',16)}</button>`).join(''):
  ['top','bottom'].map((part,i)=>`<button data-act="zoneHeight" data-x="${part}" aria-pressed="${half===part}">${icon(i?'down':'up',16)}${i?'Низ тела':'Верх тела'}</button>`).join('')}</div>`
 }
 const legend=()=>`<div class="keyline" aria-label="Последняя нагрузка">${[['fresh','0–1 день'],['recent','2–3 дня'],['older','4+ дней'],['never','Нет записей']].map(([k,t])=>`<span>${dot(k)}${t}</span>`).join('')}</div>`
 function detail(){
   const z=zones[selected],s=snapshot[selected]
   const matches=connections[selected]
   const exercises=matches.map(({id,direct})=>{
    const e=catalog[id]
    return `<button class="exercise" data-act="tech" data-x="${e.id}"><b>${e.name}<small>${direct?'Основная':'Дополнительная'} · ${e.gear}</small></b><span class="round">${icon('play',14)}</span></button>`
   }).join('')
   const panel=`<article class="panel muscleData">
    <div class="zoneControls">
     ${btn('zonePrev','left','Предыдущая мышца','','square')}
     <button class="zoneName" data-act="zoneList" title="Выбрать мышцу"><small>${z.section}</small><strong>${z.label}</strong></button>
     ${btn('zoneNext','right','Следующая мышца','','square')}
    </div>
    <div class="zoneStats">
     <b>${setCount(s.direct+s.indirect)} за 7 дней</b>
     <b>${dot(s.shade)}${recent(s)}</b>
    </div>
    <div class="counts${s.direct+s.indirect?'':' noLoad'}"><span>Основная <b>${s.direct}</b></span><i style="--pct:${(100*s.direct/Math.max(1,s.direct+s.indirect)).toFixed(2)}%"></i><span>Доп. <b>${s.indirect}</b></span></div>
   </article>`
   const related=`<div class="zoneMatches">
    <div class="row"><h2>Упражнения</h2><button class="link" data-act="library">Все ${icon('right',16)}</button></div>
    <div class="zoneCaption">${z.full}</div>
    ${matches.length?`<div class="list">${exercises}</div>`:`<p class="panel">В библиотеке пока нет упражнений для этой зоны.</p>`}
    ${s.sessions.length?`<h2>Из журнала</h2>${s.sessions.map(({l,ex})=>`<section class="panel"><small>${dateLabel(l)}</small>${ex.map(e=>`<div class="maplog"><b>${catalog[e.id].name}</b><small>${describeSets(e)}</small></div>`).join('')}</section>`).join('')}`:''}
    <details class="panel atlasHelp"><summary>Как читается карта</summary>
     <p>Цвет показывает, когда ты в последний раз работал с зоной. Контур отмечает выбранную мышцу. Данные берутся из сохранённых тренировок.</p>
     <p>Для каждой зоны учитываем основные и дополнительные движения отдельно. В одном подходе могут работать несколько мышц. Поэтому показатели разных зон не складываются.</p>
     <p>На рисунке показаны ${ordered.length} тренировочных зон. Глубокие мышцы обозначены условно на поверхности. Карта не оценивает степень восстановления.</p>
    </details>
    <button class="outline" data-act="progress">${icon('graph',18)}Статистика тренировок</button>
   </div>`
   return {panel,related}
 }
 function screen(){
  snapshot=collect()
  const {panel,related}=detail()
  return `<div class="atlasOverview"><div class="mapToolbar"><header class="atlasHead">${btn('library','left','К упражнениям')}<h1>Карта мышц</h1><button class="outline" data-act="zoneList" aria-label="Список мышц">${icon('list',17)}Список</button></header>
   <div class="atlasTabs" role="group" aria-label="Ракурс">
    <i aria-hidden="true"></i>${Object.entries(sideLabel).map(([id,label])=>`<button data-act="zoneView" data-x="${id}" aria-pressed="${view===id}">${label}</button>`).join('')}
   </div></div>
   <div class="zoneStage">${stage()}</div>${legend()}
   <div class="zoneAnnounce" role="status" aria-atomic="true"></div>
   <div id="atlasInfo">${panel}</div></div><div id="atlasRelated">${related}</div>`
 }
 function fillIndex(q=''){
  const output=dlg.querySelector('#zoneIndex')
  if(!output)return
  const filter=normalize(q).split(/\s+/).filter(Boolean)
  const groups=sections.map(([section,items])=>{
   const list=items.filter(([id])=>{
    const z=zones[id],term=normalize([z.section,z.label,z.full,z.keywords].join(' '))
    return filter.every(word=>term.includes(word))
   })
   if(!list.length)return ''
   return `<section><h3>${section}</h3>${list.map(([id,label,full])=>`<button class="zoneChoice" data-act="region" data-x="${id}" aria-pressed="${id===selected}">
   ${dot(snapshot[id].shade)}<span>${label}<small>${full}</small></span>${id===selected?icon('check',19):icon('right',14)}</button>`).join('')}</section>`
  })
  output.innerHTML=groups.join('')||'<p class="panel">Нет совпадений. Попробуй другую мышцу или часть тела.</p>'
  formaMotion.list(output,'.zoneChoice')
 }
 function index(){
   modal(`<h2>Все зоны <span class="totalZones">${ordered.length}</span></h2>
    <label class="search atlasFind">${icon('search')}<input type="search" id="findZone" placeholder="Например, плечи или икры" aria-label="Поиск по мышцам"></label>
    <div id="zoneIndex"></div>`)
   fillIndex()
 }
 const slide=(el,frames,ms=285)=>{
  if(!prefersLessMotion())el?.animate?.(frames,{duration:ms,easing:'cubic-bezier(.2,.82,.22,1)'})
 }
 function choose(id,opts={}){
  if(!Object.hasOwn(zones,id)||page!=='map')return
  const before=main.querySelector('.zoneStage')
  const oldView=view,oldPart=half,oldId=selected
  if(opts.view)view=opts.view
  if(view!=='both'){
   if(opts.view||opts.part){
    half=opts.part||half
    if(!hasSide(id,view)||isLower(id)!==(half==='bottom')){
     id=half==='bottom'?(view==='front'?'rectus':'glute'):(view==='front'?'pec':'lat')
    }
   }else{
    if(!hasSide(id,view))view=hasSide(id,'front')?'front':'back'
    half=isLower(id)?'bottom':'top'
   }
  }else if(!opts.part)half=isLower(id)?'bottom':'top'
  selected=id
  const changeView=oldView!==view||view!=='both'&&oldPart!==half
  if(changeView){
   const active=document.activeElement
   const refocus=active.closest('.zoneStage')&&active.dataset.act
   const was=before.querySelector(`.anatomy[data-view="${view==='both'?oldView:view}"]`)?.getBoundingClientRect()
   before.innerHTML=stage()
   if(refocus)before.querySelector(`[data-act="${refocus}"][data-x="${active.dataset.x}"]`)?.focus({preventScroll:true})
   for(const node of main.querySelectorAll('.atlasTabs button'))node.setAttribute('aria-pressed',String(node.dataset.x===view))
   const illustration=before.querySelector(`.anatomy[data-view="${view==='both'?oldView:view}"]`)
   if(oldView===view){
    slide(illustration,[{translate:half==='top'?'0 -32%':'0 32%',opacity:.18},{translate:'0 0',opacity:1}],330)
   }else if(was&&illustration){
    const rect=illustration.getBoundingClientRect()
    const dx=was.x+was.width/2-rect.x-rect.width/2
    slide(illustration,[{translate:`${dx}px 0`,scale:view==='both'?1.42:.62,opacity:.27},{translate:'0 0',scale:1,opacity:1}],395)
    before.querySelectorAll('.anatomy').forEach(el=>{if(el!==illustration)slide(el,[{opacity:0},{opacity:1}],360)})
   }else slide(illustration,[{scale:'.84 1',opacity:.21},{scale:'1',opacity:1}],295)
   formaMotion.list(before,'.atlasFoot button')
  }else if(id!==oldId){
   before.querySelectorAll('[data-region].focused,[data-region="'+id+'"]').forEach(node=>{
    const match=node.dataset.region===id
    node.setAttribute('aria-pressed',String(match))
    node.classList.toggle('focused',match);node.setAttribute('tabindex',match?'0':'-1')
   })
  }
  if(id!==oldId){
   const token=document.activeElement?.closest('#atlasInfo button')?.dataset.act
   const {panel,related}=detail()
   $('#atlasInfo').innerHTML=panel
   $('#atlasRelated').innerHTML=related
   if(['zonePrev','zoneNext','zoneList'].includes(token))$('#atlasInfo [data-act="'+token+'"]')?.focus({preventScroll:true})
   const dy=opts.direction?-13*opts.direction:0
   slide($('.zoneName strong'),[{translate:`${dy}px ${dy?0:6}px`,opacity:0},{translate:'0 0',opacity:1}])
   formaMotion.list(main,'.zoneStats b,.zoneCaption,.zoneMatches .exercise,.maplog')
   $('.zoneAnnounce').textContent=zones[id].label+', '+zones[id].full+'. '+summary(snapshot[id])
  }
  if(opts.keyboard){
   const side=opts.side&&hasSide(id,opts.side)?`[data-side="${opts.side}"]`:''
   before.querySelector(`[data-region="${id}"]${side}`)?.focus({preventScroll:true})
  }else if(changeView&&opts.view&&opts.view!=='both'&&!before.contains(document.activeElement)&&document.documentElement.classList.contains('usingKeys')){
   main.querySelector(`.atlasTabs button[data-x="${view}"]`)?.focus({preventScroll:true})
  }
 }
 function advance(step,keyboard=false,side){
  const pool=visibleZones(view,half)
  choose(pool[(pool.indexOf(selected)+pool.length+step)%pool.length],{keyboard,direction:step,side})
 }
 function fromIndex(id){
   if(!Object.hasOwn(zones,id))return
   if(page!=='map'){selected=id;view='both';half=isLower(id)?'bottom':'top';go('map');return}
   if(dlg.open)dlg.close()
   choose(id)
   if(document.documentElement.classList.contains('usingKeys'))$('.zoneName')?.focus({preventScroll:true})
   main.querySelector('.atlasHead')?.scrollIntoView({block:'nearest',behavior:prefersLessMotion()?'instant':'smooth'})
 }
 function exerciseStrip(id){
  const binding=byExercise[id]
  if(!binding)return ''
  const {primary,secondary}=binding
  const names=ids=>ids.map(k=>`<button data-act="showZone" data-x="${k}">${zones[k].label}${icon('northeast',12)}</button>`).join('')
  return `<details class="techMuscles panel"><summary>Какие мышцы работают</summary>
    <div class="techPair">${mirror('front',primary,'all',true)}${mirror('back',primary,'all',true)}</div>
    <h3>Основная нагрузка</h3><div>${names(primary)}</div>
    ${secondary.length?`<h3>Дополнительная</h3><div>${names(secondary)}</div>`:''}</details>`
 }
 document.addEventListener('keydown',e=>{
  const item=e.target.closest?.('[data-region]')
  if(!item||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key===' '||e.key==='Enter'){e.preventDefault();choose(item.dataset.region,{keyboard:true,side:item.dataset.side})}
  else if(['ArrowRight','ArrowDown','ArrowUp','ArrowLeft'].includes(e.key)){e.preventDefault();advance(['ArrowRight','ArrowDown'].includes(e.key)?1:-1,true,item.dataset.side)}
 })
 document.addEventListener('input',e=>{if(e.target.id==='findZone')fillIndex(e.target.value)})
 // Touch browsers can retarget a very thin shape to a larger neighbour. Keep the
 // original screen coordinates and commit on click, never on a scroll or pinch.
 let contact=null
 document.addEventListener('pointerdown',e=>{
  contact=null
  if(!e.isPrimary||e.button!==0||page!=='map'||dlg.open)return
  const get=(x,y)=>document.elementFromPoint(x,y)
  const field=get(e.clientX,e.clientY)?.closest?.('.atlasField')
  if(!field)return
  for(const [x,y] of [[0,0],[0,-1],[0,1],[1,0],[-1,0],[0,-2],[0,2],[2,0],[-2,0]]){
   const area=get(e.clientX+x,e.clientY+y)?.closest?.('[data-region]')
   if(area&&field.contains(area)){contact={area,x:e.clientX,y:e.clientY,time:e.timeStamp};break}
  }
 },{capture:true,passive:true})
 document.addEventListener('pointercancel',()=>contact=null,true)
 document.addEventListener('click',e=>{
  const point=contact
  contact=null
  const same=point?.area.isConnected&&e.detail>0&&e.timeStamp-point.time<800&&Math.hypot(e.clientX-point.x,e.clientY-point.y)<25
  const zone=same&&e.target.closest?.('.atlasField')?point.area:e.target.closest?.('[data-region]')
  if(zone){choose(zone.dataset.region);return}
  const el=e.target.closest?.('button[data-act]')
  if(!el)return
  const {act,x}=el.dataset
  if(act==='zoneList')index()
  if(act==='region'||act==='showZone')fromIndex(x)
  if(act==='zoneNext'||act==='zonePrev')advance(act==='zoneNext'?1:-1)
  if(act==='enlargeZone'||act==='zoneView')choose(selected,{view:x,part:isLower(selected)?'bottom':'top'})
  if(act==='zoneHeight')choose(selected,{part:x})
 })
 function backAction(){
  if(view!=='both'){choose(selected,{view:'both'});return}
  go('library')
 }
 return {screen,exerciseStrip,back:backAction,zones,connections,anatomy,byExercise}
})()
