// Runs Rift War: the loop, the saved war, the keys and what each event shows.
// controller.js hands over the screen while WG.game.mode is 'rift'.
((WG) => {
  'use strict';
  const {RIFT, clamp, World: at} = WG;
  const {arms, SIDES, MYSTIC, HUMAN} = RIFT;
  const STEP = WG.TUNE.STEP, {abs, max, min, round, ceil} = Math;

  class RiftGame {
    // host: {game, R, audio, store, home(), settings(), muted(), camera(dt)}
    constructor(host) {
      Object.assign(this, host);
      this.steps = Octant.fixedSteps(STEP);
      this.ui = new WG.RiftUI({
        sell:id => this.ready() && this.order(() => this.sim.sell(id)),
        research:id => this.order(() => this.sim.research(id), true),
        refine:tree => this.order(() => this.sim.refine(tree), true),
        trade:(from, share) => this.order(() => this.sim.trade(from, share)),
        truce:() => this.ready() && this.order(() => this.sim.forge()),
        rebuild:() => this.rebuild(),
        pause:() => this.pause(), quit:() => this.leave(), restart:() => this.start(true),
        mute:() => this.mute(), overview:() => this.overview(), sound:name => this.audio.play(name)
      });
    }
    // The saved war, or null. Damaged saves count as none.
    saved() { const s = this.store.get('duel', null); return s && s.v === 1 && Array.isArray(s.owned) && Number.isFinite(s.day) ? s : null; }
    save() { if (this.sim && this.game.mode === 'rift') this.store.set('duel', this.sim.save()); }
    get awake() { return this.game.mode === 'rift' && !this.paused && !this.ui.stops; }
    ready() { return this.awake && this.sim.phase === 'war'; }
    // Run one order and show its results in the same frame.
    order(f, keep) { const done = f(); this.flush(); if (done && keep) this.save(); this.ui.t = 0; return done; }

    start(again = false) {
      const old = again ? null : this.saved();
      const S = this.game, sim = new WG.Duel((Math.random() * 1e9) | 0, old);
      sim.theater = 'meadow';
      this.sim = S.sim = sim;
      S.mode = 'rift';
      S.paused = this.paused = false;
      this.alertAt = 0;
      this.fellAt = 0;
      this.told = new Set(old ? Object.keys(old.sold || {}) : []);
      this.steps.reset();
      document.body.className = 'rift';
      WG.UI.hide();
      this.ui.open(sim);
      this.ui.sound(this.muted());
      this.R.reset();
      this.R.duelView(true);
      this.R.resize();
      this.overview(true);
      this.audio.init();
      this.audio.play('horn');
      if (old) this.ui.news('Round ' + sim.day + '. The war kept your seat warm.', 'big', 3.6);
      else this.ui.news('Psst. ' + (WG.touch ? 'Tap' : 'Click') + ' the glowing tile to make your first sale.', 'big', 7);
      this.save();
      WG.stats.start({mode:'duel', resumed:!!old, round:sim.day});
    }
    leave() {
      this.save();
      WG.stats.retire();
      this.ui.leave();
      this.R.duelView(false);
      this.home();
    }
    overview(snap) {
      const c = this.R.cam, tall = innerWidth < innerHeight * .8;
      Object.assign(c, {tx:0, tz:tall ? 13 : 9, tdist:tall ? 108 : 102, tyaw:0, tlow:0});
      if (snap) Object.assign(c, {x:0, z:c.tz, dist:c.tdist, yaw:0, low:0});
    }
    pause(reason) {
      if (this.game.mode !== 'rift' || this.sim.phase !== 'war') return;
      if (this.paused) {
        this.paused = this.game.paused = false;
        this.ui.close();
        WG.stats.resume();
      } else {
        this.paused = this.game.paused = true;
        this.save();
        this.ui.pause(this.sim);
        WG.stats.pause(reason);
      }
      this.audio.play('click');
    }
    // The page went out of sight.
    hide() { if (!this.paused && this.sim.phase === 'war') this.pause('hidden'); else { this.save(); WG.stats.hidden(); } }
    rebuild() {
      if (!this.sim.rebuild()) return;
      this.ui.close();
      this.flush();
      this.fellAt = 0;
      this.overview();
      this.save();
    }
    frame(dt) {
      const s = this.sim, ui = this.ui;
      if (this.awake && s.phase === 'war') this.steps.advance(dt, () => {
        s.step(STEP);
        WG.stats.progress(s.day, s.roundT);
        this.flush();
        return this.sim === s && this.awake && s.phase === 'war';
      });
      if (this.fellAt > 0 && (this.fellAt -= dt) <= 0) ui.bill(s);
      const still = this.paused || ui.sheet === 'lab';
      if (!still) {
        this.camera(dt);
        this.watch(s, dt);
        const alpha = s.phase === 'war' ? this.steps.alpha : 1;
        this.R.frame(s, alpha, dt);
        ui.marks(s, this.R, alpha);
      }
      ui.update(s, this.paused ? 0 : dt);
      this.audio.update(dt, {rain:0, day:.4, paused:still || s.phase !== 'war', over:false,
        intensity:clamp((s.k[0].alive + s.k[1].alive) / 130, 0, 1), tension:clamp((abs(s.lead) - .25) / .6, 0, 1)});
    }
    flush() { for (const e of this.sim.drain()) this.event(e); }
    // A short line in character, by Till or by one of the two buyers. It never
    // covers news that matters, and it comes at most once in a while.
    chat(event, side, words, gap = 11) {
      const s = this.sim;
      if (s.time < (this.chatAt || 0) && s.time > (this.chatAt || 0) - 60) return;
      const line = WG.RIFT_TEXT.say(event, side, words);
      if (!line) return;
      this.chatAt = s.time + gap;
      this.ui.news(line, side === 'till' ? '' : SIDES[side].id, 3.2);
    }
    // Say once in a while who needs help, and what stops the slide.
    watch(s, dt) {
      if (s.phase !== 'war' || abs(s.lead) < .25 || (this.alertAt -= dt) > 0) return;
      const weak = s.lead > 0 ? HUMAN : MYSTIC;
      if (abs(s.lead) < .5) {
        // No need to step in yet. The buyers boast, worry or complain about your other customer.
        this.alertAt = 5;
        const mood = ['winning', 'losing', 'caught'][this.mood = ((this.mood ?? -1) + 1) % 3];
        return this.chat(mood, mood === 'losing' ? weak : 1 - weak, {}, 24);
      }
      this.alertAt = 14;
      this.ui.news(SIDES[weak].name + ' are losing. ' + (s.truces && abs(s.lead) > .7 ? 'Call a ceasefire.' : 'Sell to them before the gate breaks.'), 'bad', 3.6, 1);
    }
    spot(x, y, z) { const p = this.R.screen(x, at.height(x, z) + y, z), box = this.R.canvas.getBoundingClientRect(); return [p[0] + box.left, p[1] + box.top]; }
    event(e) {
      const s = this.sim, ui = this.ui, n = v => round(v).toLocaleString('en-US');
      this.audio.event(e, s);
      this.R.event(e);
      WG.stats.event(e.type, s.day, e);
      switch (e.type) {
        case 'sale': {
          const c = at.CAMP[e.side];
          ui.fly(e.side, this.spot(c.x, 5, c.z), min(9, 3 + round(Math.log2(1 + e.price / 60))), '+' + n(e.price), e.side === HUMAN);
          // The first load of each weapon says what it does.
          if (!this.told.has(e.load.id)) { this.told.add(e.load.id); if (s.bought || this.told.size > 2) ui.news(e.load.label + ': ' + e.load.detail, '', 5.5); }
          break;
        }
        case 'gold': ui.fly(MYSTIC, this.spot(-3, 2, 31), min(12, 3 + round(Math.log2(1 + e.n / 12)))); break;
        case 'filled': if (e.streak % 5 || !e.streak) this.chat('filled', e.side); else ui.news(WG.RIFT_TEXT.say('streak', 'till', {n:e.streak}) + ' Every sale pays ' + round(RIFT.TUNING.STREAK * min(RIFT.TUNING.STREAK_MAX, e.streak) * 100) + '% more.', 'big', 2.4); break;
        case 'order':
          // Plain words until the player has read them twice, then in character.
          this.asked ||= {};
          if (!e.soft && (s.stats.filled < 4 || e.wish) && (this.asked[e.wish || e.id] = (this.asked[e.wish || e.id] || 0) + 1) <= 2) {
            this.chatAt = s.time + 4;
            ui.news(SIDES[e.side].name + (e.wish && !s.owns(e.wish) ? ' need ' + arms[e.wish].label + ' to stop ' + arms[e.against].label + '. Research it.' : ' want ' + arms[e.id].label + ' to stop ' + arms[e.against].label + '.'), SIDES[e.side].id, 3.2);
          } else this.chat(e.soft ? 'call' : 'order', e.side, {item:arms[e.wish && !s.owns(e.wish) ? e.wish : e.id].label, enemy:arms[e.against]?.label});
          break;
        case 'lapsed': this.chat('lapsed', e.side, {item:arms[e.id].label}); break;
        case 'research': if (e.node.kind === 'arm') ui.news('Now on sale: ' + e.node.name + '. The first loads pay 50% more.', 'big', 4, 1); break;
        case 'goal':
          ui.news('Done: ' + e.title, 'big', 3, 1);
          this.pay(e.gold, e.credits);
          break;
        case 'round':
          ui.news('Round ' + e.done + ' survived. Both sides pay a bonus.', 'big', 3, 1);
          this.pay(e.gold, e.credits);
          this.save();
          break;
        case 'rate': ui.news(WG.RIFT_TEXT.say(e.up ? 'rateUp' : 'rateDown', 'till'), '', 3.2); break;
        case 'truce': ui.news(SIDES[e.side].name + ' pull back. Use the pause to arm the other side.', 'big', 3.4, 1); this.chatAt = 0; this.chat('truce', e.side, {}, 8); break;
        case 'held': ui.news(SIDES[e.side].name + ' barely held the gate. Next time it falls.', 'bad', 5, 2); break;
        case 'advance': ui.news('You were out of stock money. A bank lends you ' + n(e.amount) + ' credits.', 'big', 4, 1); break;
        case 'turretdown': if (!e.spent && s.stats.sold < 60) ui.news(SIDES[e.side].name + ' lost their ' + arms[e.arm].label + '.', 'bad', 2.4); break;
        case 'deny':
          this.audio.play('deny');
          if (e.text === 'All trucks deployed') e.text = 'Every truck is on the road';
          else if (e.text.startsWith('Not enough')) ui.shake(e.text.endsWith('gold') ? 0 : 1);
          ui.news(e.text.replace(/[.!?]?$/, '.'), 'bad', 1.8, 2);
          break;
        case 'fall': {
          const c = this.R.cam;
          Object.assign(c, {tx:(e.side ? 1 : -1) * 42, tz:3, tdist:62, tyaw:(e.side ? -1 : 1) * .35});
          this.fellAt = 3.6;
          ui.close();
          ui.news(SIDES[e.side].hq + ' falls!', 'bad', 4, 3);
          break;
        }
        case 'rebuilt': ui.news('Open for business again.', 'big', 3, 1); break;
      }
    }
    // A bonus rains on both balances from the middle of the field.
    pay(gold, credits) {
      const at = [innerWidth / 2, innerHeight * .24];
      if (gold) this.ui.fly(MYSTIC, [at[0] - 50, at[1]], 6, '+' + gold.toLocaleString('en-US'));
      if (credits) this.ui.fly(HUMAN, [at[0] + 50, at[1]], 6, '+' + credits.toLocaleString('en-US'));
    }
    key(h, event, button) {
      const ui = this.ui, s = this.sim;
      if (h === 'escape' || h === 'p') { if (ui.sheet && ui.sheet !== 'pause') return ui.close(true); return this.pause(); }
      if (h === 'enter' || h === ' ') {
        if (button) { event.preventDefault(); document.activeElement.click(); return; }
        if (ui.sheet === 'bill') return this.rebuild();
        if (ui.sheet === 'pause') return this.pause();
        if (ui.sheet === 'lab') { ui.el.sheet.querySelector('.rift-buy:not(:disabled)')?.click(); return; }
        if (h === ' ') { event.preventDefault(); this.overview(); }
        return;
      }
      if (this.paused || ui.sheet === 'bill') return;
      if (h === 'l' || h === 'r') return ui.sheet === 'lab' ? ui.close(true) : ui.lab();
      if (ui.sheet === 'lab') return;
      if (h === 'x') return ui.exchange();
      if (h === 'f') return ui.act.truce();
      if (h === 'h') return this.overview();
      const a = '1234'.indexOf(h), b = '7890'.indexOf(h);
      if (a >= 0) ui.tap(MYSTIC, a); else if (b >= 0) ui.tap(HUMAN, b);
    }
  }
  Object.assign(WG, {RiftGame});
})((globalThis.WG = globalThis.WG || {}));
