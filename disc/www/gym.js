'use strict';

let statTab='Обзор',spanDays=30,gymMode=false,coachTab='Подбор',reply='',promptText='';

const localDay=t=>Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())
const todayDay=()=>localDay(new Date())
const ageOf=(l,today=todayDay())=>(today-localDay(new Date(l.ended)))/86400000
const entries=logs=>logs.flatMap(l=>l.ex);
const setsOf=logs=>entries(logs).flatMap(e=>e.rows);
const inRange=(days,skip=0)=>{const today=todayDay();return db.logs.filter(l=>{const age=ageOf(l,today);return age>=skip&&age<days+skip})};
const repsOf=logs=>setsOf(logs).reduce((s,r)=>s+number(r.reps),0);
function tonnage(logs){
 // Записи пары гантелей и двух рычагов переводим в общую массу.
 return entries(logs).reduce((total,e)=>total+e.rows.reduce((s,r)=>s+number(r.weight)*number(r.reps),0)*(catalog[e.id].gear.startsWith('Гантел')||e.id===hammer?2:1),0);
}
const fmtVolume=v=>v>=10000?asKg(+(v/1000).toFixed(2))+' т':asKg(+v.toFixed(2))+' кг';
const setCount=n=>count(n,['подход','подхода','подходов']);
const bodyMap=()=>formaAtlas.screen();
 function describeSets(e){
 return e.rows.map(r=>asKg(number(r.weight))+' × '+number(r.reps)).join('  ·  ');
}
function strongerRow(best,row){
 if(!best)return row
 const diff=number(row.weight)-number(best.weight)
 return diff>0||diff===0&&number(row.reps)>number(best.reps)?row:best
}
function bestSet(id,logs=db.logs){
 const entry=indexSessions(logs).byId.get(id)
 if(!entry)return
 if(!entry.best){
  let best
  for(const x of entry.history)for(const row of x.rows)best=strongerRow(best,row)
  entry.best=best
 }
 return entry.best
}
 function goalFor(x){
 const prev=lastSets(x.id)[0],r=loadFor(x);
 const targets=Array(x.sets).fill(x.min);
 if(prev&&r.kg!==null&&prev.rows.every(t=>number(t.weight)===r.kg)){
  prev.rows.slice(0,x.sets).forEach((row,i)=>targets[i]=Math.max(x.min,Math.min(x.max,number(row.reps))));
  if(['easy','ok'].includes(prev.effort)&&prev.rows.length>=x.sets){
   const lowest=targets.indexOf(Math.min(...targets));
   if(targets[lowest]<x.max)targets[lowest]++;
  }
 }
 return targets;
}
function smartInfo(x){
 const prev=lastSets(x.id)[0],record=bestSet(x.id),advice=loadFor(x);
 const benchmark=x.id===incline?'40 × 12  ·  50 × 4':'';
 const best=record?asKg(number(record.weight))+' × '+number(record.reps):'—';
 const goal=goalFor(x).join(' / ');
 return `<div class="goals"><div><small>Цель по повторам</small><b>${goal}</b></div><div><small>Рекорд в журнале</small><b>${best}</b></div>
 <div><small>${prev?'В прошлый раз':benchmark?'Исходные записи':'Первый ориентир'}</small><b>${prev?describeSets(prev):benchmark||advice.label}</b></div></div>`;
}
function newRows(item){
 const kg=loadFor(item).kg;
 return goalFor(item).map(r=>({weight:db.autoWeight&&kg!==null?String(kg):'',reps:String(r),done:false}));
}
const tabs=(names,sel,act)=>`<div class="pills">${names.map(t=>`<button data-act="${act}" data-x="${t}" class="${t===sel?'chosen':''}">${t}</button>`).join('')}</div>`;
function badges(){
 const logs=db.logs,index=indexSessions(logs);
 if(index.badges)return index.badges;
 const weights=tonnage(logs),distinct=index.byId.size;
 const weeks=new Map();
 for(const l of logs){
  const k=key(monday(new Date(l.ended)));
  if(!weeks.has(k))weeks.set(k,new Set());
  weeks.get(k).add(l.planId);
 }
 const full=[...weeks.values()].filter(s=>s.size>=3).length;
 return index.badges=[
 ['Первый шаг','Сохрани тренировку',logs.length,1,'check'],
 ['Полный сплит','Три разных дня плана за неделю',Math.max(0,...[...weeks.values()].map(s=>s.size)),3,'calendar'],
 ['Знакомство с залом','Попробуй 10 упражнений',distinct,10,'dumb'],
 ['Сотня','Выполни 100 рабочих подходов',setsOf(logs).length,100,'target'],
 ['Десять тонн','Набери 10 000 кг суммарно',Math.floor(weights),10000,'progress'],
 ['В ритме','Собери четыре полных недели',full,4,'calendar'],
 ['Тысяча повторов','Сделай 1 000 повторов',repsOf(logs),1000,'award'],
 ['Постоянство','Запиши 25 тренировок',logs.length,25,'award']
 ];
}
function awards(list,won){
 return `<div class="row"><h3>Открыто ${won} из ${list.length}</h3><small>За всё время</small></div><div class="medals">${list.map(([name,desc,n,t,ic])=>`<article class="panel ${n>=t?'won':''}"><div class="row"><span class="medal">${icon(ic,26)}</span><b>${n>=t?'Получено':asKg(n)+' / '+asKg(t)}</b></div><h3>${name}</h3><small>${desc}</small><progress value="${Math.min(n,t)}" max="${t}"></progress></article>`).join('')}</div>`;
}
function summaryStats(){
 const logs=inRange(spanDays),prev=inRange(spanDays,spanDays);
 const values=l=>[l.length,setsOf(l).length,repsOf(l),+tonnage(l).toFixed(2)];
 const a=values(logs),b=values(prev),names=['Тренировки','Подходы','Повторы','Тоннаж'];
 const groups=Object.fromEntries([...new Set(Object.values(catalog).map(c=>c.group))].map(g=>[g,0]));
 for(const e of entries(logs))groups[catalog[e.id].group]+=e.rows.length;
 const sorted=Object.entries(groups).sort((a,b)=>b[1]-a[1]);
 const months=Array.from({length:spanDays},(_,i)=>day(new Date(),1+i-spanDays));
 const active=months.map(()=>[]),today=todayDay()
 for(const l of logs)active[spanDays-1-ageOf(l,today)]?.push(l)
 const records=[...indexSessions(logs).byId.keys()];
 return `<div class="row period"><button class="link" data-act="historyTab">${icon('history',17)}История</button><select id="range" aria-label="Период">${[7,30,90].map(n=>`<option ${n===spanDays?'selected':''} value="${n}">За ${n} дней</option>`).join('')}</select></div>
 ${totalsArt(a,b,names,logs)}
 <div class="splitView"><section class="panel"><h3>Календарь занятий</h3><small>${fmt(months[0])} — ${fmt(months.at(-1))}</small>
 <div class="month">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat((months[0].getDay()+6)%7)}${months.map((d,i)=>`<button class="${active[i].length?'trained':''}" data-act="daily" data-x="${key(d)}" aria-label="${fmt(d)}${active[i].length?', тренировок '+active[i].length:''}" title="${fmt(d)}" ${active[i].length?'':'disabled'}>${d.getDate()}</button>`).join('')}</div><small>${active.filter(a=>a.length).length} дн. в зале · нажми на отмеченную дату</small></section>
 <section class="panel"><h3>Подходы по группам</h3>${sorted.map(([g,n])=>`<div class="barGroup"><span>${g}</span><progress max="${sorted[0][1]||1}" value="${n}"></progress><b>${n}</b></div>`).join('')}</section></div>
 <section class="panel"><h3>Лучшие подходы за период</h3>${records.map(id=>{const r=bestSet(id,logs);return `<button class="exercise" data-act="graph" data-x="${id}"><b>${catalog[id].name}</b><span>${asKg(number(r.weight))} кг × ${number(r.reps)}</span>${icon('right',16)}</button>`}).join('')||'<p>Здесь появятся результаты сохранённых тренировок.</p>'}</section>
 <small>«Ранее» — предыдущие ${spanDays} дней. Тоннаж учитывает внешний вес × повторы, обе гантели или стороны Хаммера. Разминка и масса тела исключены. На графике групп каждый подход учтён один раз.</small>`;
}
function stats(){
 const list=badges(),won=list.filter(b=>b[2]>=b[3]).length
 return `<header><h1>Прогресс</h1><button class="outline" aria-label="Достижения, ${won} из ${list.length}" data-act="showBadges">${icon('award',18)}${won} из ${list.length}</button></header>
 ${tabs(['Обзор','По упражнениям','Достижения'],statTab,'statsTab')}${statTab==='Обзор'?summaryStats():statTab==='Достижения'?awards(list,won):progress()}`;
}


