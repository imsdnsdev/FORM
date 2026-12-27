'use strict';
// The journal and timers use their existing inputs. Visual layers never hold application state.
const formaControls=(()=>{
 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 document.addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey)document.documentElement.classList.add('usingKeys')},true);
 document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('usingKeys'),true);
 const sheetWidth=matchMedia('(max-width: 599px)');
 const all=(root,query)=>Array.from(root.querySelectorAll(query));
 const el=(tag,cls)=>{const x=document.createElement(tag);if(cls)x.className=cls;return x};
 const anim=(node,frames,opts)=>!reduce()&&node.animate?node.animate(frames,opts):null;
 const curve='cubic-bezier(.2,.8,.24,1)';
 const metric=el('canvas').getContext('2d');
 let watching;
 const sizeWatch=typeof ResizeObserver!=='undefined'?new ResizeObserver(entries=>{
  if(entries.some(entry=>entry.target===watching))fitPair(watching)
 }):null;
 function fitPair(pair){
  if(!pair||!pair.isConnected||!pair.clientWidth)return;
  const inputs=all(pair,'input');
  if(!inputs.length)return;
  const host=inputs[0].closest('.knob'),row=host.querySelector(':scope>div');
  const width=host.clientWidth-parseFloat(getComputedStyle(host).paddingInlineStart)*2;
  const max=Math.min(38,Math.max(25,Math.round(pair.clientWidth*.098)));
  const size=44;
  const space=width-2*size-3;
  const styles=getComputedStyle(inputs[0]);
  metric.font=styles.fontWeight+' 100px '+styles.fontFamily;
  const digit=metric.measureText('0').width;
  const length=v=>Array.from(v).reduce((s,c)=>s+(/\d/.test(c)?digit:metric.measureText(c).width),0)/100;
  // Reserve the same digit height for both fields, including fractional changes.
  const span=length('000,0')*.85;
  const stack=pair.clientWidth<280;
  pair.classList.toggle('stackDigits',stack);
  const available=Math.max(26,stack?row.clientWidth-6:space)
  const sizePx=Math.max(21,Math.min(max,Math.floor(available/span)));
  const value=sizePx+'px';
  if(pair.style.getPropertyValue('--counter-size')!==value)pair.style.setProperty('--counter-size',value);
  // Change glyph width only. The 44px buttons stay under the user's fingers.
  for(const field of inputs){
   const text=field.value||'0';
   const factor=Math.max(.5,length(text)-.023*text.length);
   const glyphSize=Math.min(sizePx,Math.max(17,Math.floor(available/(factor*.75))));
   field.parentElement.style.fontSize=glyphSize+'px';
   const room=Math.max(1,factor*glyphSize);
   const ratio=Math.min(1,available/room);
   field.parentElement.style.setProperty('--ratio',ratio.toFixed(3));
   field.parentElement.style.setProperty('--fit',100/ratio+'%')
  }
 }
 // Index characters relative to the decimal point. Carry, borrow and decimal steps all preserve equal places.
 function makeRail(str,side){
  const rail=el('span','digitRail '+side),parts=new Map();
  const decimal=str.search(/[.,]/),pivot=decimal<0?str.length:decimal;
  Array.from(str).forEach((letter,i)=>{
   const glyph=el('span');
   glyph.textContent=letter;
   parts.set(i-pivot,glyph);
   rail.append(glyph)
  });
  return {rail,parts}
 }
 function clearRoll(target){
  const wrap=target.parentElement;
  wrap?.querySelectorAll(':scope>.rollLayer').forEach(layer=>layer.remove());
  wrap?.classList.remove('isRolling')
 }
 function roll(target,from,to,direction){
  clearRoll(target);
  if(!direction||reduce()||from===to||!target.animate||document.hidden||!target.offsetWidth)return;
  const wrap=target.parentElement;
  const layer=el('span','rollLayer');
  layer.setAttribute('aria-hidden','true');
  layer.dataset.direction=direction>0?'up':'down';
  const before=makeRail(from,'previous'),after=makeRail(to,'next');
  layer.append(before.rail,after.rail);wrap.append(layer);
  const deltas=new Map();
  for(const [place,a] of before.parts){
   const b=after.parts.get(place);
   if(b&&a.textContent===b.textContent)deltas.set(place,a.getBoundingClientRect().left-b.getBoundingClientRect().left)
  }
  wrap.classList.add('isRolling');
  const duration=target.tagName==='INPUT'?285:230;
  const vertical=n=>`translate3d(0,${n}em,0)`;
  const glide={duration,easing:curve,fill:'both'};
  for(const [place,a] of before.parts){
   if(deltas.has(place)){a.style.visibility='hidden';continue}
   anim(a,[{transform:vertical(0),opacity:1},{transform:vertical(-.86*direction),opacity:0}],
    {duration:duration*.68,easing:'cubic-bezier(.32,.08,.6,1)',fill:'both'})
  }
  for(const [place,b] of after.parts){
   if(deltas.has(place)){
    const x=deltas.get(place);
    if(Math.abs(x)>.01)anim(b,[{transform:`translateX(${x}px)`},{transform:'translateX(0)'}],glide)
   }else anim(b,[{transform:vertical(.95*direction),opacity:0},{transform:vertical(0),opacity:1}],{...glide,delay:24})
  }
  const clean=()=>{
   if(layer.parentElement===wrap)clearRoll(target)
  };
  Promise.allSettled(layer.getAnimations({subtree:true}).map(a=>a.finished)).then(clean)
 }
 function updateClock(node,text){
  const prev=node.textContent;
  if(prev===text)return;
  node.textContent=text;
  if(/^\d+:\d\d/.test(prev)&&/^\d+:\d\d/.test(text)){
   const seconds=v=>v.split(':').reduce((n,j)=>n*60+Number(j),0);
   roll(node,prev,text,Math.sign(seconds(text)-seconds(prev)))
  }else clearRoll(node)
 }
 function step(input,value,dir){
  const before=input.value;
  input.removeAttribute('aria-invalid');
  input.value=value;
  const pair=input.closest('.knobs');
  fitPair(pair);
  roll(input,/^\d+(?:[.,]\d+)?$/.test(before)?before:'—',value,dir);
  pair.querySelector('.counterStatus').textContent=input.getAttribute('aria-label')+' '+value
 }
 function typed(input){clearRoll(input);fitPair(input.closest('.knobs'))}
 function setupDigits(root){
  if(root!==main)return;
  sizeWatch?.disconnect();watching=root.querySelector('.knobs');
  if(!watching)return;
  const status=el('span','counterStatus');status.setAttribute('role','status');
  status.setAttribute('aria-atomic','true');
  watching.append(status);
  all(watching,'input').forEach(input=>input.addEventListener('focus',()=>clearRoll(input)));
  sizeWatch?.observe(watching);fitPair(watching)
 }
