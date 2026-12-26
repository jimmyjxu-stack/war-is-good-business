'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['engine', 'sim', 'tech', 'traffic', 'roster']) require('../' + name + '.js');
const {Sim, TUNE: T} = WG;

function campaign(day = 3, purse = 4000) {
  const s = new Sim(89);
  while (s.day < day) { s.dawn(); s.nextDay(); }
  s.purse = purse;
  s.cond = null;
  s.eventT = s.letterT = 90;
  s.drain();
  return s;
}
function ticks(s, seconds) {
  for (let i = 0; i < Math.round(seconds / T.STEP); i++) s.step(T.STEP);
}
function strike(s, kind) {
  if (s.phase === 'war') s.dawn();
  s.tomorrow = null;
  assert.ok(s.selectOperation(kind));
  const cost = s.operation.cost;
  s.nextDay();
  s.eventT = s.letterT = 90;
  return cost;
}

test('orders unlock after day three, can be switched or cancelled, and charge once at day start', () => {
  const s = campaign(2);
  assert.equal(s.selectOperation('nuke'), false);
  s.dawn();
  assert.equal(s.selectOperation('emp'), false);
  assert.match(s.drain().find(e => e.type === 'deny').text, /day 3/);
  s.nextDay();
  s.dawn();
  assert.equal(s.selectOperation('unknown'), false);
  assert.ok(s.selectOperation('nuke'));
  assert.equal(s.operation.cost, 400);
  assert.ok(s.selectOperation('emp'));
  assert.equal(s.operation.cost, 200);
  assert.ok(s.selectOperation('emp'));
  assert.equal(s.operation, null);
  s.nextDay();
  assert.equal(s.purse, 4000);
  assert.equal(s.operationReady, 3);
  assert.ok(!s.drain().some(e => e.type === 'operation'));

  s.dawn();
  s.offers = [{id: 'axle'}];
  assert.ok(s.selectOperation('nuke'));
  assert.ok(s.buy('axle'));
  const cash = s.purse;
  assert.equal(cash, 4000 - s.offers[0].paid);
  assert.equal(s.operationQuote('nuke').cost, 400);
  assert.ok(s.selectOperation('emp'));
  ticks(s, 2);
  assert.deepEqual([s.purse, s.emp, s.fallout], [cash, 0, 0]);
  s.nextDay();
  s.nextDay();
  assert.deepEqual([s.purse, s.emp, s.fallout, s.operation], [cash - 200, 8, 0, null]);
  const strikes = s.drain().filter(e => e.type === 'operation');
  assert.deepEqual(strikes.map(e => [e.kind, e.cost]), [['emp', 200]]);
});

test('minimum fees and upgrades both protect the first load, including a blocked switch', () => {
  const s = campaign(3, 200);
  s.dawn();
  s.tomorrow = null;
  s.offers = [{id: 'axle'}];
  assert.ok(s.selectOperation('nuke'));
  assert.equal(s.operation.cost, 140);
  assert.equal(s.buy('axle'), false);
  assert.equal(s.purse, 200);
  assert.ok(s.selectOperation('emp'));
  assert.equal(s.operation.cost, 70);
  assert.ok(s.buy('axle'));
  assert.equal(s.selectOperation('nuke'), false);
  assert.equal(s.operation.kind, 'emp');
  assert.match(s.operationQuote('nuke').reason, /load a truck/);
  s.nextDay();
  assert.equal(s.purse, 40);
  assert.ok(s.send(0, 0));
  assert.ok(s.purse >= 4);
});

test('both strikes share a cooldown and a new campaign inherits no effects', () => {
  for (const [kind, available] of [['nuke', 6], ['emp', 5]]) {
    const s = campaign();
    strike(s, kind);
    while (s.day < available) {
      s.dawn();
      for (const order of ['nuke', 'emp']) {
        assert.equal(s.selectOperation(order), false);
        assert.ok(s.operationQuote(order).reason.includes('day ' + available));
      }
      s.nextDay();
    }
    s.dawn();
    assert.ok(s.selectOperation('nuke'));
    assert.ok(s.selectOperation('emp'));
    const next = new Sim(89);
    assert.deepEqual([next.operationReady, next.operation, next.emp, next.fallout], [3, null, 0, 0]);
  }
});

