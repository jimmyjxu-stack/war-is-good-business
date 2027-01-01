'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../engine.js');
require('../sim.js');
require('../tech.js');
require('../traffic.js');
require('../roster.js');
const {Sim,TUNE:T}=globalThis.WG;

function start(day=1, seed=86) {
  const sim=new Sim(seed);
  while(sim.day<day){sim.dawn();sim.nextDay()}
  sim.drain();
  return sim;
}
function steps(sim,count){for(let i=0;i<count;i++)sim.step(T.STEP)}
function deliver(sim,side,slot,day=sim.day){
  sim.deliver({load:sim.item(slot,day),side,good:slot,cost:sim.cost(slot),price:sim.price(side,slot)});
}
function sendAndWait(sim,side,slot){
  const truck=sim.idle();
  assert.ok(sim.send(side,slot));
  for(let i=0;i<200&&truck.state==='out';i++)sim.step(T.STEP);
  assert.equal(truck.state,'back');
  return truck;
}
test('four lanes, exact sixteen-day catalog, stable final tier and early-access scenario',()=>{
  const table=[
    ['Rations','Automatic Rifles',null,null],
    ['Rations','Automatic Rifles','Passive Exoskeletons',null],
    ['Medical Supplies','Machine Guns','Passive Exoskeletons','Mortars'],
    ['Medical Supplies','Armor-Piercing Rounds','Powered Exoskeletons','Heavy Mortars'],
    ['Field Hospitals','Advanced Rifles','Armored Exoskeletons','Howitzers'],
    ['Medical Evacuation','Smart Optics','Combat Exoskeletons','M142 HIMARS'],
    ['Airlift Reinforcements','Smart Ammunition','Heavy Exoskeletons','Drone Swarm'],
    ['Automated Logistics','Combat Drones','Adaptive Exoskeletons','Advanced Drone Swarm'],
    ['Robotic Medics','Drone Swarms','Advanced Combat Suits','Attack Helicopters'],
    ['Autonomous Reinforcements','Autonomous Weapons','Next-Gen Exoskeletons','Advanced Air Support'],
    ['Decon Rovers','Laser Rifles','Sentry Rover','Hunter Drones'],
    ['Decon Rovers','Laser Rifles','Gun Dog','Drone Carrier'],
    ['Repair Swarm','Arc Rifles','Robot Gunner','Saturation Swarm'],
    ['Repair Swarm','Rail Rifles','Siege Exosuit','Cloaked Quad Gunship'],
    ['Mobile Foundry','Rail Rifles','Siege Exosuit','Rolling Swarm'],
    ['Mobile Foundry','Heavy Railguns','Tracked Escort','AC-130 Gunship']
  ];
  const sim=start();
  assert.equal(sim.purse,130);
  assert.equal(sim.wagons.length,3);
  assert.deepEqual(WG.SIDES.map(s=>s.name),['Eastern Coalition','Western Alliance']);
  assert.equal(sim.send(0,3),false);
  for(let i=0;i<=table.length;i++){
    const expected=table[Math.min(i,table.length-1)];
    for(const [slot,name] of expected.entries()){
      const item=sim.item(slot);
      assert.equal(sim.unlocked(slot)?item.name:null,name);
      assert(Object.isFrozen(item));
      assert.equal(item.slot,slot);
      assert(item.detail&&item.label&&item.art&&item.blurb&&item.n>0);
      assert.equal(item.electronic,sim.day>=[6,6,4,6][slot]);
    }
    assert.equal(sim.k[0].ciws.level,0,'calendar progression never supplies a free gun');
    sim.dawn();sim.nextDay();
  }
  const early=new Sim(9,'thunder');
  assert(early.unlocked(2)&&early.unlocked(3));
  assert.equal(early.item(3).name,'Mortars');
});
test('truck quote and cargo stay locked over dawn, including first electronic delivery',()=>{
  for(const [day,slot] of [[2,1],[3,2],[5,3],[6,3],[7,3],[9,3]]){
    const sim=start(day);
    sim.purse=2000;sim.clock=T.DAY-.2;
    const load=sim.item(slot),cost=sim.cost(slot),price=sim.price(0,slot);
    assert(sim.send(0,slot));
    steps(sim,4);
    assert.equal(sim.phase,'dawn');
    const truck=sim.wagons[0],distance=truck.trip.at;
    const before=sim.time;
    steps(sim,100);
    assert.equal(sim.time,before);assert.equal(truck.trip.at,distance);
    assert.equal(sim.send(1,slot),false);
    assert.equal(sim.k[0].dependency,0);
    sim.nextDay();
    assert.notEqual(sim.item(slot),load);
    steps(sim,100);
    const events=sim.drain();
    const dispatch=events.find(e=>e.type==='dispatch'),sale=events.find(e=>e.type==='sale');
    assert.equal(dispatch.load,load);assert.equal(sale.load,load);
    assert.equal(sale.price,price);assert.equal(sale.gain,price-cost);
    assert.equal(sim.purse,2000+price-cost);
    assert.equal(sim.k[0].dependency,load.electronic?25:0);
    assert.equal(sim.k[1].dependency,0);
  }
});
test('only a completed electronic delivery enables the corresponding side',()=>{
  const sim=start(4);
  assert.equal(sim.brick(0),false);
  sim.purse=1200;
  sendAndWait(sim,1,1);
  assert.equal(sim.k[1].dependency,0);
  assert(sim.send(0,2));
  assert.equal(sim.brick(0),false);
  steps(sim,100);
  assert.equal(sim.k[0].dependency,25);
  assert.equal(sim.k[1].dependency,0);
  assert.equal(sim.brick(1),false);
  const unaffected=sim.price(1,1),base=sim.price(0,1);
  assert(sim.brick(0));
  assert.equal(sim.price(1,1),unaffected);
  assert(Math.abs(sim.price(0,1)-.75*base)<1);
  assert.equal(sim.k[0].dependency,0);
  assert.equal(sim.k[0].penalty,.25);
  deliver(sim,1,2);
  assert.equal(sim.brick(1),false);
  steps(sim,100);
  assert.equal(sim.k[0].freeze,0);
  assert.equal(sim.brick(1),false);
  sim.dawn();sim.nextDay();
  assert.equal(sim.k[0].penalty,0);
  assert.equal(sim.brick(0),false);
  assert(sim.brick(1));
});
test('all four shutdown levels stop the correct systems for exact active durations',()=>{
  for(const tier of [1,2,3,4]){
    const sim=start(6),[a,b]=sim.k;
    for(const k of sim.k)sim.fitDefense(k,"ciws");
    for(let i=0;i<tier;i++)deliver(sim,0,2);
    deliver(sim,1,2);
    a.acc=b.acc=T.SQUAD;
    a.air.evac=b.air.evac=7;
    for(const k of sim.k){
      sim.stock(k,sim.item(3),3);
      const x=k.i?30:-30;
      k.ram={s:k.i,x,px:x,z:-1,hp:900,max:900,hit:9,ph:0};
    }
    const seconds=[0,5,8,10,15][tier];
    assert.deepEqual(sim.brickInfo(0),{tier,seconds});
    const u=sim.men.find(m=>m.s===0),v=sim.men.find(m=>m.s===1);
    const x=u.x,y=v.x;
    const nearA=sim.men[4],nearB=sim.men[52];
    Object.assign(nearA,{x:-1,z:0,tgt:nearB,cd:0,look:1});
    Object.assign(nearB,{x:1,z:0,tgt:nearA,cd:0,look:1});
    assert(sim.brick(0));
    assert.equal(a.dependency,Math.max(0,25*tier-50));
    assert.equal(b.dependency,25);
    assert.equal(a.freeze,seconds);
    steps(sim,1);
    assert.equal(sim.offline(0),true);
    assert.equal(sim.offline(1),false);
    assert.equal(a.ciws.fire,9);assert(b.ciws.fire>9);
    assert.equal(a.ram.x===-30,tier>=2);assert(b.ram.x<30);
    assert.equal(a.air.evac===7,tier>=2);assert(b.air.evac<7);
    assert.equal(a.powder===3,tier>=2);assert.equal(b.powder,2);
    assert.equal(u.x===x,tier>=3);assert.notEqual(v.x,y);
    assert.equal(a.alive===48,tier>=4);assert.equal(b.alive,54);
    const events=sim.drain();
    assert.equal(events.some(e=>e.type==='volley'&&e.side===0),tier<4);
    assert(events.some(e=>e.type==='volley'&&e.side===1));
    assert(events.some(e=>e.type==='brick'&&e.tier===tier&&e.seconds===seconds&&e.side===0));
    steps(sim,seconds/T.STEP-2);
    assert(sim.offline(0));
    steps(sim,1);
    assert(!sim.offline(0));
    assert.equal(sim.drain().filter(e=>e.type==='restored'&&e.side===0).length,1);
    assert.equal(a.brickTier,0);
    assert.equal(a.penalty,.25);
  }
});
test('dawn suspends a running shutdown and prevents overlapping cuts on the next day',()=>{
  const sim=start(6);
  for(let j=0;j<5;j++)deliver(sim,0,1);
  deliver(sim,1,2);
  assert.equal(sim.k[0].dependency,100);
  sim.clock=T.DAY-1;
  assert(sim.brick(0));
  steps(sim,20);
  assert.equal(sim.phase,'dawn');
  const remaining=sim.k[0].freeze;
  assert(Math.abs(remaining-14)<1e-6);
  steps(sim,40);assert.equal(sim.k[0].freeze,remaining);
  sim.nextDay();assert.equal(sim.usedBrick,false);
  assert.equal(sim.brick(1),false);
  steps(sim,280);
  assert(sim.brick(1));
});
test('medical support restores wounds, armor raises HP, AP fire counters armor and electronics lose their bonus',()=>{
  const sim=start(4);
  const ally=sim.men[0],enemy=sim.men[48];
  ally.hp=18;
  deliver(sim,0,0);
  assert.equal(ally.hp,28);
  sim.equip(ally,2,4);
  assert(ally.hp>28);
  sim.equip(ally,1,4);
  const normal=sim.weaponPower(ally,enemy);
  sim.equip(enemy,2,2);
  assert(sim.weaponPower(ally,enemy)>normal);
  sim.equip(ally,1,7);
  const boosted=sim.weaponPower(ally,enemy);
  deliver(sim,0,2);
  assert(sim.brick(0));assert(sim.weaponPower(ally,enemy)<boosted);
  deliver(sim,0,0,10);
  assert(Math.abs(ally.hp-T.HP*1.7)<1e-6);
  assert.equal(sim.k[0].airTier.rover,10);
});
test('the CIWS tracks live hostile shells, expends ammunition, reloads and disables cleanly',()=>{
  const sim=start(3),[attacker,defender]=sim.k,gun=defender.ciws;
  sim.fitDefense(defender,"ciws");
  gun.ammo=2; // A partly spent magazine.
  sim.men.filter(m=>m.s===1).forEach(m=>Object.assign(m,{x:32,z:1}));
  sim.stock(attacker,sim.item(3),3);
  for(let i=0;i<95;i++){
    sim.kingdom(attacker,T.STEP);
    sim.defend(defender,T.STEP);
    sim.fly(T.STEP);
  }
  const events=sim.drain(),hits=events.filter(e=>e.type==='intercept');
  assert.equal(hits.length,2);
  assert.equal(events.filter(e=>e.type==='boom').length,1);
  assert.equal(sim.stats.intercepts,2);
  assert(hits.every(e=>e.side===1&&Math.hypot(e.x-gun.x,e.z-gun.z)<3&&e.ty>0));
  assert.equal(gun.ammo,0);assert(gun.reload>0);
  deliver(sim,1,2,4);
  sim.brick(1);
  const reload=gun.reload;
  sim.defend(defender,1);assert.equal(gun.reload,reload);
  steps(sim,100);
  assert(!sim.offline(1));
  for(let i=0;i<150;i++)sim.defend(defender,T.STEP);
  assert.equal(gun.ammo,gun.max);assert.equal(gun.reload,0);
});
test('CIWS level gates, hostile checks and multi-target engagement',()=>{
  for(const [day,tier,expected] of [[3,3,1],[4,6,0],[6,6,1],[6,7,0],[7,7,1],[9,8,2],[10,10,2]]){
    const sim=start(day),team=sim.k[0];
    sim.fitDefense(team,"ciws");
    sim.shots=[0,1,1,1].map((s,i)=>({s,kind:0,tier,t:.66,T:1,x:-31,y:12,z:i+4}));
    sim.defend(team,T.STEP);
    assert.equal(sim.stats.intercepts,expected);
    assert.equal(sim.shots.filter(p=>p.done).length,expected);
    assert.equal(sim.shots[0].done,undefined);
    assert.equal(team.ciws.ammo,team.ciws.max-expected);
  }
});
test('new artillery tiers deploy on delivery, fire distinct bursts while older batteries also fire',()=>{
  for(const [day,kind,count] of [[6,null,1],[7,null,2],[8,null,3],[9,'heli',1],[10,'jet',1]]){
    const sim=start(day),k=sim.k[0];
    sim.stock(k,sim.item(3,3),2);
    deliver(sim,0,3);
    if(kind){assert(k.air[kind]>0);assert.equal(k.airTier[kind],day)}
    assert.equal(k.air.swarm,0);
    for(let i=0;i<10;i++)sim.kingdom(k,T.STEP);
    assert.equal(k.fireTier,day);
    assert.equal(sim.shots.length,count+1);
    assert.equal(sim.shots.filter(p=>p.tier===day).length,count);
    assert.equal(sim.shots.filter(p=>p.tier===3).length,1);
    assert.deepEqual(k.supply.powder.at(-1),{tier:3,n:1});
    if(day>=7)assert(sim.shots.filter(p=>p.tier===day).every(p=>p.tgt));
  }
});
test('campaign ends on breached HQ or depleted credit and rejects new transactions',()=>{
  // Days 1 to 3 allow one reprieve. See v2.test.cjs.
  const sim=start(4);
  sim.k[0].gate=0;sim.step(T.STEP);
  assert.equal(sim.phase,'over');
  assert.equal(sim.winner,1);assert.equal(sim.send(0,1),false);
  assert.equal(sim.forge(),false);
  const bankrupt=start();
  for(let i=0;i<3;i++){bankrupt.purse=0;bankrupt.step(T.STEP)}
  assert.equal(bankrupt.loans,2);
  assert.equal(bankrupt.phase,'over');assert.equal(bankrupt.winner,-1);
  assert(bankrupt.drain().some(e=>e.type==='broke'));
});
test('weapons fire from the world-space barrel or aircraft that the roster displays',()=>{
  for(let day=3;day<=10;day++)for(const side of [0,1]){
    const sim=start(day);
    const k=sim.k[side];
    k.flight=12.4;
    deliver(sim,side,3);
    sim.kingdom(k,T.STEP);
    const {tier,x,y,z,tx,tz}=sim.drain().find(e=>e.type==='shot');
    const pose=tier<7?WG.tubePose(tier,side,tx,tz):
      tier<9?WG.dronePort(side,0):WG.airPose(tier===9?'gunship':'jet',side,k.flight);
    assert.equal(tier,day);
    assert.deepEqual([x,y,z],[pose.x,pose.y,pose.z]);
    assert.deepEqual([sim.shots[0].x0,sim.shots[0].y0,sim.shots[0].z0],[x,y,z]);
  }
});

