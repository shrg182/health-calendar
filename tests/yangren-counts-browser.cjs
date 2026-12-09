const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
 const base=process.env.DAYMARK_TEST_URL||'http://127.0.0.1:8772/';
 async function fixture(birth,allTemporal=false){
  const context=await browser.newContext({locale:'en-US',serviceWorkers:'block',viewport:{width:390,height:844}}),page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await context.addInitScript(({birth})=>localStorage.setItem('daymark.shensha.v1:demo-01',JSON.stringify({yangren:{enabled:true,targets:['卯'],origin:'yun'},custom1:{enabled:true,targets:['己']},_fourPillars:{birth,xun:'甲子'}})),{birth});
  await page.goto(base+'?demo=01#day=2026-12-09');await page.locator('#yangren-time').waitFor();
  await page.evaluate(({allTemporal})=>{
   const starts=[0,60,180,300,420,540,660,780,900,1020,1140,1260,1380];
   window.DaymarkShensha.configure({contextForDate:()=>({year:{pillar:allTemporal?'己卯':'己子',start:new Date(2026,0,1),end:new Date(2026,11,31)},month:{pillar:allTemporal?'庚卯':'庚子',start:new Date(2026,11,1),end:new Date(2026,11,31)},day:{pillar:allTemporal?'辛卯':'辛子'},hours:starts.map((startMinute,i)=>({startMinute,endMinute:starts[i+1]||1440,pillar:allTemporal||startMinute===660?'壬卯':'壬子'}))}),dateInfo:()=>({lunar:'Fixture',weekday:'Wednesday'}),updateLogo(){},updateWeek(){},openDay(){}});
   window.DaymarkShensha.context(new Date(2026,11,9),false);
  },{allTemporal});return {context,page,errors};
 }
 async function counts(page,natal,temporal,total){const panel=page.locator('#shensha-period-results .yangren-counts');assert.equal(await panel.getAttribute('data-natal'),String(natal));assert.equal(await panel.getAttribute('data-temporal'),String(temporal));assert.equal(await panel.getAttribute('data-total'),String(total));}
 const cases=[{birth:{year:'乙卯',month:'丙子',day:'甲子',hour:'丁子'},n:1,t:1,total:2},{birth:{year:'乙子',month:'丙子',day:'甲子',hour:'丁子'},n:0,t:1,total:1},{birth:{year:'甲卯',month:'丙卯',day:'乙卯',hour:'丁卯'},n:0,t:0,total:0},{birth:{year:'乙卯',month:'丙卯',day:'甲卯',hour:'丁卯'},allTemporal:true,n:4,t:4,total:8},{birth:{year:'乙卯',month:'丙子',day:'甲子',hour:''},n:1,t:1,total:2}];
 for(const data of cases){const {page,context,errors}=await fixture(data.birth,data.allTemporal);for(const mode of ['calendar','cards']){await page.locator('#shensha-display').selectOption(mode);await counts(page,data.n,data.t,data.total);if(data.total===0)assert.equal(await page.locator('#shensha-period-results [data-shensha=yangren]').count(),0);else assert.match(await page.locator('#shensha-period-results [data-shensha=yangren]').first().innerText(),/Natal count/);}
  if(!data.allTemporal&&data.birth.day[0]==='甲'){await page.locator('#yangren-time').fill('14:00');await page.locator('#yangren-time').dispatchEvent('change');await counts(page,data.n,0,data.n);}
  if(!data.birth.hour)assert.match(await page.locator('#shensha-period-results .yangren-counts').innerText(),/incomplete|at least/);
  for(const width of [320,390,820,1280]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}assert.deepEqual(errors,[]);await context.close();
 }
 // Save real editor input, recompute targets from the day stem, and preserve legacy data in backups.
 const context=await browser.newContext({locale:'en-US',serviceWorkers:'block'}),page=await context.newPage();await page.goto(base+'?demo=01#settings-shensha');
 for(const scope of ['year','month','day','hour']){await page.locator(`#pillar-${scope}-stem`).selectOption(scope==='day'?'甲':'乙');await page.locator(`#pillar-${scope}-branch`).selectOption('卯');}
 await page.locator('#shensha-form button[type=submit]').click();await page.reload();assert.match(await page.locator('.yangren-rule-note').innerText(),/4/);assert(await page.locator('[data-origin-for=yangren][value=ming]').isChecked());assert(await page.locator('[data-origin-for=yangren][value=ming]').isDisabled());
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem(window.DaymarkDemo.key('daymark.shensha.v1'))));assert.deepEqual(saved.yangren.targets,['卯']);assert.equal(saved._fourPillars.birth.hour,'乙卯');await context.close();
 const labels=await browser.newContext({locale:'en-US',serviceWorkers:'block'}),settingsPage=await labels.newPage();
 await labels.addInitScript(()=>localStorage.setItem('daymark.shensha.v1:demo-05',JSON.stringify({yangren:{enabled:true,targets:['酉'],origin:'ming'},_fourPillars:{birth:{year:'甲子',month:'乙丑',day:'庚午',hour:'丁未'},xun:'甲子'}})));
 await settingsPage.goto(base+'?demo=05#settings-shensha');
 const ming=settingsPage.locator('[data-origin-for=yangren][value=ming]'),yun=settingsPage.locator('[data-origin-for=yangren][value=yun]');
 assert(await yun.isChecked());assert.equal(await ming.isChecked(),false);assert(await yun.isDisabled());assert.match(await settingsPage.locator('.yangren-rule-note').innerText(),/庚 → 酉/);
 await settingsPage.locator('#shensha-form button[type=submit]').click();const classified=await settingsPage.evaluate(()=>JSON.parse(localStorage.getItem(window.DaymarkDemo.key('daymark.shensha.v1'))));assert.equal(classified.yangren.origin,'yun');
 await settingsPage.locator('#pillar-year-branch').selectOption('酉');await settingsPage.locator('#shensha-form button[type=submit]').click();assert(await ming.isChecked());assert.equal(await yun.isChecked(),false);
 await settingsPage.locator('#pillar-year-branch').selectOption('子');await settingsPage.locator('#pillar-hour-stem').selectOption('');await settingsPage.locator('#pillar-hour-branch').selectOption('');await settingsPage.locator('#shensha-form button[type=submit]').click();assert.equal(await ming.isChecked(),false);assert.equal(await yun.isChecked(),false);assert.match(await settingsPage.locator('.yangren-rule-note').innerText(),/incomplete/);
 await labels.close();
 console.log('Passed: rendered 羊刃 cases 1–3, hour-only encounters, 4+4=8, clock changes, missing-hour lower bounds, both result views, anchor gating despite a manual 卯 target, saved editor inputs and mobile layout.');
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
