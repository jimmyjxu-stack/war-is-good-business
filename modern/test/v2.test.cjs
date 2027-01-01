'use strict';
// Version 2 rules: the early reprieve, new forecasts and scenarios, and the local service record.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
for(const file of ['engine','sim','tech','meta','traffic','roster'])require('../'+file+'.js');
const {TUNE:T,Sim,Meta}=WG;
const memory=()=>{const m=new Map();return {get:(k,d)=>m.has(k)?JSON.parse(m.get(k)):d,set:(k,v)=>void m.set(k,JSON.stringify(v)),remove:k=>m.delete(k),m}};
const day=n=>Date.UTC(2027,0,n,12);
// Prices are rounded once from the raw figure, so compare ratios within a rounding step.
const near=(actual,base,ratio)=>assert(Math.abs(actual-base*ratio)<=.5+ratio*.5,actual+' is not '+ratio+' × '+base);

test('the first HQ to collapse in days 1 to 3 holds once, then falls as usual',()=>{
  for(const d of [1,2,3]){
    const s=new Sim(86);s.day=d;
    const queue=s.k[0].queue;
    s.k[0].gate=0;s.step(T.STEP);
    assert.equal(s.phase,'war');
    assert.equal(s.k[0].gate,s.k[0].gateMax*T.REPRIEVE_HP);
    assert.equal(s.k[0].queue>=queue+T.SQUAD-1,true);
    const events=s.drain().filter(e=>e.type==='reprieve');
    assert.deepEqual(events.map(e=>[e.side,e.seconds]),[[0,T.REPRIEVE]]);
    // Nothing can finish it during the hold.
    for(let i=0;i<(T.REPRIEVE-1)/T.STEP;i++){s.k[0].gate=0;s.step(T.STEP);assert.equal(s.phase,'war')}
    for(let i=0;i<2/T.STEP&&s.reprieve;i++)s.step(T.STEP);
    assert.equal(s.reprieve,null);
    // The second collapse is final, for either side.
    s.k[1].gate=0;s.step(T.STEP);
    assert.equal(s.phase,'over');assert.equal(s.winner,0);
    assert.equal(s.drain().filter(e=>e.type==='reprieve').length,0);
  }
});
test('from day 4 an HQ falls at once',()=>{
  const s=new Sim(86);s.day=4;
  s.k[1].gate=0;s.step(T.STEP);
  assert.equal(s.phase,'over');assert.equal(s.winner,0);assert.equal(s.reprieved,undefined);
});
test('new forecasts change exactly the price they describe',()=>{
  const find=id=>WG.CONDITIONS.find(c=>c.id===id);
  const s=new Sim(89);s.day=8;
  const costs=[0,1,2,3].map(i=>s.cost(i));
  s.cond=find('sanctions');
  const taxed=[0,1,2,3].map(i=>s.cost(i));
  assert.deepEqual([taxed[0],taxed[2]],[costs[0],costs[2]]);
  near(taxed[1],costs[1],1.25);near(taxed[3],costs[3],1.25);
  s.cond=null;s.want={side:0,good:1,t:9,max:18};
  const usual=s.price(0,1),other=s.price(1,1);
  s.cond=find('bonus');
  near(s.price(0,1),usual,2.2/T.WANT);
  assert.equal(s.price(1,1),other);
  s.cond=null;s.want=null;s.phase='dawn';s.purse=1e6;s.k[0].threats.dome=true;
  const plain=s.baseQuote(0,'dome');
  s.cond=find('fair');
  const fair=s.baseQuote(0,'dome');
  assert.equal(fair.cost,plain.cost);
  near(fair.gain,plain.gain,1.3);
  for(const id of ['fair','bonus','draft','sanctions']){const c=find(id);assert(c.name&&c.text&&c.brief)}
});
test('Mobilization speeds recruiting by 30% on both sides',()=>{
  const recruit=cond=>{
    const s=new Sim(3);s.day=5;s.cond=cond;const k=s.k[0];k.queue=0;k.acc=0;
    s.kingdom(k,T.STEP);return k.acc;
  };
  const base=recruit(null),fast=recruit(WG.CONDITIONS.find(c=>c.id==='draft'));
  assert(base>0);
  assert(Math.abs(fast/base-1.3)<1e-9);
});
test('after the last technology day there is a forecast every night',()=>{
  const s=new Sim(5);s.day=WG.lastTechDay;
  for(let i=0;i<12;i++){s.phase='war';s.tomorrow=null;s.dawn();assert(s.tomorrow);s.phase='dawn';s.nextDay()}
});
test('unlockable scenarios start as described and stay out of the rotation until earned',()=>{
  const base=new Sim(1,'goose');
  const crew=new Sim(1,'skeleton'),chest=new Sim(1,'chest'),levy=new Sim(1,'levy'),fog=new Sim(1,'fog');
  assert.equal(crew.wagons.length,base.wagons.length-1);
  assert.equal(chest.purse,200);assert.equal(base.purse,T.PURSE);
  assert.equal(levy.k[0].gateMax,T.GATE*1.2);
  assert.equal(fog.orders,3);
  near(fog.cost(0),base.cost(0),1.08);
  const meta=Meta.create(memory(),WG.CAUSES);
  assert.deepEqual(meta.available(),WG.CAUSES.slice(0,8).map(c=>c.id));
  assert.equal(meta.available()[0],'goose');
  assert.deepEqual(meta.available(4),[...WG.CAUSES.slice(0,8).map(c=>c.id),'skeleton']);
  assert.equal(meta.available(100).length,WG.CAUSES.length);
  for(const u of Meta.UNLOCKS)assert(WG.CAUSES.some(c=>c.id===u.id));
});
test('the service record ranks campaigns, counts days and reports each unlock once',()=>{
  const store=memory(),meta=Meta.create(store,WG.CAUSES);
  assert.deepEqual(meta.begin(day(1)),{run:1,playDays:1});
  let r=meta.finish({profit:500,days:7,cause:'goose'},day(1));
  assert.equal(r.place,1);assert.equal(r.recordDays,true);assert.deepEqual(r.unlocked,['skeleton']);
  assert.deepEqual(r.next,{id:'chest',days:12,left:5});
  assert.deepEqual(meta.begin(day(1)),{run:2,playDays:1});
  r=meta.finish({profit:900,days:6,cause:'tower'},day(1));
  assert.equal(r.place,1);assert.equal(r.recordDays,false);assert.deepEqual(r.unlocked,['chest']);
  assert.deepEqual(meta.begin(day(3)),{run:3,playDays:2});
  r=meta.finish({profit:100,days:1,cause:'goose'},day(3));
  assert.equal(r.place,3);assert.deepEqual(r.unlocked,[]);
  assert.deepEqual(meta.records().map(x=>x.profit),[900,500,100]);
  for(let i=0;i<12;i++)meta.finish({profit:1000+i,days:1,cause:'goose'},day(4));
  assert.equal(meta.records().length,10);
  assert.equal(meta.finish({profit:-50,days:1,cause:'goose'},day(4)).place,0);
  assert.equal(meta.career().longest,7);
  // Damaged storage reads as an empty record.
  store.set('records','nonsense');store.set('career',{days:'x'});
  assert.deepEqual(meta.records(),[]);assert.equal(meta.career().days,0);
});
test('the daily operation is the same for everyone and keeps a best and a streak',()=>{
  const a=Meta.create(memory(),WG.CAUSES),b=Meta.create(memory(),WG.CAUSES);
  const one=a.today(day(5));
  assert.deepEqual([one.key,one.seed,one.cause],[b.today(day(5)).key,b.today(day(5)).seed,b.today(day(5)).cause]);
  assert.equal(one.key,'2027-01-05');
  assert(a.available().includes(one.cause));
  assert.notEqual(a.today(day(6)).seed,one.seed);
  assert.equal(new Sim(one.seed,one.cause).cause.id,one.cause);
  assert.deepEqual([one.best,one.tries,one.streak],[null,0,0]);
  let r=a.finish({profit:300,days:4,cause:one.cause,daily:true},day(5));
  assert.deepEqual([r.dailyBest,r.streak],[true,1]);
  r=a.finish({profit:200,days:3,cause:one.cause,daily:true},day(5));
  assert.deepEqual([r.dailyBest,r.streak],[false,1]);
  assert.deepEqual([a.today(day(5)).best,a.today(day(5)).tries],[300,2]);
  r=a.finish({profit:50,days:2,cause:'goose',daily:true},day(6));
  assert.deepEqual([r.dailyBest,r.streak],[true,2]);
  assert.equal(a.today(day(7)).streak,2);
  assert.equal(a.today(day(8)).streak,0);
  assert.equal(a.finish({profit:50,days:2,cause:'goose',daily:true},day(9)).streak,1);
  // Ordinary campaigns never touch the daily record.
  const before=JSON.stringify(a.today(day(9)));
  a.finish({profit:9999,days:9,cause:'goose'},day(9));
  assert.equal(JSON.stringify(a.today(day(9))),before);
});
test('the start event carries only small counters and a known scenario',()=>{
  const script=fs.readFileSync(path.resolve(__dirname,'../analytics.js'),'utf8');
  const events=[];
  const mock={location:new URL('https://jimmyjxu-stack.github.io/war-is-good-business/'),navigator:{},crypto,performance:{now:()=>0},Date,
    WG:{TUNE:{DAY:45},UPGRADES:[],DEFENSES:[],CAUSES:[{id:'goose'}]},matchMedia:()=>({matches:false}),AbortController,URLSearchParams,setTimeout,clearTimeout,
    document:{hidden:false},addEventListener(){},Octant:{store:()=>({get:(k,d)=>d,set(){},remove(){}})},
    async fetch(url,opts){events.push(JSON.parse(opts.body).batch[0]);return {ok:true,status:200,headers:new Headers(),json:async()=>({results:{}})}}};
  vm.runInNewContext(script.replace('/*PLAY_STATS*/null',JSON.stringify({region:'us',token:'phc_mockAnalyticsGameOnlyFakeKey',build:'0.0.0'})),mock);
  mock.WG.stats.start({run_n:4,play_days:2,daily:true,scenario:'goose',visitor:'abc'});
  mock.WG.stats.start({run_n:5000,play_days:-1,daily:'yes',scenario:'<script>'});
  const [first,second]=events.filter(e=>e.event==='wgb_start').map(e=>e.properties);
  assert.deepEqual([first.run_n,first.play_days,first.daily,first.scenario,first.visitor],[4,2,true,'goose',undefined]);
  assert.deepEqual([second.run_n,second.play_days,second.daily,second.scenario],[999,undefined,undefined,undefined]);
  assert.notEqual(events[1].distinct_id,events[2].distinct_id);
});
