// Boardroom offers: one optional deal between days from day 2. Each changes
// the next day or two. They draw from their own random stream, so a campaign
// without them plays out exactly as before.
((game) => {
  'use strict';
  const side = s => game.SIDES[s].name, near = n => Math.max(5, Math.round(n / 5) * 5);
  const weaker = g => g.lead > 0 ? 1 : 0;
  const owned = g => g.wagons.filter(w => !w.rented).length;
  // make() fills in amounts. terms is the whole deal in plain words.
  const DEALS = [
    {id:'donation', from:'Sen. Pike', art:'tongue', when:g => g.day > 2,
      make:(g, n) => ({fee:near(n * .55)}),
      lines:['My re-election is expensive. So are your invoices. Let’s help each other.',
        'I can’t be bought, but I can be thanked in advance.'],
      terms:d => 'Pay ' + game.fmt(d.fee) + '. Both armies pay 15% more for 2 days.', yes:'Donate', no:'Abstain',
      days:2, mods:() => ({bid:1.15}), strip:'Bids +15%'},
    {id:'sponsor', from:'Ministry of Finance', art:'bonds',
      make:g => ({s:weaker(g)}),
      lines:['Put our flag on your trucks and we will stop asking for receipts.',
        'Our general would like to be your favorite. He has a budget for it.'],
      terms:d => side(d.s) + ' pays 35% more tomorrow. ' + side(1 - d.s) + ' pays 20% less.', yes:'Fly the flag', no:'Stay neutral',
      days:1, mods:d => d.s ? {west:1.35, east:.8} : {east:1.35, west:.8}, strip:'Sponsored'},
    {id:'loan', from:'Gold Harbor Bank', art:'bonds', when:g => !g.debt && g.purse < 500 * g.marketScale(),
      make:(g, n) => ({pay:near(n), owe:near(n * 1.25)}),
      lines:['You have excellent credit. Nobody else in this desert has any.',
        'Our risk department has never met you, so you are approved.'],
      terms:d => 'Get ' + game.fmt(d.pay) + ' now. ' + game.fmt(d.owe) + ' is collected after 2 days, plus 10% for each day you are late.', yes:'Sign', no:'Keep walking',
      accept(g, d) {
        g.purse += d.pay;
        g.debt = {owe:d.owe, cost:d.owe - d.pay, due:g.day + 2};
      }},
    {id:'rental', from:'Motor pool', art:'wagon',
      // Two free bays must remain even after buying a truck in the same shop.
      when:g => owned(g) < 5,
      make:(g, n) => ({fee:near(n * .12)}),
      lines:['Two trucks, no plates, back by sunset. Nobody here counts trucks.',
        'These are not stolen. They are between owners.'],
      terms:d => 'Pay ' + game.fmt(d.fee) + '. Two extra trucks tomorrow.', yes:'Rent them', no:'Pass',
      days:1, mods:() => ({}), strip:'2 rented trucks', trucks:2},
    {id:'fuel', from:'Refinery clerk', art:'axle',
      make:(g, n) => ({fee:near(n * .2)}),
      lines:['We mislabeled a tanker of racing fuel. I could mislabel it toward you.',
        'It’s basically diesel. The last driver called it “motivating.”'],
      terms:d => 'Pay ' + game.fmt(d.fee) + '. Trucks drive 30% faster tomorrow.', yes:'Fill up', no:'Pass',
      days:1, mods:() => ({speed:1.3}), strip:'Trucks +30%'},
    {id:'auction', from:'Surplus auction', art:'bulk',
      make:(g, n) => ({fee:near(n * .3)}),
      lines:['Lot 41: everything in the warehouse. Please. We need the warehouse.',
        'Somebody ordered 40,000 left boots. Buy the lot and we throw in the rest.'],
      terms:d => 'Pay ' + game.fmt(d.fee) + '. All cargo costs 35% less tomorrow.', yes:'Bid', no:'Lower the paddle',
      days:1, mods:() => ({cost:.65}), strip:'Cargo −35%'},
    {id:'union', from:'Drivers’ union', art:'wagon', when:g => g.day > 3,
      make:(g, n) => ({fee:near(n * .2)}),
      lines:['The members voted. They would like hazard pay, on account of the hazards.',
        'Our drivers noticed the explosions. We should talk.'],
      terms:d => 'Pay ' + game.fmt(d.fee) + ', or trucks drive 20% slower tomorrow.', yes:'Pay them', no:'Refuse',
      decline:{days:1, mods:{speed:.8}, strip:'Go-slow · Trucks −20%'}},
    {id:'press', from:'War correspondent', art:'orders', when:g => g.orders > 0,
      make:(g, n) => ({pay:near(n * .3)}),
      lines:['We want to embed a crew with your drivers. We pay for access and catering.',
        'Viewers love logistics. Can we film you for a day?'],
      terms:d => 'Get ' + game.fmt(d.pay) + '. No deepfake orders tomorrow while they film.', yes:'Smile', no:'No comment',
      accept(g, d) { g.earn(d.pay); }, days:1, mods:() => ({press:true}), strip:'Cameras rolling · No deepfakes'},
    {id:'builders', from:'Renovation & Demolition Ltd', art:'mason', when:g => Math.min(...g.k.map(k => k.gate / k.gateMax)) < .7,
      make:(g, n) => ({fee:near(n * .35)}),
      lines:['We knocked down half of that headquarters. We know exactly where the parts go.',
        'Both bunkers need work. We do both sides. Like you.'],
      terms:d => 'Pay ' + game.fmt(d.fee) + '. Both HQs get half of their damage repaired.', yes:'Hire them', no:'Leave it',
      accept(g) { for (const k of g.k) { k.gate += (k.gateMax - k.gate) * .5; } }},
    {id:'steady', from:'Col. Banks', art:'bonds', when:g => g.k.every(k => k.gate / k.gateMax > .6),
      make:(g, n) => ({win:near(n * .7), lose:near(n * .35)}),
      lines:['I say one of those headquarters drops below half tomorrow. You look confident.',
        'The officers’ pool thinks tomorrow gets ugly. Care to bet against it?'],
      terms:d => 'Win ' + game.fmt(d.win) + ' if both HQs end tomorrow above 50%. Otherwise pay ' + game.fmt(d.lose) + '.', yes:'Take the bet', no:'Decline',
      accept(g, d) { g.goal = {kind:'steady', win:d.win, lose:d.lose, day:g.day + 1, from:'Col. Banks'}; }},
    {id:'quota', from:'Procurement office', art:'crate',
      make:(g, n) => ({win:near(n * .6), lose:near(n * .25), each:owned(g) + 2}),
      lines:['We need a delivery record that looks fair. The deliveries can be whatever they like.',
        'The auditors want to see balance. Show them some.'],
      terms:d => 'Win ' + game.fmt(d.win) + ' for ' + d.each + ' loads to each army tomorrow. Otherwise pay ' + game.fmt(d.lose) + '.', yes:'Sign', no:'Decline',
      accept(g, d) { g.goal = {kind:'quota', win:d.win, lose:d.lose, each:d.each, day:g.day + 1, from:'Procurement office'}; }},
    {id:'insurance', from:'Mutually Assured Insurance', art:'plating', when:g => g.day > 3,
      make:(g, n) => ({fee:near(n * .15)}),
      lines:['We insure trucks on both sides of every incident. Business is steady.',
        'You would be our first client without a uniform.'],
      terms:d => 'Pay ' + game.fmt(d.fee) + '. Lost trucks return at once tomorrow, cargo paid in full.', yes:'Insure', no:'Risk it',
      days:1, mods:() => ({truck:.5, insured:true}), strip:'Trucks insured'},
    {id:'extras', from:'Talent agency', art:'engineers', when:g => Math.abs(g.lead) > .15,
      make:(g, n) => ({fee:near(n * .2), s:weaker(g)}),
      lines:['Forty actors with three seasons of combat experience. Television combat, but still.',
        'Our client list includes two platoons’ worth of extras. They bring their own boots.'],
      terms:d => 'Pay ' + game.fmt(d.fee) + '. ' + side(d.s) + ' gets 24 recruits at sunrise.', yes:'Cast them', no:'Pass',
      start(g, d) { g.k[d.s].queue += 24; }}
  ];
  const find = id => DEALS.find(d => d.id === id);
  // Offers scale with the day's income, within limits a new player can follow.
  const income = g => Math.max(90 * g.marketScale(), Math.min(g.today.profit, 900 * g.marketScale()));

  function offer(g) {
    const b = g.boardroom;
    // New players meet the boardroom once they know the shop.
    if (!b || g.day < (g.rookie ? 3 : 2)) return null;
    const r = game.rng((g.seed ^ 0x5eed0 ^ Math.imul(g.day, 0x9e3779b1)) >>> 0);
    const open = DEALS.filter(d => !b.heard.slice(-5).includes(d.id) && (!d.when || d.when(g)));
    for (let tries = 0; open.length && tries < 8; tries++) {
      const d = open.splice(Math.floor(r() * open.length), 1)[0], terms = d.make(g, income(g));
      // Never offer something the player cannot pay for, except the union's demand.
      if (terms.fee && !d.decline && g.purse - terms.fee < g.breadMin() + 4) continue;
      const line = d.lines[(g.seed + g.day) % d.lines.length];
      return {id:d.id, from:d.from, art:d.art, line, yes:d.yes, no:d.no, ...terms, terms:d.terms(terms), answer:null};
    }
    return null;
  }
  // day is the day that just ended. The effect lasts through day until.
  function start(g, d, deal, part, day = g.day) {
    const mods = typeof part.mods === 'function' ? part.mods(deal) : part.mods;
    g.boardroom.active.push({id:d.id, mods, strip:part.strip || '', until:day + (part.days || 1), trucks:part.trucks || 0, run:part.start, deal});
  }
  function rules(g) {
    g.dayRules = {mods:game.Campaign.combine(...g.boardroom.active.map(a => a.mods))};
    game.Campaign.refresh(g);
  }
  const api = {
    DEALS,
    // Called at the end of a day, before the shop opens.
    dawn(g) {
      const b = g.boardroom;
      if (!b) return;
      b.active = (b.active || []).filter(a => a.until > g.day);
      b.news = [];
      // Today's discounts end here, so the shop counts tomorrow's real costs.
      rules(g);
      api.giveBack(g, g.day);
      if (g.goal && g.goal.day <= g.day) {
        const q = g.goal, won = q.kind === 'steady' ? g.k.every(k => k.gate / k.gateMax > .5) :
          g.k.every(k => (q.counts?.[k.i] || 0) >= q.each);
        g.goal = null;
        const gold = won ? (g.earn(q.win), q.win) : g.fine(q.lose);
        b.news.push({won, text:q.from + (won ? ' pays you ' : ' collects ') + game.fmt(gold) + '.'});
      }
      if (g.debt && g.day >= g.debt.due) {
        const paid = Math.min(g.debt.owe, Math.max(0, g.purse - g.breadMin() - 4));
        g.purse -= paid;
        // Interest is the real cost. The principal was never profit.
        const interest = g.debt.cost;
        g.profit -= interest;
        g.today.profit -= interest;
        g.debt.owe -= paid;
        if (g.debt.owe > 0) { g.debt.cost = Math.ceil(g.debt.owe * .1); g.debt.owe += g.debt.cost; g.debt.due = g.day + 1; }
        else g.debt = null;
        b.news.push({won:false, text:'Gold Harbor Bank collects ' + game.fmt(paid) + '.' +
          (g.debt ? ' You still owe ' + game.fmt(g.debt.owe) + ', 10% late fee included.' : '')});
      }
      b.offer = offer(g);
      if (b.offer) b.heard.push(b.offer.id);
      g.redrawLeft = g.redraws || 0;
    },
    answer(g, accept) {
      const b = g.boardroom, deal = b?.offer;
      if (g.phase !== 'dawn' || !deal || deal.answer !== null) return false;
      const d = find(deal.id);
      if (accept && deal.fee) {
        if (g.purse - deal.fee - (g.operation?.cost || 0) < g.breadMin() + 4) {
          g.emit('deny', {text:'Keep enough cash to load a truck'});
          return false;
        }
        g.earn(-deal.fee);
      }
      deal.answer = !!accept;
      if (accept) {
        d.accept?.(g, deal);
        if (d.mods || d.start) start(g, d, deal, d);
      } else if (d.decline) start(g, d, deal, d.decline);
      g.emit('deal', {id:deal.id, accepted:!!accept});
      return true;
    },
    // Called when the next day starts.
    sunrise(g) {
      const b = g.boardroom;
      if (!b) return;
      // An ignored demand counts as a refusal.
      if (b.offer?.answer === null) {
        const d = find(b.offer.id);
        b.offer.answer = false;
        if (d.decline) start(g, d, b.offer, d.decline, g.day - 1);
      }
      const active = b.active || [];
      for (const a of active) if (a.run) { a.run(g, a.deal); a.run = null; }
      // The yard has seven bays. A truck from an older rental keeps its bay until it is home.
      for (const a of active) for (; a.trucks > 0 && g.wagons.length < 7; a.trucks--)
        g.wagons.push({...g.newWagon(g.freeBay()), rented:true, lease:a.until});
      if (g.goal) g.goal.counts = [0, 0];
      rules(g);
    },
    // Rented trucks leave from the yard once their last day is over, never from the road.
    giveBack(g, lastDay = g.day - 1) {
      const gone = w => w.rented && w.lease <= lastDay && (w.state === 'idle' || w.state === 'repair');
      if (g.wagons.some(gone)) g.wagons = g.wagons.filter(w => !gone(w));
    },
    // Lines for the status strip during the day.
    strip(g) {
      const list = (g.boardroom?.active || []).map(a => a.strip).filter(Boolean), q = g.goal;
      if (q?.kind === 'quota') list.push('Quota East ' + Math.min(q.each, q.counts?.[0] || 0) + '/' + q.each + ' · West ' + Math.min(q.each, q.counts?.[1] || 0) + '/' + q.each);
      if (q?.kind === 'steady') list.push('Keep both HQs above 50%');
      if (g.debt) list.push('Loan: ' + game.fmt(g.debt.owe) + ' due after day ' + g.debt.due);
      return list;
    }
  };
  game.Deals = api;
})((globalThis.WG = globalThis.WG || {}));
