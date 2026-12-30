'use strict';
// Forma motion. The DOM is authoritative. Interruptions cancel only the presentation.
const formaMotion=(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const subtle='cubic-bezier(.18,.84,.24,1)',spring='cubic-bezier(.24,.92,.28,1.14)'
 const idle=()=>reduce.matches||document.visibilityState==='hidden'
 const frame=(node,frames,length=270,delay=0,easing=subtle)=>{
  if(idle()||!node?.animate)return null
  return node.animate(frames,{duration:length,delay,easing,fill:'backwards'})
 }
 let action='',closing,press,boot=true
 const key=el=>el.dataset.key
 const grid=root=>new Map([...root.querySelectorAll('[data-key]')].map(e=>[key(e),{box:e.getBoundingClientRect(),marked:e.classList.contains('complete')}]))
 const visible=el=>{const box=el.getBoundingClientRect();return box.bottom>-30&&box.top<innerHeight+40}
 const list=(root,sel='.exercise,.agenda,.menuRow,.record,.recommend,.choiceItem,.pref,.journal,.medals article',max=13)=>{
   if(idle())return
   let i=0
   for(const node of root.querySelectorAll(sel)){
    if(!visible(node))continue
    frame(node,[{opacity:.04,translate:'0 10px'},{opacity:1,translate:'0 0'}],245,Math.min(130,i++*21))
    if(i===max)break
   }
 }
 function snapshot(){
  const view=document.querySelector('main'),dialog=document.querySelector('#dialog')
  const root=dialog.open?dialog:view
  return {layout:document.body.dataset.layout,route:document.body.dataset.page,
   dialog:dialog.open,scroll:dialog.scrollTop,oldTitle:dialog.querySelector('h2')?.textContent,
   focus:view.querySelector('.gymMain')?.dataset.focus,position:view.querySelector('.days [aria-pressed=true]')?.getBoundingClientRect(),
   grid:grid(root),heading:view.querySelector('h1')?.textContent,
   selection:root.querySelector('.pills .chosen')?.getBoundingClientRect(),
   bars:[...root.querySelectorAll('.silk rect')].map(b=>+b.getAttribute('height')),
   metric:root.querySelector('.trendMetrics [aria-pressed=true]')?.dataset.x,
   plotted:root.querySelector('.trendValue b')?.textContent,
   filter:root.querySelector('.musclePicker [aria-pressed=true]')?.getBoundingClientRect(),
   dial:view.querySelector('.restFace>svg,.gymPlate>svg')?.getBoundingClientRect(),week:view.querySelector('.days button')?.dataset.date,phase:view.querySelector('.phase .hub strong')?.textContent}
 }
 function rows(root,before){
  const curr=root.querySelectorAll('[data-key]')
  let idx=0
  for(const node of curr){
   if(!visible(node))continue
   const prev=before?.get(key(node)),b=node.getBoundingClientRect()
   if(!prev){
    frame(node,[{opacity:0,translate:'0 13px',scale:'.975'},{opacity:1,translate:'0 0',scale:'1'}],275,Math.min(140,idx++*26))
    continue
   }
   const dy=prev.box.y-b.y
   if(Math.abs(dy)>.5&&Math.abs(dy)<innerHeight)
    frame(node,[{translate:`0 ${dy}px`},{translate:'0 0'}],320,0,spring)
   if(prev.marked!==node.classList.contains('complete'))markRow(node)
  }
 }
 function markRow(node){
  if(idle())return
  const done=node.classList.contains('complete')
  frame(node,[{backgroundColor:'#dbff4845'},{backgroundColor:done?'#d6fa4310':'transparent'}],430)
  frame(node.querySelector('.square'),[{scale:'.79'},{scale:'1.09',offset:.65},{scale:'1'}],290,0,spring)
  if(done)frame(node.querySelector('path'),[{strokeDasharray:'35',strokeDashoffset:35},{strokeDasharray:'35',strokeDashoffset:0}],270)
 }
 function insertRow(row,more){
  if(idle())return
  const h=row.offsetHeight
  frame(row,[{scale:'.975',translate:'0 -8px',opacity:0},{scale:'1',translate:'0 0',opacity:1}],295,45)
  for(const next of [more,more.parentElement.querySelector('.effort'),more.parentElement.nextElementSibling]){
   if(next&&visible(next))frame(next,[{translate:'0 -'+h+'px'},{translate:'0 0'}],300)
  }
 }
 function lens(node,force=false){
  const track=node?.parentNode,bg=track?.querySelector('.navLens')
  if(!bg||!node.offsetWidth)return
  const dx=node.offsetLeft,width=node.offsetWidth
  if(!force&&bg.dataset.page===node.dataset.act)return
  const old=bg.offsetLeft-ddLeft(bg),oldWidth=bg.offsetWidth
  bg.dataset.page=node.dataset.act
  bg.style.width=width+'px';bg.style.left=dx+'px'
  if(!force&&oldWidth>5)frame(bg,[{translate:`${old-dx}px 0`,scale:`${oldWidth/width} 1`},{scale:'1.08 .96',offset:.62},{translate:'0 0',scale:'1'}],370,0,subtle)
  if(!force)frame(node.querySelector('svg'),[{scale:'.85'},{scale:'1.13',offset:.58},{scale:'1'}],340)
 }
 function ddLeft(el){return Math.round(el.offsetLeft-el.getBoundingClientRect().left+el.parentNode.getBoundingClientRect().left+1)}
 function glideChoice(parent,from,selector){
  if(!from||idle())return
  const to=parent.querySelector(selector)
  if(!to)return
  const at=to.getBoundingClientRect()
  if(!at.width||Math.abs(at.y-from.y)>24||Math.abs(at.x-from.x)<2)return
  const scale=from.width/at.width
  const dx=from.x+from.width*.5-at.x-at.width*.5
  const sprite=document.createElement('i')
  sprite.className='choiceLens';sprite.setAttribute('aria-hidden','true')
  to.append(sprite);to.classList.add('landingChoice')
  const animation=frame(sprite,[{translate:dx+'px 0',scale:scale+' 1',opacity:.68},{scale:'1.045 .96',opacity:1,offset:.71},{translate:'0px 0',scale:'1',opacity:1}],330)
  const reset=()=>{sprite.remove();to.classList.remove('landingChoice')}
  if(animation)animation.finished.then(reset,reset);else reset()
 }
 function pop(el){
   frame(el,[{opacity:.05,translate:'0 35px',scale:'.975'},{opacity:1,translate:'0 0',scale:'1'}],320)
 }
 function play(old,isModal=false){
  const first=boot;boot=false
  if(isModal){
    if(closing){closing.cancel();closing=null}
    const same=old.dialog&&old.oldTitle===dlg.querySelector('h2')?.textContent
    if(same)dlg.scrollTop=old.scroll
    if(idle())return
    if(!old.dialog)pop(dlg)
    else if(!same)frame(dlg,[{opacity:.5,translate:'0 12px'},{opacity:1,translate:'0 0'}],218)
    if(!same||['tab','prev','next','today'].includes(action))list(dlg)
    if(same&&action==='tab')glideChoice(dlg,old.selection,'.pills .chosen')
    rows(dlg,same&&action!=='tab'?old.grid:null)
    const done=dlg.querySelector('.successMark')
    if(done)frame(done,[{scale:'.58',opacity:0},{scale:'1.08',opacity:1,offset:.71},{scale:'1'}],475,45)
    return
  }
  if(idle())return
  const layout=document.body.dataset.layout,changed=old.layout!==layout||old.route!==page
  const oldFocus=old.focus,newFocus=main.querySelector('.gymMain')?.dataset.focus
  const shared=old.dial&&['rest','gym'].includes(layout)&&['rest','gym'].includes(old.layout)&&changed
  if(shared){
   const el=main.querySelector('.restFace>svg,.gymPlate>svg')
   const a=old.dial,b=el.getBoundingClientRect(),factor=layout==='rest'?1.005:.995
   const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2
   frame(el,[{translate:x+'px '+y+'px',scale:factor*a.width/b.width,opacity:.46},{translate:'0px 0px',scale:1,opacity:1}],375)
   frame(main.querySelector('.cta span'),[{opacity:.4,translate:'0 7px'},{opacity:1,translate:'0 0'}],240)
   frame(main.querySelector('.cta i svg'),[{scale:'.7',rotate:'-10deg'},{scale:'1',rotate:'0deg'}],286,0,spring)
  }
  if(changed&&!first&&!shared)frame(main,[{opacity:.08,translate:'0 13px'},{opacity:1,translate:'0 0'}],278)
  if(layout==='home'){
   if(changed||first){
    const tl=window.gsap?.timeline({defaults:{ease:'power3.out'}})
    if(tl){
     tl.from(main.querySelector('.mast'),{y:-9,opacity:.1,duration:.36},0)
       .from(main.querySelectorAll('.days button'),{y:8,opacity:.15,duration:.31,stagger:.027},.025)
       .from(main.querySelector('.weekPlate .steel'),{rotation:-24,scale:.87,opacity:.25,duration:.82,ease:'power3.out'},.04)
       .from(main.querySelector('.hub'),{scale:.74,opacity:.1,duration:.41},.115)
       .from(main.querySelector('.weekPlate svg'),{opacity:.03,rotation:-8,duration:.56},.105)
       .from(main.querySelectorAll('.todayTitle,.bigActions'),{y:14,opacity:.12,duration:.42,stagger:.045},.108)
     if(first)tl.from('#dock',{y:18,opacity:.1,duration:.48},.16)
     tl.eventCallback('onComplete',()=>tl.revert())
    }
   }else{
    const d=main.querySelector('.days [aria-pressed=true]')
    const dx=(old.position?.left||0)-d.getBoundingClientRect().left
    const mondayNext=main.querySelector('.days button')?.dataset.date
    const shift=old.week===mondayNext?0:old.week<mondayNext?1:-1
    if(shift)frame(main.querySelector('.days'),[{translate:(16*shift)+'px 0',opacity:.68},{translate:'0 0',opacity:1}],280)
    if(dx&&d.animate){
     // Move the highlight, then bring in its dark labels. Unselected dates stay readable in transit.
     const bar=document.createElement('i')
     bar.className='dayTrail'
     bar.setAttribute('aria-hidden','true')
     d.append(bar)
     const a=frame(bar,[{translate:dx+'px 0',opacity:.1,scale:'.9 1'},{scale:'1.22 .9',opacity:.26,offset:.49},{translate:'0 0',opacity:0,scale:'1'}],250)
     a?.finished.then(()=>bar.remove(),()=>bar.remove())
     d.classList.add('landed')
     frame(d,[{scale:'.92'},{scale:'1.035',offset:.65},{scale:'1'}],275,0,subtle)
    }
 frame(main.querySelector('.todayTitle'),[{opacity:.25,translate:`${dx>0?-9:9}px 0`},{opacity:1,translate:'0 0'}],240)
    frame(main.querySelector('.steel'),[{rotate:`${shift?-9*shift:dx>0?7:-7}deg`},{rotate:'0deg'}],425)
   }
  }else if(layout==='gym'){
   const diff=oldFocus!==newFocus
   if(changed||diff||old.phase!==main.querySelector('.phase .hub strong')?.textContent){
    frame(main.querySelector('.steel'),[{rotate:'-16deg',scale:'.935'},{rotate:'0deg',scale:'1'}],460)
    frame(main.querySelector('.hub'),[{scale:'.8',opacity:.25},{scale:'1',opacity:1}],260,50,spring)
    if(diff)frame(main.querySelector('.exerciseTitle'),[{opacity:0,translate:'12px 0'},{opacity:1,translate:'0 0'}],300)
    list(main,shared?'.knobs,.tuneRow,.completed':'.knobs,.tuneRow,.completed,.cta')
   }
  }else if(layout==='rest'){
   if(changed){
    frame(main.querySelector(shared?'.restText':'.restFace'),[{scale:'.79',opacity:.2},{scale:'1',opacity:1}],420,5,spring)
    list(main,shared?'.savedLine,.restKeys,.upNext':'.savedLine,.restKeys,.upNext,.cta')
    const mark=main.querySelector('.savedLine i svg path')
    if(mark)frame(mark,[{strokeDasharray:23,strokeDashoffset:23},{strokeDasharray:23,strokeDashoffset:0}],240,70)
   }else frame(main.querySelector('.restKeys .primary svg'),[{scale:'.6',opacity:.2},{scale:'1',opacity:1}],220,0,spring)
  }else if(layout==='table')rows(main,old.grid)
  else{
   if(changed||['statsTab','coachTab','group','resetFilter','propose','region'].includes(action))list(main)
   if(!changed&&['statsTab','coachTab','showBadges'].includes(action))glideChoice(main,old.selection,'.pills .chosen')
   if(!changed&&['group','resetFilter'].includes(action))glideChoice(main,old.filter,'.musclePicker [aria-pressed=true]')
   if(page==='progress'||page==='profile'){
    const bars=main.querySelectorAll('.silk rect')
    const morph=!changed&&old.bars.length===bars.length&&old.bars.length>0&&action==='statMetric'
    if(morph)bars.forEach((rect,k)=>{
     const h=Number(rect.getAttribute('height'))
     if(h&&old.bars[k]!==h)frame(rect,[{scale:'1 '+old.bars[k]/h},{scale:'1 1'}],355,Math.min(75,k*4))
    })
    const value=main.querySelector('.trendValue b')
    if(value&&value.textContent!==old.plotted){
     const dir=+(main.querySelector('.trendMetrics [aria-pressed=true]')?.dataset.x||0)<+old.metric?-1:1
     frame(value,[{translate:'0 '+(dir*13)+'px',opacity:.1},{translate:'0 0',opacity:1}],300)
     frame(main.querySelector('.trendMetrics [aria-pressed=true]'),[{scale:'.965'},{scale:'1.03',offset:.65},{scale:'1'}],300)
    }
    main.querySelectorAll('.activeBar,.plot i,progress').forEach((el,k)=>{
     if(morph)return
     if(!visible(el))return
     const x=el.tagName==='PROGRESS'
     frame(el,[{scale:x?'.05 1':'1 .06'},{scale:'1'}],395,Math.min(250,k*14))
    })
    const line=main.querySelector('.bodygraph polyline')
    if(line){let len=line.getTotalLength();frame(line,[{strokeDasharray:len,strokeDashoffset:len},{strokeDasharray:len,strokeDashoffset:0}],590)}
   }
   if(page==='map'){
    list(main,'.maplog,.zoneStats,.zoneMatches .exercise')
    if(changed)main.querySelectorAll('.anatomy').forEach((el,k)=>frame(el,[{opacity:.04,translate:(k?12:-12)+'px 0',scale:'.96'},{opacity:1,translate:'0 0',scale:'1'}],405,32+k*65))
   }
  }
 }
 function close(){
  if(!dlg.open||closing)return
  const a=frame(dlg,[{opacity:1,translate:'0 0',scale:'1'},{opacity:.02,translate:'0 28px',scale:'.986'}],154,0,'ease-in')
  if(!a){dlg.close();return}
  closing=a
  a.onfinish=()=>{if(closing===a){closing=null;dlg.close()}}
  a.oncancel=()=>{if(closing===a)closing=null}
 }
const target=ev=>ev.target.closest?.('button:not(:disabled),summary,a,label.switch,label:has([name=disc]),[data-region]')
 function release(ev){
  if(!press)return
  const {node,animation}=press;press=null
  delete node.dataset.held
  if(!animation)return
  const scale=getComputedStyle(node).scale
  animation.cancel()
  if(node.isConnected&&!node.dataset.region)frame(node,[{scale:scale==='none'?'.96':scale},{scale:'1.018',offset:.65},{scale:'1'}],250,0,subtle)
 }
 document.addEventListener('pointerdown',ev=>{
  if(!ev.isPrimary||ev.button!==0)return
  release()
  const node=target(ev)
  if(!node)return
  if(idle())return
  node.dataset.held='true'
  node.getAnimations().filter(a=>a.id==='press').forEach(a=>a.cancel())
  const box=node.getBoundingClientRect(),to=node.dataset.region?1:box.width<75?.905:box.width>235?.977:.945
  node.style.setProperty('--at-x',(ev.clientX-box.left)+'px')
  node.style.setProperty('--at-y',(ev.clientY-box.top)+'px')
  const animation=node.animate([{scale:1},{scale:to}],{duration:92,easing:'ease-out',fill:'forwards'})
  animation.id='press'
  press={node,animation,box}
 },true)
 document.addEventListener('pointermove',ev=>{
  if(!press)return
  const r=press.box
  if(ev.clientY<r.top-13||ev.clientY>r.bottom+13||ev.clientX<r.left-14||ev.clientX>r.right+14)release()
 },{passive:true,capture:true})
 for(const k of ['pointerup','pointercancel','dragstart','contextmenu'])document.addEventListener(k,release,true)
 window.addEventListener('blur',release)
 document.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!e.target?.closest?.('[role=slider].readingValue')&&!document.querySelector('dialog[open]')&&!['INPUT','TEXTAREA'].includes(e.target.tagName)){handleBack();return}
  if(!['Space','Enter'].includes(e.code)||e.repeat)return
  const n=target(e)
  if(n&&!n.dataset.region)frame(n,[{scale:1},{scale:.949,offset:.34},{scale:1}],215)
 },true)
 let actionUntil=0,previousTap=null
 document.addEventListener('click',ev=>{
  const node=target(ev)
  if(ev.detail>0&&node?.matches('.cta[data-act=done], .cta[data-act=skipRest], .cta[data-act=nextExercise], .cta[data-act=finish], .cta[data-act=gymStart]')){
   const closeToLast=previousTap&&Math.hypot(previousTap.x-ev.clientX,previousTap.y-ev.clientY)<54
   if(performance.now()<actionUntil&&closeToLast){ev.preventDefault();ev.stopImmediatePropagation();return}
   actionUntil=performance.now()+385
   previousTap={x:ev.clientX,y:ev.clientY}
  }else if(node?.matches('button')){
   previousTap=null
  }
  action=node?.dataset.act||''
  if(!node)return
  if(action!=='done'&&ev.isTrusted)phone.pulse(node.matches('.primary')?'medium':'light')
  if(node.matches('summary')){
   const details=node.parentElement
   if(!details.open){
    requestAnimationFrame(()=>list(details,':scope>p,:scope>.record,:scope>.journalList>.journalEntry,:scope>.techPair,:scope>div>button'))
   }
  }
  if(node.matches('button.cta')&&!idle()){node.classList.add('shine');setTimeout(()=>node.classList.remove('shine'),480)}
 },true)
 document.addEventListener('change',ev=>{
   if(ev.target.matches('input[type=checkbox]')){
    frame(ev.target.closest('label')?.querySelector('.switchTrack i'),[{scale:'.84 1'},{scale:'1.08 1',offset:.55},{scale:'1'}],290)
   }
 },true)
 window.addEventListener('resize',()=>{const el=document.querySelector('#dock [aria-current]');if(el)lens(el,true)},{passive:true})
 reduce.addEventListener('change',()=>{if(reduce.matches){release();document.getAnimations().forEach(a=>{if(a.playState==='running')try{a.finish()}catch{a.cancel()}});window.gsap?.globalTimeline.getChildren().forEach(t=>t.progress(1))}})
 return {play,snapshot,list,pop,close,lens,markRow,insertRow}
})()
