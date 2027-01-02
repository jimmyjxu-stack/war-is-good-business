// Rift War headquarters, camps and the piles of money beside them.
// The two headquarters follow the castle rules in shaders.js: bone 9 pieces
// topple around (x, z), flags use bone 4, the gate door 15 and rubble 16.
((WG) => {
  'use strict';
  const {add, PAL:P, shape:S} = WG.RiftArt, PI = Math.PI, {sin, cos, hypot} = Math, both = [-1, 1];
  const DUSK = 0x4a2a8c, LAVENDER = 0x9488bd, COIN = 0xffc21f, EDGE = 0xd98a10, HAT = 0x9a5cff, ROOF = 0x7438dd, WOOD = 0x8f5a38, GLASS = 0xffc247;

  // ---- shape helpers ----
  // Skins a list of rings, bottom to top. A ring with one point is a tip.
  // cap: 1 closes the top, 2 the bottom, 3 both.
  const loft = (o, rings, cap = 1) => {
    for (let i = 0; i + 1 < rings.length; i++) {
      const a = rings[i], b = rings[i + 1], n = Math.max(a.length, b.length);
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        if (a[1]) o.tri(a[k], a[j], b[1] ? b[j] : b[0]);
        if (b[1]) o.tri(a[1] ? a[k] : a[0], b[j], b[k]);
      }
    }
    const t = rings[rings.length - 1], f = rings[0];
    if (cap & 1) for (let k = 1; k + 1 < t.length; k++) o.tri(t[0], t[k], t[k + 1]);
    if (cap & 2) for (let k = 1; k + 1 < f.length; k++) o.tri(f[0], f[k + 1], f[k]);
    return o;
  };
  const circle = (x, y, z, r, n, twist = 0) => r ? Array.from({length:n}, (_, k) => [x + sin(twist + k / n * 2 * PI) * r, y, z + cos(twist + k / n * 2 * PI) * r]) : [[x, y, z]];
  // Turned shape from [radius, height] pairs.
  const turn = (o, x, y, z, prof, n = 8, cap = 1, twist = 0) => loft(o, prof.map(([r, h]) => circle(x, y + h, z, r, n, twist)), cap);
  // Tube along a bent line in the local YZ plane. pts are [z, y, radius].
  const tube = (pts, n) => pts.map(([z, y, r], i) => {
    if (!r) return [[0, y, z]];
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), tz = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
    return Array.from({length:n}, (_, k) => { const s = sin(k / n * 2 * PI) * r, c = cos(k / n * 2 * PI) * r; return [s, y - c * tz, z + c * ty]; });
  });
  const bend = (o, pts, n = 9, cap = 0) => loft(o, tube(pts, n), cap);
  // Toy block: a box with cut corners and a beveled top. 38 triangles.
  const block = (o, x, y, z, w, h, d, c = .3) => {
    const ring = (a, b, t) => [[a - c, b], [a, b - c], [a, c - b], [a - c, -b], [c - a, -b], [-a, c - b], [-a, b - c], [c - a, b]].map(([p, q]) => [x + p, t, z + q]);
    return loft(o, [ring(w / 2, d / 2, y), ring(w / 2, d / 2, y + h - c * .6), ring(w / 2 - c * .6, d / 2 - c * .6, y + h)]);
  };
  // Box without the face you never see: the back (-Z) of a plate, or the floor of a lump.
  const plate = (o, x, y, w, h, d, lean = 0) => {
    const a = w / 2, q = [[-a, 0], [a, 0], [a + lean, h], [lean - a, h]].map(([i, j]) => [x + i, y + j]);
    for (let k = 0; k < 4; k++) { const m = q[k], n = q[(k + 1) % 4]; o.quad([m[0], m[1], 0], [n[0], n[1], 0], [n[0], n[1], d], [m[0], m[1], d]); }
    return o.quad(...q.map(([i, j]) => [i, j, d]));
  };
  const lump = (o, x, y, z, w, h, d, k = 1, l = k) => {
    const r = (a, b, t) => [[a, b], [a, -b], [-a, -b], [-a, b]].map(([p, q]) => [x + p, t, z + q]);
    return loft(o, [r(w / 2, d / 2, y), r(w / 2 * k, d / 2 * l, y + h)]);
  };
  // Five-pointed star, flat on y with a raised middle.
  const star = (o, x, y, z, r, h) => loft(o, [Array.from({length:10}, (_, k) => { const q = k % 2 ? r * .46 : r, a = k * PI / 5 + PI; return [x + sin(a) * q, y, z + cos(a) * q]; }), [[x, y + h, z]]], 0);
  const gem = (o, x, y, z, r, h = r) => turn(o, x, y, z, [[0, -h], [r, 0], [0, h]], 4);
  // Draws a part inside the transform that is already set.
  const nest = (o, place, draw) => { const T = o.T; o.at(...place); const L = o.T; o.T = p => T(L(p)); draw(); o.T = T; return o; };
  // Moves everything drawn next by z along the local axis.
  const nudge = (o, z) => { const T = o.T; o.T = ([p, q, r]) => T([p, q, r + z]); return o; };
  // Aims local +Y outward along yaw, so a turned shape becomes a round window.
  const out = (o, x, y, z, yaw, tilt = 0) => o.at(x, y, z, yaw, 1, PI / 2 - tilt);
  const porthole = (o, r, d, frame, glass, glow = .9, n = 8) => {
    turn(o.col(frame).mat(0, .2), 0, 0, 0, [[r * 1.12, -.25], [r, d], [r * .74, d * .7]], n, 0);
    turn(o.col(glass).mat(glow), 0, 0, 0, [[r * .74, d * .7]], n);
    return o.mat();
  };
  // Waving pennant from the pole at z, drawn on both sides. Bone 4 only. It
  // streams along +Z and sideways by lean, to face the camera in the game, and
  // slides down its pole just before the tower goes.
  const pennant = (o, x, y, z, len, h, delay, color, lean, tip = 0) => {
    o.at().bone(4, z, Math.max(0, delay - .14)).col(color);
    for (let k = 0; k < 4; k++) {
      const s = t => h * (1 - t * (1 - tip)) / 2, a = k / 4, b = (k + 1) / 4, q = t => [x + len * lean * t, z + len * t], [u, v] = q(a), [i, j] = q(b), p = [[u, y - s(a), v], [i, y - s(b), j], [i, y + s(b), j], [u, y + s(a), v]];
      if (tip || k < 3) o.quad(p[0], p[3], p[2], p[1]).quad(p[0], p[1], p[2], p[3]);
      else o.tri(p[0], p[3], p[2]).tri(p[0], p[1], p[3]);
    }
    return o;
  };
  // A falling piece centered on x, z. Pieces near the gate go first, and tall
  // ones add 10 so they sink all the way.
  const falls = rnd => (o, x, z, tall = 0) => o.mat().bone(9, x, z, (tall ? 10 : 0) + .08 + (6 - x) * .043 + rnd() * .1);
  const rubble = (o, rnd, colors, count) => {
    for (let i = 0; i < count; i++) {
      const x = rnd.range(-6.2, 6.4), z = rnd.range(-8.5, 8.5);
      o.mat().bone(16, x, z, rnd() * 1.16).at(x, -.17, z, rnd() * 6, rnd.range(.62, 1.3), rnd.range(-.5, .5)).col(rnd.pick(colors));
      lump(o, 0, 0, 0, rnd.range(.8, 1.9), rnd.range(.5, 1.3), rnd.range(.7, 1.4), .74);
    }
  };

  // ---- Mystic headquarters: Hollow Keep ----
  // Droopy wizard hat. k is how far the tip falls over, along local +Z.
  const hat = (o, R, H, k, n, band = 0, color = HAT) => {
    turn(o.col(P.plum), 0, 0, 0, [[R * .5, .12], [R, -.34]], n, 0);
    turn(o.col(P.gold).mat(.05, .25), 0, 0, 0, [[R, -.34], [R * .99, -.02]], n, 0);
    const cone = tube([[0, -.02, R * .99], [0, H * .1, R * .7], [k * .08, H * .42, R * .47], [k * .36, H * .76, R * .27], [k * .76, H * .93, R * .16], [k, H * .8, 0]], n);
    if (band) loft(o, [0, band].map(t => cone[1].map((p, i) => p.map((v, a) => (v + (cone[2][i][a] - v) * t) * (a === 1 ? 1 : 1.04)))), 0);
    loft(o.mat().col(color), cone, 0);
    gem(o.col(P.gold).mat(.35, .2), 0, H * .8 - .12, k, .3); o.mat();
  };
  add('keep', {kind:'castle', top:13, portrait:{yaw:.9, pitch:.3, tight:.8}, build(o) {
    const rnd = WG.rng(2126), piece = falls(rnd);
    // Plum walls with gold caps and uneven teeth.
    const wall = (x, z, yaw, w, i) => {
      piece(o, x, z).at(x, 0, z, yaw);
      const h = 2.5 + (i * 7 % 5) * .11;
      lump(o.col(i % 2 ? DUSK : P.plum), 0, -.5, 0, w, h + .5, 1.5, 1, .8);
      lump(o.col(P.gold).mat(.05, .2), 0, h, 0, w + .06, .24, 1.42); o.mat();
      lump(o.col(i % 2 ? P.plum : DUSK), (i % 3 - 1) * .3, h + .24, 0, w * .56, .74 + (i % 2) * .22, 1.02, .84);
      for (const [a, b, c] of [[-.55, .5, .75], [.5, 1.3, .62]]) o.col(P.stone).quad([a - c / 2, b, .73 - b * .03], [a + c / 2, b, .73 - b * .03], [a + c / 2, b + .42, .7 - b * .03], [a - c / 2, b + .42, .7 - b * .03]);
    };
    for (const d of both) for (let i = 0; i < 4; i++) wall(-2.7 + i * 1.72, 7.9 * d, d > 0 ? 0 : PI, 1.7, i + (d > 0));
    for (let i = 0; i < 5; i++) wall(-5.6, -4 + i * 2, -PI / 2, 1.96, i);
    for (const d of both) wall(5.2, 4.35 * d, PI / 2, 1.9, d + 2);

    // Lopsided towers, each with its own hat.
    const tower = (x, z, r, h, lean, yaw, R, H, k, n, flag) => {
      piece(o, x, z, 1).at(x, 0, z, yaw);
      bend(o.col(LAVENDER), [[0, -.5, r * 1.22], [0, .7, r], [lean * .35, h * .5, r * .9], [lean * .7, h * .72, r * .98]], n);
      bend(o.col(P.gold).mat(.05, .2), [[lean * .7, h * .7, r * 1.02], [lean * .78, h * .76, r * 1.3]], n); o.mat();
      bend(o.col(P.plum), [[lean * .78, h * .76, r * 1.31], [lean, h - .16, r * 1.32]], n);
      o.at(x + sin(yaw) * lean, h, z + cos(yaw) * lean, yaw);
      hat(o, R, H, k, n, 0, ROOF);
      if (flag) {
        const px = x + sin(yaw) * lean - .3, pz = z + cos(yaw) * lean, bone = o.b;
        o.at(px, h + H * .45, pz).col(P.gold); turn(o, 0, 0, 0, [[.14, 0], [.12, 3.1]], 5);
        pennant(o, px, h + H * .45 + 2.5, pz + .08, 1.75, 1.15, bone[3] % 10, P.gold, -1.1); o.b = bone;
      }
      return (a, y, s, q = 1.3) => { const l = lean * (q > 1 ? .9 : .5); out(o, x + sin(yaw) * l + sin(a) * r * q, y, z + cos(yaw) * l + cos(a) * r * q, a); porthole(o, s, .2, P.gold, GLASS, .9, 7); };
    };
    // The one nearest the camera is small, so it never covers the face.
    let eye = tower(4.3, 6.7, 1.35, 3.3, .35, .5, 2.15, 3.1, 1.6, 9);
    eye(.25, 2.72, .44); eye(1.4, 2.72, .4);
    eye = tower(3.9, -6.5, 1.5, 7.2, .6, 2.2, 2.5, 4.2, 2, 9, 1);
    eye(1.25, 6.2, .6); eye(.3, 6.2, .55); eye(1.3, 3.4, .5, .95);
    eye = tower(-4.1, 6.3, 1.75, 3.3, -.3, -.9, 2.8, 3.4, 1.7, 8);
    eye(.1, 2.5, .54); eye(1.2, 2.5, .46);
    eye = tower(-3.9, -5.9, 1.7, 8.2, .8, -.6, 2.8, 3.8, 2.2, 8, 1);
    eye(.15, 7.05, .7); eye(1.2, 7.05, .6); eye(.5, 4, .55, .97);

    // The heart of the keep is a hollow stump with a grumpy old face. Ridged
    // bark comes from every second point sitting deeper.
    const cx = 1.3, turnFace = .36, deep = () => o.bone(9, cx, 0, 10.3);
    deep().mat().at(cx, 0, 0).col(WOOD);
    const bark = (y, r, slope = 0) => circle(0, y, 0, r, 16, PI / 16).map(([x, h, z], i) => { const q = i % 2 ? .92 : 1; return [x * q, h + (x * .88 + z * .48) * slope, z * q]; });
    loft(o, [bark(-.5, 4.9), bark(.7, 4.05), bark(2.6, 3.75), bark(5, 3.7), bark(7.5, 3.4, .27)]);
    for (const [a, l] of [[.15, 1.7], [-.9, 1.9], [-2.1, 1.6], [2.95, 1.7]]) {
      o.at(cx + sin(a) * 3.3, 0, cos(a) * 3.3, a); bend(o, [[-.4, 1.9, .7], [.5, .9, .62], [l, .1, .45], [l + .8, -.5, .2]], 6);
    }
    // A glowing knothole on the side that faces the field.
    out(o, cx + .1, 3.3, 3.55, -.1); porthole(o, .95, .35, P.bark, P.ember, .8, 9);
    // Arched mouth, two big teeth, gold braces on the door.
    o.at(5.1, 0, 0, PI / 2).col(P.bark);
    const arch = (r, z) => [[r, -.5], ...Array.from({length:7}, (_, k) => [cos(k * PI / 6) * r, 1.9 + sin(k * PI / 6) * r]), [-r, -.5]].map(([x, y]) => [x, y, z]);
    const inner = arch(1.5, .75), rim = arch(2.25, .7), back = arch(2.5, -.9), hole = arch(1.5, -.35);
    for (let k = 0; k < 8; k++) o.quad(rim[k], rim[k + 1], inner[k + 1], inner[k]).quad(back[k], back[k + 1], rim[k + 1], rim[k]);
    o.col(P.night); for (let k = 0; k < 8; k++) o.quad(inner[k], inner[k + 1], hole[k + 1], hole[k]);
    for (let k = 1; k < 8; k++) o.tri(hole[0], hole[k], hole[k + 1]);
    for (const d of both) lump(o.col(P.bone), d * .46, 2.45, .5, .72, .85, .34, 1);
    o.bone(15).at(5.42, 0, 0, PI / 2).col(0x2c1457).box(0, 0, 0, 3.2, 3.17, .36).col(P.gold).mat(.1, .4);
    for (const d of [-1, 0, 1]) { o.at(5.6, 0, 0, PI / 2); plate(o, d * .95, 0, .26, 3.1, .14); }
    for (const y of [.55, 1.75]) plate(o, 0, y, 2.9, .28, .18);
    // Eyes are round windows under heavy brows. The face glances at the camera
    // and looks up a little, because the game is seen from above.
    deep().mat();
    const on = (a, y, r) => [cx + cos(a) * r, y, sin(a) * r, PI / 2 - a];
    for (const d of both) {
      const a = turnFace + d * .52;
      out(o, ...on(a, 5.75, 3.5), .24); porthole(o, 1.4, .45, P.gold, 0xffd96b, 1.1, 10);
      turn(o.col(P.night), -d * .2, .26, -.05, [[.58, 0], [.5, .2]], 8);
      o.at(...on(turnFace + d * .47, 6.72, 3.72), 1, .1, -d * .34).col(P.bone); block(o, 0, 0, 0, 2.5, .78, .9, .28);
      // Moustache
      o.at(5.95, 4.2, .35 + d * .1, d > 0 ? .1 : PI - .35); bend(o, [[-.2, .1, .3], [.75, .08, .68], [1.7, -.42, .6], [2.45, -.5, .42], [3, .15, 0]], 7);
    }
    o.at(5.66, 4.5, .75).col(0xd99a6a); S.egg(o, 0, .3, 0, .85, .8, 8);
    // The hat that makes the castle a wizard.
    // Pushed back on the head, so the brim clears the eyes.
    o.at(cx - .3, 7.3, -.15, -PI / 2 + .35, 1, .2, .22);
    hat(o, 4.9, 5.7, 4.2, 14, .5);
    o.col(P.gold).mat(.5, .2);
    for (const [a, y, r, s] of [[2.45, 2.4, 2.72, 1], [1.1, 2.5, 2.32, .85], [-2.4, 2.3, 2.72, .9]]) nest(o, [sin(a) * r, y, .25 + cos(a) * r, a, 1, PI / 2 - .5], () => star(o, 0, 0, 0, s, .25));
    o.mat();
    // A bubbling cauldron in the yard.
    piece(o, .9, 5.9).at(.9, 0, 5.9);
    turn(o.col(P.night), 0, 0, 0, [[.75, -.2], [1.25, .7], [1.3, 1.5], [1.05, 2]], 9, 0);
    turn(o.col(P.gold).mat(0, .3), 0, 1.95, 0, [[1.06, 0], [1.34, .14], [1.3, .36], [.98, .3]], 9, 0);
    turn(o.col(P.sprout).mat(.8), 0, 2.2, 0, [[1, 0]], 9);
    gem(o, .3, 2.45, .2, .42); gem(o, -.4, 2.35, -.2, .3); gem(o, -.1, 3.1, .3, .22); o.mat();
    rubble(o, rnd, [P.plum, DUSK, LAVENDER, WOOD, HAT, P.gold], 66);
  }});

  // ---- Human headquarters: Fort Meridian ----
  // Rubber duck, facing +Z, about 2.9 tall. n sets how round it is.
  const duck = (o, n) => {
    o.col(0xffcf24);
    bend(o, [[-1.75, 1.95, 0], [-1.25, 1.35, .55], [-.45, .95, 1.1], [.5, .9, 1.08], [1.1, 1.05, .62], [1.3, 1.1, 0]], n);
    turn(o, 0, 1.45, .55, [[.62, 0], [.92, .42], [.9, 1], [.55, 1.42]], n);
    bend(o.col(P.orange), [[1.25, 2.2, .46], [1.75, 2.15, .38], [2.1, 2.3, 0]], n > 6 ? 6 : 4);
    for (const d of both) {
      if (n > 6) nest(o, [d * .46, 2.44, 1.3, d * .38, 1, PI / 2 - .12], () => { turn(o.col(P.black), 0, 0, 0, [[.3, -.1], [.25, .08]], 8); o.col(P.white).quad([-.16, .1, -.03], [-.02, .1, -.03], [-.02, .1, -.17], [-.16, .1, -.17]); });
      else gem(o.col(P.black), d * .48, 2.5, 1.24, .27, .32);
      if (n > 6) nest(o, [d * 1, 1, -.1, d * .12], () => bend(o.col(0xf0ae0c), [[-1, .6, 0], [-.5, .15, .45], [.3, 0, .42], [.75, 0, 0]], 5));
    }
    return o;
  };
  // Stencil digits on the local +Z side, size h, sitting on y.
  const digit = (o, c, x, y, h) => {
    const t = h * .24;
    if (c === 7) { plate(o, x, y + h - t, h * .66, t, .1); plate(o, x - h * .08, y, t, h - t, .1, h * .28); }
    if (c === 1) { plate(o, x, y, t, h, .1); plate(o, x - t * .8, y + h * .62, t * .7, t * .7, .1, t * .5); }
    if (c === 4) { plate(o, x + h * .14, y, t, h, .1); plate(o, x, y + h * .24, h * .74, t, .1); plate(o, x - h * .25, y + h * .44, t, h * .56, .1, h * .14); }
    return o;
  };
  // Parabolic dish opening along +Y.
  const dish = (o, r, n) => {
    turn(o.col(P.slate), 0, 0, 0, [[r * .2, -.35], [r * .62, 0], [r, r * .36]], n, 2);
    turn(o.col(P.orange), 0, 0, 0, [[r, r * .36], [r * .9, r * .36]], n, 0);
    turn(o.col(P.cream), 0, 0, 0, [[r * .9, r * .36], [r * .5, r * .1], [0, 0]], n, 0);
    turn(o.col(P.steel), 0, 0, 0, [[r * .1, 0], [r * .05, r * .7]], 4, 0);
    gem(o.col(P.cyan).mat(1.2), 0, r * .78, 0, r * .14); return o.mat();
  };
  add('fort', {kind:'castle', top:13, portrait:{yaw:2.25, pitch:.3, tight:.8}, build(o) {
    const rnd = WG.rng(2027), piece = falls(rnd);
    // Crates and barriers around the yard. Only the outer side is painted.
    const wall = (x, z, yaw, w, i) => {
      piece(o, x, z).at(x, 0, z, yaw);
      const light = i % 2, h = light ? 2.5 : 1.9;
      block(o.col(light ? P.cream : P.slate), 0, -.4, 0, w, h + .4, 1.6, .26);
      if (!light) lump(o.col(P.orange), 0, h - .02, 0, w * .8, .42, .9, .8);
      nudge(o, .8).col(light ? P.orange : P.steel);
      if (light) for (const k of both) plate(o, k * .36 - .18, .35, .34, 1.5, .09, .36); else plate(o, 0, .5, w * .6, .34, .08);
      o.at();
    };
    for (const d of both) for (let i = 0; i < 3; i++) wall(-1.5 + i * 2.05, 7.7 * d, d > 0 ? 0 : PI, 2, i);
    for (let i = 0; i < 4; i++) wall(-5.5, -3.2 + i * 2.1, -PI / 2, 2.05, i);
    for (const d of both) wall(5.2, 4.3 * d, PI / 2, 1.9, 0);

    // Gate under a giant traffic light.
    piece(o, 5.2, 0, 1);
    for (const d of both) { o.at(5.1, 0, 2.5 * d).col(P.slate); block(o, 0, -.5, 0, 1.9, 4, 1.7, .34); }
    o.at(5.1, 0, 0).col(P.cream); block(o, 0, 3.45, 0, 2.2, 1.3, 6.9, .3);
    o.at(6.2, 3.68, 0, PI / 2).col(P.orange); for (let i = -2; i <= 2; i++) plate(o, i * 1.25 - .2, 0, .58, .74, .09, .4);
    o.at(4.6, 0, 0).col(P.night).quad([0, 0, 1.7], [0, 0, -1.7], [0, 3.5, -1.7], [0, 3.5, 1.7]).quad([-.05, 0, -1.7], [-.05, 0, 1.7], [-.05, 3.5, 1.7], [-.05, 3.5, -1.7]);
    o.at(5.1, 4.75, 0, PI / 4).col(P.navy); lump(o, 0, 0, 0, .7, .5, .7); block(o, 0, .4, 0, 1.55, 3.9, 1.55, .3);
    for (const yaw of [PI / 4, 3 * PI / 4]) [[P.red, .5], [P.gold, .4], [0x3ddc6b, 1.4]].forEach(([c, glow], i) => {
      out(o, 5.1 + sin(yaw) * .78, 8.35 - i * 1.18, cos(yaw) * .78, yaw); turn(o.col(c).mat(glow), 0, 0, 0, [[.48, -.05], [.4, .2]], 7);
    });
    // The recruit keeps watch on the lintel in a borrowed traffic cone.
    o.mat().at(5.2, 4.65, -2.35, PI / 2 + .75, .62); duck(o, 6);
    nest(o, [0, 2.72, .45, 0, 1, -.18, .12], () => { turn(o.col(P.orange), 0, 0, 0, [[.85, 0], [.8, .16], [.5, .18], [.15, 1.35]], 6); turn(o.col(P.white), 0, .5, 0, [[.43, 0], [.33, .35]], 6, 0); });
    o.bone(15).at(5.5, 0, 0, PI / 2).mat().col(P.steel).box(0, 0, 0, 3.3, 3.17, .36);
    o.at(5.68, 0, 0, PI / 2).col(P.orange); for (const y of [.25, 1.55]) for (const d of both) plate(o, d * 1.25, y, .62, 1.1, .1, -d * .95);

    // Rounded bunker, a cream crate and the commander.
    const X = -1;
    piece(o, X, 0, 1).at(X, 0, 0).col(P.slate); block(o, 0, -.5, 0, 7, 3.9, 8.4, .9);
    o.col(P.cyan).mat(.7); lump(o, 0, 1.55, 0, 5.6, .85, 8.5); lump(o, 0, 1.55, 0, 7.1, .85, 7); o.mat();
    o.col(P.orange); lump(o, 0, .55, 0, 5.3, .42, 8.56); lump(o, 0, .55, 0, 7.16, .42, 6.8);
    o.at(X, 3.4, 0, .13).col(P.cream); block(o, 0, 0, 0, 5.2, 2.5, 5.8, .4);
    o.col(P.orange); for (const [yaw, r] of [[0, 2.88], [PI, 2.88], [PI / 2, 2.58]]) { o.at(X + sin(yaw + .13) * r, 3.75, cos(yaw + .13) * r, yaw + .13); digit(o, 7, 0, 0, 1.7); }
    o.at(X, 5.75, 0, PI / 2 + .5, 1.75); duck(o, 10);
    nest(o, [0, 2.78, .36, 0, 1, -.3, .1], () => {
      turn(o.col(P.orange), 0, 0, 0, [[.8, 0], [.8, .24]], 9, 0);
      turn(o.col(P.slate), 0, .24, 0, [[.8, 0], [1.1, .4], [.5, .62]], 9);
      plate(nudge(o.col(P.slate), .5), 0, -.02, 1.2, .2, .7); gem(o.col(P.cyan).mat(1), 0, .48, .52, .24); o.mat();
    });

    // Radar on a stack of crates.
    piece(o, -3.5, 5.7, 1).at(-3.5, 0, 5.7, .1).col(P.slate); block(o, 0, -.5, 0, 3.6, 3.4, 3.4, .4);
    o.at(-3.5, 2.9, 5.7, -.12).col(P.cream); block(o, 0, 0, 0, 3, 2.3, 3, .35);
    o.at(-3.4, 5.2, 5.7, .2).col(P.orange); block(o, 0, 0, 0, 2.3, 1.7, 2.3, .3);
    o.at(-3.4, 6.9, 5.7).col(P.slate); turn(o, 0, 0, 0, [[.8, 0], [.45, 1.9]], 7);
    o.at(-3.4, 9.2, 5.7, 2.3, 1, .85); dish(o, 2.9, 12);
    for (const yaw of [0, PI / 2, PI]) { o.at(-3.5 + sin(yaw - .12) * 1.5, 3.15, 5.7 + cos(yaw - .12) * 1.5, yaw - .12).col(P.orange); digit(o, 4, 0, 0, 1.5); }

    // A mug of coffee the size of a tower.
    const mx = -3.7, mz = -5.9;
    piece(o, mx, mz, 1).at(mx, 0, mz).col(P.slate); block(o, 0, -.5, 0, 3.9, 2.1, 3.6, .4);
    o.col(P.cream); turn(o, 0, 1.6, 0, [[1.5, 0], [1.75, .35], [1.75, 3.9], [1.5, 3.9], [1.5, 3.4]], 12, 0);
    o.col(0x6b3a1d); turn(o, 0, 5, 0, [[1.5, 0]], 12);
    o.col(P.orange); turn(o, 0, 1.6, 0, [[1.8, .55], [1.8, 1]], 12, 0);
    o.at(mx, 1.6, mz, PI / 2).col(P.cream); bend(o, [[1.6, 3.2, .3], [2.6, 3.1, .3], [3, 2.1, .3], [2.6, 1.15, .3], [1.6, 1, .3]], 6);
    for (const yaw of [PI, 0]) { o.at(mx + sin(yaw) * 1.7, 2.85, mz + cos(yaw) * 1.7, yaw).col(P.orange); digit(o, 1, .1, 0, 1.9); }
    o.at(mx, 5, mz).col(P.white);
    for (const [x, y, z, r] of [[.25, .35, .1, .62], [-.15, 1.15, -.1, .52], [.2, 1.85, 0, .36]]) turn(o, x, y, z, [[0, -r], [r * .9, -r * .45], [r, r * .25], [0, r]], 6);

    // Round bunkers at the front corners.
    for (const d of both) {
      const x = 4, z = 6.6 * d;
      piece(o, x, z).at(x, 0, z).col(P.cream); turn(o, 0, 0, 0, [[2.1, -.5], [2.1, 1.3], [1.9, 1.3]], 10, 0);
      o.col(P.cyan).mat(.8); turn(o, 0, 1.3, 0, [[1.95, 0], [1.95, .7]], 10, 0); o.mat();
      o.col(P.slate); turn(o, 0, 2, 0, [[1.95, 0], [2.3, 0], [2.15, .6], [1.2, 1.35]], 10);
      o.col(P.orange); turn(o, 0, 3.2, 0, [[.7, 0], [.6, .6]], 8);
      o.col(P.steel); turn(o, 0, 3.8, 0, [[.13, 0], [.1, 3]], 5);
      pennant(o, x, 6.25, z + .08, 1.5, 1.1, o.b[3], P.orange, 1, .55);
      piece(o, 6, 3.3 * d).at(6.1, 0, 3.3 * d).col(P.orange); lump(o, 0, 0, 0, .95, .18, .95); turn(o, 0, .18, 0, [[.36, 0], [.12, 1]], 6);
    }
    rubble(o, rnd, [P.slate, P.cream, P.orange, P.steel, P.navy], 68);
  }});

  // ---- money ----
  const prop = (id, top, build) => add(id, {kind:'prop', top, portrait:{yaw:.5, pitch:.4, tight:.8}, build(o) { build(o.bone(60)); o.at().mat().bone(60); }});
  // Chunky coin. Sits at x, y, z and leans outward along yaw. mark stamps it.
  const coin = (o, x, y, z, r, yaw = 0, lean = 0, n = 7, mark = 1) => {
    o.at(x, y, z, yaw, 1, lean).mat(.12, .3).col(EDGE); turn(o, 0, 0, 0, [[r, 0], [r * .96, .27]], n, 0);
    o.col(COIN); turn(o, 0, .27, 0, [[r * .96, 0]], n);
    if (mark) { const m = r * .5; o.col(EDGE).quad([-m, .3, 0], [0, .3, m], [m, .3, 0], [0, .3, -m]); }
    return o.at().mat();
  };
  // Mound of loose gold with a lumpy outline. prints is a list of [band, side]
  // where a flat coin shows in the surface.
  const mound = (o, prof, n, prints = []) => {
    o.at().mat(.12, .3);
    const rings = prof.map(([r, y], i) => circle(0, y, 0, r, n, i * PI / n).map(([x, h, z], k) => { const q = 1 + .06 * sin(k * 2.4 + i * 1.7); return [x * q, h, z * q]; }));
    for (let i = 0; i + 1 < rings.length; i++) loft(o.col(i % 2 ? COIN : 0xf0aa1a), [rings[i], rings[i + 1]], i + 2 === rings.length ? 1 : 0);
    for (const [i, k] of prints) {
      const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], V = WG.V;
      const u = V.norm(V.sub(b, a)), w = V.norm(V.cross(u, V.sub(c, a))), v = V.cross(w, u), m = a.map((p, j) => (p + b[j] + c[j]) / 3 + w[j] * .05);
      loft(o.col(i % 2 ? EDGE : 0xffdc5e), [Array.from({length:6}, (_, e) => m.map((p, j) => p + (u[j] * cos(e * PI / 3) + v[j] * sin(e * PI / 3)) * .27))]);
    }
    return o.mat();
  };
  prop('gold-1', .6, o => {
    coin(o, -.24, 0, -.16, .62, 0, 0, 6, 0); coin(o, -.14, .27, -.24, .56, .5, .05); coin(o, .36, .13, .36, .52, .6, .68);
  });
  prop('gold-2', 1.3, o => {
    [[-.5, -.35], [-.42, -.42], [-.54, -.33], [-.45, -.4]].forEach(([x, z], i) => coin(o, x, i * .28, z, .6, i, i === 3 ? .12 : 0, 7, i === 3));
    coin(o, .6, 0, -.2, .58, 0, 0, 7, 0); coin(o, .55, .28, -.14, .56, .6, .08); coin(o, .22, .14, .72, .5, .5, .6);
  });
  const loose = (o, x, y, z, r, yaw, lean, n = 6) => nest(o, [x, y, z, yaw, 1, lean], () => { o.mat(.12, .3); turn(o.col(EDGE), 0, 0, 0, [[r, 0], [r * .96, .24]], n, 0); turn(o.col(0xffd84a), 0, .24, 0, [[r * .96, 0]], n); o.mat(); });
  const chest = (o, place) => nest(o, place, () => {
    loose(o, -.36, .86, -.16, .36, .25, 1.05); loose(o, .3, .88, 0, .34, -.35, .62);
    lump(o.col(P.plum), 0, 0, 0, 1.6, .85, 1, 1.08); lump(o.col(COIN).mat(.3, .3), 0, .83, 0, 1.5, .2, .9, .6); o.mat();
    nest(o, [0, .7, -.48, 0, 1, -.36], () => {
      const arc = [[.05, .25], [.55, .32], [.9, .12], [1, -.28]], at = (x, k) => arc.map(([y, z]) => [x, y * k, z * k + .2 * (1 - k)]);
      const L = at(-.86, 1), R = at(.86, 1); o.col(P.grape);
      for (let i = 0; i < 3; i++) o.quad(R[i], L[i], L[i + 1], R[i + 1]);
      for (let i = 0; i < 3; i++) o.col(i ? P.grape : P.plum).quad(L[i], R[i], R[i + 1], L[i + 1]);
      o.col(P.plum).tri(L[0], L[1], L[2]).tri(L[0], L[2], L[3]).tri(R[0], R[2], R[1]).tri(R[0], R[3], R[2]).quad(L[0], L[3], R[3], R[0]).quad(L[0], R[0], R[3], L[3]);
    });
    o.col(P.gold); for (const d of both) lump(o, d * .52, -.02, 0, .24, .88, 1.1, 1.08); lump(o, 0, .36, .42, .36, .4, .26);
  });
  prop('gold-3', 2, o => {
    mound(o, [[1.62, 0], [1.25, .42], [.72, .72]], 9, [[0, 0]]);
    chest(o, [-.05, .55, -.2, .3, 1.06, -.06]);
    coin(o, .42, .3, 1.12, .48, .35, .6); coin(o, 1.22, .28, .28, .46, 1.3, .65); coin(o, -1, .32, .68, .46, -.95, .6); coin(o, 1.22, 0, 1.12, .46);
  });
  prop('gold-4', 2.9, o => {
    mound(o, [[2.1, 0], [1.8, .55], [1.2, 1.1], [.6, 1.35]], 10, [[0, 9], [1, 1]]);
    // Crown: a plum band under the gold lifts it off the pile.
    nest(o, [-.4, 1.2, -.25, .2, 1.6, .06, -.08], () => {
      const low = circle(0, 0, 0, .62, 10), mid = circle(0, .3, 0, .64, 10), up = circle(0, .46, 0, .62, 10).map(([x, y, z], k) => k % 2 ? [x, y, z] : [x * 1.2, 1.02, z * 1.2]);
      turn(o.col(P.grape), 0, .3, 0, [[.56, 0], [.3, .3]], 6);
      loft(o.col(P.plum), [low, mid], 0); loft(o.col(0xffd84a).mat(.25, .35), [mid, up], 0); loft(o.col(EDGE), [up, mid], 0);
      for (const a of [-.63, .63]) gem(o.col(P.ember).mat(.6), sin(a) * .66, .16, cos(a) * .66, .18);
      o.mat();
    });
    nest(o, [1.35, .78, -.3, .8, 1.35, .12, -.14], () => {
      turn(o.col(P.plum), 0, 0, 0, [[.44, 0], [.14, .22], [.14, .42], [.46, .68], [.52, 1.1]], 6, 0);
      turn(o.col(P.gold).mat(.15, .35), 0, 1.1, 0, [[.56, -.14], [.56, .1]], 6, 0); turn(o.col(P.grape).mat(.5), 0, 1.14, 0, [[.55, 0]], 6); o.mat();
    });
    coin(o, .05, .42, 1.66, .48, .05, .75); coin(o, -1.3, .5, 1, .48, -.95, .75); coin(o, 1.75, .3, -.25, .46, 1.7, .8); coin(o, 1.6, 0, 1.5, .48, 0, 0, 7, 0); coin(o, 1.55, .28, 1.55, .44, .6, .1);
  });
  // Dragon plushie in a nightcap, curled up with its chin on its own tail.
  const dragon = o => {
    o.col(P.grape); turn(o, -.1, 0, -.35, [[.85, 0], [1.02, .35], [.85, .85], [.42, 1.12]], 8);
    nest(o, [0, .2, -.1, 0, 1, 0, PI / 2], () => bend(o.col(P.lilac), [[-.8, -.8, .3], [.2, -1.25, .32], [1.05, -.85, .27], [1.35, .1, .2], [1.1, .7, 0]], 5));
    nest(o, [.1, .12, .62, 0, 1.2, -.24], () => {
      turn(o.col(P.grape), 0, 0, 0, [[.46, 0], [.74, .32], [.68, .8], [.34, 1.08]], 8);
      bend(o.col(P.lilac), [[.45, .3, .5], [.95, .26, .42], [1.12, .26, 0]], 6);
      // Shut eyes and one smug corner of a smile.
      o.col(P.night); const dash = (a, b, c, e, z) => o.quad([a, b, z], [c, e, z], [c, e + .12, z], [a, b + .12, z]);
      for (const d of both) { const x = d * .34; dash(x - .23, .8, x - .09, .66, .75); dash(x - .09, .66, x + .09, .66, .76); dash(x + .09, .66, x + .23, .8, .75); }
      dash(-.1, .12, .2, .12, 1.1); dash(.2, .12, .36, .24, 1.06);
      o.col(P.grape); for (const d of both) o.quad([d * .17 - .06, .58, .99], [d * .17 + .06, .58, .99], [d * .17 + .06, .68, .9], [d * .17 - .06, .68, .9]);
      // Nightcap
      nest(o, [0, .92, -.08, -1, 1, -.1], () => { turn(o.col(P.gold), 0, 0, 0, [[.62, -.06], [.6, .18], [.4, .2]], 7, 0); bend(o.col(P.bone), [[0, .1, .5], [.2, .6, .34], [.68, .7, .2], [.95, .36, .1]], 6); gem(o.col(P.gold), 0, .26, 1, .2); });
    });
    for (const d of both) {
      const a = [d * .45 - .1, .9, -.1], b = [d * 1.5 - .1, 1.75, -.7], c = [d * 2 - .1, .6, -.75], e = [d * .8 - .1, .4, -.5]; o.col(P.plum).tri(a, b, c).tri(a, c, b).tri(a, c, e).tri(a, e, c);
    }
  };
  prop('gold-5', 3.9, o => {
    mound(o, [[2.5, 0], [2.15, .6], [1.7, 1.05], [1.3, 1.3]], 10, [[0, 0], [1, 1], [1, 3], [0, 3], [1, 9], [0, 8]]);
    nest(o, [.05, 1.2, -.2, .25, 1.1], () => dragon(o));
    coin(o, .2, .46, 2.06, .52, .1, .8); coin(o, -1.5, .5, 1.38, .5, -.85, .8); coin(o, 1.8, .62, .98, .5, 1.05, .8); coin(o, 1.95, 0, 1.8, .5, 0, 0, 7, 0); coin(o, 2, .28, 1.72, .46, .6, .1);
  });

  // Credits are glowing hex chips and cards.
  const face = (o, y, r) => { o.col(P.cyan).mat(.3); turn(o, 0, y, 0, [[r, 0]], 6); o.col(P.white); turn(o, 0, y + .03, 0, [[r * .45, 0]], 6); return o.at().mat(); };
  const chip = (o, x, y, z, r, yaw = 0, lean = 0) => { o.at(x, y, z, yaw, 1, lean).col(P.slate); turn(o, 0, 0, 0, [[r, 0], [r, .24]], 6, 0); return face(o, .24, r); };
  const card = (o, x, y, z, yaw, lean) => {
    o.at(x, y, z, yaw, 1, lean).col(P.cream); lump(o, 0, 0, 0, 1.1, .14, .7);
    return o.col(P.orange).quad([-.55, .16, -.06], [.55, .16, -.06], [.55, .16, -.26], [-.55, .16, -.26]).at();
  };
  // Neat stack: k bands, every other one glowing.
  const stack = (o, x, z, k, r = .5, yaw = 0) => {
    o.at(x, 0, z, yaw);
    for (let i = 0; i < k; i++) { o.col(i % 2 ? P.slate : P.cyan).mat(i % 2 ? 0 : .25); turn(o, 0, i * .26, 0, [[r, 0], [r, .26]], 6, 0); }
    return face(o, k * .26, r);
  };
  // Server rack with lamps on the front and right side that blink out of step.
  const rack = (o, x, y, z, w, h, d, yaw, color, rows, seed = 0) => {
    o.at(x, y, z, yaw).col(color); block(o, 0, 0, 0, w, h, d, .18);
    const gap = (h - .3) / rows, lit = [P.cyan, P.orange, P.cyan, 0x3ddc6b, P.cyan];
    // Panel on the front, or on the side, lifted so it never fights the wall.
    const panel = (c, side, a, b, e, v, lift) => {
      const p = side ? (i, j) => [w / 2 + lift, j, -i] : (i, j) => [i, j, d / 2 + lift];
      o.col(c).quad(p(a - e, b), p(a + e, b), p(a + e, b + v), p(a - e, b + v));
    };
    for (let r = 0; r < rows; r++) {
      const b = .14 + r * gap;
      o.bone(60).mat(); panel(P.navy, 0, 0, b, w * .4, gap * .74, .03); panel(P.navy, 1, 0, b, d * .36, gap * .74, .03);
      for (let k = 0; k < 3; k++) { o.bone(78, r * .9 + k * 1.3 + seed).mat(.9); panel(lit[(r * 2 + k + seed) % 5], k === 2, k < 2 ? (k - .5) * w * .42 : 0, b + gap * .18, k < 2 ? w * .15 : d * .24, gap * .38, .06); }
    }
    return o.at().mat().bone(60);
  };
  prop('credit-1', .5, o => {
    card(o, -.22, .3, -.3, .5, .16); chip(o, -.2, 0, -.1, .56, .2); chip(o, .42, .12, .4, .46, .7, .55);
  });
  prop('credit-2', 1.3, o => {
    stack(o, -.48, -.4, 4, .56, .2); stack(o, .62, -.25, 2, .54, .4); chip(o, .05, 0, .72, .48, .1); card(o, .85, .05, .74, .9, .15);
  });
  prop('credit-3', 2, o => {
    rack(o, -.3, 0, -.5, 1.6, 1.8, 1.2, .25, P.slate, 4);
    o.at(-.3, 1.77, -.5, .25).col(P.orange); lump(o, 0, 0, 0, 1.15, .16, .8);
    o.bone(78, 2).mat(1.1).col(P.orange); gem(o, 0, .3, 0, .26); o.bone(60);
    stack(o, 1.15, -.35, 4, .52, .3); stack(o, .5, .85, 1, .52); stack(o, -.95, .85, 2, .48, .4); card(o, 1.35, .05, .85, .7, .15);
  });
  prop('credit-4', 2.9, o => {
    o.at().col(P.slate); block(o, 0, 0, -.2, 3.9, .3, 3, .5);
    rack(o, -1.35, .3, -.55, 1.15, 1.7, 1.05, .5, P.cream, 3); rack(o, 1.35, .3, -.75, 1.15, 1.7, 1.05, -.1, P.cream, 3, 2);
    // Big screen on a fat post, where the line only goes up.
    lump(o.at(.2, .28, -1.3, .2).col(P.slate), 0, 0, 0, .8, 1.1, .5, .8);
    nest(o.at(), [0, .95, -1.05, .2, 1.08, -.3], () => {
      lump(o.col(P.navy), 0, 0, 0, 2.4, 1.75, .34); o.quad([1.2, 0, -.17], [1.2, 0, .17], [-1.2, 0, .17], [-1.2, 0, -.17]); o.col(0x1c93a6).mat(.4).quad([-1.05, .15, .2], [1.05, .15, .2], [1.05, 1.6, .2], [-1.05, 1.6, .2]);
      o.bone(78, 1).col(P.orange).mat(.7); for (let i = 0; i < 4; i++) o.quad([i * .48 - .9, .25, .24], [i * .48 - .54, .25, .24], [i * .48 - .54, .6 + i * .28, .24], [i * .48 - .9, .6 + i * .28, .24]);
      o.bone(60).mat();
    });
    stack(o, 1.65, .6, 3, .48, .2); stack(o, .75, 1.35, 2, .48); stack(o, -.4, 1.5, 1, .46, .3); card(o, -1.45, .32, 1, -.3, .1); chip(o, .15, .42, .45, .48, .3, .25);
  });
  prop('credit-5', 3.7, o => {
    rack(o, -.3, 0, -.45, 2.7, 1.2, 1.9, .25, P.slate, 2); rack(o, -.35, 1.18, -.55, 2, 1.05, 1.4, .2, P.cream, 2, 1);
    nest(o.at(), [-.65, 2.15, -.5, .45, .5], () => duck(o, 6));
    o.at(.6, 2.5, -.85, .35, 1, .75); dish(o, 1, 7);
    stack(o, 1.75, .15, 4, .52, .2); stack(o, 1.05, 1.3, 2, .52); stack(o, -.2, 1.35, 1, .5, .3); card(o, -1.45, .05, 1.3, -.2, .15);
  });

  // ---- camps ----
  // Painted ring on the ground, centered on z.
  const band = (o, y, z, r, k, n) => { const a = circle(0, y, z, r, n), b = circle(0, y, z, k, n); for (let i = 0; i < n; i++) { const j = (i + 1) % n; o.quad(a[i], a[j], b[j], b[i]); } };
  // Stargazing circle: standing stones around a glowing star chart, a big brass
  // telescope, and one stone that borrowed a hat.
  prop('camp-mystic', 3, o => {
    o.col(P.night); turn(o, 0, 0, 0, [[2.45, 0], [2.3, .12]], 12);
    o.bone(78, .5).col(P.gold).mat(.6);
    band(o, .15, 0, 2.05, 1.85, 12);
    const chart = [[.9, .9, .42], [-.95, 1.05, .34], [-.35, .1, .3], [1.15, -.45, .34]];
    o.col(P.lilac); chart.forEach(([x, z], i) => { const [u, v] = chart[(i + 1) % 4], l = hypot(u - x, v - z), a = (v - z) / l * .06, b = (u - x) / l * .06; if (i < 3) o.quad([x - a, .15, z + b], [u - a, .15, v + b], [u + a, .15, v - b], [x + a, .15, z - b]); });
    o.bone(78, 1.6).col(P.gold).mat(.9); for (const [x, z, r] of chart) star(o, x, .14, z, r, .14);
    o.bone(60).mat();
    [[-.3, .95], [.5, .8], [1.85, 1.25], [2.65, 1.6], [3.55, 1.35], [4.5, 1.5], [5.25, 1.05]].forEach(([a, h], i) => {
      o.at(sin(a) * 3.35, 0, cos(a) * 3.35, a, 1, (i % 3 - 1) * .1, (i % 2 - .5) * .16).col(i % 2 ? P.stone : LAVENDER); lump(o, 0, -.1, 0, 1, h + .1, .7, .74);
      o.col(P.grape).mat(.7).quad([-.13, h * .42, -.37], [-.13, h * .76, -.35], [.13, h * .76, -.35], [.13, h * .42, -.37]).mat();
    });
    o.at(sin(4.5) * 3.35, 1.42, cos(4.5) * 3.35, 1.9, 1, 0, -.1); hat(o, .95, 1.3, .7, 5);
    // Telescope
    const tx = .1, tz = -1.05;
    o.col(P.bark); for (const a of [.3, 2.4, 4.5]) { o.at(tx, 1.45, tz, a, 1, PI - .45); lump(o, 0, -.1, 0, .28, 1.7, .28, .7); }
    o.at(tx, 1.6, tz, .15, 1, .9); turn(o.col(P.gold).mat(.05, .5), 0, -1.45, 0, [[.3, 0], [.36, .9], [.54, .92], [.54, 1.85], [.72, 1.9], [.72, 2.5]], 7, 2);
    turn(o.col(P.grape).mat(.6), 0, 1, 0, [[.7, .06]], 7); o.mat();
    // Signpost that points everywhere
    o.at(2.75, 0, 2.15, -1.1, 1, 0, .12).col(P.bark); lump(o, 0, 0, 0, .28, 2.45, .28);
    [[1.75, .5, 1, P.gold], [1.2, -.5, -1, HAT]].forEach(([y, yaw, d, c]) => nest(o, [0, y, 0, yaw], () => { o.col(c); const p = [[-.55, 0], [.5, 0], [.9, .23], [.5, .46], [-.55, .46]].map(([a, b]) => [a * d, b]); if (d < 0) p.reverse(); loft(o, [-.1, .24].map(z => p.map(([a, b]) => [a, b, z])), 3); }));
  });
  // Launch pad: two fat mortars, a shelf of drones and a striped sock on a pole.
  prop('camp-human', 3, o => {
    o.col(P.slate); turn(o, 0, 0, .3, [[3.1, 0], [2.95, .24]], 12);
    o.col(P.cream); band(o, .27, .3, 2.6, 2.25, 12);
    const mark = (x, z, w, d) => o.quad([x - w, .28, z + d], [x + w, .28, z + d], [x + w, .28, z - d], [x - w, .28, z - d]);
    o.col(P.orange); for (const d of both) mark(d * .8, .7, .3, 1.15); mark(0, .7, .55, .28);
    for (const k of [.5, 2, 3.6, 5.5]) { o.bone(78, k).mat(.9).col(P.cyan); gem(o, sin(k) * 2.8, .3, .3 + cos(k) * 2.8, .2); } o.bone(60).mat();
    // Mortars
    for (const d of both) {
      o.at(-.1 + d * .85, .2, -1.5, d * .12, 1, .36).col(P.navy); lump(o, 0, 0, 0, 1.3, .3, 1.2, .8);
      turn(o.col(P.cream), 0, .15, 0, [[.52, 0], [.56, 1.15]], 8, 0); turn(o.col(P.orange), 0, 1.3, 0, [[.7, 0], [.7, .42], [.46, .42]], 8, 0); turn(o.col(P.black), 0, 1.66, 0, [[.48, 0]], 8);
    }
    // Drones on their shelf
    o.at(-3.05, 0, .6, 1.25).col(P.cream); for (const d of both) lump(o, d * 1.3, 0, 0, .22, 1.75, .8); for (const y of [.4, 1.3]) lump(o, 0, y, y > 1 ? -.12 : .1, 2.5, .16, .9);
    [[-.62, .56, .28], [.62, .56, .28], [0, 1.46, 0]].forEach(([x, y, z]) => { lump(o.col(P.orange), x, y, z, .6, .42, .66, .75); o.col(P.navy); for (const d of both) lump(o, x + d * .34, y + .4, z, .5, .12, .62); o.col(P.cyan).mat(.9).quad([x - .2, y + .08, z + .34], [x + .2, y + .08, z + .34], [x + .2, y + .3, z + .3], [x - .2, y + .3, z + .3]).mat(); });
    // Windsock, knitted
    o.at(2.6, 0, -1.7).col(P.cream); turn(o, 0, 0, 0, [[.14, 0], [.1, 3]], 5, 0);
    o.at(2.6, 2.6, -1.7, 1.2).bone(72, 2.6, 2.95, -1.7);
    const sock = tube([[.05, 0, .36], [.5, -.1, .35], [.95, -.3, .33], [1.2, -.8, .32], [1.65, -1.05, .28], [1.85, -1.1, 0]], 5);
    sock.slice(1).forEach((q, i) => loft(o.col(i % 2 ? P.white : P.orange), [sock[i], q], 0)); loft(o.col(P.navy), [[...sock[0]].reverse()]);
  });
})((globalThis.WG = globalThis.WG || {}));