const replayCampaign=require('../../validate-campaign.cjs');
function checkCampaign(ctx,days,period,operation){
  // Replays demonstrate reachable unlocks, not the expected survival rate.
  const {sim,summary,loads,types}=replayCampaign({seed:days===16?28:2,days,period,operation});
  ctx.diagnostic(JSON.stringify(summary));
  assert.equal(sim.day,days+1);
  assert.equal(sim.phase,'war');
  const expected=new Set(WG.hardware.filter(item=>item.day<=days).map(item=>item.name));
  assert.deepEqual(loads,expected);
  assert(summary.uses>0&&summary.bought>0&&summary.intercepts>0&&summary.shutdowns>0);
  assert(sim.stats.crates.every(n=>n>0)&&sim.profit>0);
  return {sim,types};
}
test('a seeded ten-day campaign can supply every initial tier with EMP support',ctx=>{
  checkCampaign(ctx,10,45,'emp');
});
test('a seeded sixteen-day campaign delivers the full catalog and reaches trillions',ctx=>{
  const {sim,types}=checkCampaign(ctx,16,35,'nuke');
  assert(types.laser>0&&types.rail>0&&types.burst>0);
  assert(sim.profit>=100000);
  assert(WG.fmt(sim.profit).endsWith('T'));
});
test('every drone shipment launches a finite rack, then each drone dives and is spent once',()=>{
  for(const [slot,day,count] of [[1,8,3],[1,9,4],[1,10,5],[3,7,8],[3,8,9]]){
    const sim=start(day),k=sim.k[0];
    deliver(sim,0,slot);
    const issued=slot===1?k.droneQueue:k.powder;
    assert.equal(issued,count);
    assert.equal(k.air.drone,0);
    assert.equal(k.air.swarm,0);
    assert.equal(sim.weaponPower({s:0,weapon:1},null),1.55);
    const events=[];
    for(let i=0;i<280;i++){
      sim.kingdom(k,T.STEP);
      sim.fly(T.STEP);
      events.push(...sim.drain());
    }
    const launches=events.filter(e=>e.type==='shot');
    assert.equal(launches.length,count);
    assert.equal(new Set(launches.map(e=>e.uid)).size,count);
    assert.equal(sim.shots.length,0);
    assert.equal(k.droneQueue,0);
    assert.equal(k.powder,0);
    for(const [i,shot] of launches.entries()){
      const port=WG.dronePort(0,i%6);
      assert.deepEqual([shot.x,shot.y,shot.z],[port.x,port.y,port.z]);
      assert(shot.drone&&!shot.rocket&&!shot.missile);
      assert.equal(shot.slot,slot);
      assert.equal(shot.tier,day);
      const sequence=events.filter(e=>e.uid===shot.uid);
      assert.deepEqual(sequence.map(e=>e.type),['shot','dive','boom']);
      assert(sequence[1].remaining>0&&sequence[1].remaining<=shot.duration*.25+1e-6);
    }
  }
});
test('one-way drones separate, climb, converge and descend without changing targets or circling',()=>{
  const sim=start(8),k=sim.k[0],target={x:18,z:-5,hp:500};
  for(let i=0;i<2;i++)sim.launch(k,target,8,3,T.STEP);
  const [a,b]=sim.shots;
  for(const p of [a,b]){
    const axis=Math.hypot(target.x-p.x0,target.z-p.z0);
    let last=0;
    for(let j=0;j<50;j++){
      const before=[p.x,p.y,p.z];
      sim.moveShot(p,p.T/100);
      assert.deepEqual([p.px,p.py,p.pz],before);
      assert(Number.isFinite(p.yaw+p.pitch));
      const forward=((target.x-p.x0)*(p.x-p.x0)+(target.z-p.z0)*(p.z-p.z0))/axis;
      assert(forward>last);last=forward;
    }
    assert(p.y>p.y0+3);
  }
  assert(Math.hypot(a.x-b.x,a.z-b.z)>6);
  for(const p of [a,b]){
    sim.moveShot(p,p.T*.32);
    assert(p.diving&&p.y<p.cruise&&p.pitch<0);
    assert(sim.moveShot(p,p.T*.2));
    assert.deepEqual([p.x,p.y,p.z],[target.x,WG.World.height(target.x,target.z),target.z]);
  }
});
test('CIWS can destroy a diving drone without an impact, extra ammo or damage',()=>{
  const sim=start(8),[team,defender]=sim.k;
  sim.fitDefense(defender,"ciws");
  const unit=sim.men.find(m=>m.s===1);
  Object.assign(unit,{x:26,z:-3,hp:500});
  sim.launch(team,unit,8,3,T.STEP);
  const p=sim.shots[0];
  sim.fly(.77*p.T);
  assert(p.diving);
  sim.defend(defender,T.STEP);
  sim.defend(defender,2);
  sim.fly(p.T);
  assert.equal(sim.shots.length,0);
  assert.equal(unit.hp,500);
  assert.equal(defender.ciws.ammo,defender.ciws.max-1);
  assert.deepEqual(sim.drain().filter(e=>e.uid===p.uid).map(e=>e.type),['shot','dive','intercept']);
});
test('a shutdown pauses pending drones, and tracking stops for drones already committed',()=>{
  const sim=start(9),k=sim.k[0];
  deliver(sim,0,1);
  sim.kingdom(k,T.STEP);
  assert.equal(k.droneQueue,3);
  const p=sim.shots[0],fix=p.x1;
  assert(sim.brick(0));
  p.tgt.x-=3;
  steps(sim,12);
  assert.equal(k.droneQueue,3);
  assert.equal(p.x1,fix);
  steps(sim,111);
  assert(k.droneQueue<3);
});
test('rockets accelerate, shells follow a high arc and missiles start in the air',()=>{
  for(const tier of [3,6,9,10]){
    const sim=start(tier),k=sim.k[0],target={x:29,z:-4,hp:1000};
    sim.launch(k,target,tier,3,T.STEP);
    const p=sim.shots[0];
    const range=Math.hypot(p.x1-p.x0,p.z1-p.z0);
    sim.moveShot(p,p.T*.5);
    const midpoint=Math.hypot(p.x-p.x0,p.z-p.z0)/range;
    if(tier===3)assert(!p.rocket&&!p.missile&&Math.abs(midpoint-.5)<1e-6&&p.y>14);
    else if(tier===6)assert(p.rocket&&!p.missile&&midpoint<.35&&p.y>9);
    else assert(p.missile&&!p.rocket&&midpoint<.42&&p.y0>7);
    sim.moveShot(p,p.T*.44);
    assert(p.pitch<0);
  }
});