// One presentation for every native single-select. The source still dispatches the same change event.
 const durationName=s=>{
  if(!s)return 'Без таймера';
  const m=Math.floor(s/60),r=s%60;
  if(!m)return r+' секунд';
  if(!r)return m+(m===1?' минута':m<5?' минуты':' минут');
  return m+' мин '+r+' с'
 };
 const arc=s=>{
  if(!s)return `<span class="timeArc isOff">${icon('muteTime',21)}</span>`;
  const angle=Math.PI*2*s/300;
  return `<span class="timeArc"><svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
   <circle cx="14" cy="14" r="10.5" fill="none" stroke="currentColor" opacity=".16" stroke-width="2.7"/>
   <circle cx="14" cy="14" r="10.5" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" transform="rotate(-90 14 14)" pathLength="300" stroke-dasharray="${s} 300"/>
   <circle cx="${14+Math.sin(angle)*10.5}" cy="${14-Math.cos(angle)*10.5}" r="2.05" fill="currentColor"/>
  </svg></span>`
 };
 const titles={restSelect:'Время отдыха',range:'Период',coachDay:'День тренировки',focusMode:'Акцент',duration:'Объём тренировки',weekday:'День недели',practiceDay:'День тренировки',add:'Добавить упражнение',metric:'Упражнение',muscle:'Группа мышц'};
 let active=null;
 function place(){
  if(!active)return;
  const {popup,button}=active;
  popup.style.removeProperty('left');popup.style.removeProperty('top');
  if(sheetWidth.matches)return;
  const box=button.getBoundingClientRect(),width=popup.offsetWidth,height=popup.offsetHeight;
  const gap=8,edge=12;
  let left=box.right-width,top=box.bottom+gap,anchor='right top';
  if(left<edge){left=box.left;anchor='left top'}
  if(top+height>innerHeight-edge){
   if(box.top-gap-height>=edge){top=box.top-gap-height;anchor='right bottom'}
   else if(box.right+gap+width<=innerWidth-edge){left=box.right+gap;top=box.top-height*.52;anchor='left center'}
   else if(box.left-gap-width>=edge){left=box.left-gap-width;top=box.top-height*.52;anchor='right center'}
   else {top=box.top-height*.52;anchor='center'}
  }
  popup.style.transformOrigin=anchor;
  popup.style.left=Math.round(Math.max(edge,Math.min(innerWidth-width-edge,left)))+'px';
  popup.style.top=Math.round(Math.max(edge,Math.min(innerHeight-height-edge,top)))+'px'
 }
 function sync(source,button,title){
  const text=source.selectedOptions[0]?.textContent.trim()||title;
  button.querySelector('.pickText').textContent=source.id==='add'&&source.value===''?title:text;
  button.setAttribute('aria-label',title===text?text:title+', '+text);
  button.disabled=source.disabled
 }
 function finish(choice,fast=false){
  if(!active||active.closing)return;
  const item=active;
  const {popup,button,source,title}=item;
  item.closing=true;
  const accepted=!!(choice&&!choice.disabled);
  if(accepted){
   all(popup,'[role=option]').forEach(it=>it.setAttribute('aria-selected',String(it===choice)))
  }
  function apply(){
   if(item!==active)return;
   active=null;
   popup.close();popup.remove();
   button.setAttribute('aria-expanded','false');
   if(accepted&&source.isConnected&&source.value!==choice.dataset.value){
    source.value=choice.dataset.value;
    sync(source,button,title);
    source.dispatchEvent(new Event('change',{bubbles:true}))
   }
   const next=document.getElementById(button.id);
   if(next?.isConnected)next.focus({preventScroll:true})
  }
  const motion=fast?null:anim(popup,[
   {opacity:1,transform:getComputedStyle(popup).transform},
   {opacity:0,transform:sheetWidth.matches?'translateY(38px) scale(.99)':'scale(.965)'}
  ],{duration:135,delay:accepted?45:0,easing:'ease-in',fill:'forwards'});
  if(motion)motion.finished.then(apply,apply);else apply()
 }
 function open(source,button,title){
  if(active||source.disabled)return;
  const popup=el('dialog','choiceSurface');
  popup.id='choiceSheet';popup.setAttribute('aria-labelledby','choiceHeading');
  const rest=source.id==='restSelect';
  const hint=rest?(source.closest('.running')?'Смена времени перезапустит таймер':'Автозапуск после подхода'):'';
  const list=el('div','choiceList');
  list.id='formaOptions';list.setAttribute('aria-labelledby','choiceHeading');list.setAttribute('role','listbox');
  popup.innerHTML=`<div class="choiceHead">
    <i class="dragHandle" aria-hidden="true"></i>
    <div><h2 id="choiceHeading">${esc(title)}</h2>${hint?`<small>${hint}</small>`:''}</div>
    <button class="dismissPick square" type="button" aria-label="Закрыть список">${icon('close',18)}</button>
   </div>`;
  popup.classList.toggle('timeChoices',rest);
  let current;
  for(const opt of source.options){
   if(source.id==='add'&&!opt.value)continue;
   const node=el('button','choiceItem');
   node.type='button';node.dataset.value=opt.value;
   node.setAttribute('role','option');node.setAttribute('aria-selected',String(opt.selected));
   node.disabled=opt.disabled;node.tabIndex=-1;
   const label=rest?durationName(Number(opt.value)):opt.textContent;
   node.innerHTML=(rest?`<span class="durationDigits">${opt.value==='0'?'Выкл.':secLabel(Number(opt.value))}</span>`:'')+`<span class="optionName">${esc(label)}</span><span class="chosenTick">${icon('check',16)}</span>`;
   if(opt.selected)current=node;
   list.append(node)
  }
  popup.append(list);
  active={popup,source,button,title,closing:false};
  const items=all(list,'button:not(:disabled)');
  current=current||items[0];
  const move=(item,center=false)=>{
   if(!item)return;
   for(const node of items)node.tabIndex=item===node?0:-1;
   item.focus({preventScroll:true});
   const y=item.offsetTop,h=item.offsetHeight;
   if(center)list.scrollTop=y-(list.clientHeight-h)*.5;
   else if(y<list.scrollTop)list.scrollTop=y;
   else if(y+h>list.scrollTop+list.clientHeight)list.scrollTop=y+h-list.clientHeight
  };
  if(!current){list.innerHTML='<p>В этом плане уже есть все упражнения.</p>';list.removeAttribute('role')}
  popup.querySelector('.dismissPick').onclick=()=>finish();
  popup.addEventListener('cancel',e=>{e.preventDefault();finish()});
  // A list can be sliding under the finger. A tap belongs to the row that
  // received the press, while drags and scrolling must not choose an option.
  let pressedOption=null;
  popup.addEventListener('pointerdown',e=>{
   const item=e.target.closest('[role=option]');
   pressedOption=item&&e.isPrimary&&e.button===0?{item,x:e.clientX,y:e.clientY,scroll:list.scrollTop}:null;
  },{passive:true});
  popup.addEventListener('pointercancel',()=>pressedOption=null);
  popup.addEventListener('click',e=>{
   const down=pressedOption;
   pressedOption=null;
   if(down&&e.detail>0&&(Math.hypot(down.x-e.clientX,down.y-e.clientY)>14||Math.abs(down.scroll-list.scrollTop)>3))return;
   const option=down&&e.detail>0?down.item:e.target.closest('[role=option]');
   if(option){finish(option);return}
   if(e.target!==popup)return;
   const r=popup.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)finish()
  });
  let buffer='',last=0;
  popup.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||!items.length)return;
   const start=items.indexOf(document.activeElement);
   const actions={ArrowUp:start-1,ArrowDown:start+1,Home:0,End:items.length-1,PageUp:start-6,PageDown:start+6};
   if(Object.hasOwn(actions,e.key)){
    e.preventDefault();move(items[Math.min(items.length-1,Math.max(0,actions[e.key]))])
   }else if(e.key.length===1&&e.key!==' '){
    const t=performance.now();buffer=(t-last>700?'':buffer)+e.key.toLowerCase();last=t;
    const match=items.find(n=>n.textContent.trim().toLowerCase().startsWith(buffer));
    if(match){e.preventDefault();move(match)}
   }
  });
  const head=popup.querySelector('.choiceHead');
  let drag=null;
  head.addEventListener('pointerdown',event=>{
   if(!sheetWidth.matches||event.target.closest('button')||!event.isPrimary)return;
   drag={start:event.clientY,id:event.pointerId};
   head.setPointerCapture(event.pointerId)
  });
  head.addEventListener('pointermove',ev=>{
   if(!drag||drag.id!==ev.pointerId)return;
   const y=Math.max(0,ev.clientY-drag.start);
   popup.style.transform=`translateY(${y}px)`
  });
  const endDrag=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dy=e.clientY-drag.start;
   drag=null;
   if(e.type==='pointerup'&&dy>Math.min(86,popup.clientHeight*.25)){finish();return}
   const at=popup.style.transform;
   popup.style.removeProperty('transform');
   if(at)anim(popup,[{transform:at},{transform:'translateY(0)'}],{duration:225,easing:curve})
  };
  head.addEventListener('pointerup',endDrag);head.addEventListener('pointercancel',endDrag);
  document.body.append(popup);
  button.setAttribute('aria-expanded','true');
  popup.showModal();
  place();move(current,true);formaMotion.list(popup,'.choiceItem');
  anim(popup,[
   {opacity:0,transform:sheetWidth.matches?'translateY(28px) scale(.988)':'scale(.94)'},
   {opacity:1,transform:'translateY(0) scale(1)'}
  ],{duration:sheetWidth.matches?310:220,easing:curve});
 }
 function bind(root){
  setupDigits(root);
  for(const source of all(root,'select:not(.choiceSource)')){
   const label=source.closest('label');
   const labelText=label?Array.from(label.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim():'';
   if(!source.id)source.id=source.dataset.like?'like-'+source.dataset.like:'effort-'+source.dataset.effort;
   const title=titles[source.id]||source.getAttribute('aria-label')||labelText||'Выбор';
   const trigger=el('button','pickTrigger');
   trigger.type='button';trigger.id='pick-'+source.id;trigger.dataset.source=source.id;
   trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');
   trigger.innerHTML=(source.id==='add'?icon('plus',17):'')+'<span class="pickText"></span><span class="pickArrow">'+icon('down',17)+'</span>';
   source.hidden=true;source.tabIndex=-1;source.classList.add('choiceSource');
   source.after(trigger);
   if(label){label.htmlFor=trigger.id;label.before(source)}
   sync(source,trigger,title);
   trigger.addEventListener('click',()=>open(source,trigger,title));
   source.addEventListener('change',()=>sync(source,trigger,title));
   trigger.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();open(source,trigger,title)}
   })
  }
 }
 window.addEventListener('resize',place,{passive:true});
 return {bind,typed,step,clock:updateClock,dismiss:(fast=false)=>finish(null,fast)};
})();
