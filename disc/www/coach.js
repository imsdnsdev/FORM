'use strict';

const incline='incline-bench-press', dbIncline='dumbbell-incline-press', hammer='hammer-chest', weighted='weighted-crunch';
const baseLoads = {[hammer]:25,'machine-chest-fly':45,'barbell-preacher-curl':20,'reverse-barbell-curl':15};
const liftUnit=id=>id===hammer?'кг на сторону':catalog[id].gear.startsWith('Гантел')?'кг за гантель':id===weighted?'кг на груди':catalog[id].gear==='Штанга'?'кг с грифом':'кг';
const kgFormat=new Intl.NumberFormat('ru',{maximumFractionDigits:3});
const asKg=n=>kgFormat.format(Number(n));
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&key(new Date(d+'T12:00'))===d;
function upgrade(data){
 if(!data.coachVersion){
  const pos=data.plan.findIndex(p=>p.id===2);
  if(pos>=0&&JSON.stringify(data.plan[pos])===JSON.stringify(oldThursday))data.plan[pos]=structuredClone(chestTemplate);
 }
 data.coachVersion=2;
 data.body??={height:null,points:[]};
 data.likes??={};
 data.autoWeight??=true;
 data.increments??={};
 if(!Array.isArray(data.body.points)||!data.body.points.every(p=>dateOK(p.date)&&Number.isFinite(p.kg)&&p.kg>0&&p.kg<1000)
 ||!(data.body.height===null||Number.isFinite(data.body.height)&&data.body.height>0&&data.body.height<=300)
 ||![data.likes,data.increments].every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(id=>Object.hasOwn(catalog,id)))
 ||!Object.values(data.likes).every(x=>x===1||x===-1)||!Object.values(data.increments).every(n=>Number.isFinite(n)&&n>=.25&&n<=20)
 ||typeof data.autoWeight!=='boolean')throw Error('Повреждены данные профиля');
 data.body.points.sort((a,b)=>a.date.localeCompare(b.date));
 return gymInit(data);
}
const defaultStep=id=>catalog[id].gear.startsWith('Гантел')?1:catalog[id].gear==='Штанга'?2.5:[hammer,weighted].includes(id)?1.25:5;
const stepFor=id=>db.increments[id]??defaultStep(id);
// A saved session is immutable. A new session is prepended, and an import
// replaces the array. Keep references here and leave the on-disk format intact.
const savedIndexes=new WeakMap()
function indexSessions(logs=db.logs){
 const existing=savedIndexes.get(logs)
 if(existing&&existing.length===logs.length&&existing.first===logs[0])return existing
 const byId=new Map()
 for(const log of logs){
  for(const exercise of log.ex){
   let entry=byId.get(exercise.id)
   if(!entry){
    entry={history:[],sessions:[]}
    byId.set(exercise.id,entry)
   }
   entry.history.push(exercise)
   entry.sessions.push(log)
  }
 }
 const index={length:logs.length,first:logs[0],byId}
 savedIndexes.set(logs,index)
 return index
}
const lastSets=id=>indexSessions().byId.get(id)?.history||[];
const pressOption=id=>id===incline||id===dbIncline;
function loadFor(x){
 const {id,sets,min,max}=x;
 const step=stepFor(id);
 const history=lastSets(id), last=history[0];
 function result(kg,why){return {kg,why,label:kg===null?'Нужна проба':kg===0&&id===weighted?'Проба без диска':asKg(kg)+' '+liftUnit(id)}}
 if(!last){
  if(id===incline){
   // Интерполяция между двумя записями пользователя с запасом повторов.
   const target=Math.min(12,Math.max(8,max+2));
   const kg=Math.floor((40+(12-target)*(50-40)/(12-4))/step)*step;
   return result(max>12||kg<40?null:kg,'Твои записи со штангой — 40 × 12 и 50 × 4. Пробный вес после разминки, с запасом на первые подходы.');
  }
  if(Object.hasOwn(baseLoads,id))return result(baseLoads[id],'Твой прошлый вес. Фактических повторов пока нет, поэтому прибавки нет.');
  if(id===weighted)return result(0,'Сначала проверь 12 чистых повторов без диска. Если остаётся запас, попробуй самый лёгкий диск у груди и запиши его массу.');
  if(['crunch','hanging-knee-raise'].includes(id))return result(0,'С собственным весом. Записывай только дополнительную нагрузку.');
  return result(null,'Нет результатов этого упражнения. Сделай лёгкий пробный подход и укажи вес, с которым остаётся запас в 2 повтора.');
 }
 const reps=last.rows.map(r=>number(r.reps));
 const loads=last.rows.map(r=>number(r.weight));
 const kg=Math.min(...loads);
 if(Math.max(...loads)!==kg)return result(null,'В прошлый раз веса менялись. Укажи рабочий вес отдельно от разминочных подходов.');
 const lower=last.effort==='hard'||Math.min(...reps)<min;
 if(lower){
  if(kg===0)return result(0,'Сохрани собственный вес. Сократи повторы, если техника ухудшается.');
  return result(kg>step&&step<=kg*.2?+(kg-step).toFixed(3):null,'Ниже диапазона или слишком тяжело. Снизь нагрузку на один доступный шаг и проверь технику.');
 }
 const ready=history.length>=2&&history.slice(0,2).every(e=>e.rows.length>=sets&&e.effort==='easy'&&e.rows.every(r=>number(r.weight)===kg&&number(r.reps)>=max));
 if(ready&&kg>0&&step<=kg*.1&&kg+step<=9999)return result(+(kg+step).toFixed(3),'Дважды выполнены все подходы по верхней границе с запасом. Пробная прибавка '+asKg(step)+' кг.');
 if(ready&&kg===0&&id===weighted&&step<=2.5)return result(step,'Две тренировки с запасом. Попробуй лёгкий диск, сохраняя технику.');
 if(ready&&kg>0)return result(kg,'Доступный шаг слишком большой для автоматической прибавки. Уменьши шаг, если есть меньший вес.');
 return result(kg, last.effort==='limit'?'Последний подход был на пределе. Повтори вес без прибавки.':'Повтори вес и закрепи верхнюю границу. Для прибавки нужны два занятия с запасом от двух повторов.');
}
function advice(x,i){
 const r=loadFor(x);
 const limit=[incline,dbIncline,hammer].includes(x.id)&&db.active.plan.id===2;
 return `<div class="advice"><div class="row"><strong>${r.label}</strong><button class="link" data-act="step" data-x="${i}">Шаг ${asKg(stepFor(x.id))} кг</button></div><small>${r.why}</small>
 ${limit?'<small>Последний подход — до технического отказа по желанию. Остановись до потери контроля. В жиме штанги нужна страховка.</small>':''}
 ${r.kg!==null?`<button class="link" data-act="take" data-x="${i}">Вставить в оставшиеся подходы</button>`:`<button class="link" data-act="calibrate" data-x="${i}">Подобрать по пробному подходу</button>`}</div>`;
}
function effortPicker(x,i){
 return `<label class="effort">Последний подход<select data-effort="${i}" aria-label="Запас повторов">${[['','Без оценки'],['easy','Ещё 2+ повтора'],['ok','Ещё 1 повтор'],['limit','Технический отказ'],['hard','Слишком тяжело']].map(([v,t])=>`<option value="${v}" ${x.effort===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
}
async function takeWeight(i,kg){
 if(kg===null||!Number.isFinite(kg)||kg<0)return;
 const rows=db.active.ex[i].rows.filter(r=>!r.done);
 if(!rows.length)return notify('Все подходы уже отмечены');
 if(rows.some(r=>r.weight&&number(r.weight)!==kg)&&!await confirmAction('Заменить веса в ещё не выполненных подходах?'))return;
 rows.forEach(r=>r.weight=String(kg));persist();dlg.close();render();
}
function calibrate(i){
 const item=db.active.plan.items[i];
 modal(`<h2>Пробный подход</h2><p>${catalog[item.id].name} · ${target(item)}</p><p>После разминки попробуй небольшой вес. Остановись с запасом примерно в два повтора. При боли прекрати упражнение.</p>
 <div class="formrow"><label>${liftUnit(item.id)}<input id="trialKg" inputmode="decimal" placeholder="Вес"></label><label>Чистых повторов<input id="trialReps" inputmode="numeric" placeholder="Повторы"></label></div>
 <button class="primary" data-act="trial" data-x="${i}">Рассчитать</button><div id="trialResult"></div>`);
}
function trial(i){
 const item=db.active.plan.items[i],w=number($('#trialKg').value),n=number($('#trialReps').value);
 if(!(w>0&&w<9000&&n>0&&n<100&&Number.isInteger(n)&&/^\d{1,4}([.,]\d{1,3})?$/.test($('#trialKg').value)))return notify('Укажи вес больше нуля и целое число повторов');
 const step=stepFor(item.id);
 const kg=n<item.min?+(w-step).toFixed(3):w;
 $('#trialResult').innerHTML=kg<=0||n<item.min-2?'<p>Слишком тяжело для этого диапазона. Уменьши нагрузку и повтори пробу после отдыха.</p>':`<p>Пробный ориентир — ${asKg(kg)} ${liftUnit(item.id)}. ${kg<w?'Пока не достигнута нижняя граница. Проверь более лёгкий вес.':'Оставь вес и проверь весь диапазон без разгона.'}</p><button class="outline" data-act="useTrial" data-x="${i}" data-kg="${kg}">Подставить ${asKg(kg)} кг</button>`;
}
function changeStep(i){
 const x=db.active.plan.items[i];
 modal(`<h2>Шаг веса</h2><p>${catalog[x.id].name} · ${liftUnit(x.id)}</p><label>Минимальная прибавка, кг<input id="stepKg" inputmode="decimal" value="${stepFor(x.id)}"></label><p>Изменит расчёт для этого упражнения. Записанные веса сохранятся.</p><button class="primary" data-act="storeStep" data-x="${i}">Сохранить</button>`);
}


const localDate=d=>new Date(d+'T12:00').toLocaleDateString('ru',{day:'numeric',month:'short',year:'numeric'});
function bodyCurve(points){
 if(!points.length)return `<div class="blankchart">${icon('progress',40)}<p>Внеси первое взвешивание. После второго появится линия изменения веса.</p></div>`;
 const time=p=>Date.parse(p.date),first=time(points[0]),last=time(points.at(-1)),weights=points.map(p=>p.kg);
 const lo=Math.floor((Math.min(...weights)-.25)*2)/2,range=Math.max(.5,Math.ceil((Math.max(...weights)+.25-lo)/2)/2),hi=lo+range*4;
 const x=p=>points.length===1?355:88+532*(time(p)-first)/(last-first);
 const y=p=>25+(hi-p.kg)*166/(hi-lo);
 const line=points.map(p=>x(p)+','+y(p)).join(' ');
 return `<svg class="bodygraph" viewBox="0 0 655 240" role="img" aria-label="График массы тела в килограммах">
 <defs><linearGradient id="tint" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#d5f849" stop-opacity=".24"/><stop offset="1" stop-color="#d5f849" stop-opacity="0"/></linearGradient></defs>
 ${[0,1,2,3,4].map(t=>`<path d="M84 ${25+t*41.5}h548" stroke="#393a40" stroke-dasharray="4 5"/><text x="0" y="${30+t*41.5}">${asKg(+(hi-(hi-lo)*t/4).toFixed(2))}</text>`).join('')}
 ${points.length>1?`<polygon points="88,192 ${line} 620,192" fill="url(#tint)"/><polyline fill="none" stroke="#d5f849" stroke-width="3" points="${line}"/>`:''}
 ${points.map(p=>`<circle cx="${x(p)}" cy="${y(p)}" r="5" stroke="#17181a" stroke-width="2" fill="#d5f849"><title>${localDate(p.date)} · ${asKg(p.kg)} кг</title></circle>`).join('')}
 <text x="87" y="228">${localDate(points[0].date)}</text>${points.length>1?`<text x="625" y="228" text-anchor="end">${localDate(points.at(-1).date)}</text>`:''}</svg>`;
}
function profile(){
 const {height,points}=db.body,latest=points.at(-1);
 const delta=points.length>1?+(latest.kg-points[0].kg).toFixed(2):null;
 return `<header><h1>Профиль</h1><div class="actions">${btn("settings","settings","Настройки")}<button class="outline" data-act="measure">${icon('plus',17)} Новый замер</button></div></header>
 <div class="quickLinks"><button class="outline" data-act="history">${icon('history',18)}История</button><button class="outline" data-act="edit">${icon('edit',17)}План</button><button class="outline" data-act="plates">${icon('dumb',18)}Блины</button></div><div class="bodyStats">${[['Рост',height?asKg(height)+' см':'—'],['Вес тела',latest?asKg(latest.kg)+' кг':'—'],['С первого замера',delta===null?'—':(delta>0?'+':'')+asKg(delta)+' кг']].map(([label,n])=>`<div class="panel"><small>${label}</small><h2>${n}</h2></div>`).join('')}</div>
 <section class="panel"><div class="row"><h3>Динамика веса</h3><button class="link" data-act="height">Изменить рост</button></div>${bodyCurve(points)}
 ${points.length?`<details><summary>Все замеры · ${points.length}</summary>${points.slice().reverse().map(p=>`<div class="record"><span>${localDate(p.date)}</span><b>${asKg(p.kg)} кг</b><button class="link" data-act="measure" data-x="${p.date}">Править</button></div>`).join('')}</details>`:''}</section>
 <section class="panel"><h3>Рабочие веса</h3><p>Рост и масса тела нужны для графика. Рекомендации зависят от упражнения, повторов и запаса сил в последних подходах.</p>
 <label class="switch"><span>Подставлять рекомендации при старте</span><input id="autoWeight" type="checkbox" role="switch" ${db.autoWeight?'checked':''}><span aria-hidden="true" class="switchTrack"><i></i></span></label>
 <details><summary>Исходные веса четверга</summary><p>Жим штанги 20–25° — 40 кг × 12 и 50 кг × 4. Хаммер — по 25 кг на сторону. Бабочка — 45 кг. Скамья Скотта — 20 кг. Обратный хват — 15 кг. Это ориентиры до первой записи в журнале, без вымышленной даты.</p></details></section>`;
}
function measure(date,onlyHeight=false){
 const p=db.body.points.find(p=>p.date===date);
 modal(`<h2>${onlyHeight?'Рост':p?'Изменить замер':'Новый замер'}</h2>
 <div class="measure">${onlyHeight?'':`<label>Дата<input type="date" id="measuredAt" max="${key(new Date())}" value="${p?.date||key(new Date())}" ${p?'disabled':''}></label><label>Вес тела, кг<input id="mass" inputmode="decimal" placeholder="Например, 78,5" value="${p?.kg??''}"></label>`}
 <label>Рост, см<input id="tall" inputmode="decimal" placeholder="Необязательно" value="${db.body.height??''}"></label></div>
 <div class="actions"><button class="primary" data-act="saveMeasure" data-x="${p?.date||''}">Сохранить</button>${p?`<button class="link" data-act="removeMeasure" data-x="${p.date}">Удалить замер</button>`:''}</div>`);
}
async function saveMeasure(original){
 const height=$('#tall').value.trim(),h=number(height);
 if(height&&!(h>0&&h<=300))return notify('Проверь рост в сантиметрах');
 if($('#mass')){
  const kg=number($('#mass').value),date=$('#measuredAt').value;
  if(!dateOK(date)||date>key(new Date())||!(kg>0&&kg<1000))return notify('Проверь вес и дату. Будущая дата не подходит.');
  const point=db.body.points.find(p=>p.date===date);
  if(point&&!original&&!await confirmAction('Заменить замер за эту дату?'))return;
  if(point)point.kg=kg;else db.body.points.push({date,kg});
  db.body.points.sort((a,b)=>a.date.localeCompare(b.date));
 }
 db.body.height=h||null;persist();go('profile');
}


const families=[
 ['bench-press',incline,dbIncline,'machine-chest-press',hammer],
 ['machine-chest-fly'],
 ['cable-close-grip-seated-row','dumbbell-row'],
 ['lat-pulldown-with-pronated-grip','straight-arm-lat-pulldown'],
 ['tricep-pushdown-with-rope','overhead-cable-triceps-extension'],
 ['squat','leg-press','leg-extension'],
 ['romanian-deadlift','seated-leg-curl'],
 ['seated-dumbbell-shoulder-press','machine-shoulder-press'],
 ['dumbbell-lateral-raise','reverse-machine-fly'],
 ['barbell-curl','hammer-curl','barbell-preacher-curl','reverse-barbell-curl'],
 ['crunch',weighted,'cable-crunch','hanging-knee-raise']
];
const family=id=>families.findIndex(group=>group.includes(id));
const compound=id=>[0,2,3,5,6,7].includes(family(id))&&!['straight-arm-lat-pulldown','leg-extension','seated-leg-curl'].includes(id);
let coachId=2,focusMode='mixed',duration='normal',proposal;
function trainingSamples(){
 const samples=[];
 for(const [id,value] of Object.entries(db.likes))samples.push({id,value,weight:4});
 for(const l of db.logs.slice(0,30))for(const e of l.ex){
  const success=e.effort==='hard'?-1:e.effort==='limit'?0:e.rows.length>=2?1:.25;
  samples.push({id:e.id,value:success,weight:1});
 }
 return samples;
}
// Взвешенные k ближайших соседей по упражнению, группе мышц, паттерну и оборудованию.
function affinity(id,samples){
 const a=catalog[id];
 const near=samples.map(s=>{
  const b=catalog[s.id];
  const distance=(s.id!==id?1:0)+(a.group!==b.group?4:0)+(family(id)!==family(s.id)?2:0)+(a.gear!==b.gear?1:0)+(compound(id)!==compound(s.id)?1:0);
  return {...s,distance,w:s.weight/(1+distance)**2};
 }).sort((a,b)=>a.distance-b.distance).slice(0,7);
 return near.reduce((sum,n)=>sum+n.w*n.value,0)/(1+near.reduce((sum,n)=>sum+n.w,0));
}
function propose(){
 const p=planById(coachId),samples=trainingSamples(),items=[];
 const slots=p.items.map((x,i)=>({x,i}));
 const keep=duration==='short'?slots.filter(({x,i})=>catalog[x.id].group==='Пресс'||i===p.items.findIndex(e=>catalog[e.id].group===catalog[x.id].group)||i===1):slots;
 for(const {x} of keep){
  const candidates=Object.values(catalog).filter(e=>e.group===catalog[x.id].group&&!items.some(n=>n.id===e.id)&&db.likes[e.id]!==-1);
  function score(e){
   const f=family(e.id);
   return 3*affinity(e.id,samples)+(e.id===x.id?.65:0)+(f===family(x.id)?1.5:0)
   +(focusMode==='strength'&&compound(e.id)?.95:0)+(focusMode==='variety'&&p.items.some(z=>z.id===e.id)?-2.4:0)
   -(items.some(n=>family(n.id)===f)?1.1:0)+(db.likes[e.id]===1?2:0);
  }
  const pick=candidates.sort((a,b)=>score(b)-score(a))[0];
  if(!pick)continue;
  const entry={...x,id:pick.id};
  if(entry.id!==x.id){
   const alt=initialPlan.flatMap(q=>q.items).find(z=>z.id===entry.id);
   entry.min=alt?.min??(compound(entry.id)?8:10);
   entry.max=alt?.max??(compound(entry.id)?12:15);
  }
  if(focusMode==='strength'&&compound(entry.id)){entry.min=6;entry.max=8}
  if(duration==='short')entry.sets=Math.min(entry.sets,2);
  items.push(entry);
 }
 proposal={...structuredClone(p),items};
}
function coach(){
 if(!proposal||proposal.id!==coachId)propose();
 const samples=trainingSamples();
 const choices=(k,options)=>options.map(([v,t])=>`<option value="${v}" ${k===v?'selected':''}>${t}</option>`).join('');
 return `<header><h1>ИИ-тренер</h1><button data-act="profile" class="outline">${icon('profile',17)}Профиль</button></header>
 <section class="panel trainer">
 <div class="coachHead"><div><span class="eyebrow">${dayNames[proposal.day]}</span><h2>${esc(proposal.name)}</h2></div><div class="coachStamp">${formaFigure(motif(proposal))}</div></div>
 <p>${samples.length?'Учитываю последние занятия и твои оценки.':'Начну с твоего плана. Отметь любимые упражнения для более точного подбора.'}</p>
 <div class="formrow"><label>День<select id="coachDay">${choices(coachId,db.plan.map(x=>[x.id,dayNames[x.day]]))}</select></label>
 <label>Акцент<select id="focusMode">${choices(focusMode,[['mixed','Сила и форма'],['strength','Сила'],['variety','Новые упражнения']])}</select></label>
 <label>Объём<select id="duration">${choices(duration,[['normal','Полная'],['short','Короткая']])}</select></label></div>
 <div class="actions"><button class="primary" data-act="propose">${icon('coach',18)}Подобрать упражнения</button><button class="link" data-act="preferences">Мои предпочтения</button></div></section>
 <div class="row suggested"><h2>${count(proposal.items.length)}</h2><b>≈ ${len(proposal)} мин</b></div>
 <div class="list">${proposal.items.map((x,i)=>`<div class="recommend"><button class="link" data-act="tech" data-x="${x.id}">${icon('play',15)}<span>${catalog[x.id].name}<small>${catalog[x.id].group} · ${target(x)}${db.likes[x.id]===1?' · Любимое':''}</small></span></button><strong>${loadFor(x).label}</strong>${btn('swap','swap','Заменить упражнение',i)}</div>`).join('')||'<p>Все варианты исключены. Измени предпочтения.</p>'}</div>
 ${proposal.items.length?'<button class="primary" data-act="usePlan">Применить к этому дню</button>':''}
 <p>Замены коснутся плана на все недели после подтверждения. Журнал и начатое занятие сохранятся.</p>
 <details class="panel"><summary>Как работает подбор</summary><p>Локальная модель ближайших соседей сравнивает упражнения по мышцам, движению и оборудованию. Она учится на оценках и результатах последних 30 занятий. При нехватке данных служит ориентиром текущая программа. Веса рассчитываются отдельно по правилам прогрессии. Облачная нейросеть не подключена.</p></details>`;
}
function preferences(){
 modal(`<h2>Предпочтения</h2><p>Исключённые упражнения не попадут в подбор. В ручном плане они останутся.</p>${Object.values(catalog).map(e=>`<label class="pref">${e.name}<select data-like="${e.id}"><option value="0">Обычно</option><option value="1" ${db.likes[e.id]===1?'selected':''}>Любимое</option><option value="-1" ${db.likes[e.id]===-1?'selected':''}>Исключить</option></select></label>`).join('')}<button class="primary" data-act="close">Готово</button>`,true);
}
function swap(i){
 const item=proposal.items[i];
 const options=Object.values(catalog).filter(e=>e.group===catalog[item.id].group&&!proposal.items.some(x=>x.id===e.id)&&db.likes[e.id]!==-1);
 modal(`<h2>Замена · ${catalog[item.id].group}</h2><p>Сохраним число подходов. Рабочий вес подберём отдельно.</p>${options.map(e=>`<button class="exercise" data-act="replace" data-x="${e.id}" data-i="${i}"><b>${e.name}</b>${icon('right')}</button>`).join('')||'<p>Других доступных вариантов для этой группы нет. Проверь предпочтения.</p>'}`);
}
async function useCoach(){
 if(!validPlan(proposal))return;
 if(!await confirmAction('Сохранить этот набор на все недели вместо текущего дня?'))return;
 db.plan=db.plan.map(p=>p.id===coachId?structuredClone(proposal):p);
 persist();go('home');notify('План обновлён');
}
function alternative(p,date){
 if(db.active?.plan.id===p.id||p.id!==2||p.items.filter(x=>pressOption(x.id)).length!==1)return '';
 const alt=p.items.some(x=>x.id===incline)?'гантели':'штангу';
 return `<button class="link alternate" data-act="alt" data-x="${p.id}" data-date="${date}">${icon('swap',17)} Выбрать ${alt} для наклонного жима</button>`;
}


document.addEventListener('change',({target:t})=>{
 if(t.dataset.effort!==undefined){db.active.ex[+t.dataset.effort].effort=t.value;persist()}
 if(t.id==='autoWeight'){db.autoWeight=t.checked;persist()}
 if(t.dataset.like){
  if(t.value==='0')delete db.likes[t.dataset.like];else db.likes[t.dataset.like]=Number(t.value);
  persist();propose();render();
 }
 if(t.id==='coachDay'||t.id==='focusMode'||t.id==='duration'){
  coachId=+$('#coachDay').value;focusMode=$('#focusMode').value;duration=$('#duration').value;
  propose();render();
 }
});
document.addEventListener('click',async ev=>{
 const el=ev.target.closest('button[data-act]');if(!el)return;
 const {act,x,date,i,kg}=el.dataset;
 switch(act){
 case 'measure':measure(x);break;
 case 'height':measure(null,true);break;
 case 'saveMeasure':saveMeasure(x);break;
 case 'removeMeasure':if(await confirmAction('Удалить замер за выбранный день?')){db.body.points=db.body.points.filter(p=>p.date!==x);persist();go('profile')}break;
 case 'step':changeStep(+x);break;
 case 'storeStep':{
  const v=number($('#stepKg').value);
  if(!/^\d{1,2}([.,]\d{1,3})?$/.test($('#stepKg').value)||v<.25||v>20)return notify('Допустимый шаг от 0,25 до 20 кг');
  db.increments[db.active.ex[x].id]=v;persist();dlg.close();render();break;
 }
 case 'take':takeWeight(+x,loadFor(db.active.plan.items[x]).kg);break;
 case 'calibrate':calibrate(+x);break;
 case 'trial':trial(+x);break;
 case 'useTrial':takeWeight(+x,Number(kg));break;
 case 'swap':swap(+x);break;
 case 'replace':{
  const a=proposal.items[i];a.id=x;
  const alt=initialPlan.flatMap(q=>q.items).find(z=>z.id===x);
  a.min=alt?.min??8;a.max=alt?.max??12;dlg.close();render();break;
 }
 case 'preferences':preferences();break;
 case 'propose':propose();render();document.querySelector('.recommend')?.scrollIntoView({block:'center',behavior:prefersLessMotion()?'instant':'smooth'});break;
 case 'usePlan':useCoach();break;
 case 'alt':{
  const p=planById(x),item=p.items.find(z=>pressOption(z.id));
  item.id=item.id===incline?dbIncline:incline;persist();render();preview(x,date);break;
 }
 case 'template':{
  if(await confirmAction('Заменить тренировку груди и бицепса твоим исходным набором из шести упражнений?')){
   db.plan=db.plan.map(p=>p.id===2?{...structuredClone(chestTemplate),day:p.day}:p);persist();go('home');
  }break;
 }
 }
});
