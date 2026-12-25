'use strict';
// A single date change does not affect the recurring plan.
const fromDay=s=>new Date(s+'T12:00');
function fourInit(d){
 if(d.active){
  delete d.active.undo;
  for(const [i,e] of d.active.ex.entries()){
   if(e.pair!=null&&(!Number.isInteger(e.pair)||i===e.pair||d.active.ex[e.pair]?.pair!==i))delete e.pair;
  }
 }
 d.moves??={};d.machines??={};d.copies??=[];
 if(!Array.isArray(d.copies)||Array.isArray(d.moves)||Array.isArray(d.machines)||!d.machines||!d.moves||typeof d.machines!=='object'||typeof d.moves!=='object')throw Error('format');
 d.copies=d.copies.filter(c=>c&&typeof c.data==='string'&&Number.isSafeInteger(c.when)&&typeof c.why==='string').slice(0,3);
 for(const [k,v] of Object.entries(d.moves))if(!/^[123]_\d{4}-\d\d-\d\d$/.test(k)||!dateOK(v)||key(fromDay(v))!==v)throw Error('date');
 for(const [k,v] of Object.entries(d.machines))if(!Object.hasOwn(catalog,k)||typeof v!=='string'||v.length>120)throw Error('equipment');
 for(const l of [...d.logs,d.active].filter(Boolean)){
  if(l.ex.some(e=>!Object.hasOwn(catalog,e.id)||e.note!=null&&typeof e.note!=='string'||e.machine!=null&&typeof e.machine!=='string'||e.rows.some(r=>r.effort&&!efforts.some(a=>a[0]===r.effort))))throw Error('journal');
 }
 d.logs.sort((a,b)=>b.ended-a.ended);
 if(!dateOK(d.lightWeek))d.lightWeek=null;
 return d;
}
function snapshot(why){
 if(!db.logs.length&&!db.active&&!db.body.points.length)return;
 const {copies,savedAt,...content}=db;
 const data=JSON.stringify(content);
 if(copies[0]?.data===data){copies[0].why=why;return}
 db.copies=[{when:Date.now(),why,data},...copies].slice(0,3);
}
function copiesPanel(){
 return `<details class="fold"><summary>Автокопии · ${db.copies.length} из 3</summary><p>На этом устройстве хранятся три последних снимка журнала. Перед удалением приложения перенеси файл из папки Forma в другую папку.</p>
 ${db.copies.map((c,i)=>`<button class="exercise" data-act="recover4" data-x="${i}"><b>${esc(c.why)}<small>${new Date(c.when).toLocaleString('ru-RU')}</small></b>Восстановить</button>`).join('')||'<small>Первая копия появится после завершения тренировки.</small>'}</details>`;
}
const slotId=(p,d)=>p.id+'_'+key(d);
function scheduleWeek(w){return weeklySlots(w)}
function nextSlot(){
 for(let w=0;w<12;w++)for(const t of scheduleWeek(w))if(key(t.d)>=key(new Date())&&!logged(t.p,t.d))return t;
 return weeklySlots(12)[0]||{p:db.plan[0],d:scheduled(db.plan[0],12)};
}
function moveSlot(id,date){
 const p=planById(id);
 modal(`<h2>Перенести занятие</h2><p>${esc(p.name)} · ${localDate(date)}. Остальные недели останутся по расписанию.</p>
 <label>Новая дата<input id="newDay" type="date" min="${key(new Date())}" value="${date<key(new Date())?key(new Date()):date}"></label>
 <button class="primary full4" data-act="shift4" data-x="${id}" data-date="${date}">Перенести</button>`);
}
function changeSlot(id,date){
 const dest=$('#newDay').value,p=planById(id);
 if(!dateOK(dest)||dest<key(new Date()))return notify('Выбери сегодняшнюю или будущую дату');
 if(date===dest)return dlg.close();
 const delta=Math.round((monday(fromDay(dest))-monday())/604800000);
 if(scheduleWeek(delta).some(t=>key(t.d)===dest)||db.active?.scheduled===dest)return notify('В этот день уже есть занятие. Выбери свободный день.');
 const orig=Object.keys(db.moves).find(k=>k.startsWith(id+'_')&&db.moves[k]===date)||id+'_'+date;
 if(dest===orig.slice(2))delete db.moves[orig];else db.moves[orig]=dest;
 week=delta;persist();go('home');notify('Перенесено на '+localDate(dest));
}
function weekBar(slots){
 const n=slots.filter(({p,d})=>logged(p,d)).length;
 return `<div class="week4"><div class="row"><strong>${n} из ${slots.length} завершено</strong><small>${slots.reduce((a,t)=>a+t.p.items.reduce((z,x)=>z+x.sets,0),0)} подходов в плане</small></div>
 <div class="rail4">${slots.map(({p,d})=>`<i class="${logged(p,d)?'hit':''}"></i>`).join('')}</div></div>`;
}
const efforts=[['','Без оценки'],['easy','Ещё 2+'],['ok','Ещё 1'],['limit','Предел'],['hard','Тяжело']];
const effortName=k=>efforts.find(t=>t[0]===k)?.[1]||'';
function effortSelect(k,attrs){
 return `<select aria-label="Запас повторов" ${attrs}>${efforts.map(([v,t])=>`<option value="${v}" ${k===v?'selected':''}>${t}</option>`).join('')}</select>`;
}
function effortSummary(e){
 const regular=e.rows.filter(r=>!r.drop&&r.done!==false);
 return regular.some(r=>r.effort==='hard')?'hard':regular.some(r=>r.effort==='limit')?'limit':regular.some(r=>r.effort==='ok')?'ok':regular.at(-1)?.effort||'';
}
function journal4(){
 return `<header><h1>История</h1><button class="outline" data-act="openRecords">Рекорды</button></header>`+(db.logs.length?db.logs.map((l,n)=>`<details class="panel journal4"><summary>${dateLabel(l)} · ${esc(l.name)}<small>${count(l.ex.length)} · ${fmtVolume(tonnage([l]))} · ${Math.max(1,Math.round((l.ended-l.started)/60000))} мин</small></summary>
 ${l.ex.map(e=>`<section><b>${catalog[e.id].name}</b><small>${liftUnit(e.id)}${e.pair!=null?' · суперсет':''}${e.machine?' · '+esc(e.machine):''}</small>
 ${e.warm?.length?`<small>Разминка · ${describeSets({rows:e.warm})}</small>`:''}
 ${e.rows.map((r,j)=>`<div class="row"><small>${r.drop?'Дроп':j+1}</small><strong>${esc(r.weight)} × ${esc(r.reps)}</strong><small>${effortName(r.effort||(!r.drop&&j===e.rows.length-1?e.effort:''))}</small></div>`).join('')}
 ${e.note?`<p>${esc(e.note)}</p>`:''}</section>`).join('')}
 <div class="actions"><button class="outline" data-act="logEdit" data-x="${n}">Изменить</button><button class="link danger4" data-act="logDelete" data-x="${n}">Удалить занятие</button></div></details>${n===0?nextSummary():''}`).join(''):empty());
}
let editing4;
function editLog(n){
 editing4={n,data:structuredClone(db.logs[n])};
 for(const e of editing4.data.ex){const r=e.rows.filter(t=>!t.drop).at(-1);if(r&&r.effort==null)r.effort=e.effort||''}
 drawLog();
}
function drawLog(){
 const l=editing4.data;
 modal(`<h2>Изменить запись</h2><p>${dateLabel(l)} · ${esc(l.name)}</p>${l.ex.map((e,i)=>`<div class="edit4"><h3>${catalog[e.id].name}</h3><small>${liftUnit(e.id)} · повторы · запас</small>
 ${e.rows.map((r,j)=>`<div class="r4" data-lift="${i}" data-set="${j}"><input aria-label="Вес" maxlength="7" inputmode="decimal" data-log="weight" value="${esc(r.weight)}"><input aria-label="Повторы" maxlength="3" inputmode="numeric" data-log="reps" value="${esc(r.reps)}">${effortSelect(r.effort,'data-log="effort"')}<button class="link" data-act="logMinus" aria-label="Удалить подход">${icon('close',17)}</button></div>${r.drop?'<small>Дроп-сет</small>':''}`).join('')}
 <button class="link" data-act="logPlus" data-x="${i}">+ Подход</button><input data-remark="${i}" aria-label="Заметка" maxlength="240" placeholder="Заметка" value="${esc(e.note||'')}"></div>`).join('')}
 <button class="primary full4" data-act="logSave">Сохранить изменения</button>`);
}
function readEdit(){
 for(const row of dlg.querySelectorAll('.r4')){
  const r=editing4.data.ex[row.dataset.lift].rows[row.dataset.set];
  for(const t of row.querySelectorAll('[data-log]'))r[t.dataset.log]=t.value.trim();
 }
 for(const t of dlg.querySelectorAll('[data-remark]'))editing4.data.ex[t.dataset.remark].note=t.value.trim();
}
function keepEdit(){
 readEdit();
 const {n,data:l}=editing4;
 if(!l.ex.some(e=>e.rows.length))return notify('Оставь хотя бы один рабочий подход или удали занятие из истории.');
 if(l.ex.some(e=>e.rows.some((r,i)=>!validRow(r)||r.drop&&(!i||number(r.weight)>=number(e.rows[i-1].weight)))))return notify('Проверь вес и повторы. Дроп-сет требует предыдущего подхода с большим весом.');
 l.ex=l.ex.filter(e=>e.rows.length);
 for(const e of l.ex)e.effort=effortSummary(e);
 snapshot('До редактирования');db.logs[n]=l;editing4=null;persist();go('history');notify('История и рекорды обновлены');
}

