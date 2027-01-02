// The company outlives its campaigns. Favors earned in every campaign buy
// lasting upgrades, and lifetime favors open battlefields and truck paint.
// Everything stays on this device. meta.js keeps the service record.
((game) => {
  'use strict';
  const UPGRADES = Object.freeze([
    {id:'capital', name:'Seed capital', icon:'vault', cost:[4,9,16,28], text:'Start each campaign with $150M more.',
      level:n => '+$' + 150 * n + 'M at the start'},
    {id:'reserves', name:'Emergency reserves', icon:'bunker', cost:[6,12,20], text:'The first HQ to collapse holds 3 seconds longer, one day later into the war.',
      level:n => 'Holds ' + (8 + 3 * n) + 's through day ' + (3 + n)},
    {id:'mechanics', name:'Night mechanics', icon:'motor', cost:[5,12], text:'A lost truck is replaced 1.5 seconds sooner.',
      level:n => 'Replaced in ' + (5 - 1.5 * n) + 's'},
    {id:'customer', name:'Preferred customer', icon:'cash', cost:[10], text:'The first perk of each campaign costs half.',
      level:() => 'First perk at half price'},
    {id:'fixer', name:'Fixer on retainer', icon:'recall', cost:[8,20], text:'Start each campaign with one more deepfake order.',
      level:n => n + ' extra deepfake order' + (n === 1 ? '' : 's')},
    {id:'rolodex', name:'Second opinion', icon:'accord', cost:[12], text:'Swap the three perks on offer once in every shop.',
      level:() => 'One swap in every shop'},
    {id:'roads', name:'Paved road', icon:'depotTruck', cost:[9,17,28], text:'Your trucks drive 4% faster.',
      level:n => 'Trucks ' + 4 * n + '% faster'}
  ].map(Object.freeze));
  // Lifetime favors, never lost when favors are spent.
  const LEVELS = Object.freeze([
    {at:0, name:'One-truck outfit'},
    {at:8, name:'Regional dealer'},
    {at:22, name:'Approved vendor'},
    {at:50, name:'Prime contractor'},
    {at:100, name:'Conglomerate'},
    {at:180, name:'Too big to jail'}
  ].map(Object.freeze));
  // tint multiplies the sand-colored cab paint. No livery looks like a team color.
  const LIVERIES = Object.freeze([
    {id:'depot', name:'Depot sand', level:0, swatch:'#c0a878', tint:[1,1,1]},
    {id:'olive', name:'Olive drab', level:1, swatch:'#6c7748', tint:[.27,.42,.3]},
    {id:'orange', name:'Company orange', level:2, swatch:'#ee8f2e', tint:[1.55,.62,.12]},
    {id:'charcoal', name:'Charcoal', level:3, swatch:'#4a4d50', tint:[.12,.17,.36]},
    {id:'arctic', name:'Arctic white', level:4, swatch:'#e9eef0', tint:[1.45,1.9,3.7]},
    {id:'gold', name:'Solid gold', level:5, swatch:'#ffcf3f', tint:[1.9,1.5,.34]}
  ].map(Object.freeze));
  const whole = (value, cap = 1e6) => Number.isFinite(value) ? Math.min(cap, Math.max(0, Math.floor(value))) : 0;
  const levelAt = earned => LEVELS.reduce((n, l, i) => earned >= l.at ? i : n, 0);

  function create(store) {
    const read = () => {
      const c = store.get('company', null) || {}, upgrades = {};
      for (const u of UPGRADES) upgrades[u.id] = whole(c.upgrades?.[u.id], u.cost.length);
      const earned = whole(c.earned);
      return {favors:Math.min(whole(c.favors), earned), earned, upgrades,
        livery:typeof c.livery === 'string' ? c.livery : 'depot', theater:typeof c.theater === 'string' ? c.theater : 'river'};
    };
    const write = c => store.set('company', c);
    const api = {
      UPGRADES, LEVELS, LIVERIES,
      state:read,
      level:() => levelAt(read().earned),
      nextLevel() {
        const earned = read().earned, next = LEVELS[levelAt(earned) + 1];
        return next ? {...next, left:next.at - earned, from:LEVELS[levelAt(earned)].at} : null;
      },
      // Add favors and report any level reached with them.
      earn(n) {
        const c = read(), before = levelAt(c.earned), gain = whole(n);
        c.favors += gain;
        c.earned += gain;
        write(c);
        const level = levelAt(c.earned);
        return {gain, favors:c.favors, level, levelUp:level > before ? LEVELS[level].name : ''};
      },
      cost(id) {
        const u = UPGRADES.find(x => x.id === id);
        return u ? u.cost[read().upgrades[id]] ?? null : null;
      },
      // The cheapest upgrade the company can pay for now, and the next one to save for.
      affordable:() => UPGRADES.filter(u => api.cost(u.id) !== null && api.cost(u.id) <= read().favors),
      cheapest() {
        return UPGRADES.filter(u => api.cost(u.id) !== null).sort((a, b) => api.cost(a.id) - api.cost(b.id))[0] || null;
      },
      buy(id) {
        const price = api.cost(id), c = read();
        if (price === null || price > c.favors) return false;
        c.favors -= price;
        c.upgrades[id]++;
        write(c);
        return true;
      },
      liveries() {
        const level = api.level();
        return LIVERIES.map(l => ({...l, open:level >= l.level, needs:LEVELS[l.level].name}));
      },
      livery() {
        const c = read(), l = LIVERIES.find(x => x.id === c.livery);
        return l && api.level() >= l.level ? l : LIVERIES[0];
      },
      paint(id) {
        const l = api.liveries().find(x => x.id === id);
        if (!l?.open) return false;
        write({...read(), livery:id});
        return true;
      },
      theaters() {
        const level = api.level();
        return (game.THEATERS || []).map(t => ({...t, open:level >= (t.level || 0), needs:LEVELS[t.level || 0].name}));
      },
      theater() {
        const c = read(), open = api.theaters().filter(t => t.open);
        return (open.find(t => t.id === c.theater) || open[0])?.id || 'river';
      },
      deploy(id) {
        const t = api.theaters().find(x => x.id === id);
        if (!t?.open) return false;
        write({...read(), theater:id});
        return true;
      }
    };
    return api;
  }
  // Favors for one campaign: one for each day completed, plus one for a
  // campaign that got past its first day. Medals pay separately.
  const payout = days => Math.min(40, whole(days) + (days > 0 ? 1 : 0));
  game.Company = {create, payout, UPGRADES, LEVELS, LIVERIES, levelAt};
})((globalThis.WG = globalThis.WG || {}));
