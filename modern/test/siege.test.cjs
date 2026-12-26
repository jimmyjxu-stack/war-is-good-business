'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const file of ['engine','sim','tech','traffic','roster']) require('../'+file+'.js');
const {TUNE:T, World:V} = WG;

function siege(side, day=4, seed=58) {
  const s = new WG.Sim(seed);
  while (s.day < day) {s.dawn(); s.nextDay()}
  s.eventT = s.letterT = 90;
  s.men.length = 0;
  for (const k of s.k) Object.assign(k, {alive:0,acc:0,queue:0,plague:90,ramT:90});
  const attacker = s.k[side], home = s.k[1-side], dir = side ? -1 : 1;
  s.lead = dir * .6;
  attacker.ramT = 0;
  s.siege(attacker, T.STEP);
  const tank = attacker.ram;
  tank.x = tank.px = dir * (V.GATE_X - T.TANK_STOP);
  s.lead = 0;
  s.drain();
  return {s,attacker,home,dir,tank};
}
function advance(s,seconds) {
  for (let i=0; i<Math.round(seconds/T.STEP); i++) s.step(T.STEP);
  return s.drain();
}
function reinforce(s,home) {
  for (const lane of [-5,-1,3]) s.squad(home.i,.2,lane);
}
function arm(s,home) {
  s.deliver({side:home.i,good:1,load:s.item(1),cost:s.cost(1),price:s.price(home.i,1)});
}

test('both HQs defend against a breacher without rockets, wreck it once and resume marching',()=>{
  for (const side of [0,1]) for (const seed of [2,58,93]) {
    const {s,home,attacker,dir,tank} = siege(side,4,seed);
    reinforce(s,home);
    const events = advance(s,5);
    const fire = events.filter(e=>e.type==='volley');
    assert(fire.length>=18 && fire.every(e=>e.side===home.i && e.armor));
    assert(!events.some(e=>e.type==='atshot'));
    assert(tank.hp>0 && tank.hp<tank.max);
    assert(home.gate<home.gateMax && home.gate>0);
    assert(s.men.every(u=>u.tgt===tank && !u.dead));
    assert.equal(advance(s,11).filter(e=>e.type==='ramdown').length,1);
    assert.equal(attacker.ram,null);
    assert.equal(s.hulks.length,1);
    assert(s.men.every(u=>u.tgt!==tank));
    advance(s,6);
    assert(s.men.some(u=>dir*(u.x-tank.x)<-5));
    assert.equal(s.hulks.length,0);
  }
});

test('an AP load accelerates the defense with two one-use rockets and no friendly fire',()=>{
  for (const side of [0,1]) {
    const {s,home,attacker,tank} = siege(side);
    reinforce(s,home);
    arm(s,home);
    const events = advance(s,4);
    assert.equal(events.filter(e=>e.type==='atshot').length,2);
    assert.equal(events.filter(e=>e.type==='athit' && e.hit).length,2);
    assert.equal(events.filter(e=>e.type==='ramdown').length,1);
    assert(tank.dead && !attacker.ram);
    assert.equal(s.stats.dead,0);
    assert(!s.men.some(u=>u.atAmmo || u.atAim));
  }
});

test('a truck sent during the siege pays once and arms defenders already in contact',()=>{
  for (const side of [0,1]) {
    const {s,home,tank} = siege(side);
    reinforce(s,home);
    const funds = s.purse, truck = s.idle();
    assert(s.send(home.i,1));
    const {cost,price} = truck;
    assert.equal(s.purse,funds-cost);
    const log = advance(s,8);
    const sale = log.findIndex(e=>e.type==='sale');
    assert(sale>0 && log.slice(0,sale).some(e=>e.type==='volley' && e.armor));
    assert(!log.slice(0,sale).some(e=>e.type==='atshot'));
    assert(log.slice(sale).some(e=>e.type==='athit' && e.hit));
    assert.equal(s.stats.sold,1);
    assert.equal(s.purse,funds+price-cost);
    assert(tank.dead && home.gate>0);
  }
});

