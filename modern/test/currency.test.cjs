'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../engine.js');
require('../sim.js');
require('../tech.js');
require('../traffic.js');
require('../roster.js');
const { Sim, TUNE, LETTERS, fmt } = globalThis.WG;

test('one ledger unit equals $10M with compact signed M, B and T displays', () => {
  for (const [units, label] of [
    [1, '$10M'], [20, '$200M'], [99, '$990M'], [100, '$1B'],
    [101, '$1.01B'], [130, '$1.3B'], [170, '$1.7B'], [99999, '$999.99B'],
    [100000, '$1T'], [100500, '$1.01T'], [110000, '$1.1T'], [123456, '$1.23T']
  ]) {
    assert.equal(fmt(units), label);
    assert.equal(fmt(units, true), '+' + label);
    assert.equal(fmt(-units), '−' + label);
    assert.equal(fmt(-units, true), '−' + label);
  }
  assert.equal(fmt(0), '$0');
  assert.equal(fmt(-0, true), '$0');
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
