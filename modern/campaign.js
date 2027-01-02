// Everything a campaign gets on top of the plain simulation: lasting company
// upgrades, battlefield rules, first-campaign help and boardroom offers.
// A plain new WG.Sim(seed, cause) has none of it and stays deterministic.
((game) => {
  'use strict';
  const NEUTRAL = Object.freeze({bid:1, east:1, west:1, cost:1, speed:1, spawn:1, fooled:1, truck:5, hold:0, holdDays:0, perk:1});
  // Multiply rates, add the rest.
  const SUMS = new Set(['hold', 'holdDays']);
  function combine(...layers) {
    const out = {...NEUTRAL};
    for (const layer of layers) for (const key in layer || {}) {
      if (SUMS.has(key)) out[key] += layer[key];
      else if (key === 'truck') out[key] = Math.min(out[key], layer[key]);
      else if (key in out) out[key] *= layer[key];
      else out[key] = layer[key];
    }
    return out;
  }
  const refresh = sim => { sim.mods = combine(sim.company, sim.place, sim.dayRules && sim.dayRules.mods); };

  // upgrades: {id: level}. theater: an id from WG.THEATERS. rookie: first campaigns.
  function prepare(sim, {upgrades = {}, theater = 'river', rookie = false, offers = true} = {}) {
    const n = id => upgrades[id] || 0;
    sim.company = {
      speed:1 + .04 * n('roads'), truck:5 - 1.5 * n('mechanics'),
      hold:3 * n('reserves'), holdDays:n('reserves'), perk:n('customer') ? .5 : 1
    };
    sim.purse += 15 * n('capital');
    sim.orders += n('fixer');
    sim.redraws = sim.redrawLeft = n('rolodex');
    sim.theater = theater;
    sim.place = (game.THEATERS || []).find(t => t.id === theater)?.rules;
    sim.rookie = !!rookie;
    if (offers) sim.boardroom = {heard:[], until:{}, last:0};
    refresh(sim);
    return sim;
  }
  game.Campaign = {prepare, refresh, combine, NEUTRAL};
})((globalThis.WG = globalThis.WG || {}));