function liveAdvice(e,item){
 const completed=e.rows.filter(r=>r.done&&!r.drop),r=completed.at(-1);
 if(!r)return '';
 const miss=completed.filter(q=>number(q.reps)<item.min).length;
 const fallen=completed.length>1&&number(r.weight)===number(completed[0].weight)&&number(r.reps)<=number(completed[0].reps)*.75;
 const next=e.rows.find(q=>!q.done&&!q.drop);
 const lower=r.effort==='hard'||miss>=2;
 const note=lower?'Серия даётся тяжело. Не повышай вес. Если техника нарушается, закончи упражнение.':r.effort==='limit'?'Подход на пределе. Восстанови дыхание и оставь запас в следующем подходе.':miss||fallen?'Повторы снизились. Увеличь отдых и проверь технику до следующего подхода.':r.effort==='easy'?'Есть запас. Сохрани технику, вес пересчитается после тренировки.':'';
 if(!note)return '';
 const step=stepFor(e.id),k=number(r.weight),v=+(k-step).toFixed(3);
 return `<div class="cue4">${note}${lower&&next&&step<=k*.2&&(!next.weight||number(next.weight)>=k)?`<button class="link" data-act="lower4" data-x="${v}">Следующий · ${asKg(v)} кг</button>`:''}</div>`;
}
function warm4(){
 const a=db.active,i=a.position,e=a.ex[i],item=a.plan.items[i];
 const w=number(e.rows.find(t=>!t.done&&!t.drop)?.weight||loadFor(item).kg);
 const prev=lastSets(e.id).find(v=>v.warm?.length&&v.machine===e.machine);
 const step=stepFor(e.id);
 const suggestions=w>0?[...new Set((compound(e.id)?[.5,.75]:[.5]).map(f=>+(Math.floor(w*f/step)*step).toFixed(3)))].filter(v=>v>0&&v<w&&(catalog[e.id].gear!=='Штанга'||v>=20)):[];
 return `<p>${prev?'Прошлая разминка · '+describeSets({rows:prev.warm}):'Разминка не влияет на рекорды.'}</p>${suggestions.length?`<small>Ориентир от ${asKg(w)} ${liftUnit(e.id)}. Сверь доступный вес и скорректируй по самочувствию.</small><div class="pills">${suggestions.map((v,k)=>`<button data-act="warmPick" data-x="${v}" data-j="${k?5:8}">${asKg(v)} × ${k?5:8}</button>`).join('')}</div>`:'<small>Укажи лёгкий доступный вес вручную.</small>'}`;
}
function lastWork(id){return lastSets(id).find(e=>e.rows.some(t=>!t.drop))}
function timeFit(plan,minutes){
 const result=structuredClone(plan);
 if(!minutes)return result;
 while(len(result)>minutes){
  const pool=result.items,largest=pool.slice().sort((a,b)=>b.sets-a.sets)[0];
  const duplicate=pool.findLastIndex(t=>pool.filter(z=>catalog[z.id].group===catalog[t.id].group).length>1);
  if(largest.sets>2)largest.sets--;
  else if(duplicate>=0)pool.splice(duplicate,1);
  else if(largest.sets>1)largest.sets--;
  else break;
 }
 return result;
}
const isLightWeek=d=>db.lightWeek===key(monday(d));
function weekAdvice(){
 const strained=inRange(14).filter(l=>!l.light&&l.ex.some(e=>['hard','limit'].includes(e.effort))).length;
 const active=db.lightWeek&&db.lightWeek>=key(monday());
 return `<section class="panel compact4"><div class="row"><b>Разгрузочная неделя</b>${icon('calendar')}</div>
 <p>${active?'С '+localDate(db.lightWeek)+' по '+localDate(key(day(fromDay(db.lightWeek),6)))+' включительно.':strained>=2?'За 14 дней было несколько тяжёлых занятий. Оцени усталость и при необходимости снизь объём.':'Можно заранее выбрать неделю с меньшим объёмом.'} На один подход меньше, минимум один. Без прибавки веса.</p>
 <div class="pills">${[['0','Эта неделя'],['1','Следующая'],['off','Выключить']].map(([k,t])=>`<button class="${(k==='off'?!active:db.lightWeek===key(day(monday(),+k*7)))?'chosen':''}" data-act="weekLight" data-x="${k}">${t}</button>`).join('')}</div></section>`;
}
function effortButtons(r,i,j){
 return `<div class="eff4" aria-label="Запас повторов">${efforts.slice(1).map(([v,t])=>`<button data-act="eff4" data-x="${i}" data-j="${j}" data-v="${v}" aria-pressed="${r.effort===v}">${t}</button>`).join('')}</div>`;
}
function extraGym(e,i,j){
 const last=e.rows.findLastIndex(t=>t.done),r=e.rows[last];
 return `<div class="aux4">
 ${r&&j>=0?`<button class="link" data-act="copy4">Повторить ${esc(r.weight)} × ${esc(r.reps)}</button>`:''}
 <button class="link" data-act="notes4">${icon('edit',15)} ${e.note||e.machine?'Мои настройки':'Заметка'}</button>
 <button class="link" data-act="pairs4">${e.pair!=null?'Суперсет ✓':'Суперсет'}</button>
 ${r?'<button class="link" data-act="drop4">+ Дроп-сет</button>':''}</div>
 ${e.machine||e.note?`<small class="note4">${[e.machine,e.note].filter(Boolean).map(esc).join(' · ')}</small>`:''}`;
}
function pairMenu(a,i){
 const x=a.ex[i];
 modal(`<h2>Суперсет</h2><p>Чередуй два упражнения. Таймер отдыха запускается после пары. Комбинация действует на это занятие.</p>
 ${x.pair!=null?`<button class="outline" data-act="pair4" data-x="-1">Разъединить пару</button>`:''}
 ${a.ex.map((e,k)=>i===k||e.pair!=null||!e.rows.some(r=>!r.done)?'':`<button class="exercise" data-act="pair4" data-x="${k}"><b>${catalog[e.id].name}</b>${icon('plus')}</button>`).join('')}`);
}
function notesMenu(e){
 const remembered=[...new Set(lastSets(e.id).map(x=>x.machine).filter(Boolean))].slice(0,6);
 modal(`<h2>${catalog[e.id].name}</h2><label>Тренажёр и настройки<input id="device4" maxlength="120" placeholder="Например, Хаммер № 2, сиденье 4" value="${esc(e.machine||'')}"></label>${remembered.length?`<div class="pills">${remembered.map((s,i)=>`<button data-act="oldMachine" data-x="${esc(s)}">${esc(s)}</button>`).join('')}</div>`:''}<p>Запомню для следующих тренировок. Новое название создаст отдельную историю подбора веса. Введённые вручную веса сохранятся. Подсказки для свободных полей обновятся.</p><label>Заметка на сегодня<textarea id="remark4" rows="3" maxlength="240" placeholder="Хват, темп, ощущения">${esc(e.note||'')}</textarea></label>
 <button class="primary full4" data-act="saveNotes4">Сохранить</button>`);
}
function toggle4(i,j){
 const a=db.active,e=a.ex[i],r=e.rows[j];
 if(!r.done&&!validRow(r))return notify('Укажи вес от 0 кг и повторы от 1 до 999');
 if (!r.done && r.drop&&(!e.rows[j-1]?.done||number(r.weight)>=number(e.rows[j-1].weight)))return notify('Сначала выполни основной подход. Для дроп-сета снизь вес.');
 const before=structuredClone(a);delete before.undo;before.position=i;
 a.undo=before;r.done=!r.done;a.position=i;
 if(!r.done)for(const d of e.rows.slice(j+1)){if(!d.drop)break;d.done=false}
 e.effort=effortSummary(e);
 if(r.done&&!r.drop)for(const q of e.rows.slice(j+1))if(!q.done&&!q.drop&&!q.weight)q.weight=r.weight;
 a.restUntil=0;
 if (r.done&&gymMode){
  const pending=x=>x.rows.some(t=>!t.done);
  const partner=a.ex[e.pair];
  const more=a.ex.some(pending);
  let rest=restSeconds();
  if(e.rows[j+1]?.drop&&!e.rows[j+1].done)rest=0;
  else if(partner&&pending(partner)){
   const count=x=>x.rows.filter(t=>t.done&&!t.drop).length;
   if(count(e)>count(partner))rest=0;
   a.position=e.pair;
  }else if(!pending(e)&&more&&db.advance!==false){
   for(let delta=1;delta<a.ex.length;delta++){const k=(i+delta)%a.ex.length;if(pending(a.ex[k])){a.position=k;break}}
  }
  if(more&&rest)a.restUntil=Date.now()+1000*rest;
 }
 persist();render();
 if(a.position!==i)window.scrollTo(0,0);
}

