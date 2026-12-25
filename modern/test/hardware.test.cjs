'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','traffic','roster'])require('../'+file+'.js');
const dt=WG.TUNE.STEP;

// Keep the real battlefield clock, vehicle routes, gun tracking and combat.
// Suppress unrelated reinforcements, news and changes in delivery speed.
function field(day=10){
  const s=new WG.Sim(86);
  while(s.day<day){s.dawn();s.nextDay()}
  s.eventT=s.letterT=90;
  s.purse=1000;s.cond=null;s.men.length=0;
  for(const k of s.k)Object.assign(k,{alive:0,queue:0,acc:0,plague:120,ramT:100});
  s.drain();
  return s;
}
function advance(s,seconds,until){
  for(let i=0;i<Math.round(seconds/dt)&&!until?.();i++)s.step(dt);
  if(until)assert(until(),'state not reached after '+seconds+' seconds');
}
function deliver(s,side,slot,tier){
  s.deliver({load:s.item(slot,tier),side,good:slot,cost:s.cost(slot),price:s.price(side,slot)});
}
function soldier(s,side,x,z,tier=8){
  const u=s.spawn(side);
  Object.assign(u,{x,z,px:x,pz:z,lane:z,born:1,hp:200,spd:0});
  s.equip(u,1,tier);
  return u;
}

test('CIWS tracks a moving jet, losing its unspent payload but preserving older lots and in-flight missiles',()=>{
  const s=field(),[a,b]=s.k;
  s.stock(a,s.item(3,6),2);
  deliver(s,0,3,9);
  deliver(s,0,3,10);
  const jet=a.hardware.jet,older=a.supply.powder.slice(1).map(lot=>({...lot}));
  a.fire=0;
  advance(s,6,()=>jet.dead);
  const events=s.drain(),fire=events.filter(e=>e.type==='flak'&&e.aa&&e.side===1);
  assert(fire.length>=2&&fire[0].tx!==fire.at(-1).tx);
  assert(b.ciws.ammo<b.ciws.max);
  assert.equal(jet.hp,0);
  assert.equal(a.air.jet,0);
  assert(a.air.heli>0&&!a.hardware.heli.dead);
  assert.deepEqual(a.supply.powder,older);
  assert.equal(a.powder,older.reduce((n,lot)=>n+lot.n,0));
  const lost=events.filter(e=>e.type==='unitdown'&&e.uid===jet.uid);
  assert.equal(lost.length,1);
  assert.equal(lost[0].kind,'jet');
  assert.equal(s.stats.airLosses,1);
  assert.equal(s.wreckage.length,1);
  const wreck=s.wreckage[0],landing=WG.crashPose(wreck,wreck.duration);
  const pending=s.shots.filter(p=>p.s===0&&p.tier===10);
  assert(pending.length>0);
  s.damageHardware(jet,100);
  advance(s,3);
  const after=s.drain();
  assert.equal(s.wreckage.length,0);
  assert.equal(after.filter(e=>e.type==='unitdown'&&e.uid===jet.uid).length,0);
  const crashes=after.filter(e=>e.type==='crash'&&e.uid===jet.uid);
  assert.equal(crashes.length,1);
  assert.deepEqual([crashes[0].x,crashes[0].z],[landing.x,landing.z]);
  for(const p of pending)assert.equal(after.filter(e=>e.uid===p.uid&&['boom','intercept'].includes(e.type)).length,1);
  assert(!after.some(e=>e.type==='shot'&&e.tier===10));
  assert(after.some(e=>e.type==='shot'&&e.tier===9));
});

test('armed squad tracks and downs moving gunships and transports without CIWS assistance',()=>{
  for(const [slot,tier,key,kind] of [[3,9,'heli','gunship'],[0,6,'evac','medevac'],[0,7,'evac','airlift']]){
    const s=field(),[a,b]=s.k;
    b.ciws.reload=90;a.fire=90;
    const shooter=soldier(s,1,-16,-7,1);
    deliver(s,0,slot,tier);
    const body=a.hardware[key];
    assert.equal(body.kind,kind);
    advance(s,.7);
    assert.equal(body.hp,body.max);
    s.equip(shooter,1,8);
    advance(s,6,()=>body.dead);
    const events=s.drain(),bursts=events.filter(e=>e.type==='flak');
    assert(bursts.length>=2&&bursts.every(e=>e.side===1&&!e.aa));
    assert.notEqual(bursts[0].tz,bursts.at(-1).tz);
    assert.equal(a.air[key],0);
    assert.equal(a.powder,0);
    assert.equal(a.rapid,0);
    assert.equal(s.stats.airLosses,1);
    assert.equal(events.filter(e=>e.type==='unitdown'&&e.uid===body.uid).length,1);
  }
});

test('natural aircraft retirement clears only its own payload and creates no combat loss',()=>{
  const s=field(),[a,b]=s.k;
  a.fire=b.ciws.reload=90;
  s.stock(a,s.item(3,5),4);
  deliver(s,0,3,9);
  deliver(s,0,3,10);
  const {heli,jet}=a.hardware;
  advance(s,14.1);
  assert(heli.dead&&!jet.dead);
  assert.deepEqual(a.supply.powder.map(l=>l.tier),[10,5]);
  advance(s,2);
  assert(jet.dead);
  assert.deepEqual(a.supply.powder,[{tier:5,n:4}]);
  assert.equal(a.powder,4);
  assert.equal(s.stats.hardwareLost,0);
  assert.equal(s.stats.airLosses,0);
  assert.equal(s.wreckage.length,0);
  assert(!s.drain().some(e=>e.type==='unitdown'||e.type==='crash'));
  deliver(s,0,3,10);
  assert.notEqual(a.hardware.jet.uid,jet.uid);
  assert.equal(a.hardware.jet.hp,a.hardware.jet.max);
});

