(() => {
 const api=window.DaymarkFourPillars,$=s=>document.querySelector(s),labels={year:'年',month:'月',day:'日',hour:'时',xun:'旬'};
 let profile=api.blank(),bridge;
 function el(tag,text){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;}
 function render(){
  const root=$('#pillar-results');root.replaceChildren();
  const matches=api.matches(profile.birth,profile.xun);
  if(api.birthScopes.some(scope=>!profile.birth[scope]))root.append(el('p','四柱未完整输入，结果可能不完整；时柱未知时不推算。'));
  if(!profile.xun)root.append(el('p','未输入旬，暂不判断空亡。'));
  const list=el('ul');
  for(const id of api.reviewedIds){const row=el('li');row.dataset.rule=id;row.append(el('strong',bridge.name(id)+'：'));
   const hits=matches.filter(hit=>hit.id===id);
   if(id==='yangren'){const count=api.yangrenCounts(profile.birth);if(count.status==='evaluated')row.append(el('span',`命 ${count.natal}${count.natalMissing.length?'（已知柱计数，可能不完整）':''} · ${count.source} → ${count.target}；`));}
   if(!hits.length)row.append(el('span','已输入信息中未见命中'));
   else{const reasons=el('ul');for(const hit of hits)reasons.append(el('li',`${labels[hit.source]}起查 → ${hit.target} → ${labels[hit.scope]}柱 ${profile.birth[hit.scope]}`));row.append(reasons);}list.append(row);
  }
  root.append(list);$('#pillar-target-preview').hidden=true;
 }
 function read(){
  const birth={};for(const scope of api.birthScopes){const stem=$(`#pillar-${scope}-stem`).value,branch=$(`#pillar-${scope}-branch`).value;birth[scope]=!stem&&!branch?'':(stem||' ')+(branch||' ');}
  return {birth,xun:$('#pillar-xun').value};
 }
 api.mount=options=>{
  bridge=options;
  for(const scope of api.birthScopes){const row=el('div');row.className='pillar-input-row';row.append(el('strong',labels[scope]+'柱'));
   for(const [kind,values] of [['stem',api.stems],['branch',api.branches]]){const label=el('label',kind==='stem'?'天干':'地支'),select=el('select');select.id=`pillar-${scope}-${kind}`;select.setAttribute('aria-label',labels[scope]+'柱'+(kind==='stem'?'天干':'地支'));const blank=el('option','未输入');blank.value='';select.append(blank);for(const value of values){const option=el('option',value);option.value=value;select.append(option);}label.append(select);row.append(label);}$('#pillar-inputs').append(row);
  }
  for(const value of api.xunNames){const option=el('option',value+'旬');option.value=value;$('#pillar-xun').append(option);}
  $('#pillar-inputs').addEventListener('change',change);$('#pillar-xun').addEventListener('change',change);
  function change(){profile=read();bridge.dirty();render();}
  $('#pillar-preview-targets').addEventListener('click',()=>{
   try{const value=api.validateProfile(read());const rows=api.derive(value.birth,value.xun),root=$('#pillar-target-list');root.replaceChildren();
    for(const id of api.reviewedIds.filter(id=>!['yinyang','shie'].includes(id))){const targets=[...new Set(rows.filter(row=>row.id===id).map(row=>row.target))];if(targets.length)root.append(el('li',bridge.name(id)+'：'+targets.join('、')));}
    $('#pillar-target-preview').hidden=false;$('#pillar-status').textContent='预览仅列出有输入依据的目标。应用会替换这些项目的目标；自定义、阴阳差错、十恶大败和未生成的项目保留。阴阳差错和十恶大败只查日柱，不在此生成。';
   }catch(error){$('#pillar-status').textContent=error.message;}
  });
  $('#pillar-apply-targets').addEventListener('click',()=>{try{bridge.apply(api.derive(api.validateProfile(read()).birth,profile.xun));$('#pillar-status').textContent='目标已应用到编辑区；请 Save & calculate 保存。';}catch(error){$('#pillar-status').textContent=error.message;}});
  $('#pillar-export').addEventListener('click',()=>{
   if(bridge.isDirty()){$('#pillar-status').textContent='请先 Save & calculate，再导出已保存设置。';return;}
   const blob=new Blob([JSON.stringify({format:'daymark-shensha',version:1,settings:bridge.snapshot()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='daymark-shensha.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  let pendingImport=null;
  $('#pillar-import').addEventListener('change',async event=>{pendingImport=null;$('#pillar-import-preview').hidden=true;try{const file=event.target.files[0];if(!file)return;if(file.size>10*1024*1024)throw Error('Backup must be smaller than 10 MB.');const owner=bridge.owner();let data=JSON.parse(await file.text());if(owner!==bridge.owner())throw Error('Account changed; select the file again.');if(data.format==='calendar182-portable'&&data.version===1)data=data.settingsBackup;
   let zoneNotice='';
   let value;if(data.format==='calendar182-shensha'&&data.version===1&&data.settings?.version===1){const s=data.settings;zoneNotice=s.zone?`Calendar182 time zone: ${s.zone}. Review the calendar time-zone setting separately.`:'';value={...s.selections,_fourPillars:{birth:s.birth||api.blank().birth,xun:s.xun||''}};}else if(data.format==='daymark-shensha'&&data.version===1)value=data.settings;else throw Error('Choose a Calendar182 or Daymark Shensha settings backup.');
   value=bridge.validate(value);pendingImport={value,owner};const summary=$('#pillar-import-summary');summary.replaceChildren(el('p','导入将替换编辑区的神煞选择和四柱输入；保存后生效。'));
   const ul=el('ul');for(const [id,rule] of Object.entries(value)){if(id==='_fourPillars')continue;ul.append(el('li',`${bridge.name(id)}：${rule.enabled?'On':'Off'} · ${rule.targets.join('、')||'—'}${rule.origin?' · '+rule.origin:''}${rule.effect?' · '+rule.effect:''}`));}summary.append(ul);if(zoneNotice)summary.append(el('p',zoneNotice));
   const p=value._fourPillars||api.blank();summary.append(el('p',`四柱：${api.birthScopes.map(scope=>labels[scope]+': '+(p.birth[scope]||'未知')).join('；')}；旬：${p.xun||'未输入'}`));$('#pillar-import-preview').hidden=false;
  }catch(error){$('#pillar-status').textContent=error.message;}finally{event.target.value='';}});
  $('#pillar-import-confirm').addEventListener('click',()=>{if(!pendingImport)return;if(pendingImport.owner!==bridge.owner()){$('#pillar-status').textContent='Account changed; select the file again.';pendingImport=null;return;}if(bridge.isDirty()){$('#pillar-status').textContent='请先保存当前编辑，再导入。';return;}bridge.stage(pendingImport.value);pendingImport=null;$('#pillar-import-preview').hidden=true;$('#pillar-status').textContent='导入已放入编辑区，请检查并 Save & calculate。';});
  $('#pillar-import-cancel').addEventListener('click',()=>{pendingImport=null;$('#pillar-import-preview').hidden=true;});
 };
 api.setProfile=value=>{profile=value?api.validateProfile(value):api.blank();for(const scope of api.birthScopes){$(`#pillar-${scope}-stem`).value=profile.birth[scope][0]||'';$(`#pillar-${scope}-branch`).value=profile.birth[scope][1]||'';}$('#pillar-xun').value=profile.xun;$('#pillar-import-preview').hidden=true;render();};
 api.readProfile=()=>api.validateProfile(read());
})();
