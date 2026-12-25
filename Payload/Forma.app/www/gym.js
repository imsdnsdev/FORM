'use strict';

let mapGroup='Грудь',statTab='Обзор',spanDays=30,gymMode=false,coachTab='Подбор',reply='',promptText='';
const regionGroups={chest:'Грудь',obliques:'Пресс',abs:'Пресс',biceps:'Бицепс',triceps:'Трицепс',trapezius:'Спина',deltoids:'Плечи',adductors:'Бёдра',quadriceps:'Бёдра',calves:'Икры',forearm:'Предплечья','upper-back':'Спина','lower-back':'Поясница',gluteal:'Ягодицы',hamstring:'Задняя поверхность бедра'};
const muscleGroups=[...new Set(Object.values(regionGroups))];
function affected(id){
 const extra={
 'squat':['Бёдра','Ягодицы'],'leg-press':['Бёдра','Ягодицы'],'leg-extension':['Бёдра'],
 'romanian-deadlift':['Задняя поверхность бедра','Ягодицы','Поясница'],
 'seated-leg-curl':['Задняя поверхность бедра'],'standing-calf-raise':['Икры'],
 'reverse-barbell-curl':['Бицепс','Предплечья'],'hammer-curl':['Бицепс','Предплечья']
 };
 return extra[id]||[catalog[id].group];
}
const todayDay=()=>Date.parse(key(new Date()));
const ageOf=l=>Math.round((todayDay()-Date.parse(key(new Date(l.ended))))/86400000);
const entries=logs=>logs.flatMap(l=>l.ex);
const setsOf=logs=>entries(logs).flatMap(e=>e.rows);
const inRange=(days,skip=0)=>db.logs.filter(l=>ageOf(l)>=skip&&ageOf(l)<days+skip);
const repsOf=logs=>setsOf(logs).reduce((s,r)=>s+number(r.reps),0);
function tonnage(logs){
 // Записи пары гантелей и двух рычагов переводим в общую массу.
 return entries(logs).reduce((total,e)=>total+e.rows.reduce((s,r)=>s+number(r.weight)*number(r.reps),0)*(catalog[e.id].gear.startsWith('Гантел')||e.id===hammer?2:1),0);
}
const fmtVolume=v=>v>=10000?asKg(+(v/1000).toFixed(2))+' т':asKg(+v.toFixed(2))+' кг';
const setCount=n=>count(n,['подход','подхода','подходов']);
function muscleData(g){
 const sessions=db.logs.map(l=>({l,ex:l.ex.filter(e=>affected(e.id).includes(g))})).filter(s=>s.ex.length);
 const age=sessions.length?ageOf(sessions[0].l):null;
 const volume=sessions.filter(s=>ageOf(s.l)<7).flatMap(s=>s.ex).reduce((n,e)=>n+e.rows.length,0);
 return {sessions,volume,age,shade:volume===0?'never':volume>=9?'fresh':volume>=5?'recent':'older'};
}
function bodyMap(){
 const data=Object.fromEntries(muscleGroups.map(g=>[g,muscleData(g)])),now=data[mapGroup];
 const figure=side=>`<svg class="anatomy" role="group" aria-label="${side==='Front'?'Спереди':'Сзади'}" viewBox="${side==='Front'?0:724} 0 724 1448">
 ${Object.entries(anatomy[side]).map(([part,paths])=>{
  const g=regionGroups[part];
  return `<g ${g?`data-region="${g}" class="${data[g].shade} ${g===mapGroup?'focused':''}"`:'class="joint"'}>${g?`<title>${g}</title>`:''}${paths.map(d=>`<path d="${d}"/>`).join('')}</g>`;
 }).join('')}</svg>`;
 const matches=Object.values(catalog).filter(e=>affected(e.id).includes(mapGroup));
 return `<header><h1>Карта мышц</h1><button class="outline" data-act="progress">${icon('progress',17)}Статистика</button></header>
 <div class="splitView"><div class="panel visual">
 <div class="row"><h3>Подходы за 7 дней</h3>${icon('target')}</div>
 <div class="figures">${figure('Front')}${figure('Back')}</div>
 <div class="keyline">${[['fresh','9 и более'],['recent','5–8'],['older','1–4'],['never','0']].map(([k,t])=>`<span><i class="dot ${k}"></i>${t}</span>`).join('')}</div>
 <small>Цвет отражает число рабочих подходов за неделю. Это условная шкала нагрузки, по ней нельзя судить о восстановлении.</small>
 </div><div class="panel muscleData"><select aria-label="Группа мышц" id="muscle">${muscleGroups.map(g=>`<option ${g===mapGroup?'selected':''}>${g}</option>`).join('')}</select>
 <div class="row miniStats"><div><small>За 7 дней</small><h3>${setCount(now.volume)}</h3></div><div><small>Последний раз</small><h3>${now.sessions.length?fmt(new Date(now.sessions[0].l.ended)): 'Нет записей'}</h3></div></div>
 ${now.sessions.length ?'<h3>Вес и повторы · старт → сейчас</h3>'+trend4(matches):''}<h3>Упражнения</h3>${matches.map(e=>`<button class="exercise" data-act="tech" data-x="${e.id}"><b>${e.name}<small>${e.gear}</small></b>${icon('play',14)}</button>`).join('')}
 <h3>Из журнала</h3>${now.sessions.slice(0,3).map(s=>`<small>${dateLabel(s.l)}</small>${s.ex.map(e=>`<div class="maplog">${catalog[e.id].name}<small>${describeSets(e)}</small></div>`).join('')}`).join('')||'<p>Отметь рабочие подходы и сохрани тренировку.</p>'}
 </div></div><div class="pills">${muscleGroups.map(g=>`<button data-act="region" data-x="${g}" class="${g===mapGroup?'chosen':''}">${g}</button>`).join('')}</div>
 <small>Учитываются основные группы мышц упражнения. Один подход может относиться к нескольким зонам.</small>`;
}
function describeSets(e){
 return e.rows.map(r=>asKg(number(r.weight))+' × '+number(r.reps)).join('  ·  ');
}
function bestSet(id,logs=db.logs){
 const rows=entries(logs).filter(e=>e.id===id).flatMap(e=>e.rows);
 return rows.sort((a,b)=>number(b.weight)-number(a.weight)||number(b.reps)-number(a.reps))[0];
}
function smartInfo(x){
 const prev=lastSets(x.id).find(e=>(e.machine||'')===(db.machines[x.id]||'')),record=prev?recordsFor(x.id).best:null,advice=loadFor(x);
 const best=record?asKg(number(record.weight))+' × '+number(record.reps):'—';
 const goal=goalFor(x).join(' / ');
 return `<div class="goals"><div><small>Цель по повторам</small><b>${goal}</b></div><div><small>Рекорд в журнале</small><b>${best}</b></div>
 <div><small>${prev?'В прошлый раз':'Первый ориентир'}</small><b>${prev?describeSets(prev):advice.label}</b></div></div>`;
}
function newRows(item){
 const rec=loadFor(item);
 return goalFor(item).map((r,i)=>{const kg=rec.weights?rec.weights[i]:rec.kg;return {weight:db.autoWeight&&kg!=null?String(kg):'',reps:String(r),done:false}});
}
const tabs=(names,sel,act)=>`<div class="pills">${names.map(t=>`<button data-act="${act}" data-x="${t}" class="${t===sel?'chosen':''}">${t}</button>`).join('')}</div>`;
function badges(){
 const logs=db.logs,weights=tonnage(logs),distinct=new Set(entries(logs).map(e=>e.id)).size;
 const weeks=new Map();
 for(const l of logs){
  const k=key(monday(new Date(l.ended)));
  if(!weeks.has(k))weeks.set(k,new Set());
  weeks.get(k).add(l.planId);
 }
 const full=[...weeks.values()].filter(s=>s.size>=3).length;
 return [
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
function awards(){
 const list=badges(),won=list.filter(b=>b[2]>=b[3]).length;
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
 const active=months.map(d=>logs.filter(l=>key(d)===key(new Date(l.ended))));
 const records=[...new Set(entries(logs).map(e=>e.id))];
 return `<div class="row"><h3>За ${spanDays} дней</h3><select id="range" aria-label="Период">${[7,30,90].map(n=>`<option ${n===spanDays?'selected':''} value="${n}">${n} дней</option>`).join('')}</select></div>
 <div class="totals">${a.map((v,i)=>`<article class="panel"><small>${names[i]}</small><h2>${i===3?fmtVolume(v):asKg(v)}</h2><small>Ранее ${i===3?fmtVolume(b[i]):asKg(b[i])}</small></article>`).join('')}</div>
 <div class="splitView"><section class="panel"><h3>Календарь занятий</h3><small>${fmt(months[0])} — ${fmt(months.at(-1))}</small>
 <div class="month">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat((months[0].getDay()+6)%7)}${months.map((d,i)=>`<button class="${active[i].length?'trained':''}" data-act="daily" data-x="${key(d)}" title="${fmt(d)}" ${active[i].length?'':'disabled'}>${d.getDate()}</button>`).join('')}</div><small>${active.filter(a=>a.length).length} дн. в зале · нажми на отмеченную дату</small></section>
 <section class="panel"><h3>Подходы по группам</h3>${sorted.map(([g,n])=>`<div class="barGroup"><span>${g}</span><progress max="${sorted[0][1]||1}" value="${n}"></progress><b>${n}</b></div>`).join('')}</section></div>
 <section class="panel"><h3>Лучшие подходы за период</h3>${records.map(id=>{const r=bestSet(id,logs);return `<button class="exercise" data-act="graph" data-x="${id}"><b>${catalog[id].name}</b><span>${asKg(number(r.weight))} кг × ${number(r.reps)}</span></button>`}).join('')||'<p>Здесь появятся результаты сохранённых тренировок.</p>'}</section>
 <small>«Ранее» — предыдущие ${spanDays} дней. Тоннаж учитывает внешний вес × повторы, обе гантели или стороны Хаммера. Разминка и масса тела исключены. На графике групп каждый подход учтён один раз.</small>`;
}
function stats(){
 return `<header><h1>Статистика</h1><button class="outline" data-act="showBadges">${icon('award',18)}${badges().filter(b=>b[2]>=b[3]).length} из 8</button></header>
 ${tabs(['Обзор','Рекорды','По упражнениям','Достижения'],statTab,'statsTab')}${statTab==='Рекорды'?recordsPage():statTab==='Обзор'?summaryStats():statTab==='Достижения'?awards():progress().replace('<header><h1>Прогресс</h1></header>','')}`;
}


const secLabel=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;

function gymInit(data){
 if(!data.restRules||typeof data.restRules!=='object'||Array.isArray(data.restRules)||!Object.values(data.restRules).every(s=>[0,30,60,90,120,150,180,240,300].includes(s)))data.restRules={};
 if(![0,30,60,90,120,150,180,240,300].includes(data.rest))data.rest=90;
 if(data.active){
  const a=data.active;
  a.position=Number.isInteger(a.position)&&a.position>=0&&a.position<a.ex.length?a.position:0;
  a.restUntil=Number.isFinite(a.restUntil)&&a.restUntil<=Date.now()+3600000?a.restUntil:0;
  for(const x of a.ex)if(!Array.isArray(x.warm)||!x.warm.every(validWarm))x.warm=[];
 }
 return data;
}
function validWarm(r){return r&&typeof r.weight==='string'&&typeof r.reps==='string'&&/^\d{1,4}([.,]\d{1,3})?$/.test(r.weight)&&/^[1-9]\d{0,2}$/.test(r.reps)}
function restTick(){
 const a=db.active;if(!a)return;
 const left=Math.max(0,Math.ceil(((a.restUntil||0)-Date.now())/1000));
 if(a.restUntil&&left===0){
  a.restUntil=0;persist();
  if(navigator.vibrate&&document.visibilityState==='visible')navigator.vibrate([160,100,160]);
  notify('Время отдыха вышло');
 }
 const timer=$('#restClock');
 if(timer){timer.textContent=left?secLabel(left):'Готов';$('#restPanel').classList.toggle('running',left>0)}
}
function restPanel(){
 return `<div id="restPanel" class="restBox"><div><small>Отдых</small><strong id="restClock">Готов</strong></div><select id="restSelect" aria-label="Отдых после подхода">${[0,30,60,90,120,150,180,240,300].map(s=>`<option value="${s}" ${s===restSeconds()?'selected':''}>${s?secLabel(s):'Выкл.'}</option>`).join('')}</select><button data-act="restStart" class="square" title="Запустить" aria-label="Запустить таймер">${icon('play',14)}</button><button data-act="extend" class="outline">+30 с</button><button data-act="skipRest" class="link">Пропустить</button></div>`;
}
function gym(){
 const a=db.active,i=a.position||0,x=a.ex[i],item=a.plan.items[i],e=catalog[x.id];
 const rows=a.ex.flatMap(x=>x.rows),total=rows.length,done=rows.filter(r=>r.done).length;
 const j=x.rows.findIndex(r=>!r.done),row=x.rows[j];
 const step=stepFor(x.id);
 const knob=(field,label,delta)=>`<div class="knob"><small>${label}</small><div><button data-act="bump" data-k="${field}" data-n="${-delta}" aria-label="Уменьшить ${label}">−</button><input data-field="${field}" data-i="${i}" data-j="${j}" inputmode="${field==='reps'?'numeric':'decimal'}" aria-label="${label}" placeholder="—" maxlength="7" value="${esc(row[field])}"><button data-act="bump" data-k="${field}" data-n="${delta}" aria-label="Увеличить ${label}">+</button></div><small>Шаг ${asKg(delta)}</small></div>`;
 const warm=x.warm||[];
 return `<div class="row gymTop"><button class="link" data-act="table">Все подходы</button><b id="timer"></b><button class="outline" data-act="finish">Завершить · ${done}/${total}</button></div>
 <div class="rail4 gym4"><i style="background:linear-gradient(to right,var(--lime) ${100*done/total}%,#34383b 0)"></i></div>${banner4()}<div class="gymLayout"><div class="panel gymMain">
 <div class="row"><span class="eyebrow"><i></i>${a.light?'Легко':'В зале'} · ${i+1} / ${a.ex.length}</span><button class="link" data-act="tech" data-x="${x.id}">${icon('play',14)}Техника</button></div>
 <h2>${e.name}</h2><small>${e.group} · ${target(item)} · ${liftUnit(x.id)}</small>
 ${e&&x.pair!=null?`<small class="lime">В паре · ${catalog[a.ex[x.pair].id].name}</small>`:''}
  ${smartInfo(item)}${next41(item)}${liveAdvice(x,item)}
 ${j>=0?`<div class="row"><b>${row.drop?'Дроп-сет':'Подход '+(j+1)+' из '+x.rows.length}</b><button class="link" data-act="step" data-x="${i}">Шаг ${asKg(step)} кг</button></div>
 <div class="knobs">${knob('weight','Вес, кг',step)}${knob('reps','Повторы',1)}</div>
 <button class="primary large" data-act="done" data-x="${i}" data-j="${j}">${icon('check')}Подход выполнен</button>`:`<h3>Все подходы отмечены</h3><button class="primary large" data-act="${done===total?'finish':'nextExercise'}">${done===total?'Завершить тренировку':'Дальше'} </button>`}
 ${restPanel()}${extraGym(x,i,j)}
 <div class="row tools"><button class="link" data-act="warm">+ Разминка</button><button class="link" data-act="plates">${icon('dumb',16)}Блины</button><button class="link" data-act="busy">${icon('swap',16)}Занято</button></div>
 <div class="setChips">${warm.map((r,k)=>`<button data-act="undoWarm" data-x="${k}" title="Убрать разминку">Р · ${esc(r.weight)} × ${esc(r.reps)} ×</button>`).join('')}${x.rows.map((r,k)=>r.done?`<button class="trained" data-act="done" data-x="${i}" data-j="${k}" title="Снять отметку">✓ ${esc(r.weight)} × ${esc(r.reps)}</button>`:'').join('')}<button data-act="more" data-x="${i}">+ Подход</button></div>
 ${advice(item,i)}</div>
 <div class="panel queue"><h3>${esc(a.plan.name)}</h3><progress max="${total}" value="${done}"></progress>
 ${a.ex.map((v,k)=>`<button class="exercise ${k===i?'picked':''}" data-act="focusExercise" data-x="${k}"><b>${catalog[v.id].name}</b><span>${v.rows.filter(r=>r.done).length}/${v.rows.length}</span></button>`).join('')}
 <small>Нажми на выполненный подход, чтобы исправить запись. Разминочные подходы не влияют на прогрессию.</small></div></div>`;
}
function gymMove(i){
 db.active.position=i;gymMode=true;persist();go('session');
}
function warmDialog(){
 modal(`<h2>Разминочный подход</h2>${warm4()}<p>Запишется отдельно, без влияния на рабочий вес и статистику.</p><div class="formrow"><label>Вес, кг<input id="wkg" type="text" inputmode="decimal" placeholder="0"></label><label>Повторы<input id="wreps" inputmode="numeric" placeholder="10"></label></div><button data-act="saveWarm" class="primary">Добавить разминку</button>`);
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
 ${x.rows.some(r=>r.done)||x.warm?.length?'<p>В упражнении уже есть записи. Замена заблокирована, чтобы сохранить результаты.</p>':options.map(c=>`<button class="exercise" data-act="busySwap" data-x="${c.id}"><b>${c.name}<small>${c.gear}</small></b></button>`).join('')||'<p>Свободных замен для этой группы нет.</p>'}`);
}
function gymAction(act,el){
 const a=db.active;
 if(!a)return;
 const i=a.position||0,x=a.ex[i];
 switch(act){
 case 'focusExercise':gymMove(+el.dataset.x);break;
 case 'gym':gymMove(i);break;
 case 'table':gymMode=false;go('session');break;
 case 'bump':{
  const row=x.rows.find(r=>!r.done),k=el.dataset.k,n=number(row[k])||0;
  row.touched=true;row[k]=String(Math.min(k==='reps'?999:9999,Math.max(k==='reps'?1:0,+(n+Number(el.dataset.n)).toFixed(3))));
  persist();render();break;
 }
 case 'restStart':a.restUntil=Date.now()+(restSeconds()||90)*1000;persist();restTick();break;
 case 'extend':a.restUntil=Math.max(Date.now(),a.restUntil||0)+30000;persist();restTick();break;
 case 'skipRest':a.restUntil=0;persist();restTick();break;
 case 'warm':warmDialog();break;
 case 'saveWarm':{
  const r={weight:$('#wkg').value.trim(),reps:$('#wreps').value.trim()};
  if(!validWarm(r))return notify('Укажи массу и повторы');
  (x.warm??=[]).push(r);delete a.undo;persist();dlg.close();render();break;
 }
 case 'undoWarm':x.warm.splice(+el.dataset.x,1);persist();render();break;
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
  if(!confirm('Заменить упражнение только в этой тренировке? Незавершённые поля будут сброшены.'))return;
  const alt=initialPlan.flatMap(p=>p.items).find(t=>t.id===id);
  const item={id,deload:!!a.light,sets:a.plan.items[i].sets,min:alt?.min??8,max:alt?.max??12};
  delete a.undo;a.plan.items[i]=item;a.ex[i]={id,pair:x.pair,machine:db.machines[id]||'',rows:newRows(item),warm:[]};gymMove(i);break;
 }
 }
}


const requests=['Что тренировать сегодня?','Спина за 35 минут','Устал, нужна лёгкая тренировка','Как прогрессирует жим?','Итоги недели'];
function offlinePanel(){
 return `<section class="panel trainer"><div class="eyebrow"><i></i>На устройстве</div><h2>Разбор тренировки</h2>
 <p>Напиши день или группу мышц, время и самочувствие. Можно спросить о рабочих весах или итогах недели.</p>
 <form id="askLocal" class="ask"><input id="question" aria-label="Вопрос тренеру" value="${esc(promptText)}" placeholder="Например, грудь на 40 минут" maxlength="220"><button class="primary" type="submit">Спросить </button></form>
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
 const plan=byDay>=0?planById(db.slots.find(s=>s.day===byDay)?.id):requested?db.plan.find(p=>p.items.some(x=>catalog[x.id].group===requested)):upcoming().p;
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
  const recent=lastSets(x.id).filter(e=>(e.machine||'')===(db.machines[x.id]||'')).slice(0,3),load=loadFor(x);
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
 if (minutes){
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
 return `<div class="row"><h3>Умная практика</h3><select id="practiceDay" aria-label="Выбери тренировку">${db.plan.map(x=>`<option value="${x.id}" ${x.id===p.id?'selected':''}>${planLabel(x)}</option>`).join('')}</select></div>
 <p>Сравни последнюю запись с целью. Дополнительный повтор предлагается при запасе сил. Прибавка веса — после двух уверенных занятий.</p>
 ${weekAdvice()}${volumeView()}<div class="stack">${p.items.map(x=>{const r=loadFor(x);return `<section class="panel"><div class="row"><h3>${catalog[x.id].name}</h3>${btn('tech','play','Техника',x.id)}</div><p>${target(x)} · <b class="lime">${r.label}</b></p>${smartInfo(x)}${next41(x)}</section>`}).join('')}</div>`;
}
function center(){
 const heading='<header><h1>ИИ-центр</h1><span class="eyebrow"><i></i>Офлайн</span></header>';
 const menu=tabs(['Подбор','Практика','Спросить'],coachTab,'coachTab');
 return heading+menu+(coachTab==='Спросить'?offlinePanel():coachTab==='Практика'?practice():coach().replace(/^<header>.*?<\/header>/,''));
}
function ask(s){promptText=s;reply=assistantAnswer(s);render();$('.answer')?.scrollIntoView({block:'nearest'})}
document.addEventListener('submit',ev=>{if(ev.target.id==='askLocal'){ev.preventDefault();ask($('#question').value)}});
document.addEventListener('click',ev=>{
 const region=ev.target.closest('[data-region]');
 if(region){mapGroup=region.dataset.region;render();return}
 const el=ev.target.closest('button[data-act]');if(!el)return;
 const {act,x,date}=el.dataset;
 switch(act){
 case 'gymStart':gymMode=true;start(x,date);break;
 case 'oneOff':if(temporary){gymMode=true;start(temporary.id,key(new Date()),temporary)}break;
 case 'coachTab':coachTab=x;if(x==='Спросить'){temporary=null;reply=''}render();break;
 case 'example':ask(requests[+x]);break;
 case 'region':mapGroup=x;render();break;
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
 if(t.id==='restSelect'){db.restRules[db.active.ex[db.active.position||0].id]=+t.value;db.active.restUntil=db.active.restUntil&&restSeconds()?Date.now()+restSeconds()*1000:0;persist();restTick()}
 if(t.id==='muscle'){mapGroup=t.value;render()}
 if(t.id==='range'){spanDays=+t.value;render()}
 if(t.id==='practiceDay'){coachId=+t.value;render()}
});