function tankFixture(side=0,dx=14,dz=6){
  const sim=start(4),team=sim.k[side],dir=side?-1:1;
  sim.men.length=0;
  for(const k of sim.k)Object.assign(k,{alive:0,plague:120,acc:0,queue:0});
  sim.lead=dir*.65;sim.eventT=90;sim.k[1-side].ramT=90;
  sim.siege(team,T.STEP);
  const r=team.ram;
  assert(r);
  Object.assign(r,{x:0,px:0});
  const unit=sim.spawn(1-side);
  Object.assign(unit,{x:dir*dx,px:dir*dx,z:r.z+dz,pz:r.z+dz,spd:0,hp:240});
  sim.drain();
  return {sim,team,r,unit,dir};
}
test('breachers advance, traverse and fire from the animated muzzle before a delayed infantry hit',()=>{
  for(const side of [0,1]){
    const {sim,r,unit,dir}=tankFixture(side);
    for(let i=0;i<24&&!sim.tankRounds.length;i++){
      const x=r.x;
      steps(sim,1);
      assert(dir*(r.x-x)>0);
      assert(Math.abs(r.yaw-r.pyaw)<=1.95*T.STEP+1e-6);
    }
    const shot=sim.drain().find(e=>e.type==='tankshot');
    assert(shot&&!shot.hq);
    assert.equal(shot.side,side);
    assert.equal(shot.duration,.2);
    assert.equal(r.aim,unit);
    assert.equal(r.fire,0);
    const muzzle=WG.tankMuzzle(side,r);
    assert.deepEqual([shot.x,shot.y,shot.z],[muzzle.x,muzzle.y,muzzle.z]);
    assert.equal(shot.tx,unit.x);assert.equal(shot.tz,unit.z);
    const x=r.x;
    steps(sim,3);
    assert.equal(unit.hp,240);
    assert.equal(sim.tankRounds.length,1);
    steps(sim,1);
    const hit=sim.drain().find(e=>e.type==='tankhit');
    assert.equal(hit.uid,shot.uid);assert.equal(hit.side,side);
    assert.deepEqual([hit.x,hit.y,hit.z],[shot.tx,shot.ty,shot.tz]);
    assert.equal(unit.hp,184);
    assert.equal(sim.tankRounds.length,0);
    assert(dir*(r.x-x)>0);
    steps(sim,41);
    assert(!sim.drain().some(e=>e.type==='tankshot'));
    steps(sim,1);
    assert(sim.drain().some(e=>e.type==='tankshot'));
  }
});
test('tank gunners ignore allies, rear targets and distant troops, and respect recalls and vehicle shutdowns',()=>{
  for(const [dx,dz] of [[-4,6],[24,0],[16,20]]){
    const {sim,r}=tankFixture(0,dx,dz);
    const ally=sim.spawn(0);
    Object.assign(ally,{x:14,z:r.z,spd:0,cd:20});
    steps(sim,9);
    assert(!sim.drain().some(e=>e.type==='tankshot'));
  }
  const {sim,team,r}=tankFixture(1,8,13);
  team.rout=2;
  steps(sim,20);assert.equal(r.x,0);
  team.rout=0;team.dependency=50;
  assert(sim.brick(1));
  steps(sim,159);
  assert.equal(r.x,0);
  assert(!sim.drain().some(e=>e.type==='tankshot'));
  steps(sim,24);
  assert(sim.drain().some(e=>e.type==='tankshot'&&!e.hq));
});
test('at the HQ the breacher prioritizes the gate, fires on a two-second cadence and can end the campaign',()=>{
  for(const side of [0,1]){
    const {sim,r,unit,dir}=tankFixture(side);
    const target=sim.k[1-side],x=dir*(WG.World.GATE_X-T.TANK_STOP);
    r.x=r.px=x;
    Object.assign(unit,{x:x+dir*3,px:x+dir*3,z:10,pz:10});
    target.gate=2*T.RAM_HIT;target.hitT=0;
    steps(sim,2);
    const shot=sim.drain().find(e=>e.type==='tankshot');
    assert(shot&&shot.hq);
    assert.equal(shot.side,side);assert.equal(shot.tx,dir*WG.World.GATE_X);
    assert.equal(target.gate,2*T.RAM_HIT);
    assert.equal(r.x,x);assert.equal(r.aim,null);
    steps(sim,4);
    assert.equal(unit.hp,240);
    assert.equal(target.gate,T.RAM_HIT);
    const events=sim.drain().filter(e=>e.uid===shot.uid);
    assert.deepEqual(events.map(e=>e.type),['tankhit','ramhit']);
    assert.equal(events[0].side,side);assert.equal(events[1].side,1-side);
    steps(sim,35);
    assert(!sim.drain().some(e=>e.type==='tankhit'));
    steps(sim,5);
    assert.equal(sim.phase,'over');
    assert.equal(sim.winner,side);
    assert.equal(target.gate,0);
  }
});
