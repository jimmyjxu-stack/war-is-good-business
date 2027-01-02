'use strict';
// Measures Rift War with scripts, not people. Two parts:
//   node modern/test/rift-balance.cjs counters   each branch against each, per tier
//   node modern/test/rift-balance.cjs pace       how long three kinds of player need
// `npm test` does not run this file. The short checks are in rift.test.cjs.
for (const f of ['engine', 'borrowed', 'traffic', 'freight', 'sim', 'tech', 'rift-text', 'rift', 'rift-battle']) require('../' + f + '.js');
const R = WG.RIFT, {arm, arms, BRANCHES, nodes, byId} = R;

// One side fields branch x on a schedule and the other answers with branch y.
// The result is the average lead of the first side, from -1 to 1. No economy.
const EVERY = [9, 11, 18, 12];
function duel(seed, x, y, swap, seconds = 100) {
  const s = new WG.Duel(seed), a = swap ? 1 : 0;
  s.economy = () => {};
  s.fall = () => {};
  let sum = 0, n = 0;
  for (let i = 0; i < 20 * seconds; i++) {
    for (const [side, b, t] of [[a, ...x], [1 - a, ...y]]) if (b >= 0 && i % (20 * EVERY[b]) === 40) s.fieldArm(arm(side, b, t));
    s.step(.05);
    s.drain();
    for (const k of s.k) k.gate = k.gateMax;
    if (i > 20 * 30) { sum += a ? -s.lead : s.lead; n++; }
  }
  return sum / n;
}
const versus = (b, c, tier, runs = 4) => { let v = 0; for (let k = 0; k < runs; k++) v += duel(11 + k * 7, [b, tier], [c, tier], k % 2); return v / runs; };

// A player acts every few seconds, prefers open orders and the best margin,
// and visits the lab now and then.
const PLAYERS = {
  keen:{every:1.1, order:.95, smart:.9, lab:3}, normal:{every:2.2, order:.8, smart:.6, lab:6}, casual:{every:3.6, order:.6, smart:.4, lab:12}
};
function play(seed, {every, order, smart, lab}, minutes = 95) {
  const s = new WG.Duel(seed), r = WG.rng(seed * 77 + 1), log = [], start = [s.gold, s.purse];
  let act = 1, shop = lab;
  const value = (a, n) => a.side ? n : n * s.exchange;
  for (let i = 0; i < 20 * 60 * minutes && s.owned.size < nodes.length; i++) {
    s.step(.05);
    if (s.phase === 'rebuild') s.rebuild();
    for (const e of s.drain()) if (e.type === 'research') log.push([s.time, e.id]);
    if ((act -= .05) <= 0) {
      act = every * r.range(.6, 1.4);
      if (s.idle()) {
        const open = s.orderFor.filter(o => o && !s.whyNot(o.id)), stock = Object.values(arms).filter(a => !s.whyNot(a.id));
        if (open.length && r() < order) s.sell(r.pick(open).id);
        else if (stock.length) s.sell(r() < smart ? stock.sort((a, b) => value(b, s.priceOf(b.id) - s.costOf(b.id)) - value(a, s.priceOf(a.id) - s.costOf(a.id)))[0].id : r.pick(stock).id);
      }
    }
    if ((shop -= .05) <= 0) {
      shop = lab * r.range(.6, 1.4);
      const ready = s.ready(), cost = id => value({side:byId[id].pays}, s.nodeCost(id)), next = s.nextNode();
      if (ready.length) s.research(r() < .7 ? ready.sort((a, b) => cost(a) - cost(b))[0] : r.pick(ready));
      else if (next) {
        const p = next.node.pays;
        if (s.balance(p) < next.cost && s.balance(1 - p) * (p ? s.exchange : 1 / s.exchange) * .9 > next.cost * .35) s.trade(1 - p, .25);
      }
    }
  }
  const times = [0, ...log.map(l => l[0])], gap = Math.max(...times.slice(1).map((t, i) => t - times[i]));
  return {done:s.owned.size === nodes.length, minutes:s.time / 60, early:log.filter(l => l[0] < 600).length, gap, collapses:s.stats.collapses, rounds:s.day, advances:s.advances, start, log};
}
module.exports = {duel, versus, play, PLAYERS};

if (require.main === module) {
  const what = process.argv[2] || 'counters';
  if (what === 'counters') {
    console.log('Lead of the row over the column. 1 is the enemy gate.');
    for (let t = 1; t <= 4; t++) {
      console.log('\nTier ' + R.ROMAN[t] + BRANCHES.map(b => b.id.padStart(9)).join(''));
      BRANCHES.forEach((b, i) => console.log(b.id.padEnd(6) + BRANCHES.map((_, j) => versus(i, j, t).toFixed(2).padStart(9)).join('')));
    }
  } else for (const [name, p] of Object.entries(PLAYERS)) for (const seed of [1, 2]) {
    const g = play(seed, p);
    console.log(name.padEnd(7), 'seed', seed, g.done ? 'owns everything after ' + g.minutes.toFixed(1) + ' min' : 'not done in ' + g.minutes.toFixed(0) + ' min', '|', g.early, 'upgrades in 10 min | longest wait', Math.round(g.gap) + ' s |', g.collapses, 'collapses |', g.rounds, 'rounds |', g.advances, 'loans');
  }
}