function best4(rows){
 return rows.reduce((a,r)=>!a||number(r.weight)>number(a.weight)||number(r.weight)===number(a.weight)&&number(r.reps)>number(a.reps)?r:a,null);
}
const fmt4=r=>r?asKg(number(r.weight))+' × '+number(r.reps):'—';
function recordsFor(id){
 const all=lastSets(id),machine=db.machines[id]||'';
 const filtered=all.filter(e=>(e.machine||'')===machine);
 const samples=filtered.length?filtered:all.filter(e=>e.machine===all[0]?.machine);
 if(!samples.length)return null;
 const rows=samples.flatMap(x=>x.rows);
 const begin=best4(samples.at(-1).rows),latest=best4(samples[0].rows),best=best4(rows);
 const delta=number(latest.weight)-number(begin.weight),pct=number(begin.weight)?Math.round(100*delta/number(begin.weight)):null;
 const maxReps=rows.reduce((a,r)=>number(a.reps)>number(r.reps)?a:r);
 const rm=rows.reduce((v,r)=>Math.max(v,number(r.reps)>10?0:number(r.weight)*(number(r.reps)===1?1:1+number(r.reps)/30)),0);
 return {id,machine:samples[0].machine,begin,latest,best,pct,maxReps,rm,days:samples.length};
}
function streak4(){
 const dates=new Set(db.logs.map(l=>key(monday(new Date(l.ended)))));
 let start=dates.has(key(monday()))?0:1,n=0;
 while(dates.has(key(day(monday(),-7*(start+n)))))n++;
 return n;
}
let month4=0;
function monthReport(){
 const t=new Date(),date=new Date(t.getFullYear(),t.getMonth()+month4,1,12);
 const logs=db.logs.filter(l=>key(new Date(l.ended)).slice(0,7)===key(date).slice(0,7));
 return `<section class="panel month4"><div class="row"><button class="square" aria-label="Предыдущий месяц" data-act="month4" data-x="-1">${icon('left')}</button>
 <strong>${date.toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</strong><button class="square" aria-label="Следующий месяц" data-act="month4" data-x="1" ${month4===0?'disabled':''}>${icon('right')}</button></div>
 <div class="trip4">${[[logs.length,'Занятий'],[setsOf(logs).length,'Подходов'],[repsOf(logs),'Повторов']].map(([n,v])=>`<span><b>${n}</b><small>${v}</small></span>`).join('')}</div>
 <div class="row"><small>Общий тоннаж</small><b>${fmtVolume(tonnage(logs))}</b></div></section>`;
}
function recordsPage(){
 const list=[...new Set(entries(db.logs).map(e=>e.id))].map(recordsFor).filter(Boolean);
 return monthReport()+`<div class="row"><h2>Личные рекорды</h2><span class="lime">Серия · ${streak4()} нед.</span></div>
 <p>Серия учитывает недели хотя бы с одним занятием. Сравнение по одному тренажёру. Изменение в процентах относится к весу.</p>`+
 (list.length?list.map(r=>`<section class="panel pr4"><div class="row"><b>${catalog[r.id].name}</b><button class="square" aria-label="Динамика" data-act="graph" data-x="${r.id}">${icon('progress')}</button></div><small>${liftUnit(r.id)}${r.machine?' · '+esc(r.machine):''}</small>
 <div class="trip4"><span><small>Старт</small><b>${fmt4(r.begin)}</b></span><span><small>Сейчас</small><b>${fmt4(r.latest)}</b></span><span><small>Изменение</small><b>${r.pct===null||r.days<2?'—':(r.pct>0?'+':'')+r.pct+'%'}</b></span></div>
 <div class="row"><small>Максимальный вес</small><strong>${fmt4(r.best)}</strong></div><div class="row"><small>Максимум повторов</small><strong>${fmt4(r.maxReps)}</strong></div>
 ${r.rm?`<div class="row"><small>Расчётный 1ПМ</small><strong>≈ ${asKg(+r.rm.toFixed(1))} кг</strong></div>`:''}</section>`).join('')+`<p>1ПМ — оценка по формуле Эпли для 2–10 повторов. Для одиночного подъёма берётся фактический вес. При запасе повторов оценка приблизительна. Это не цель для следующей тренировки.</p>`:empty());
}
function trend4(matches){
 return matches.map(e=>recordsFor(e.id)).filter(Boolean).map(r=>`<button class="exercise" data-act="graph" data-x="${r.id}"><b>${catalog[r.id].name}<small>${fmt4(r.begin)} → ${fmt4(r.latest)} · ${liftUnit(r.id)}</small></b>${icon('progress')}</button>`).join('');
}
function banner4(){
 const a=db.active,u=a.undo;if(!u||!u.ex)return '';
 const changed=a.ex.findIndex((e,n)=>e.rows.some((r,j)=>r.done!==u.ex[n]?.rows[j]?.done));
 if(changed<0)return '';
 const e=a.ex[changed],j=e.rows.findIndex((r,k)=>r.done!==u.ex[changed].rows[k].done),r=e.rows[j];
 return `<div class="recent4"><div class="row"><small>${r.done?'✓':'Снято'} ${catalog[e.id].name} · ${fmt4(r)}</small><button class="link" data-act="undo4">Отменить</button></div>${r.done?`<small>Сколько повторов оставалось?</small>${effortButtons(r,changed,j)}`:''}</div>`;
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button[data-act]');if(!el)return;
 const {act,x,date,j,v}=el.dataset;
 const a=db.active,i=a?.position||0,e=a?.ex[i],k=e?.rows.findIndex(r=>!r.done);
 switch(act){
  case 'move4':moveSlot(x,date);break;
  case 'shift4':changeSlot(x,date);break;
  case 'recover4':{
   const c=db.copies[x];if(!c)return;
   restore(new File([c.data],'Forma.json',{type:'application/json'}));break;
  }
  case 'logEdit':editLog(+x);break;
  case 'logPlus':readEdit();editing4.data.ex[x].rows.push({weight:'',reps:'',done:true});drawLog();break;
  case 'logMinus':{
   readEdit();const {lift,set}=el.closest('.r4').dataset;
   editing4.data.ex[lift].rows.splice(+set,1);drawLog();break;
  }
  case 'logSave':keepEdit();break;
  case 'logDelete':if(confirm('Удалить занятие за '+dateLabel(db.logs[x])+'? Перед удалением сохранится автокопия.')){
   snapshot('До удаления');db.logs.splice(+x,1);persist();go('history');notify('Занятие удалено');
  }break;
  case 'month4':month4=Math.min(0,month4+Number(x));render();break;
  case 'openRecords':statTab='Рекорды';page='progress';go('progress');break;
  case 'weekLight':db.lightWeek=x==='off'?null:key(day(monday(),+x*7));persist();render();break;
  case 'time4':{
   const p=pendingStart;
   if(!p)return;
   p.minutes=+x;p.plan=timeFit(p.full,p.minutes);
   drawReady();break;
  }
  case 'eff4':{
   const r=a.ex[x].rows[j];r.effort=r.effort===v?'':v;
   a.ex[x].effort=effortSummary(a.ex[x]);persist();render();break;
  }
  case 'copy4':{
   const prev=e.rows.findLast(t=>t.done);
   if(k<0||!prev)return;
   if(!e.rows[k].drop)e.rows[k].weight=prev.weight;
   e.rows[k].reps=prev.reps;persist();render();break;
  }
  case 'undo4':if(a.undo){
   const u=a.undo;
   a.ex.forEach((entry,index)=>{
    const earlier=u.ex[index];if(!earlier||earlier.id!==entry.id)return;
    const changed=earlier.rows.findIndex((r,k)=>entry.rows[k]?.done!==r.done);
    if(changed>=0){entry.rows.forEach((r,j)=>{if(earlier.rows[j]?.done!==r.done&&earlier.rows[j])Object.assign(r,earlier.rows[j])});entry.effort=effortSummary(entry)}
   });
   a.position=u.position;a.restUntil=u.restUntil;delete a.undo;persist();render();notify('Последняя отметка отменена');
  }break;
  case 'warmPick':$('#wkg').value=x;$('#wreps').value=j;break;
  case 'lower4':if(k>=0){e.rows[k].weight=x;persist();render()}break;
  case 'oldMachine':$('#device4').value=x;break;
  case 'notes4':notesMenu(e);break;
  case 'saveNotes4':{
   const machine=$('#device4').value.trim(),old=e.machine||'';
   if(machine!==old&&e.rows.some(r=>r.done)&&!confirm('Отнести все подходы этого упражнения в текущем занятии к выбранному тренажёру?'))return;
   e.note=$('#remark4').value.trim();
   if(old!==machine){
    db.machines[e.id]=machine;e.machine=machine;
    const init=newRows(a.plan.items[i]);let n=0;
    for(const r of e.rows)if(!r.drop){
     if(!r.done&&!r.touched&&init[n])Object.assign(r,init[n]);
     n++;
    }
   }
   delete a.undo;persist();dlg.close();render();break;
  }
  case 'drop4':{
   const pos=e.rows.findLastIndex(t=>t.done),r=e.rows[pos],step=stepFor(e.id);
   if(!r||number(r.weight)<=0)return notify('Сначала отметь подход с отягощением');
   e.rows.splice(pos+1,0,{weight:number(r.weight)>step?String(+(number(r.weight)-step).toFixed(3)):'',reps:r.reps,drop:true,done:false});
   a.restUntil=0;delete a.undo;persist();render();break;
  }
  case 'pairs4':pairMenu(a,i);break;
  case 'pair4':{
   if(e.pair!=null)delete a.ex[e.pair].pair;
   delete e.pair;
   if(+x>=0){e.pair=+x;a.ex[x].pair=i}
   delete a.undo;persist();dlg.close();render();break;
  }
 }
});
document.addEventListener('change',ev=>{
 const t=ev.target;
 if(t.id==='advance4'){db.advance=t.checked;persist()}
 if(t.dataset.rowrate!=null){
  const e=db.active.ex[t.dataset.rowrate];
  e.rows[t.dataset.j].effort=t.value;e.effort=effortSummary(e);persist();
 }
});

