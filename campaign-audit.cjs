// node campaign-audit.cjs [game-source-directory] [--count 32] [--start 1]
// Run once per revision in separate Node processes. No combat state is injected.
'use strict';
const path=require('node:path');
const {parseArgs}=require('node:util');
const {values,positionals}=parseArgs({allowPositionals:true,options:{
  count:{type:'string',default:'32'},start:{type:'string',default:'1'},
  variants:{type:'boolean'},json:{type:'boolean'}
}});
const root=path.resolve(positionals[0]||__dirname);
const play=require(path.join(root,'validate-campaign.cjs'));
const version=require(path.join(root,'package.json')).version;
const start=Number(values.start),count=Number(values.count);
if(![start,count].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Pass positive integer seeds and counts');
const runs=[],tiers=[4,7,11,14,16];
const alarms=[];
const emit=WG.Sim.prototype.emit;
WG.Sim.prototype.emit=function(type,event){
  if(type==='alarm')alarms[event.side]=this.time;
  return emit.call(this,type,event);
};
for(let i=0;i<(values.variants?WG.CAUSES.length:count);i++){
  alarms.length=0;
  const seed=values.variants?41+i:start+i,operation=seed%2?'nuke':'emp';
  const cause=values.variants?WG.CAUSES[i].id:'goose';
  const {sim,summary,loads}=play({seed,cause,operation,period:35});
  const loser=sim.phase==='over'&&sim.winner>=0?1-sim.winner:null;
  const record={...summary,cause,outcome:loser!=null?['eastFell','westFell'][loser]:sim.phase==='over'?'bankrupt':'complete',
    lastAlarmSeconds:loser!=null&&alarms[loser]!=null?+(sim.time-alarms[loser]).toFixed(2):null,
    laser:loads.has('Laser Rifles'),rail:loads.has('Rail Rifles'),ac130:loads.has('AC-130 Gunship')};
  runs.push(record);
  if(!values.json)console.log(JSON.stringify(record));
}
const total=predicate=>runs.filter(predicate).length;
const days=runs.map(r=>r.days).sort((a,b)=>a-b),mid=days.length/2;
const summary={version,campaigns:runs.length,medianCompletedDays:(days[Math.floor(mid)]+days[Math.ceil(mid)-1])/2,
  reached:Object.fromEntries(tiers.map(day=>[day,total(r=>r.days>=day-1)])),
  completed16:total(r=>r.days>=16),catalog:total(r=>r.cargoTypes===51),
  delivered:Object.fromEntries(['laser','rail','ac130'].map(k=>[k,total(r=>r[k])]))};
console.log(JSON.stringify(values.json?{summary,runs}:summary));
