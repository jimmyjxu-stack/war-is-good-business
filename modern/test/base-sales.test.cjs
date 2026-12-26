'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const file of ['engine', 'sim', 'tech', 'traffic', 'roster']) require('../' + file + '.js');
const { Sim, TUNE: {STEP: dt} } = WG;

function field(side, day = 16) {
  const s = new Sim(39);
  while (s.day < day) { s.dawn(); s.nextDay(); }
  s.drain();
  const home = s.k[side], enemy = s.k[1-side];
  const target = s.men.find(m => m.s === side);
  Object.assign(target,{x:side ? 16 : -16, z:-1, hp:500});
  return {s, home, enemy, target};
}
// Install directly when testing several independent defenses in one encounter.
function fit(s, home, kind) {
  s.fitDefense(home,kind);
  return kind==='ciws'?home.ciws:home.defense[kind];
}
function defend(s, home, seconds) {
  for (let i=0; i<Math.round(seconds/dt); i++) s.defend(home, dt);
}
function incoming(s, enemy, target, tier) {
  s.launch(enemy, target, tier, 3, dt);
  const shot = s.shots.at(-1);
  s.moveShot(shot, shot.T * .8);
  return shot;
}

test('an uninstalled CIWS never fires, appears as a target or upgrades for free', () => {
  for(const side of [0,1]){
    const {s,home,enemy,target}=field(side);
    const shot=incoming(s,enemy,target,3);
    defend(s,home,5);
    assert(!shot.done);
    assert.equal(home.ciws.level,0);
    assert.equal(home.hardware.ciws,undefined);
    assert(!s.groundTargets(home).some(b=>b.key==='ciws'));
    assert.deepEqual(s.defenseAmmo(side,'ciws'),{ammo:0,capacity:0});
  }
});

test('CIWS upgrades and repairs preserve rounds and reload progress', () => {
  for (const side of [0,1]) {
    const {s,home,enemy,target}=field(side,3);
    s.purse=1000;
    incoming(s,enemy,target,3);
    s.dawn();
    assert(s.sellBase(side,'ciws'));
    const gun=home.ciws;
    assert.deepEqual([gun.level,gun.ammo,gun.reserve],[1,3,45]);
    s.nextDay();
    assert.deepEqual([gun.level,gun.max,gun.ammo,gun.reserve],[2,4,3,45]);
    s.defend(home,dt);
    assert.equal(gun.ammo,2);
    s.damageHardware(home.hardware.ciws,1000);
    s.hardwareStep(home,12);
    assert.equal(home.hardware.ciws.dead,false);
    assert.equal(gun.ammo,2);
    for(let i=0;i<2;i++){
      incoming(s,enemy,target,3);
      defend(s,home,1.1);
    }
    assert.equal(gun.ammo,0);
    const remaining=gun.reload;
    assert(remaining>0);
    while(s.day<9){s.dawn();s.nextDay()}
    assert.deepEqual([gun.level,gun.max,gun.ammo,gun.reserve,gun.reload],[5,6,0,45,remaining]);
    defend(s,home,remaining+dt);
    assert.deepEqual([gun.ammo,gun.reserve,gun.reload],[6,39,0]);
    assert.equal(s.defenseAmmo(side,'ciws').ammo,45);
  }
});

