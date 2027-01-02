// The eight defenses of Rift War and the hazards they switch on. Each stands
// on a pad and looks along +Z toward the enemy.
((WG) => {
  'use strict';
  const {add, PAL:P} = WG.RiftArt, TAU = Math.PI * 2;
  const PINK = 0xe2407c, SUN = 0xffd23f, FIRE = 0xff5418, SCALE = 0xb0a5d4, LID = 0x7465a8, VIOLET = 0xa873ff, HOT = 0xff3c14, MIRROR = 0x8fd4ee;

  // Color and glow together, so a glow never leaks into the next part.
  const ink = (o, color, glow = 0, metal = 0) => o.col(color).mat(glow, metal);

  // Joins rings of points into a closed surface. Each ring runs counter-clockwise
  // around the direction of travel, and a ring of one point is a tip.
  const skin = (o, rings) => {
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1], b = rings[i], n = Math.max(a.length, b.length);
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        if (a.length > 1) o.tri(a[j], a[k], b[k] || b[0]);
        if (b.length > 1) o.tri(a[j] || a[0], b[k], b[j]);
      }
    }
    return o;
  };
  const fan = (o, ring) => { for (let i = 2; i < ring.length; i++) o.tri(ring[0], ring[i - 1], ring[i]); return o; };
  const loop = (n, phase, point) => Array.from({length:n}, (_, i) => point(phase + i / n * TAU));
  // Turned shapes from [radius, distance, shift x, shift z] rows: turn stands up, spin points along +Z.
  const turn = (o, x, y, z, rows, n, phase = 0) => skin(o, rows.map(([r, h, dx = 0, dz = 0]) => r ? loop(n, phase, t => [x + dx + Math.sin(t) * r, y + h, z + dz + Math.cos(t) * r]) : [[x + dx, y + h, z + dz]]));
  const spin = (o, x, y, z, rows, n, phase = 0) => skin(o, rows.map(([r, h]) => r ? loop(n, phase, t => [x + Math.cos(t) * r, y + Math.sin(t) * r, z + h]) : [[x, y, z + h]]));
  // Stacked rectangles [y, width, depth] with corners cut by b, closed on top.
  const block = (o, x, z, rows, b = 0, lid = true) => {
    const rings = rows.map(([y, w, d]) => {
      const X = w / 2, Z = d / 2;
      const ring = b ? [[X - b, Z], [X, Z - b], [X, b - Z], [X - b, -Z], [b - X, -Z], [-X, b - Z], [-X, Z - b], [b - X, Z]] : [[X, Z], [X, -Z], [-X, -Z], [-X, Z]];
      return ring.map(p => [x + p[0], y, z + p[1]]);
    });
    skin(o, rings);
    return lid ? fan(o, rings[rings.length - 1]) : o;
  };
  // Round or square pipe through a list of points. radii is one number or one per point.
  const tube = (o, path, radii, n = 4, phase = Math.PI / 4) => skin(o, path.map((p, i) => {
    const r = radii.length ? radii[i] : radii;
    if (!r) return [p];
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const t = WG.V.norm(WG.V.sub(b, a)), u = WG.V.norm(WG.V.cross(Math.abs(t[1]) > .9 ? [0, 0, 1] : [0, 1, 0], t)), v = WG.V.cross(t, u);
    return loop(n, phase, c => p.map((q, k) => q + r * (Math.cos(c) * u[k] + Math.sin(c) * v[k])));
  }));
  // Flat drawing that faces +Z, its corners counter-clockwise, and the same with thickness.
  const face = (o, pts, z) => fan(o, pts.map(p => [p[0], p[1], z]));
  const slab = (o, pts, z0, z1, back = false) => {
    skin(o, [pts.map(p => [p[0], p[1], z0]), pts.map(p => [p[0], p[1], z1])]);
    if (back) fan(o, pts.map(p => [p[0], p[1], z0]).reverse());
    return face(o, pts, z1);
  };
  const oval = (x, y, rx, ry, n = 8, phase = TAU / 16) => loop(n, phase, t => [x + Math.cos(t) * rx, y + Math.sin(t) * ry]);
  const rect = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
  // Upper half of an oval, for sleepy lids. cut is how far down it reaches, -1 to 1.
  const lid = (x, y, rx, ry, cut = 0) => { const a = Math.asin(cut); return Array.from({length:6}, (_, i) => a + i / 5 * (Math.PI - 2 * a)).map(t => [x + Math.cos(t) * rx, y + Math.sin(t) * ry]); };
  const flip = pts => pts.map(p => [-p[0], ...p.slice(1)]).reverse();

  // One tall curling lick of fire and two small ones. The hot color climbs
  // from the foot in points. h is the full height.
  const flame = (o, y, h, main, hot, joint) => {
    o.bone(joint, 0, y, 0);
    const at = (r, k, dx, dz) => loop(4, .4, t => [dx + Math.sin(t) * r, y + h * k, dz + Math.cos(t) * r]);
    const foot = at(.32, 0, 0, 0), belly = at(.5, .16, .02, 0), neck = at(.28, .5, -.15, .05), tip = [.16, y + h, 0];
    skin(ink(o, hot, .7), [foot, belly]);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      ink(o, hot, .7).tri(belly[j], belly[k], neck[k]);
      ink(o, main, .6).tri(belly[j], neck[k], neck[j]).tri(neck[j], neck[k], tip);
    }
    for (const [x, z, q, out, phase] of [[.3, .2, .62, .1, .9], [-.3, -.16, .46, -.1, .1]]) {
      turn(ink(o, hot, .7), x, y, z, [[.16, 0], [.24, h * .13, out]], 3, phase);
      turn(ink(o, main, .6), x, y, z, [[.24, h * .13, out], [0, h * q, out * .5]], 3, phase);
    }
    return o.bone(60);
  };
  // Whirlpool seen from above. bands are [share, color, glow, reach] for each
  // arm, lift gives the height at a radius from 0 to 1.
  const swirl = (o, R, arms, rows, twist, bands, lift) => {
    const sum = bands.reduce((s, b) => s + b[0], 0), edge = [0];
    bands.forEach(b => edge.push(edge[edge.length - 1] + b[0] / sum));
    const at = (a, e, i) => {
      const k = i / rows, r = k * (i === rows ? bands[e % bands.length][3] : 1), t = (a + edge[e]) / arms * TAU + twist * k;
      return [Math.sin(t) * r * R, lift(k), Math.cos(t) * r * R];
    };
    for (let a = 0; a < arms; a++) bands.forEach(([, color, glow], e) => {
      ink(o, color, glow);
      for (let i = 0; i < rows; i++) {
        o.tri(at(a, e, i), at(a, e, i + 1), at(a, e + 1, i + 1));
        if (i) o.tri(at(a, e, i), at(a, e + 1, i + 1), at(a, e + 1, i));
      }
    });
    return o;
  };

  // ---- Mystics -------------------------------------------------------------

  add('totem', {top:3.3, param:0, portrait:{yaw:.5, pitch:.16, tight:.84}, build(o) {
    o.at().bone(60);
    block(ink(o, P.slate2), 0, 0, [[0, 1.8, 1.65], [.22, 1.55, 1.4]], .25);
    // Bottom face: holding everybody up, and it is heavy.
    block(ink(o, P.plum), 0, 0, [[.2, 1.25, 1.1], [.5, 1.6, 1.36], [1.08, 1.3, 1.16]], .2);
    slab(ink(o, P.bone), rect(0, .5, .86, .27), .5, .74);
    ink(o, P.plum);
    for (const x of [-.22, 0, .22]) face(o, rect(x, .5, .07, .27), .77);
    ink(o, P.gold, .15);
    for (const s of [1, -1]) for (const up of [1, -1]) {
      const bar = [[.16, .86], [.27, .86], [.52, .86 + .17 * up], [.42, .86 + .2 * up]];
      const pts = up > 0 ? bar : [...bar].reverse();
      face(o, s > 0 ? pts : flip(pts), .7);
    }
    // Middle face: has heard it all before.
    block(ink(o, P.gold), 0, 0, [[1.08, 1.14, 1.02], [1.34, 1.38, 1.22], [1.8, 1.2, 1.08]], .18);
    for (const s of [1, -1]) {
      face(ink(o, P.bone), oval(s * .29, 1.53, .21, .17), .63);
      face(ink(o, P.night), rect(s * .29 + .09, 1.48, .12, .15), .65);
      slab(ink(o, P.plum), lid(s * .29, 1.53, .24, .2, 0), .5, .71);
    }
    block(ink(o, P.grape), 0, .66, [[1.24, .3, .3], [1.58, .16, .1]]);
    face(ink(o, P.plum), rect(0, 1.19, .5, .12), .64);
    // Wings far too small to lift this much wood, swept back to show in profile.
    for (const s of [1, -1]) {
      o.at(s * .5, 0, -.1, s * .65).bone(67, s * .58, 1.45, -.1);
      const wing = [[0, 1.26], [.78, 1.1], [1.3, 1.45], [1.5, 2.05], [0, 1.7]], tip = [[.78, 1.1], [1.3, 1.45], [1.5, 2.05], [1, 1.94]];
      const side = pts => s > 0 ? pts : flip(pts);
      slab(ink(o, P.grape), side(wing), -.1, .1, true);
      face(ink(o, P.gold), side(tip), .12);
      fan(o, side(tip).map(p => [...p, -.12]).reverse());
    }
    o.at();
    // Top face: the loud one. It turns to shout at people.
    o.bone(74, 0, 0, 0);
    block(ink(o, P.grape), 0, 0, [[1.8, 1.26, 1.12], [2.08, 1.72, 1.52], [2.72, 1.68, 1.46], [3.04, 1.16, 1.0]], .24);
    for (const [z, h] of [[.3, .24], [-.05, .36], [-.4, .24]]) turn(ink(o, P.gold), 0, 3.0, z, [[.2, 0], [0, h]], 4);
    slab(ink(o, P.gold), oval(0, 2.17, .62, .33), .6, .9);
    face(ink(o, 0xff5fd2, .8), oval(0, 2.17, .47, .22), .93);
    ink(o, P.bone);
    for (const s of [1, -1]) face(o, [[s * .2 - .09, 2.37], [s * .2, 2.17], [s * .2 + .09, 2.37]], .96);
    for (const s of [1, -1]) {
      const r = s > 0 ? .25 : .19;
      slab(ink(o, P.bone), oval(s * .36, 2.7, r, r), .55, .79);
      face(ink(o, P.night), rect(s * .36 - s * .04, 2.68, .13, .15), .82);
      const brow = [[.1, 2.78], [.68, 2.98], [.64, 3.12], [.08, 2.93]];
      slab(ink(o, P.gold), s > 0 ? brow : flip(brow), .5, .88, true);
      tube(ink(o, P.gold), [[s * .6, 2.75, -.1], [s * 1.06, 2.9, -.1], [s * 1.16, 3.36, -.1]], [.2, .17, 0], 4);
    }
  }});

  // The bowl, the lizard that thinks it owns the bowl, and a small fire.
  const shrine = o => {
    turn(ink(o, P.plum), 0, 0, 0, [[.55, 0], [.8, .5], [.72, 1.1]], 8, TAU / 16);
    turn(ink(o, P.gold), 0, 0, 0, [[.96, 1.06], [.94, 1.32], [.66, 1.3]], 8, TAU / 16);
    turn(ink(o.bone(78), FIRE, .9), 0, 0, 0, [[.68, 1.27], [0, 1.33]], 8, TAU / 16);
    o.bone(60);
    turn(ink(o, FIRE, .5), 0, 1.26, -.14, [[.28, 0], [.36, .18], [.18, .48, -.09], [0, .84, .08]], 4);
    turn(ink(o, SUN, .7), .32, 1.26, .0, [[.2, 0], [0, .5, .06]], 4);
    turn(o, -.32, 1.26, -.02, [[.2, 0], [0, .4, -.06]], 3);
    // Once around the pot, tail first, and up to the rim.
    const body = [-.6, -1.35, -2.25, -3.15, -4.05, -5.0, -5.95], lift = [.14, .2, .27, .36, .56, .86, 1.2], R = 1.0;
    tube(ink(o, SCALE), body.map((t, i) => [Math.sin(t) * R, lift[i], Math.cos(t) * R]), [0, .17, .24, .28, .28, .27, .2], 5, .3);
    ink(o, FIRE, .5);
    for (const i of [2, 3, 4, 5]) turn(o, Math.sin(body[i]) * 1.06, lift[i] + .2, Math.cos(body[i]) * 1.06, [[.15, 0], [0, .27]], 3, body[i]);
    block(ink(o, SCALE), 0, .92, [[1.12, .84, .62], [1.38, 1.16, .8], [1.62, .84, .6]], .14);
    for (const s of [1, -1]) {
      block(ink(o, SCALE), s * .3, .9, [[1.5, .44, .42], [2.04, .36, .34]]);
      // Lids half down, pupils sideways: terribly pleased with itself.
      face(ink(o, SUN, .5), rect(s * .3, 1.79, .33, .32), 1.11);
      face(ink(o, P.night), rect(s * .3 + .07, 1.75, .13, .24), 1.125);
      const lids = [[.08, 1.82], [.53, 1.76], [.49, 2.04], [.11, 2.04]];
      face(ink(o, LID), s > 0 ? lids : flip(lids), 1.14);
      block(ink(o, SCALE), s * .76, .62, [[1.1, .32, .34], [1.45, .24, .26]]);
    }
    fan(ink(o, P.night), [[0, 1.22, 1.3], [.4, 1.53, 1.29], [.02, 1.36, 1.35], [-.4, 1.41, 1.335]]);
  };
  add('ember', {top:2, portrait:{yaw:.45, pitch:.35, tight:.84}, build(o) { shrine(o.at().bone(60)); }});

  const rune = (o, joint) => {
    turn(ink(o, P.slate2), 0, 0, 0, [[.55, 0], [.48, .12], [0, .12]], 6);
    ink(o, VIOLET, .9);
    for (const t of [.5, 2.07, 3.64, 5.21]) { const p = (a, r) => [Math.sin(t + a) * r, .15, Math.cos(t + a) * r]; o.tri(p(-2, .2), p(2, .2), p(0, .47)); }
    return flame(o, .12, 2.48, P.grape, FIRE, joint);
  };
  add('ember-vent', {top:2.6, param:1, build(o) { rune(o.at().bone(60), 73); }});

  const gem = (o, x, y, z, r, h, n) => turn(o, x, y, z, [[0, -h], [r, h * .15], [0, h]], n);
  add('obelisk', {top:6.2, portrait:{yaw:.5, pitch:.12, tight:.98}, build(o) {
    o.at().bone(60);
    block(ink(o, P.slate2), 0, 0, [[0, 2.3, 2.3], [.34, 2.1, 2.1]], .4);
    ink(o, VIOLET, .5);
    turn(o, -1.0, .2, .62, [[.24, 0], [0, .95, -.16]], 5);
    turn(o, -.66, .2, .98, [[.17, 0], [0, .55, -.05]], 5);
    turn(o, 1.0, .2, -.7, [[.22, 0], [0, .8, .14]], 5);
    // Nodding off, so it leans forward and a little to the side.
    const lean = (yaw = 0) => { const c = Math.cos(yaw), d = Math.sin(yaw); return o.at(.08, .2, -.2, yaw, 1, .09 * c - .04 * d, .04 * c + .09 * d); };
    lean();
    block(ink(o, P.plum), 0, 0, [[0, 1.6, 1.6], [4.1, 1.16, 1.16]], .22, false);
    for (const [y, w] of [[.34, 1.74], [1.3, 1.62], [3.92, 1.36]]) block(ink(o, P.gold), 0, 0, [[y, w, w], [y + .26, w - .03, w - .03], [y + .26, w - .3, w - .3]], .22, false);
    turn(ink(o, P.grape, .6), 0, 0, 0, [[.7, 4.16], [0, 4.8]], 8, TAU / 16);
    // One big eye with the lid nearly down.
    slab(ink(o, P.gold), oval(0, 2.72, .78, .56, 10), .4, .72);
    slab(ink(o, P.bone), oval(0, 2.7, .63, .42, 10), .72, .78);
    face(ink(o, P.grape, .6), oval(.04, 2.52, .27, .24), .82);
    face(ink(o, P.night), rect(.04, 2.5, .15, .22), .85);
    slab(ink(o, P.grape), lid(0, 2.74, .82, .6, -.05), .5, .93);
    // It snores in runes.
    ink(o, P.spark, .8).bone(78);
    for (const turned of [1, 2, 3]) {
      lean(turned * Math.PI / 2);
      for (const [x, y, s] of [[-.08, 2.05, .42], [.08, 2.85, .6]]) {
        const z = .83 - y * .053, a = s / 2, b = s * .24;
        face(o, rect(x, y + a, s, b), z); face(o, rect(x, y - a, s, b), z);
        face(o, [[x - a, y - a], [x - a + b * 1.5, y - a], [x + a, y + a], [x + a - b * 1.5, y + a]], z);
      }
    }
    o.at().bone(68, -.12, 5.6, .26);
    gem(ink(o, VIOLET, .8), -.12, 5.6, .26, .5, .62, 6);
    o.bone(69, -.12, 5.35, .26);
    ink(o, P.gold, .3);
    gem(o, .7, 5.4, .26, .17, .28, 4); gem(o, -.94, 5.2, .26, .17, .28, 4);
    o.bone(60);
  }});

  const VORTEX = [[.34, P.night, 0, .99], [.26, P.plum, .15, .95], [.26, P.grape, .35, .96], [.14, P.lilac, .7, 1]];
  // A stone mouth that swallows whatever comes up its tongue.
  const maw = o => {
    const Z = -.35;
    turn(ink(o, P.stone), 0, 0, Z, [[1.5, 0], [1.32, .75], [1.55, 1.1]], 10, TAU / 20);
    turn(ink(o, P.gold), 0, 0, Z, [[1.55, 1.08], [1.55, 1.32], [1.12, 1.32]], 10, TAU / 20);
    turn(ink(o, P.night), 0, 0, Z, [[1.12, 1.32], [1.1, .9]], 10, TAU / 20);
    // The upper jaw rises behind the rim, highest in the middle.
    const from = TAU * .24, span = TAU * .52, cols = 8;
    const lip = (k, row) => {
      const t = from + span * k, e = Math.pow(Math.sin(Math.PI * k), .55), [r, h] = row;
      return [Math.sin(t) * r, 1.3 + h * e, Z + Math.cos(t) * r];
    };
    const shell = [[1.52, 0], [1.72, .75], [1.3, 1.5], [1.08, 1.3], [1.2, 0]];
    for (let i = 0; i < cols; i++) for (let j = 0; j < 4; j++) {
      ink(o, j < 2 ? P.stone : j < 3 ? P.gold : P.plum);
      o.quad(lip(i / cols, shell[j]), lip((i + 1) / cols, shell[j]), lip((i + 1) / cols, shell[j + 1]), lip(i / cols, shell[j + 1]));
    }
    ink(o, P.bone);
    for (const k of [.2, .4, .6, .8]) { const p = lip(k, [1.16, 1.36]); turn(o, p[0], p[1], p[2], [[0, -.5], [.19, 0]], 4); }
    for (const t of [-1.25, -.62, .62, 1.25]) turn(o, Math.sin(t) * 1.34, 1.3, Z + Math.cos(t) * 1.34, [[.22, 0], [0, .5]], 4);
    // Eyes that do not agree on where lunch is.
    for (const [x, yaw, pitch] of [[.46, .3, -.5], [-.46, -.85, .1]]) {
      turn(ink(o, P.bone), x, 2.82, Z - .98, [[.26, -.26], [.38, .05], [.24, .32], [0, .38]], 6);
      o.at(x, 2.87, Z - .98, yaw, 1, pitch);
      spin(ink(o, P.night), 0, 0, 0, [[.2, .3], [0, .47]], 6);
      o.at();
    }
    o.bone(64, 0, 0, Z);
    o.at(0, 0, Z);
    swirl(o, 1.14, 3, 3, -2.2, VORTEX.map(b => [b[0], b[1], b[2], 1]), k => .78 + .3 * k);
    o.at().bone(60);
    // Steps, with a tongue for a carpet.
    const steps = [[1.0, 1.42], [.66, 1.74], [.32, 2.06]];
    ink(o, P.slate2);
    for (const [y, z] of steps) {
      const low = [[-.62, 0, .8], [-.62, 0, z], [.62, 0, z], [.62, 0, .8]], top = low.map(q => [q[0], y, q[2]]);
      for (let i = 0; i < 3; i++) o.quad(low[i], low[i + 1], top[i + 1], top[i]);
      fan(o, top);
    }
    const path = [[1.05, .5], [1.4, .78], [1.4, 1.18]];
    steps.forEach(([y, z], i) => path.push([y + .06, (i ? steps[i - 1][1] : 1.14) + .06], [y + .06, z + .06]));
    path.push([.08, 2.14], [.1, 2.5]);
    ink(o, PINK);
    for (let i = 1; i < path.length; i++) { const [a, b] = path[i - 1], [c, d] = path[i]; o.quad([-.44, c, d], [.44, c, d], [.44, a, b], [-.44, a, b]); }
    fan(o, [[-.44, .1, 2.5], [-.24, .2, 2.76], [.24, .2, 2.76], [.44, .1, 2.5]]);
  };
  add('void', {top:3.2, portrait:{yaw:.5, pitch:.35, tight:.84}, build(o) { maw(o.at().bone(60)); }});
  add('void-well', {top:.5, portrait:{yaw:.5, pitch:.9, tight:.84}, build(o) {
    o.at().bone(64, 0, 0, 0);
    swirl(o, 4.6, 5, 5, 2.3, VORTEX, k => .1 + .4 * Math.sin(Math.PI * Math.min(1, k * 1.02)));
    o.bone(60);
  }});

  // ---- Humans --------------------------------------------------------------

  add('sentry', {top:2.4, param:0, portrait:{yaw:.55, pitch:.2, tight:.84}, build(o) {
    o.at().bone(60);
    for (const t of [0, TAU / 3, TAU / 3 * 2]) {
      const x = Math.sin(t), z = Math.cos(t);
      tube(ink(o, P.slate), [[x * .12, .85, z * .12], [x * .72, .12, z * .72]], [.17, .14]);
      block(ink(o, P.orange), x * .8, z * .8, [[0, .42, .42], [.2, .3, .3]]);
    }
    turn(ink(o, P.slate), 0, 0, 0, [[.3, .62], [.44, .8], [.4, .98]], 8);
    o.bone(74, 0, 0, 0);
    turn(ink(o, P.cream), 0, 0, 0, [[.36, .92], [.64, 1.12], [.74, 1.5], [.7, 1.95]], 10, TAU / 20);
    spin(ink(o, P.slate), 0, 1.64, .5, [[.43, 0], [.43, .24], [.3, .24]], 10);
    spin(ink(o, P.cyan, .8), 0, 1.64, .5, [[.32, .2], [.22, .32], [0, .36]], 10);
    face(ink(o, P.white, .6), oval(.13, 1.77, .08, .08, 4), .86);
    // Cap, with the peak flipped up so the eye can see.
    turn(ink(o, P.orange), 0, 0, 0, [[.78, 1.95], [.72, 2.12], [.45, 2.35], [0, 2.42]], 10, TAU / 20);
    const peak = y => [[-.58, y, .45], [-.5, y + .09, .9], [-.22, y + .13, 1.08], [.22, y + .13, 1.08], [.5, y + .09, .9], [.58, y, .45]];
    skin(o, [peak(2.0), peak(2.13)]); fan(o, peak(2.13)); fan(o, peak(2.0).reverse());
    for (const s of [1, -1]) { o.at(0, 0, 0, s * Math.PI / 2); spin(ink(o, P.orange), 0, 1.45, .6, [[.26, 0], [.22, .22], [0, .22]], 6); }
    o.at();
    block(ink(o, P.slate), 0, -.72, [[1.05, .8, .5], [1.8, .66, .4]]);
    // Six chubby barrels in one bundle.
    o.bone(75, 0, 0, 0);
    const bundle = (k, z) => Array.from({length:12}, (_, i) => { const r = (i % 2 ? .22 : .33) * k, t = i / 12 * TAU; return [Math.cos(t) * r, 1.1 + Math.sin(t) * r, z]; });
    skin(ink(o, P.slate), [bundle(1, .4), bundle(1, 1.3)]);
    skin(ink(o, P.orange), [bundle(1.16, 1.18), bundle(1.16, 1.5)]);
    const end = bundle(1.16, 1.5);
    fan(o, end.filter((_, i) => i % 2));
    for (let i = 0; i < 12; i += 2) o.tri(end[(i + 11) % 12], end[i], end[i + 1]);
    ink(o, P.navy);
    for (let i = 0; i < 6; i++) face(o, oval(Math.cos(i / 6 * TAU) * .24, 1.1 + Math.sin(i / 6 * TAU) * .24, .1, .1, 4), 1.53);
    o.bone(60);
  }});

  // Sunglasses and a pleased smile for a sun of radius r.
  const shades = (o, x, y, r, z) => {
    ink(o, P.navy);
    const lens = [[.06, -.3], [.5, -.34], [.86, .22], [.02, .22]];
    for (const g of [lens, flip(lens)]) face(o, g.map(p => [x + p[0] * r, y + p[1] * r]), z);
    face(o, [[-.34, -.5], [0, -.72], [.5, -.42], [0, -.56]].map(p => [x + p[0] * r, y + p[1] * r]), z);
  };
  // Flat flame drawing for signs, 7 triangles.
  const badge = (o, x, y, s, z) => {
    const put = p => [x + p[0] * s, y + p[1] * s];
    face(ink(o, P.navy), [[0, -.44], [.29, -.34], [.37, -.04], [.22, .2], [.12, .66], [-.14, .24], [-.35, -.02], [-.29, -.34]].map(put), z);
    return face(ink(o, SUN), [[-.16, -.32], [.16, -.32], [.03, .14]].map(put), z + .02);
  };
  const tanks = (o, k = 1) => {
    o.at(0, 0, 0, 0, k);
    block(ink(o, P.slate), 0, -.1, [[0, 2.36, 1.5], [.16, 2.24, 1.38]]);
    for (const s of [1, -1]) {
      const x = s * .57, z = -.15;
      turn(ink(o, P.orange), x, 0, z, [[.52, .14], [.56, .6]], 8, TAU / 16);
      turn(ink(o, P.cream), x, 0, z, [[.56, .6], [.56, 1.02]], 8, TAU / 16);
      turn(ink(o, P.orange), x, 0, z, [[.56, 1.02], [.5, 1.3], [0, 1.52]], 8, TAU / 16);
      tube(ink(o, P.slate), [[x * .8, .45, .3], [x * .8, .4, .8], [x * .65, .14, 1.15]], .12);
      face(ink(o, FIRE, .6), rect(x * .65, .15, .2, .2), 1.18);
    }
    tube(ink(o, P.slate), [[-.57, 1.25, -.2], [0, 1.36, -.2], [.57, 1.25, -.2]], .15);
    // Valve wheel between the tanks.
    tube(ink(o, P.slate), [[0, .72, .1], [0, .72, .6]], .1);
    spin(ink(o, P.red), 0, .72, 0, [[.4, .48], [.4, .64], [.24, .64], [.24, .48]], 6);
    face(o, rect(0, .72, .56, .13), .62); face(o, rect(0, .72, .13, .5), .62);
    // The gauge looks toward the camera, and its needle has left the friendly part.
    o.at(0, 1.62 * k, -.1 * k, .75, k, -.2);
    spin(ink(o, P.slate), 0, 0, 0, [[.4, -.12], [.5, .16], [.38, .16]], 8, TAU / 16);
    fan(o, oval(0, 0, .4, .4).map(p => [...p, -.12]).reverse());
    face(ink(o, P.cream), oval(0, 0, .41, .41), .17);
    face(ink(o, P.red, .2), [[0, 0], [.38, -.06], [.34, .2], [.14, .37]], .2);
    face(ink(o, P.navy), [[-.13, -.12], [-.03, -.16], [.3, .2], [-.15, -.02]], .23);
    o.at(.95 * k, 0, .84 * k, .7, k, -.12);
    tube(ink(o, P.slate), [[0, .03, -.08], [0, .5, -.08]], .09);
    slab(ink(o, SUN), [[-.5, .28], [.5, .28], [0, 1.18]], -.07, .07, true);
    badge(o, 0, .58, .6, .1);
    o.at();
  };
  add('flame', {top:2, portrait:{yaw:.45, pitch:.25, tight:.84}, build(o) { tanks(o.at().bone(60)); }});

  const grate = (o, joint) => {
    block(ink(o, P.orange), 0, 0, [[0, 1.1, 1.1], [.12, 1.02, 1.02]]);
    const flat = (x0, x1, z, w, y) => o.quad([x0, y, z + w], [x1, y, z + w], [x1, y, z - w], [x0, y, z - w]);
    flat(-.36, .36, 0, .36, .14, ink(o, P.navy));
    ink(o, P.steel);
    for (const z of [-.22, 0, .22]) flat(-.36, .36, z, .06, .155);
    ink(o, P.slate);
    for (const x of [-.51, .51]) for (const z of [-.51, .51]) { const a = [x, .135, z * .2], b = [x * .2, .135, z]; x * z > 0 ? o.tri([x, .135, z], a, b) : o.tri([x, .135, z], b, a); }
    return flame(o, .12, 2.68, FIRE, SUN, joint);
  };
  add('flame-vent', {top:2.8, param:1, build(o) { grate(o.at().bone(60), 73); }});

  // Half a gate. Lamps on the inner side, and a cartoon stare across the lane.
  const pylon = (o, x) => {
    const s = Math.sign(x);
    o.at(x, 0, 0);
    block(ink(o, P.slate), 0, 0, [[0, 1.64, 1.56], [.3, 1.44, 1.36]], .2);
    [P.cream, P.orange, P.cream, P.orange, P.cream].forEach((color, i) => {
      const w = k => 1.24 - k * .045, y = k => .3 + k * .54;
      block(ink(o, color), 0, 0, [[y(i), w(i), w(i)], [y(i + 1), w(i + 1), w(i + 1)]], 0, false);
    });
    block(ink(o, P.orange), 0, 0, [[2.95, 1.34, 1.34], [3.2, 1.3, 1.3], [3.6, .7, .7]], .24);
    for (const e of [.26, -.26]) {
      face(ink(o, P.white), oval(e, 2.52, .23, .29, 6, 0), .59);
      face(ink(o, P.navy), rect(e - s * .1, 2.48, .17, .26), .63);
    }
    o.at(x, 0, 0, -s * Math.PI / 2);
    slab(ink(o, P.slate), rect(0, 1.72, .56, 3.1), .4, .68);
    for (const y of RAILS) skin(ink(o, HOT, 1.2), [rect(0, y, .42, .42).map(p => [...p, .64]), rect(0, y, .28, .28).map(p => [...p, .86])]), face(o, rect(0, y, .28, .28), .86);
    o.at();
  };
  const RAILS = [.35, 1.27, 2.18, 3.1];
  const gate = (o, x, ahead = 0) => {
    pylon(o, -x); pylon(o, x);
    o.at(0, 0, ahead);
    block(ink(o, P.slate), 0, 0, [[0, 1.2, 1.1], [.16, 1.1, 1.0]]);
    block(ink(o, P.cream), 0, 0, [[.16, .9, .8], [.8, .8, .7]]);
    // The button nobody should press.
    turn(ink(o, P.orange), 0, 0, 0, [[.4, .8], [.36, .92], [0, .92]], 8);
    turn(ink(o, P.red, .5), 0, 0, 0, [[.27, .9], [.31, 1.06], [.2, 1.2], [0, 1.24]], 8);
    ink(o, P.orange);
    for (const k of [-.27, 0, .27]) face(o, [[k - .12, .26], [k, .26], [k + .12, .62], [k, .62]], .42);
  };
  const lattice = (o, x, cells) => {
    ink(o, HOT, 2);
    const bar = (a, b) => tube(o, [[...a, 0], [...b, 0]], .092), low = RAILS[0], high = RAILS[3], w = 2 * x / cells;
    for (const y of RAILS) bar([-x, y], [x, y]);
    for (let i = 0; i < cells; i++) { const l = -x + i * w; bar([l, low], [l + w, high]); bar([l, high], [l + w, low]); }
  };
  add('grid', {top:3.6, portrait:{yaw:.3, pitch:.3, tight:.84}, build(o) { gate(o.at().bone(60), 6.6); }});
  add('grid-beam', {top:3.1, build(o) { lattice(o.at().bone(60), 6.4, 6); }});

  add('lance', {top:8.5, param:0, portrait:{yaw:.45, pitch:.12, tight:.98}, build(o) {
    o.at().bone(60);
    block(ink(o, P.cream), 0, 0, [[0, 2.6, 2.6], [1.3, 2.3, 2.3]], .35, false);
    block(ink(o, P.orange), 0, 0, [[1.25, 2.5, 2.5], [1.5, 2.3, 2.3]], .35);
    // The mascot, painted on two sides by the crew.
    for (const yaw of [0, Math.PI / 2]) {
      o.at(0, 0, 0, yaw);
      for (let i = 0; i < 8; i++) {
        const t = i / 8 * TAU, p = (a, r) => [Math.cos(t + a) * r, .68 + Math.sin(t + a) * r];
        face(ink(o, P.orange), [p(-.24, .44), p(0, .66), p(.24, .44)], 1.27);
      }
      face(ink(o, SUN, .3), oval(0, .68, .44, .44), 1.3);
      shades(o, 0, .76, .44, 1.33);
    }
    o.at();
    // Lattice tower.
    const half = y => 1.05 - y * .115, tiers = [1.45, 2.65, 3.85, 5.0];
    ink(o, P.slate);
    for (const a of [1, -1]) for (const b of [1, -1]) tube(o, [[a * half(1.4), 1.4, b * half(1.4)], [a * half(5.1), 5.1, b * half(5.1)]], .15);
    for (let side = 0; side < 4; side++) {
      const c = Math.cos(side * TAU / 4), d = Math.sin(side * TAU / 4), at = (u, y) => { const h = half(y); return [c * u * h + d * h, y, c * h - d * u * h]; };
      for (let i = 0; i < 3; i++) {
        const u = (i + side) % 2 ? 1 : -1;
        tube(ink(o, P.slate), [at(u, tiers[i]), at(-u, tiers[i + 1])], .1, 3);
        if (i) tube(ink(o, P.orange), [at(-1, tiers[i]), at(1, tiers[i])], .11, 3);
      }
    }
    block(ink(o, P.slate), 0, 0, [[4.95, 1.15, 1.15], [5.2, 1.4, 1.4]], .25);
    // Everything above the turntable follows the aim.
    o.bone(74, 0, 0, 0);
    turn(ink(o, P.orange), 0, 0, 0, [[.52, 5.19], [.42, 5.45]], 8);
    tube(ink(o, P.slate), [[0, 5.4, 0], [0, 6.1, 0]], .26);
    block(ink(o, P.orange), 0, -.06, [[5.9, .8, .76], [6.75, .66, .6]]);
    o.at(0, 6.4, .42, 0, 1.2, -.28);
    spin(ink(o, P.slate), 0, 0, 0, [[0, -.22], [.9, -.08], [1.6, .12]], 14);
    spin(ink(o, P.orange), 0, 0, 0, [[1.6, .1], [1.7, .5], [1.42, .46]], 14);
    spin(ink(o, MIRROR, .1, .8), 0, 0, 0, [[1.42, .46], [.8, .14], [0, .06]], 14);
    ink(o, P.slate);
    for (const t of [1, 3, 5, 7].map(i => i * TAU / 8)) tube(o, [[Math.cos(t) * 1.5, Math.sin(t) * 1.5, .4], [Math.cos(t) * .3, Math.sin(t) * .3, 1.1]], .08, 3);
    spin(ink(o, SUN, 1), 0, 0, 1.1, [[0, -.3], [.58, 0], [.52, .24]], 10);
    face(o, oval(0, 0, .52, .52, 10, 0), 1.34);
    shades(o, 0, .1, .55, 1.37);
    o.at().bone(60);
  }});

  // ---- Shop pictures: a whole hazard at a glance ---------------------------

  const ring = (o, draw, spots) => { for (const [x, z, k] of spots) { o.at(x, 0, z, 0, k); draw(o, 60); } o.at(); };
  add('icon-flame', {top:3, portrait:{yaw:.3, pitch:.4, tight:.76}, build(o) {
    tanks(o.bone(60), 1.35);
    ring(o, grate, [[-2.05, -.5, 1], [2.05, -.5, 1], [-1.75, 1.15, .72], [1.95, 1.1, .72], [.1, 2.2, .45]]);
  }});
  add('icon-ember', {top:3, portrait:{yaw:.3, pitch:.4, tight:.76}, build(o) {
    shrine(o.at(0, 0, 0, 0, 1.3).bone(60));
    ring(o, rune, [[-1.6, -1.2, 1], [1.5, -1.3, 1], [-1.85, .75, .7], [1.95, .7, .7], [.1, 2.15, .45]]);
  }});
  add('icon-grid', {top:3.6, portrait:{yaw:.35, pitch:.25, tight:.86}, build(o) {
    o.at().bone(60); gate(o, 2.6, 1.7); lattice(o.at(), 1.85, 3);
  }});
  add('icon-void', {top:3.2, portrait:{yaw:.62, pitch:.45, tight:.74}, build(o) {
    maw(o.at().bone(60));
    o.at(0, 0, 4.1).bone(64, 0, 0, 4.1);
    swirl(o, 1.9, 4, 4, 2.2, VORTEX, k => .1 + .3 * Math.sin(Math.PI * k));
    o.at().bone(60);
  }});
})((globalThis.WG = globalThis.WG || {}));