'use strict';
const days41=[1,2,3,4,5,6,0],abbr41=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
let wizard=null,readError=false;
const templateSlots=plan=>plan.map(p=>({day:p.day,id:p.id,time:''})).sort((a,b)=>days41.indexOf(a.day)-days41.indexOf(b.day));
function scheduleInit(d){
 d.slots??=templateSlots(d.plan);
 if(!Array.isArray(d.slots)||!d.slots.length||d.slots.length>7||
    new Set(d.slots.map(s=>s.day)).size!==d.slots.length||
    d.slots.some(s=>!days41.includes(s.day)||!d.plan.some(p=>p.id===s.id)||typeof s.time!=='string'||(s.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time))))throw Error('schedule');
 d.slots.sort((a,b)=>days41.indexOf(a.day)-days41.indexOf(b.day));
 if(!Number.isSafeInteger(d.savedAt)||d.savedAt<0||d.savedAt>Date.now()+86400000)delete d.savedAt;
 d.setupDone=d.setupDone!==false||!!d.active||d.logs.length>0;
 return d;
}
function freshStart(){return upgrade({plan:structuredClone(initialPlan),logs:[],active:null,setupDone:false})}
function readJournal(){
 let source;
 try{source=localStorage.getItem(storageKey)}catch{memoryOnly=true}
 const sources=[window.formaStored,source].filter(Boolean);
 const choices=[];
 for(const raw of sources){
  try{
   const obj=upgrade(JSON.parse(raw));validate41(obj);choices.push(obj);
  }catch{}
 }
 if(choices.length)return choices.sort((a,b)=>(Number(b.savedAt)||0)-(Number(a.savedAt)||0))[0];
 readError=!!sources.length;return freshStart();
}
function weeklySlots(w){
 const first=day(monday(),w*7),last=day(first,6),slots=[];
 for(const s of db.slots){
  const p=planById(s.id),d=day(first,(s.day+6)%7);
  if(!db.moves[slotId(p,d)])slots.push({p,d,time:s.time});
 }
 for(const [k,v] of Object.entries(db.moves)){
  if(v<key(first)||v>key(last))continue;
  const base=k.slice(2),p=planById(k[0]);
  const s=db.slots.find(t=>t.id===p.id&&t.day===fromDay(base).getDay());
  if(s)slots.push({p,d:fromDay(v),base,time:s.time});
 }
 return slots.sort((a,b)=>a.d-b.d);
}
function planLabel(p){
 const names=db.slots.filter(s=>s.id===p.id).map(s=>abbr41[s.day]);
 return (names.join(', ')||'Без дня')+' · '+esc(p.name);
}
function scheduleTime(p,d){
 const w=Math.round((monday(d)-monday())/604800000);
 const time=scheduleWeek(w).find(s=>s.p.id===p.id&&key(s.d)===key(d))?.time;
 return time?' · '+time:'';
}
function beginSetup(){
 dlg.close();wizard={slots:structuredClone(db.slots),step:1,first:!db.setupDone};
 showSetup();window.scrollTo(0,0);
}
function chooseDays(selected){
 const old=wizard.slots;
 const ids=db.plan.map(p=>p.id);
 const chosen=days41.filter(d=>selected.includes(d)),existing=old.filter(s=>chosen.includes(s.day));
 const free=ids.filter(id=>!existing.some(s=>s.id===id));
 wizard.slots=chosen.map((d,i)=>old.find(s=>s.day===d)||{day:d,id:free.shift()||ids[i%ids.length],time:''});
 showSetup();
}
function showSetup(){
 const { slots,step,first}=wizard;
 document.body.classList.add('setup41');document.body.classList.remove('training');
 const n=slots.length;
 const missing=db.plan.filter(p=>!slots.some(s=>s.id===p.id));
 const pick=step===1;
 main.innerHTML=`<section class="setupBox">
 <div class="row stepHead"><span class="eyebrow">Расписание · ${step} из 2</span>${first?'':`<button class="link" data-act="cancelSetup">Отмена</button>`}</div>
 <div class="steps41"><i></i><i class="${pick?'':'now'}"></i></div>
 ${pick?`<div class="intro41"><h1>Когда удобно<br>тренироваться?</h1><p>Выбери дни недели. Можно начать с твоего сплита или собрать свой график.</p></div>
 <div role="group" aria-label="Дни недели" class="days41">${days41.map(d=>`<button data-act="day41" data-x="${d}" aria-label="${dayNames[d]}" aria-pressed="${slots.some(s=>s.day===d)}">${abbr41[d]}<i></i></button>`).join('')}</div>
 <div class="quick41"><button data-act="preset41" data-x="135">Пн · Ср · Пт</button><button data-act="preset41" data-x="246">Вт · Чт · Сб</button><button class="link" data-act="preset41" data-x="">Очистить</button></div>
 <div class="plan41"><div class="row"><b>${n?count(n,['тренировка','тренировки','тренировок'])+' в неделю':'Выбери хотя бы один день'}</b>${icon('calendar')}</div>
 ${slots.map(s=>`<div class="row line41"><strong>${abbr41[s.day]}</strong><span>${esc(planById(s.id).name)}</span></div>`).join('')}
 <small>${n?'На следующем шаге можно изменить тренировку и время для каждого дня.':'Отметь дни выше или выбери готовый вариант.'}</small></div>
 <button class="primary full4" data-act="next41" ${n?'':'disabled'}>Дальше ${icon('arrow')}</button>
 ${first?'<button class="link restore41" data-act="restore41">Загрузить резервную копию</button><input id="file" type="file" accept=".json,application/json" hidden>':''}`:
 `<h1>Твоя неделя</h1><p>Назначь тренировку на каждый день. Время можно оставить пустым.</p>
 ${slots.map((s,i)=>`<div class="slot41">
 <div class="row"><b>${dayNames[s.day]}</b><span><button class="link" ${s.time?'':'hidden'} data-act="removeTime" aria-label="Убрать время" data-x="${i}">${icon('close',15)}</button><label class="timeLabel41 ${s.time?'hasTime':''}">${icon('time',15)}<span>Время</span><input class="${s.time?'setTime':''}" type="time" aria-label="Время · ${dayNames[s.day]}" data-time41="${i}" value="${s.time}"></label></span></div>
 <select aria-label="Тренировка · ${dayNames[s.day]}" data-slot41="${i}">${db.plan.map(p=>`<option value="${p.id}" ${s.id===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
 <small>${meta(planById(s.id))}${press(planById(s.id))}</small></div>`).join('')}
 ${missing.length?`<p class="missing41">Без дня в расписании · ${missing.map(p=>esc(p.name)).join(', ')}. Эти тренировки останутся в плане.</p>`:''}
 <div class="end41"><button class="outline" data-act="back41">Назад</button><button class="primary" data-act="save41">Сохранить</button></div>
 <small>Время отображается в плане. Уведомления не отправляются.</small>`}
 </section>`;
}
function saveSetup(){
 if(!wizard?.slots.length)return;
 const changed=wizard.slots.length!==db.slots.length||db.slots.some(s=>!wizard.slots.some(t=>t.day===s.day&&t.id===s.id));
 if(changed&&Object.keys(db.moves).length&&!confirm('Разовые переносы будут сброшены. История и начатое занятие сохранятся. Продолжить?'))return;
 if(changed)db.moves={};
 db.slots=structuredClone(wizard.slots);
 if(db.slots.length===3&&new Set(db.slots.map(s=>s.id)).size===3){
  db.plan=db.slots.map(s=>({...planById(s.id),day:s.day}));
 }
 db.setupDone=true;wizard=null;week=0;coachId=db.slots[0].id;persist();go('home');
}
function resetDialog(){
 modal(`<h2>Начать заново</h2><p>В журнале ${count(db.logs.length,['тренировка','тренировки','тренировок'])} и ${count(db.body.points.length,['замер','замера','замеров'])}. ${db.active?'Есть незавершённое занятие.':''}</p>
 <button class="reset41" data-act="clearJournal"><b>Сбросить результаты</b><small>Удалить тренировки, начатое занятие, замеры, рекорды и внутренние копии. Оставить расписание, упражнения и настройки.</small></button>
 <button class="reset41 red41" data-act="wipe41"><b>Полный сброс</b><small>Удалить все результаты, план и настройки. Заново выбрать дни и начать с исходного сплита.</small></button>
 <p>Оба варианта требуют подтверждения. Файлы, которые ты экспортировал отдельно, останутся.</p>
 <button class="link" data-act="export">Сначала сохранить копию в «Файлы»</button>
 <button class="outline full4" data-act="close">Отмена</button>`);
}
function reset41(all){
 if(!confirm(all?'Удалить все данные Forma на этом устройстве, включая настройки и автокопии? Откроется выбор дней. Отменить сброс нельзя.':'Удалить все результаты, замеры, начатую тренировку и автокопии? Расписание, упражнения и настройки останутся. Отменить сброс нельзя.'))return;
 if(all)db=freshStart();
 else {db.logs=[];db.active=null;db.copies=[];db.body={height:null,points:[]};db.lightWeek=null}
 readError=false;wizard=null;week=0;draft=null;editing4=null;pendingStart=null;gymMode=false;statTab='Обзор';coachTab='Подбор';coachId=db.slots[0].id;
 focusMode='mixed';duration='normal';selected=0;group='Все';query='';mapGroup='Грудь';month4=0;spanDays=30;
 reply='';promptText='';temporary=null;proposal=null;metric='';
 persist();go('home');if(!all)notify('Результаты сброшены');
}
function repair41(){
 document.body.classList.add('setup41');
 main.innerHTML=`<section class="panel setupBox"><h1>Восстановление</h1><p>Не удалось открыть журнал. Можно загрузить сохранённую копию или подтвердить полный сброс.</p><input id="file" type="file" accept=".json,application/json" hidden><button class="primary full4" data-act="restore41">Загрузить копию</button><button class="outline danger4 full4" data-act="wipe41">Полный сброс</button></section>`;
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button[data-act]');if(!el)return;
 const {act,x}=el.dataset;
 switch(act){
 case 'schedule41':beginSetup();break;
 case 'day41':{
  const days=wizard.slots.map(s=>s.day);
  chooseDays(days.includes(+x)?days.filter(d=>d!==+x):[...days,+x]);break;
 }
 case 'preset41':wizard.slots=[];chooseDays([...x].map(Number));break;
 case 'next41':if(wizard.slots.length){wizard.step=2;showSetup();window.scrollTo(0,0)}break;
 case 'back41':wizard.step=1;showSetup();window.scrollTo(0,0);break;
 case 'cancelSetup':wizard=null;go('home');break;
 case 'save41':saveSetup();break;
 case 'removeTime':wizard.slots[x].time='';showSetup();break;
 case 'restore41':$('#file').click();break;
 case 'reset41':resetDialog();break;
 case 'wipe41':reset41(true);break;
 }
});
document.addEventListener('change',({target:t})=>{
 if(t.dataset.slot41!=null){wizard.slots[t.dataset.slot41].id=+t.value;showSetup()}
 if(t.dataset.time41!=null)updateTime41(t);
});

function validate41(data){
 const dated=l=>/^\d{4}-\d\d-\d\d$/.test(l.scheduled)&&Number.isFinite(Date.parse(l.scheduled))&&Number.isSafeInteger(l.started);
 const validEx=(l,active)=>Array.isArray(l.ex)&&l.ex.length&&l.ex.every((x,i)=>typeof x.id==='string'&&Object.hasOwn(catalog,x.id)&&(!active||x.id===l.plan.items[i].id)&&(!x.warm||(Array.isArray(x.warm)&&x.warm.every(validWarm)))&&Array.isArray(x.rows)&&x.rows.length&&x.rows.every(r=>typeof r.weight==='string'&&typeof r.reps==='string'&&(active&&r.done===false||r.done===true&&validRow(r))));
 const a=data.active;
 if(!validSplit(data.plan)||!Array.isArray(data.logs)||!data.logs.every(l=>dated(l)&&typeof l.name==='string'&&Number.isSafeInteger(l.ended)&&validEx(l,false))||a!==null&&!(dated(a)&&validPlan(a.plan)&&validEx(a,true)&&a.ex.length===a.plan.items.length))throw Error();

}

function updateTime41(t){
 if(!wizard)return;
 wizard.slots[t.dataset.time41].time=t.value;
 t.classList.toggle('setTime',!!t.value);
 t.parentElement.classList.toggle('hasTime',!!t.value);
 t.parentElement.previousElementSibling.hidden=!t.value;
}
document.addEventListener('input',ev=>{if(ev.target.dataset.time41!=null)updateTime41(ev.target)});

// Double progression. A rating on the final working set is enough only
// when there is no contradictory rating earlier in that series.
function loadFor(x){
 const {id,sets,min,max}=x,step=stepFor(id),samples=workHistory(id);
 const normal=samples.filter(t=>!t.light),last=normal[0]||samples[0],light=!!x.deload;
 const goals=Array(sets).fill(min);
 const complete=(weights,title,why,stage=0)=>{
  const varied=weights.some(k=>k!==weights[0]);
  const kg=weights[0];
  const label=varied?weights.map(v=>v==null?'—':asKg(v)).join(' / ')+' '+liftUnit(id):kg===null?'Нужна проба':kg===0?'Без отягощения':asKg(kg)+' '+liftUnit(id);
  return {kg,weights:varied?weights:undefined,title,why,label,stage,goals};
 };
 const manual=(why)=>complete(Array(sets).fill(null),'Подбери вес',why);
 if(!last){
  if(['crunch','hanging-knee-raise',weighted].includes(id))return complete(Array(sets).fill(0),'Сначала техника','Укажи только дополнительный вес. Для собственного веса оставь 0.');
  return manual('Пока нет записей на этом оборудовании. После разминки введи вес первого подхода. Остальные можно изменить.');
 }
 if(last.days>=28)return manual('Перерыв от четырёх недель. Проверь нагрузку на лёгком пробном подходе.');
 const rows=last.rows.slice(0,sets),full=rows.length===sets,now=rows.map(t=>number(t.weight));
 const same=now.every(k=>k===now[0]);
 const weights=Array.from({length:sets},(_,i)=>now[i]??(same?now[0]:null));
 const reduce=k=>k===0?0:k!=null&&step<=k*.2?+(k-step).toFixed(3):null;
 if(light||last.days>=14)return complete(weights.map(reduce),'Облегчи нагрузку',light?'Лёгкая тренировка. Снижаем объём и вес. Прочерк означает, что вес нужно подобрать вручную.':'Перерыв от двух недель. Проверь меньшую нагрузку после разминки. Если шаг слишком большой, выбери вес вручную.');
 const at=s=>s.rows.slice(0,sets);
 const effort=(s,j)=>s.rows[j]?.effort||(j===s.rows.length-1&&!s.rows.some(t=>t.effort)?s.effort:'');
 const tough=(s,v)=>at(s).some((r,i)=>effort(s,i)===v)||s.effort===v;
 const aligned=s=>at(s).length===sets&&at(s).every((r,i)=>number(r.weight)===now[i]);
 const qualifies=s=>!!s&&!s.light&&aligned(s)&&at(s).every(r=>number(r.reps)>=max)&&!['hard','limit','ok'].some(v=>tough(s,v))&&effort(s,sets-1)==='easy';
 const miss=rows.filter(t=>number(t.reps)<min).length;
 const repeated=rows.map((r,j)=>{
  const q=normal[1]?.rows[j];
  return number(r.reps)<min&&q&&number(q.weight)===now[j]&&number(q.reps)<min;
 });
 const stale=normal.length>=3&&normal.slice(0,3).every(s=>aligned(s)&&at(s).every((r,j)=>number(r.reps)===number(rows[j].reps)));
 const flatMsg=stale?' Три занятия без изменений. Проверь отдых и технику.':'';
 rows.forEach((r,j)=>goals[j]=Math.min(max,Math.max(min,number(r.reps))));
 if(tough(last,'hard')||miss>=2||repeated.some(Boolean)){
  const next=weights.map((v,j)=>{
   if(!same&&!repeated[j]&&effort(last,j)!=='hard'&&!(miss>=2&&number(rows[j]?.reps)<min))return v;
   goals[j]=min;return reduce(v);
  });
  return complete(next,'Снизь нагрузку',(tough(last,'hard')?'Была отметка «Тяжело».':'Повторный недобор повторов.')+(next.includes(null)?' Доступный шаг слишком большой. Подбери меньшую нагрузку вручную.':' Проверь предложенный вес после разминки.'));
 }
 if(samples[0].light)return complete(weights,'Проверь вес',normal.length?'Последнее занятие было лёгким. Используем последнюю обычную серию без прибавки.':'Пока есть только лёгкие тренировки. Проверь нагрузку без прибавки.');
 if(miss)return complete(weights,'Повтори вес','Один подход ниже плана. Оставь вес и проверь отдых между подходами.');
 if(!full)return complete(weights,'Заверши серию','Записано '+rows.length+' из '+sets+' рабочих подходов. Пока без прибавки.');
 if(tough(last,'limit'))return complete(weights,'Повтори серию','Был подход на пределе. Оставь нагрузку прежней.'+flatMsg);
 if(qualifies(last)){
  if(!qualifies(samples[1])||samples[1].days-last.days>=14)return complete(weights,'Закрепи результат','Все подходы на верхней границе с запасом. Повтори серию в другой день на том же весе.',1);
  const allow=k=>k===0?id===weighted&&step<=2.5:k+step<=9999&&step<=k*.1;
  if(!weights.every(allow))return complete(weights,'Оставь вес',weights.includes(0)&&id!==weighted?'Для этого варианта с собственным весом прибавку не назначаем.':'Доступный шаг слишком велик. Выбери меньший шаг, если он есть в зале.',2);
  goals.fill(min);
  return complete(weights.map(k=>+(k+step).toFixed(3)),'Попробуй +'+asKg(step)+' кг','Две уверенные серии в разные дни. С новым весом вернись к нижней границе повторов.',2);
 }
 if(!['ok','easy'].includes(effort(last,sets-1)))return complete(weights,'Оцени запас','Отметь запас повторов после последнего подхода. Без оценки вес не повышается.'+flatMsg);
 const options=goals.map((v,i)=>i).filter(i=>goals[i]<max).sort((a,b)=>goals[a]-goals[b]||a-b);
 if(options.length){
  const pos=options[0];goals[pos]++;
  return complete(weights,'+1 повтор · подход '+(pos+1),'Сохрани вес. Попробуй '+goals[pos]+' вместо '+(goals[pos]-1)+' в подходе №'+(pos+1)+'.'+flatMsg);
 }
 return complete(weights,'Повтори серию','Верх диапазона достигнут. Для прибавки нужен запас от двух повторов в двух занятиях.'+flatMsg);
}
function goalFor(x){return loadFor(x).goals}
function next41(x,history=false){
 const r=loadFor(x);
 const desc=r.goals.map((n,j)=>{
  const k=r.weights?r.weights[j]:r.kg;return (k==null?'—':asKg(k))+' × '+n;
 });
 return `<details class="reason41"><summary><span>${r.title}</span><small>Почему?</small></summary>
 <p>${r.why}</p>
 <div class="goals41">${desc.map((s,i)=>`<span><small>№ ${i+1}</small><b>${s}</b></span>`).join('')}</div>
 <small>${liftUnit(x.id)} × повторы. ${history?'Подсказки пересчитываются по журналу.':'Можно изменить вручную.'}</small>
 <div class="meter41"><i class="${r.stage>0?'on':''}"></i><i class="${r.stage>1?'on':''}"></i><small>${r.stage} из 2</small></div>
 <small>Для прибавки выполни все подходы по ${x.max} повторов с запасом 2+ в два разных дня на тех же весах. Разминка и дроп-сеты не учитываются.</small></details>`;
}
function nextSummary(){
 const l=db.logs[0];if(!l)return '';
 const p=planById(l.planId);if(!p)return '';
 const items=p.items.filter(t=>l.ex.some(e=>e.id===t.id&&(e.machine||'')===(db.machines[t.id]||'')));
 if(!items.length)return '';
 return `<section class="panel summary41"><div class="eyebrow">Следующий раз</div><h3>${esc(p.name)}</h3>
 ${items.map(x=>`<div><b>${catalog[x.id].name}</b><small>${loadFor(x).label} · ${goalFor(x).join(' / ')} повт.</small>${next41(x,true)}</div>`).join('')}</section>`;
}