test('counter-battery fire can destroy the CIWS, which is silent until rebuilt with fresh ammunition',()=>{
  const s=field(5),[a,b]=s.k;
  const gun=b.hardware.ciws;
  b.ciws.reload=90;
  s.stock(a,s.item(3,5),12);
  advance(s,10,()=>gun.dead);
  a.fire=90; // Let outstanding rounds land, then leave the rebuilt battery intact.
  assert(b.hardware.launcher.dead);
  assert(!s.groundTargets(b).includes(gun));
  const losses=s.drain().filter(e=>e.type==='unitdown');
  assert.deepEqual(losses.map(e=>e.kind),['launcher','ciws']);
  Object.assign(b.ciws,{ammo:1,reload:0,fire:10});
  advance(s,gun.rebuild-dt);
  assert.equal(b.hardware.ciws,gun);
  assert(!s.drain().some(e=>e.type==='intercept'));
  s.step(dt);
  const rebuilt=b.hardware.ciws;
  assert.notEqual(rebuilt.uid,gun.uid);
  assert(s.groundTargets(b).includes(rebuilt));
  assert.equal(rebuilt.hp,rebuilt.max);
  assert.equal(b.ciws.ammo,b.ciws.max);
  assert(!b.hardware.launcher.dead);
  s.launch(a,rebuilt,5,3,dt);
  advance(s,4);
  assert(s.drain().some(e=>e.type==='intercept'&&e.side===1));
});

test('a destroyed launcher blocks both artillery and drone launches until its replacement arrives',()=>{
  const s=field(),[a]=s.k,old=a.hardware.launcher;
  s.damageHardware(old,old.hp);
  s.stock(a,s.item(3,5),3);
  s.receiveTech(0,s.item(1,8));
  const drones=a.droneQueue;
  assert(drones>0&&!s.hasLauncher(a));
  advance(s,old.rebuild-dt);
  assert.equal(a.powder,3);
  assert.equal(a.droneQueue,drones);
  assert(!s.drain().some(e=>e.type==='shot'));
  advance(s,.5);
  assert(s.hasLauncher(a));
  assert.notEqual(a.hardware.launcher.uid,old.uid);
  const shots=s.drain().filter(e=>e.type==='shot');
  assert(shots.some(e=>e.slot===3&&e.tier===5));
  assert(shots.some(e=>e.slot===1&&e.drone));
});

test('troops destroy moving medical and logistics vehicles, ending their reinforcement boost',()=>{
  for(const [tier,key] of [[8,'rover'],[9,'medic']]){
    const s=field(),[a]=s.k;
    soldier(s,1,-22,10);
    deliver(s,0,0,tier);
    const body=a.hardware[key],x=body.x;
    assert(a.rapid>0&&s.groundTargets(a).includes(body));
    advance(s,6,()=>body.dead);
    assert.notEqual(body.x,x);
    assert(!s.groundTargets(a).includes(body));
    assert.equal(a.air[key],0);
    assert.equal(a.rapid,0);
    assert.equal(s.stats.hardwareLost,1);
    assert.equal(s.stats.airLosses,0);
    assert.equal(s.wreckage.length,0);
    assert(s.drain().some(e=>e.type==='unitdown'&&e.kind===key&&!e.air));
  }
});

test('a truck caught in crossfire is repaired, returns to its own bay and can be dispatched again',()=>{
  for(const outbound of [true,false]){
    const s=field(),[a]=s.k,w=s.idle(),initial=s.purse;
    assert(s.send(0,2));
    assert.equal(s.exposedTrucks(a).length,0);
    if(outbound)advance(s,4,()=>s.exposedTrucks(a).length===1);
    else{
      soldier(s,1,-22,13);
      advance(s,6,()=>w.hp<45);
      assert(s.drain().some(e=>e.type==='flak'&&!e.aa));
    }
    assert.equal(w.state,outbound?'out':'back');
    const [truck]=s.exposedTrucks(a);
    assert.equal(truck.w,w);
    w.held=true;
    assert.equal(s.exposedTrucks(a).length,0);
    w.held=false;
    const gain=(outbound?0:w.price)-w.cost;
    s.blastHardware(a,truck.x,truck.y,truck.z,2,100);
    s.blastHardware(a,truck.x,truck.y,truck.z,2,100);
    assert.equal(w.state,'repair');
    assert.equal(w.trip,null);
    assert(!WG.truckPose(w).visible);
    assert.equal(s.stats.hardwareLost,1);
    assert.equal(s.stats.sold,outbound?0:1);
    assert.equal(s.profit,gain);
    assert.equal(s.today.profit,gain);
    assert.equal(s.purse,initial+gain);
    advance(s,w.repair-dt);
    assert.equal(w.state,'repair');
    s.step(dt);
    assert.equal(s.idle(),w);
    const parked=WG.truckPose(w);
    assert(parked.visible&&parked.parked&&!parked.moving);
    assert.equal(w.hp,45);
    assert.equal(s.exposedTrucks(a).length,0);
    const events=s.drain();
    assert.equal(events.filter(e=>e.type==='home').length,1);
    assert.equal(events.filter(e=>e.type==='unitdown'&&e.kind==='truck').length,1);
    assert(s.send(1,2));
    assert.equal(w.side,1);
    advance(s,10,()=>w.state==='idle');
    assert.equal(s.stats.sold,outbound?1:2);
    assert.equal(s.drain().filter(e=>e.type==='sale'&&e.side===1).length,1);
  }
});
