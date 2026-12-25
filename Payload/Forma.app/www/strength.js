
const defaultStep=id=>catalog[id].gear.startsWith('Гантел')?1:catalog[id].gear==='Штанга'?2.5:[hammer,weighted].includes(id)?1.25:2.5;
const stepFor=id=>db.increments[id]??defaultStep(id);
const lastSets=id=>db.logs.map(l=>l.ex.find(e=>e.id===id)).filter(Boolean);
const pressOption=id=>id===incline||id===dbIncline;
function workHistory(id){
 const days=new Set(),samples=[];
 for(const log of db.logs){
  const ex=log.ex.find(e=>e.id===id&&(e.machine||'')===(db.machines[id]||''));
  if(!ex?.rows.some(r=>!r.drop))continue;
  if(!ex||!ex.rows.length)continue;
  const stamp=key(new Date(log.ended));
  if(days.has(stamp))continue;
  days.add(stamp);
  samples.push({rows:ex.rows.filter(r=>!r.drop),effort:ex.effort,light:!!log.light,days:ageOf(log)});
  if(samples.length===4)break;
 }
 return samples;
}
function restSeconds(){
 const id=db.active?.ex[db.active.position||0]?.id;
 if(!id)return 90;
 if(Number.isInteger(db.restRules?.[id]))return db.restRules[id];
 if(['bench-press',incline,'squat','romanian-deadlift','leg-press'].includes(id))return 150;
 if(catalog[id].group==='Пресс')return 60;
 return compound(id)?120:90;
}
let pendingStart;
function readiness(id,date,temporaryPlan){
 const next=upcoming(),plan=structuredClone(temporaryPlan||(id?planById(id):next.p));
 pendingStart={id:plan.id,date:date||key(next.d),plan,full:structuredClone(plan),minutes:0,once:!!temporaryPlan};
 drawReady();
}
function drawReady(){
 const {plan,minutes,date}=pendingStart;
 const lightWeek=isLightWeek(fromDay(date));
 const countSets=plan.items.reduce((t,x)=>t+x.sets,0);
 const reduced=plan.items.reduce((t,x)=>t+Math.max(1,x.sets-1),0);
 modal(`<div class="eyebrow">Перед стартом</div><h2>${esc(plan.name)}</h2><p>Сколько есть времени?</p>
 <div class="pills time4">${[0,30,45,60,90].map(t=>`<button data-act="time4" data-x="${t}" class="${t===minutes?'chosen':''}">${t||'Весь план'}</button>`).join('')}</div>
 <small>≈ ${len(plan)} мин · ${count(plan.items.length)} · ${setCount(countSets)}</small>
 ${minutes?`<details class="fold"><summary>Упражнения на сегодня</summary>${plan.items.map(x=>`<div class="row"><small>${catalog[x.id].name}</small><b>${target(x)}</b></div>`).join('')}</details>`:''}
 <p>${lightWeek?'Запланирована разгрузка. Обычный режим тоже будет облегчён.':'Как сегодня самочувствие?'}</p>
 <button class="feel" data-act="ready" data-x="regular"><b>${lightWeek?'Плановая разгрузка':'Обычная нагрузка'}</b><small>${setCount(lightWeek?reduced:countSets)} · с учётом прошлых результатов</small></button>
 <button class="feel" data-act="ready" data-x="light"><b>Мало сил или плохо спал</b><small>${setCount(reduced)} · облегчённый день без прибавки веса</small></button>
 <button class="feel" data-act="ready" data-x="pain"><b>Есть боль или травма</b><small>Отложить тренировку</small></button>
 <small>Перед рабочими подходами разомнись. Подсказки по весу можно изменить.</small>`);
}
function confirmReady(mode){
 if(!pendingStart)return;
 if(mode==='pain'){
  pendingStart=null;
  return modal('<h2>Пауза в тренировке</h2><p>Не продолжай движение, вызывающее боль. Если есть травма или боль сохраняется, обратись к врачу. В журнал ничего не добавлено.</p><button class="primary" data-act="close">Понятно</button>');
 }
 const {id,date,plan,once}=pendingStart;
 if(isLightWeek(fromDay(date)))mode='light';
 pendingStart=null;
 if(mode==='light')for(const x of plan.items){x.sets=Math.max(1,x.sets-1);x.deload=true}
 start(id,date,once?plan:null,plan,mode==='light');
}
function volumeView(){
 const volumes={};
 for(const {p} of scheduleWeek(0))for(const item of p.items){
  const g=catalog[item.id].group;
  volumes[g]=(volumes[g]||0)+item.sets;
 }
 const current=inRange(7);
 return `<section class="panel volumes"><h3>Нагрузка за 7 дней</h3><small>Рабочие подходы · факт / недельный план</small>
 ${Object.entries(volumes).map(([g,n])=>{
  const done=entries(current).filter(e=>catalog[e.id].group===g).reduce((s,e)=>s+e.rows.length,0);
  return `<div class="barGroup"><span>${g}</span><progress max="${n}" value="${Math.min(n,done)}"></progress><b>${done} / ${n}</b></div>`;
 }).join('')}<small>Только основная группа каждого упражнения. План можно изменить в разделе «Мой план».</small></section>`;
}