test('Dome stops mortar, howitzer, HIMARS and airborne missiles while the laser stops drones', () => {
  for (const side of [0,1]) for (const tier of [3,4,5,6,9,10,14,7,8,11,12,13,15]) {
    const {s, home, enemy, target} = field(side);
    if (WG.flights[tier]) s.stock(enemy,s.item(3,tier),1);
    fit(s,home,'ciws');
    const dome = fit(s,home,'dome'), laser = fit(s,home,'laser');
    const p = incoming(s,enemy,target,tier);
    // Retire the launch aircraft so CIWS cannot spend a round on it.
    if (WG.flights[tier]) s.retire(enemy,enemy.hardware[WG.flights[tier]]);
    const kind = p.drone ? 'laser' : 'dome';
    // Keep CIWS live. It must not spend another round on the same projectile.
    s.defend(home,dt);
    assert(p.done,'escaped tier '+tier+' at side '+side);
    s.defend(home,dt);
    s.fly(p.T);
    const hits = s.drain().filter(e => e.uid===p.uid && ['intercept','boom','droneLost'].includes(e.type));
    assert.deepEqual(hits.map(e=>[e.type,e.defense,e.side]),[['intercept',kind,side]]);
    const origin = WG.baseEmitter(side,kind), [hit] = hits;
    assert.deepEqual([hit.x,hit.y,hit.z],[origin.x,origin.y,origin.z]);
    if(!p.drone){
      assert.equal(hit.flight,.36);
      assert.deepEqual([hit.shell.x,hit.shell.y,hit.shell.z],[p.x,p.y,p.z]);
      assert(Number.isFinite(hit.shell.arc));
      assert.notEqual(hit.tx,p.x);
    }
    assert.equal(home.ciws.ammo,home.ciws.max);
    assert.equal(dome.max-dome.ammo,p.drone ? 0 : 1);
    assert.equal(laser.max-laser.ammo,p.drone ? 1 : 0);
    assert.equal(s.stats.intercepts,1);
    assert.equal(target.hp,500);
  }
});

test('a paid top-up adds only the missing rounds and preserves reload progress', () => {
  for (const [kind,tier,count,interval,reload] of [['dome',6,2,.65,6],['laser',8,3,.35,4]]) {
    const {s,home,enemy,target} = field(0);
    const rack = fit(s,home,kind);
    for (let i=0;i<=count;i++) incoming(s,enemy,target,tier);
    s.defend(home,dt);
    for (let i=1;i<count;i++) defend(s,home,interval);
    assert.equal(s.stats.intercepts,count);
    assert.equal(rack.ammo,0);
    assert.equal(rack.reload,reload);
    s.fly(4);
    assert.equal(s.drain().filter(e=>e.type==='boom').length,1);
    assert(target.hp<500);
    defend(s,home,reload/2);
    const midway=rack.reload;
    s.purse=1000;
    s.dawn();
    const quote=s.baseQuote(home.i,kind);
    assert.equal(quote.quantity,count);
    assert.equal(quote.ammo,rack.capacity-count);
    assert(quote.restock&&s.sellBase(home.i,kind));
    assert.equal(s.profit,quote.gain);
    assert.equal(rack.reload,midway);
    assert.equal(rack.ammo,0);
    assert.equal(rack.reserve,rack.capacity);
    s.nextDay();
    defend(s,home,reload/2);
    assert.deepEqual([rack.ammo,rack.reload],[count,0]);
    incoming(s,enemy,target,tier);
    defend(s,home,interval);
    assert.equal(s.stats.intercepts,count+1);
  }
});

