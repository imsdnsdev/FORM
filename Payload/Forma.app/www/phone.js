

const vault=new Promise(resolve=>{
 try{
  const open=indexedDB.open('forma-device',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('journal');
  open.onsuccess=()=>resolve(open.result);
  open.onerror=open.onblocked=()=>resolve(null);
 }catch{resolve(null)}
});
let modifiedHere=false;
async function archiveLocal(data){
 modifiedHere=true;
 const idb=await vault;
 if(!idb)return;
 try{
  const tx=idb.transaction('journal','readwrite');
  tx.objectStore('journal').put(data,'current');
  tx.onabort=()=>notify('Не удалось записать копию. Сохрани журнал через настройки.');
 }catch{notify('Локальная копия недоступна. Экспортируй журнал.')}
}
async function restoreLocal(){
 const idb=await vault;
 if(!idb)return;
 try{
  if((window.formaStored||localStorage.getItem(storageKey))&&!memoryOnly){archiveLocal(db);return}
 }catch{}
 const req=idb.transaction('journal','readonly').objectStore('journal').get('current');
 req.onsuccess=()=>{
  if(!req.result||modifiedHere)return;
  try{const recovered=upgrade(req.result);validate41(recovered);db=recovered;readError=false;wizard=null;persist();render()}catch{notify('Для восстановления выбери файл из настроек')}
 };
}
function showMore(){
 modal(`<h2>Ещё</h2>${[['schedule41','calendar','Дни и время'],['library','dumb','Каталог упражнений'],['history','history','История тренировок'],['profile','profile','Мой профиль'],['settings','settings','Настройки и перенос данных'],['offlineInfo','check','О приложении']].map(([a,i,t])=>`<button class="exercise" data-act="${a}">${icon(i)}<b>${t}</b></button>`).join('')}<button class="link danger4 full4" data-act="reset41">Начать заново</button>`);
}

function installHelp(){
 modal(`<h2>Forma для iPhone</h2><p>Версия 4.1 · все 28 роликов и 30 упражнений доступны без подключения к сети. Тренировки, замеры и настройки хранятся на устройстве.</p>
 <h3>Как сохранить данные</h3><p>В настройках нажми «Сохранить в Файлы». Скопируй Forma-backup.json из «На iPhone → Forma» в iCloud Drive или другую папку до удаления или переустановки приложения.</p>
 <h3>Перенос с ПК</h3><p>В настольной Forma открой «Настройки» и скачай копию. Перенеси JSON на iPhone и выбери «Загрузить копию». Импорт заменяет журнал целиком после подтверждения.</p>
 <button class="primary" data-act="settings">Настройки</button>`);
}
document.getElementById('offline').classList.add('ready');
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="https://"]');
 if(!a)return;
 e.preventDefault();
 window.webkit?.messageHandlers?.external?.postMessage(a.href);
});
