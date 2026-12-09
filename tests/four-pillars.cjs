const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../four-pillars.js'),'utf8'),context);
const api=context.window.DaymarkFourPillars,plain=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(plain(api.displayOrder),[...plain(api.reviewedIds),'custom1','custom2','custom3']);
assert.deepEqual(plain(api.reviewedIds),['tiande','yuede','tianyi','lushen','wenchang','huagai','jiangxing','yima','jinyu','tianyi-medical','yangren','kongwang','taohua','yinyang','tianluodiwang','jiesha','zaisha','shie']);
const birth=(year='',month='',day='',hour='')=>({year,month,day,hour});
for(const id of ['tiande','yuede'])assert(api.matches(birth('','甲未')).some(row=>row.id===id&&row.scope==='month'));
assert(api.matches(birth('乙巳','甲子')).some(row=>row.id==='tiande'&&row.target==='巳'));
for(const [id,day] of [['huagai','甲辰'],['jiangxing','甲午']]){
 assert(!api.matches(birth('','',day)).some(row=>row.id===id));assert(api.matches(birth('',day,day)).some(row=>row.id===id&&row.source==='day'&&row.scope==='month'));
}
for(const [i,targets] of ['戌亥','申酉','午未','辰巳','寅卯','子丑'].entries())assert.deepEqual(plain(api.matches(birth('甲'+targets[0],'乙'+targets[1]),api.xunNames[i]).filter(row=>row.id==='kongwang').map(row=>row.target)),[...targets]);
assert(!api.matches(birth('甲戌','乙亥','乙丑')).some(row=>row.id==='kongwang'));
for(const [id,day] of [['tianyi','庚寅'],['wenchang','甲巳'],['lushen','甲寅'],['jinyu','甲辰'],['yangren','乙寅']])assert(api.matches(birth('','',day)).some(row=>row.id===id&&row.scope==='day'));
assert(!api.matches(birth('丙子')).some(row=>row.id==='yinyang'));assert(api.matches(birth('','','丙子')).some(row=>row.id==='yinyang'));
const three=birth('甲子','甲未','庚午');assert(api.derive(three,'甲子').some(row=>row.id==='jinyu'&&row.target==='戌'));assert(!api.matches(three,'甲子').some(row=>row.scope==='hour'));
assert.equal(api.validateProfile({birth:three,xun:'甲子'}).birth.hour,'');assert.throws(()=>api.validateProfile({birth:{...three,hour:'甲 '},xun:''}));
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../migration.js'),'utf8'),context);
const note={date:'2026-12-09',text:'Private sample',createdAt:'2026-12-09T12:00:00Z',updatedAt:'2026-12-09T12:00:00Z',deleted:false};
const backup={app:'calendar182',version:1,notes:[note,{...note,date:'2026-12-08',text:'',deleted:true}],history:[note]};
const converted=context.window.DaymarkMigration.notes({format:'calendar182-portable',version:1,notesBackup:backup});assert.equal(converted.notes.length,1);assert.equal(converted.deleted,1);assert.equal(converted.history,1);
assert.throws(()=>context.window.DaymarkMigration.notes({...backup,notes:[note,note]}));assert.throws(()=>context.window.DaymarkMigration.notes({...backup,notes:[{...note,date:'2026-02-30'}]}));
console.log('Passed: reviewed rules, self-exclusion, all six user-entered xun, three-pillar input, and Calendar182 conversion.');

for(const [group,target] of [['申子辰','午'],['亥卯未','酉'],['寅午戌','子'],['巳酉丑','卯']])for(const branch of group){
 for(const source of ['year','day']){
  const input=birth();input[source]='甲'+branch;
  assert(!api.matches(input).some(row=>row.id==='zaisha'&&row.source===source));
  input.month='乙'+target;
  assert(api.matches(input).some(row=>row.id==='zaisha'&&row.source===source&&row.scope==='month'&&row.target===target));
  assert(api.derive(input).some(row=>row.id==='zaisha'&&row.source===source&&row.target===target));
 }
}
for(const day of ['甲辰','乙巳','丙申','丁亥','戊戌','己丑','庚辰','辛巳','壬申','癸亥']){
 assert(api.matches(birth('','',day)).some(row=>row.id==='shie'&&row.scope==='day'));
 assert(!api.matches(birth(day,day,'甲子',day)).some(row=>row.id==='shie'));
}
console.log('Passed: all Disaster Sha source groups and other-pillar matching; all ten Ten Defeats day pillars and non-day exclusions.');
