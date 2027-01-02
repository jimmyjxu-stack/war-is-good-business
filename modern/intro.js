// First contact: a live battle behind the title, two generals who talk over
// the first day, and a first contract with three paid tasks. Cargo buttons
// work from the first frame. Nothing here changes the plain simulation.
((game) => {
  'use strict';
  const DAY = 12, STEP = 1 / 20, PREROLL = 7;

  // A busy day 12, built in small slices so the title never stalls.
  function* stage() {
    const g = new game.Sim(77);
    for (let d = 1; d < DAY; d++) { g.phase = 'dawn'; g.nextDay(); }
    for (const side of [0, 1]) {
      supply(g, side);
      for (let n = 0; n < 4; n++) g.squad(side, 24 + n * 6);
    }
    g.eventT = g.letterT = g.wantT = 999;
    g.drain();
    for (let i = 0; i < PREROLL / STEP; i++) {
      g.step(STEP);
      g.drain();
      yield;
    }
    return g;
  }
  function supply(g, side) {
    for (let good = 0; good < 4; good++) for (let n = 0; n < 2; n++)
      g.deliver({side, good, load:g.item(good), price:0, cost:0, rackLevel:0});
  }
  // Slow camera passes along the front, one after another.
  const PASSES = [
    {t:9, x:[-9, 9], z:[2, -1], dist:[37, 33], yaw:[.5, -.1], low:[.9, .8]},
    {t:8, x:[22, 12], z:[4, 2], dist:[38, 44], yaw:[-.5, -.2], low:[.85, .6]},
    {t:8, x:[-22, -12], z:[4, 2], dist:[38, 44], yaw:[.5, .2], low:[.85, .6]}
  ];
  const mix = ([a, b], u) => a + (b - a) * u;
  function pass(time, portrait) {
    let t = time % PASSES.reduce((n, p) => n + p.t, 0), p = PASSES[0];
    for (p of PASSES) { if (t < p.t) break; t -= p.t; }
    const u = t / p.t;
    return {x:mix(p.x, u), z:mix(p.z, u) + (portrait ? 5 : 0), dist:mix(p.dist, u) * (portrait ? 1.25 : 1), yaw:mix(p.yaw, u), low:mix(p.low, u)};
  }

  // Lines shown above each headquarters. At most eight words, one at a time.
  const WAITING = [
    [0, 'You’re the supplier? We’re out of lunch.'], [1, 'So are we. Same price.'],
    [0, 'I have a budget and no bread.'], [1, 'I can smell the rations.'],
    [0, 'Any truck will do. Really.'], [1, 'My army is eating the sandbags.']
  ];
  // Each pair is [East says, West says].
  const FED = ['Eight new men. All hungry.', 'Lunch! This never happened.'];
  const JEALOUS = ['I saw that truck.', 'I saw that truck.'];
  const BOTH = ['You feed them too? Smart. Terrible.', 'You sell to them too? Respect.'];
  const AHEAD = ['I’m winning! Charge me more!', 'I’m winning! Money is no object!'];
  const BEHIND = ['If I lose, you lose a customer.', 'If I lose, you lose a customer.'];
  const SUNSET = ['Same time tomorrow?', 'Bring more rifles.'];

  // Paid tasks for the first day. The money is an advance: it can be spent at
  // once and does not count as profit.
  const losing = g => g.lead > 0 ? 1 : 0, name = side => side ? 'West' : 'East';
  const TASKS = Object.freeze([
    {id:'first', cash:5, title:() => 'Send lunch to either army', aid:() => 2, good:0, done:() => true},
    {id:'other', cash:10, title:(g, s) => 'Now feed ' + name(1 - s.first), aid:(g, s) => 1 - s.first, good:0, done:(e, g, s) => e.side === 1 - s.first},
    // Early on the front is nearly level, so the army named first stays until the other one is clearly behind.
    {id:'behind', cash:15, title:(g, s) => (s.far ? name(s.help) + ' is losing. Send it' : 'Keep it even. Send ' + name(s.help)) + ' anything', aid:(g, s) => s.help, good:-1, done:(e, g, s) => e.side === s.help || e.side === losing(g)}
  ].map(Object.freeze));
  const FINISH = Object.freeze({day:3, cash:50});

  function contract() {
    const s = {n:0, first:0, help:-1, far:false, low:false, advance:0, done:false};
    const watch = g => {
      if (s.help < 0 || s.help !== losing(g) && Math.abs(g.lead) > .25) s.help = losing(g);
      s.far = s.help === losing(g) && Math.abs(g.lead) > (s.far ? .1 : .16);
    };
    // After the three tasks the goal stays on the screen until the contract pays out.
    const keep = g => {
      const far = Math.abs(g.lead) > (s.low ? .2 : .28);
      s.low = far;
      return {id:'keep', step:'Day ' + g.day + '/' + FINISH.day, title:far ? name(losing(g)) + ' is losing. Send it anything' : 'Keep both armies fighting', reward:'+' + game.fmt(FINISH.cash), aid:far ? losing(g) : -1, good:-1};
    };
    return {
      state:s, total:TASKS.length,
      view(g) {
        const t = TASKS[s.n];
        if (t?.id === 'behind') watch(g);
        if (t?.id === 'first' && g.wagons.some(w => w.state !== 'idle')) return {id:'road', n:1, total:TASKS.length, title:'Lunch is on the way. They pay at the gate', reward:'+' + game.fmt(t.cash), aid:-1, good:0};
        return t ? {id:t.id, n:s.n + 1, total:TASKS.length, title:t.title(g, s), reward:'+' + game.fmt(t.cash), aid:t.aid(g, s), good:t.good} : s.done ? null : keep(g);
      },
      // Returns the task this delivery finished, if any.
      sale(e, g) {
        const t = TASKS[s.n];
        if (t?.id === 'behind' && s.help < 0) watch(g);
        if (!t || !t.done(e, g, s)) return null;
        if (t.id === 'first') s.first = e.side;
        s.n++;
        g.purse += t.cash;
        s.advance += t.cash;
        return {id:t.id, n:s.n, cash:t.cash};
      },
      // The contract itself pays out after its last day.
      dawn(g) {
        if (s.done || g.day < FINISH.day) return null;
        s.done = true;
        g.purse += FINISH.cash;
        s.advance += FINISH.cash;
        return FINISH;
      }
    };
  }
  game.Intro = {stage, supply, pass, contract, TASKS, FINISH, WAITING, FED, JEALOUS, BOTH, AHEAD, BEHIND, SUNSET, STEP, losing};
})((globalThis.WG = globalThis.WG || {}));