const secLabel=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;

function gymInit(data){
 if(![0,30,60,90,120,150,180,240,300].includes(data.rest))data.rest=90;
 if(data.active){
  const a=data.active;
  a.position=Number.isInteger(a.position)&&a.position>=0&&a.position<a.ex.length?a.position:0;
  a.restUntil=Number.isFinite(a.restUntil)&&a.restUntil<=Date.now()+3600000?a.restUntil:0;
  a.frozen=Number.isInteger(a.frozen)&&a.frozen>0&&a.frozen<3600?a.frozen:0
  a.restDuration=Number.isFinite(a.restDuration)&&a.restDuration>=1&&a.restDuration<3600?a.restDuration:data.rest
  a.pausedAt=Number.isFinite(a.pausedAt)&&a.pausedAt>=a.started&&a.pausedAt<=Date.now()?a.pausedAt:0
  a.pauseMs=Number.isFinite(a.pauseMs)&&a.pauseMs>=0?a.pauseMs:0
  if(!Array.isArray(a.lastSet)||a.lastSet.length!==2||!a.lastSet.every(Number.isInteger)||!a.ex[a.lastSet[0]]?.rows[a.lastSet[1]]?.done)a.lastSet=null
  for(const x of a.ex)if(!Array.isArray(x.warm)||!x.warm.every(validWarm))x.warm=[];
 }
 return data;
}
function validWarm(r){return r&&typeof r.weight==='string'&&typeof r.reps==='string'&&/^\d{1,4}([.,]\d{1,3})?$/.test(r.weight)&&/^[1-9]\d{0,2}$/.test(r.reps)}

 function gymMove(i){
 if(restActive()&&db.active.ex[i].rows.every(r=>r.done)){notify('Здесь все подходы выполнены. Выбери другое упражнение.');return}
 db.active.position=i;gymMode=true;persist();go('session');
}
function warmDialog(){
 modal(`<h2>Разминочный подход</h2><p>Запишется отдельно, без влияния на рабочий вес и статистику.</p><div class="formrow"><label>Вес, кг<input id="wkg" type="text" inputmode="decimal" placeholder="0"></label><label>Повторы<input id="wreps" inputmode="numeric" placeholder="10"></label></div><button data-act="saveWarm" class="primary">Добавить разминку</button>`);
}
function plates(){
 const a=db.active,x=a?.ex[a.position||0],w=x?.rows.find(r=>!r.done)?.weight||x?.rows.at(-1)?.weight;
 modal(`<h2>Калькулятор блинов</h2><p>Укажи общий вес штанги вместе с грифом и отметь доступные диски.</p><div class="formrow"><label>Всего, кг<input id="barTotal" inputmode="decimal" value="${esc(x&&catalog[x.id].gear==='Штанга'?w||'':'')}"></label><label>Гриф, кг<input inputmode="decimal" id="barMass" value="20"></label></div><div class="discs">${[25,20,15,10,5,2.5,1.25,1,.5,.25].map(v=>`<label><input type="checkbox" name="disc" value="${v}" ${v>=1.25?'checked':''}> ${asKg(v)}</label>`).join('')}</div><div id="plateResult"></div>`);
 plateCalc();
}
function plateCalc(){
 const mass=number($('#barMass').value),weight=number($('#barTotal').value),result=$('#plateResult');
 const discs=Array.from(dlg.querySelectorAll('input[name=disc]:checked'),i=>4*Number(i.value));
 if(!(mass>0&&weight>=mass&&weight<=1500))return result.innerHTML='<p>Введи целевой вес от массы грифа до 1500 кг.</p>';
 const raw=(weight-mass)*2,n=Math.floor(raw+1e-8),best=Array(n+1).fill(Infinity),used=[];
 best[0]=0;
 for(let k=1;k<=n;k++)for(const d of discs)if(d<=k&&best[k-d]+1<best[k]){best[k]=best[k-d]+1;used[k]=d}
 let k=n;while(!isFinite(best[k]))k--;
 const counts=new Map(),achieved=mass+k/2;
 for(let t=k;t>0;){const d=used[t];counts.set(d,(counts.get(d)||0)+1);t-=d}
 result.innerHTML=`<div class="advice"><strong>На каждую сторону</strong><h3>${[...counts].map(([d,c])=>c+' × '+asKg(d/4)+' кг').join(' + ')||'Без дисков'}</h3><p>${Math.abs(weight-achieved)>.0001?'Точный набор недоступен. Ближайший меньший вес':'Итого'} — ${asKg(achieved)} кг</p></div>`;
}
function busy(){
 const a=db.active,x=a.ex[a.position||0],e=catalog[x.id];
 const options=Object.values(catalog).filter(c=>c.group===e.group&&db.likes[c.id]!==-1&&!a.ex.some(z=>z.id===c.id)).sort((a,b)=>Number(family(b.id)===family(e.id))-Number(family(a.id)===family(e.id)));
 modal(`<h2>Тренажёр занят</h2><p>Можно перейти к следующему упражнению и вернуться позже. Замена действует только сегодня.</p><button class="outline" data-act="nextExercise">Перейти дальше</button>
 ${x.rows.some(r=>r.done)||x.warm?.length?'<p>В упражнении уже есть записи. Замена заблокирована, чтобы сохранить результаты.</p>':options.map(c=>`<button class="exercise" data-act="busySwap" data-x="${c.id}"><b>${c.name}<small>${c.gear}</small></b>${icon('right')}</button>`).join('')||'<p>Свободных замен для этой группы нет.</p>'}`);
}
async function gymAction(act,el){
 const a=db.active;
 if(!a)return;
 const i=a.position||0,x=a.ex[i];
 switch(act){
 case 'focusExercise':gymMove(+el.dataset.x);break;
 case 'gym':gymMove(i);break;
 case 'table':gymMode=false;go('session');break;
 case 'bump':{
  const row=x.rows.find(r=>!r.done),k=el.dataset.k,n=number(row[k])||0;
  row[k]=String(Math.min(k==='reps'?999:9999,Math.max(k==='reps'?1:0,+(n+Number(el.dataset.n)).toFixed(3))));
  persist();
  const input=el.closest('.knob').querySelector('input');
  formaControls.step(input,row[k].replace('.',','),Math.sign(Number(el.dataset.n)));
  break;
 }
 case 'restStart':runRest(db.rest||90,a.lastSet);persist();dlg.close();render();window.scrollTo(0,0);break;
 case 'extend':a.restDuration=(a.restUntil>Date.now()?(a.restDuration||db.rest||90):0)+30;a.restUntil=Math.max(Date.now(),a.restUntil||0)+30000;persist();restTick();break;
 case 'skipRest':stopRest();break;
 case 'warm':warmDialog();break;
 case 'saveWarm':{
  const r={weight:$('#wkg').value.trim(),reps:$('#wreps').value.trim()};
  if(!validWarm(r))return notify('Укажи массу и повторы');
  (x.warm??=[]).push(r);persist();dlg.close();render();break;
 }
 case 'undoWarm':x.warm.splice(+el.dataset.x,1);persist();render();if(dlg.open)setLog();break;
 case 'nextExercise':{
  const n=a.ex.length;
  for(let offset=1;offset<n;offset++){
   const j=(i+offset)%n;
   if(a.ex[j].rows.some(r=>!r.done))return gymMove(j);
  }
  notify('Других незавершённых упражнений нет');break;
 }
 case 'busy':busy();break;
 case 'busySwap':{
  const id=el.dataset.x;
  if(!await confirmAction('Заменить упражнение только в этой тренировке? Незавершённые поля будут сброшены.'))return;
  const alt=initialPlan.flatMap(p=>p.items).find(t=>t.id===id);
  const item={id,sets:a.plan.items[i].sets,min:alt?.min??8,max:alt?.max??12};
  a.plan.items[i]=item;a.ex[i]={id,rows:newRows(item),warm:[]};gymMove(i);break;
 }
 }
}


