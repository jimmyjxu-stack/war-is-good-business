'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../engine.js');
require('../sim.js');
require('../tech.js');
require('../traffic.js');
require('../roster.js');
const { Sim, TUNE, LETTERS, fmt, fmtExact, rank } = globalThis.WG;

test('compact money uses at most one decimal and carries into trillions', () => {
  for (const [units, label] of [
    [1, '$10M'], [20, '$200M'], [99, '$990M'], [100, '$1B'],
    [101, '$1B'], [105, '$1.1B'], [130, '$1.3B'], [170, '$1.7B'],
    [3264, '$32.6B'], [99994, '$999.9B'], [99995, '$1T'], [99999, '$1T'],
    [100000, '$1T'], [100500, '$1T'], [105000, '$1.1T'], [123456, '$1.2T']
  ]) {
    assert.equal(fmt(units), label);
    assert.equal(fmt(units, true), '+' + label);
    assert.equal(fmt(-units), '−' + label);
    assert.equal(fmt(-units, true), '−' + label);
  }
  assert.equal(fmt(0), '$0');
  assert.equal(fmt(-0, true), '$0');
  assert.equal(fmtExact(3264), '$32.64B');
  assert.equal(fmtExact(-99999), '−$999.99B');
  assert.equal(fmtExact(123456, true), '+$1.23456T');
  assert.equal(rank(99999).more, 1);
  assert.equal(rank(100000).name, 'Trillionaire');
});

test('inflation slows down and stops after the final tier, including radio stakes', () => {
  const sim = new Sim(89);
  for (const day of [1, 5, 10, 16, 25]) {
    sim.day = day;
    const scale = 1 + .03 * (Math.min(day, 16) - 1);
    assert.equal(sim.cost(0), Math.round(sim.item(0).cost * scale));
    assert.equal(sim.price(0, 1), Math.round(sim.item(1).sell * scale));
  }
  assert.equal(sim.marketScale(25, TUNE.LETTER_DAY), sim.marketScale(16, TUNE.LETTER_DAY));
});

test('equal rounded prices cannot bypass the actual cash requirement', () => {
  const sim = new Sim(89);
  sim.day = 10;
  const cost = sim.cost(3);
  sim.purse = cost - 1;
  assert.equal(fmt(sim.purse), fmt(cost));
  assert.equal(sim.send(0, 3), false);
  assert.equal(sim.purse, cost - 1);
  sim.purse++;
  assert.equal(sim.send(0, 3), true);
  assert.equal(sim.purse, 0);
});

test('a late delivery can cross $1T with the full quoted margin intact', () => {
  const sim = new Sim(89);
  sim.day = 16;
  sim.earn(99990);
  const before = sim.purse, margin = sim.price(0, 1) - sim.cost(1);
  assert.equal(fmt(sim.profit), '$999.9B');
  assert.ok(sim.send(0, 1));
  assert.equal(rank(sim.profit).next, 'Trillionaire');
  for (let step = 0; step < 200 && !sim.stats.sold; step++) sim.economy(TUNE.STEP);
  assert.equal(sim.stats.sold, 1);
  assert.equal(sim.profit, 99990 + margin);
  assert.equal(sim.purse, before + margin);
  assert.equal(fmt(sim.profit), '$1T');
  assert.equal(rank(sim.profit).name, 'Trillionaire');
});

test('the depot protects tomorrow’s first shipment after a discount expires', () => {
  const sim = new Sim(89);
  sim.day = 4;
  sim.cond = {id: 'harvest'};
  sim.costMul[0] = 1.3;
  const today = sim.cost(0);
  sim.dawn();
  sim.tomorrow = null;
  sim.offers = [{id: 'axle'}];
  const reserve = sim.breadMin() + 4;
  assert.ok(reserve > today + 4);
  sim.purse = sim.upCost('axle') + reserve - 1;
  assert.equal(sim.buy('axle'), false);
  sim.purse++;
  assert.equal(sim.buy('axle'), true);
  sim.nextDay();
  assert.equal(sim.cost(0), reserve - 4);
  assert.equal(sim.send(0, 0), true);
});

