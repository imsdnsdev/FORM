'use strict';
// Capacitor injects the registered plugin proxies ahead of this script on iOS and Android.
const phone=(()=>{
 const cap=window.Capacitor,native=!!cap?.isNativePlatform?.()
 const plugins=native?cap.Plugins:{}
 let pending=null,writing=false,warned=false
 // A snapshot contains the entire journal. Keep the latest one while the native
 // store is busy. The foreground copy is saved synchronously on every change.
 function mirror(key,value){
  if(!plugins.Preferences)return
  pending={key,value}
  if(!writing){
   writing=true
   queueMicrotask(flush)
  }
 }
 async function flush(){
  try{
   while(pending){
    const snapshot=pending
    pending=null
    try{
     await plugins.Preferences.set(snapshot)
    }catch{
     if(!warned&&!pending){
      warned=true
      notify('Не удалось обновить дополнительную копию. Сохрани файл в настройках.')
     }
    }
   }
  }finally{writing=false}
 }
async function start(){
  if(!native)return
  document.documentElement.dataset.platform=cap.getPlatform()
  if(cap.getPlatform()==='android')plugins.App?.addListener('backButton',()=>{if(!handleBack())plugins.App.minimizeApp()})
  plugins.App?.addListener('appStateChange',ev=>{if(ev.isActive)tick()})
  if(!plugins.Preferences)return
  try{
   const {value}=await plugins.Preferences.get({key:storageKey})
   if(journalChanged)return
   let local
   try{local=localStorage.getItem(storageKey)}catch{}
   if(local===value)return
   let copy
   if(value){
    try{copy=readJournal(value)}catch{
     if(!local||memoryOnly)throw Error('Повреждена копия')
    }
   }
   if(copy&&(!local||memoryOnly||copy.revision>lastRevision)){
    db=copy
    lastRevision=copy.revision
    persist()
    render()
   }else if(local&&!memoryOnly)mirror(storageKey,local)
  }catch{notify('Дополнительная копия недоступна. Проверь журнал перед началом.')}
 }
  function pulse(signal='light'){
  if(!native||db.haptics===false||!plugins.Haptics)return
  const p=signal==='success'?plugins.Haptics.notification({type:'SUCCESS'}):plugins.Haptics.impact({style:signal==='medium'?'MEDIUM':'LIGHT'})
  Promise.resolve(p).catch(()=>{})
 }
 async function exportCopy(filename,json){
  if(!native)return false
  try{
   const {uri}=await plugins.Filesystem.writeFile({path:'Forma/'+filename,recursive:true,data:json,directory:'CACHE',encoding:'utf8'})
   const share=await plugins.Share.canShare()
   if(!share.value)throw Error('share_unavailable')
   await plugins.Share.share({title:'Журнал Forma',files:[uri],dialogTitle:'Сохранить копию Forma'})
  }catch(err){
   if(!/cancel/i.test(err?.message||''))notify('Не удалось передать файл. Проверь доступ к файлам и повтори.')
  }
  return true
 }
 return {start,native,mirror,pulse,exportCopy}
})()