test('a defender already touching the hull can make room for a newly delivered launcher',()=>{
  for (const side of [0,1]) {
    const {s,home,tank,dir} = siege(side);
    const u = s.spawn(home.i,1);
    Object.assign(u,{x:tank.x+dir*3.7,z:tank.z,born:3,cd:0,look:0});
    arm(s,home);
    assert(!s.antiArmor(u,T.STEP));
    const events = advance(s,3);
    assert.equal(events.filter(e=>e.type==='athit' && e.hit).length,1);
    assert.equal(u.atAmmo,0);
    assert(!u.atAim && u.tgt===tank);
    assert(events.some(e=>e.type==='volley' && e.armor));
  }
});

test('a nearby infantry escort does not distract the gate defense or take rifle splash',()=>{
  const {s,home,attacker,tank} = siege(0);
  const guard = s.spawn(home.i,1), escort = s.spawn(attacker.i,1);
  Object.assign(guard,{x:tank.x+4,z:tank.z,cd:0,look:0});
  Object.assign(escort,{x:tank.x+4,z:tank.z+2,cd:5});
  guard.tgt = escort;
  s.equip(guard,1,4);
  s.lead = .7;
  s.fight(T.STEP);
  assert.equal(guard.tgt,tank);
  assert(tank.hp<tank.max);
  assert.equal(escort.hp,T.HP);
});

test('gate defense respects obstacles, recall, shutdown, range and friendly armor',()=>{
  for (const mode of ['blocked','retreat','cut','distant','friendly']) {
    const {s,home,attacker,tank} = siege(0);
    const u = s.spawn(mode==='friendly'?attacker.i:home.i,1);
    Object.assign(u,{x:tank.x+5,z:tank.z,cd:0,look:0,spd:0});
    if (mode==='blocked') s.obstacles=[{x:tank.x+3,z:tank.z,length:.4,width:2,s:1,c:0}];
    if (mode==='retreat') home.rout=5;
    if (mode==='cut') {home.dependency=100; assert(s.brick(home.i))}
    if (mode==='distant') u.x=tank.x-18;
    const events=advance(s,1);
    assert(!events.some(e=>e.type==='volley'),mode);
    assert.equal(tank.hp,tank.max,mode);
    assert.notEqual(u.tgt,tank,mode);
  }
});

test('late armor is vulnerable to advanced weapons while unsupported guards risk losing HQ',()=>{
  const {tank:original} = siege(0,10);
  assert.equal(original.max,T.RAM_HP+25*T.RAM_DAYS);
  for (const side of [0,1]) for (const equipped of [false,true]) {
    const {s,tank,home} = siege(side,16);
    assert.equal(tank.max,original.max+6*T.RAM_DAYS);
    reinforce(s,home);
    if (equipped) arm(s,home);
    const events=advance(s,6);
    if (equipped) {
      assert(events.some(e=>e.type==='beam' && e.armor && e.side===home.i));
      assert(tank.dead && home.gate>0);
    } else {
      // A standard weapon shipment can arrive in just over four seconds.
      // Even on day 16 the buyer should survive long enough to receive it.
      assert(home.gate>0 && home.gate<home.gateMax && !tank.dead);
      assert(!events.some(e=>e.type==='fall'));
      events.push(...advance(s,18));
      const fall=events.findIndex(e=>e.type==='fall');
      assert(fall>0 && tank.hp>0 && tank.hp<tank.max);
      assert(!events.slice(fall).some(e=>e.type==='volley' && e.armor));
    }
  }
});

test('a real day 16 weapons truck can rescue an HQ after the tank has opened fire',()=>{
  for(const side of [0,1]){
    const {s,tank,home}=siege(side,16);
    reinforce(s,home);
    advance(s,1);
    const hp=home.gate;
    assert(hp<home.gateMax);
    s.purse=s.cost(1);
    assert(s.send(home.i,1));
    const events=advance(s,11);
    const sale=events.findIndex(e=>e.type==='sale'&&e.good===1&&e.side===home.i);
    const wreck=events.findIndex(e=>e.type==='ramdown');
    assert(sale>=0&&wreck>sale&&tank.dead);
    assert(home.gate>0&&home.gate<hp);
    assert.equal(s.phase,'war');
  }
});
