(() => {
  const $ = selector => document.querySelector(selector);
  const {t, setText} = window.DaymarkI18n;
  const key = window.DaymarkDemo.key('daymark.shensha.v1');
  const stems = [...'甲乙丙丁戊己庚辛壬癸'];
  const branches = [...'子丑寅卯辰巳午未申酉戌亥'];
  const pillars = Array.from({length:60}, (_, i) => stems[i % 10] + branches[i % 12]);
  const items = [
    ['tiande','天德','shen','stem'], ['yuede','月德','shen','stem'],
    ['tianyi','天乙','shen','branch'], ['lushen','禄神','shen','branch'],
    ['wenchang','文昌','shen','branch'], ['huagai','华盖','shen','branch'],
    ['jiangxing','将星','shen','branch'], ['yima','驿马','shen','branch'],
    ['jinyu','金舆','shen','branch'], ['tianyi-medical','天医','shen','branch'],
    ['yangren','羊刃','sha','branch'], ['kongwang','空亡','sha','branch'],
    ['taohua','桃花','sha','branch'], ['yinyang','阴阳差错','sha','pillar'],
    ['tianluodiwang','天罗地网','sha','branch'], ['jiesha','劫煞','sha','branch'],
    ['zaisha','灾煞','sha','branch'], ['shie','十恶大败','sha','pillar'],
    ['custom1','①','custom','pillar'], ['custom2','②','custom','pillar'],
    ['custom3','③','custom','pillar']
  ];
  const displayRanks={tiande:1,yuede:1,tianyi:2,lushen:3,wenchang:4,huagai:5,jiangxing:6,yima:7,jinyu:8,'tianyi-medical':9,yangren:10,kongwang:11,taohua:12,yinyang:13,tianluodiwang:14,jiesha:15};
  const additionalIds=new Set(['zaisha','shie']);
  // Explanatory localized labels; retain Chinese to distinguish traditional names.
  const itemNames = {
    tiande:'Heavenly Virtue', yuede:'Moon Virtue', tianyi:'Heavenly Mentor',
    wenchang:'Literary Star', lushen:'Emolument God', yima:'Relay Horse',
    huagai:'Splendor Canopy', jiangxing:'General Star', jinyu:'Golden Carriage',
    'tianyi-medical':'Heavenly Doctor', taohua:'Peach Blossom',
    yangren:'Sheep Blade', jiesha:'Robbery Evil', zaisha:'Disaster Evil',
    kongwang:'Empty Void',
    shie:'Ten Defeats', yinyang:'Yin-Yang Mismatch', tianluodiwang:'Heavenly Net'
  };
  function itemName(id,chinese) {
    return window.DaymarkI18n.language === 'zh' || !itemNames[id] ? chinese : `${t(itemNames[id])}（${chinese}）`;
  }
  const allowed = [...stems,...branches,...pillars];
  const branchOnly = new Set(['tianyi','lushen','wenchang','yima','huagai','jiangxing','jinyu','tianyi-medical','taohua','yangren','kongwang','jiesha']);
  const tenDefeats = ['甲辰','乙巳','丙申','丁亥','戊戌','己丑','庚辰','辛巳','壬申','癸亥'];
  const yinYangMismatch = ['丙子','丁丑','戊寅','辛卯','壬辰','癸巳','丙午','丁未','戊申','辛酉','壬戌','癸亥'];
  function groupsFor(id) {
    if (id === 'tianluodiwang') return [['Earthly Branches',['戌','亥','辰','巳']]];
    if (id === 'yinyang') return [['Stem-branch pairs',yinYangMismatch]];
    if (id === 'shie') return [['Stem-branch pairs',tenDefeats]];
    if (branchOnly.has(id)) return [['Earthly Branches',branches]];
    if (id === 'tiande' || id === 'yuede') return [['Heavenly Stems',stems],['Earthly Branches',branches]];
    return [['Heavenly Stems',stems],['Earthly Branches',branches],['Stem-branch pairs',pillars]];
  }
  const allowedFor = id => groupsFor(id).flatMap(([,values])=>values);
  let adjusted = false;
  const names = {shen:'Shen · positive', sha:'Sha · negative', custom:'Custom targets'};
  const empty = () => Object.fromEntries(items.map(([id]) => [id,{enabled:false,targets:[]}]));
  function validate(raw) {
    if (!raw || typeof raw !== 'object') throw Error('Invalid matching settings.');
    const result = empty();
    for (const [id] of items) {
      const entry = raw[id];
      if (!entry) continue;
      if (typeof entry.enabled !== 'boolean' || !Array.isArray(entry.targets)
        || entry.targets.length > allowed.length || entry.targets.some(value => !allowed.includes(value))
        || (entry.enabled && !entry.targets.length)) throw Error('Invalid matching settings.');
      const targets = [...new Set(entry.targets)].filter(value=>allowedFor(id).includes(value));
      if (targets.length !== new Set(entry.targets).size) adjusted = true;
      if(entry.origin!==undefined&&!['ming','yun','unclassified'].includes(entry.origin))throw Error('Invalid strength.');
      if(entry.effect!==undefined&&!['positive','negative','neutral'].includes(entry.effect))throw Error('Invalid effect.');
      result[id] = {enabled:entry.enabled && targets.length > 0,targets,...(entry.origin?{origin:entry.origin}:{}),...(entry.effect?{effect:entry.effect}:{})};
    }
    if(raw._fourPillars!==undefined)result._fourPillars=window.DaymarkFourPillars.validateProfile(raw._fourPillars);
    return result;
  }
  let settings = empty(), loadWarning = false;
  let accountId = null, pending = false, dirty = false, hasCloud = false;
  let syncRunning = false;
  const accountKey = id => `daymark.shensha.account.v1:${id}`;
  $('#shensha-form').inert = Boolean(window.DaymarkSync?.savedUser);
  try { const saved = localStorage.getItem(key); if (saved) settings = validate(JSON.parse(saved)); }
  catch { loadWarning = true; }
  function saveCache() {
    localStorage.setItem(accountId ? accountKey(accountId) : key,
      JSON.stringify(accountId ? {settings,pending,hasCloud} : settings));
  }
  function localSelections() {
    const raw = localStorage.getItem(key);
    return raw ? validate(JSON.parse(raw)) : empty();
  }
  function importVisibility() {
    let available = false;
    try { available = Object.values(localSelections()).some(item=>item.enabled); } catch {}
    $('#shensha-use-local').hidden = !accountId || hasCloud || pending || !available;
    $('#shensha-use-local').disabled = syncRunning || dirty;
  }
  function markDirty() {
    dirty = true;
    importVisibility();
    if(accountId)setText('#shensha-status','Save your changes to sync Shensha selections.');
  }
  function applyWidgets() {
    for(const [id] of items) {
      const picker=pickers.get(id),rule=settings[id];
      picker.selected.clear();rule.targets.forEach(value=>picker.selected.add(value));
      $(`#shensha-${id}`).checked=rule.enabled;
      picker.options.forEach((option,value)=>{option.checked=picker.selected.has(value);});
      rowChoices(id,rule);
      picker.updateEnabled();
    }
    window.DaymarkFourPillars.setProfile(settings._fourPillars);updateYangrenChoice();
    render();renderPeriod();importVisibility();
  }
  function setAccount(user) {
    const previous=accountId;
    accountId=user?.id || null;
    dirty=false;pending=false;hasCloud=false;
    $('#shensha-form').inert=false;
    settings=empty();
    try {
      if(accountId) {
        const raw=localStorage.getItem(accountKey(accountId));
        if(raw) {
          const cache=JSON.parse(raw);settings=validate(cache.settings);
          pending=cache.pending===true;hasCloud=cache.hasCloud===true;
        }
      } else {
        if(previous)localStorage.removeItem(accountKey(previous));
        settings=localSelections();
      }
      setText('#shensha-status',accountId ? 'Synchronizing Shensha selections…' : '');
    } catch {setText('#shensha-status','Saved matching settings could not be loaded. Please configure them again.');}
    applyWidgets();
  }
  async function syncSelections() {
    if(!accountId || syncRunning)return;
    const owner=accountId;
    syncRunning=true;importVisibility();
    try {
      // Preference saves use last-successful-save wins, unlike versioned note edits.
      while(pending && accountId===owner) {
        const snapshot=JSON.stringify(settings);
        setText('#shensha-status','Synchronizing Shensha selections…');
        await window.DaymarkSync.writeShensha(JSON.parse(snapshot));
        if(accountId!==owner)return;
        hasCloud=true;
        if(JSON.stringify(settings)===snapshot)pending=false;
        saveCache();
      }
      if(dirty)return; // Never replace unsaved picker changes with a background pull.
      const remote=await window.DaymarkSync.readShensha();
      if(accountId!==owner || dirty)return;
      if(pending) { setTimeout(()=>window.dispatchEvent(new Event('daymark:shensha-save')),0);return; }
      if(remote!==null) {
        if(remote.version!==1 || !remote.settings)throw Error('Unsupported Shensha settings version.');
        settings=validate(remote.settings);hasCloud=true;saveCache();applyWidgets();
      } else { hasCloud=false;importVisibility(); }
      setText('#shensha-status',hasCloud ? 'Shensha selections synced.' : 'No account selections yet. Choose targets or use local selections.');
    } catch(error) {
      if(accountId===owner)setText('#shensha-status','Shensha sync failed. Saved selections remain on this device. {error}',{error:error.message});
      throw error;
    } finally {syncRunning=false;importVisibility();}
  }
  $('#shensha-use-local').addEventListener('click',()=>{
    if(!accountId || dirty || syncRunning)return;
    try {
      settings=localSelections();pending=true;saveCache();applyWidgets();
      window.dispatchEvent(new Event('daymark:shensha-save'));
    } catch {setText('#shensha-status','Could not save Shensha selections. Try again.');}
  });
  function calculatedYangren(){return Boolean(settings._fourPillars&&Object.values(settings._fourPillars.birth).some(Boolean));}
  function yangrenFor(context,hour){return calculatedYangren()?window.DaymarkFourPillars.yangrenCounts(settings._fourPillars.birth,{year:context.year.pillar,month:context.month.pillar,day:context.day.pillar,hour:hour.pillar}):null;}
  function yangrenText(result){
    if(result.status==='not-evaluated')return t('Sheep Blade: enter the natal day stem to calculate.');
    const partial=result.natalMissing.length||result.temporalMissing.length;
    return `${t('Sheep Blade')} · ${t('Natal count')} ${result.natal} + ${t('Temporal count')} ${result.temporal} = ${t('Combined count')} ${partial?t('at least')+' ':''}${result.total}`;
  }
  function appendYangren(root,result){
    if(!result||!settings.yangren.enabled)return;
    const section=document.createElement('section');section.className='yangren-counts';section.setAttribute('aria-label',t('Sheep Blade natal and temporal counts'));
    if(result.status==='not-evaluated'){section.textContent=yangrenText(result);root.append(section);return;}
    section.dataset.natal=result.natal;section.dataset.temporal=result.temporal;section.dataset.total=result.total;section.dataset.target=result.target;
    const title=document.createElement('strong');title.textContent=yangrenText(result);section.append(title);
    const basis=document.createElement('p');basis.textContent=`${t('Natal day stem')} ${result.source} → ${result.target} · ${$('#yangren-time').value}`;section.append(basis);
    const labels={year:'Year pillar',month:'Month pillar',day:'Day pillar',hour:'Hour pillar'};
    for(const [name,rows] of [['Natal count',result.natalMatches],['Temporal count',result.temporalMatches]]){
      const line=document.createElement('p');line.textContent=t(name)+': '+(rows.length?rows.map(row=>`${t(labels[row.scope])} ${row.pillar}`).join(' · '):'0');section.append(line);
    }
    if(result.natalMissing.length){const partial=document.createElement('p');partial.textContent=t('Natal pillars are incomplete. Counts include known matches only; the missing hour is not inferred.');section.append(partial);}
    const note=document.createElement('p');note.className='detail-note';note.textContent=t('Matching counts only; effect weights and event probabilities are not assigned.');section.append(note);root.append(section);
  }
  // Legacy targets remain available when no natal inputs have been entered.
  function matches(pillar) {
    return items.filter(([id]) => {
      const rule = settings[id];
      if(id==='yangren'&&calculatedYangren()){const api=window.DaymarkFourPillars,index=api.stems.indexOf(settings._fourPillars.birth.day?.[0]);return rule.enabled&&index>=0&&pillar[1]===api.yangrenTargets[index];}
      return rule.enabled && rule.targets.some(value => [pillar[0],pillar[1],pillar].includes(value));
    });
  }
  function appendMatches(container,pillar,found,counts={},yangren=null) {
    for (const [id,label,kind] of found) {
      const badge = document.createElement('span');
      const derived=id==='yangren'&&yangren?.status==='evaluated';
      const isVoid=id==='kongwang';
      badge.className = `shensha-badge ${isVoid ? 'kongwang' : kind}${kind === 'custom' ? ' important' : ''}`;
      if(kind==='custom'&&settings[id].effect)badge.classList.add('effect-'+settings[id].effect);
      if(!derived&&settings[id].origin){badge.dataset.origin=settings[id].origin;badge.classList.add('origin-'+settings[id].origin);}
      const count=derived?yangren.total:counts[id]||1;
      badge.dataset.shensha = id;badge.dataset.count=String(count);
      badge.classList.toggle('intense',count>3 && !isVoid && kind!=='custom');
      const rule = settings[id];
      const value = rule.targets.filter(value => [pillar[0],pillar[1],pillar].includes(value)).join('、');
      const title=itemNames[id] ? t(itemNames[id]) : label;
      badge.textContent = `${kind === 'custom' ? value : title + (count>1 ? ' ' : '') + (count>1 ? (kind === 'shen' ? '+' : '-').repeat(count) : '')}`;
      if(derived){badge.textContent=yangrenText(yangren);badge.dataset.natal=yangren.natal;badge.dataset.temporal=yangren.temporal;badge.dataset.total=yangren.total;badge.title=badge.textContent;}
      if(kind !== 'custom')badge.setAttribute('aria-label',`${title} · ${(kind==='shen'?'+':'-').repeat(count)} · ${t(names[kind])}`);
      if(derived)badge.setAttribute('aria-label',badge.textContent);
      if(!derived&&(settings[id].origin==='ming'||settings[id].origin==='yun')){const origin=document.createElement('small');origin.textContent=settings[id].origin==='ming'?' · 命':' · 运';badge.append(origin);}
      container.append(badge);
    }
  }
  let calendar = null, period = {direction:0,length:"day"};
  const minDate = new Date(1901,0,1,12), maxDate = new Date(2100,11,31,12);
  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  }
  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [y,m,d] = value.split('-').map(Number), date = new Date(y,m-1,d,12);
    return dateKey(date) === value && date >= minDate && date <= maxDate ? date : null;
  }
  function bounds(base, direction, length) {
    if(length==='day')return [new Date(base),new Date(base)];
    const y=base.getFullYear(),m=base.getMonth(),d=base.getDate();
    if (length === 'month') return [new Date(y,m+direction,1,12),new Date(y,m+direction+1,0,12)];
    const days=Number(length);
    return direction < 0 ? [new Date(y,m,d-days,12),new Date(y,m,d-1,12)]
      : [new Date(y,m,d+1,12),new Date(y,m,d+days,12)];
  }
  const scopeNames={year:'Year pillar',month:'Month pillar',day:'Day pillar',hour:'Hour pillar'};
  // Hours amplify an item already encountered in at least two longer pillars.
  function timeText(minutes) {return `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;}
  const zoneKey = window.DaymarkDemo.key('daymark.shensha.timezone.v1');
  const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
  const validZone = value => {
    try { return new Intl.DateTimeFormat('en', {timeZone:value}).resolvedOptions().timeZone; }
    catch { return null; }
  };
  let zoneSource='device', birthplaceZone='';
  try {
    const saved=JSON.parse(localStorage.getItem(zoneKey));
    if (saved?.source==='birthplace' && validZone(saved.zone)) {zoneSource='birthplace';birthplaceZone=validZone(saved.zone);}
  } catch {}
  const activeZone = () => zoneSource==='birthplace' ? birthplaceZone : deviceZone();
  $('#shensha-zone-source').value=zoneSource;
  $('#shensha-birthplace-zone').value=birthplaceZone;
  const zones=Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['America/Detroit','Asia/Shanghai','Europe/London','UTC'];
  for (const zone of new Set([...zones,deviceZone(),'UTC'])) {
    const option=document.createElement('option');option.value=zone;$('#shensha-timezones').append(option);
  }
  function showZoneField() {
    const birth=$('#shensha-zone-source').value==='birthplace';
    $('#shensha-birthplace-field').hidden=!birth;
    $('#shensha-birthplace-zone').required=birth;
    $('#shensha-birthplace-zone').setCustomValidity('');
  }
  showZoneField();
  $('#shensha-zone-source').addEventListener('change',showZoneField);
  $('#shensha-birthplace-zone').addEventListener('input',()=>$('#shensha-birthplace-zone').setCustomValidity(''));
  $('#shensha-timezone-form').addEventListener('submit',event=>{
    event.preventDefault();
    const source=$('#shensha-zone-source').value;
    const zone=validZone($('#shensha-birthplace-zone').value.trim());
    if(source==='birthplace' && !zone) {
      $('#shensha-birthplace-zone').setCustomValidity(t('Choose a valid city time zone.'));
      $('#shensha-birthplace-zone').reportValidity();return;
    }
    zoneSource=source;birthplaceZone=zone||'';
    try {
      localStorage.setItem(zoneKey,JSON.stringify({source:zoneSource,zone:birthplaceZone}));
      setText('#shensha-zone-status','Time zone saved on this device.');
    } catch {setText('#shensha-zone-status','Time zone applies for this session only.');}
    render();renderPeriod();
  });
  $('#yangren-time').addEventListener('change',()=>{if(!$('#yangren-time').value)$('#yangren-time').value='12:00';renderPeriod();});
  function encounterData(date) {
    const context=calendar.contextForDate(date);
    const groups=Object.fromEntries(['year','month','day'].map(scope=>[scope,{...context[scope],found:matches(context[scope].pillar)}]));
    const counts=Object.fromEntries(items.map(([id])=>[id,['year','month','day'].filter(scope=>groups[scope].found.some(([foundId])=>foundId===id)).length]));
    for(const group of Object.values(groups))group.counts=counts;
    const repeated=new Set(items.filter(([id])=>counts[id]>=2).map(([id])=>id));
    const hours=context.hours.map(slot=>({...slot,found:matches(slot.pillar).filter(([id])=>id==='yangren'&&calculatedYangren()||repeated.has(id)),counts:Object.fromEntries(items.map(([id])=>[id,counts[id]+1])),yangren:yangrenFor(context,slot)}));
    const [h,m]=$('#yangren-time').value.split(':').map(Number),minute=h*60+m;
    const selected=context.hours.find(slot=>slot.startMinute<=minute&&slot.endMinute>minute)||context.hours[0];
    const yangren=yangrenFor(context,selected);
    return {groups,hours,yangren};
  }
  function appendCalendarCell(cell,date) {
    if(!calendar || !items.some(([id])=>settings[id].enabled))return;
    const data=encounterData(date);
    const found=items.filter(([id])=>(id==='yangren'&&settings.yangren.enabled&&data.yangren?.total>0)||Object.values(data.groups).some(group=>group.found.some(([matchId])=>matchId===id)));
    if(!found.length)return;
    const list=document.createElement('div');list.className='calendar-shensha';
    const descriptions=[];
    for(const item of found) {
      const group=Object.values(data.groups).find(group=>group.found.some(([id])=>id===item[0]));
      const holder=document.createElement('div');appendMatches(holder,group?.pillar||data.groups.day.pillar,[item],group?.counts||{},data.yangren);
      const badge=holder.firstElementChild;descriptions.push(badge.textContent);
      if(list.children.length<2) {
        const name=document.createElement('span');name.className='calendar-shensha-name';
        name.textContent=item[2]==='custom' ? badge.textContent : (itemNames[item[0]] ? t(itemNames[item[0]]) : item[1]);
        if(item[0]==='yangren'&&data.yangren){list.append(badge);continue;}
        const strength=document.createElement('span');strength.className='calendar-shensha-strength';
        strength.textContent=item[2]==='custom' || group.counts[item[0]]<2 ? '' : (item[2]==='shen'?'+':'-').repeat(group.counts[item[0]]);
        badge.title=badge.textContent;badge.replaceChildren(name,strength);list.append(badge);
      }
    }
    if(found.length>2){const more=document.createElement('span');more.className='calendar-shensha-more';more.textContent=t('{count} more',{count:found.length-2});list.append(more);}
    cell.append(list);cell.classList.add('has-shensha');
    const description=descriptions.join('; ');cell.title=description;
    cell.setAttribute('aria-label',cell.getAttribute('aria-label')+'; '+description);
  }
  function appendWeekCell(cell,date) {
    const list=document.createElement('div');list.className='week-shensha shensha-matches';
    const hasTargets=items.some(([id])=>settings[id].enabled);
    const data=encounterData(date);
    const found=items.filter(([id])=>(id==='yangren'&&settings.yangren.enabled&&data.yangren?.total>0)||Object.values(data.groups).some(group=>group.found.some(([matchId])=>matchId===id)));
    for(const item of found) {
      const group=Object.values(data.groups).find(group=>group.found.some(([id])=>id===item[0]));
      appendMatches(list,group?.pillar||data.groups.day.pillar,[item],group?.counts||{},data.yangren);
    }
    if(!found.length) {
      const empty=document.createElement('span');empty.className='shensha-no-encounters';
      empty.textContent=t(hasTargets ? 'No Shensha encounters.' : 'Select Shensha targets in Settings first.');list.append(empty);
    }
    cell.append(list);
    cell.setAttribute('aria-label',cell.getAttribute('aria-label')+'; '+list.textContent);
  }
  function dateFormatter() {return new Intl.DateTimeFormat(window.DaymarkI18n.locale,{year:'numeric',month:'short',day:'numeric'});}
  function appendPillarGroup(root,scope,group,inactive,formatter,empty=true) {
    if(!empty && !group.found.length)return null;
    const section=document.createElement('section');section.className='shensha-pillar-group';
    section.dataset.pillarScope=scope;section.dataset.pillar=group.pillar;
    const title=document.createElement('h3');title.textContent=`${t(scopeNames[scope])} · ${group.pillar}`;section.append(title);
    if(scope==='year'||scope==='month') {
      const range=document.createElement('p');range.className='shensha-pillar-range';
      range.textContent=t('Pillar dates (approx.): {start} – {end}',{start:formatter.format(group.start),end:formatter.format(group.end)});
      section.dataset.start=dateKey(group.start);section.dataset.end=dateKey(group.end);section.append(range);
    }
    const badges=document.createElement('div');badges.className='shensha-matches';
    appendMatches(badges,group.pillar,group.found,group.counts);section.append(badges);
    if(!group.found.length){const none=document.createElement('span');none.textContent='—';none.setAttribute('aria-label',t('No matches in this pillar.'));section.append(none);}
    root.append(section);return section;
  }
  function appendHours(root,data) {
    const foundHours=data.hours.filter(slot=>slot.found.length);
    if(!foundHours.length)return;
    const details=document.createElement('details');details.className='shensha-hour-list';
    const summary=document.createElement('summary');summary.textContent=t('Hour encounters');details.append(summary);
    for(const slot of foundHours) {
      const row=document.createElement('div');row.className='shensha-hour-slot';
      row.dataset.start=timeText(slot.startMinute);row.dataset.end=timeText(slot.endMinute);row.dataset.pillar=slot.pillar;
      const heading=document.createElement('h4');heading.textContent=`${timeText(slot.startMinute)}–${timeText(slot.endMinute)} · ${slot.pillar}`;
      const badges=document.createElement('div');badges.className='shensha-matches';
      appendMatches(badges,slot.pillar,slot.found,slot.counts,slot.yangren);row.append(heading,badges);details.append(row);
    }
    root.append(details);
  }
  let resultPage=0, referenceDate=null;
  try {if(localStorage.getItem(window.DaymarkDemo.key('daymark.shensha.display.v1'))==='cards')$('#shensha-display').value='cards';} catch {}
  $('#shensha-display').addEventListener('change',()=>{
    try {localStorage.setItem(window.DaymarkDemo.key('daymark.shensha.display.v1'),$('#shensha-display').value);} catch {}
    renderPeriod();
  });
  const pageDays=31;
  function activeBounds(base) {
    return period.custom ? [parseDate(period.start),parseDate(period.end)] : bounds(base,period.direction,period.length);
  }
  function fillRange(start,end) {
    $('#shensha-start').value=dateKey(new Date(Math.max(start,minDate)));
    $('#shensha-end').value=dateKey(new Date(Math.min(end,maxDate)));
  }
  function renderPeriod() {
    if(!calendar)return;
    calendar.updateLogo?.();
    calendar.updateWeek?.();
    $('#yangren-clock').hidden=!calculatedYangren()||!settings.yangren.enabled;
    const root=$('#shensha-period-results');root.hidden=!period;root.replaceChildren();
    $('#shensha-close').hidden=!period;$('#shensha-result-pages').hidden=true;
    const base=referenceDate;
    const hasTargets=items.some(([id])=>settings[id].enabled);
    if(!period){setText('#shensha-period-status','Choose a period to list matching dates.');return;}
    if(!period.custom && !base){setText('#shensha-period-status','Choose a reference date between 1901 and 2100.');return;}
    let [start,end]=activeBounds(base);
    if(!start || !end || start>end){setText('#shensha-period-status','Choose valid start and end dates, with the end on or after the start.');return;}
    start=new Date(Math.max(start,minDate));end=new Date(Math.min(end,maxDate));
    if(start>end){setText('#shensha-period-status','No dates in the supported range.');return;}
    const first=new Date(start);first.setDate(first.getDate()+resultPage*pageDays);
    if(first>end){resultPage=0;renderPeriod();return;}
    const last=new Date(first);last.setDate(last.getDate()+pageDays-1);if(last>end)last.setTime(end.getTime());
    const prev=$('#shensha-page-prev'),next=$('#shensha-page-next');prev.disabled=resultPage===0;next.disabled=last>=end;
    $('#shensha-result-pages').hidden=prev.disabled&&next.disabled;
    const compact=$('#shensha-display').value==='calendar';
    const formatter=dateFormatter(),rows=document.createElement('ol');rows.className=compact ? 'shensha-calendar-cells' : 'shensha-date-cards';
    for(let date=new Date(first);date<=last;date.setDate(date.getDate()+1)) {
      const data=encounterData(date);
      const found=items.filter(([id])=>(id==='yangren'&&settings.yangren.enabled&&data.yangren?.total>0)||['year','month','day'].some(scope=>data.groups[scope].found.some(([matchId])=>matchId===id)));
      const row=document.createElement('li');row.className=compact ? 'shensha-encounter-cell' : 'shensha-date-card';row.dataset.date=dateKey(date);
      const link=document.createElement('a');link.href=`#day=${dateKey(date)}`;link.className='shensha-result-date';
      const info=calendar.dateInfo(date);
      link.textContent=`${formatter.format(date)} · ${info.weekday}`;const target=new Date(date);
      link.addEventListener('click',event=>{if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();calendar.openDay(target);window.scrollTo(0,0);});
      const lunar=document.createElement('div');lunar.className='lunar';lunar.textContent=info.lunar;
      const pillars=document.createElement('div');pillars.className='ganzhi';
      pillars.textContent=['year','month','day'].map(scope=>`${t(scopeNames[scope])} ${data.groups[scope].pillar}`).join(' · ');
      row.append(link,lunar);
      if(!compact)row.append(pillars);
      if(!found.length) {
        const empty=document.createElement('p');empty.className='detail-note shensha-no-encounters';
        empty.textContent=t('No Shensha encounters.');row.append(empty);
      }
      if(compact) {
        row.setAttribute('aria-label',link.textContent);
        appendCalendarCell(row,date);
        appendYangren(row,data.yangren);rows.append(row);continue;
      }
      const badges=document.createElement('div');badges.className='shensha-matches';
      // One badge per item; a representative matching pillar supplies custom target text.
      for(const item of found) {
        const group=Object.values(data.groups).find(group=>group.found.some(([id])=>id===item[0]));
        appendMatches(badges,group?.pillar||data.groups.day.pillar,[item],group?.counts||{},data.yangren);
      }
      row.append(badges);appendYangren(row,data.yangren);
      appendHours(row,data);rows.append(row);
    }
    root.append(rows);
    setText('#shensha-period-status',hasTargets ? '' : 'Select Shensha targets in Settings first.');
  }
  $('#shensha-range-form').addEventListener('submit',event=>{
    event.preventDefault();period={custom:true,start:$('#shensha-start').value,end:$('#shensha-end').value};resultPage=0;renderPeriod();
  });
  $('#shensha-close').addEventListener('click',()=>{period=null;$('#shensha-period').value='';$('#shensha-custom-range').hidden=true;resultPage=0;renderPeriod();});
  $('#shensha-page-prev').addEventListener('click',()=>{resultPage=Math.max(0,resultPage-1);renderPeriod();});
  $('#shensha-page-next').addEventListener('click',()=>{resultPage++;renderPeriod();});
  $('#shensha-period').addEventListener('change',()=>{
    const value=$('#shensha-period').value;
    $('#shensha-custom-range').hidden=value!=='custom';
    resultPage=0;
    if(value==='custom' || !value){period=null;renderPeriod();return;}
    const [direction,length]=value==='day' ? ['0','day'] : value.split(':');
    period={direction:Number(direction),length};
    const base=referenceDate;
    if(base)fillRange(...bounds(base,period.direction,length));
    renderPeriod();
  });
  function render() {
    for (const selector of ['#shensha-zone-summary','#shensha-zone-current'])
      setText(selector,'Shensha time zone: {zone}. Hour slots use this zone’s clock time.',{zone:activeZone()});
  }
  function updateYangrenChoice(){
    const row=document.querySelector('#shensha-yangren')?.closest('.shensha-row');if(!row)return;
    const calculated=calculatedYangren(),result=calculated?window.DaymarkFourPillars.yangrenCounts(settings._fourPillars.birth):null;
    row.querySelector('.shensha-manual-choices').hidden=false;
    row.querySelectorAll('[data-origin-for]').forEach(input=>{
      input.disabled=calculated;
      input.checked=input.value===(calculated?result.classification:settings.yangren.origin);
      input.title=calculated?t('Calculated from the saved natal pillars.'):'';
    });
    row.querySelector('.shensha-picker').hidden=false;
    const picker=pickers.get('yangren');
    if(calculated&&result.target){picker.selected.clear();picker.selected.add(result.target);picker.options.forEach((option,value)=>option.checked=value===result.target);}
    picker.updateEnabled();
    let note=row.querySelector('.yangren-rule-note');if(!note){note=document.createElement('p');note.className='yangren-rule-note';row.querySelector('.shensha-picker').append(note);}
    note.hidden=!calculated;note.textContent=result?.status==='evaluated'?`${t('Natal day stem')} ${result.source} → ${result.target} · ${t('Natal count')} ${result.natal}${result.natalMissing.length?' · '+t('incomplete'):''} · ${t('Temporal counts appear in the calendar.')}`:t('Sheep Blade: enter the natal day stem to calculate.');
    if(calculated){const explanation=result.classification==='ming'?'命: a natal match is present.':result.classification==='yun'?'运: the day-stem relationship is present, with no natal target match; temporal encounters can activate it.':'Natal information is incomplete; 命 or 运 cannot yet be selected conclusively.';note.append(document.createTextNode(' '+t(explanation)));}
  }
  function rowChoices(id,rule){
    document.querySelectorAll(`[data-origin-for="${id}"]`).forEach(input=>input.checked=input.value===(rule.origin||'unclassified'));
    document.querySelectorAll(`[data-effect-for="${id}"]`).forEach(input=>input.checked=input.value===(rule.effect||''));
  }
  const pickers = new Map();
  for (const {kind,additional=false} of [{kind:'shen'},{kind:'sha'},{kind:'sha',additional:true},{kind:'custom'}]) {
    const group = document.createElement('fieldset');group.dataset.shenshaGroup=additional?'additional':kind;
    const legend = document.createElement('legend');
    setText(legend,{shen:'神 · Shen',sha:'煞 · Sha',custom:'自定义 · Custom'}[kind]); group.append(legend);
    for (const [id,label,itemKind] of items.filter(item => item[2] === kind && additionalIds.has(item[0])===additional)) {
      const row = document.createElement('div'); row.className = 'shensha-row';row.dataset.setting=id;
      const checkLabel = document.createElement('label');
      const check = document.createElement('input'); check.type = 'checkbox'; check.id = `shensha-${id}`;
      const nameLabel=document.createElement('span');nameLabel.textContent=t('Enable {name}',{name:label});
      check.checked = settings[id].enabled;checkLabel.append(check);
      if(displayRanks[id]){const rank=document.createElement('span');rank.className='shensha-order';rank.textContent='#'+displayRanks[id];rank.setAttribute('aria-hidden','true');checkLabel.append(rank);row.dataset.order=displayRanks[id];}
      checkLabel.append(nameLabel);
      if (kind === 'custom') row.classList.toggle('important',check.checked);
      const picker = document.createElement('div'); picker.className = 'shensha-picker';
      const selected = new Set(settings[id].targets);
      const chips = document.createElement('div'); chips.className = 'shensha-chips';
      const details = document.createElement('details'); details.id = `shensha-picker-${id}`;
      const summary = document.createElement('summary'); setText(summary,'Choose targets');
      summary.setAttribute('aria-label',itemName(id,label) + ' · ' + t('Matching targets'));
      details.append(summary);
      const panel = document.createElement('div'); panel.className = 'shensha-options';
      const searchLabel = document.createElement('label');
      searchLabel.htmlFor = `shensha-search-${id}`; setText(searchLabel,'Search targets');
      const search = document.createElement('input'); search.type = 'search'; search.id = searchLabel.htmlFor;
      search.autocomplete = 'off'; search.spellcheck = false;
      panel.append(searchLabel,search);
      const optionChecks = new Map();
      function updateChips() {
        chips.replaceChildren();
        setText(summary,'Choose targets ({count})',{count:selected.size});
        if(!selected.size){const empty=document.createElement('span');empty.className='shensha-no-targets';setText(empty,'No targets selected');chips.append(empty);}
        for (const value of selected) {
          const chip = document.createElement('button'); chip.type = 'button'; chip.className = 'shensha-chip';
          chip.textContent = value + ' ×'; chip.disabled = !check.checked || (id==='yangren'&&calculatedYangren());
          if(id==='yangren'&&calculatedYangren())chip.title=t('Calculated from the saved natal pillars.');
          chip.setAttribute('aria-label',t('Remove {value}',{value}));
          chip.addEventListener('click',()=>{if(id==='yangren'&&calculatedYangren())return;selected.delete(value);optionChecks.get(value).checked=false;markDirty();updateChips();summary.focus();});
          chips.append(chip);
        }
      }
      for (const [title,values] of groupsFor(id)) {
        const section = document.createElement('fieldset');
        const heading = document.createElement('legend');setText(heading,title);section.append(heading);
        const options = document.createElement('div'); options.className = 'shensha-option-grid';
        for (const value of values) {
          const optionLabel = document.createElement('label');optionLabel.dataset.value = value;
          const option = document.createElement('input');option.type='checkbox';option.value=value;
          option.checked=selected.has(value);option.disabled=!check.checked;
          option.addEventListener('change',()=>{markDirty();if(option.checked)selected.add(value);else selected.delete(value);updateChips();});
          optionChecks.set(value,option);optionLabel.append(option,document.createTextNode(value));options.append(optionLabel);
        }
        section.append(options);panel.append(section);
      }
      search.addEventListener('input',()=>{
        const query=search.value.trim();
        panel.querySelectorAll('[data-value]').forEach(option=>{option.hidden=!option.dataset.value.includes(query);});
        panel.querySelectorAll('fieldset').forEach(section=>{section.hidden=![...section.querySelectorAll('[data-value]')].some(option=>!option.hidden);});
      });
      function updateEnabled() {
        search.disabled=!check.checked;
        summary.setAttribute('aria-disabled',String(!check.checked));
        if(!check.checked)details.open=false;
        optionChecks.forEach(option=>{option.disabled=!check.checked||(id==='yangren'&&calculatedYangren());});
        if(kind==='custom')row.classList.toggle('important',check.checked);
        updateChips();
      }
      summary.addEventListener('click',event=>{if(!check.checked)event.preventDefault();});
      details.addEventListener('keydown',event=>{if(event.key==='Escape'){details.open=false;summary.focus();}});
      details.append(panel);picker.append(chips,details);updateEnabled();
      check.addEventListener('change',()=>{markDirty();updateEnabled();});
      pickers.set(id,{selected,summary,options:optionChecks,updateEnabled,nameLabel});
      const controls=document.createElement('div');controls.className='shensha-row-controls';
      const choices=document.createElement('div');choices.className='shensha-manual-choices shensha-choice-pair';choices.setAttribute('role','group');choices.setAttribute('aria-label',label+' 命 / 运');
      for(const origin of ['ming','yun']){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=origin;input.dataset.originFor=id;input.setAttribute('aria-label',id+' '+origin);input.checked=settings[id].origin===origin;label.append(input,origin==='ming'?'命':'运');choices.append(label);input.addEventListener('change',()=>{if(input.checked)choices.querySelectorAll('[data-origin-for]').forEach(other=>{if(other!==input)other.checked=false;});markDirty();});}
      controls.append(checkLabel,choices);
      if(kind==='custom'){
        const effects=document.createElement('div');effects.className='shensha-custom-choices';effects.setAttribute('role','group');effects.setAttribute('aria-label',label+' Positive / Negative / Neutral');
        for(const effect of ['positive','negative','neutral']){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=effect;input.dataset.effectFor=id;input.setAttribute('aria-label',id+' '+effect);input.checked=settings[id].effect===effect;label.append(input,effect);effects.append(label);input.addEventListener('change',()=>{if(input.checked)effects.querySelectorAll('[data-effect-for]').forEach(other=>{if(other!==input)other.checked=false;});markDirty();});}
        controls.append(effects);
      }
      row.append(controls,picker); group.append(row);
    }
    if(additional){
      const details=document.createElement('details');details.id='shensha-additional';details.className='shensha-additional';details.open=[...additionalIds].some(id=>settings[id].enabled);
      const summary=document.createElement('summary');setText(summary,'Additional Shensha');details.append(summary,group);$('#shensha-fields').append(details);
    }else $('#shensha-fields').append(group);
  }
  window.DaymarkFourPillars.mount({name:id=>items.find(item=>item[0]===id)?.[1]||id,dirty:markDirty,isDirty:()=>dirty,owner:()=>accountId,validate,snapshot:()=>JSON.parse(JSON.stringify(settings)),stage(value){settings=validate(value);applyWidgets();markDirty();},apply(rows){
    const grouped=new Map();for(const row of rows){if(!grouped.has(row.id))grouped.set(row.id,new Set());grouped.get(row.id).add(row.target);}
    for(const [id,targets] of grouped){const picker=pickers.get(id);picker.selected.clear();for(const target of targets){if(allowedFor(id).includes(target))picker.selected.add(target);}$('#shensha-'+id).checked=picker.selected.size>0;picker.options.forEach((option,value)=>option.checked=picker.selected.has(value));picker.updateEnabled();}
    markDirty();
  }});
  window.DaymarkFourPillars.setProfile(settings._fourPillars);updateYangrenChoice();
  $('#shensha-form').addEventListener('submit', event => {
    event.preventDefault();
    const draft = empty();
    let inputProfile;try{inputProfile=window.DaymarkFourPillars.readProfile();}catch(error){$('#shensha-status').textContent=error.message;return;}
    for (const [id,label] of items) {
      const enabled = $(`#shensha-${id}`).checked;
      let targets = [...pickers.get(id).selected];
      if(id==='yangren'&&Object.values(inputProfile.birth).some(Boolean)){
        const api=window.DaymarkFourPillars,index=api.stems.indexOf(inputProfile.birth.day?.[0]);
        if(enabled&&index<0){$('#shensha-status').textContent=t('Enter the natal day stem before enabling calculated Sheep Blade.');return;}
        if(index>=0)targets=[api.yangrenTargets[index]];
      }
      if (enabled && !targets.length) {
        setText('#shensha-status','Choose at least one target for {name}.',{name:itemName(id,label)});
        pickers.get(id).summary.focus(); return;
      }
      draft[id] = {enabled,targets:targets.filter(value => allowedFor(id).includes(value))};
      const origin=document.querySelector(`[data-origin-for="${id}"]:checked`)?.value;
      const effect=document.querySelector(`[data-effect-for="${id}"]:checked`)?.value;
      if(origin)draft[id].origin=origin;if(effect)draft[id].effect=effect;
      if(id==='yangren'&&Object.values(inputProfile.birth).some(Boolean)){
        const classification=window.DaymarkFourPillars.yangrenCounts(inputProfile.birth).classification;
        draft[id].origin=classification==='ming'||classification==='yun'?classification:'unclassified';
      }
    }
    draft._fourPillars=inputProfile;
    settings = validate(draft);dirty=false;updateYangrenChoice();
    if(accountId)pending=true;
    try {
      saveCache();
      setText('#shensha-status',accountId ? 'Saved on this device. Waiting to sync Shensha selections.' : 'Matching settings saved. Open any date to calculate.');
    } catch {
      setText('#shensha-status',accountId ? 'Could not save Shensha selections. Try again.' : 'Matching settings apply for this session only; browser storage is unavailable.');
    }
    updateYangrenChoice();render(); renderPeriod();importVisibility();
    if(accountId)window.dispatchEvent(new Event('daymark:shensha-save'));
  });
  window.addEventListener('daymark:language',()=>{
    for(const [id,label] of items) {
      const picker=pickers.get(id);picker.nameLabel.textContent=t('Enable {name}',{name:label});
      picker.summary.setAttribute('aria-label',itemName(id,label) + ' · ' + t('Matching targets'));
      picker.updateEnabled();
    }
    updateYangrenChoice();render();renderPeriod();
  });
  window.DaymarkShensha = {
    setAccount, sync:syncSelections, appendWeekCell,
    countsForDate(date){return encounterData(date).yangren;},
    get timeZone() {return activeZone();},
    get pending() {return Boolean(accountId && pending);},
    get dirty() {return dirty;},
    get busy() {return syncRunning;},
    show() { render(); },
    configure(api) { calendar=api; },
    leading(date) {
      if(!calendar)return null;
      const data=encounterData(date);
      const item=items.find(([id,,kind])=>kind!=='custom' && ((id==='yangren'&&settings.yangren.enabled&&data.yangren?.total>0)||Object.values(data.groups).some(group=>group.found.some(([matchId])=>matchId===id))));
      return item ? {kind:item[0]==='kongwang' ? 'kongwang' : item[2],name:t(itemNames[item[0]])} : null;
    },
    selectDay() {
      period={direction:0,length:'day'};
      $('#shensha-period').value='day';
      $('#shensha-custom-range').hidden=true;
      resultPage=0;
    },
    context(date,hidden) {
      $('#shensha-period-panel').hidden=hidden;
      if(!referenceDate || dateKey(referenceDate)!==dateKey(date))resultPage=0;
      referenceDate=new Date(date);
      if(period && !period.custom)fillRange(...bounds(referenceDate,period.direction,period.length));
      else if(!period && $('#shensha-period').value!=='custom')fillRange(date,date);
      renderPeriod();
    }
  };
  render();
  if (adjusted) setText('#shensha-status','Unsupported saved targets were removed. Review and save your selections.');
  if (loadWarning) setText('#shensha-status','Saved matching settings could not be loaded. Please configure them again.');
})();
