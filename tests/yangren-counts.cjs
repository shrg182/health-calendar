const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../four-pillars.js'),'utf8'),context);const api=context.window.DaymarkFourPillars;
const birth=(year='乙子',month='丙丑',day='甲寅',hour='丁辰')=>({year,month,day,hour});
const time=(year='乙子',month='丙丑',day='丁辰',hour='戊卯')=>({year,month,day,hour});
const count=(b,t,stem)=>api.yangrenCounts(b,t,stem);
let r=count(birth('乙卯'),time());assert.equal(r.natal,1);assert.equal(r.temporal,1);assert.equal(r.total,2);
r=count(birth(),time());assert.equal(r.natal,0);assert.equal(r.temporal,1);assert.equal(r.total,1);
r=count(birth('甲卯','丙卯','乙卯','丁卯'),time('己卯','庚卯','辛卯','壬卯'),'甲');assert.equal(r.status,'inactive');assert.equal(r.total,0);
r=count(birth('乙卯','丙卯','甲卯','丁卯'),time('己卯','庚卯','辛卯','壬卯'));assert.equal(r.natal,4);assert.equal(r.temporal,4);assert.equal(r.total,8);
r=count(birth('乙卯'),time('己卯','庚卯','辛卯','壬卯'));assert.equal(r.total,5);
r=count(birth('乙卯','丙丑','甲寅',''),time());assert.equal(r.natal,1);assert.deepEqual([...r.natalMissing],['hour']);assert.equal(r.total,2);
r=count(birth('甲卯','丙丑','','丁卯'),time(),'甲');assert.equal(r.status,'not-evaluated');assert.equal(r.total,null);
for(let i=0;i<10;i++){const target=api.yangrenTargets[i];r=count(birth('乙'+target,'丙丑',api.stems[i]+target,'丁辰'),time('己'+target,'庚'+target,'辛'+target,'壬'+target));assert.equal(r.target,target);assert.equal(r.temporal,4);assert.equal(r.natalMatches.length,r.natal);assert(r.natal>=2);}
r=count(birth('甲卯','丙卯','乙子','丁卯'),time('己卯','庚卯','辛卯','壬卯'));assert.equal(r.target,'寅');assert.equal(r.natal,0);assert.equal(r.temporal,0);assert.equal(r.total,0);
console.log('Passed: 羊刃 cases 1–3, 1+1=2, 1+4=5, 4+4=8, repeated branch positions, all ten reviewed stem targets, missing-hour lower bounds, unknown day stem, and anchor gating.');
// 庚 → 酉: setting classification is separate from actual temporal occurrence.
let geng={year:'甲子',month:'乙丑',day:'庚午',hour:'丁未'};
r=count(geng,{year:'戊子',month:'己丑',day:'壬辰',hour:'癸巳'});assert.equal(r.classification,'yun');assert.equal(r.temporal,0);assert.equal(r.total,0);
r=count(geng,{year:'戊子',month:'己丑',day:'壬辰',hour:'癸酉'});assert.equal(r.classification,'yun');assert.equal(r.temporal,1);assert.equal(r.total,1);
r=count({...geng,year:'甲酉'},{});assert.equal(r.classification,'ming');assert.equal(r.natal,1);
r=count({...geng,hour:''},{});assert.equal(r.classification,'uncertain');
r=count({...geng,year:'甲酉',hour:''},{});assert.equal(r.classification,'ming');
console.log('Passed: 庚→酉 setting is 运 without natal 酉, 命 with a natal 酉, and uncertain when no match is found in incomplete natal inputs.');
