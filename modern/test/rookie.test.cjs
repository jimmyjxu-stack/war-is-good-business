'use strict';
// Help for a player's first campaigns. It must never reach the daily operation, a seeded run or the default Sim.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
for(const file of ['engine','sim','tech','meta','traffic','roster','campaign'])require('../'+file+'.js');
const {TUNE:T,Meta,Campaign}=WG,{DAY,BREACH,LIFT,ROUT}=T.ROOKIE;
// A plain simulation, or one prepared for a new player.
const Sim=function(seed,cause,options){const s=new WG.Sim(seed,cause);return options?Campaign.prepare(s,{offers:false,...options}):s};
const memory=()=>{const m=new Map();return {get:(k,d)=>m.has(k)?JSON.parse(m.get(k)):d,set:(k,v)=>void m.set(k,JSON.stringify(v)),remove:k=>m.delete(k)}};

// The same clicks for every rule set: one side only, every four seconds.
function oneSided(sim,days){
  const trail=[];
  for(let tick=0;sim.phase!=='over'&&sim.day<=days;tick++){
    if(sim.phase==='dawn'){sim.nextDay();continue}
    if(tick%80===0)sim.send(0,0);
    sim.step(T.STEP);
    if(tick%100===0)trail.push([sim.lead,sim.purse,sim.men.length,sim.k[0].gate,sim.k[1].gate]);
  }
  return {trail,day:sim.day,over:sim.phase==='over',events:sim.drain()};
}

test('a plain simulation, and one prepared without help, play exactly as before',()=>{
  const plain=oneSided(new WG.Sim(7),3);
  assert.equal(new WG.Sim(7).sheltered(),false);
  for(const options of [{},{rookie:false}]){
    const sim=Sim(7,'goose',options);
    assert.equal(sim.sheltered(),false);
    assert.deepEqual(oneSided(sim,3),plain);
  }
});
test('riflemen breach an HQ at half speed through day 4 only',()=>{
  const damage=(day,options)=>{
    const s=Sim(3,'goose',options);s.day=day;s.time=100;
    const k=s.k[0],before=k.gate;
    s.breach(k,1e3);
    return before-k.gate;
  };
  for(const day of [1,DAY]){
    assert.equal(damage(day),T.BREACH_RATE);
    assert.equal(damage(day,{rookie:true}),T.BREACH_RATE*BREACH);
  }
  for(const day of [DAY+1,12])assert.equal(damage(day,{rookie:true}),damage(day));
});
test('the one reprieve brings an airlift and drives the attackers back',()=>{
  for(const day of [1,DAY])for(const side of [0,1]){
    const s=Sim(86,'goose',{rookie:true});s.day=day;
    const k=s.k[side],queue=k.queue;
    k.gate=0;s.step(T.STEP);
    assert.equal(s.phase,'war');
    assert(k.queue>queue+T.SQUAD+LIFT-1); // The first recruits leave within the same step.
    assert.equal(s.k[1-side].rout,ROUT);
    assert.equal(k.hardware.evac.kind,'airlift');
    assert.deepEqual(s.drain().filter(e=>e.type==='reprieve').map(e=>[e.side,e.seconds,e.airlift]),[[side,T.REPRIEVE,true]]);
    while(s.reprieve)s.step(T.STEP);
    k.gate=0;s.step(T.STEP);
    assert.equal(s.phase,'over');
  }
  const late=Sim(86,'goose',{rookie:true});late.day=DAY+1;
  late.k[0].gate=0;late.step(T.STEP);
  assert.equal(late.phase,'over');
  const usual=Sim(86);
  usual.k[0].gate=0;usual.step(T.STEP);
  assert.equal(usual.k[1].rout,0);
  assert.equal(usual.drain().find(e=>e.type==='reprieve').airlift,false);
});
test('feeding one side still loses a first campaign, a day later and with more warning',()=>{
  for(const seed of [1,2,3]){
    const lose=options=>{
      const sim=Sim(seed,'goose',options);let alarm=null,fall=null;
      const emit=sim.emit;
      sim.emit=function(type,event){if(type==='alarm')alarm??=this.time;if(type==='fall')fall=this.time;return emit.call(this,type,event)};
      const {day,over}=oneSided(sim,5);
      assert(over);
      return {day,notice:fall-alarm};
    };
    const usual=lose(),rookie=lose({rookie:true});
    assert.equal(usual.day,2);
    assert.equal(rookie.day,3);
    assert(rookie.notice>usual.notice+15);
  }
});
test('help ends after four campaigns, on reaching day 6, or for a returning player',()=>{
  const fresh=()=>Meta.create(memory(),WG.CAUSES),play=(meta,days)=>{meta.begin();meta.finish({profit:10,days,cause:'goose'})};
  const meta=fresh();
  assert.equal(meta.rookie(),true);
  assert.equal(meta.rookie(5000),false,'a best profit from before the record existed');
  play(meta,2);assert.equal(meta.rookie(5000),true,'the record has started');
  play(meta,3);play(meta,1);assert.equal(meta.rookie(),true);
  play(meta,2);assert.equal(meta.rookie(),false);
  const quick=fresh();
  play(quick,6);
  assert.equal(quick.rookie(),false);
});
test('reaching day 6 ends the help even if the page closes first',()=>{
  const meta=Meta.create(memory());
  meta.begin();
  assert.equal(meta.rookie(),true);
  meta.reach(5);
  assert.equal(meta.rookie(),true);
  meta.reach(6);
  assert.equal(meta.rookie(),false);
  // A later short campaign does not bring it back, and the record is untouched.
  meta.begin();meta.reach(2);
  assert.equal(meta.rookie(),false);
  assert.equal(meta.career().longest,0);
});
