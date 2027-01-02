// The screens of Rift War: two market stalls, one wallet, the research lab,
// the exchange and the bill after a collapse. All markup sits in one element,
// #rift, so a theme can restyle it without touching the rules. Layout lives in
// rift.css and every word about the two sides in rift-text.js.
((WG) => {
  'use strict';
  const {RIFT, clamp, World: at} = WG;
  const {arms, nodes, byId, SIDES, BRANCHES, ROMAN, MYSTIC, HUMAN} = RIFT;
  const {min, max, round, floor, abs, random} = Math;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICONS = {
    troops:'<circle cx="12" cy="6" r="3.4"/><path d="M5.5 21v-4.5a6.5 6.5 0 0 1 13 0V21"/><circle cx="4.6" cy="9" r="2.1"/><circle cx="19.4" cy="9" r="2.1"/>',
    heavy:'<path d="M6 21V11l3-3h6l3 3v10M9 21v-5h6v5M9.5 8V4h5v4M3 12v5m18-5v5"/>',
    turret:'<path d="M5 21h14l-2-5H7zM8 16V9h8v7M9 9l6-6M12 9V5"/>',
    sky:'<path d="M12 9c2-5 6-6 10-5-1 4-4 6-7 6m-3-1C10 4 6 3 2 4c1 4 4 6 7 6m3-1v10m-3 2 3-3 3 3"/>',
    lab:'<path d="M9 2h6M10 2v7l-6 10a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3L14 9V2M7 15h10"/>',
    swap:'<path d="M4 8h15l-4-5M20 16H5l4 5"/>', lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>', close:'<path d="m5 5 14 14M19 5 5 19"/>', truce:'<path d="M5 22V3m0 1c5-3 8 3 14 0v9c-6 3-9-3-14 0"/>',
    pause:'<path d="M5 4h5v16H5zm9 0h5v16h-5z" stroke="none" fill="currentColor"/>', sound:'<path d="M2 9h4l5-4v14l-5-4H2zM15 8a5.9 5.9 0 0 1 0 8m3-11a9.9 9.9 0 0 1 0 14"/>', mute:'<path d="M2 9h4l5-4v14l-5-4H2zM16 9l6 6m0-6-6 6"/>',
    goal:'<path d="m12 2 3 6.5 7 .8-5 5 1.3 7L12 18l-6.3 3.3 1.3-7-5-5 7-.8z"/>',
    truck:'<path d="M2 16V6h11v10M13 9h5l4 4v3h-2M2 16h2m5 0h6"/><circle cx="6.5" cy="17" r="2.3"/><circle cx="17.5" cy="17" r="2.3"/>',
    axle:'<path d="M3.5 18a9.5 9.5 0 1 1 17 0M12 14l4.5-5"/><circle cx="12" cy="14" r="1.8"/>',
    bulk:'<path d="M8.5 11V4h7v7M3 20v-7h9v7zM12 20v-7h9v7zM11 4v3h2V4M6.5 13v3h2v-3m7 0v3h2v-3"/>',
    herald:'<path d="M6 16v-6a6 6 0 0 1 12 0v6l2 2.5H4zM10 21h4M12 4V2"/>'
  };
  // Depot upgrades come in families, so truck 4 to 7 share one picture.
  const house = id => id.startsWith('truck') ? 'truck' : id.startsWith('axle') ? 'axle' : ({changer:'swap', envoy:'truce'})[id] || id;
  const svg = (id, cls = '') => '<svg class="rift-ico ' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[id] || '') + '</svg>';
  const COIN = ['<i class="rift-coin gold" aria-hidden="true"></i>', '<i class="rift-coin credit" aria-hidden="true"></i>'];
  const KIND = ['gold', 'credit'];
  // 950, 12.4k, 1.25M. Balances stay exact up to five digits.
  const num = (n, exact = 99999) => {
    const v = abs(round(n)), s = n < 0 ? '−' : '';
    if (v <= exact) return s + v.toLocaleString('en-US');
    return s + (v < 1e6 ? (v / 1e3).toFixed(v < 1e5 ? 1 : 0) + 'k' : (v / 1e6).toFixed(v < 1e7 ? 2 : 1) + 'M');
  };
  const pic = a => '<img alt="" draggable="false" src="' + ((globalThis.art || {})[a.art] || '') + '">';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
  const set = (e, v) => { if (e && e.textContent !== String(v)) e.textContent = v; };
  const cls = (e, name, on) => { if (e && e.classList.contains(name) !== !!on) e.classList.toggle(name, !!on); };

  // Change only what differs. A button under a finger survives a new price, and
  // the keyboard and the scroll position keep their place.
  const patch = (now, next) => {
    if (now.nodeType !== next.nodeType || now.nodeName !== next.nodeName) return now.replaceWith(next);
    if (now.nodeType === 3) { if (now.data !== next.data) now.data = next.data; return; }
    for (const {name} of [...now.attributes]) if (!next.hasAttribute(name)) now.removeAttribute(name);
    for (const {name, value} of next.attributes) if (now.getAttribute(name) !== value) now.setAttribute(name, value);
    const a = [...now.childNodes], b = [...next.childNodes];
    b.forEach((n, i) => a[i] ? patch(a[i], n) : now.append(n));
    for (const n of a.slice(b.length)) n.remove();
  };
  // A heap of coins or credit chips that grows with the balance. Each piece
  // falls to its own place in the heap, and the canvas rests when they settle.
  class Heap {
    constructor(canvas, side) {
      this.canvas = canvas; this.side = side; this.list = []; this.want = 0; this.busy = true;
      this.spots = [];
      for (let row = 0, width = 9; width > 0; row++, width--) for (let i = 0; i < width; i++) this.spots.push([(i - (width - 1) / 2) * .108 + .5 + (row % 2 ? .012 : -.012), row]);
    }
    target(balance) {
      const n = balance < 1 ? 0 : clamp(round(4.3 * Math.log(1 + balance / (this.side ? 22 : 4.4))), 1, this.spots.length);
      if (n !== this.want) { this.want = n; this.busy = true; }
    }
    step(dt) {
      if (!this.busy) return;
      const box = this.canvas, dpr = min(2, devicePixelRatio || 1), w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      if (box.width !== round(w * dpr)) { box.width = round(w * dpr); box.height = round(h * dpr); }
      while (this.list.length > this.want) this.list.pop();
      this.wait = (this.wait || 0) - dt;
      if (this.list.length < this.want && this.wait <= 0) {
        const [x, row] = this.spots[this.list.length];
        this.list.push({x, row, y:-.3, v:0, tilt:(random() - .5) * .5});
        this.wait = calm ? 0 : .035;
      }
      const g = box.getContext('2d'), r = w * .085, thick = min(h * .1, r * .62);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      let moving = this.list.length !== this.want;
      for (const c of this.list) {
        const rest = 1 - (c.row + .75) * thick / h;
        if (c.y < rest) { c.v += dt * 5.5; c.y = calm ? rest : min(rest, c.y + c.v * dt * 2); moving = true; }
        this.piece(g, c.x * w, c.y * h, r, thick, c.y < rest ? c.tilt : 0);
      }
      this.busy = moving;
    }
    piece(g, x, y, r, thick, tilt) {
      g.save(); g.translate(x, y); g.rotate(tilt);
      const [edge, face, mark] = this.side ? ['#14859a', '#4fe3ee', '#d8fbff'] : ['#b06a08', '#ffce3d', '#fff0b0'];
      g.fillStyle = edge;
      if (this.side) { g.beginPath(); g.roundRect(-r, -thick * .5, r * 2, thick * 1.25, 2); g.fill(); g.fillStyle = face; g.beginPath(); g.roundRect(-r, -thick * .5, r * 2, thick * .8, 2); g.fill(); g.fillStyle = mark; g.fillRect(-r * .6, -thick * .25, r * .55, thick * .28); }
      else { g.beginPath(); g.ellipse(0, thick * .42, r, thick * .62, 0, 0, 7); g.fill(); g.fillStyle = face; g.beginPath(); g.ellipse(0, 0, r, thick * .6, 0, 0, 7); g.fill(); g.fillStyle = mark; g.beginPath(); g.ellipse(-r * .3, -thick * .14, r * .34, thick * .16, 0, 0, 7); g.fill(); }
      g.restore();
    }
  }

  class RiftUI {
    // `act` holds what the buttons may do. See rift-game.js.
    constructor(act) {
      this.act = act;
      this.sheet = null;
      this.tab = MYSTIC;
      this.share = .25;
      const root = this.root = document.createElement('div');
      root.id = 'rift';
      root.hidden = true;
      root.innerHTML = this.frame();
      document.body.append(root);
      this.el = {};
      for (const e of root.querySelectorAll('[data-e]')) this.el[e.dataset.e] = e;
      this.tiles = [0, 1].map(side => [0, 1, 2, 3].map(branch => root.querySelector('.rift-tile[data-side="' + side + '"][data-branch="' + branch + '"]')));
      this.heaps = [0, 1].map(side => new Heap(this.el['heap' + side], side));
      root.addEventListener('click', e => this.click(e));
    }
    frame() {
      const stall = side => '<div role="group" class="rift-stall ' + SIDES[side].id + '" aria-label="' + SIDES[side].name + '">' +
        '<button class="rift-order" data-r="order" data-side="' + side + '" data-e="order' + side + '"><span class="rift-face"></span><span class="rift-ask"><small></small><b></b><em></em></span><strong></strong><u></u></button>' +
        '<div class="rift-tiles">' + BRANCHES.map((b, i) => '<div class="rift-tile" data-side="' + side + '" data-branch="' + i + '"><button class="rift-sell" data-r="sell"><span class="rift-pic"></span><b class="rift-name"></b>' +
          '<span class="rift-deal"><span class="rift-gain">' + COIN[side] + '<b></b></span><small class="rift-cost"></small></span><i class="rift-tag"></i></button><button class="rift-tier" data-r="cycle" aria-label="Pick another version"></button></div>').join('') + '</div></div>';
      const hq = side => '<div class="rift-hq ' + SIDES[side].id + '"><b data-e="hq' + side + '">' + SIDES[side].name + '</b><i class="rift-bar"><u data-e="gate' + side + '"></u></i></div>';
      const heap = side => '<button class="rift-heap ' + KIND[side] + '" data-r="exchange" data-from="' + side + '" data-e="pile' + side + '"><canvas data-e="heap' + side + '"></canvas><span><small>' + SIDES[side].coin + '</small><b data-e="bal' + side + '">0</b></span></button>';
      return '<div id="riftBounds" aria-hidden="true"></div><canvas class="rift-marks" data-e="marks" aria-hidden="true"></canvas>' +
        '<div class="rift-top"><button class="rift-key" data-r="pause" aria-label="Pause">' + svg('pause') + '</button>' +
        '<button class="rift-war" data-r="overview" aria-label="Show the whole battlefield">' + hq(0) + '<div class="rift-mid"><span data-e="round"></span><i class="rift-line"><u data-e="front"></u></i></div>' + hq(1) + '</button>' +
        '<button class="rift-key" data-r="mute" data-e="mute" aria-label="Sound"></button></div>' +
        '<div class="rift-field"><button class="rift-goal" data-r="goal" data-e="goal"></button><div class="rift-news" data-e="news" role="status"></div></div>' +
        '<div role="group" class="rift-wallet" aria-label="Your account">' + heap(0) +
          '<div class="rift-total"><small>Account</small><b data-e="total">0</b><button class="rift-rate" data-r="exchange" data-e="rate"></button></div>' + heap(1) + '</div>' +
        '<div class="rift-market">' + stall(0) + stall(1) + '</div>' +
        '<div class="rift-foot"><div class="rift-trucks" data-e="trucks" aria-label="Trucks"></div>' +
          '<button class="rift-lab" data-r="lab" data-e="lab">' + svg('lab') + '<span><b>Research</b><small data-e="next"></small></span><i class="rift-bar"><u data-e="nextbar"></u></i><em data-e="count"></em></button>' +
          '<button class="rift-truce" data-r="truce" data-e="truce">' + svg('truce') + '<span>Ceasefire</span><em></em></button></div>' +
        '<div class="rift-fly" data-e="fly" aria-hidden="true"></div><div class="rift-sheet" data-e="sheet" hidden></div>';
    }
    open(sim) {
      this.sim = sim;
      this.shown = [sim.gold, sim.purse];
      this.hold = [0, 0];
      this.t = 0;
      this.lines = [];
      this.skip = [null, null];
      this.feed(null);
      this.close();
      this.root.hidden = false;
      for (const h of this.heaps) { h.list.length = 0; h.want = -1; }
      this.update(sim, 0);
    }
    leave() { this.close(); this.root.hidden = true; this.el.fly.textContent = ''; }
    click(e) {
      const b = e.target.closest('[data-r]');
      if (!b || b.disabled) return;
      const side = +(b.dataset.side ?? b.parentNode.dataset.side), branch = +(b.parentNode.dataset.branch ?? 0), {sim, act} = this;
      if (e.detail) b.blur();
      switch (b.dataset.r) {
        case 'sell': this.tap(side, branch); break;
        case 'cycle': this.skip[side] = sim.orderFor[side]; if (sim.cycle(side, branch)) act.sound('click'); this.t = 0; break;
        case 'order': this.answer(side); break;
        case 'lab': this.lab(); break;
        case 'goal': this.aim(); break;
        case 'exchange': this.exchange(b.dataset.from == null ? null : +b.dataset.from); break;
        case 'truce': act.truce(); break;
        case 'pause': act.pause(); break;
        case 'mute': act.mute(); break;
        case 'overview': act.overview(); break;
        case 'close': this.close(true); break;
        case 'tab': this.tab = +b.dataset.tab; this.pick = null; this.drawLab(); break;
        case 'node': this.pick = b.dataset.id; act.sound('click'); this.drawLab(); break;
        case 'buy': if (act.research(b.dataset.id)) this.bought(b.dataset.id); else this.drawLab(); break;
        case 'refine': act.refine(+b.dataset.tree); this.drawLab(); break;
        case 'share': this.share = +b.dataset.share; this.drawExchange(); break;
        case 'trade': act.trade(+b.dataset.from, this.share); this.drawExchange(); break;
        case 'resume': act.pause(); break;
        case 'quit': act.quit(); break;
        case 'again': if (b.dataset.sure) act.restart(); else { b.dataset.sure = 1; b.textContent = 'Tap again to erase this war'; } break;
        case 'rebuild': act.rebuild(); break;
      }
    }

    // --- The market ----------------------------------------------------
    // While a buyer waits for something, its tile shows exactly that.
    onTile(side, branch) {
      const s = this.sim, o = s.orderFor[side];
      if (o && o !== this.skip[side] && arms[o.id].branch === branch && s.owns(o.id)) return arms[o.id];
      return s.picked(side, branch);
    }
    tap(side, branch) {
      const a = this.onTile(side, branch);
      if (a) { if (this.act.sell(a.id)) this.bump(this.tiles[side][branch]); } else this.lab(RIFT.arm(side, branch, 1).id);
      this.t = 0;
    }
    answer(side) {
      const s = this.sim, o = s.orderFor[side];
      if (!o) return;
      if (s.owns(o.id)) { if (this.act.sell(o.id)) this.bump(this.tiles[side][arms[o.id].branch]); this.t = 0; } else this.lab(o.wish || o.id);
    }
    bump(e) { if (!calm && e.animate) e.animate([{transform:'scale(.94)'}, {transform:'scale(1.03)'}, {transform:'none'}], {duration:190}); }
    tile(side, branch) {
      const s = this.sim, e = this.tiles[side][branch], a = this.onTile(side, branch), show = a || RIFT.arm(side, branch, 1), key = show.id + !!a;
      const [sell, tier] = e.children, [face, name, deal, tag] = sell.children, [gain, cost] = deal.children, o = s.orderFor[side];
      if (e.dataset.key !== key) {
        e.dataset.key = key;
        face.innerHTML = pic(show) + svg(BRANCHES[branch].id, 'rift-kind');
        set(name, show.label);
        sell.title = show.name + '. ' + show.blurb + '. ' + BRANCHES[branch].why;
      }
      cls(e, 'locked', !a);
      if (!a) {
        const c = s.nodeCost(show.id), ok = !s.nodeWhy(show.id);
        set(gain.lastChild, num(c, 9999)); set(cost, 'Research'); set(tag, ''); tier.hidden = true;
        cls(e, 'off', false); cls(e, 'ready', ok); cls(e, 'wanted', o?.wish === show.id);
        return;
      }
      const why = s.whyNot(a.id), pay = s.costOf(a.id), profit = s.priceOf(a.id) - pay, wanted = o?.id === a.id && !o.soft, call = o?.id === a.id && o.soft;
      set(gain.lastChild, '+' + num(profit, 9999));
      set(cost, 'costs ' + num(pay, 9999));
      set(tag, wanted ? '×' + o.mult.toFixed(1) : call ? '×' + o.mult.toFixed(2).replace(/0$/, '') : s.fresh[a.id] ? 'New ×1.5' : '');
      const many = RIFT.line(side, branch).filter(x => s.owns(x.id)).length;
      tier.hidden = many < 2;
      set(tier, ROMAN[a.tier]);
      cls(e, 'off', !!why); cls(e, 'poor', why.startsWith('Not enough')); cls(e, 'wanted', wanted || call); cls(e, 'fresh', !!s.fresh[a.id]); cls(e, 'ready', false);
      cls(e, 'soft', s.demandFor[a.id] < .72);
    }
    order(side) {
      const s = this.sim, e = this.el['order' + side], o = s.orderFor[side], [face, ask, mult, bar] = e.children, [small, big, em] = ask.children;
      const key = o ? o.id + o.against + o.wish : '-';
      if (e.dataset.key !== key) {
        e.dataset.key = key;
        const a = o && arms[o.id];
        cls(e, 'none', !o); cls(e, 'urgent', !!(o && !o.soft)); cls(e, 'wish', !!(o && !s.owns(o.id)));
        face.innerHTML = a ? pic(a) : '';
        set(small, o ? SIDES[side].name + (s.owns(o.id) ? ' want' : ' dream of') : SIDES[side].name);
        set(big, a ? a.label : '');
        set(em, !o ? '' : o.against ? 'beats ' + arms[o.against].label : '');
        if (o && !o.soft && !calm && e.animate) e.animate([{transform:'translateY(-6px)', opacity:.4}, {transform:'none', opacity:1}], {duration:220});
      }
      set(mult, o ? s.owns(o.id) ? '×' + (o.mult * (s.owns('herald') ? 1.15 : 1)).toFixed(1) : 'Lab' : '');
      bar.style.transform = 'scaleX(' + (o ? clamp(o.t / o.max, 0, 1).toFixed(3) : 0) + ')';
      if (!o) { const t = s.terr(side); set(big, t > .12 ? 'Winning' : t < -.12 ? 'Losing ground' : 'Holding'); set(em, t > .03 ? 'pays ' + round((s.mood(side) - 1) * 100) + '% more' : t < -.03 ? 'pays ' + round((1 - s.mood(side)) * 100) + '% less' : 'pays the usual'); }
    }

    // --- Every frame ---------------------------------------------------
    update(s, dt) {
      const {el} = this, now = [s.gold, s.purse];
      for (const side of [0, 1]) {
        // The number climbs when the money lands, not when it leaves.
        if (now[side] > this.shown[side] && this.hold[side] > 0) this.hold[side] -= dt;
        else this.shown[side] += (now[side] - this.shown[side]) * (dt ? 1 - Math.exp(-dt * 9) : 1);
        if (abs(now[side] - this.shown[side]) < .6) this.shown[side] = now[side];
        set(el['bal' + side], num(this.shown[side]));
        this.heaps[side].target(this.shown[side]);
        this.heaps[side].step(dt);
      }
      set(el.total, num(this.shown[1] + this.shown[0] * s.exchange, 999999));
      if (this.lines.length && (this.lines[0].t -= dt) <= 0) { this.lines.shift(); this.feed(this.lines[0]); }
      if ((this.t -= dt) > 0) return;
      this.t = .1;
      const log = s.rateLog, was = log[max(0, log.length - 16)], up = s.exchange >= was;
      const rate = '1 ' + COIN[0] + ' = <b>' + s.exchange.toFixed(2) + '</b> ' + COIN[1] + '<i class="' + (up ? 'up' : 'down') + '">' + (up ? '▲' : '▼') + '</i>';
      if (this.rateText !== rate) { this.rateText = rate; el.rate.innerHTML = rate; }
      for (const side of [0, 1]) {
        const k = s.k[side], f = clamp(k.gate / k.gateMax, 0, 1);
        el['gate' + side].style.transform = 'scaleX(' + f.toFixed(3) + ')';
        cls(el['gate' + side].parentNode, 'low', f < .4);
        this.order(side);
        for (let b = 0; b < 4; b++) this.tile(side, b);
      }
      set(el.round, 'Round ' + s.day + ' · ' + max(0, Math.ceil(RIFT.TUNING.ROUND - s.roundT)) + 's');
      el.front.style.transform = 'translateX(' + clamp(s.lead * 46, -46, 46).toFixed(1) + 'cqw)';
      const g = s.goal(), text = g ? '<span>' + svg('goal') + esc(g.title) + (g.of > 1 ? ' <b>' + min(g.of, g.get(s)) + '/' + g.of + '</b>' : '') + '</span><small>' + [0, 1].filter(i => g.pay[i]).map(i => COIN[i] + '+' + num(g.pay[i])).join(' ') + '</small>' : '';
      if (this.goalText !== text) { this.goalText = text; el.goal.innerHTML = text; el.goal.hidden = !text; }
      const nx = s.nextNode(), ready = s.ready().length;
      if (nx) {
        set(el.next, ready ? nx.node.name + ' is ready' : nx.node.name + ' · ' + num(nx.cost, 9999) + ' ' + SIDES[nx.node.pays].coin);
        el.nextbar.style.transform = 'scaleX(' + clamp(s.balance(nx.node.pays) / nx.cost, 0, 1).toFixed(3) + ')';
      } else set(el.next, 'Masterwork');
      set(el.count, ready || '');
      cls(el.lab, 'ready', ready > 0);
      if (el.trucks.children.length !== s.wagons.length) el.trucks.innerHTML = s.wagons.map(() => '<i><u></u></i>').join('');
      s.wagons.forEach((w, i) => {
        const e = el.trucks.children[i], name = w.state === 'idle' ? 'idle' : SIDES[w.side].id + ' ' + w.state;
        if (e.className !== name) e.className = name;
        e.firstChild.style.transform = 'scaleX(' + (w.state === 'idle' ? 1 : clamp(w.state === 'out' ? w.t / 2 : 1 - w.t / 2, .05, 1)).toFixed(2) + ')';
      });
      set(el.truce.lastChild, s.truces);
      cls(el.truce, 'off', s.truces <= 0 || s.k.some(k => k.rout > 0));
      cls(el.truce, 'help', s.truces > 0 && abs(s.lead) > .55);
      this.point(s);
      if (this.sheet === 'exchange') this.drawExchange();
    }
    // A soft pulse on the one button the current goal needs.
    point(s) {
      const g = s.goal(), mark = new Set();
      if (g) {
        if (g.id === 'human') mark.add(this.tiles[1][0]);
        if (g.id === 'mystic') mark.add(this.tiles[0][0]);
        if (g.id === 'first' || (g.id === 'six' && s.ready().length)) mark.add(this.el.lab);
        if (g.id === 'counter') for (const side of [0, 1]) { const o = s.orderFor[side]; if (o && !o.soft && s.owns(o.id)) mark.add(this.el['order' + side]); }
        if (g.id === 'defense') for (const side of [0, 1]) if (s.picked(side, 2)) mark.add(this.tiles[side][2]);
        if (g.id === 'trade') mark.add(this.el.rate);
      }
      for (const e of this.marked || []) if (!mark.has(e)) e.classList.remove('hint');
      for (const e of mark) cls(e, 'hint', true);
      this.marked = mark;
    }
    aim() {
      const g = this.sim.goal();
      if (!g) return;
      if (['first', 'six', 'second', 'twelve', 'third', 'twenty', 'fourth', 'thirty', 'all'].includes(g.id)) this.lab();
      else if (g.id === 'trade') this.exchange();
    }
    // Small bars over damaged hulls and defenses, and the charge left in each
    // defense. One canvas, redrawn with the battle.
    marks(s, R, alpha) {
      const c = this.el.marks, dpr = min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
      if (c.width !== round(w * dpr) || c.height !== round(h * dpr)) { c.width = round(w * dpr); c.height = round(h * dpr); }
      const g = c.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      if (s.phase !== 'war') return;
      const wide = clamp(3000 / R.cam.dist, 22, 54), TINT = ['#a566ff', '#ff8a1e'];
      const bar = (x, y, z, f, color, line) => {
        const p = R.screen(x, y, z);
        if (!(p[0] > -40 && p[0] < w + 40 && p[1] > 0 && p[1] < h)) return;
        const X = p[0] - wide / 2, Y = p[1] + line;
        g.fillStyle = '#101018b8'; g.beginPath(); g.roundRect(X - 1.5, Y - 1.5, wide + 3, 7, 3.5); g.fill();
        g.fillStyle = color; g.beginPath(); g.roundRect(X, Y, max(3, wide * clamp(f, 0, 1)), 4, 2); g.fill();
      };
      for (const m of s.mechs) if (!m.dead && m.hp < m.max) bar(m.px + (m.x - m.px) * alpha, at.height(m.x, m.z) + RIFT.HEAVY[m.arm].top + .9, m.pz + (m.z - m.pz) * alpha, m.hp / m.max, TINT[m.s], -4);
      for (const k of s.k) for (const t of k.turrets) if (t) {
        const y = at.height(t.x, t.z) + RIFT.TURRET[t.arm].top + .8;
        if (t.hp < t.max) bar(t.x, y, t.z, t.hp / t.max, TINT[t.s], -10);
        bar(t.x, y, t.z, t.charge / RIFT.TURRET[t.arm].charge, '#f4f0e2', -2);
      }
      for (const f of s.flyers) if (!f.dead && f.hp < f.max) bar(f.x, f.y + 2, f.z, f.hp / f.max, TINT[f.s], -4);
    }

    // --- Money in motion -----------------------------------------------
    // Coins hop to the gold heap one by one. Credits stream to the account in
    // a straight line of packets.
    fly(side, from, n, label, land = true) {
      const layer = this.el.fly, target = this.el['heap' + side].getBoundingClientRect(), x = target.left + target.width / 2, y = target.top + target.height * .6;
      if (label) {
        const e = document.createElement('b');
        e.className = 'rift-float ' + KIND[side];
        e.textContent = label;
        e.style.left = clamp(from[0], 50, innerWidth - 50) + 'px';
        e.style.top = max(70, from[1]) + 'px';
        layer.append(e);
        setTimeout(() => e.remove(), 1500);
      }
      if (!land) return;
      this.hold[side] = calm ? 0 : .5;
      if (calm || !layer.animate || document.hidden) return;
      for (let i = 0; i < n; i++) {
        const e = document.createElement('i'), lift = side ? 0 : -50 - random() * 70, mx = (from[0] + x) / 2 + (side ? 0 : random() * 60 - 30), my = (from[1] + y) / 2 + lift;
        e.className = 'rift-coin ' + KIND[side];
        layer.append(e);
        const go = e.animate([{transform:'translate(' + from[0] + 'px,' + from[1] + 'px) scale(.6)', opacity:0}, {opacity:1, offset:.12}, {transform:'translate(' + mx + 'px,' + my + 'px) scale(1.15)', offset:.5}, {transform:'translate(' + x + 'px,' + y + 'px) scale(.8)', opacity:1}],
          {duration:side ? 420 : 560, delay:i * (side ? 38 : 55), easing:side ? 'cubic-bezier(.5,0,.8,.6)' : 'ease-in', fill:'backwards'});
        go.onfinish = () => { e.remove(); if (i === 0 || i === n - 1) this.flash(side); };
      }
    }
    flash(side) { const e = this.el['pile' + side]; if (!calm && e.animate) e.animate([{transform:'none'}, {transform:'scale(1.07)'}, {transform:'none'}], {duration:200}); }
    shake(side) { const e = this.el['pile' + side]; if (!calm && e.animate) e.animate([0, -5, 5, -3, 0].map(x => ({transform:'translateX(' + x + 'px)'})), {duration:240}); }
    news(text, kind = '', t = 3.4, rank = 0) {
      if (this.lines.length && rank < this.lines[0].rank && this.lines[0].t > .8) { if (this.lines.length < 3) this.lines.push({text, kind, t, rank}); return; }
      this.lines.splice(0, rank > 0 ? 9 : 1, {text, kind, t, rank});
      this.feed(this.lines[0]);
    }
    feed(line) { const e = this.el.news; e.className = 'rift-news' + (line ? ' on ' + line.kind : ''); if (line) e.textContent = line.text; }
    sound(muted) { this.el.mute.innerHTML = svg(muted ? 'mute' : 'sound'); }

    // --- Sheets ---------------------------------------------------------
    // The lab, pause and the bill stop the war. The exchange does not, because
    // the rate has to keep moving while you watch it.
    get stops() { return !!this.sheet && this.sheet !== 'exchange'; }
    show(name, html, label) {
      const e = this.el.sheet, same = this.sheet === name;
      const page = '<div class="rift-page" role="dialog" tabindex="-1" aria-label="' + label + '">' + html + '</div>';
      if (same) {
        const next = document.createElement('template');
        next.innerHTML = page;
        return patch(e.firstChild, next.content.firstChild);
      }
      const from = document.activeElement;
      // Someone who came by keyboard gets the focus back afterwards.
      if (!this.sheet) this.back = from?.matches?.(':focus-visible') ? from : null;
      this.sheet = name;
      e.className = 'rift-sheet ' + name + ' in';
      e.hidden = false;
      e.innerHTML = page;
      for (const c of [...this.root.children]) if (c !== e && c !== this.el.fly) c.inert = name !== 'exchange';
      if (name !== 'exchange' || this.back) e.firstChild.focus({preventScroll:true});
      this.act.sheet?.(name);
    }
    close(sound) {
      if (sound && (this.sheet === 'bill' || this.sheet === 'pause')) return this.sheet === 'pause' ? this.act.pause() : undefined;
      if (sound) this.act.sound('click');
      this.sheet = null;
      this.pick = null;
      this.el.sheet.hidden = true;
      this.el.sheet.textContent = '';
      for (const c of this.root.children) c.inert = false;
      this.t = 0;
      if (this.back?.isConnected) this.back.focus({preventScroll:true});
      this.back = null;
      this.act.sheet?.(null);
    }
    lab(id) {
      const s = this.sim;
      if (s.phase !== 'war') return;
      // Open on the tree that has something to offer.
      const first = id || s.ready().sort((a, b) => s.wished.has(b) - s.wished.has(a) || byId[b].tier - byId[a].tier)[0] || s.nextNode()?.node.id;
      if (first) { this.tab = byId[first].tree; this.pick = first; }
      this.act.sound('click');
      this.drawLab();
    }
    bought(id) {
      const s = this.sim, ready = s.ready();
      this.drawLab();
      const e = this.el.sheet.querySelector('[data-id="' + id + '"]');
      if (e?.animate && !calm) e.animate([{transform:'scale(.8)'}, {transform:'scale(1.16)'}, {transform:'none'}], {duration:330});
      if (!ready.includes(this.pick)) this.pick = id;
    }
    node(id) {
      const s = this.sim, n = byId[id], why = s.nodeWhy(id), own = why === 'Owned', open = !why || why === 'short' || why.startsWith('Keep'), ready = !why;
      const pickArm = this.pick && arms[this.pick], a = arms[id];
      const tie = pickArm && a ? RIFT.counter(pickArm).id === id ? ' foe' : RIFT.victim(pickArm).id === id ? ' prey' : '' : '';
      return '<button class="rift-node ' + n.kind + (own ? ' own' : ready ? ' ready' : open ? ' open' : ' locked') + (this.pick === id ? ' on' : '') + tie + (s.wished.has(id) && !own ? ' wished' : '') + '" data-r="node" data-id="' + id + '" aria-label="' + esc(n.name) + '">' +
        (a ? '<span class="rift-pic">' + pic(a) + '</span>' : (n.kind === 'fork' ? '' : svg(house(id)))) + '<b>' + esc(a ? a.label : n.name) + '</b>' +
        (own ? '<small class="done">' + svg('check') + '</small>' : '<small>' + (open ? '' : svg('lock')) + COIN[n.pays] + num(s.nodeCost(id), 999) + '</small>') + '</button>';
    }
    tree(side) {
      const S = SIDES[side], s = this.sim, all = nodes.filter(n => n.tree === side).length;
      let out = '<section class="rift-tree ' + S.id + (this.tab === side ? ' on' : '') + '"><h3>' + S.lab + ' <small>' + s.count(side) + '/' + all + '</small></h3><div class="rift-grid">';
      BRANCHES.forEach((b, i) => { out += '<div class="rift-col"><h4>' + svg(b.id) + b.name + '</h4>'; for (let t = 1; t <= 4; t++) { out += this.node(RIFT.arm(side, i, t).id); if (t === 2) out += '<div class="rift-pair">' + RIFT.FORKS[b.id].map(f => this.node(S.id + '-' + f)).join('') + '</div>'; } out += '</div>'; });
      out += '</div>';
      if (s.treeDone(side)) out += '<button class="rift-refine" data-r="refine" data-tree="' + side + '"' + (s.canRefine(side) ? '' : ' disabled') + '>Masterwork ' + (s.levels[side] + 1) + ' · everything sells for 5% more<strong>' + COIN[side] + num(s.levelCost(side)) + '</strong></button>';
      return out + '</section>';
    }
    drawLab() {
      const s = this.sim, counts = [0, 1, 2].map(t => s.ready().filter(id => byId[id].tree === t).length), names = [SIDES[0].study, SIDES[1].study, 'Depot'];
      const tab = t => '<button data-r="tab" data-tab="' + t + '" aria-pressed="' + (this.tab === t) + '" class="' + (['mystic', 'human', 'house'][t]) + '">' + names[t][0].toUpperCase() + names[t].slice(1) + (counts[t] ? '<em>' + counts[t] + '</em>' : '') + '</button>';
      this.show('lab', '<div class="rift-head"><div class="rift-tabs">' + tab(0) + tab(1) + tab(2) + '</div><div class="rift-funds"><span>' + COIN[0] + num(s.gold) + '</span><span>' + COIN[1] + num(s.purse) + '</span></div><button class="rift-key" data-r="close" aria-label="Back to the war">' + svg('close') + '</button></div>' +
        '<div class="rift-scroll">' + this.tree(0) + this.tree(1) + '<section class="rift-tree house' + (this.tab === 2 ? ' on' : '') + '"><h3>Depot <small>' + s.count(2) + '/10</small></h3><div class="rift-house">' + nodes.filter(n => n.tree === 2).map(n => this.node(n.id)).join('') + '</div></section></div>' + this.card(), 'Research');
    }
    card() {
      const s = this.sim, n = byId[this.pick];
      if (!n) return '<div class="rift-card empty"><p>Research a weapon to sell it. Better weapons earn more, and each one brings an answer from the other side.</p></div>';
      const a = arms[n.id], why = s.nodeWhy(n.id), own = why === 'Owned', cost = s.nodeCost(n.id);
      const mini = (x, word) => '<button class="rift-mini" data-r="node" data-id="' + x.id + '">' + pic(x) + '<span><small>' + word + '</small><b>' + x.label + '</b></span></button>';
      const label = own ? 'Owned' : !why ? 'Research' : why === 'short' ? num(cost - s.balance(n.pays)) + ' ' + SIDES[n.pays].coin + ' short' : why;
      return '<div class="rift-card ' + (['mystic', 'human', 'house'][n.tree]) + '">' + (a ? '<span class="rift-pic">' + pic(a) + '</span>' : '') +
        '<div class="rift-info"><h4>' + esc(n.name) + (a ? ' <small>' + ROMAN[a.tier] + '</small>' : '') + '</h4><p>' + esc(n.text) + '</p>' +
        (a ? '<p class="rift-sum">' + COIN[a.side] + ' sells for <b>' + num(s.priceOf(a.id), 9999) + '</b>, costs ' + num(s.costOf(a.id), 9999) + '</p>' : n.kind === 'fork' ? '<p class="rift-sum">This line also sells for <b>8% more</b>. ' + (s.owns(n.pair) ? 'The second choice costs double.' : 'The other choice will then cost double.') + '</p>' : '') + '</div>' +
        (a ? '<div class="rift-minis">' + mini(RIFT.victim(a), 'Beats') + mini(RIFT.counter(a), 'Beaten by') + '</div>' : '') +
        '<button class="rift-buy" data-r="buy" data-id="' + n.id + '"' + (why ? ' disabled' : '') + '><span>' + label + '</span>' + (own ? svg('check') : '<strong>' + COIN[n.pays] + num(cost) + '</strong>') + '</button></div>';
    }
    exchange(from = null) {
      if (this.sheet === 'exchange') return this.close(true);
      if (this.sim.phase !== 'war') return;
      this.act.sound('click');
      this.drawExchange();
    }
    drawExchange() {
      const s = this.sim, log = s.rateLog, lo = min(...log, 4.4), hi = max(...log, 5.6), X = i => (i / max(1, log.length - 1) * 300).toFixed(1), Y = v => (62 - (v - lo) / (hi - lo) * 56).toFixed(1);
      const line = log.map((v, i) => X(i) + ',' + Y(v)).join(' '), good = s.exchange / RIFT.PAR;
      const row = from => { const q = s.tradeQuote(from, this.share); return '<button class="rift-trade ' + KIND[from] + '" data-r="trade" data-from="' + from + '"' + (q.why ? ' disabled' : '') + '><span>' + COIN[from] + num(q.give) + '</span>' + svg('swap') + '<strong>' + COIN[1 - from] + num(q.get) + '</strong></button>'; };
      const body = '<div class="rift-head"><h3>Exchange</h3><p>' + (good > 1.12 ? 'Gold is dear. A good time to sell it.' : good < .9 ? 'Gold is cheap. A good time to buy it.' : 'The rate is close to normal.') + '</p><div class="rift-funds"><span>' + COIN[0] + num(s.gold) + '</span><span>' + COIN[1] + num(s.purse) + '</span></div><button class="rift-key" data-r="close" aria-label="Close">' + svg('close') + '</button></div>' +
        '<div class="rift-chart"><svg viewBox="0 0 300 66" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="300" y1="' + Y(RIFT.PAR) + '" y2="' + Y(RIFT.PAR) + '"/><polyline points="' + line + '"/></svg><b>1 ' + COIN[0] + ' = ' + s.exchange.toFixed(2) + ' ' + COIN[1] + '</b></div>' +
        '<div class="rift-shares">' + [.1, .25, .5].map(f => '<button data-r="share" data-share="' + f + '" aria-pressed="' + (this.share === f) + '">' + f * 100 + '%</button>').join('') + '</div><div class="rift-rows">' + row(0) + row(1) + '</div><small>The exchange keeps ' + round(s.fee() * 100) + '%. Big trades move the rate.</small>';
      // Redrawn ten times a second, so leave a pressed button alone.
      if (this.sheet === 'exchange' && this.el.sheet.querySelector('button:active')) return;
      this.show('exchange', body, 'Exchange');
    }
    pause(s) {
      const d = s.stats, stat = (k, v) => '<div><small>' + k + '</small><b>' + v + '</b></div>';
      this.show('pause', '<h2>Paused</h2><div class="rift-stats">' + stat('Round', s.day) + stat('Upgrades', s.bought + '/' + (nodes.length - RIFT.START.length)) + stat('Loads sold', num(d.sold)) + stat('Best streak', d.bestStreak) + '</div>' +
        '<ol class="rift-how"><li>Sell to both armies. Humans pay <b>credits</b> at once. Mystics pay <b>gold</b>, and the truck has to bring it home.</li><li>Whatever you sell, the other side wants the answer. Fill that order for a much better price.</li><li>Spend the money on research. New weapons are the only way to earn more.</li><li>If one side runs away with it, call a ceasefire. A fallen headquarters is a bill you pay.</li></ol>' +
        '<div class="rift-act"><button class="rift-go" data-r="resume">Resume</button><button data-r="quit">Save and leave</button><button data-r="again">Start over</button></div>', 'Paused');
    }
    bill(s) {
      const b = s.bill, name = SIDES[b.side];
      this.show('bill', '<h2>' + name.hq + ' has fallen</h2><p>You sold the other side too much. The rebuild is on you.</p><div class="rift-stats"><div><small>Your bill</small><b>' + COIN[0] + '−' + num(b.gold) + '</b><b>' + COIN[1] + '−' + num(b.credits) + '</b></div><div><small>Peace of mind</small><b>' + b.standing + ' rounds</b></div><div><small>You keep</small><b>All research</b></div></div>' +
        '<div class="rift-act"><button class="rift-go" data-r="rebuild">Pay and rebuild</button></div>', name.hq + ' has fallen');
    }
  }
  Object.assign(WG, {RiftUI});
})((globalThis.WG = globalThis.WG || {}));
