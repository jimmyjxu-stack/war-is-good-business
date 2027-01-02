// Rift War: an endless duel between a human army and a mystic one, with one
// arms dealer in the middle. This file holds the catalog, the two research
// trees and the money. rift-battle.js holds what the goods do on the field.
//
// Everything lives in its own class. A plain `new WG.Sim(seed, cause)` and the
// daily operation never touch this code.
((WG) => {
  'use strict';
  const {TUNE: W, World: V, clamp} = WG;
  const MYSTIC = 0, HUMAN = 1;
  // One gold piece buys this many credits before the market moves.
  const PAR = 5;
  const TEXT = WG.RIFT_TEXT, SIDES = TEXT.sides;
  // Each line of business beats exactly one line on the other side.
  const BRANCHES = [['troops', 3], ['heavy', 2], ['turret', 0], ['sky', 1]].map(([id, beats]) => ({id, beats, ...TEXT.branches[id]}));
  const beatenBy = b => BRANCHES.findIndex(x => x.beats === b);

  // Tiers I to IV of each line, and how many units one truck carries.
  const LIST = {
    mystic:{troops:['acolyte', 'rune', 'seer', 'ascended'], heavy:['golem', 'hounds', 'thorn', 'titan'],
      turret:['totem', 'ember', 'obelisk', 'void'], sky:['stars', 'wisps', 'wyvern', 'dragon']},
    human:{troops:['rifle', 'exo', 'laser', 'arc'], heavy:['tank', 'dogs', 'siegesuit', 'colossus'],
      turret:['sentry', 'flame', 'grid', 'lance'], sky:['mortar', 'drones', 'heli', 'gunship']}
  };
  const LOADS = {troops:[18, 18, 18, 18], heavy:[1, 2, 1, 1], turret:[1, 1, 1, 1], sky:[7, 9, 1, 1]};
  // Forks. The pair in one branch is a choice: the second one costs double.
  // Both sides get the same effect under a different name, so neither tree is
  // the stronger one.
  const FORKS = {troops:['mend', 'haste'], heavy:['plate', 'reach'], turret:['feed', 'ward'], sky:['crack', 'dodge']};
  const TIER = [
    null,
    {cost:28, sell:62, node:150, need:0},
    {cost:60, sell:132, node:1900, need:3},
    {cost:128, sell:282, node:14500, need:8},
    {cost:270, sell:596, node:52000, need:13}
  ];
  const ROMAN = ['', 'I', 'II', 'III', 'IV'];
  const inCoin = (side, credits) => side === MYSTIC ? credits / PAR : credits;

  const arms = {}, nodes = [];
  SIDES.forEach((S, side) => {
    BRANCHES.forEach((B, branch) => {
      LIST[S.id][B.id].forEach((id, i) => {
        const tier = i + 1, T = TIER[tier], [name, label, blurb, detail] = TEXT.arms[id], n = LOADS[B.id][i];
        arms[id] = Object.freeze({id, side, branch, tier, name, label, n, blurb, detail, slot:branch, day:tier,
          cost:inCoin(side, T.cost), sell:inCoin(side, T.sell), art:'rift-' + id});
      });
    });
  });
  const line = (side, branch) => Object.values(arms).filter(a => a.side === side && a.branch === branch);
  const arm = (side, branch, tier) => line(side, branch)[tier - 1];
  // The same rung of the line that beats this one, on the other side.
  const counter = a => arm(1 - a.side, beatenBy(a.branch), a.tier);
  const equal = a => arm(1 - a.side, a.branch, a.tier);
  const victim = a => arm(1 - a.side, BRANCHES[a.branch].beats, a.tier);

  SIDES.forEach((S, side) => {
    BRANCHES.forEach((B, branch) => {
      for (const a of line(side, branch)) nodes.push({id:a.id, tree:side, kind:'arm', branch, tier:a.tier, name:a.name, text:a.detail,
        base:inCoin(side, TIER[a.tier].node), need:TIER[a.tier].need, after:a.tier > 1 ? arm(side, branch, a.tier - 1).id : null, art:a.art});
      FORKS[B.id].forEach((id, i) => nodes.push({id:S.id + '-' + id, tree:side, kind:'fork', branch, tier:2, name:TEXT.forks[id][side],
        text:TEXT.forks[id][2], effect:id, pair:S.id + '-' + FORKS[B.id][1 - i], base:inCoin(side, 6200), need:4, after:arm(side, branch, 2).id}));
    });
  });
  // The trading house serves both trees. It takes credits and gold in turn.
  // [id, who is paid, base price, how many threes of upgrades it waits for, after, effect]
  const HOUSE = [
    ['truck4', HUMAN, 320, 0, null, 'truck'], ['axle1', HUMAN, 700, 1, null, 'axle'], ['changer', MYSTIC, 1500, 2, null, 'changer'],
    ['truck5', MYSTIC, 4200, 3, 'truck4', 'truck'], ['bulk', HUMAN, 8200, 4, null, 'bulk'], ['herald', MYSTIC, 12000, 4, null, 'herald'],
    ['envoy', HUMAN, 15000, 5, null, 'envoy'], ['truck6', HUMAN, 24000, 6, 'truck5', 'truck'], ['axle2', MYSTIC, 34000, 6, 'axle1', 'axle'],
    ['truck7', MYSTIC, 64000, 8, 'truck6', 'truck']
  ];
  for (const [id, pays, base, need, after, effect] of HOUSE)
    nodes.push({id, tree:2, kind:'house', pays, tier:1, name:TEXT.house[id][0], text:TEXT.house[id][1], effect, base:inCoin(pays, base), need, after});
  for (const n of nodes) { n.pays ??= n.tree; Object.freeze(n); }
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  const START = ['rifle', 'acolyte'];

  const TUNING = {
    ROUND:60, PURSE:[24, 120], TRUCKS:3, SPEED:9.2,
    SATURATE:.8, RECOVER:.05, GROW:.016, GROW_MAX:60,
    LEAD_PAY:.9, TRAIL_PAY:.3,
    COUNTER:1.6, SECOND:1.3, CALL:1.35, ORDER_TIME:26, ORDER_GAP:[5, 9],
    STREAK:.03, STREAK_MAX:15, LAUNCH:1.5, LAUNCH_LOADS:3,
    FEE:.08, FEE_LOW:.02, RATE_MIN:2.2, RATE_MAX:11, RATE_PULL:.016, RATE_NOISE:.085,
    BONUS:46, COLLAPSE:.16, REPEAT:1.24, SHELTER:3
  };

  // A short paid list. It teaches one idea at a time, then keeps a target in
  // view for the rest of the campaign.
  const GOALS = [
    {id:'human', pay:[0, 40], of:1, get:s => s.stats.crates[HUMAN]},
    {id:'mystic', pay:[8, 0], of:1, get:s => s.stats.crates[MYSTIC]},
    {id:'first', pay:[6, 30], of:1, get:s => s.bought},
    {id:'counter', pay:[10, 50], of:2, get:s => s.stats.filled},
    {id:'defense', pay:[14, 70], of:1, get:s => s.stats.branch[2]},
    {id:'six', pay:[24, 120], of:6, get:s => s.bought},
    {id:'streak', pay:[36, 180], of:5, get:s => s.stats.bestStreak},
    {id:'second', pay:[50, 250], of:1, get:s => s.tierCount(2)},
    {id:'trade', pay:[40, 200], of:1, get:s => s.stats.trades},
    {id:'twelve', pay:[90, 450], of:12, get:s => s.bought},
    {id:'sky', pay:[110, 550], of:8, get:s => s.stats.branch[3]},
    {id:'third', pay:[180, 900], of:1, get:s => s.tierCount(3)},
    {id:'twenty', pay:[300, 1500], of:22, get:s => s.bought},
    {id:'ten', pay:[340, 1700], of:10, get:s => s.stats.bestStreak},
    {id:'fourth', pay:[600, 3000], of:1, get:s => s.tierCount(4)},
    {id:'thirty', pay:[800, 4000], of:34, get:s => s.bought},
    {id:'giants', pay:[1000, 5000], of:2, get:s => +!!s.sold.dragon + +!!s.sold.gunship},
    {id:'all', pay:[2400, 12000], of:nodes.length - START.length, get:s => s.bought}
  ];

  for (const g of GOALS) g.title = TEXT.goals[g.id];

  class Duel extends WG.Sim {
    constructor(seed = 1, saved = null) {
      super(seed, 'goose');
      this.duel = true;
      this.reprieved = true;
      this.gold = TUNING.PURSE[0];
      this.purse = TUNING.PURSE[1];
      this.exchange = PAR;
      this.rateAim = PAR;
      this.rateLog = [PAR];
      this.rateT = 0;
      this.owned = new Set(START);
      this.bought = 0;
      this.levels = [0, 0];
      this.demandFor = {};
      for (const id in arms) this.demandFor[id] = 1;
      this.sold = {};
      this.fresh = {};
      this.wished = new Set();
      this.orderFor = [null, null];
      this.orderT = 5;
      this.streak = 0;
      this.goalAt = 0;
      this.goalsDone = 0;
      this.choice = [[0, 0, 0, 0], [0, 0, 0, 0]];
      this.truces = 1;
      this.standing = 0;
      this.roundT = 0;
      this.advances = 0;
      Object.assign(this.stats, {filled:0, bestStreak:0, trades:0, branch:[0, 0, 0, 0], collapses:0, longest:0, earned:[0, 0], peak:0});
      this.wagons = Array.from({length:TUNING.TRUCKS}, (_, i) => this.newWagon(i));
      this.want = null;
      this.setUpBattle();
      if (saved) this.restore(saved);
    }

    // --- Research -------------------------------------------------------
    owns(id) { return this.owned.has(id); }
    count(tree) { let n = 0; for (const id of this.owned) if (byId[id]?.tree === tree) n++; return n; }
    tierCount(tier) { let n = 0; for (const id of this.owned) if (arms[id]?.tier === tier) n++; return n; }
    nodeCost(id) {
      const n = byId[id];
      if (!n) return 0;
      let f = 1;
      if (n.kind === 'arm') {
        // Each further weapon of the same tier costs a little more, so the
        // order you research them in matters.
        let same = 0;
        for (const o of this.owned) if (byId[o].kind === 'arm' && byId[o].tree === n.tree && byId[o].tier === n.tier && !START.includes(o)) same++;
        f = 1 + .2 * same;
      } else if (n.kind === 'fork') {
        let pairs = 0;
        for (const o of this.owned) if (byId[o].kind === 'fork' && byId[o].tree === n.tree && o !== n.pair) pairs++;
        f = (this.owns(n.pair) ? 2 : 1) * (1 + .22 * pairs);
      }
      return Math.round(n.base * f);
    }
    levelCost(tree) { return Math.round(inCoin(tree, 70000) * Math.pow(TUNING.REPEAT, this.levels[tree])); }
    // An empty string means the node can be bought now.
    nodeWhy(id) {
      const n = byId[id];
      if (!n) return 'Unknown research';
      if (this.owns(id)) return 'Owned';
      if (n.after && !this.owns(n.after)) return 'Needs ' + byId[n.after].name;
      const have = n.tree === 2 ? Math.floor(this.bought / 3) : this.count(n.tree);
      if (have < n.need) return n.tree === 2 ? `Needs ${n.need * 3} upgrades` : `Needs ${n.need} ${SIDES[n.tree].study} upgrades`;
      const cost = this.nodeCost(id);
      if (this.balance(n.pays) < cost) return 'short';
      return this.canSpend(n.pays, cost) ? '' : 'Keep enough for one load';
    }
    ready() { return nodes.filter(n => !this.nodeWhy(n.id)).map(n => n.id); }
    // The cheapest open node, which the HUD shows as the next target.
    nextNode() {
      let best = null, least = Infinity;
      for (const n of nodes) {
        const why = this.nodeWhy(n.id);
        if (why && why !== 'short' && why !== 'Keep enough for one load') continue;
        const cost = this.nodeCost(n.id), worth = n.pays === MYSTIC ? cost * this.exchange : cost;
        const gap = worth - (n.pays === MYSTIC ? this.gold * this.exchange : this.purse) * .999 - (this.wished.has(n.id) ? cost * .1 : 0);
        if (gap < least) { least = gap; best = n; }
      }
      return best && {node:best, cost:this.nodeCost(best.id), ready:!this.nodeWhy(best.id)};
    }
    research(id) {
      const why = this.nodeWhy(id), n = byId[id];
      if (why) { this.emit('deny', {text:why === 'short' ? 'Not enough ' + SIDES[n.pays].coin : why}); return false; }
      const cost = this.nodeCost(id);
      this.spend(n.pays, cost);
      this.owned.add(id);
      this.bought++;
      this.wished.delete(id);
      if (n.kind === 'arm') {
        this.choice[n.tree][n.branch] = 0;
        this.fresh[id] = TUNING.LAUNCH_LOADS;
        this.demandFor[id] = 1;
      }
      if (n.effect === 'truck') this.addTruck();
      if (n.effect === 'envoy') this.truces++;
      this.emit('research', {id, node:n, cost, left:nodes.length - this.owned.size});
      this.checkGoal();
      return true;
    }
    // With a whole tree owned, its research money still has somewhere to go.
    refine(tree) {
      const cost = this.levelCost(tree);
      if (!this.canRefine(tree)) return false;
      this.spend(tree, cost);
      this.levels[tree]++;
      this.emit('refine', {tree, level:this.levels[tree], cost});
      return true;
    }
    treeDone(tree) { return nodes.every(n => n.tree !== tree || this.owns(n.id)); }
    canRefine(tree) { return this.treeDone(tree) && this.balance(tree) >= this.levelCost(tree) && this.canSpend(tree, this.levelCost(tree)); }
    fork(side, effect) { return this.owned.has(SIDES[side].id + '-' + effect); }

    // --- Money ----------------------------------------------------------
    balance(side) { return side === MYSTIC ? this.gold : this.purse; }
    spend(side, n) { if (side === MYSTIC) this.gold -= n; else this.purse -= n; }
    worth() { return this.purse + this.gold * this.exchange; }
    cheapest(side) { return Math.min(...Object.values(arms).filter(a => a.side === side && this.owns(a.id)).map(a => this.costOf(a.id))); }
    // Never let a purchase leave the player with nothing to sell.
    canSpend(side, n) {
      const left = [this.gold, this.purse];
      left[side] -= n;
      return left[side] >= 0 && (left[0] >= this.cheapest(0) || left[1] >= this.cheapest(1) || this.wagons.some(w => w.state !== 'idle'));
    }
    fee() { return this.owns('changer') ? TUNING.FEE_LOW : TUNING.FEE; }
    // Quote for turning part of one balance into the other.
    tradeQuote(from, share = .25) {
      const give = Math.floor(this.balance(from) * share), net = 1 - this.fee();
      const get = Math.floor(from === MYSTIC ? give * this.exchange * net : give / this.exchange * net);
      return {from, give, get, why:give < 1 || get < 1 ? 'Nothing to trade' : ''};
    }
    trade(from, share) {
      const q = this.tradeQuote(from, share);
      if (q.why) { this.emit('deny', {text:q.why}); return false; }
      const size = clamp((from === MYSTIC ? q.give * this.exchange : q.give) / Math.max(200, this.worth()), 0, 1);
      if (from === MYSTIC) { this.gold -= q.give; this.purse += q.get; } else { this.purse -= q.give; this.gold += q.get; }
      // Big trades move the market against you.
      this.exchange = clamp(this.exchange * (from === MYSTIC ? 1 - .12 * size : 1 + .12 * size), TUNING.RATE_MIN, TUNING.RATE_MAX);
      this.stats.trades++;
      this.emit('trade', {...q, rate:this.exchange});
      this.checkGoal();
      return true;
    }
    market(dt) {
      if ((this.rateT -= dt) > 0) return;
      this.rateT = 1;
      // Gold climbs while the Mystics win and sinks while the Humans do.
      const aim = this.rateAim * (1 + .35 * this.terr(MYSTIC));
      const pull = Math.log(aim / this.exchange) * TUNING.RATE_PULL;
      this.exchange = clamp(this.exchange * Math.exp(pull + (this.r() - .5) * TUNING.RATE_NOISE), TUNING.RATE_MIN, TUNING.RATE_MAX);
      if (this.r() < .018) {
        const up = this.r() < .5;
        this.rateAim = PAR * (up ? this.r.range(1.15, 1.7) : this.r.range(.6, .88));
        this.exchange = clamp(this.exchange * (up ? 1.16 : .86), TUNING.RATE_MIN, TUNING.RATE_MAX);
        this.emit('rate', {up, rate:this.exchange});
      }
      this.rateLog.push(this.exchange);
      if (this.rateLog.length > 90) this.rateLog.shift();
    }

    // --- Selling --------------------------------------------------------
    growth() { return 1 + TUNING.GROW * (Math.min(this.day, TUNING.GROW_MAX) - 1); }
    costOf(id) {
      const a = arms[id];
      return Math.max(1, Math.round(a.cost * this.growth() * (this.owns('bulk') ? .88 : 1)));
    }
    // What the buyer pays for the situation on the field.
    mood(side) {
      const t = this.terr(side);
      return t > 0 ? 1 + TUNING.LEAD_PAY * t : 1 + TUNING.TRAIL_PAY * t;
    }
    orderBonus(id) {
      const o = this.orderFor[arms[id].side];
      return o && o.id === id ? o.mult * (this.owns('herald') ? 1.15 : 1) : 1;
    }
    priceOf(id) {
      const a = arms[id];
      let forks = 0;
      for (const f of FORKS[BRANCHES[a.branch].id]) if (this.fork(a.side, f)) forks++;
      return Math.max(1, Math.round(a.sell * this.growth() * this.demandFor[id] * this.mood(a.side) * this.orderBonus(id) *
        (1 + .08 * forks) * (1 + .05 * this.levels[a.side]) * (1 + TUNING.STREAK * Math.min(TUNING.STREAK_MAX, this.streak)) *
        (this.fresh[id] ? TUNING.LAUNCH : 1)));
    }
    // The weapon on a tile: the newest one owned, or the older one picked.
    picked(side, branch) {
      const have = line(side, branch).filter(a => this.owns(a.id));
      if (!have.length) return null;
      const want = this.choice[side][branch];
      return have.find(a => a.tier === want) || have[have.length - 1];
    }
    cycle(side, branch) {
      const have = line(side, branch).filter(a => this.owns(a.id));
      if (have.length < 2) return null;
      const now = have.indexOf(this.picked(side, branch)), next = have[(now + have.length - 1) % have.length];
      this.choice[side][branch] = next === have[have.length - 1] ? 0 : next.tier;
      return next;
    }
    whyNot(id) {
      const a = arms[id];
      if (!a) return 'Unknown supply';
      if (this.phase !== 'war') return 'Market closed';
      if (!this.owns(id)) return 'Research it first';
      if (!this.idle()) return 'All trucks deployed';
      if (this.balance(a.side) < this.costOf(id)) return 'Not enough ' + SIDES[a.side].coin;
      return '';
    }
    // The classic calls keep working, with a branch in place of a good.
    why(side, branch) { const a = this.picked(side, branch); return a ? this.whyNot(a.id) : 'Research it first'; }
    send(side, branch) {
      const a = this.picked(side, branch);
      if (!a) return this.emit('deny', {text:'Research it first', side, good:branch}), false;
      return this.sell(a.id);
    }
    unlocked() { return true; }
    sell(id) {
      const a = arms[id], why = this.whyNot(id);
      if (why) { this.emit('deny', {text:why, side:a?.side, good:a?.branch}); return false; }
      const w = this.idle(), cost = this.costOf(id), price = this.priceOf(id), order = this.orderFor[a.side];
      const filled = order?.id === id;
      this.spend(a.side, cost);
      Object.assign(w, {state:'out', side:a.side, good:a.branch, t:0, pt:0, price, cost, load:a, rackLevel:0, hp:45, held:false, trip:null, wanted:filled, gold:0});
      this.demandFor[id] *= TUNING.SATURATE;
      if (this.fresh[id] && !--this.fresh[id]) delete this.fresh[id];
      this.emit('dispatch', {side:a.side, good:a.branch, cost, price, load:a, duel:true, wanted:filled});
      if (filled) {
        this.orderFor[a.side] = null;
        this.stats.filled++;
        this.streak++;
        this.stats.bestStreak = Math.max(this.stats.bestStreak, this.streak);
        this.emit('filled', {side:a.side, id, streak:this.streak});
        this.checkGoal();
      }
      return true;
    }
    deliver(w) {
      const a = w.load, side = w.side, gain = w.price - w.cost;
      this.sold[a.id] = (this.sold[a.id] || 0) + 1;
      this.stats.sold++;
      this.stats.crates[side]++;
      this.stats.branch[a.branch]++;
      this.today.sold++;
      // Credits arrive the moment the seal is scanned. Gold has to ride home.
      if (side === HUMAN) {
        this.purse += w.price;
        this.credit(HUMAN, gain);
      } else w.gold = w.price;
      this.fieldArm(a);
      this.emit('sale', {load:a, side, good:a.branch, price:w.price, gain, wanted:w.wanted, duel:true, boost:1});
      this.provoke(a);
      this.checkGoal();
    }
    credit(side, gain) {
      const value = side === MYSTIC ? gain * this.exchange : gain;
      this.stats.earned[side] += gain;
      this.profit += value;
      this.today.profit += value;
      this.stats.peak = Math.max(this.stats.peak, this.worth());
    }
    bankGold() {
      for (const w of this.wagons) {
        if (!w.gold || w.state !== 'idle') continue;
        const n = w.gold;
        w.gold = 0;
        this.gold += n;
        this.credit(MYSTIC, n - w.cost);
        this.emit('gold', {n, bay:w.i});
      }
    }
    // Whatever one army fields, the other asks for the answer to it.
    provoke(a) {
      const side = 1 - a.side, exact = counter(a), old = this.orderFor[side];
      if (old && !old.soft && old.t > old.max - 7) return;
      if (this.owns(exact.id)) return this.place(side, exact, TUNING.COUNTER, a);
      if (!this.nodeTooFar(exact.id)) this.wished.add(exact.id);
      const have = line(side, exact.branch).filter(x => this.owns(x.id) && x.tier < exact.tier).pop();
      if (have) return this.place(side, have, TUNING.SECOND, a, exact.id);
      this.place(side, exact, TUNING.COUNTER, a, exact.id);
    }
    nodeTooFar(id) { const n = byId[id]; return !!(n.after && !this.owns(n.after)) || this.count(n.tree) < n.need; }
    place(side, a, mult, against = null, wish = null) {
      const max = TUNING.ORDER_TIME + (this.owns('herald') ? 8 : 0);
      this.orderFor[side] = {id:a.id, mult, t:max, max, against:against?.id || null, wish, soft:!against};
      this.emit('order', {side, ...this.orderFor[side]});
    }
    ordersStep(dt) {
      for (const side of [0, 1]) {
        const o = this.orderFor[side];
        if (!o || (o.t -= dt) > 0) continue;
        this.orderFor[side] = null;
        // Letting a counter order lapse breaks half the streak.
        if (this.owns(o.id) && !o.soft) this.streak = Math.floor(this.streak / 2);
        this.emit('lapsed', {side, id:o.id});
      }
      if (this.orderFor[0] || this.orderFor[1]) return;
      if ((this.orderT -= dt) > 0) return;
      this.orderT = this.r.range(...TUNING.ORDER_GAP);
      const side = Math.abs(this.lead) > .12 ? (this.lead > 0 ? 1 : 0) : this.r.int(2);
      const stock = Object.values(arms).filter(a => a.side === side && this.owns(a.id));
      const top = Math.max(...stock.map(a => a.tier));
      this.place(side, this.r.pick(stock.filter(a => a.tier >= top - 1)), TUNING.CALL);
    }

    // --- The clock ------------------------------------------------------
    economy(dt) {
      for (const id in this.demandFor) this.demandFor[id] += (1 - this.demandFor[id]) * TUNING.RECOVER * dt;
      this.market(dt);
      this.ordersStep(dt);
      const axles = +this.owns('axle1') + +this.owns('axle2');
      WG.moveTraffic(this, dt, TUNING.SPEED * Math.pow(1.18, axles) / V.ROAD_LEN, 1.625 / 24);
      this.bankGold();
      // A stuck player always gets one more load to sell.
      if (this.wagons.every(w => w.state === 'idle') && this.gold < this.cheapest(0) && this.purse < this.cheapest(1)) {
        const amount = this.cheapest(1) * 2;
        this.purse += amount;
        this.advances++;
        this.emit('advance', {amount});
      }
      // The classic clock stops at its own closing time, so rounds keep theirs.
      this.clock = 0;
      if ((this.roundT += dt) + 1e-7 >= TUNING.ROUND) this.endRound();
    }
    // moveTraffic counts loads for a job. This mode has none.
    roundBonus() {
      const even = 1 - Math.min(1, Math.abs(this.lead));
      const total = TUNING.BONUS * Math.pow(this.day, 1.25) * (.35 + .65 * even);
      return [Math.round(total / 2 / PAR), Math.round(total / 2)];
    }
    endRound() {
      const [gold, credits] = this.roundBonus(), done = this.day;
      this.gold += gold;
      this.purse += credits;
      this.credit(HUMAN, credits);
      this.credit(MYSTIC, gold);
      this.standing++;
      this.stats.longest = Math.max(this.stats.longest, this.standing);
      const today = this.today;
      this.day++;
      this.roundT = 0;
      this.truces = this.owns('envoy') ? 2 : 1;
      this.today = {profit:0, dead:0, sold:0};
      for (const k of this.k) {
        const old = k.gateMax;
        k.gateMax = this.wallHp();
        k.gate = Math.min(k.gateMax, k.gate + (k.gateMax - old) + k.gateMax * .2);
      }
      this.emit('round', {done, gold, credits, today});
    }
    goal() { return GOALS[this.goalAt] || null; }
    checkGoal() {
      let g;
      while ((g = this.goal()) && g.get(this) >= g.of) {
        this.goalAt++;
        this.goalsDone++;
        this.gold += g.pay[0];
        this.purse += g.pay[1];
        this.emit('goal', {id:g.id, title:g.title, gold:g.pay[0], credits:g.pay[1], next:this.goal()});
      }
    }
    // The player's one lever on the field: pull the leading army back.
    forge() {
      if (this.phase !== 'war') return false;
      if (this.truces <= 0) return this.emit('deny', {text:'No ceasefire left this round'}), false;
      const side = this.lead >= 0 ? 0 : 1;
      if (this.k[side].rout > 0) return false;
      this.truces--;
      this.k[side].rout = 6 + (this.owns('envoy') ? 3 : 0);
      this.emit('truce', {side, left:this.truces});
      return true;
    }
    // An HQ that falls is a bill, not the end of the war.
    fall(side) {
      if (this.day <= TUNING.SHELTER) {
        const k = this.k[side];
        k.gate = k.gateMax * .4;
        k.rally = 8;
        this.k[1 - side].rout = 6;
        this.emit('held', {side});
        return;
      }
      this.phase = 'rebuild';
      this.fallen = side;
      const gold = Math.round(this.gold * TUNING.COLLAPSE), credits = Math.round(this.purse * TUNING.COLLAPSE);
      this.bill = {side, gold, credits, standing:this.standing, streak:this.streak};
      this.stats.collapses++;
      this.emit('fall', {side, duel:true, ...this.bill});
    }
    rebuild() {
      if (this.phase !== 'rebuild') return false;
      const {gold, credits} = this.bill;
      this.gold -= gold;
      this.purse -= credits;
      this.streak = 0;
      this.standing = 0;
      this.orderFor = [null, null];
      // Trucks on the road come home with whatever they were owed.
      for (const w of this.wagons) {
        if (w.state === 'idle') continue;
        if (w.side === MYSTIC) this.gold += w.gold || w.price; else if (w.state === 'out') this.purse += w.price;
        Object.assign(w, {state:'idle', gold:0, t:0, pt:0, trip:null, parking:null});
      }
      this.clearField();
      this.roundT = 0;
      this.phase = 'war';
      this.emit('rebuilt', {});
      return true;
    }
    // The classic end of day never happens here.
    dawn() {}
    nextDay() {}

    // --- Saving ---------------------------------------------------------
    save() {
      // Loads on the road count as paid, so leaving never costs a sale. Nor does
      // leaving get anyone out of a bill.
      const due = this.phase === 'rebuild' ? this.bill : null;
      let gold = this.gold - (due?.gold || 0), purse = this.purse - (due?.credits || 0);
      for (const w of this.wagons) if (w.state !== 'idle') { if (w.side === MYSTIC) gold += w.gold || w.price; else if (w.state === 'out') purse += w.price; }
      return {v:1, day:this.day, gold:Math.round(gold), purse:Math.round(purse), exchange:+this.exchange.toFixed(3),
        owned:[...this.owned], bought:this.bought, levels:this.levels, sold:this.sold, fresh:this.fresh, goalAt:this.goalAt, goalsDone:this.goalsDone,
        streak:due ? 0 : this.streak, standing:due ? 0 : this.standing, gates:this.k.map(k => due ? 1 : +(k.gate / k.gateMax).toFixed(2)), time:Math.round(this.time), profit:Math.round(this.profit), choice:this.choice,
        stats:{sold:this.stats.sold, crates:this.stats.crates, filled:this.stats.filled, bestStreak:this.stats.bestStreak, trades:this.stats.trades,
          branch:this.stats.branch, collapses:this.stats.collapses, longest:this.stats.longest, earned:this.stats.earned, peak:this.stats.peak, dead:this.stats.dead}};
    }
    restore(s) {
      const num = (x, or) => Number.isFinite(x) && x >= 0 ? x : or;
      this.day = Math.max(1, Math.floor(num(s.day, 1)));
      this.gold = num(s.gold, this.gold);
      this.purse = num(s.purse, this.purse);
      this.exchange = clamp(num(s.exchange, PAR), TUNING.RATE_MIN, TUNING.RATE_MAX);
      this.rateLog = [this.exchange];
      this.owned = new Set([...START, ...(s.owned || []).filter(id => byId[id])]);
      this.bought = this.owned.size - START.length;
      for (const key of ['goalAt', 'goalsDone', 'streak', 'standing', 'time']) this[key] = Math.floor(num(s[key], 0));
      this.profit = Number.isFinite(s.profit) ? s.profit : 0;
      for (const key of ['levels', 'choice']) if (Array.isArray(s[key])) this[key] = s[key];
      for (const key of ['sold', 'fresh']) if (s[key]) this[key] = s[key];
      Object.assign(this.stats, s.stats || {});
      for (const id of this.owned) if (byId[id].effect === 'truck') this.addTruck();
      this.truces = this.owns('envoy') ? 2 : 1;
      for (const [i, k] of this.k.entries()) { k.gateMax = this.wallHp(); k.gate = k.gateMax * clamp(num(s.gates?.[i], 1), .25, 1); }
    }
  }

  WG.RIFT = {MYSTIC, HUMAN, PAR, SIDES, BRANCHES, ROMAN, TUNING, TIER, GOALS, FORKS, START, arms, nodes, byId, line, arm, counter, equal, victim, beatenBy};
  WG.Duel = Duel;
})((globalThis.WG = globalThis.WG || {}));