test('one late emergency loan can still cover a logistics dispatch', () => {
  const sim = new Sim(89);
  sim.day = 16;
  sim.costMul[0] = 2;
  sim.purse = 0;
  sim.step(TUNE.STEP);
  const loan = sim.drain().find(e => e.type === 'loan');
  assert.equal(sim.loans, 1);
  assert.ok(loan.amount > 80);
  assert.equal(sim.purse, loan.amount);
  assert.equal(sim.profit, -loan.penalty);
  assert.equal(loan.penalty, Math.ceil(1.25 * loan.amount));
  assert.equal(sim.send(1, 0), true);
});

test('dispatch quotes, sales, upgrades and emergency credit retain numeric ledger values', () => {
  const sim = new Sim(89);
  assert.equal(sim.purse, 130);
  assert.equal(fmt(sim.purse), '$1.3B');
  assert.equal(fmt(sim.upCost('wagon')), '$1.7B');
  assert.ok(sim.send(0, 0));
  const dispatch = sim.drain().find(e => e.type === 'dispatch');
  assert.deepEqual([dispatch.cost, dispatch.price, sim.purse], [20, 40, 110]);
  assert.deepEqual([fmt(dispatch.cost), fmt(dispatch.price)], ['$200M', '$400M']);
  for (let i = 0; i < 110; i++) sim.step(TUNE.STEP);
  const sale = sim.drain().find(e => e.type === 'sale');
  assert.deepEqual([sale.price, sale.gain, sim.profit, sim.purse], [40, 20, 20, 150]);
  assert.equal(fmt(sale.gain, true), '+$200M');
  const broke = new Sim(89);
  broke.purse = 0;
  broke.step(TUNE.STEP);
  assert.ok(broke.drain().some(e => e.type === 'loan'));
  assert.deepEqual([broke.purse, broke.profit, broke.today.profit], [80, -100, -100]);
  assert.equal(fmt(broke.purse, true), '+$800M');
  assert.equal(fmt(broke.profit, true), '−$1B');
});

test('all radio variants and hints quote the corresponding fees, payouts and stakes', () => {
  const sim = new Sim(89);
  assert.ok(sim.send(0, 0));
  for (let i = 0; i < 20; i++) sim.step(TUNE.STEP);
  assert.ok(sim.onRoad());
  const amounts = text => text.match(/\$\d+(?:\.\d+)?[MBT]?/g) || [];
  for (const bid of [55, 135, 123450]) {
    let checked = 0;
    for (const template of LETTERS) {
      const offer = template.make(sim, 0, bid);
      const quote = {
        secrets: [bid], exclusive: [offer.n], clerk: [Math.round(bid * .7)],
        truce: [Math.round(bid * .6)], brigands: [offer.fee], commission: [offer.pay],
        wager: [offer.win, offer.lose], horses: [offer.fee], relics: [offer.pay], scribe: [offer.fee]
      }[template.id] || [];
      const hint = {
        exclusive: [offer.n * 2], brigands: [offer.w?.price], commission: [offer.pay]
      }[template.id] || [];
      for (const text of offer.text) {
        assert.deepEqual(amounts(text), quote.map(n => fmt(n)), template.id);
        checked += quote.length;
      }
      assert.deepEqual(amounts(offer.hint), hint.map(n => fmt(n)), template.id);
      checked += hint.length;
    }
    assert.equal(checked, 36);
  }
});

test('a signed embargo and its breach pay exactly the amounts shown on the radio', () => {
  const sim = new Sim(89);
  sim.purse = 2000;
  const template = LETTERS.find(t => t.id === 'exclusive');
  const offer = template.make(sim, 0, 55);
  sim.letter = {id: template.id, s: 0, turn: 0, ...offer};
  assert.ok(sim.answer(0));
  const accepted = sim.drain().find(e => e.type === 'answered');
  assert.equal(accepted.gain, 75);
  assert.ok(offer.text.every(text => text.includes(fmt(accepted.gain))));
  assert.ok(sim.send(1, 0));
  const breach = sim.drain().find(e => e.type === 'breach');
  assert.equal(breach.fine, 150);
  assert.ok(offer.hint.includes(fmt(breach.fine)));
  assert.equal(fmt(sim.profit), '−$750M');
});
