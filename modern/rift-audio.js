// Sounds of Rift War. The Humans keep the recorded guns and motors of the
// classic game. The Mystics ring, hum and whoosh, built from short tones, so
// either side can be told apart with closed eyes. Money has its own two
// sounds: a dry electronic chirp for credits and falling metal for gold.
((WG) => {
  'use strict';
  const {random} = Math, pick = a => a[random() * a.length | 0];
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
  // `kit` is the mixer from audio.js. Return true when the event is done.
  WG.riftSound = (e, sim, kit) => {
    const {sample, fx, locate, ready, running} = kit, side = e.side, at = (weight = 1) => { const l = locate(e); return fx(true, l.pan, l.volume * weight); };
    const ui = (weight = 1) => fx(false, 0, weight);
    const ring = (f, notes, gap, amp, wave = 'triangle', from = 0) => notes.forEach((n, i) => f.pulse(from + i * gap, .34, SCALE[n], SCALE[n] * .997, amp, .004, wave));
    switch (e.type) {
      // Money and menus are heard in the lab and while the war waits.
      case 'dispatch':
        sample(['truck-logistics', 'truck-weapons', 'truck-protection', 'truck-firepower'][e.good], e, .34, {key:'departure', gap:.33, priority:3, length:1.7, departure:true});
        return true;
      case 'sale':
        if (side === 1) { const f = ui(); f.pulse(0, .07, 1318, 1318, .05, .002, 'square'); f.pulse(.075, .07, 1760, 1760, .05, .002, 'square'); f.pulse(.15, .16, 2637, 2637, .038, .002, 'square'); }
        else ring(ui(), [4, 7], .07, .045, 'sine');
        return true;
      case 'gold': {
        const f = ui(), n = Math.min(7, 2 + Math.log2(1 + e.n / 20) | 0);
        for (let i = 0; i < n; i++) { const t = i * .052 + random() * .02, hz = 3100 + random() * 1900; f.pulse(t, .13, hz, hz * .985, .05, .001, 'triangle'); f.pulse(t, .05, hz * 1.52, hz * 1.5, .03, .001); }
        return true;
      }
      case 'filled': ring(ui(), [2, 4, 5 + Math.min(3, e.streak)], .07, .06); return true;
      case 'order': if (!e.soft && ready('rift-order', 1.5)) ring(ui(.8), side ? [5, 5] : [3, 6], .11, .05, side ? 'square' : 'sine'); return true;
      case 'lapsed': if (ready('rift-lapse', 1)) ui(.6).pulse(0, .3, 330, 220, .07, .01, 'triangle'); return true;
      case 'trade': { const f = ui(); for (let i = 0; i < 4; i++) f.pulse(i * .05, .1, 3000 + i * 300, 2950 + i * 300, .045, .001); f.pulse(.22, .12, 1760, 1760, .05, .002, 'square'); return true; }
      case 'rate': ui(.7).pulse(0, .35, e.up ? 520 : 780, e.up ? 780 : 520, .06, .02, 'triangle'); return true;
      case 'research': { const f = ui(); ring(f, e.node.tree === 1 ? [0, 2, 3, 5] : [1, 3, 4, 6], .075, .075, e.node.tree === 1 ? 'square' : 'triangle'); f.hiss(.05, .7, 5200, .05, .2, 'bandpass', 2400); return true; }
      case 'refine': ring(ui(), [3, 5, 7, 8], .06, .07); return true;
      case 'goal': ring(ui(), [0, 2, 3, 5, 7], .09, .08); return true;
      case 'round': { const f = ui(); ring(f, [0, 3, 5], .13, .07); f.pulse(0, .9, 131, 130, .12, .02, 'triangle'); return true; }
      case 'truce': { const f = ui(); for (const t of [0, .34]) { f.pulse(t, .5, 392, 389, .1, .04, 'sawtooth'); f.pulse(t, .5, 523, 520, .07, .04, 'sawtooth'); } return true; }
      case 'deny': ui().pulse(0, .2, 196, 139, .16, .008, 'triangle'); return true;
      case 'fall': { const f = ui(); f.blast(0, 1); f.blast(.34, .6); f.pulse(.1, 1.7, 140, 36, .2, .08, 'triangle'); return true; }
      case 'rebuilt': ring(ui(), [0, 1, 2, 3, 5], .1, .07); return true;
      case 'held': case 'advance': ring(ui(), [3, 1], .14, .07); return true;
    }
    if (!running()) return true;
    switch (e.type) {
      case 'volley':
        if (side === 1) return false;
        if (ready('rift-zap', .085)) { const hz = pick(SCALE) * 1.5; at(.55).pulse(0, .12, hz, hz * .6, .05, .003, 'sine'); }
        return true;
      case 'beam':
        if (ready('rift-beam' + side, .1)) { const f = at(.6); if (side) f.pulse(0, .13, 1500, 260, .09, .003, 'sawtooth'); else f.pulse(0, .2, pick(SCALE) * 2, 640, .07, .004, 'triangle'); }
        return true;
      case 'flak': if (side === 1) return false; if (ready('rift-flak', .2)) at(.5).pulse(0, .16, 900, 1700, .06, .004, 'triangle'); return true;
      case 'heavyshot': {
        if (!ready('rift-gun' + side + e.gun, .16)) return true;
        const f = at();
        if (e.gun === 'bullet') sample('west-ciws', e, .2, {key:'dogs', gap:.3, priority:1, length:.3, rate:1.2});
        else if (e.gun === 'bite') { f.pulse(0, .18, 190, 90, .2, .01, 'sawtooth'); f.hiss(.01, .12, 900, .2); }
        else if (e.gun === 'slam') { f.hiss(0, .3, 400, .2, .1, 'lowpass'); }
        else if (side) { sample('west-tank', e, .3, {key:'rift-tank', gap:.4, priority:3, offset:.029, length:.45, hold:.14}); f.pulse(0, .3, 130, 42, .22, .003); f.hiss(0, .12, 2000, .3, .002); }
        else { f.pulse(0, .32, 120, 210, .18, .03, 'triangle'); f.hiss(0, .28, 620, .28, .05, 'bandpass', 1500); }
        return true;
      }
      case 'heavyhit':
        if (!ready('rift-hit' + e.gun, .13)) return true;
        if (e.gun === 'bullet' || e.gun === 'bite') at(.6).hiss(0, .07, 2600, .2, .001);
        else at(e.gun === 'slam' ? 1 : .75).blast(0, e.gun === 'slam' ? .9 : .6);
        return true;
      case 'turretshot':
        if (side) sample('west-ciws', e, .24, {key:'sentry', gap:.3, priority:2, length:.34, rate:1.05});
        else if (ready('rift-totem', .12)) at(.8).pulse(0, .22, 420, 760, .1, .006, 'sine');
        return true;
      case 'ignite': if (ready('rift-fire' + side, .8)) { const f = at(); f.hiss(0, 1.9, side ? 520 : 760, .62, .12, 'lowpass', side ? 900 : 1500); f.hiss(.05, 1.5, 1900, .17, .3); f.pulse(0, .7, 70, 48, .2, .05); if (!side) f.pulse(.05, 1.1, 300, 620, .06, .2, 'triangle'); } return true;
      case 'sweep': if (ready('rift-sweep' + side, .5)) { const f = at(); f.pulse(0, .9, 220, 560, .1, .05, 'sawtooth'); f.pulse(.02, .9, 223, 566, .08, .05, 'sawtooth'); } return true;
      case 'cut': if (ready('rift-cut', .09)) at(.6).hiss(0, .09, 4600, .2, .001); return true;
      case 'storm': if (ready('rift-storm', .25)) { const f = at(); f.hiss(0, .07, 6200, .6, .001); f.hiss(.03, .5, 2600, .35, .004, 'bandpass', 500); f.blast(.06, .5); } return true;
      case 'lance': if (ready('rift-lance', .4)) { const f = at(); f.pulse(0, .5, 300, 2600, .09, .3, 'sawtooth'); f.pulse(.42, .9, 2400, 180, .14, .005, 'sawtooth'); f.blast(.44, .8); } return true;
      case 'well': if (ready('rift-well', .5)) { const f = at(); f.pulse(0, 2.2, 190, 32, .28, .2, 'triangle'); f.hiss(0, 2, 1800, .2, .4, 'bandpass', 160); } return true;
      case 'crush': case 'pop': case 'ward': if (ready('rift-' + e.type, .11)) at(.6).pulse(0, .16, e.type === 'ward' ? 1400 : 820, e.type === 'ward' ? 2300 : 160, .09, .004, 'triangle'); return true;
      case 'strike':
        if (!ready('rift-strike' + side, .1)) return true;
        if (side) { const f = at(.8); f.hiss(0, .5, 3000, .26, .02, 'bandpass', 700); f.pulse(0, .2, 240, 90, .12); } else at(.8).pulse(0, .6, 1900, 420, .07, .02, 'sine');
        return true;
      case 'boomlet': if (ready('rift-boom' + side, .12)) { const f = at(.85); f.blast(0, .62); if (!side) f.pulse(0, .3, 1300, 500, .06, .003, 'triangle'); } return true;
      case 'air': { const id = {drones:'swarm-carrier', heli:'gunship', gunship:'airlift'}[e.arm]; if (id) sample(id, {...e, x:side ? 40 : -40, z:0}, .3, {key:'rift-air', gap:2, priority:2, length:2}); else if (!side && e.arm === 'dragon' && ready('rift-roar', 3)) { const f = fx(true, -.3, .8); f.pulse(0, 1.1, 170, 70, .26, .09, 'sawtooth'); f.hiss(.02, 1, 700, .5, .1, 'bandpass', 260); } return true; }
      case 'airshot': if (side) sample('west-ciws', e, .2, {key:'heli', gap:.42, priority:1, length:.34, rate:.9}); else if (ready('rift-breath', .3)) at(.7).hiss(0, .5, 900, .4, .05, 'lowpass', 400); return true;
      case 'unitdown': case 'airdown': case 'turretdown': if (ready('rift-down', .2)) { const f = at(); if (e.spent) f.hiss(0, .5, 1200, .2, .06, 'bandpass', 300); else { f.blast(0, .85); f.pulse(.1, .5, 600, 90, .07, .01, 'triangle'); } } return true;
      case 'raise': case 'heavy': case 'refit': if (ready('rift-raise', .25)) { const f = at(.8); f.clack(0, .8); f.clack(.12, .6); if (!side) ring(f, [0, 3, 6], .06, .05, 'sine', .05); } return true;
      case 'overrun': case 'singe': case 'die': case 'hit': return true;
      // The gates, the front and everything else sound as they always did.
      case 'wallshot': if (ready('rift-wall', .3)) at(.5).pulse(0, .2, 300, 90, .12); return true;
    }
    return false;
  };
})((globalThis.WG = globalThis.WG || {}));
