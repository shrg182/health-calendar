// Full, private Calendar182 archives. Never uploaded or reduced to Daymark's note schema.
(() => {
 const MAX_BYTES=25*1024*1024;
 function parse(raw){
  if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_BYTES)throw Error('Choose a Calendar182 portable archive smaller than 25 MB.');
  const data=JSON.parse(raw),validStamp=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  if(!data||data.format!=='calendar182-portable'||data.version!==1||!validStamp(data.exportedAt))throw Error('Choose a Calendar182 version 1 portable archive.');
  const backup=data.notesBackup;
  if(!backup||backup.app!=='calendar182'||backup.version!==1)throw Error('The archive has no valid Calendar182 notes backup.');
  const seen=new Map(),dates=new Set();
  for(const [name,list] of Object.entries({notes:backup.notes,history:backup.history,outbox:backup.outbox})){
   if(!Array.isArray(list)||list.length>100000)throw Error('The archive contains invalid or oversized note records.');
   for(const note of list){
    const date=typeof note?.date==='string'?new Date(note.date+'T12:00:00Z'):null;
    if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(note.date)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==note.date||note.date<'1901-01-01'||note.date>'2100-12-31'||typeof note.text!=='string'||note.text.length>20000||typeof note.deleted!=='boolean'||(note.deleted?note.text!=='':!note.text.trim())||!validStamp(note.createdAt)||!validStamp(note.updatedAt)||typeof note.operationId!=='string'||!note.operationId.length||note.operationId.length>128)throw Error('The archive contains invalid note records.');
    if(name==='notes'){if(dates.has(note.date))throw Error('The archive has duplicate current-note dates.');dates.add(note.date);}
    const value=JSON.stringify([note.date,note.text,note.deleted,note.createdAt,note.updatedAt]);
    if(seen.has(note.operationId)&&seen.get(note.operationId)!==value)throw Error('The archive has conflicting note versions.');seen.set(note.operationId,value);
   }
  }
  function settings(value){
   if(!value||value.version!==1||typeof value.zone!=='string'||!value.selections||typeof value.selections!=='object'||Array.isArray(value.selections))throw Error('The archive contains invalid Shensha settings.');
   if(value.zone)new Intl.DateTimeFormat('en',{timeZone:value.zone});
   if(value.birth!==undefined)window.DaymarkFourPillars.validateProfile({birth:value.birth,xun:value.xun||''});
   const api=window.DaymarkFourPillars,targets=[...api.stems,...api.branches,...Array.from({length:60},(_,i)=>api.stems[i%10]+api.branches[i%12])];
   for(const rule of Object.values(value.selections))if(!rule||typeof rule.enabled!=='boolean'||!Array.isArray(rule.targets)||rule.targets.length>82||rule.targets.some(target=>!targets.includes(target))||(rule.enabled&&!rule.targets.length)||(rule.origin!==undefined&&!['ming','yun','unclassified'].includes(rule.origin))||(rule.effect!==undefined&&!['positive','negative','neutral'].includes(rule.effect)))throw Error('The archive contains invalid Shensha settings.');
  }
  if(data.settingsBackup!==null){if(data.settingsBackup?.format!=='calendar182-shensha'||data.settingsBackup.version!==1)throw Error('The archive contains an unsupported settings backup.');settings(data.settingsBackup.settings);}
  if(!Array.isArray(data.settingsHistory)||data.settingsHistory.length>100000)throw Error('The archive contains invalid settings history.');data.settingsHistory.forEach(settings);
  const source=backup.provenance?.storage||'unspecified';
  if(data.account!==undefined&&data.account!==null&&typeof data.account!=='string')throw Error('The archive contains an invalid account.');
  if(backup.provenance?.account&&data.account&&backup.provenance.account!==data.account)throw Error('Archive account labels do not match.');
  return {exportedAt:data.exportedAt,source,account:data.account||backup.provenance?.account||'This device',active:backup.notes.filter(note=>!note.deleted).length,deleted:backup.notes.filter(note=>note.deleted).length,history:backup.history.length,pending:backup.outbox.length,settings:Boolean(data.settingsBackup),settingsHistory:data.settingsHistory.length,bytes:new TextEncoder().encode(raw).length};
 }
 async function hash(raw){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(value=>value.toString(16).padStart(2,'0')).join('');}
 const database=()=>new Promise((resolve,reject)=>{const request=indexedDB.open(window.DaymarkDemo.key('daymark.calendar182-archives.v1'),1);request.onupgradeneeded=()=>request.result.createObjectStore('archives',{keyPath:'id'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('Close other backup tabs and try again.'));});
 async function transact(mode,action){const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('archives',mode),request=action(tx.objectStore('archives'));tx.oncomplete=()=>resolve(request.result);tx.onabort=()=>reject(tx.error||Error('Backup storage failed.'));tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
 async function save(raw){const summary=parse(raw),id=await hash(raw);const existing=await transact('readonly',store=>store.get(id));if(!existing)await transact('readwrite',store=>store.put({id,raw,summary,savedAt:new Date().toISOString()}));const stored=await transact('readonly',store=>store.get(id));if(!stored||await hash(stored.raw)!==id)throw Error('The saved archive could not be verified. Keep your downloaded file.');return {...stored,duplicate:Boolean(existing)};}
 async function list(){return (await transact('readonly',store=>store.getAll())).sort((a,b)=>b.summary.exportedAt.localeCompare(a.summary.exportedAt));}
 window.DaymarkArchives={parse,hash,save,list};
 if(!document.querySelector('#archive-backups'))return;
 const $=s=>document.querySelector(s),t=key=>window.DaymarkI18n.t(key);let pending=null,busy=false;
 function text(tag,value){const node=document.createElement(tag);node.textContent=value;return node;}
 function summary(value){return `${value.exportedAt} · ${value.source} · ${value.account} · ${value.active} notes · ${value.deleted} deletions · ${value.history} history · ${value.pending} pending · settings: ${value.settings?'yes':'no'}`;}
 async function render(){const root=$('#archive-list');root.replaceChildren();for(const archive of await list()){
  const row=text('li',summary(archive.summary)+' '),button=text('button',t('Download full archive'));button.type='button';button.className='today-btn';button.addEventListener('click',async()=>{try{
   const stored=await transact('readonly',store=>store.get(archive.id));if(!stored||await hash(stored.raw)!==archive.id)throw Error('Archive verification failed.');
   const url=URL.createObjectURL(new Blob([stored.raw],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=`calendar182-backup-${stored.summary.exportedAt.replaceAll(':','-')}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(error){$('#archive-status').textContent=error.message;}});row.append(button);root.append(row);
 }if(!root.children.length)root.append(text('li',t('No full archives saved here yet.')));}
 $('#archive-file').addEventListener('change',async event=>{if(busy)return;pending=null;$('#archive-preview').hidden=true;try{const file=event.target.files[0];if(!file)return;if(file.size>MAX_BYTES)throw Error('Choose a Calendar182 portable archive smaller than 25 MB.');const raw=await file.text(),value=parse(raw);pending=raw;$('#archive-summary').textContent=summary(value);$('#archive-preview').hidden=false;$('#archive-status').textContent='';}catch(error){$('#archive-status').textContent=error.message;}finally{event.target.value='';}});
 $('#archive-save').addEventListener('click',async()=>{if(!pending||busy)return;busy=true;$('#archive-save').disabled=true;try{const stored=await save(pending);pending=null;$('#archive-preview').hidden=true;await render();$('#archive-status').textContent=t(stored.duplicate?'This full archive is already saved and verified.':'Full archive saved and verified on this device.');}catch(error){$('#archive-status').textContent=error.message;}finally{busy=false;$('#archive-save').disabled=false;}});
 $('#archive-cancel').addEventListener('click',()=>{pending=null;$('#archive-preview').hidden=true;});
 window.addEventListener('beforeunload',event=>{if(busy){event.preventDefault();event.returnValue='';}});
 render().catch(error=>$('#archive-status').textContent=error.message);
})();