test('nuclear reset clears the wave and its projectiles, counts survivors once and remobilizes both sides', () => {
  const s = campaign(16);
  s.fight(T.STEP);
  s.kill(s.men[0]);
  const old = new Set(s.men), alive = s.k[0].alive + s.k[1].alive;
  for (const k of s.k) {
    s.fitDefense(k,"ciws");
    s.deliverMech(k.i, 16);
    s.stock(k, s.item(3), 6);
    s.stock(k, s.item(1), 4);
    s.receiveTech(k.i, s.item(1, 10));
    s.launch(k, s.men.find(u => u.s !== k.i && !u.dead), 8, 3, T.STEP);
    Object.assign(k, {gate: 73, rally: 8, plague: 6, decon: 8, ram: {s: k.i}});
    k.atKits.push(10);
  }
  s.tankRounds.push({side: 0, hq: true, damage: 100, remaining: .1});
  s.atRounds.push({side: 1});
  s.hulks.push({age: 1});
  s.wreckage.push({age: .2});
  s.front = 18;
  s.lead = .5;
  s.frontLine.fill(18);
  s.pact = {ban: 0, t: 8, fine: 123};
  strike(s, 'nuke');
  assert.deepEqual([s.today.dead, s.stats.dead], [alive, alive + 1]);
  assert.deepEqual([s.front, s.lead, s.fallout, s.emp], [0, 0, 15, 0]);
  assert.ok(s.frontLine.every(x => x === 0));
  assert.equal(s.pact.fine, 123);
  for (const a of [s.men, s.mechs, s.shots, s.tankRounds, s.atRounds, s.hulks, s.wreckage])
    assert.equal(a.length, 0);
  assert.equal(s.obstacles, WG.solidWrecks);
  for (const k of s.k) {
    assert.deepEqual([k.gate, k.ram, k.alive, k.queue, k.acc], [73, null, 0, 24, 0]);
    assert.deepEqual([k.rally, k.plague, k.decon, k.atKits.length, k.droneQueue, k.powder], [0, 0, 0, 0, 0, 0]);
    assert.ok(Object.values(k.supply).every(q => q.length === 0));
    assert.deepEqual(Object.keys(k.hardware).sort(), ['ciws', 'launcher']);
  }
  ticks(s, 2);
  assert.ok(s.k.every(k => k.alive > 0 && k.gate > 0));
  assert.ok(s.men.every(u => !old.has(u) && !old.has(u.tgt)));
  assert.ok(!s.drain().some(e => ['athit', 'tankhit', 'boom', 'crash'].includes(e.type)));
});

test('fallout pulses for 15 seconds, respects sealed suits and spares machinery', () => {
  const s = campaign(16);
  strike(s, 'nuke');
  for (const k of s.k) k.plague = 30;
  const exposed = s.spawn(0), sealed = s.spawn(1);
  exposed.spd = sealed.spd = 0;
  s.equip(sealed, 2, 12);
  const hp = sealed.hp, mech = s.deliverMech(1, 16);
  ticks(s, 1 - T.STEP);
  assert.deepEqual([exposed.hp, sealed.hp], [T.HP, hp]);
  s.step(T.STEP);
  assert.deepEqual([exposed.hp, sealed.hp], [T.HP - 4, hp - 1]);
  ticks(s, 14);
  assert.equal(s.fallout, 0);
  assert.ok(exposed.dead);
  assert.deepEqual([sealed.hp, mech.hp], [hp - 15, mech.max]);
  ticks(s, 2);
  assert.equal(sealed.hp, hp - 15);
});

test('decontamination protects only the receiving army and expires during ongoing fallout', () => {
  for (const [side, tier, seconds] of [[0, 11, 8], [1, 15, 12]]) {
    const s = campaign(tier);
    strike(s, 'nuke');
    const safe = s.spawn(side), other = s.spawn(1 - side);
    s.receiveTech(side, s.item(0, tier));
    for (let i = 0; i < seconds / T.STEP; i++) s.hazardStep(T.STEP);
    assert.equal(s.k[side].decon, 0);
    assert.deepEqual([safe.hp, other.hp], [T.HP, T.HP - 4 * seconds]);
    for (let i = 0; i < 1 / T.STEP; i++) s.hazardStep(T.STEP);
    assert.equal(safe.hp, T.HP - 4);
  }
});

