'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','traffic','roster'])require('../'+file+'.js');
const dt=WG.TUNE.STEP;

// Keep the real battlefield clock, vehicle routes, gun tracking and combat.
// Suppress unrelated reinforcements, news and changes in delivery speed.
function field(day=10,seed=86){
  const s=new WG.Sim(seed);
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
  s.fitDefense(b,"ciws");
  // Start on the exposed leg of the route so the upgraded jet takes
  // sustained CIWS fire while carrying both launched and unspent rounds.
  a.flight=.5;
  s.stock(a,s.item(3,6),2);
  deliver(s,0,3,9);
  deliver(s,0,3,10);
  const jet=a.hardware.jet,older=a.supply.powder.slice(1).map(lot=>({...lot}));
  // Other platforms are reloading. Isolate this jet so their projectiles
  // do not force CIWS to spend its whole magazine on incoming rockets.
  a.batteries[6].cooldown=a.batteries[9].cooldown=7;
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
  a.batteries[9].cooldown=0;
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

test('counter-battery fire can destroy the CIWS, which is silent until rebuilt with its remaining ammunition',()=>{
  const s=field(5),[a,b]=s.k;
  s.fitDefense(b,"ciws");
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
  assert.equal(b.ciws.ammo,1);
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

// Compare one complete delivery against the same formation, route clock,
// defenses and seed. A single starting angle can favor one side's circuit.
test('gunships and jets outperform the advanced swarm across defended passes on both sides',ctx=>{
  const phases=Array.from({length:32},(_,i)=>i*.5);
  for(const side of [0,1]){
    const kills=[];
    for(const tier of [8,9,10]){
      let casualties=0,intercepts=0,down=0,unused=0;
      for(const start of phases){
        const s=field(10,58+Math.floor(start*3)),dir=side?-1:1;
        s.fitDefense(s.k[1-side],"ciws");
        for(const k of s.k)k.flight=start;
        for(let i=0;i<48;i++){
          const x=dir*(Math.floor(i/8)-3)*1.48,z=(i%8-4)*1.48;
          soldier(s,1-side,x,z).hp=WG.TUNE.HP;
        }
        deliver(s,side,3,tier);
        advance(s,18);
        const events=s.drain();
        const fired=events.filter(e=>e.type==='shot');
        for(const p of fired){
          const resolved=events.filter(e=>e.uid===p.uid&&['boom','intercept','droneLost'].includes(e.type));
          assert.equal(resolved.length,1);
        }
        unused+=s.item(3,tier).n-fired.length;
        casualties+=s.stats.dead;
        intercepts+=s.stats.intercepts;
        down+=s.stats.airLosses;
        assert.equal(s.k[side].powder,0);
        assert.equal(s.shots.length,0);
      }
      assert(intercepts>0);
      if(tier>=9)assert(down>0&&unused>0,'defenders can still destroy a loaded aircraft');
      kills.push(casualties/phases.length);
    }
    ctx.diagnostic(JSON.stringify({side,meanCasualties:kills}));
    assert(kills[0]<kills[1]&&kills[1]<kills[2]);
  }
});

test('an unopposed gunship destroys a moving day-ten tank before emptying its rack',()=>{
  for(const side of [0,1]){
    const s=field(),target=s.k[1-side],dir=side?-1:1;
    target.ciws.reload=90;
    s.lead=-dir*.6;
    target.ramT=0;
    s.siege(target,dt);
    const tank=target.ram;
    tank.x=tank.px=-dir*6;
    s.lead=0;
    deliver(s,side,3,9);
    advance(s,6,()=>tank.dead);
    assert(s.k[side].powder>0&&s.k[side].hardware.heli.hp>0);
    assert(dir*tank.x<-6);
    assert.equal(s.drain().filter(e=>e.type==='ramdown').length,1);
  }
});

test('cloaked quad hits packed infantry from its chin gun, then drops cloak and becomes targetable',()=>{
  for(const side of [0,1]){
    const s=field(14),team=s.k[side],enemy=s.k[1-side];
    const ally=soldier(s,side,0,-1);
    const victims=Array.from({length:8},(_,i)=>soldier(s,1-side,i%4,Math.floor(i/4)));
    for(const u of victims)u.hp=WG.TUNE.HP;
    deliver(s,side,3,14);
    const quad=team.hardware.quad;
    const initial=WG.airMuzzle(quad);
    assert(quad.cloaked);
    s.fitDefense(enemy,"ciws");
    Object.assign(enemy.ciws,{x:quad.x,z:quad.z});
    s.engageAircraft(enemy);assert.equal(quad.hp,quad.max);
    s.kingdom(team,dt);
    const burst=s.drain().find(e=>e.type==='burst'&&e.air);
    assert.deepEqual([burst.x,burst.y,burst.z],[initial.x,initial.y,initial.z]);
    assert.equal(team.powder,s.item(3,14).n-1);
    assert.equal(victims.filter(u=>u.dead).length,8);
    assert.equal(ally.hp,200);
    assert(!victims.some(u=>u.c!==undefined));
    for(let i=0;i<90;i++)s.hardwareStep(team,dt);
    assert(!quad.cloaked);s.engageAircraft(enemy);assert(quad.hp<quad.max);
    advance(s,8);
    assert(!s.men.some(u=>u.dead>=7));
  }
});
test('all flight types coexist, replenishment preserves damage and never restores flares or cloak',()=>{
  for(const side of [0,1]){
    const s=field(16),team=s.k[side];
    for(const tier of [9,10,12,14,16]){
      deliver(s,side,3,tier);
      const b=team.hardware[WG.flights[tier]];
      s.damageHardware(b,41);
      if(tier===14)b.cloak=0;
      if(tier===16)b.flares=0;
      deliver(s,side,3,tier);
      assert.equal(b,team.hardware[WG.flights[tier]]);
      assert.equal(b.max-b.hp,41);
      if(tier===14)assert.equal(b.cloak,0);
      if(tier===16)assert.equal(b.flares,0);
    }
    assert.equal(team.supply.powder.length,5);
    s.damageHardware(team.hardware.carrier,500);
    assert.deepEqual(team.supply.powder.map(l=>l.tier),[16,14,10,9]);
  }
});
test('day 16 weapons do not supply anti-air missiles, and only Patriot can bring down an AC-130',()=>{
  for(const side of [0,1]){
    const s=field(16),team=s.k[side],enemy=s.k[1-side];
    deliver(s,side,3,16);
    const ac=team.hardware.ac130;
    const u=soldier(s,1-side,ac.x,ac.z);
    s.fitDefense(enemy,"ciws");
    Object.assign(enemy.ciws,{x:ac.x,z:ac.z});
    deliver(s,1-side,1,16);
    assert(!enemy.defense.patriot);
    for(let j=0;j<5;j++){enemy.cover=0;s.cover(enemy,dt);s.engageAircraft(enemy)}
    advance(s,5);
    assert.equal(ac.hp,ac.max);
    assert(!s.drain().some(e=>e.type==='flare'||e.type==='sam'));
    assert(u.dead);
  }
});
test('Patriot expends its salvo on AC-130 decoys and the final hit cancels unused bursts',()=>{
  for(const side of [0,1]){
    const s=field(15),team=s.k[side],enemy=s.k[1-side];
    enemy.threats.patriot=true; s.purse=10000;
    s.dawn();s.tomorrow=null;
    assert(s.sellBase(enemy.i,'patriot'));
    s.nextDay();
    const rack=enemy.defense.patriot;
    deliver(s,side,3,16);
    const ac=team.hardware.ac130;
    for(let i=0;i<10;i++)soldier(s,enemy.i,i-4,1).hp=5000;
    advance(s,3.4);
    assert(!ac.dead);assert.equal(ac.flares,0);assert.equal(rack.ammo,1);
    assert(team.powder>0);
    advance(s,1.7);assert(ac.dead);
    assert.equal(rack.ammo,0);assert.equal(team.powder,0);
    const hits=s.drain().filter(e=>e.type==='flare'||e.type==='sam');
    assert.deepEqual(hits.map(e=>e.type),['flare','flare','sam']);
    const origin=WG.baseEmitter(enemy.i,'patriot');
    for(const hit of hits){
      assert.equal(hit.uid,ac.uid);
      assert.equal(hit.defense,'patriot');
      assert.deepEqual([hit.tx,hit.ty,hit.tz],[origin.x,origin.y,origin.z]);
    }
    assert(rack.reload>0);
    for(let j=0;j<8/dt;j++)s.defend(enemy,dt);
    assert.equal(rack.ammo,rack.max);
  }
});
test('only the four daily supplies can be dispatched and a full fleet blocks another sale',()=>{
  const s=field(16);
  s.purse=30000;
  for(const slot of [-1,4,5,3.5,NaN])assert(!s.send(0,slot));
  assert.equal(s.purse,30000);
  const snapshots=[];
  for(const side of [0,1,0]){
    const w=s.idle(),price=s.price(side,3),cost=s.cost(3);
    assert(s.send(side,3));
    assert.deepEqual([w.load.name,w.price,w.cost],['AC-130 Gunship',price,cost]);
    snapshots.push([side,price,cost]);
  }
  const cash=s.purse;
  assert(!s.send(1,3));
  assert.equal(s.purse,cash);
  assert.deepEqual(s.wagons.map(w=>[w.side,w.price,w.cost]),snapshots);
  advance(s,9,()=>s.stats.sold===3);
  assert.equal(s.profit,snapshots.reduce((v,[,p,c])=>v+p-c,0));
});
test('the fourth slot upgrades at dawn while the previous swarm and new gunship fight together',()=>{
  for(const side of [0,1]){
    const s=field(15);
    s.purse=30000;
    for(let i=0;i<8;i++)soldier(s,1-side,i,0).hp=99999;
    const first=s.idle(),cost=s.cost(3),price=s.price(side,3);
    assert(s.send(side,3));
    s.dawn();
    assert(!s.send(side,3));
    s.tomorrow=null;s.nextDay();
    assert.deepEqual([first.load.name,first.cost,first.price],['Rolling Swarm',cost,price]);
    const next=s.idle();
    assert(s.send(side,3));
    assert.equal(next.load.name,'AC-130 Gunship');
    advance(s,8,()=>s.stats.sold===2);
    assert.deepEqual(s.k[side].supply.powder.map(l=>l.tier),[16,15]);
    advance(s,2);
    const shots=s.drain().filter(e=>e.side===side&&(e.type==='shot'||e.type==='burst'));
    assert(shots.some(e=>e.tier===15)&&shots.some(e=>e.tier===16));
  }
});
test('simultaneous batteries, drone waves and airborne launches use independent magazines on both sides',()=>{
  for(const side of [0,1]){
    const s=field(16),a=s.k[side],b=s.k[1-side];
    for(const tier of [4,5,6,7,8,11,12,13,14,15,16])deliver(s,side,3,tier);
    for(let k=0;k<20;k++)soldier(s,b.i,k%3,k-10).hp=99999;
    const before=a.powder;
    s.kingdom(a,dt);
    const start=s.drain().filter(e=>e.type==='shot'||e.type==='burst');
    assert.equal(before-a.powder,11);
    assert.equal(new Set(start.map(p=>p.tier)).size,11);
    assert.equal(new Set(start.filter(p=>p.tier<=6).map(p=>p.x)).size,3);
    const dropped=s.shots.find(p=>p.tier===12),bay=WG.airMuzzle(a.hardware.carrier);
    assert.deepEqual([dropped.x,dropped.y,dropped.z],[bay.x,bay.y,bay.z]);
    s.damageHardware(a.hardware.carrier,9999);
    assert(!dropped.done&&!a.supply.powder.some(lot=>lot.tier===12));
    for(let i=0;i<20/dt;i++){s.kingdom(a,dt);s.hardwareStep(a,dt);s.fly(dt)}
    const events=start.concat(s.drain());
    for(const tier of [7,8,11,13,15]){
      const launches=events.filter(e=>e.type==='shot'&&e.tier===tier);
      assert.equal(launches.length,s.item(3,tier).n);
      for(const p of launches)assert.equal(events.filter(e=>e.uid===p.uid&&e.type==='dive').length,1);
    }
    assert.equal(a.powder,0);
  }
});
