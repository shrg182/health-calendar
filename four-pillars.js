// Reviewed Calendar182 four-pillar rules. See docs/four-pillar-shensha.md.
(()=>{
const stems=[...'甲乙丙丁戊己庚辛壬癸'],branches=[...'子丑寅卯辰巳午未申酉戌亥'],birthScopes=['year','month','day','hour'];
const targetsFor=()=>['丙子','丁丑','戊寅','辛卯','壬辰','癸巳','丙午','丁未','戊申','辛酉','壬戌','癸亥'];
const tenDefeats=['甲辰','乙巳','丙申','丁亥','戊戌','己丑','庚辰','辛巳','壬申','癸亥'];
const xunNames=['甲子','甲戌','甲申','甲午','甲辰','甲寅']
const reviewedIds =['tiande','yuede','tianyi','lushen','wenchang','huagai','jiangxing','yima','jinyu','tianyi-medical','yangren','kongwang','taohua','yinyang','tianluodiwang','jiesha','zaisha','shie']
// Follow the reviewed definition list; additional and custom items come last.
const displayOrder=Object.freeze([...reviewedIds,'custom1','custom2','custom3']);
const stemTables ={
 tianyi:['丑未','子申','亥酉','亥酉','丑未','子申','寅午','寅午','卯巳','卯巳'],
 lushen:[...'寅卯巳午巳午申酉亥子'],wenchang:[...'巳午申酉申酉亥子寅卯'],
 jinyu:[...'辰巳未申未申戌亥丑寅'],yangren:[...'卯寅午巳午巳酉申子亥'],
}
// Groups correspond to 申子辰, 寅午戌, 巳酉丑, 亥卯未.
const branchTables ={huagai:[...'辰戌丑未'],jiangxing:[...'子午酉卯'],yima:[...'寅申亥巳'],taohua:[...'酉卯午子'],jiesha:[...'巳亥寅申'],zaisha:[...'午子卯酉']}
function fourPillarMatches(birth ,xun='',collect) {
 const result =[]
 function add(id ,source ,targets ,other=false){
 if(collect)for(const target of targets)collect.push({id,source,target});
 for(const target of targets)for(const scope of birthScopes){
 if(other&&scope===source)continue
 const pillar=birth[scope]
 if(pillar&&pillar[stems.includes(target)?0:1]===target)result.push({id,source,target,scope})
 }
 }
 for(const [key,table] of Object.entries(stemTables)){
 const id=key
 for(const source of (id==='tianyi'||id==='wenchang'?['year','day']:['day']) ){
 const index=stems.indexOf(birth[source][0]);if(index>=0)add(id,source,table[index])
 }
 }
 const month=branches.indexOf(birth.month[1])
 if(month>=0){
 add('tiande','month',[...'巳庚丁申壬辛亥甲癸寅丙乙'][month])
 const group=['申子辰','寅午戌','巳酉丑','亥卯未'].findIndex(g=>g.includes(branches[month]))
 add('yuede','month',[...'壬丙庚甲'][group])
 add('tianyi-medical','month',branches[(month+11)%12])
 }
 for(const source of ['year','day'] ){
 const branch=birth[source][1]
 if(!branch)continue
 const group=['申子辰','寅午戌','巳酉丑','亥卯未'].findIndex(g=>g.includes(branch))
 if(group>=0)for(const [id,table] of Object.entries(branchTables))add(id ,source,table[group],true)
 const target ={辰:'巳',巳:'辰',戌:'亥',亥:'戌'}
 if(target[branch])add('tianluodiwang',source,target[branch],true)
 }
 const index=xunNames.findIndex(name=>name===xun)
 if(index>=0)add('kongwang','xun',['戌亥','申酉','午未','辰巳','寅卯','子丑'][index])
 if(tenDefeats.includes(birth.day))result.push({id:'shie',source:'day',target:birth.day,scope:'day'})
 if(targetsFor('yinyang').includes(birth.day))result.push({id:'yinyang',source:'day',target:birth.day,scope:'day'})
 return result
}
window.DaymarkFourPillars={displayOrder,stems,branches,yangrenTargets:stemTables.yangren,birthScopes,xunNames,reviewedIds,matches:fourPillarMatches,derive(birth,xun){const rows=[];fourPillarMatches(birth,xun,rows);return rows;}};
})();
(() => {
 const api=window.DaymarkFourPillars;
 api.validateProfile = raw => {
 if(raw===undefined)return undefined;
 if(!raw || typeof raw!=='object' || !raw.birth || typeof raw.birth!=='object')throw Error('Invalid four-pillar input.');
 const birth={};
 for(const scope of api.birthScopes){const value=raw.birth[scope];if(typeof value!=='string'||(value!==''&&(value.length!==2||!api.stems.includes(value[0])||!api.branches.includes(value[1]))))throw Error('Choose both a stem and a branch for each entered pillar, or leave both blank.');birth[scope]=value;}
 if(typeof raw.xun!=='string'||(raw.xun!==''&&!api.xunNames.includes(raw.xun)))throw Error('Choose a valid 旬.');
 return {birth,xun:raw.xun};
 };
 api.blank=()=>({birth:{year:'',month:'',day:'',hour:''},xun:''});
})();

// Natal and temporal counts for one day-stem Sheep Blade relationship.
(() => {
 const api=window.DaymarkFourPillars;
 api.yangrenCounts=(birth,temporal={},relationshipStem)=>{
  const dayStem=birth?.day?.[0],source=relationshipStem||dayStem,index=api.stems.indexOf(source),target=index<0?null:api.yangrenTargets[index];
  const complete=pillar=>typeof pillar==='string'&&api.stems.includes(pillar[0])&&api.branches.includes(pillar[1]);
  const natalMissing=api.birthScopes.filter(scope=>!complete(birth?.[scope]));
  const temporalMissing=api.birthScopes.filter(scope=>!complete(temporal[scope]));
  const base={source:source||null,target,natalMissing,temporalMissing,natalMatches:[],temporalMatches:[]};
  if(!api.stems.includes(dayStem)||index<0)return {...base,status:'not-evaluated',classification:'uncertain',natal:null,temporal:null,total:null};
  if(dayStem!==source)return {...base,status:'inactive',classification:'inapplicable',natal:0,temporal:0,total:0};
  const natalMatches=api.birthScopes.filter(scope=>birth?.[scope]?.[1]===target).map(scope=>({scope,pillar:birth[scope]}));
  const temporalMatches=api.birthScopes.filter(scope=>temporal[scope]?.[1]===target).map(scope=>({scope,pillar:temporal[scope]}));
  return {...base,status:'evaluated',classification:natalMatches.length?'ming':natalMissing.length?'uncertain':'yun',natalMatches,temporalMatches,natal:natalMatches.length,temporal:temporalMatches.length,total:natalMatches.length+temporalMatches.length};
 };
})();