const requests=['Что тренировать сегодня?','Спина за 35 минут','Устал, нужна лёгкая тренировка','Как прогрессирует жим?','Итоги недели'];
function offlinePanel(){
 return `<section class="panel trainer"><div class="eyebrow"><i></i>На устройстве</div><h2>Разбор тренировки</h2>
 <p>Напиши день или группу мышц, время и самочувствие. Можно спросить о рабочих весах или итогах недели.</p>
 <form id="askLocal" class="ask"><input id="question" aria-label="Вопрос тренеру" value="${esc(promptText)}" placeholder="Например, грудь на 40 минут" maxlength="220"><button class="primary" type="submit">Спросить ${icon('arrow',18)}</button></form>
 <div class="pills">${requests.map((r,i)=>`<button data-act="example" data-x="${i}">${r}</button>`).join('')}</div>
 ${reply?`<div class="advice answer" aria-live="polite">${reply}</div>`:''}
 <small>Офлайн-помощник распознаёт типовые запросы по ключевым словам. Подбор движений использует локальную модель ближайших соседей. Облачного чата нет.</small></section>`;
}
let temporary=null;
function assistantAnswer(s){
 const q=normalize(s);
 temporary=null;
 if(!q)return 'Напиши вопрос или выбери пример.';
 if(/боли|болит|болят|травм|боль|головокруж/.test(q))return 'Не продолжай движение, которое вызывает боль. По журналу нельзя оценить причину. Обсуди её с врачом.';
 const words=[['груд','Грудь'],['спин','Спина'],['трицеп','Трицепс'],['бицеп','Бицепс'],['ног','Ноги'],['плеч','Плечи'],['пресс','Пресс']];
 const requested=words.find(([w])=>q.includes(w))?.[1];
 const byDay=dayNames.findIndex(name=>q.includes(name.slice(0,5).toLowerCase()));
 const plan=byDay>=0?db.plan.find(p=>p.day===byDay):requested?db.plan.find(p=>p.items.some(x=>catalog[x.id].group===requested)):upcoming().p;
 const minutes=Number(q.match(/(\d{1,3})\s*(мин|м\b)/)?.[1]||0);
 const tired=/устал|мало сил|плохо спал|легк|не выспал/.test(q);
 if(/итоги|отчет|статист|за неделю/.test(q)){
  const recent=inRange(7),before=inRange(7,7),prev=setsOf(before).length,num=setsOf(recent).length;
  return `<b>Последние 7 дней</b><p>Занятий — ${recent.length}, ${setCount(num)}, ${repsOf(recent)} повторов. Тоннаж — ${fmtVolume(tonnage(recent))}. За предыдущие 7 дней — ${setCount(prev)}.</p><button class="link" data-act="progress">Открыть статистику</button>`;
 }
 if(/прогресс|засто|стоит вес|не могу|не раст|рекорд|сколько|вес|прибав/.test(q)&&!minutes){
  const aliases=[['жим ног','leg-press'],['жим гантелей сидя','seated-dumbbell-shoulder-press'],['жим гант',dbIncline],['жим лежа','bench-press'],['хаммер',hammer],['жим',incline],['бабоч','machine-chest-fly'],['присед','squat'],['румын','romanian-deadlift'],['скотт','barbell-preacher-curl'],['верхнего','lat-pulldown-with-pronated-grip']];
  const tokens=normalize(q).split(/[^а-яa-z0-9]+/).filter(w=>w.length>3);
  const related=Object.values(catalog).map(e=>({id:e.id,score:tokens.filter(t=>normalize(e.name).includes(t.slice(0,5))).length})).sort((a,b)=>b.score-a.score)[0];
  const id=aliases.find(([w])=>q.includes(w))?.[1]||(related.score?related.id:null);
  const all=db.plan.flatMap(p=>p.items);
  const x=id?(all.find(t=>t.id===id)||{id,sets:3,min:8,max:12}):plan?.items.find(t=>!requested||catalog[t.id].group===requested);
  if(!x)return 'Уточни упражнение или выбери его во вкладке «Практика».';
  const recent=lastSets(x.id).slice(0,3),load=loadFor(x);
  const flat=recent.length===3&&recent.every(e=>describeSets(e)===describeSets(recent[0]));
  return `<b>${catalog[x.id].name} · ${load.label}</b>${smartInfo(x)}<p>${flat?'Три занятия без изменения веса и повторов. ':''}${load.why}</p>${recent.length?`<button class="link" data-act="graph" data-x="${x.id}">Посмотреть динамику</button>`:''}`;
 }
 if(!requested&&byDay<0&&!minutes&&!tired&&!/сегод|тренир|план|подбер|подбор|занят|зал|замен|силов/.test(q))return 'Пока могу разобрать план, нагрузку, результаты и доступное время. Выбери один из примеров.';
 if(!plan)return 'На этот день или группу мышц нет занятия в твоём плане. Выбери другой день в разделе «Подбор».';
 if(minutes&&minutes<15)return 'Для такого короткого занятия у меня нет подходящего шаблона. Выбери от 15 минут.';
 const remember=[coachId,focusMode,duration,proposal];
 coachId=plan.id;focusMode=/замен|новые/.test(q)?'variety':/силов/.test(q)?'strength':'mixed';duration=tired?'short':'normal';
 propose();
 const result=proposal;
 [coachId,focusMode,duration,proposal]=remember;
 if(!result.items.length)return 'Для этого дня все доступные упражнения исключены. Проверь предпочтения.';
 if(tired)result.items.forEach(x=>x.sets=Math.min(x.sets,2));
 if(minutes){
  while(len(result)>minutes){
   const longest=result.items.slice().sort((a,b)=>b.sets-a.sets)[0];
   if(longest.sets>2){longest.sets--;continue}
   const removable=result.items.findLastIndex(t=>result.items.filter(z=>catalog[z.id].group===catalog[t.id].group).length>1);
   if(removable>=0)result.items.splice(removable,1);
   else if(result.items.length>1){
    const j=result.items.findLastIndex(t=>!requested||catalog[t.id].group!==requested);
    result.items.splice(j,1);
   }else if(longest.sets>1)longest.sets--;else break;
  }
 }
 if(requested&&!result.items.some(t=>catalog[t.id].group===requested))return 'Для этой группы нет подходящих упражнений в выбранном дне. Проверь день и исключения.';
 temporary=result;
 const groups=[...new Set(result.items.map(x=>catalog[x.id].group))];
 if(minutes||tired)result.name=groups.join(' · ').slice(0,30);
 return `<b>Разовая тренировка · ${esc(result.name)} · ~${len(result)} мин</b><p>${tired?'Сократил объём. Сохрани запас и уменьши вес, если тяжело. ':''}Это разовый вариант. Недельный план останется прежним.</p>
 ${result.items.map(x=>`<button class="exercise" data-act="tech" data-x="${x.id}"><b>${catalog[x.id].name}</b><span>${target(x)}</span></button>`).join('')}
 <button class="primary" data-act="oneOff">Начать в зале</button>`;
}
function practice(){
 const p=planById(coachId);
 return `<div class="row"><h3>Умная практика</h3><select id="practiceDay" aria-label="Выбери день">${db.plan.map(x=>`<option value="${x.id}" ${x.id===p.id?'selected':''}>${dayNames[x.day]}</option>`).join('')}</select></div>
 <p>Сравни последнюю запись с целью. Дополнительный повтор предлагается при запасе сил. Прибавка веса — после двух уверенных занятий.</p>
 <div class="stack">${p.items.map(x=>{const r=loadFor(x);return `<section class="panel"><div class="row"><h3>${catalog[x.id].name}</h3>${btn('tech','play','Техника',x.id)}</div><p>${target(x)} · <b class="lime">${r.label}</b></p>${smartInfo(x)}<small>${r.why}</small></section>`}).join('')}</div>`;
}
function center(){
 const heading='<header><h1>Тренер</h1><span class="eyebrow"><i></i>Офлайн</span></header>';
 const menu=tabs(['Подбор','Практика','Спросить'],coachTab,'coachTab');
 return heading+menu+(coachTab==='Спросить'?offlinePanel():coachTab==='Практика'?practice():coach().replace(/^<header>.*?<\/header>/,''));
}
function ask(s){promptText=s;reply=assistantAnswer(s);render();$('.answer')?.scrollIntoView({block:'nearest'})}
document.addEventListener('submit',ev=>{if(ev.target.id==='askLocal'){ev.preventDefault();ask($('#question').value)}});
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button[data-act]');if(!el)return;
 const {act,x,date}=el.dataset;
 switch(act){
 case 'gymStart':gymMode=true;start(x,date);break;
 case 'oneOff':if(temporary){gymMode=true;start(temporary.id,key(new Date()),temporary)}break;
 case 'coachTab':coachTab=x;if(x==='Спросить'){temporary=null;reply=''}render();break;
 case 'example':ask(requests[+x]);break;
 case 'graph':metric=x;statTab='По упражнениям';go('progress');break;
 case 'statsTab':statTab=x;render();break;
 case 'showBadges':statTab='Достижения';render();break;
 case 'daily':modal(`<h2>${localDate(x)}</h2>`+db.logs.filter(l=>key(new Date(l.ended))===x).map(l=>`<h3>${esc(l.name)}</h3><p>${setCount(setsOf([l]).length)} · ${fmtVolume(tonnage([l]))}</p>${l.ex.map(e=>`<div class="record"><b>${catalog[e.id].name}</b><span>${describeSets(e)}</span></div>`).join('')}`).join(''));break;
 case 'plates':plates();break;
 default:gymAction(act,el);
 }
});
document.addEventListener('input',ev=>{if(ev.target.matches('#barMass,#barTotal,[name=disc]'))plateCalc()});
document.addEventListener('change',ev=>{
 const t=ev.target;
 if(t.id==='restSelect'&&db.active){const running=restActive();db.rest=+t.value;if(running&&!db.rest)return stopRest();if(running)runRest(db.rest,db.active.lastSet);persist();if(running)render()}
 if(t.id==='range'){spanDays=+t.value;render()}
 if(t.id==='practiceDay'){coachId=+t.value;render()}
});