test('only powered sealed suits reduce radiation damage and shutdowns remove that protection temporarily', () => {
  const s = campaign(12);
  strike(s, 'nuke');
  const sealed = s.spawn(0), older = s.spawn(0);
  s.equip(sealed, 2, 12);
  s.equip(older, 2, 10);
  const protectedHP = sealed.hp, olderHP = older.hp;
  s.k[0].dependency = 25;
  assert.ok(s.brick(0));
  ticks(s, 5);
  assert.equal(s.offline(0), false);
  assert.deepEqual([sealed.hp, older.hp], [protectedHP - 20, olderHP - 20]);
  ticks(s, 1);
  assert.deepEqual([sealed.hp, older.hp], [protectedHP - 21, olderHP - 24]);
});

test('EMP destroys both fleets and guided shots but leaves infantry and ballistic rounds in play', () => {
  const s = campaign(16);
  const infantry = [...s.men], machines = [];
  for (const k of s.k) {
    const target = s.men.find(u => u.s !== k.i);
    k.ram = {s: k.i};
    s.stock(k, s.item(3, 5), 3);
    s.stock(k, s.item(3, 10), 6);
    s.receiveTech(k.i, s.item(1, 10));
    machines.push(k.ram, k.hardware.jet, s.deliverMech(k.i, 12), s.deliverMech(k.i, 16));
    for (const tier of [5, 8, 10]) s.launch(k, target, tier, 3, T.STEP);
  }
  assert.equal(s.shots.length, 6);
  strike(s, 'emp');
  assert.deepEqual(s.men, infantry);
  assert.equal(s.stats.dead, 0);
  assert.equal(s.fallout, 0);
  assert.equal(s.mechs.length, 0);
  assert.ok(machines.every(m => m.dead));
  assert.equal(s.stats.hardwareLost, machines.length);
  assert.deepEqual(s.shots.map(p => p.tier), [5, 5]);
  for (const k of s.k) {
    assert.deepEqual([k.ram, k.air.jet, k.droneQueue, k.powder], [null, 0, 0, 3]);
    assert.deepEqual(k.supply.powder, [{tier: 5, n: 3}]);
    assert.ok(s.offline(k.i));
    assert.ok(!s.disabled(k.i, 3));
  }
});

test('EMP leaves infantry mobile and replacement mechs offline for exactly eight seconds', () => {
  const s = campaign(16);
  strike(s, 'emp');
  const soldier = s.men[0], start = soldier.x;
  s.equip(soldier, 1, 11);
  assert.equal(s.weaponPower(soldier), 1.55);
  const replacement = s.deliverMech(0, 14), x = replacement.x;
  s.k[0].dependency = 50;
  assert.equal(s.brick(0), false);
  assert.equal(s.usedBrick, false);
  ticks(s, 8 - T.STEP);
  assert.ok(soldier.x > start);
  assert.ok(s.offline(0) && s.offline(1));
  assert.equal(replacement.x, x);
  s.step(T.STEP);
  assert.equal(s.emp, 0);
  assert.ok(!s.offline(0) && !s.offline(1));
  assert.ok(s.weaponPower(soldier) > 1.55);
  s.step(T.STEP);
  assert.ok(replacement.x > x);
  assert.ok(s.brick(0));
});

test('neither strike reverses a paid sale or reprices a truck on the road across a tech unlock', () => {
  for (const kind of ['nuke', 'emp']) {
    const s = campaign(10), paid = s.idle(), initial = s.purse;
    assert.ok(s.send(0, 0));
    for (let i = 0; i < 150 && paid.state === 'out'; i++) s.step(T.STEP);
    assert.equal(paid.state, 'back');
    const outbound = s.idle(), load = s.item(1);
    assert.ok(s.send(1, 1));
    const {price, cost} = outbound;
    s.clock = T.DAY - .5;
    ticks(s, .5);
    assert.equal(s.phase, 'dawn');
    assert.equal(paid.state, 'back');
    assert.ok(outbound.trip.started && outbound.state === 'out');
    const at = outbound.trip.at, paidGain = paid.price - paid.cost;
    s.drain();
    const fee = strike(s, kind);
    assert.notEqual(s.item(1), load);
    assert.equal(outbound.trip.at, at);
    assert.equal(s.purse, initial + paidGain - cost - fee);
    ticks(s, 10);
    const sales = s.drain().filter(e => e.type === 'sale');
    assert.equal(sales.length, 1);
    assert.equal(sales[0].load, load);
    assert.equal(sales[0].price, price);
    assert.equal(s.today.profit, price - cost);
    assert.equal(s.profit, paidGain + price - cost);
    assert.equal(s.purse, initial + s.profit - fee);
    assert.equal(s.stats.sold, 2);
    assert.ok([paid, outbound].every(w => w.state === 'idle'));
  }
});
