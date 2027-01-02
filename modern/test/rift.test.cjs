'use strict';
// Rift War: two research trees with matched counters, and the credits and gold loop.
// rift-balance.cjs measures the same rules at length. These checks are the short ones.
const assert = require('node:assert/strict'), test = require('node:test'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {versus, play, PLAYERS} = require('./rift-balance.cjs');
const R = WG.RIFT, {arms, nodes, byId, BRANCHES, SIDES, TUNING, MYSTIC, HUMAN} = R, all = Object.values(arms);
const STEP = .05;
const run = (s, seconds, each) => { const seen = []; for (let i = 0; i < seconds / STEP; i++) { s.step(STEP); each?.(s); seen.push(...s.drain()); } return seen; };
// A war with no market noise, no orders and no fighting, for checks on money alone.
const calm = (seed = 3) => { const s = new WG.Duel(seed); s.market = s.ordersStep = () => {}; s.fall = () => {}; return s; };
const own = (s, ...ids) => { for (const id of ids) s.owned.add(id); s.bought = s.owned.size - R.START.length; return s; };

test('both sides sell the same number of weapons, on the same rungs and for the same worth', () => {
  assert.equal(all.length, 32);
  for (const a of all) {
    const b = R.equal(a);
    assert.equal(b.side, 1 - a.side);
    assert.equal(R.equal(b), a);
    assert.deepEqual([b.branch, b.tier, b.n], [a.branch, a.tier, a.n]);
    for (const key of ['cost', 'sell']) assert.equal(a.side === MYSTIC ? a[key] * R.PAR : a[key], b.side === MYSTIC ? b[key] * R.PAR : b[key], a.id + ' ' + key);
  }
  assert.equal(nodes.filter(n => n.tree === MYSTIC).length, nodes.filter(n => n.tree === HUMAN).length);
  for (const n of nodes.filter(n => n.kind === 'fork' && n.tree === MYSTIC)) {
    const twin = nodes.find(m => m.kind === 'fork' && m.tree === HUMAN && m.effect === n.effect);
    assert.equal(twin.base, n.base * R.PAR);
    assert.equal(twin.text, n.text);
  }
});

test('every weapon has one counter on the other side and is the counter of one', () => {
  const answers = new Set();
  for (const a of all) {
    const c = R.counter(a), v = R.victim(a);
    assert.equal(c.side, 1 - a.side);
    assert.equal(c.tier, a.tier);
    assert.equal(R.victim(c), a);
    assert.equal(R.counter(v), a);
    assert.notEqual(c.branch, a.branch);
    answers.add(c.id);
  }
  assert.equal(answers.size, 32);
});

test('every weapon, branch and upgrade has words, a model and a shop picture', () => {
  const pack = path.resolve(__dirname, '..');
  const drawn = ['troops', 'beasts', 'machines', 'turrets'].map(f => fs.readFileSync(path.join(pack, 'rift-' + f + '.js'), 'utf8')).join('');
  for (const a of all) {
    assert(a.name && a.label && a.detail, a.id + ' needs words');
    assert(a.label.length <= 16, a.label + ' is too long for a tile');
    assert(fs.existsSync(path.join(pack, 'assets', a.art + '.webp')), a.id + ' needs a picture');
    if (a.branch) assert(drawn.includes(a.id), a.id + ' needs a model');
  }
  for (const n of nodes) assert(n.name && n.text, n.id + ' needs words');
  for (const g of R.GOALS) assert(g.title, g.id + ' needs a title');
});

test('each counter wins its own match on the field at every tier', () => {
  // Troops clear the sky, strikes crack heavies and heavies break defenses.
  // Defenses hold troops instead of driving them back, so they get their own check below.
  for (let tier = 1; tier <= 4; tier++) for (const [row, column] of [[0, 3], [3, 1], [1, 2]])
    assert(versus(row, column, tier, 2) > .08, `${BRANCHES[row].id} should beat ${BRANCHES[column].id} at tier ${tier}`);
});

test('a hazard field destroys a crowd of soldiers and barely scratches a heavy', () => {
  for (const id of ['flame', 'ember', 'grid', 'obelisk']) {
    const field = arms[id], foe = 1 - field.side;
    const send = branch => {
      const s = new WG.Duel(5); s.economy = () => {}; s.fall = () => {};
      s.fieldArm(field); run(s, 6);
      const felled = s.stats.dead;
      for (let i = 0; i < 2; i++) s.fieldArm(R.arm(foe, branch, field.tier));
      run(s, 30);
      return branch ? s.mechs.filter(m => m.s === foe).length : s.stats.dead - felled;
    };
    const dead = send(0);
    assert(dead >= 20, id + ' should clear a crowd, it felled ' + dead);
    assert(send(1) > 0, id + ' should not stop a heavy');
  }
});

test('a war starts with one weapon a side, and nothing else can be sold without research', () => {
  const s = calm();
  assert.deepEqual([...s.owned].sort(), ['acolyte', 'rifle']);
  s.gold = s.purse = 1e6;
  for (const a of all) assert.equal(s.whyNot(a.id), s.owns(a.id) ? '' : 'Research it first', a.id);
  assert.equal(s.sell('tank'), false);
  assert(s.research('tank'));
  assert(s.sell('tank'));
  // Better goods need the cheaper ones first.
  assert.equal(s.nodeWhy('colossus'), 'Needs ' + byId.siegesuit.name);
  assert.match(s.nodeWhy('dogs'), /^Needs 3 /);
});

test('every upgrade can be reached, whatever order they are bought in', () => {
  for (const seed of [1, 2, 3]) {
    const s = calm(seed), r = WG.rng(seed);
    for (let i = 0; i < nodes.length; i++) {
      s.gold = s.purse = 1e9;
      const ready = s.ready();
      if (!ready.length) break;
      assert(s.research(r.pick(ready)));
    }
    assert.equal(s.owned.size, nodes.length);
    assert.equal(s.wagons.length, 7);
    assert.equal(s.nextNode(), null);
    assert(s.canRefine(MYSTIC) && s.refine(MYSTIC), 'research money still has somewhere to go');
  }
});

test('the second choice of a pair costs double', () => {
  const s = own(calm(), 'exo', 'tank', 'sentry', 'mortar');
  const first = s.nodeCost('human-mend');
  own(s, 'human-haste');
  assert.equal(s.nodeCost('human-mend'), first * 2);
});

test('a sale pays what the tile showed: credits on delivery, gold when the truck is home', () => {
  for (const [id, side] of [['rifle', HUMAN], ['acolyte', MYSTIC]]) {
    const s = calm(), start = s.balance(side), cost = s.costOf(id), price = s.priceOf(id);
    assert(price > cost);
    assert(s.sell(id));
    assert.equal(s.balance(side), start - cost);
    s.checkGoal = () => {};
    let sold = null, home = null;
    for (let i = 0; i < 20 / STEP && (sold === null || home === null); i++) {
      s.step(STEP);
      for (const e of s.drain()) { if (e.type === 'sale') sold = s.balance(side); if (e.type === 'gold') home = s.balance(side); }
      if (side === HUMAN && sold !== null) home = sold;
    }
    assert.equal(sold, side === HUMAN ? start - cost + price : start - cost, id + ' at the drop');
    assert.equal(home, start - cost + price, id + ' at the depot');
  }
});

test('whatever one side fields, the other asks for the answer and pays more for it', () => {
  const s = own(calm(), 'sentry', 'totem');
  s.provoke(arms.acolyte);
  assert.equal(s.orderFor[HUMAN].id, 'sentry');
  const plain = Math.round(arms.sentry.sell);
  assert.equal(s.priceOf('sentry'), Math.round(plain * TUNING.COUNTER));
  // Without the right weapon the order points at the research instead.
  s.orderFor = [null, null];
  s.provoke(arms.sentry);
  assert.equal(s.orderFor[MYSTIC].wish, 'golem');
  assert(s.wished.has('golem'));
  s.purse = 1e4;
  const before = s.streak;
  s.orderFor[HUMAN] = {id:'rifle', mult:1.6, t:5, max:26, against:'stars'};
  s.sell('rifle');
  assert.equal(s.streak, before + 1);
});

test('selling the same thing again and again pays less, and variety recovers it', () => {
  const s = calm(); s.purse = 1e4;
  const first = s.priceOf('rifle');
  s.sell('rifle'); s.sell('rifle');
  const now = s.priceOf('rifle');
  assert(now < first * .7);
  run(s, 30);
  assert(s.priceOf('rifle') > now);
});

test('the exchange keeps a fee, moves against big trades and never makes free money', () => {
  const s = calm(); own(s, 'changer'); s.gold = 1000; s.purse = 5000;
  const worth = s.worth(), rate = s.exchange, q = s.tradeQuote(MYSTIC, .5);
  assert(s.trade(MYSTIC, .5));
  assert.deepEqual([s.gold, s.purse], [1000 - q.give, 5000 + q.get]);
  assert(s.exchange < rate);
  for (let i = 0; i < 40; i++) s.trade(i % 2, [.1, .25, .5][i % 3]);
  assert(s.purse + s.gold * rate < worth, 'trading in circles loses money');
  const t = new WG.Duel(9);
  run(t, 400);
  assert(Math.max(...t.rateLog) > Math.min(...t.rateLog) * 1.15, 'the rate should visibly move');
  assert(t.exchange >= TUNING.RATE_MIN && t.exchange <= TUNING.RATE_MAX);
});

test('research never leaves a player with nothing to sell, and a stuck one gets a loan', () => {
  const s = calm(); s.gold = 0; s.purse = s.nodeCost('tank') + 2;
  assert.equal(s.nodeWhy('tank'), 'Keep enough for one load');
  s.gold = s.purse = 0;
  const seen = run(s, 1);
  assert(seen.some(e => e.type === 'advance'));
  assert.equal(s.whyNot('rifle'), '');
});

test('a fallen headquarters is a bill, and the war and all research go on', () => {
  const s = own(calm(), 'tank', 'golem');
  delete s.fall;
  s.fall(HUMAN);
  assert.equal(s.phase, 'war', 'the first rounds are sheltered');
  s.day = 5; s.gold = 500; s.purse = 2000; s.streak = 4;
  s.fall(HUMAN);
  assert.equal(s.phase, 'rebuild');
  assert.equal(s.whyNot('rifle'), 'Market closed');
  // Leaving the page during the bill does not get anyone out of it.
  const left = new WG.Duel(4, JSON.parse(JSON.stringify(s.save())));
  assert(s.rebuild());
  assert.deepEqual([s.gold, s.purse, s.phase, s.streak], [420, 1680, 'war', 0]);
  assert.deepEqual([left.gold, left.purse, left.streak], [420, 1680, 0]);
  assert(s.owns('tank') && s.owns('golem'));
  assert.equal(s.mechs.length + s.flyers.length, 0);
  run(s, 5);
});

test('a saved war comes back whole, with loads on the road paid', () => {
  const s = own(calm(), 'tank', 'golem', 'sentry', 'truck4');
  s.day = 7; s.gold = 300; s.purse = 1500; s.levels = [0, 0]; s.goalAt = 4;
  s.k[1].gate = s.k[1].gateMax * .5;
  const price = s.priceOf('tank'), cost = s.costOf('tank');
  s.sell('tank');
  const t = new WG.Duel(99, JSON.parse(JSON.stringify(s.save())));
  assert.deepEqual([t.day, t.gold, t.purse, t.goalAt, t.bought], [7, 300, 1500 - cost + price, 4, 4]);
  assert.deepEqual([...t.owned].sort(), [...s.owned].sort());
  assert.equal(t.wagons.length, 4);
  assert(Math.abs(t.k[1].gate / t.k[1].gateMax - .5) < .02);
  assert.equal(t.k[0].gate, t.k[0].gateMax);
  for (const junk of [{}, {owned:['nope', 'tank'], day:-3, gold:'x', exchange:1e9, levels:null}]) {
    const u = new WG.Duel(1, junk);
    assert(u.day >= 1 && u.gold > 0 && u.exchange <= TUNING.RATE_MAX && !u.owns('nope'));
    run(u, 2);
  }
});

test('the same seed and the same sales give the same war', () => {
  const war = () => { const s = new WG.Duel(21); let t = 0; run(s, 90, s => { if (t++ % 90 === 0) for (const id of ['rifle', 'acolyte']) if (!s.whyNot(id)) s.sell(id); }); return [s.gold, s.purse, s.exchange, s.lead, s.men.length, s.stats.dead]; };
  assert.deepEqual(war(), war());
});

test('paid goals teach selling to both sides, then research, and always leave a next one', () => {
  const ids = R.GOALS.map(g => g.id);
  assert.deepEqual(ids.slice(0, 3), ['human', 'mystic', 'first']);
  const s = new WG.Duel(8);
  // The first two sales and their goals pay for a first upgrade.
  let t = 0;
  run(s, 60, s => { if (t++ % 20 === 0) for (const id of ['rifle', 'acolyte']) if (!s.whyNot(id)) s.sell(id); });
  assert(s.goalAt >= 2);
  assert(s.ready().length > 0, 'a first upgrade should be affordable within a minute');
});

test('a normal player owns everything in about an hour and never waits long for the next upgrade', {timeout:120000}, () => {
  const g = play(1, PLAYERS.normal);
  assert(g.done, 'not finished after ' + g.minutes + ' minutes');
  assert(g.minutes > 45 && g.minutes < 70, g.minutes + ' minutes');
  assert(g.early >= 15, 'only ' + g.early + ' upgrades in the first ten minutes');
  assert(g.gap < 240, 'waited ' + g.gap + ' seconds for one upgrade');
});

test('the classic simulation does not know that Rift War exists', () => {
  const load = files => {
    const box = vm.createContext({console, Math, performance, Uint8Array, Float32Array});
    for (const f of files) vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', f + '.js'), 'utf8'), box, f);
    return vm.runInContext(`(() => { const s = new WG.Sim(77, WG.CAUSES[0].id); const out = [];
      for (let i = 0; i < 2400; i++) { if (i % 100 === 0) s.send(i / 100 % 2, 0); s.step(.05); s.drain(); if (i % 400 === 399) out.push([s.cash, s.lead, s.men.length, s.stats.dead, s.time]); }
      return JSON.stringify(out); })()`, box);
  };
  const core = ['engine', 'borrowed', 'traffic', 'freight', 'sim', 'tech'];
  assert.equal(load(core), load([...core, 'rift-text', 'rift', 'rift-battle']));
});
