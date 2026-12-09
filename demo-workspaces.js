// Local pseudo accounts exercise the ordinary calendar without creating cloud identities.
(() => {
 const api=window.DaymarkFourPillars;
 let seed=18220261209;
 function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;}
 const pairs=Array.from({length:60},(_,i)=>api.stems[i%10]+api.branches[i%12]);
 const profiles=Array.from({length:12},(_,i)=>{
  const birth=Object.fromEntries(api.birthScopes.map(scope=>[scope,pairs[random(60)]]));
  if(i<4)birth.hour='';
  return {id:String(i+1).padStart(2,'0'),name:`Demo ${String(i+1).padStart(2,'0')}`,birth,xun:api.xunNames[random(6)]};
 });
 const id=new URLSearchParams(location.search).get('demo');
 const current=profiles.find(profile=>profile.id===id)||null;
 const key=base=>current?`${base}:demo-${current.id}`:base;
 window.DaymarkDemo={profiles,current,key,database:current?`daymark-demo-${current.id}`:'daymark-notes'};
 if(current){
  const storageKey=key('daymark.shensha.v1');
  try{if(!localStorage.getItem(storageKey)){
   const settings={_fourPillars:{birth:current.birth,xun:current.xun}};
   for(const row of api.derive(current.birth,current.xun)){
    settings[row.id]||={enabled:true,targets:[]};if(!settings[row.id].targets.includes(row.target))settings[row.id].targets.push(row.target);
   }
   localStorage.setItem(storageKey,JSON.stringify(settings));
  }}catch{}
  const banner=document.createElement('aside');banner.className='demo-banner';banner.setAttribute('aria-label','Demo account');
  const title=document.createElement('strong');title.textContent=current.name+' · '+(current.birth.hour?'四柱':'三柱 · 时柱未知');
  const text=document.createElement('p');text.textContent='Demo data stays in this browser. Calendar, notes, matching, and backups use this demo’s separate workspace. Cloud sign-in and cross-device sync require a real account.';
  const back=document.createElement('a');back.href=location.pathname+'#settings-demos';back.textContent='Back to demo accounts';banner.append(title,text,back);document.querySelector('.shell').prepend(banner);
 }
 const root=document.querySelector('#demo-accounts-body');
 for(const profile of profiles){const tr=document.createElement('tr');
  for(const value of [profile.name,...api.birthScopes.map(scope=>profile.birth[scope]||'未知'),profile.xun+'旬']){const td=document.createElement('td');td.textContent=value;tr.append(td);}
  const td=document.createElement('td'),link=document.createElement('a');link.href=`?demo=${profile.id}#calendar`;link.target='_blank';link.rel='noopener noreferrer';link.title='Opens in a new tab';link.textContent='Open calendar';link.setAttribute('aria-label','Open '+profile.name+' calendar');td.append(link);tr.append(td);root.append(tr);
 }
 document.addEventListener('click',event=>{
  const link=event.target.closest('#demo-accounts-body a,.demo-banner a');if(!link)return;
  if(link.target==='_blank')return;
  if(window.DaymarkNotes?.canReload&&!window.DaymarkNotes.canReload()){event.preventDefault();document.querySelector('#demo-status').textContent='Save your drafts and finish synchronization before switching demo accounts.';if(current)alert('Save your drafts and finish synchronization before switching demo accounts.');}
 });
})();
