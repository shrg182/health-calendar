// Calendar182 exports are private data, read only after the user selects a file.
(() => {
 function notes(raw){
  let data=raw;
  if(data?.format==='calendar182-portable'&&data.version===1)data=data.notesBackup;
  if(!data||!['daymark','calendar182'].includes(data.app)||data.version!==1||!Array.isArray(data.notes))throw Error('Choose a Daymark or Calendar182 version 1 notes backup.');
  const calendar=data.app==='calendar182';
  const seen=new Set();
  for(const note of data.notes){
   if(!note||typeof note.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(note.date))throw Error('Backup contains invalid notes. Nothing was imported.');
   const date=new Date(note.date+'T12:00:00Z');
   if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==note.date||+note.date.slice(0,4)<1901||+note.date.slice(0,4)>2100||seen.has(note.date)||typeof note.text!=='string'||note.text.length>20000||(!note.deleted&&!note.text.trim())||!['createdAt','updatedAt'].every(key=>typeof note[key]==='string'&&Number.isFinite(Date.parse(note[key]))))throw Error('Backup contains invalid or duplicate notes. Nothing was imported.');
   seen.add(note.date);
  }
  if(data.notes.some(note=>!note||typeof note!=='object'||(calendar&&typeof note.deleted!=='boolean')))throw Error('Backup contains invalid notes. Nothing was imported.');
  return {notes:data.notes.filter(note=>!calendar||!note.deleted),deleted:calendar?data.notes.filter(note=>note.deleted).length:0,history:calendar&&Array.isArray(data.history)?data.history.length:0,source:data.app};
 }
 window.DaymarkMigration={notes};
})();
