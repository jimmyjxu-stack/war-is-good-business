// Draws Rift War. The renderer owns one of these and calls it at four points:
// fill, draw, event and reset. The simulation decides every hit. Nothing in
// this file changes it.
((WG) => {
  'use strict';
  const {World: at, RIFT, RiftArt, TUNE, V, clamp, smooth, lerp} = WG;
  const {sin, cos, atan2, hypot, min, max, abs, PI, random} = Math;
  const {TURRET, HEAVY} = RIFT, half = PI / 2, height = at.height;
  // Light and particle colors. Values above 1 glow.
  const GLOW = [
    {shot:[2.6, 1.05, 4.6], spark:[4.4, 2.1, 7.4], hot:[3.6, 1.1, 5.2], smoke:[.30, .22, .44], puff:[.72, .55, .95], ring:[1.5, .55, 2.8]},
    {shot:[4.4, 2.0, .55], spark:[8.2, 3.9, .9], hot:[6.4, 2.5, .5], smoke:[.30, .31, .33], puff:[.86, .84, .78], ring:[2.6, 1.3, .35]}
  ];
  const GOLD = [5.4, 3.3, .55], CYAN = [.4, 3.4, 4.6], FIRE = [6.2, 2.5, .5], WITCH = [4.6, 1.15, 4.2], STAR = [5.2, 4.3, 2.2], STORM = [2.7, 1.2, 6.2];
  const TEAM = [[.34, .10, 1], [1, .27, .012]];
  const VENTS = 16;
  // How far the hips carry a hull in one full walk cycle, its size and how
  // long a blow takes to settle.
  const BODY = {
    tank:{size:1.12, hull:true, kick:.3}, golem:{size:1.12, stride:3.2, kick:.55}, dogs:{size:1.1, stride:2.1, kick:.14}, hounds:{size:1.12, stride:2.3, kick:.4},
    siegesuit:{size:1.12, stride:3, kick:.3}, thorn:{size:1.12, stride:3.4, kick:.5}, colossus:{size:1.08, stride:5, kick:.28}, titan:{size:1.08, stride:5, kick:.6}
  };
  const FLYER = {heli:{size:1.15, flap:0}, wyvern:{size:1.15, flap:8.5}, gunship:{size:1.1, flap:0}, dragon:{size:1.15, flap:5.2}};
  const BAY = i => 3.1 * Math.ceil(i / 2) * (i % 2 ? -1 : 1);
  const PILE = [{x:-8.5, z:18.4}, {x:8.5, z:18.4}];
  // Which of the five piles stands in the yard for a balance.
  const pileOf = (side, n) => n < 1 ? 0 : clamp(1 + Math.floor(Math.log(max(1, n / (side ? 120 : 24))) / Math.log(5)), 1, 5);

  class RiftView {
    constructor(R) {
      this.R = R;
      this.made = new Map();
      this.active = [];
      this.castles = ['keep', 'fort'].map(id => R.mesh(RiftArt.verts(id), 1));
      this.light = R.mesh(WG.Models.tracer(0xffffff), 900);
      this.reset();
    }
    reset() {
      this.bolts = [];
      this.poofed = new WeakSet();
      this.trail = new WeakMap();
      this.pile = [{stage:0, t:9}, {stage:0, t:9}];
      this.rise = [9, 9];
      this.vents = new Map();
    }
    mesh(id, cap, far) {
      const key = far ? id + '~' : id;
      let m = this.made.get(key);
      if (!m) {
        const verts = RiftArt.verts(id, far);
        if (!verts) return null;
        m = this.R.mesh(verts, cap);
        this.made.set(key, m);
      }
      return m;
    }
    // One instance of a model. Returns false when it is outside the picture.
    put(id, side, x, y, z, yaw, scale, {phase = 0, walk = 0, kick = 0, fall = 0, flash = 0, param = 0, pitch = 0, bank = 0, cap = 12, far = false} = {}) {
      const m = this.mesh(id, cap, far);
      if (!m) return;
      const c = TEAM[side];
      m.push(x, y, z, yaw, phase, walk, kick, fall, c[0], c[1], c[2], flash, scale, param, pitch, bank);
    }
    add(o) { this.R.parts.add(o); }

    // --- Every frame ---------------------------------------------------
    fill(sim, alpha, dt) {
      const R = this.R;
      this.sim = sim;
      this.lag = (1 - alpha) * TUNE.STEP;
      this.q = R.q.parts;
      R.shake = min(R.shake, .34);
      for (const m of this.active) m.clear();
      this.active.length = 0;
      this.light.clear();
      this.soldiers(sim, alpha, dt);
      this.heavies(sim, alpha, dt);
      this.defenses(sim, alpha, dt);
      this.sky(sim, alpha, dt);
      this.ground(sim, dt);
      this.yard(sim, alpha, dt);
      this.lines();
      for (const m of this.made.values()) if (m.count) { m.upload(); this.active.push(m); }
      if (this.light.count) this.light.upload();
    }
    draw(shadow) {
      for (const m of this.active) m.draw();
      if (!shadow && this.light.count) this.light.draw();
    }
    // The HQ models take the place of the classic ones in the same draw.
    base(side, x, crumble) {
      const m = this.castles[side], team = TEAM[side], X = (side ? 1 : -1) * at.CASTLE_X;
      const t = this.rise[side], up = t < 1.4 ? smooth(0, 1.4, t) : 1;
      m.clear();
      m.push(X, height(X, 0) - .1 - 14 * (1 - up), 0, side ? PI : 0, 0, 0, 9, crumble, ...team, 0, 1, x.gate <= 0 ? 1 : 0, 0, 0);
      m.upload();
    }

    soldiers(sim, alpha, dt) {
      const cam = this.R.cam, wide = cam.dist > 66, size = 1.08 + .3 * smooth(45, 112, cam.dist);
      for (const u of sim.men) {
        const x = lerp(u.px, u.x, alpha), z = lerp(u.pz, u.z, alpha), dead = u.dead > 0, age = max(0, u.dead - this.lag);
        let y = height(x, z) + (u.y || 0), fall = 0, scale = size * (u.size ?? 1) * min(1, .3 + (u.born ?? 1) * 3.2), flash = 0, kick = 0, yaw = u.yaw;
        const phase = (u.ph || 0) - this.lag * u.spd * u.mv * 9;
        if (dead) {
          // Toys tip over and go up in a puff. Nothing stays on the ground.
          if (age > .95) continue;
          yaw += (((u.lane * 7.3 + 90) % 1) - .5) * 2.4 * min(1, age * 4);
          fall = u.y > 0 ? (age * (u.spin || 6) + 4 * PI) % (2 * PI) : min(1.5, age * 5.5);
          scale *= 1 - smooth(.62, .95, age);
          flash = .25 * max(0, 1 - age * 4);
          if (age > .62 && dt > 0 && !this.poofed.has(u)) { this.poofed.add(u); this.poof(x, y + .5, z, u.s, .7); }
        } else {
          y += .06 * abs(sin(phase)) * u.mv;
          flash = max(0, .5 - u.hurt * 4);
          fall = max(0, .16 - u.hurt * .8);
          const since = max(0, u.atk - this.lag);
          // Guns only hop a little. Rank 2 and the mystics swing the whole arm.
          if (since < .26) kick = (1 - since / .26) * (u.s && u.rank !== 2 ? .35 : 1);
          if (u.burn > 0 && dt > 0 && random() < dt * 9 * this.q) this.flame(x, y + .9, z, u.s ? WITCH : FIRE, .5);
        }
        this.put((u.s ? 'human-' : 'mystic-') + (u.rank || 0), u.s, x, y, z, yaw, scale, {phase, walk:dead ? 0 : u.mv, kick, fall, flash, cap:200, far:wide});
      }
    }
    heavies(sim, alpha, dt) {
      const cam = this.R.cam, far = cam.dist > 95;
      for (const m of sim.mechs) {
        if (m.dead) continue;
        const B = BODY[m.arm], x = lerp(m.px, m.x, alpha), z = lerp(m.pz, m.z, alpha), since = max(0, m.atk - this.lag), dir = m.s ? -1 : 1;
        const kick = since < B.kick ? (1 - since / B.kick) ** 1.5 : 0, grow = min(1, .4 + m.born * 2), size = B.size * grow;
        const body = B.hull ? dir * half : m.yaw, reach = B.hull ? 1.6 : 0;
        const pitch = reach ? atan2(height(x + dir * reach, z) - height(x - dir * reach, z), 2 * reach) : 0;
        this.put(m.arm, m.s, x, height(x, z), z, body, size, {
          phase:(m.walk / (B.stride || 1)) * 2 * PI, walk:m.mv, kick, flash:max(0, .5 - m.hurt * 3), param:B.hull ? m.yaw - body : 0, pitch, far});
        if (dt <= 0) continue;
        if (m.mv > .5 && random() < dt * 5 * this.q) this.R.dust(x - sin(body) * m.width, z - cos(body) * m.width, 1, [.5, .42, .3], .6);
        if (m.hp < m.max * .4 && random() < dt * 7 * this.q) this.smoke(x, height(x, z) + HEAVY[m.arm].top * .8, z, m.s, .9);
      }
      for (const d of sim.downs) {
        const B = BODY[d.arm], t = d.age, sink = smooth(3.6, 5.8, t);
        this.put(d.arm, d.s, d.x, height(d.x, d.z) - .2 * min(1, t * 2) - 3.4 * sink, d.z, B.hull ? (d.s ? -half : half) : d.yaw, B.size * (1 - .35 * sink),
          {fall:B.hull ? .12 * min(1, t * 3) : smooth(0, .55, t) * 1.42, flash:-.55 * min(1, t * 2), param:B.hull ? .5 : 0, far});
        if (dt > 0 && t < 3.4 && random() < dt * 8 * this.q) this.smoke(d.x + random() - .5, height(d.x, d.z) + .8, d.z + random() - .5, d.s, 1.2);
      }
    }

    // --- Defenses ------------------------------------------------------
    // Burner positions of a field, kept per foundation.
    nozzles(t) {
      const key = t.arm + t.s + t.pad;
      if (!this.vents.has(key)) {
        const spec = TURRET[t.arm], dir = t.s ? -1 : 1, list = [];
        for (let i = 0; i < VENTS; i++) {
          let a, b;
          if (spec.round) {
            const ring = i < 10, n = ring ? 10 : 6, w = (ring ? i : i - 10) / n * 2 * PI + (ring ? 0 : .4), r = ring ? .82 : .38;
            a = cos(w) * spec.half[0] * r; b = sin(w) * spec.half[1] * r;
          } else { a = ((i % 4) / 3 * 2 - 1) * spec.half[0] * .84 + (i >> 2 & 1 ? .7 : -.7); b = ((i >> 2) / 3 * 2 - 1) * spec.half[1] * .84; }
          const x = t.x + dir * (spec.ahead + a), z = t.z + b;
          list.push({x, z, y:height(x, z), k:.8 + .4 * ((i * 7 % 5) / 5)});
        }
        this.vents.set(key, list);
      }
      return this.vents.get(key);
    }
    defenses(sim, alpha, dt) {
      for (const k of sim.k) for (const t of k.turrets) {
        if (!t) continue;
        const spec = TURRET[t.arm], dir = t.s ? -1 : 1, base = dir * half, ground = height(t.x, t.z), since = max(0, t.atk - this.lag);
        // It rises out of the ground with a small overshoot.
        const up = min(1, t.born / .55), pop = up < 1 ? up * (1 + .35 * sin(up * PI)) : 1, low = t.charge / spec.charge < .15;
        const o = {kick:since < .2 ? 1 - since / .2 : 0, flash:max(0, .5 - t.hurt * 4), param:0, cap:8};
        if (spec.kind === 'gun' || spec.kind === 'spirit' || spec.kind === 'lance') o.param = atan2(sin(t.yaw - base), cos(t.yaw - base));
        if (spec.kind === 'gun') o.kick = since < .09 ? 1 : 0;
        if (spec.kind === 'chain' || spec.kind === 'void') o.kick = since < .7 ? 1 - since / .7 : 0;
        this.put(t.arm, t.s, t.x, ground - .1 - (1 - up) * spec.top * .6, t.z, base, pop * 1.08, o);
        if (spec.kind === 'fire') {
          const heat = t.heat * (low ? .55 + .45 * sin(t.t * 23) : 1), color = t.s ? FIRE : WITCH;
          const now = this.nozzles(t);
          for (const v of now) this.put(t.arm + '-vent', t.s, v.x, v.y - .04, v.z, base, pop, {param:heat * v.k, cap:VENTS * 8});
          if (heat > .3 && dt > 0) {
            const n = dt * 34 * heat * this.q;
            for (let i = 0; i < Math.floor(n + random()); i++) {
              const v = now[random() * now.length | 0];
              this.flame(v.x + random() * 1.6 - .8, v.y + .5, v.z + random() * 1.6 - .8, color, 1.15, 2.4);
            }
            if (random() < dt * 4) { const v = now[random() * now.length | 0]; this.R.burn(v.x, v.z, 1.5, .3); this.smoke(v.x, v.y + 2.6, v.z, t.s, 1.1); }
            if (random() < dt * 9) this.R.light(t.x + dir * spec.ahead, ground + 2, t.z, V.mul(color, 1.7), 9, .22);
          }
        } else if (spec.kind === 'sweep' && t.sweep != null) {
          const f = clamp(t.sweep - this.lag / 1.15, 0, 1), d = spec.ahead + .7 + spec.depth * (f < .5 ? 2 * f : 2 - 2 * f), x = t.x + dir * d;
          this.put('grid-beam', t.s, x, height(x, t.z) + .02, t.z, base, 1, {param:1, cap:8});
          if (dt > 0 && random() < dt * 30) this.add({x, y:height(x, t.z) + .2, z:t.z + random() * 13 - 6.5, type:1, add:1, c:[5, .7, .8], s0:.4, s1:.05, life:.3, vy:1});
        } else if (spec.kind === 'lance' && t.beam?.at) {
          const b = t.beam, x = lerp(b.px, b.at.x, alpha), z = lerp(b.pz, b.at.z, alpha), y = height(x, z), top = ground + 7.29, lx = t.x + sin(t.yaw) * 2.12, lz = t.z + cos(t.yaw) * 2.12;
          this.ray(lx, top, lz, x, y, z, [5.5, 4.4, 1.9], .5 + .07 * sin(this.R.time * 50));
          this.ray(lx, top, lz, x, y, z, [9, 8.4, 6], .2);
          if (dt > 0) {
            this.flame(x, y + .3, z, FIRE, 1.6, 4);
            this.R.burn(x, z, 1.9, .6);
            if (random() < dt * 20) { this.R.light(x, y + 1.5, z, [30, 20, 7], 9, .16); this.R.sparkle(x, y + .3, z, 3, [9, 6, 2], 5); }
          }
        } else if (spec.kind === 'void' && t.well) {
          const w = t.well, f = clamp((w.t - this.lag) / 1.8, 0, 1), y = height(w.x, w.z), size = smooth(0, .22, f) * (1 - smooth(.93, 1, f));
          this.put('void-well', t.s, w.x, y + .12, w.z, this.R.time * 3.4, size * spec.pull / 4.6, {param:f, cap:8});
          if (dt > 0) for (let i = 0; i < 3 * this.q; i++) {
            const a = random() * 6.28, r = spec.pull * (.7 + .5 * random());
            this.add({x:w.x + cos(a) * r, y:y + .2 + random() * 1.2, z:w.z + sin(a) * r, vx:-cos(a) * r * 2.2 - sin(a) * 4, vz:-sin(a) * r * 2.2 + cos(a) * 4, life:.42, type:1, add:1, c:GLOW[0].shot, s0:.34, s1:.05, soft:.2});
          }
        }
        // A crew member short of fuel: thin smoke says it is nearly spent.
        if (low && dt > 0 && random() < dt * 2) this.smoke(t.x, ground + spec.top * .7, t.z, t.s, .7);
      }
    }

    // --- Sky -----------------------------------------------------------
    sky(sim, alpha, dt) {
      for (const p of sim.strikes) {
        if (p.done) continue;
        const x = lerp(p.px, p.x, alpha), y = lerp(p.py, p.y, alpha), z = lerp(p.pz, p.z, alpha);
        this.put(p.arm, p.s, x, y, z, p.yaw, (p.swarm ? 1.25 : 1.3) * min(1, .4 + p.age * 3), {phase:this.R.time * 20 + p.uid, pitch:p.pitch, bank:p.swarm ? p.spin * .35 : 0, cap:72});
        if (dt <= 0) continue;
        if (p.kind === 'star') {
          for (let i = 0; i < 2 * this.q; i++) this.add({x:x + random() * .6 - .3, y:y + random() * .5, z:z + random() * .6 - .3, type:4, add:.8, c:[6, 2.6, 3.2], s0:1.15, s1:.2, life:.34, vr:3});
          if (random() < dt * 26) this.add({x, y, z, type:1, add:1, c:STAR, s0:.5, s1:.05, life:.7, vx:random() * 2 - 1, vy:random() * 2});
        } else if (p.kind === 'shell') {
          if (random() < dt * 34) this.add({x, y, z, type:0, c:[.72, .71, .68], a:.42, s0:.25, s1:.8, life:.6});
        } else if (p.s === 0 && random() < dt * 9) this.add({x, y, z, type:1, add:1, c:GLOW[0].spark, s0:.32, s1:.04, life:.5});
      }
      for (const f of sim.flyers) {
        const B = FLYER[f.arm], x = lerp(f.px ?? f.x, f.x, alpha), y = lerp(f.py ?? f.y, f.y, alpha), z = lerp(f.pz ?? f.z, f.z, alpha);
        const since = max(0, f.atk - this.lag), turn = atan2(sin(f.yaw - (f.pyaw ?? f.yaw)), cos(f.yaw - (f.pyaw ?? f.yaw)));
        this.put(f.arm, f.s, x, y, z, f.yaw - turn * (1 - alpha), B.size, {phase:this.R.time * B.flap + f.uid, walk:.3, kick:since < .5 ? 1 - since / .5 : 0, pitch:f.pitch, bank:f.bank, flash:f.dead ? -.5 : max(0, .5 - f.hurt * 4), cap:6});
        if (dt <= 0) continue;
        if (f.dead) { this.smoke(x, y, z, f.s, 1.3); if (random() < .5) this.flame(x, y, z, f.s ? FIRE : WITCH, 1.2, 1); }
        else if (f.hp < f.max * .4 && random() < dt * 10) this.smoke(x, y, z, f.s, .9);
      }
    }
    ground(sim, dt) {
      if (dt <= 0) return;
      for (const z of sim.zones) {
        const n = dt * 20 * z.r * this.q * min(1, z.t * 1.5), color = z.s ? FIRE : WITCH;
        for (let i = 0; i < Math.floor(n + random()); i++) {
          const a = random() * 6.28, r = z.r * Math.sqrt(random()), x = z.x + cos(a) * r, Z = z.z + sin(a) * r;
          this.flame(x, height(x, Z) + .3, Z, color, 1, 2.2);
        }
        if (random() < dt * 3) this.R.burn(z.x, z.z, z.r, .22);
      }
    }

    // --- The yard ------------------------------------------------------
    yard(sim, alpha, dt) {
      const balance = [sim.gold, sim.purse];
      for (const side of [0, 1]) {
        this.rise[side] += dt;
        const c = at.CAMP[side], p = this.pile[side], stage = pileOf(side, balance[side]), {x, z} = PILE[side];
        this.put(side ? 'camp-human' : 'camp-mystic', side, c.x, height(c.x, c.z) - .05, c.z, side ? -half : half, 1, {cap:1});
        p.t += dt;
        if (stage !== p.stage) { p.stage = stage; p.t = 0; }
        if (stage) this.put((side ? 'credit-' : 'gold-') + stage, side, x, height(x, z), z, side ? -.3 : .3, 1.9 * (1 + .22 * sin(min(1, p.t / .35) * PI)), {cap:1});
      }
      for (const w of sim.wagons) {
        if (!w.gold) continue;
        // The gold rides home on the truck that earned it.
        const pose = WG.truckPose(w, alpha);
        if (!pose.visible) continue;
        const s = sin(pose.yaw), c = cos(pose.yaw);
        this.put('gold-1', 0, pose.x - s * .7, height(pose.x, pose.z) + 1.02, pose.z - c * .7, pose.yaw, .8, {cap:8});
        if (dt > 0 && random() < dt * 7) this.add({x:pose.x - s, y:height(pose.x, pose.z) + 1.8, z:pose.z - c, type:1, add:1, c:GOLD, s0:.3, s1:.04, life:.6, vy:.8});
      }
    }

    // --- Light ---------------------------------------------------------
    ray(x, y, z, tx, ty, tz, c, width) {
      const dx = tx - x, dy = ty - y, dz = tz - z, flat = hypot(dx, dz), range = hypot(flat, dy);
      if (range > .04) this.light.push((x + tx) / 2, (y + ty) / 2, (z + tz) / 2, atan2(dx, dz), 0, 0, 0, 0, c[0], c[1], c[2], 0, width, range / width, atan2(dy, flat), 0);
    }
    lines() {
      const now = this.R.time;
      this.bolts = this.bolts.filter(b => now - b.at < b.life);
      for (const b of this.bolts) {
        const f = (now - b.at) / b.life;
        if (f >= 0) this.ray(b.x, b.y, b.z, b.tx, b.ty, b.tz, b.c, b.width * (1 - .85 * f * f));
      }
    }
    // A flash of light from one point to another, straight or jagged.
    bolt(a, b, c, width = .1, life = .14, jag = 0, delay = 0) {
      const len = hypot(b.x - a.x, b.y - a.y, b.z - a.z), n = jag ? clamp(Math.ceil(len / 1.5), 2, 9) : 1;
      if (!Number.isFinite(len) || this.bolts.length > 560) return;
      let o = a;
      for (let i = 1; i <= n; i++) {
        const f = i / n, j = i === n ? 0 : jag, p = {x:lerp(a.x, b.x, f) + (random() - .5) * j, y:lerp(a.y, b.y, f) + (random() - .5) * j, z:lerp(a.z, b.z, f) + (random() - .5) * j};
        this.bolts.push({x:o.x, y:o.y, z:o.z, tx:p.x, ty:p.y, tz:p.z, c, width, life, at:this.R.time + delay});
        o = p;
      }
    }
    // A tracer that travels. Human guns fire these.
    tracer(a, b, {c = GLOW[1].shot, size = .09, time = .14, delay = 0} = {}) {
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, flat = hypot(dx, dz), range = hypot(flat, dy);
      if (range > .5 && Number.isFinite(range) && this.R.beams.length < 260) this.R.beams.push({x:a.x, y:a.y, z:a.z, dx, dy, dz, range, yaw:atan2(dx, dz), pitch:atan2(dy, flat), size, duration:time, delay:this.R.time + delay, color:c});
    }
    // A ball of light that floats across. Mystic staffs throw these.
    orb(a, b, {c = GLOW[0].spark, size = .5, time = .22, tail = 2} = {}) {
      for (let i = 0; i <= tail; i++) this.add({x:a.x, y:a.y, z:a.z, vx:(b.x - a.x) / time, vy:(b.y - a.y) / time, vz:(b.z - a.z) / time, t:-i * .022, life:time, type:1, add:1, c, s0:size * (1 - i * .24), s1:size * (1 - i * .24), soft:.2});
    }
    // Something solid thrown along an arc, landing after `time` seconds.
    lob(a, b, time, {c = [.3, .27, .36], size = .7, g = 26, type = 5} = {}) {
      this.add({x:a.x, y:a.y, z:a.z, vx:(b.x - a.x) / time, vz:(b.z - a.z) / time, vy:(b.y - a.y) / time + g * time / 2, g, life:time, type, c, s0:size, s1:size, vr:9, soft:.2});
    }

    // --- Small effects -------------------------------------------------
    flame(x, y, z, c, size = 1, rise = 1.8) {
      this.add({x, y, z, vx:random() - .5, vy:rise * (.7 + .6 * random()), vz:random() - .5, type:4, add:.72, c, s0:.85 * size, s1:.22 * size, life:.3 + random() * .28, vr:random() * 4 - 2, soft:.4});
    }
    smoke(x, y, z, side, size = 1) {
      this.add({x, y, z, vx:.4, vy:1.3 + random(), type:0, c:GLOW[side].smoke, a:.5, s0:.4 * size, s1:1.7 * size, life:1.2 + random() * .6, vr:random() - .5});
    }
    // How every toy leaves the field: a ring of soft puffs and a few sparks.
    poof(x, y, z, side, size = 1) {
      const n = Math.ceil(5 * this.q);
      for (let i = 0; i < n; i++) {
        const a = (i + random() * .5) / n * 6.28, v = 1.9 * size;
        this.add({x, y, z, vx:cos(a) * v, vy:.9 + random(), vz:sin(a) * v, drag:3, type:0, c:GLOW[side].puff, a:.6, s0:.3 * size, s1:1.05 * size, life:.45 + random() * .2, vr:random() * 3 - 1.5, soft:.4});
      }
      if (random() < .6) this.R.sparkle(x, y + .2, z, 2, GLOW[side].spark, 2.4);
    }
    ringAt(x, z, size, c, life = .45) { this.add({x, y:height(x, z) + .25, z, type:2, add:1, c, a:.75, s0:.4, s1:size, life}); }
    burst(x, y, z, side, size) {
      const c = side ? FIRE : WITCH, R = this.R;
      R.light(x, y + 1, z, V.mul(c, 4.5 * size), 6 + 4 * size, .28);
      R.burn(x, z, 1.1 * size, .4);
      this.ringAt(x, z, 2.6 * size, GLOW[side].ring, .32);
      this.add({x, y:y + .5, z, type:1, add:1, c, s0:1.6 * size, s1:2.6 * size, life:.16});
      for (let i = 0; i < 6 * size * this.q; i++) {
        const a = random() * 6.28, v = (1 + random() * 3) * size;
        this.add({x, y:y + .4, z, vx:cos(a) * v, vy:1.5 + random() * 3.5, vz:sin(a) * v, drag:2.6, type:4, add:.7, c, s0:.7 * size, s1:1.3 * size, life:.28 + random() * .24, vr:3});
        this.add({x, y:y + .5, z, vx:cos(a) * v, vy:1 + random() * 2.4, vz:sin(a) * v, drag:2, type:0, c:GLOW[side].smoke, a:.55, s0:.5 * size, s1:1.7 * size, life:.7 + random() * .6, vr:1});
      }
      R.sparkle(x, y + .4, z, Math.ceil(7 * size * this.q), GLOW[side].spark, 5);
    }
    // Where a shot leaves a heavy, in world space.
    muzzle(m, ahead, up, across = 0) {
      const s = sin(m.yaw), c = cos(m.yaw), k = BODY[m.arm].size;
      return {x:m.x + (s * ahead + c * across) * k, y:height(m.x, m.z) + up * k, z:m.z + (c * ahead - s * across) * k};
    }
    hand(u) {
      const yaw = u.yaw ?? (u.side ? -half : half);
      return {x:u.x + sin(yaw) * 1.3 + cos(yaw) * .35, y:height(u.x, u.z) + 1.5, z:u.z + cos(yaw) * 1.3 - sin(yaw) * .35};
    }

    // --- Events --------------------------------------------------------
    // Returns true when the event is fully drawn here.
    event(e) {
      const R = this.R, side = e.side, G = GLOW[side] || GLOW[1], h = height;
      switch (e.type) {
        case 'volley': {
          const a = {x:e.x, y:h(e.x, e.z) + 1.5, z:e.z}, b = {x:e.tx, y:h(e.tx, e.tz) + 1.2, z:e.tz}, d = hypot(b.x - a.x, b.z - a.z);
          if (side) { this.tracer(a, b, {size:e.weapon >= 4 ? .1 : .07}); if (random() < .5) this.add({...a, type:1, add:1, c:G.spark, s0:.55, s1:.08, life:.07}); }
          else this.orb(a, b, {size:e.weapon >= 4 ? .58 : .42, time:clamp(d / 55, .08, .3), c:e.weapon >= 4 ? STAR : G.spark, tail:1});
          return true;
        }
        case 'beam': {
          const a = {x:e.x, y:e.y + .2, z:e.z}, b = {x:e.tx, y:e.ty, z:e.tz}, arc = e.kind === 'arc';
          this.bolt(a, b, side ? arc ? [.3, 2.5, 4.2] : CYAN : arc ? STORM : STAR, arc ? .075 : .1, arc ? .12 : .15, arc ? .7 : 0);
          this.add({...b, type:1, add:1, c:side ? CYAN : arc ? STORM : STAR, s0:.9, s1:.1, life:.14});
          return true;
        }
        case 'flak': {
          const a = {x:e.x, y:e.y + .3, z:e.z}, b = {x:e.tx, y:e.ty, z:e.tz};
          if (e.rank >= 3) this.bolt(a, b, side ? CYAN : STAR, .08, .12, e.rank === 4 ? .6 : 0);
          else if (side) this.tracer(a, b, {size:.08, time:.16}); else this.orb(a, b, {size:.4, time:.2, tail:1});
          R.sparkle(b.x, b.y, b.z, 2, G.spark, 3);
          return true;
        }
        case 'wallshot': {
          const x = (side ? 1 : -1) * (at.GATE_X + .5);
          const a = {x, y:5.4, z:clamp(e.z * .4, -5, 5)}, b = {x:e.x, y:h(e.x, e.z) + 1, z:e.z};
          if (side) this.tracer(a, b, {size:.12}); else this.orb(a, b, {size:.6, time:.16});
          return true;
        }
        case 'die': return true;
        case 'hit': R.sparkle(e.x, h(e.x, e.z) + 1, e.z, 2, [4.4, 3.4, 2.4], 2.2); return true;
        case 'gatehit': {
          const x = (side ? 1 : -1) * (at.GATE_X - .7);
          R.sparkle(x, h(x, e.z) + 1, e.z, 2, [5, 4, 2.6]);
          return true;
        }
        case 'ramhit': {
          R.shake = min(1, R.shake + .1);
          R.dust(e.x, e.z, 5, [.55, .5, .45], 2);
          R.sparkle(e.x, h(e.x, e.z) + 2, e.z + random() * 5 - 2.5, 7, G.spark, 5);
          return true;
        }
        case 'overrun': R.dust(e.x, e.z, 5, [.5, .42, .3], 1); return true;

        case 'heavy': this.ringAt(e.x, e.z, 5, G.ring); R.dust(e.x, e.z, 9, [.6, .52, .4], 1); return true;
        case 'refit': this.ringAt(e.x, e.z, 4.4, G.ring, .6); R.sparkle(e.x, h(e.x, e.z) + 2, e.z, 16, G.spark, 4); return true;
        case 'heavyshot': this.heavyShot(e); return true;
        case 'heavyhit': {
          const y = h(e.x, e.z);
          if (e.gun === 'bullet') R.sparkle(e.x, y + 1, e.z, 2, G.spark, 3);
          else if (e.gun === 'bite') { R.sparkle(e.x, y + 1, e.z, 6, GLOW[0].spark, 4); R.dust(e.x, e.z, 3); }
          else if (e.gun === 'slam') { R.shake = min(1, R.shake + .22); this.ringAt(e.x, e.z, 9, G.ring, .5); this.ringAt(e.x, e.z, 5.5, STAR, .35); R.dust(e.x, e.z, 16, [.55, .47, .38], 2); R.burn(e.x, e.z, 3, .4); }
          else { this.burst(e.x, y, e.z, side, e.splash > 3 ? 1.35 : 1); if (e.gun === 'rock') for (let i = 0; i < 6 * this.q; i++) this.add({x:e.x, y:y + .4, z:e.z, vx:random() * 8 - 4, vy:4 + random() * 5, vz:random() * 8 - 4, g:19, type:5, c:[.32, .29, .4], s0:.24, s1:.2, life:.8, floor:true}); }
          return true;
        }
        case 'unitdown': {
          if (!e.duel) return false;
          const y = h(e.x, e.z);
          this.burst(e.x, y + .6, e.z, 1 - side, 1.9);
          for (let i = 0; i < 3; i++) this.poof(e.x + random() * 2 - 1, y + 1 + i * .5, e.z + random() * 2 - 1, side, 1.5);
          for (let i = 0; i < 14 * this.q; i++) this.add({x:e.x, y:y + 1.5, z:e.z, vx:random() * 11 - 5.5, vy:5 + random() * 7, vz:random() * 11 - 5.5, g:19, type:5, c:i % 3 ? side ? [.5, .47, .4] : [.24, .15, .4] : side ? [.9, .3, .03] : [.9, .55, .08], s0:.26, s1:.2, life:1.1, vr:12, floor:true});
          R.shake = min(1, R.shake + .16);
          return true;
        }

        case 'raise': R.dust(e.x, e.z, 12, [.58, .5, .38], 1.4); this.ringAt(e.x, e.z, 4.4, G.ring); return true;
        case 'turretdown':
          if (e.spent) { this.poof(e.x, h(e.x, e.z) + 1, e.z, side, 1.6); this.poof(e.x, h(e.x, e.z) + 2, e.z, side, 1.2); } else { this.burst(e.x, h(e.x, e.z) + .6, e.z, 1 - side, 1.6); this.poof(e.x, h(e.x, e.z) + 1, e.z, side, 1.7); R.shake = min(1, R.shake + .12); }
          return true;
        case 'turretshot': {
          const t = e.turret, ahead = side ? 1.65 : 1, a = {x:t.x + sin(t.yaw) * ahead, y:h(t.x, t.z) + (side ? 1.09 : 2.24), z:t.z + cos(t.yaw) * ahead}, b = {x:e.x, y:h(e.x, e.z) + 1, z:e.z};
          if (side) { const o = random() < .5 ? .16 : -.16; a.x += cos(t.yaw) * o; a.z -= sin(t.yaw) * o; this.tracer(a, b, {size:.085, time:.1}); this.add({...a, type:1, add:1, c:GLOW[1].spark, s0:.75, s1:.1, life:.06}); if (random() < .2) R.light(a.x, a.y, a.z, [12, 6, 1.5], 4, .08); }
          else { this.orb(a, b, {size:.72, time:.2, c:WITCH, tail:3}); this.add({...a, type:1, add:1, c:GLOW[0].spark, s0:1, s1:.1, life:.12}); }
          return true;
        }
        case 'ignite': {
          const a = {x:e.x, z:e.z};
          R.light(a.x, h(a.x, a.z) + 2, a.z, V.mul(side ? FIRE : WITCH, 7), 14, .5);
          this.ringAt(a.x, a.z, 11, side ? FIRE : WITCH, .5);
          return true;
        }
        case 'singe': this.smoke(e.x, h(e.x, e.z) + 1, e.z, side, .7); return true;
        case 'sweep': R.light(e.x, h(e.x, e.z) + 3, e.z, [32, 5, 6], 11, .4); return true;
        case 'cut': R.sparkle(e.x, h(e.x, e.z) + 1, e.z, 4, [7, 1.4, 1.5], 3.4); return true;
        case 'storm': {
          let a = {x:e.x, y:h(e.x, e.z) + TURRET.obelisk.top, z:e.z};
          R.light(a.x, a.y, a.z, V.mul(STORM, 7), 12, .35);
          e.path.forEach((p, i) => {
            const b = {x:p.x, y:h(p.x, p.z) + 1, z:p.z};
            this.bolt(a, b, STORM, .2 - .012 * i, .3, 1.3, i * .035);
            this.bolt(a, b, [4.5, 3.6, 7], .08, .22, .6, i * .035);
            R.later(i * .035, () => { R.sparkle(b.x, b.y, b.z, 3, STORM, 3.6); this.add({...b, type:1, add:1, c:STORM, s0:1.4, s1:.1, life:.2}); });
            a = b;
          });
          return true;
        }
        case 'lance': this.ringAt(e.tx, e.tz, 6, [5, 3.6, 1.2], .5); R.light(e.x, h(e.x, e.z) + 8, e.z, [34, 25, 10], 14, .7); return true;
        case 'well': {
          this.orb({x:e.from.x, y:h(e.from.x, e.from.z) + 2.4, z:e.from.z}, {x:e.x, y:h(e.x, e.z) + .5, z:e.z}, {size:1.3, time:.25, tail:4});
          this.ringAt(e.x, e.z, 10, GLOW[0].ring, .5);
          return true;
        }
        case 'crush': {
          const y = h(e.x, e.z);
          R.light(e.x, y + 1.5, e.z, V.mul(GLOW[0].shot, 11), 12, .4);
          this.ringAt(e.x, e.z, 11, GLOW[0].ring, .45);
          for (let i = 0; i < 20 * this.q; i++) this.add({x:e.x, y:y + .6, z:e.z, vx:random() * 12 - 6, vy:5 + random() * 8, vz:random() * 12 - 6, g:16, type:1, add:1, c:GLOW[0].spark, s0:.4, s1:.05, life:.8});
          for (let i = 0; i < 4; i++) this.poof(e.x + random() * 3 - 1.5, y + .6, e.z + random() * 3 - 1.5, 0, 1.4);
          R.shake = min(1, R.shake + .12);
          return true;
        }
        case 'ward': {
          const a = {x:e.x, y:e.y, z:e.z}, b = {x:e.tx, y:e.ty, z:e.tz};
          if (side) this.tracer(a, b, {size:.12, time:.13}); else this.orb(a, b, {size:.8, time:.18, c:STAR});
          R.sparkle(b.x, b.y, b.z, 5, G.spark, 4);
          return true;
        }

        case 'strike':
          if (e.kind === 'star') { R.light(e.x, e.y, e.z, V.mul(STAR, 5), 12, .3); return true; }
          this.add({x:e.x, y:e.y, z:e.z, type:1, add:1, c:G.spark, s0:1.3, s1:.2, life:.14});
          if (e.kind === 'shell') R.dust(e.x, e.z, 3, [.6, .58, .52], 1.4);
          return true;
        case 'boomlet': this.burst(e.x, e.y, e.z, side, e.kind === 'swarm' ? .95 : 1.15); R.shake = min(1, R.shake + .05); return true;
        case 'pop': R.sparkle(e.x, e.y, e.z, 8, G.spark, 4); this.poof(e.x, e.y, e.z, side, .7); return true;
        case 'air': return true;
        case 'airshot': this.airShot(e); return true;
        case 'airdown': this.burst(e.x, e.y, e.z, 1 - side, 1.4); R.later(.9, () => { const x = clamp(e.x, -50, 50); this.burst(x, h(x, e.z), e.z, 1 - side, 1.5); }); return true;

        case 'dispatch': R.dust(side ? 3 : -3, 26, 5); return true;
        case 'sale': {
          const c = at.CAMP[side], y = h(c.x, c.z);
          R.dust(c.x, c.z, 4);
          if (side) {
            // Credits leave as a beam of light towards the yard.
            this.ringAt(c.x, c.z, 6, CYAN, .6);
            for (let i = 0; i < 12 * this.q; i++) this.add({x:c.x + random() * 2 - 1, y:y + random() * 2, z:c.z + random() * 2 - 1, vy:7 + random() * 8, type:1, add:1, c:CYAN, s0:.3, s1:.08, life:.7});
            this.bolt({x:c.x, y:y + 1, z:c.z}, {x:c.x, y:y + 22, z:c.z}, CYAN, .16, .35);
          } else { this.coins(c.x, y + 1.6, c.z, 14); R.sparkle(c.x, y + 2, c.z, 10, GOLD, 4); }
          return true;
        }
        case 'gold': {
          const x = BAY(e.bay), p = PILE[0];
          for (let i = 0; i < 10; i++) R.later(i * .045, () => this.lob({x:x + random() - .5, y:1.6, z:31}, {x:p.x + random() * 1.6 - .8, y:1, z:p.z + random() - .5}, .55 + random() * .15, {c:[1.9, 1.15, .2], size:.34, type:3}));
          R.later(.6, () => R.sparkle(p.x, 1.6, p.z, 12, GOLD, 4));
          return true;
        }
        case 'trade': {
          const a = PILE[e.from], b = PILE[1 - e.from];
          for (let i = 0; i < 12; i++) R.later(i * .05, () => this.lob({x:a.x, y:1.4, z:a.z}, {x:b.x + random() - .5, y:1, z:b.z + random() - .5}, .8, {c:e.from ? [.2, 1.5, 1.8] : [1.9, 1.15, .2], size:.36, type:3, g:20}));
          R.later(.9, () => R.sparkle(b.x, 1.6, b.z, 12, e.from ? GOLD : CYAN, 4));
          return true;
        }
        case 'goal': case 'round': this.coins(PILE[0].x, 2, PILE[0].z, 8); R.sparkle(PILE[1].x, 2, PILE[1].z, 10, CYAN, 5); return true;
        case 'truce': {
          R.papers(side, R.men || []);
          const x = (side ? 1 : -1) * 20;
          this.ringAt(x, -3, 30, [2.4, 2.2, 1.6], .9);
          return true;
        }
        case 'rebuilt': {
          const s = this.sim?.fallen ?? 0, x = (s ? 1 : -1) * at.CASTLE_X;
          R.crumble[s] = 0;
          this.rise[s] = 0;
          R.dust(x, 0, 24, [.6, .52, .4], 3);
          R.sparkle(x, 3, 0, 40, GLOW[s].spark, 8);
          return true;
        }
        case 'fall': case 'burst': return false;
      }
      return false;
    }
    coins(x, y, z, n) {
      for (let i = 0; i < n * this.q; i++) {
        const a = random() * 6.28;
        this.add({x, y, z, vx:cos(a) * 3 * random(), vy:6 + random() * 6, vz:sin(a) * 3 * random(), g:17, type:3, c:[1.9, 1.15, .22], s0:.34, s1:.34, life:.9 + random() * .6, floor:true, soft:.2});
      }
    }
    heavyShot(e) {
      const m = e.mech, R = this.R, b = {x:e.x, y:height(e.x, e.z) + 1, z:e.z}, side = e.side, t = e.flight;
      const flash = (a, size) => { this.add({...a, type:1, add:1, c:GLOW[side].spark, s0:1.5 * size, s1:.2, life:.1}); R.light(a.x, a.y, a.z, V.mul(GLOW[side].hot, 3.4 * size), 7, .14); };
      switch (e.gun) {
        case 'shell': { const a = this.muzzle(m, 1.55, 1.9); flash(a, 1.2); this.tracer(a, b, {size:.17, time:t, c:[7, 3.6, 1]}); for (let i = 0; i < 4 * this.q; i++) this.add({...a, vx:sin(m.yaw) * 4 * random(), vy:.6, vz:cos(m.yaw) * 4 * random(), drag:3, type:0, c:[.66, .63, .58], a:.5, s0:.4, s1:1.4, life:.6}); break; }
        case 'rock': this.lob(this.muzzle(m, 1.2, 2.0), b, t, {c:[.3, .27, .4], size:.95}); break;
        case 'bullet': { const a = this.muzzle(m, .76, 1.58); this.tracer(a, b, {size:.07, time:.1}); this.add({...a, type:1, add:1, c:GLOW[1].spark, s0:.5, s1:.08, life:.05}); break; }
        case 'bite': R.dust(m.x, m.z, 2); break;
        case 'rocket': for (const s of [-1, 1]) { const a = this.muzzle(m, .35, 2.63, s * 1.08); flash(a, .8); this.tracer(a, b, {size:.15, time:t, c:[8, 4, 1.2], delay:s > 0 ? .07 : 0}); for (let i = 0; i < 5 * this.q; i++) { const f = i / 5; R.later(f * t, () => this.add({x:lerp(a.x, b.x, f), y:lerp(a.y, b.y, f), z:lerp(a.z, b.z, f), type:0, c:[.8, .78, .74], a:.5, s0:.25, s1:.9, life:.7})); } } break;
        case 'spear': { const a = this.muzzle(m, 1, 3.2, -1.3); this.tracer(a, b, {size:.17, time:t, c:[1.5, 2.6, .5]}); R.sparkle(a.x, a.y, a.z, 3, [2, 4, .8], 3); break; }
        case 'cannon': { const a = this.muzzle(m, .95, 4.48, e.burst % 2 ? 1.52 : -1.52); flash(a, 1.7); this.tracer(a, b, {size:.22, time:t, c:[8, 4.6, 1.4]}); this.tracer(a, b, {size:.18, time:t, c:[8, 4.6, 1.4], delay:.05}); break; }
        case 'slam': R.sparkle(m.x, height(m.x, m.z) + 6, m.z, 6, STAR, 3); break;
      }
    }
    airShot(e) {
      const f = e.flyer, R = this.R, s = sin(f.yaw), c = cos(f.yaw), b = {x:e.x, y:e.y, z:e.z}, breath = e.arm === 'wyvern' || e.arm === 'dragon';
      if (breath) {
        // Fire pours out of the mouth and widens on its way down.
        const big = e.arm === 'dragon' ? 1.5 : 1, a = {x:f.x + s * 2.6 * big, y:f.y + .5, z:f.z + c * 2.6 * big}, color = e.arm === 'dragon' ? [6.6, 2, 1.3] : WITCH;
        for (let i = 0; i < 16 * this.q * big; i++) R.later(i * .018, () => this.add({...a, vx:(b.x - a.x) / .32 + random() * 5 - 2.5, vy:(b.y - a.y) / .32, vz:(b.z - a.z) / .32 + random() * 5 - 2.5, type:4, add:.8, c:color, s0:.5 * big, s1:2.1 * big, life:.33, vr:4}));
        R.light(a.x, a.y, a.z, V.mul(color, 4), 9, .3);
      } else if (e.arm === 'heli') {
        for (const d of [-1, 1]) { const a = {x:f.x + c * d * 2.2 + s * 1.27, y:f.y - .46, z:f.z - s * d * 2.2 + c * 1.27}; this.tracer(a, b, {size:.15, time:.24, c:[8, 4, 1.2], delay:d > 0 ? .08 : 0}); for (let i = 0; i < 5 * this.q; i++) { const q = i / 5; R.later(q * .24, () => this.add({x:lerp(a.x, b.x, q), y:lerp(a.y, b.y, q), z:lerp(a.z, b.z, q), type:0, c:[.84, .82, .78], a:.5, s0:.24, s1:.85, life:.65})); } }
      } else {
        const out = (b.x - f.x) * c - (b.z - f.z) * s > 0 ? 2.8 : .4, a = {x:f.x + c * out, y:f.y - (out > 1 ? .18 : .9), z:f.z - s * out};
        for (let i = 0; i < 4; i++) this.tracer(a, b, {size:.16, time:.26, c:[9, 4.4, 1], delay:i * .045});
        this.add({...a, type:1, add:1, c:GLOW[1].spark, s0:2.1, s1:.3, life:.13});
        R.light(a.x, a.y, a.z, [30, 15, 4], 8, .14);
      }
      R.later(breath ? .32 : .25, () => this.burst(b.x, b.y - .6, b.z, f.s, e.arm === 'gunship' || e.arm === 'dragon' ? 1.45 : 1.1));
    }
  }
  Object.assign(WG, {RiftView});
  RIFT.pileOf = pileOf;
})((globalThis.WG = globalThis.WG || {}));