test('every system exhausts finite stores and waits for a paid refill',()=>{
  for(const [kind,tier] of [['ciws',3],['dome',6],['laser',7],['patriot',16]]){
    const {s,home,enemy,target}=field(0);
    s.purse=2000;
    const rack=fit(s,home,kind);
    if(kind==='patriot'){
      s.stock(enemy,s.item(3,tier),1);
      s.hardwareStep(enemy,dt);
      enemy.hardware.ac130.flares=100;
    }else incoming(s,enemy,target,tier);
    // Stage the last loaded shot and one round left in storage. The final
    // automatic reload must not round up to a whole magazine.
    rack.ammo=1;rack.reserve=1;
    defend(s,home,2);
    assert.equal(rack.ammo,0);
    assert(rack.reload>0);
    defend(s,home,rack.reload+dt);
    assert.deepEqual([rack.ammo,rack.reserve],[1,0]);
    if(kind!=='patriot')incoming(s,enemy,target,tier);
    defend(s,home,2);
    assert.deepEqual([rack.ammo,rack.reserve,rack.reload],[0,0,0]);
    const extra=kind==='patriot'?null:incoming(s,enemy,target,tier);
    s.drain();
    defend(s,home,30);
    assert.equal(s.defenseAmmo(0,kind).ammo,0);
    assert(!s.drain().some(e=>['flare','intercept','sam'].includes(e.type)));
    if(extra)assert(!extra.done);
    s.dawn();
    const q=s.baseQuote(0,kind);
    assert(q.restock&&q.gain>0&&q.cost>0);
    assert.equal(q.capacity,q.quantity);
    assert(s.sellBase(0,kind));
    assert.equal(rack.ammo,0);
    assert.equal(rack.reserve,rack.capacity);
    assert(rack.reload>0);
    s.nextDay();
    defend(s,home,12);
    assert.equal(s.defenseAmmo(0,kind).ammo<rack.capacity,true);
    if(extra)assert(extra.done);
  }
});

test('an idle battery ignores friendly fire, distant shots and spent projectiles', () => {
  const {s, home, enemy, target} = field(0);
  for (const kind of ['dome','laser']) fit(s,home,kind);
  for (const tier of [5,7]) {
    incoming(s,home,target,tier);
    incoming(s,enemy,target,tier).x = 120;
    incoming(s,enemy,target,tier).done = true;
  }
  defend(s,home,3);
  assert.equal(s.stats.intercepts,0);
  for (const rack of Object.values(home.defense)) assert.equal(rack.ammo,rack.max);
});

test('EMP, shutdown, lost HQ and the between-wave screen stop all batteries', () => {
  const {s, home, enemy, target} = field(0);
  for (const kind of ['dome','laser','patriot']) fit(s,home,kind);
  fit(s,home,'ciws');
  s.stock(enemy,s.item(3,16),2);
  const shell = incoming(s,enemy,target,6), drone = incoming(s,enemy,target,7);
  s.emp = 8;
  defend(s,home,2);
  s.emp = 0;
  home.dependency = 25;
  assert(s.brick(0));
  defend(s,home,2);
  home.freeze = 0;
  const hp = home.gate;
  home.gate = 0;
  defend(s,home,2);
  home.gate = hp;
  s.dawn();
  defend(s,home,2);
  assert(!shell.done && !drone.done);
  assert.equal(s.stats.intercepts,0);
  for (const rack of Object.values(home.defense)) assert.equal(rack.ammo,rack.max);
  s.nextDay();
  defend(s,home,1.7);
  assert(shell.done && drone.done);
  assert.equal(home.defense.patriot.ammo,2);
});

test('Patriot avoids transports and cloaked aircraft, switches to AC-130 and never transfers its lock', () => {
  for (const side of [0,1]) {
    const {s,home,enemy} = field(side);
    const rack = fit(s,home,'patriot');
    s.deploy(enemy,'evac',7,8);
    s.stock(enemy,s.item(3,14),2);
    const quad = enemy.hardware.quad;
    defend(s,home,2);
    assert.equal(rack.ammo,3);
    quad.cloaked = false;
    defend(s,home,1.5);
    s.stock(enemy,s.item(3,16),1);
    defend(s,home,.3);
    assert.equal(rack.ammo,3);
    defend(s,home,1.4);
    assert.equal(rack.ammo,2);
    assert.equal(quad.hp,quad.max);
    const ac = enemy.hardware.ac130;
    assert(s.drain().some(e => e.type==='flare' && e.uid===ac.uid && e.flight===.46));
    s.damageHardware(ac,1000);
    defend(s,home,3.4);
    assert(quad.dead);
    assert.equal(rack.ammo,0);
    assert.equal(enemy.hardware.evac.hp,enemy.hardware.evac.max);
    assert.equal(enemy.powder,0);
  }
});
