const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
 const context=await browser.newContext({locale:'en-US',serviceWorkers:'block'}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));const base=process.env.DAYMARK_TEST_URL||'http://127.0.0.1:8769/';
 await page.goto(base+'#settings-demos');await page.locator('#demo-accounts-body tr').first().waitFor();assert.equal(await page.locator('#demo-accounts-body tr').count(),12);
 const profiles=await page.evaluate(()=>window.DaymarkDemo.profiles);assert.equal(profiles.filter(p=>!p.birth.hour).length,4);
 for(const profile of profiles){
  await page.goto(base+'?demo='+profile.id+'#settings-shensha');await page.waitForFunction(()=>window.DaymarkNotes?.canReload?.());
  for(const scope of ['year','month','day','hour'])assert.equal(await page.locator(`#pillar-${scope}-stem`).inputValue(),profile.birth[scope][0]||'');
  assert.equal(await page.locator('#pillar-xun').inputValue(),profile.xun);assert.equal(await page.evaluate(()=>window.DaymarkSync.enabled),false);
  assert.equal(await page.locator('#demo-accounts-body tr').count(),12);
  if(!profile.birth.hour)assert.match(await page.locator('#pillar-results').textContent(),/时柱未知/);
  await page.goto(base+'?demo='+profile.id+'#day=2026-12-09');await page.waitForFunction(()=>!document.querySelector('#daily-note').disabled);assert.match(await page.locator('#daily-note').inputValue(),new RegExp(profile.name));
 }
 await page.goto(base+'?demo=01#settings-shensha');await page.waitForFunction(()=>window.DaymarkNotes.canReload());
 await page.locator('#pillar-month-stem').selectOption('甲');await page.locator('#pillar-month-branch').selectOption('未');
 assert.match(await page.locator('#pillar-results [data-rule=tiande]').textContent(),/月起查 → 甲 → 月柱 甲未/);
 await page.locator('#pillar-preview-targets').click();assert(await page.locator('#pillar-target-preview').isVisible());await page.locator('#pillar-apply-targets').click();assert(await page.locator('#shensha-tiande').isChecked());
 await page.locator('#shensha-form button[type=submit]').click();await page.reload();assert.equal(await page.locator('#pillar-month-branch').inputValue(),'未');assert.equal(await page.locator('#pillar-hour-stem').inputValue(),'');
 const snapshot=await page.evaluate(()=>localStorage.getItem(window.DaymarkDemo.key('daymark.shensha.v1')));
 const rules={};for(const id of ['tiande','yuede','tianyi','wenchang','lushen','yima','huagai','jiangxing','jinyu','tianyi-medical','taohua','yangren','jiesha','zaisha','kongwang','shie','yinyang','tianluodiwang','custom1','custom2','custom3'])rules[id]={enabled:false,targets:[]};rules.custom1={enabled:true,targets:['甲'],origin:'ming',effect:'positive'};
 const settings={format:'calendar182-shensha',version:1,settings:{version:1,zone:'America/Detroit',birth:{year:'甲子',month:'甲未',day:'庚午',hour:''},xun:'甲子',selections:rules}};
 await page.locator('#pillar-import').setInputFiles({name:'settings.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(settings))});await page.locator('#pillar-import-preview').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>localStorage.getItem(window.DaymarkDemo.key('daymark.shensha.v1'))),snapshot);
 await page.locator('#pillar-import-confirm').click();assert(await page.locator('#shensha-custom1').isChecked());await page.locator('#shensha-form button[type=submit]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem(window.DaymarkDemo.key('daymark.shensha.v1'))));assert.equal(saved.custom1.origin,'ming');assert.equal(saved.custom1.effect,'positive');assert.equal(saved._fourPillars.birth.hour,'');
 await page.goto(base+'?demo=01#settings-sync');await page.locator('.backup-panel details summary').click();
 const note={date:'2026-12-08',text:'Synthetic migrated note',deleted:false,createdAt:'2026-12-08T12:00:00Z',updatedAt:'2026-12-08T12:00:00Z'};
 await page.locator('#import-notes').setInputFiles({name:'notes.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({app:'calendar182',version:1,notes:[note],history:[note]}))});await page.locator('#import-preview').waitFor({state:'visible'});assert.match(await page.locator('#import-summary').innerText(),/1 history entries/);await page.locator('#confirm-import').click();await page.locator('#import-preview').waitFor({state:'hidden'});
 await page.goto(base+'?demo=01#day=2026-12-08');await page.waitForFunction(()=>document.querySelector('#daily-note').value==='Synthetic migrated note');
 await page.goto(base+'?demo=02#day=2026-12-08');await page.waitForFunction(()=>!document.querySelector('#daily-note').disabled);assert.equal(await page.locator('#daily-note').inputValue(),'');
 await page.goto(base+'#settings-shensha');await page.waitForFunction(()=>window.DaymarkNotes.canReload());assert.equal(await page.locator('#pillar-month-stem').inputValue(),'');assert.equal(await page.locator('#shensha-custom1').isChecked(),false);
 for(const width of [320,390,820,1280]){await page.setViewportSize({width,height:900});if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)){console.log(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(el=>({tag:el.tagName,id:el.id,cls:el.className,right:el.getBoundingClientRect().right}))));await page.screenshot({path:'/tmp/health-calendar-overflow.png'});}assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);}
 assert.deepEqual(errors,[]);console.log('Passed: all 12 demo calendars, four missing-hour profiles, local isolation, matches, preview/apply, save/reload, migration previews, imported strength/effect and responsive layout.');
 await context.close();
 if(!process.env.DAYMARK_TEST_URL){const offline=await browser.newContext({locale:'en-US',serviceWorkers:'allow'}),tab=await offline.newPage();await tab.goto(base+'?demo=01#settings-shensha');await tab.evaluate(()=>navigator.serviceWorker.ready);await tab.reload();await tab.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));await offline.setOffline(true);await tab.reload();await tab.locator('#pillar-month-stem').waitFor();assert.equal(await tab.locator('#pillar-hour-stem').inputValue(),'');assert.equal(await tab.locator('#demo-accounts-body tr').count(),12);await offline.close();console.log('Passed: demo URL reloads offline with cached checker and preserved unknown hour.');}

}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
