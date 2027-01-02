// What the goods do once they reach the field in Rift War. Infantry reuses the
// classic crowd simulation. Heavies, defenses and flyers have one small system
// each, and both sides run through the same code with the same numbers.
((WG) => {
  'use strict';
  const {TUNE: W, World: V, RIFT, clamp, Sim} = WG;
  const {arms, BRANCHES} = RIFT;
  const TAU = Math.PI * 2;
  const turnTo = (from, to, most) => from + clamp(Math.atan2(Math.sin(to - from), Math.cos(to - from)), -most, most);

  // Damage one line of business does to another, on top of its base numbers.
  // Rows attack, columns defend (troops, heavy, turret, sky), and each cell
  // holds tiers I to IV. test/rift-balance.cjs measures the result. Defenses hold
  // the line against troops. The other three counters push the front.
  const EDGE = {
    troops:[[1, 1, 1, 1], [.7, .34, .7, 1.45], [.05, .05, .05, .1], [1, .65, 3, 3]],
    heavy: [[.55, 1, .58, .27], [1, 1, 1, 1], [4, 3.6, 3.4, 1.5], [0, 0, 0, 0]],
    turret:[[4, 4, 4, 4], [.05, .2, .22, .5], [0, 0, 0, 0], [1.5, 1.5, 1.5, 1.5]],
    sky:   [[.15, .48, .35, .1], [4, 4, 1.4, 1.25], [2, 2, .1, .1], [0, 0, 0, 0]]
  };
  const edge = (from, tier, against) => EDGE[from][against][clamp(tier, 1, 4) - 1];
  // Infantry by tier: [weapon tier, armor tier] in the classic tables.
  const KIT = [[0, 0], [1, 0], [4, 3], [11, 8], [13, 13]];
  const HEAVY = {
    tank:    {hp:640, reach:15, speed:2.7, hit:74, every:2.1, splash:2.3, gun:'shell', lane:-1, gate:9, top:2.1, width:1.5},
    golem:   {hp:640, reach:15, speed:2.7, hit:74, every:2.1, splash:2.3, gun:'rock', lane:-1, gate:9, top:3.1, width:1.3},
    dogs:    {hp:340, reach:10, speed:4.6, hit:17, every:.34, gun:'bullet', gate:5, top:1.5, width:.8},
    hounds:  {hp:340, reach:3.4, speed:5.6, hit:44, every:.72, splash:1.5, gun:'bite', gate:5, top:1.5, width:.8},
    siegesuit:{hp:1750, reach:18, speed:2.7, hit:118, every:1.5, splash:2.6, gun:'rocket', gate:13, top:3, width:1.2},
    thorn:   {hp:1750, reach:18, speed:2.7, hit:118, every:1.5, splash:2.6, gun:'spear', gate:13, top:3.6, width:1.2},
    colossus:{hp:4300, reach:20, speed:2.1, hit:205, every:1.25, splash:3.3, gun:'cannon', gate:18, top:6.2, width:2},
    titan:   {hp:4300, reach:12, speed:2.5, hit:330, every:1.9, splash:5, gun:'slam', gate:18, top:6.6, width:2}
  };
  // Defenses. `charge` is how many shots or burning seconds a delivery holds.
  const TURRET = {
    sentry: {hp:380, charge:150, every:.13, hit:17, reach:16, kind:'gun', top:2.1},
    totem:  {hp:380, charge:50, every:.39, hit:51, reach:16, kind:'spirit', top:3.2},
    flame:  {hp:560, charge:24, hit:60, kind:'fire', ahead:6.2, half:[5.6, 6.3], top:1.2},
    ember:  {hp:560, charge:24, hit:60, kind:'fire', ahead:6.2, half:[5.6, 6.3], round:true, top:1.2},
    grid:   {hp:900, charge:13, every:2.9, hit:150, kind:'sweep', ahead:1.5, depth:13, half:[0, 7], top:4},
    obelisk:{hp:900, charge:13, every:2.9, hit:165, reach:17, jumps:9, kind:'chain', top:6},
    lance:  {hp:1350, charge:11, every:4.6, hit:255, reach:24, kind:'lance', top:8.5},
    void:   {hp:1350, charge:11, every:4.6, hit:215, reach:20, pull:4.6, kind:'void', top:3}
  };
  const SKY = {
    mortar:{rounds:7, gap:.45, hit:130, splash:3, kind:'shell'},
    stars: {rounds:7, gap:.45, hit:130, splash:3, kind:'star'},
    drones:{rounds:9, gap:.24, hit:155, splash:2.9, kind:'swarm', hp:30},
    wisps: {rounds:9, gap:.24, hit:155, splash:2.9, kind:'swarm', hp:30},
    heli:  {hp:640, life:16, every:1.05, hit:150, splash:3.2, kind:'air', high:9.5, orbit:[13, 7], turn:.42},
    wyvern:{hp:640, life:16, every:1.05, hit:150, splash:3.2, kind:'air', high:9.5, orbit:[13, 7], turn:.42},
    gunship:{hp:1500, life:20, every:.72, hit:215, splash:3.8, kind:'air', high:18, orbit:[21, 15], turn:.3},
    dragon:{hp:1500, life:20, every:.72, hit:215, splash:3.8, kind:'air', high:12, orbit:[19, 12], turn:.36}
  };
  // Four foundations in front of each HQ. A new defense takes the best free one.
  const PADS = [[9.5, -9.5], [9.5, 3.5], [22, -8.5], [22, 3.5]];
  // Every defense arrives with a crew one rank below it.
  const CREW = 6, CAPS = {men:126, militia:58, heavies:4, flyers:3};
  const branchOf = x => BRANCHES[x.branch ?? arms[x.arm].branch].id;

  const rules = {
    setUpBattle() {
      this.strikes = [];
      this.flyers = [];
      this.zones = [];
      this.downs = [];
      this.salvos = [];
      for (const k of this.k) {
        k.muster = [];
        k.turrets = PADS.map(() => null);
        k.launches = [];
        k.release = 0;
        k.flak = 0;
        k.ram = null;
        k.gate = k.gateMax = this.wallHp();
        // The launcher vehicles of the classic war do not take part.
        k.hardware.launcher.dead = true;
        k.hardware.launcher.rebuild = 0;
      }
    },
    wallHp() { return Math.round(300 + 20 * Math.min(60, this.day - 1)); },
    padAt(side, i) { const dir = side ? -1 : 1; return {x:-dir * PADS[i][0], z:PADS[i][1]}; },
    infantryShare() { return 1; },
    siegecraft() { return 1 + .03 * Math.min(50, this.day); },
    clearField() {
      this.men.length = 0;
      this.mechs.length = this.strikes.length = this.flyers.length = this.zones.length = this.salvos.length = 0;
      this.shots.length = this.atRounds.length = this.tankRounds.length = 0;
      this.front = this.lead = 0;
      this.frontLine.fill(0);
      this.cells = this.strips = null;
      this.warned.fill(false);
      for (const k of this.k) {
        Object.assign(k, {alive:0, acc:0, queue:6, rout:0, rally:0, hitT:9, gateMax:this.wallHp(), breachAt:-1, breachRoom:0});
        k.gate = k.gateMax;
        k.muster.length = k.launches.length = 0;
        k.turrets.fill(null);
      }
      for (let side = 0; side < 2; side++) for (let w = 0; w < 6; w++)
        this.squad(side, 10 + (w % 3) * 6 + this.r.range(-1, 1), V.ZMIN + 3 + ((w * 11) % 27));
    },

    // A truck has arrived. Put its load on the field.
    fieldArm(a) {
      const k = this.k[a.side];
      if (a.branch === 0) k.muster.push({tier:a.tier, n:a.n});
      else if (a.branch === 1) for (let i = 0; i < a.n; i++) this.fieldHeavy(a, i);
      else if (a.branch === 2) { this.buildTurret(a); k.muster.push({tier:a.tier - 1, n:CREW}); }
      else k.launches.push({id:a.id, n:SKY[a.id].rounds || 1, t:0});
    },

    // --- Infantry ------------------------------------------------------
    spawn(side, ahead = 0) {
      const u = Sim.prototype.spawn.call(this, side, ahead), k = this.k[side], lot = k.muster?.[0];
      u.rank = 0;
      if (lot && k.issue) {
        u.rank = lot.tier;
        const [weapon, armor] = KIT[lot.tier];
        this.equip(u, 1, weapon);
        if (armor) this.equip(u, 2, armor);
        if (--lot.n <= 0) k.muster.shift();
      }
      if (this.duel && this.fork?.(side, 'haste')) u.spd *= 1.15;
      u.full = u.hp;
      return u;
    },
    kingdom(k, dt) {
      const side = k.i, war = this.phase === 'war';
      for (const key of ['rally', 'plague', 'rout']) k[key] = Math.max(0, k[key] - dt);
      k.hitT += dt;
      k.droneFlash += dt;
      if (war) {
        // Volunteers keep both lines alive. The army that is being pushed
        // back finds more of them.
        const t = this.terr(side);
        k.acc += dt * (1.7 + .012 * Math.min(40, this.day)) * (1 - .7 * t);
        if (k.queue > 0) { const n = Math.min(k.queue, dt * 4); k.queue -= n; k.acc += n; }
        if (k.acc >= W.SQUAD) {
          if (k.alive + W.SQUAD <= CAPS.militia * (1 - .4 * t)) { k.acc -= W.SQUAD; k.issue = false; this.squad(side); } else k.acc = W.SQUAD;
        }
        if (k.muster.length && (k.release -= dt) <= 0 && k.alive + W.SQUAD <= CAPS.men) {
          k.release = .55;
          k.issue = true;
          this.squad(side);
          k.issue = false;
        }
      }
      // Every HQ has wall guns. They thin out whoever reaches the gate.
      if (war && (k.wall = (k.wall ?? 1) - dt) <= 0) {
        const gate = (side ? 1 : -1) * V.GATE_X, u = this.nearestMan(side, gate, -1, 13);
        k.wall = u ? .3 : .5;
        if (u) { this.hurt(u, 30 + 1.5 * Math.min(50, this.day), 0, 0, 0); this.emit('wallshot', {side, x:u.x, z:u.z}); }
      }
      if (k.gate > 0 && k.gate < k.gateMax && k.hitT > 3) k.gate = Math.min(k.gateMax, k.gate + W.REPAIR * 1.6 * dt);
      if (war && this.fork(side, 'mend')) for (const u of this.men) if (u.s === side && !u.dead && u.hurt > 1.2 && u.hp < u.full) u.hp = Math.min(u.full, u.hp + 3 * dt);
    },
    weaponPower(u, enemy) {
      const base = Sim.prototype.weaponPower.call(this, u, enemy && enemy.kind !== 'mech' ? enemy : null);
      const fast = this.fork(u.s, 'haste') ? 1.15 : 1;
      return base * fast * (enemy?.kind === 'mech' ? edge('troops', u.rank || 1, 1) : 1);
    },

    // --- Shared damage -------------------------------------------------
    // Everything that explodes, burns or bites comes through here.
    strike(side, from, tier, x, z, radius, damage, {force = 5} = {}) {
      const [onTroops, onHeavy, onTurret] = [0, 1, 2].map(i => edge(from, tier, i)), foe = 1 - side, crack = from === 'sky' && this.fork(side, 'crack') ? 1.35 : 1;
      if (onTroops) for (const u of this.men) {
        if (u.dead || u.s === side) continue;
        const dx = u.x - x, dz = u.z - z, d = Math.hypot(dx, dz);
        if (d < radius) this.hurt(u, damage * onTroops * (1 - .55 * d / radius), dx / (d || 1), dz / (d || 1), force * (1 - d / (radius + 1)));
      }
      if (onHeavy) for (const m of this.mechs) {
        if (m.dead || m.s === side) continue;
        const d = Math.hypot(m.x - x, m.z - z);
        if (d < radius + m.width) this.hitHeavy(m, damage * onHeavy * crack, from);
      }
      if (onTurret) this.k[foe].turrets.forEach((t, i) => {
        if (t && Math.hypot(t.x - x, t.z - z) < radius + 1.4) this.hitTurret(foe, i, damage * onTurret);
      });
    },
    hitGate(side, damage) {
      const k = this.k[side];
      if (this.phase !== 'war' || k.gate <= 0) return;
      k.gate -= damage;
      k.hitT = 0;
      this.emit('ramhit', {side, x:(side ? 1 : -1) * V.GATE_X, y:2, z:-1, quiet:true});
    },
    hitHeavy(m, damage, from) {
      if (m.dead) return;
      if (from === 'sky' && this.fork(m.s, 'plate')) damage *= .7;
      m.hp = Math.max(0, m.hp - damage);
      m.hurt = 0;
      if (m.hp > 0) return;
      m.dead = true;
      this.stats.hardwareLost++;
      this.downs.push({arm:m.arm, s:m.s, x:m.x, z:m.z, yaw:m.yaw, age:0});
      this.emit('unitdown', {side:m.s, uid:m.uid, x:m.x, y:V.height(m.x, m.z) + 1.5, z:m.z, kind:'heavy', arm:m.arm, duel:true});
    },
    // Rifles and staffs reach heavies through the classic fight.
    hitMech(m, damage) { this.hitHeavy(m, damage, 'troops'); },
    hitTurret(side, i, damage) {
      const t = this.k[side].turrets[i];
      if (!t) return;
      t.hp -= damage;
      t.hurt = 0;
      if (t.hp > 0) return;
      this.k[side].turrets[i] = null;
      this.emit('turretdown', {side, arm:t.arm, x:t.x, z:t.z, spent:false});
    },
    hitFlyer(f, damage) {
      if (f.dead) return;
      if (this.fork(f.s, 'dodge')) damage *= .65;
      f.hp -= damage;
      f.hurt = 0;
      if (f.hp > 0) return;
      f.dead = true;
      f.age = 0;
      this.stats.airLosses++;
      this.emit('airdown', {side:f.s, arm:f.arm, x:f.x, y:f.y, z:f.z});
    },

    // --- Heavies -------------------------------------------------------
    fieldHeavy(a, i = 0) {
      const spec = HEAVY[a.id], dir = a.side ? -1 : 1, mine = this.mechs.filter(m => m.s === a.side && !m.dead);
      if (mine.length >= CAPS.heavies) {
        // No room on the lane. The weakest hull is replaced where it stands.
        const old = mine.sort((p, q) => arms[p.arm].tier - arms[q.arm].tier || p.hp / p.max - q.hp / q.max)[0];
        if (arms[old.arm].tier <= a.tier) Object.assign(old, {arm:a.id, tier:11, hp:spec.hp, max:spec.hp, width:spec.width});
        else old.hp = old.max;
        this.emit('refit', {side:a.side, x:old.x, z:old.z, arm:old.arm});
        return;
      }
      const z = [-1, -7, 5, -12, 9].find(lane => !mine.some(m => Math.abs(m.lane - lane) < 2.5)) ?? -1;
      const x = dir * (1.5 - V.GATE_X) - dir * i;
      this.mechs.push({uid:++this.bodyNumber, kind:'mech', arm:a.id, branch:1, tier:11, s:a.side, x, z:clamp(z, -8, 6), lane:z, px:x, pz:z, width:spec.width,
        hp:spec.hp, max:spec.hp, yaw:dir * Math.PI / 2, pitch:0, walk:0, mv:0, atk:9, hurt:9, born:0, cd:.6, step:0, dead:false, burst:0});
      this.emit('heavy', {side:a.side, arm:a.id, x, z});
    },
    mechStep(dt) {
      for (let i = this.downs.length - 1; i >= 0; i--) if ((this.downs[i].age += dt) > 6) this.downs.splice(i, 1);
      this.salvoStep(dt);
      if (this.phase !== 'war' || !this.mechs.length) return;
      for (const m of this.mechs) {
        if (m.dead) continue;
        const spec = HEAVY[m.arm], dir = m.s ? -1 : 1, k = this.k[m.s], foe = this.k[1 - m.s];
        const reach = spec.reach * (this.fork(m.s, 'reach') ? 1.25 : 1);
        m.px = m.x; m.pz = m.z; m.hurt += dt; m.atk += dt; m.born += dt; m.cd -= dt;
        // A turret in reach always comes first. That is what heavies are for.
        let target = null, best = Infinity;
        const look = (o, bonus, kind) => {
          const d = Math.hypot(o.x - m.x, o.z - m.z);
          if (d - (o.width || 0) < reach && d - bonus < best) { best = d - bonus; target = {o, kind, d}; }
        };
        if (!k.rout) {
          foe.turrets.forEach((t, i) => t && look(t, 30, i));
          for (const o of this.mechs) if (!o.dead && o.s !== m.s) look(o, 8, 'heavy');
          for (const u of this.men) if (!u.dead && u.s !== m.s) look(u, 0, 'man');
        }
        const toGate = V.GATE_X - dir * m.x;
        if (!target && !k.rout && toGate < Math.min(reach, 10)) target = {o:{x:dir * V.GATE_X, z:-1}, kind:'gate', d:toGate};
        const face = target ? Math.atan2(target.o.x - m.x, target.o.z - m.z) : (k.rout ? -dir : dir) * Math.PI / 2;
        m.yaw = turnTo(m.yaw, face, dt * (spec.speed > 4 ? 7 : 2.8));
        const off = Math.abs(Math.atan2(Math.sin(face - m.yaw), Math.cos(face - m.yaw)));
        if (target && off < .35 && m.cd <= 0) {
          m.cd = spec.every;
          m.atk = 0;
          m.burst++;
          const {o} = target, fly = {shell:.2, rock:.55, bullet:0, bite:0, rocket:.38, spear:.34, cannon:.16, slam:.34}[spec.gun];
          const shot = {s:m.s, arm:m.arm, tier:arms[m.arm].tier, gun:spec.gun, x0:m.x, z0:m.z, x:o.x, z:o.z, yaw:m.yaw, t:fly, T:fly, hit:spec.hit, splash:spec.splash || 0, to:target.kind, o, gate:target.kind === 'gate' ? spec.gate * this.siegecraft() : 0};
          this.emit('heavyshot', {side:m.s, arm:m.arm, gun:spec.gun, mech:m, x:o.x, z:o.z, flight:fly, burst:m.burst});
          if (fly) this.salvos.push(shot); else this.landSalvo(shot);
        }
        // Keep walking until something worth shooting is well inside reach.
        const hold = target && target.kind !== 'man' ? target.d < reach * .86 : target && target.d < reach * .55;
        let go = 0;
        if (k.rout) go = -spec.speed * 1.2;
        else if (!hold && toGate > 7) {
          // Hulls wait for the line they belong to instead of charging alone.
          const line = dir * this.front + (spec.speed > 4 ? 5 : 3);
          go = dir * m.x < line || this.k[1 - m.s].alive < 6 ? spec.speed : 0;
        }
        if (go) {
          m.x = dir * clamp(dir * m.x + go * dt, 1 - V.GATE_X, V.GATE_X - 5);
          m.z += clamp(m.lane * .7 - m.z, -dt, dt);
          for (const o of this.mechs) {
            if (o === m || o.dead) continue;
            const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz), room = m.width + o.width + .5;
            if (d < room && d > .01) { m.x += dx / d * (room - d) * dt * 2.5; m.z = clamp(m.z + (dz || .1) / d * (room - d) * dt * 4, -11, 9); }
          }
        }
        const moved = Math.hypot(m.x - m.px, m.z - m.pz);
        m.walk += moved;
        m.mv += ((moved > .004 ? 1 : 0) - m.mv) * Math.min(1, dt * 8);
        // Crowds part around a hull. Enemies who do not are run over.
        for (const u of this.men) {
          if (u.dead) continue;
          const dx = u.x - m.x, dz = u.z - m.z, d = Math.hypot(dx, dz), room = m.width + .35;
          if (d >= room || d < .001) continue;
          if (u.s !== m.s && go > 0 && m.width > 1.2 && this.r() < dt * 3) { this.emit('overrun', {side:m.s, x:u.x, y:V.height(u.x, u.z), z:u.z}); this.kill(u); continue; }
          u.x += dx / d * (room - d); u.z += dz / d * (room - d);
        }
      }
      this.mechs = this.mechs.filter(m => !m.dead);
    },
    salvoStep(dt) {
      for (let i = this.salvos.length - 1; i >= 0; i--) {
        const p = this.salvos[i];
        if ((p.t -= dt) > 0) continue;
        this.salvos.splice(i, 1);
        this.landSalvo(p);
      }
    },
    landSalvo(p) {
      if (p.gate) this.hitGate(1 - p.s, p.gate);
      if (p.splash) this.strike(p.s, 'heavy', p.tier, p.x, p.z, p.splash, p.hit);
      else if (p.to === 'man' && !p.o.dead) this.hurt(p.o, p.hit * edge('heavy', p.tier, 0), 0, 0, 0);
      else if (p.to === 'heavy' && !p.o.dead) this.hitHeavy(p.o, p.hit, 'heavy');
      else if (typeof p.to === 'number' && this.k[1 - p.s].turrets[p.to] === p.o) this.hitTurret(1 - p.s, p.to, p.hit * edge('heavy', p.tier, 2));
      this.emit('heavyhit', {side:p.s, arm:p.arm, gun:p.gun, x:p.x, z:p.z, splash:p.splash, gate:!!p.gate});
    },

    // --- Defenses ------------------------------------------------------
    buildTurret(a) {
      const k = this.k[a.side], spec = TURRET[a.id];
      const ahead = this.terr(a.side) > -.18, order = ahead ? [0, 1, 2, 3] : [2, 3, 0, 1];
      // First refill a worn copy, then take a free foundation, then replace
      // the oldest kind.
      let at = k.turrets.findIndex(t => t?.arm === a.id && (t.charge < spec.charge * .4 || t.hp < t.max * .4));
      if (at < 0) at = order.find(i => !k.turrets[i]) ?? -1;
      if (at < 0) at = k.turrets.map((t, i) => [arms[t.arm].tier * 2 + t.charge / TURRET[t.arm].charge, i]).sort((p, q) => p[0] - q[0])[0][1];
      const {x, z} = this.padAt(a.side, at);
      k.turrets[at] = {arm:a.id, s:a.side, pad:at, x, z, hp:spec.hp, max:spec.hp, charge:spec.charge, cd:.7, hurt:9, atk:9, born:0, yaw:(a.side ? -1 : 1) * Math.PI / 2, heat:0, t:0, aim:null};
      this.emit('raise', {side:a.side, arm:a.id, x, z, pad:at});
    },
    towerStep(k, dt) {
      const side = k.i, dir = side ? -1 : 1, foe = 1 - side;
      k.turrets.forEach((t, i) => {
        if (!t) return;
        const spec = TURRET[t.arm], power = this.fork(side, 'feed') ? 1.25 : 1;
        t.hurt += dt; t.atk += dt; t.born += dt; t.cd -= dt; t.t += dt;
        // Crews at the base pull it apart. An abandoned one falls quickly.
        const tier = arms[t.arm].tier;
        let near = 0;
        for (const u of this.men) {
          if (u.dead) continue;
          const dx = u.x - t.x, dz = u.z - t.z, d = dx * dx + dz * dz;
          if (u.s !== side && d < 14) near += edge('troops', u.rank || 1, 2);
          if (d < 2.9 && d > .001) { const q = Math.sqrt(d); u.x += dx / q * (1.7 - q); u.z += dz / q * (1.7 - q); }
        }
        if (near) this.hitTurret(side, i, near * 6.8 * dt);
        if (k.turrets[i] === t && dir * (this.front - t.x) < -7) this.hitTurret(side, i, t.max * .12 * dt);
        if (k.turrets[i] !== t || t.born < .8 || k.rout) { t.heat = Math.max(0, t.heat - dt * 2); return; }
        if (t.charge <= 0) {
          k.turrets[i] = null;
          this.emit('turretdown', {side, arm:t.arm, x:t.x, z:t.z, spent:true});
          const o = this.orderFor[side];
          if ((!o || o.soft) && this.owns(t.arm)) this.place(side, arms[t.arm], RIFT.TUNING.CALL);
          return;
        }
        this['fire_' + spec.kind](t, spec, side, dir, foe, dt, power, tier);
        if (this.fork(side, 'ward')) this.wardStep(t, side, dt);
      });
    },
    nearestMan(side, x, z, reach) {
      let best = reach * reach, out = null;
      for (const u of this.men) {
        if (u.dead || u.s === side) continue;
        const d = (u.x - x) ** 2 + (u.z - z) ** 2;
        if (d < best) { best = d; out = u; }
      }
      return out;
    },
    // The middle of the thickest knot of enemies within reach.
    thickest(side, x, z, reach, radius = 3.4) {
      const pool = this.men.filter(u => !u.dead && u.s !== side && (u.x - x) ** 2 + (u.z - z) ** 2 < reach * reach);
      let best = 0, out = null;
      for (let i = 0; i < Math.min(9, pool.length); i++) {
        const c = this.r.pick(pool);
        let n = 0;
        for (const u of pool) if ((u.x - c.x) ** 2 + (u.z - c.z) ** 2 < radius * radius) n++;
        if (n > best) { best = n; out = c; }
      }
      return out && {x:out.x, z:out.z, n:best, unit:out};
    },
    fire_gun(t, spec, side, dir, foe, dt, power, tier) {
      if (!t.aim || t.aim.dead || Math.hypot(t.aim.x - t.x, t.aim.z - t.z) > spec.reach) t.aim = this.nearestMan(side, t.x, t.z, spec.reach);
      if (!t.aim) { t.heat = Math.max(0, t.heat - dt); return; }
      const face = Math.atan2(t.aim.x - t.x, t.aim.z - t.z);
      t.yaw = turnTo(t.yaw, face, dt * 5);
      if (Math.abs(Math.atan2(Math.sin(face - t.yaw), Math.cos(face - t.yaw))) > .2) return;
      t.heat = Math.min(1, t.heat + dt * 2);
      while (t.cd <= 0 && t.charge > 0) {
        t.cd += spec.every;
        t.charge--;
        t.atk = 0;
        this.emit('turretshot', {side, arm:t.arm, turret:t, x:t.aim.x, z:t.aim.z});
        this.hurt(t.aim, spec.hit * edge('turret', tier, 0) * power, 0, 0, 0);
        if (t.aim.dead) break;
      }
      t.cd = Math.max(t.cd, -spec.every);
    },
    fire_spirit(t, spec, side, dir, foe, dt, power, tier) { this.fire_gun(t, spec, side, dir, foe, dt, power, tier); },
    // True while (x, z) is over the burners of a flame field or ember circle.
    inField(t, spec, x, z) {
      const dir = t.s ? -1 : 1, a = (x - t.x) * dir - spec.ahead, b = z - t.z;
      return spec.round ? (a / spec.half[0]) ** 2 + (b / spec.half[1]) ** 2 < 1.12 : Math.abs(a) < spec.half[0] && Math.abs(b) < spec.half[1];
    },
    fire_fire(t, spec, side, dir, foe, dt, power, tier) {
      let hot = false;
      for (const u of this.men) {
        if (u.dead || u.s === side || !this.inField(t, spec, u.x, u.z)) continue;
        hot = true;
        if (t.heat < .5) break;
        u.burn = .9;
        u.sear = (u.sear || 0) + dt;
        if (u.sear < .25) continue;
        u.sear = 0;
        this.hurt(u, spec.hit * .25 * edge('turret', tier, 0) * power, 0, 0, 0);
        if (this.r() < .12) this.emit('singe', {side:foe, x:u.x, z:u.z});
      }
      for (const m of this.mechs) if (!m.dead && m.s !== side && this.inField(t, spec, m.x, m.z)) { hot = true; if (t.heat > .5) this.hitHeavy(m, spec.hit * edge('turret', tier, 1) * power * dt, 'turret'); }
      if (hot && !t.lit) this.emit('ignite', {side, arm:t.arm, x:t.x + dir * spec.ahead, z:t.z});
      t.lit = hot;
      t.heat = clamp(t.heat + dt * (hot ? 3 : -1.1), 0, 1);
      if (hot) t.charge -= dt;
    },
    fire_sweep(t, spec, side, dir, foe, dt, power, tier) {
      if (t.sweep != null) {
        const from = t.sweep;
        t.sweep += dt / 1.15;
        const reach = f => spec.ahead + spec.depth * (f < .5 ? 2 * f : 2 - 2 * f);
        const a = reach(from), b = reach(Math.min(1, t.sweep)), lo = Math.min(a, b) - .35, hi = Math.max(a, b) + .35;
        for (const u of this.men) {
          if (u.dead || u.s === side || u.cut === t.cutting || Math.abs(u.z - t.z) > spec.half[1]) continue;
          const d = (u.x - t.x) * dir;
          if (d < lo || d > hi) continue;
          u.cut = t.cutting;
          this.hurt(u, spec.hit * edge('turret', tier, 0) * power, 0, 0, 0);
          this.emit('cut', {side:foe, x:u.x, z:u.z});
        }
        for (const m of this.mechs) if (!m.dead && m.s !== side && m.cut !== t.cutting && Math.abs(m.z - t.z) < spec.half[1]) {
          const d = (m.x - t.x) * dir;
          if (d > lo && d < hi) { m.cut = t.cutting; this.hitHeavy(m, spec.hit * edge('turret', tier, 1) * power, 'turret'); }
        }
        if (t.sweep >= 1) { t.sweep = null; t.cd = spec.every - 1.15; }
        return;
      }
      if (t.cd > 0) return;
      const inside = this.men.some(u => !u.dead && u.s !== side && Math.abs(u.z - t.z) < spec.half[1] && (u.x - t.x) * dir > 0 && (u.x - t.x) * dir < spec.ahead + spec.depth);
      if (!inside) return;
      t.charge--;
      t.sweep = 0;
      t.atk = 0;
      t.cutting = ++this.shotNumber;
      this.emit('sweep', {side, arm:t.arm, x:t.x, z:t.z});
    },
    fire_chain(t, spec, side, dir, foe, dt, power, tier) {
      if (t.cd > 0) return;
      let from = {x:t.x, z:t.z}, next = this.nearestMan(side, t.x, t.z, spec.reach);
      if (!next) return;
      t.cd = spec.every;
      t.charge--;
      t.atk = 0;
      const hit = new Set(), path = [];
      for (let i = 0; i < spec.jumps && next; i++) {
        hit.add(next);
        path.push({x:next.x, z:next.z});
        this.hurt(next, spec.hit * edge('turret', tier, 0) * power * (1 - .03 * i), 0, 0, 0);
        from = next;
        let best = 36;
        next = null;
        for (const u of this.men) {
          if (u.dead || u.s === side || hit.has(u)) continue;
          const d = (u.x - from.x) ** 2 + (u.z - from.z) ** 2;
          if (d < best) { best = d; next = u; }
        }
      }
      for (const m of this.mechs) if (!m.dead && m.s !== side && Math.hypot(m.x - t.x, m.z - t.z) < spec.reach) { this.hitHeavy(m, spec.hit * edge('turret', tier, 1) * power, 'turret'); path.push({x:m.x, z:m.z}); break; }
      this.emit('storm', {side, arm:t.arm, x:t.x, z:t.z, path});
    },
    fire_lance(t, spec, side, dir, foe, dt, power, tier) {
      if (t.beam) {
        const b = t.beam;
        b.t += dt;
        const f = Math.min(1, b.t / 1.7), x = b.x + Math.sin(f * Math.PI * 2) * 1.2, z = b.z0 + (b.z1 - b.z0) * f;
        b.px = b.at?.x ?? x; b.pz = b.at?.z ?? z;
        b.at = {x, z};
        t.yaw = Math.atan2(x - t.x, z - t.z);
        if ((b.tick -= dt) <= 0) {
          b.tick = .1;
          this.strike(side, 'turret', tier, x, z, 2.5, spec.hit * .42 * power, {force:2});
          if (b.n++ % 3 === 0) this.zones.push({s:side, x, z, r:1.9, t:3.2, T:3.2, dps:30 * power, sear:0, holy:false});
        }
        if (f >= 1) { t.beam = null; t.cd = spec.every - 1.7; }
        return;
      }
      if (t.cd > 0) return;
      const c = this.thickest(side, t.x, t.z, spec.reach);
      if (!c) return;
      t.charge--;
      t.atk = 0;
      const flip = this.r() < .5 ? 1 : -1;
      t.beam = {x:c.x, z0:clamp(c.z - 7.5 * flip, V.ZMIN, V.ZMAX), z1:clamp(c.z + 7.5 * flip, V.ZMIN, V.ZMAX), t:0, tick:0, n:0};
      this.emit('lance', {side, arm:t.arm, x:t.x, z:t.z, tx:c.x, tz:c.z});
    },
    fire_void(t, spec, side, dir, foe, dt, power, tier) {
      if (t.well) {
        const w = t.well;
        w.t += dt;
        for (const u of this.men) {
          if (u.dead || u.s === side) continue;
          const dx = w.x - u.x, dz = w.z - u.z, d = Math.hypot(dx, dz);
          if (d > spec.pull || d < .2) continue;
          const pull = Math.min(d, dt * (3.5 + 5 * (1 - d / spec.pull)));
          u.x += dx / d * pull; u.z += dz / d * pull;
        }
        if (w.t >= 1.8) {
          this.strike(side, 'turret', tier, w.x, w.z, spec.pull * .9, spec.hit * 1.5 * power, {force:6});
          this.emit('crush', {side, x:w.x, z:w.z});
          t.well = null;
          t.cd = spec.every - 1.8;
        }
        return;
      }
      if (t.cd > 0) return;
      const c = this.thickest(side, t.x, t.z, spec.reach, spec.pull);
      if (!c) return;
      t.charge--;
      t.atk = 0;
      t.well = {x:c.x, z:c.z, t:0};
      this.emit('well', {side, arm:t.arm, x:c.x, z:c.z, from:{x:t.x, z:t.z}});
    },
    wardStep(t, side, dt) {
      if ((t.ward = (t.ward ?? .4) - dt) > 0) return;
      const f = this.flyers.find(o => !o.dead && o.s !== side && Math.hypot(o.x - t.x, o.z - t.z) < 22) || this.strikes.find(o => o.swarm && o.s !== side && !o.done && Math.hypot(o.x - t.x, o.z - t.z) < 18);
      if (!f) { t.ward = .3; return; }
      t.ward = .9;
      this.emit('ward', {side, x:t.x, y:V.height(t.x, t.z) + TURRET[t.arm].top, z:t.z, tx:f.x, ty:f.y, tz:f.z});
      if (f.swarm) { if ((f.hp -= 24) <= 0) this.popDrone(f); } else this.hitFlyer(f, 30 * arms[t.arm].tier * edge('turret', arms[t.arm].tier, 3));
    },
    // Burning ground left by the lance and by dragon breath.
    hazardStep(dt) {
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i];
        if ((z.t -= dt) <= 0) { this.zones.splice(i, 1); continue; }
        if ((z.sear += dt) < .3) continue;
        for (const u of this.men) if (!u.dead && u.s !== z.s && (u.x - z.x) ** 2 + (u.z - z.z) ** 2 < z.r * z.r) { u.burn = .9; this.hurt(u, z.dps * z.sear, 0, 0, 0); }
        z.sear = 0;
      }
      for (const u of this.men) if (u.burn > 0) u.burn -= dt;
    },

    // --- Sky -----------------------------------------------------------
    // Armor first, then a turret, then the thickest crowd.
    skyTarget(side, spread = false) {
      // A swarm shares itself out, three to a hull, and the rest dive on the
      // crowd. Everything else goes for the biggest hull.
      const busy = m => this.strikes.reduce((n, p) => n + (p.o === m && !p.done), 0);
      const armor = this.mechs.filter(m => !m.dead && m.s !== side && (!spread || busy(m) < 3));
      if (armor.length && this.r() < .88) {
        const score = m => spread ? -busy(m) : arms[m.arm].tier * 10 - m.hp / m.max;
        return {o:armor.reduce((a, b) => score(b) > score(a) ? b : a), armor:true};
      }
      const towers = this.k[1 - side].turrets.filter(Boolean);
      if (towers.length && this.r() < .18) return {o:this.r.pick(towers)};
      const c = this.thickest(side, this.front, -3, 42);
      return c ? {o:c.unit} : null;
    },
    cover(k, dt) {
      this.launchStep(k, dt);
      // Infantry fires at anything overhead. Better weapons hit harder.
      if (this.phase !== 'war' || k.rout || (k.flak -= dt) > 0) return;
      k.flak = .16;
      const side = k.i;
      let sky = null, best = 24 * 24;
      const pool = this.flyers.filter(f => !f.dead && f.s !== side).concat(this.strikes.filter(s => s.swarm && !s.done && s.s !== side && s.age > .7));
      if (!pool.length) return;
      const from = this.men.length ? this.men[this.r.int(this.men.length)] : null;
      if (!from || from.dead || from.s !== side) { k.flak = .03; return; }
      for (const f of pool) { const d = (f.x - from.x) ** 2 + (f.z - from.z) ** 2; if (d < best) { best = d; sky = f; } }
      if (!sky) { k.flak = .05; return; }
      const tier = from.rank || 0, damage = (4.6 + 6.4 * tier + 1.5 * tier * tier) * edge('troops', tier, 3) * (this.fork(side, 'haste') ? 1.15 : 1);
      from.coverTime = .22;
      from.yaw = Math.atan2(sky.x - from.x, sky.z - from.z);
      from.atk = 0;
      from.coverPitch = clamp(Math.atan2(sky.y - V.height(from.x, from.z) - 1.3, Math.sqrt(best)), -.2, 1.2);
      this.emit('flak', {side, x:from.x, y:V.height(from.x, from.z) + 1.25, z:from.z, tx:sky.x, ty:sky.y, tz:sky.z, aa:false, rank:tier, duel:true});
      if (sky.swarm) { if ((sky.hp -= damage * 1.2) <= 0) this.popDrone(sky); } else this.hitFlyer(sky, damage);
    },
    defend() {},
    siege() {},
    popDrone(p) { p.done = true; this.stats.intercepts++; this.emit('pop', {side:p.s, arm:p.arm, x:p.x, y:p.y, z:p.z}); },
    launchStep(k, dt) {
      if (this.phase !== 'war') return;
      const side = k.i, dir = side ? -1 : 1;
      for (let i = k.launches.length - 1; i >= 0; i--) {
        const lot = k.launches[i], spec = SKY[lot.id];
        if ((lot.t -= dt) > 0) continue;
        if (spec.kind === 'air') {
          const mine = this.flyers.filter(f => f.s === side && !f.dead);
          if (mine.length >= CAPS.flyers) { lot.t = 1; continue; }
          const a = this.r() * TAU;
          this.flyers.push({kind:'air', uid:++this.bodyNumber, arm:lot.id, branch:3, s:side, hp:spec.hp, max:spec.hp, life:spec.life, t:0, a, cx:this.front, cz:-4,
            x:-dir * 50, y:spec.high + 3, z:-8, yaw:dir * Math.PI / 2, pitch:0, bank:0, cd:1.4, hurt:9, atk:9, burst:0, dead:false, age:0});
          this.emit('air', {side, arm:lot.id});
          k.launches.splice(i, 1);
          continue;
        }
        const aim = this.skyTarget(side, spec.kind === 'swarm');
        if (!aim) { lot.t = .5; continue; }
        lot.t = spec.gap;
        const base = V.CAMP[side], swarm = spec.kind === 'swarm';
        const p = {s:side, arm:lot.id, kind:spec.kind, swarm, hp:spec.hp || 0, age:0, t:0, o:aim.o, done:false, hit:spec.hit, splash:spec.splash, n:lot.n,
          x:base.x, z:base.z, y:V.height(base.x, base.z) + 2, yaw:0, pitch:0, uid:++this.shotNumber};
        const miss = swarm ? 0 : aim.armor ? .6 : 1.5;
        p.tx = aim.o.x + this.r.range(-miss, miss); p.tz = aim.o.z + this.r.range(-miss, miss);
        if (spec.kind === 'shell') { p.T = 1.5; p.h = 15; } else if (spec.kind === 'star') { p.T = 1.5; p.x = p.tx - dir * 15; p.z = p.tz - 13; p.y = 34; } else {
          // Swarms leave in a fan, circle the front once, then dive.
          p.a = lot.n / spec.rounds * TAU; p.T = 2.5 + (spec.rounds - lot.n) * .1; p.spin = lot.n % 2 ? 1 : -1;
        }
        Object.assign(p, {x0:p.x, y0:p.y, z0:p.z, px:p.x, py:p.y, pz:p.z});
        this.strikes.push(p);
        this.emit('strike', {side, arm:p.arm, kind:p.kind, x:p.x, y:p.y, z:p.z, tx:p.tx, tz:p.tz, flight:p.T});
        if (--lot.n <= 0) k.launches.splice(i, 1);
      }
    },
    fly(dt) {
      for (const p of this.strikes) {
        if (p.done) continue;
        p.px = p.x; p.py = p.y; p.pz = p.z;
        p.t += dt; p.age += dt;
        if (!p.swarm || p.t < p.T * .8) { if (p.o && !p.o.dead && Number.isFinite(p.o.x) && p.o.hp !== undefined && p.t < p.T * (p.swarm ? .97 : .7)) { p.tx += (p.o.x - p.tx) * Math.min(1, dt * 4); p.tz += (p.o.z - p.tz) * Math.min(1, dt * 4); } }
        if (p.swarm && p.o?.dead && p.t < p.T * .8) { const aim = this.skyTarget(p.s, true); if (aim) p.o = aim.o; }
        const f = Math.min(1, p.t / p.T), ground = V.height(p.tx, p.tz);
        if (p.kind === 'shell') {
          p.x = p.x0 + (p.tx - p.x0) * f; p.z = p.z0 + (p.tz - p.z0) * f;
          p.y = p.y0 + (ground - p.y0) * f + p.h * 4 * f * (1 - f);
        } else if (p.kind === 'star') {
          p.x = p.x0 + (p.tx - p.x0) * f; p.z = p.z0 + (p.tz - p.z0) * f; p.y = p.y0 + (ground - p.y0) * f;
        } else {
          const out = Math.min(1, f / .35), dive = Math.max(0, (f - .78) / .22), ease = out * out * (3 - 2 * out);
          const a = p.a + p.spin * p.t * 1.9, mx = p.tx + Math.cos(a) * 6 * (1 - dive), mz = p.tz + Math.sin(a) * 5 * (1 - dive);
          p.x = p.x0 + (mx - p.x0) * ease; p.z = p.z0 + (mz - p.z0) * ease;
          p.y = p.y0 + (ground + 8.5 + Math.sin(a * 2) * .7 - p.y0) * ease;
          p.y += (ground + .7 - p.y) * dive * dive;
        }
        const dx = p.x - p.px, dz = p.z - p.pz;
        p.yaw = Math.atan2(dx, dz); p.pitch = Math.atan2(p.y - p.py, Math.hypot(dx, dz) || .001);
        if (f < 1) continue;
        p.done = true;
        this.strike(p.s, 'sky', arms[p.arm].tier, p.x, p.z, p.splash, p.hit);
        this.emit('boomlet', {side:p.s, arm:p.arm, kind:p.kind, x:p.x, y:ground, z:p.z, splash:p.splash});
      }
      if (this.strikes.length) this.strikes = this.strikes.filter(p => !p.done);
      for (const f of this.flyers) {
        const spec = SKY[f.arm], dir = f.s ? -1 : 1;
        f.px = f.x; f.py = f.y; f.pz = f.z; f.pyaw = f.yaw;
        f.t += dt; f.hurt += dt; f.atk += dt; f.cd -= dt;
        if (f.dead) { f.age += dt; f.y = Math.max(V.height(f.x, f.z), f.y - dt * (2 + f.age * 11)); f.x += Math.sin(f.yaw) * dt * 7; f.z += Math.cos(f.yaw) * dt * 7; f.bank += dt * 1.6; continue; }
        const leaving = f.t > spec.life || this.phase !== 'war';
        // Ease the racetrack towards the front so the pass follows the war.
        f.cx += (clamp(this.front + dir * 2, -26, 26) - f.cx) * Math.min(1, dt * .5);
        f.a += spec.turn * dt * (f.s ? -1 : 1);
        const enter = Math.min(1, f.t / 2.6), e = enter * enter * (3 - 2 * enter);
        let gx = f.cx + Math.sin(f.a) * spec.orbit[0], gz = f.cz + Math.cos(f.a) * spec.orbit[1], gy = spec.high + Math.sin(f.a * 2 + f.uid) * .8;
        if (leaving) { gx = f.x + dir * -16; gz = -30; gy = spec.high + 8; }
        const pace = leaving ? .9 : 1.1 + 2 * e;
        const nx = f.x + (gx - f.x) * Math.min(1, dt * pace), nz = f.z + (gz - f.z) * Math.min(1, dt * pace);
        const ground = V.height(f.x, f.z), dx = nx - f.x, dz = nz - f.z;
        f.x = nx; f.z = nz; f.y += (ground * .3 + gy - f.y) * Math.min(1, dt * 1.6);
        const aim = f.arm === 'heli' && f.o && !f.o.dead ? Math.atan2(f.o.x - f.x, f.o.z - f.z) : Math.atan2(dx, dz);
        const yaw = turnTo(f.yaw, aim, dt * 2.6), turn = Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)) / dt;
        f.yaw = yaw;
        f.bank += (clamp(-turn * .55, -.6, .6) - f.bank) * Math.min(1, dt * 3);
        f.pitch += (clamp((f.y - f.py) / dt * .03, -.25, .25) - f.pitch) * Math.min(1, dt * 3);
        if (leaving) { if (Math.abs(f.x) > 58 || f.z < -27) f.gone = true; continue; }
        if (f.cd > 0 || f.t < 1.4 || this.k[f.s].rout) continue;
        const pick = this.skyTarget(f.s);
        if (!pick) { f.cd = .4; continue; }
        f.cd = spec.every; f.atk = 0; f.burst++;
        f.o = pick.o;
        const x = pick.o.x, z = pick.o.z;
        this.emit('airshot', {side:f.s, arm:f.arm, flyer:f, x, y:V.height(x, z) + .8, z, burst:f.burst});
        this.strike(f.s, 'sky', arms[f.arm].tier, x, z, spec.splash, spec.hit);
        if (f.arm === 'dragon' && f.burst % 2) this.zones.push({s:f.s, x, z, r:2.4, t:2.6, T:2.6, dps:18, sear:0});
        if (f.arm === 'gunship' && f.burst % 2) this.zones.push({s:f.s, x, z, r:2.4, t:2.6, T:2.6, dps:18, sear:0});
      }
      if (this.flyers.length) this.flyers = this.flyers.filter(f => !f.gone && !(f.dead && f.age > 1.5));
    }
  };
  // Methods live on the class like any other, so `super`-style calls to the
  // classic simulation stay explicit above.
  for (const key in rules) Object.defineProperty(WG.Duel.prototype, key, {value:rules[key], writable:true, configurable:true});
  Object.assign(RIFT, {EDGE, edge, HEAVY, TURRET, SKY, PADS, CAPS, KIT, branchOf});
})((globalThis.WG = globalThis.WG || {}));
