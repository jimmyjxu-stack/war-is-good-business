// Mystic heavies and flyers: golem, hound, thorn giant, titan, wisp, star,
// wyvern and dragon. Joints and facing rules are in rift-art.js.
((WG) => {
  'use strict';
  const {add, PAL:P} = WG.RiftArt;
  const DARK = 0x1a0d33, AMBER = 0xe8a01c, PLUM2 = 0x55299a, MOSS = 0x2f7a45, MOSS2 = 0x459a4e, BARK2 = 0x5c3420, STRAW = 0xc08f4f,
    ROCK = 0x9486c2, ROCK2 = 0x64549a, IDOL = 0x6450a4, IDOL2 = 0x3f2f74, FACE = 0x8573c6;
  const ink = (o, color, glow = 0, metal = 0) => o.col(color).mat(glow, metal);
  const SIDES = [-1, 1];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // Joins rings of points into a closed skin. paint(side, band) may return
  // the ink for each facet. zig suits rings that are turned by half a side.
  const skin = (o, rings, paint, zig = false) => {
    const n = rings[0].length, same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-4;
    for (let h = 0; h + 1 < rings.length; h++) for (let t = 0; t < n; t++) {
      const k = (t + 1) % n, a = rings[h][t], b = rings[h][k], c = rings[h + 1][k], d = rings[h + 1][t];
      if (paint) ink(o, ...[].concat(paint(t, h)));
      const even = zig && h % 2 === 0;
      if (!same(a, b)) o.tri(a, b, even && !same(c, d) ? d : c);
      if (!same(c, d)) o.tri(even && !same(a, b) ? b : a, c, d);
    }
    return o;
  };
  // Tube through points [x, y, z, width, height]. Side 0 starts underneath,
  // so belly facets are the first and last sides of a level tube.
  const tube = (o, pts, n = 6, paint, turn = 0) => {
    const run = [0, 1, 2].map(i => pts[pts.length - 1][i] - pts[0][i]), up = Math.abs(run[1]) > Math.hypot(run[0], run[2]) ? [0, 0, 1] : [0, 1, 0];
    let d = norm(run);
    return skin(o, pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], go = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      if (Math.hypot(...go) > 1e-4) d = norm(go);
      const s = norm(cross(up, d)), f = cross(s, d), w = p[3], h = p[4] ?? w;
      return Array.from({length:n}, (_, t) => {
        const q = (t + turn) / n * Math.PI * 2, x = Math.sin(q) * w, y = Math.cos(q) * h;
        return [p[0] + s[0] * x + f[0] * y, p[1] + s[1] * x + f[1] * y, p[2] + s[2] * x + f[2] * y];
      });
    }), paint);
  };
  // Rows [r, y, dr, dy] turned about Y, bottom row first. Odd corners add
  // dr and dy, which makes jagged moss, leaves, fur and crowns.
  const jag = (o, [x, y, z], rows, n, sx = 1, sz = 1, paint) => skin(o, rows.map(([r, h, dr = 0, dh = 0]) =>
    Array.from({length:n}, (_, t) => {
      const q = t / n * Math.PI * 2, odd = t % 2, k = r + odd * dr;
      return [x + Math.sin(q) * k * sx, y + h + odd * dh, z + Math.cos(q) * k * sz];
    })), paint);
  // Ellipsoid of m bands. rough and seed make a boulder of it.
  const blob = (o, [x, y, z], [rx, ry = rx, rz = rx], n = 7, m = 4, rough = 0, seed = 7, paint) => {
    const rnd = WG.rng(seed);
    return skin(o, Array.from({length:m + 1}, (_, h) => {
      const a = h / m * Math.PI, r = h % m ? Math.sin(a) : 0;
      return Array.from({length:n}, (_, t) => {
        const q = (t + (h % 2) * .5 * !!rough) / n * Math.PI * 2, k = r ? 1 + (rnd() - .5) * rough : 1;
        return [x + Math.sin(q) * r * rx * k, y - Math.cos(a) * ry * k, z + Math.cos(q) * r * rz * k];
      });
    }), paint, rough > 0);
  };
  // Far copies keep only the ends of a limb.
  const ends = (far, pts) => far ? [pts[0], pts[pts.length - 1]] : pts;
  const go = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  const spike = (o, p, dir, r, h, n = 4, flat = r) => tube(o, [[...p, r, flat], [...go(p, norm(dir), h), 0]], n);
  const dome = (o, p, dir, r, h, n = 7) => { const d = norm(dir); return tube(o, [[...p, r], [...go(p, d, h * .6), r * .8], [...go(p, d, h), 0]], n); };
  // A round eye with a nearly flat front, so the pupil can look aside by
  // [across, up] without sinking in.
  const eye = (o, p, dir, r, white, glow, look = [0, 0], n = 7, glint = false) => {
    const d = norm(dir), s = norm(cross([0, 1, 0], d)), f = cross(d, s);
    const on = (u, v, k) => p.map((c, i) => c + s[i] * u * r + f[i] * v * r + d[i] * k * r);
    ink(o, white, glow); tube(o, [[...on(0, 0, -.5), 0], [...p, r], [...on(0, 0, .34), r * .76], [...on(0, 0, .42), 0]], n);
    ink(o, DARK); spike(o, on(...look, .39), d, r * .46, r * .1, Math.max(5, n - 1));
    if (glint) { ink(o, P.white, .6); spike(o, on(look[0] + .16, look[1] + .18, .46), d, r * .17, r * .06, 4); }
  };
  // Stubby leg standing flat on y = 0: rows of [radius, height]. It has a
  // sole, which shows when the toy topples over.
  const stump = (o, x, z, rows, n, sz = 1) => {
    const at = t => { const q = t / n * Math.PI * 2, r = rows[0][0]; return [x + Math.sin(q) * r, 0, z + Math.cos(q) * r * sz]; };
    jag(o, [x, 0, z], rows, n, 1, sz);
    for (let t = 1; t + 1 < n; t++) o.tri(at(0), at(t + 1), at(t));
  };
  const box = (o, ...a) => o.box(...a);
  // Flat convex shape facing +Z. flip mirrors it in x.
  const poly = (o, z, pts, flip = 1) => {
    for (let i = 1; i + 1 < pts.length; i++) {
      const t = [pts[0], pts[i], pts[i + 1]].map(([x, y]) => [x * flip, y, z]), [a, b, c] = t;
      o.tri(...((b[0] - a[0]) * (c[1] - a[1]) > (c[0] - a[0]) * (b[1] - a[1]) ? t : [a, c, b]));
    }
  };
  // Glowing crack: a thin ridge half sunk into the stone.
  const crack = (o, pts, w = .08) => { ink(o, P.gold, 1.1); tube(o, pts.map(([x, y, z, k = 1]) => [x, y, z, w * k]), 3); };
  // Bat wing in units of its own length l and chord c, both faces drawn.
  const wing = (o, s, [x, y, z], l, c, skinInk, boneInk, r, far) => {
    const at = ([u, v, w]) => [x * s + s * u * l, y + v * l, z + w * c];
    const wrist = [.42, .16, .62], tip = [1, 0, .02], mid = [.74, -.03, -.66], low = [.38, -.03, -.84];
    const rim = [tip, [.78, .02, -.16], mid, [.5, .03, -.4], low, [.17, 0, -.5], [-.06, 0, -.5], [-.06, 0, .42]].map(at), w = at(wrist);
    ink(o, ...skinInk);
    for (let i = 0; i + 1 < rim.length; i++) { o.tri(w, rim[i], rim[i + 1]); o.tri(w, rim[i + 1], rim[i]); }
    ink(o, ...boneInk);
    tube(o, [[...at([-.1, 0, .42]), r * 1.3], [...w, r], [...at([1.03, 0, .02]), r * .6]], 4);
    if (far) return;
    for (const f of [mid, low]) spike(o, w, at(f).map((v, i) => v - w[i]), r * .8, Math.hypot(...at(f).map((v, i) => v - w[i])), 4);
    ink(o, P.gold); spike(o, w, [s * .2, .6, .8], r * 1.5, r * 4, 4);
  };

  add('golem', {far:true, top:3.1, portrait:{yaw:-.5, pitch:.12, tight:.75, pose:{phase:.5, motion:.4}}, build(o, far) {
    for (const s of SIDES) {
      o.bone(61, s * .44, .62, 0); ink(o, ROCK2);
      stump(o, s * .46, .06, far ? [[.4, 0], [.3, .8]] : [[.42, 0], [.3, .26], [.3, .84]], 5, 1.15);
    }
    o.bone(60); ink(o, ROCK);
    blob(o, [0, 1.38, 0], [1.04, 1.02, .96], far ? 6 : 8, far ? 4 : 5, .1, 3);
    // Moss runs down from the crown in thick drips.
    jag(o, [0, 1.4, -.02], [[1.14, .22, -.1, .36], [.98, .64], [.5, .98]], far ? 6 : 8, 1, .97, (t, h) => h ? MOSS2 : MOSS);
    // Round eyes rolled up at the lodger, and an underbite.
    ink(o, ROCK2); box(o, 0, 1.8, .8, 1.3, .2, .36, .86); box(o, 0, .74, .82, .96, .22, .34, .88);
    for (const s of SIDES) {
      const d = [s * .3, .05, 1];
      ink(o, P.gold, 1); spike(o, [s * .33, 1.52, .82], d, .3, .16, far ? 5 : 6);
      ink(o, DARK); spike(o, [s * .34, 1.66, .94], d, .14, .05, far ? 4 : 5);
      ink(o, P.bone); spike(o, [s * .3, .92, .88], [0, 1, 0], .15, .28);
    }
    for (const s of SIDES) {
      o.bone(62, s * .9, 1.7, 0); ink(o, ROCK2);
      tube(o, ends(far, [[s * .74, 1.82, 0, .24], [s * 1.06, 1.34, .14, .29], [s * 1, .86, .34, .3]]), 4);
      ink(o, P.gold, 0, .5); tube(o, [[s * 1.04, 1.26, .18, .37], [s * 1, 1.05, .28, .4]], far ? 4 : 5);
      ink(o, ROCK); blob(o, [s * .96, .62, .42], [.56, .54, .6], far ? 5 : 6, far ? 3 : 4, .12, 5 + s);
    }
    // A woven nest with a lodger sitting deep in it.
    o.bone(60);
    jag(o, [0, 2.12, 0], [[.42, 0], [.72, .2, .16, -.06], [.66, .46, .06, .1], [0, .26]], far ? 6 : 8, 1, 1, (t, h) => h > 1 ? BARK2 : (t + h) % 2 ? STRAW : P.bark);
    o.bone(68, 0, 2.5, 0); ink(o, P.gold, .25);
    blob(o, [0, 2.5, -.04], [.36, .28, .4], far ? 5 : 6, 3);
    blob(o, [0, 2.86, .14], [.26, .25, .25], 5, 3);
    spike(o, [0, 2.58, -.32], [0, .6, -1], .17, .34, 4);
    ink(o, P.ember); spike(o, [0, 2.84, .32], [0, -.1, 1], .12, .25);
    if (!far) { ink(o, DARK); for (const s of SIDES) spike(o, [s * .16, 2.92, .27], [s, .2, .9], .075, .06); }
  }});

  add('hounds', {far:true, top:1.7, portrait:{yaw:-.8, pitch:.2, tight:.74, pose:{phase:.8, motion:.6, kick:.2}}, build(o, far) {
    for (const s of SIDES) for (const z of [.36, -.5]) {
      o.bone(61, s * .3, .5, z); ink(o, PLUM2); stump(o, s * .34, z + .04, [[.3, 0], [.19, .66]], 4, 1.1);
    }
    o.bone(60); ink(o, P.plum);
    tube(o, [[0, .78, -.86, 0], [0, .78, -.6, .36], [0, .8, .2, .46]], far ? 5 : 6);
    ink(o, P.grape);
    for (const q of far ? [-1.1, 0, 1.1] : [-1.5, -.75, 0, .75, 1.5]) spike(o, [Math.sin(q) * .4, .8 + Math.cos(q) * .38, .16], [Math.sin(q), Math.cos(q), -1.1], .3, .66);
    // The collar is a solid drum, so its dark front is also the throat.
    tube(o, [[0, .8, .1, 0], [0, .8, .12, .68], [0, .8, .42, .68], [0, .8, .46, 0]], far ? 5 : 6, (t, h) => h > 1 ? P.night : [P.gold, .1, .5], .5);
    // The lower jaw stays put while the skull tips back.
    ink(o, P.plum); box(o, 0, .22, .88, .88, .28, .98, 1.06, 1.04);
    ink(o, P.ember, .25);
    if (far) o.quad([-.34, .51, 1.3], [.34, .51, 1.3], [.32, .51, .42], [-.32, .51, .42]);
    else tube(o, [[-.04, .46, .5, .3, .1], [-.1, .56, 1.34, .24, .09], [-.16, .24, 1.52, .2, .08], [-.16, .15, 1.53, 0]], 4);
    ink(o, P.bone);
    for (const s of SIDES) { spike(o, [s * .33, .48, 1.24], [0, 1, 0], .14, .31); if (!far) spike(o, [s * .35, .48, .88], [0, 1, 0], .13, .28, 3); }
    o.bone(70, 0, .78, .4); ink(o, PLUM2);
    box(o, 0, .8, .9, .94, .38, 1, .74, .86);
    blob(o, [0, 1.12, .48], [.58, .5, .5], 6, 3);
    ink(o, P.night); blob(o, [0, 1.16, 1.36], [.24, .18, .18], 5, 2);
    for (const s of SIDES) {
      ink(o, P.bone); spike(o, [s * .32, .84, 1.22], [0, -1, 0], .14, .32);
      if (!far) spike(o, [s * .35, .84, .84], [0, -1, 0], .13, .27, 3);
      eye(o, [s * .28, 1.36, .8], [s * .4, .25, 1], .25, P.gold, .9, [-s * .1, -.08], 5);
      // Floppy ears.
      ink(o, P.grape); tube(o, [[s * .12, 1.44, .44, .1, .16], [s * .64, 1.46, .4, .15, .32], [s * .78, .7, .44, 0]], 4);
    }
    // A flag of a tail, nearly as big as the dog.
    o.bone(71, 0, .9, -.6);
    tube(o, [[0, .84, -.56, .14], [0, .98, -.84, .32], [0, 1.3, -1.02, .4], [0, 1.6, -.92, .24], [0, 1.74, -.62, 0]], far ? 4 : 5, (t, h) => h > 1 ? P.lilac : P.grape);
  }});

  add('thorn', {far:true, top:3.8, portrait:{yaw:-.45, pitch:.1, tight:.76, pose:{phase:.6, motion:.4}}, build(o, far) {
    const n = far ? 6 : 8;
    for (const s of SIDES) {
      o.bone(61, s * .42, 1, 0); ink(o, BARK2);
      stump(o, s * .46, .04, far ? [[.46, 0], [.34, 1.1]] : [[.46, 0], [.3, .34], [.38, 1.15]], far ? 4 : 6);
      for (const [x, z] of far ? [] : [[.45, .7], [-.35, .9], [.8, -.5]]) spike(o, [s * .46, .15, .04], [s * x, -.04, z], .22, .74, 4, .12);
    }
    o.bone(60);
    jag(o, [0, .72, 0], [[0, 0], [.82, .04, .08], [.8, .5, -.06], [.7, 1.3, .05], [.76, 2]], n, 1, .9, (t, h) => (t + h) % 3 ? P.bark : BARK2);
    // Brows that meet in a scowl.
    for (const s of SIDES) {
      ink(o, P.gold, 1.2); spike(o, [s * .3, 1.96, .64], [s * .25, -.05, 1], .25, .14, 6);
      ink(o, BARK2); o.at(s * .32, 2.1, .72, 0, 1, 0, s * .35); box(o, 0, -.02, 0, .68, .22, .34, .9); o.at();
    }
    // Nose: a sawn branch stub with its rings showing.
    ink(o, P.bark); tube(o, [[0, 1.74, .5, .2], [0, 1.66, 1.06, .24]], 6);
    ink(o, 0xe0b074); spike(o, [0, 1.66, 1.06], [0, -.2, 1], .24, .03, 6);
    // A sulk with one tooth out of line.
    ink(o, DARK); tube(o, [[-.42, .98, .66, .11], [-.17, 1.24, .74, .13], [.17, 1.24, .74, .13], [.42, .98, .66, .11]], far ? 3 : 4);
    if (!far) { ink(o, P.bone); spike(o, [-.15, 1.1, .84], [-.05, 1, .05], .1, .26, 4); }
    // A mop of leaves that falls over the brow, with a tuft on top.
    jag(o, [0, 2.46, 0], [[.5, .1], [1.24, -.24, -.32, .5], [1.04, .46, .12, -.1], [.72, .76, -.12, .14], [0, .92]], far ? 8 : 12, 1, .95, (t, h) => (t >> 1) + h & 1 ? P.grape : PLUM2);
    (far ? [[0, 0, 1]] : [[.34, .1, 0], [-.3, .24, 1], [0, -.34, 0], [-.05, .02, 1]]).forEach(([x, z, k]) => {
      ink(o, k ? P.lilac : P.grape); spike(o, [x * .8, 3.16, z * .8], [x * 1.5, 1, z * 1.5], .25, .6 + k * .1, 4, .14);
    });
    o.bone(62, .66, 2, 0); ink(o, BARK2);
    tube(o, [[.58, 2.02, 0, .25], [1.24, 1.56, .02, .22], [.9, 1.06, .3, .24]], far ? 4 : 5);
    if (!far) { ink(o, P.bark); blob(o, [.84, 1.02, .38], [.32, .28, .32], 5, 3); }
    // The thorn: a root for a handle and a pale barbed point.
    o.bone(62, -.68, 2, 0); ink(o, P.bark);
    tube(o, [[-.56, 2.05, 0, .22], [-1.2, 1.7, .1, .23], [-1.3, 1.4, .48, .26]], far ? 4 : 5);
    blob(o, [-1.36, 1.4, .58], [.42, .3, .42], far ? 5 : 6, 3);
    tube(o, [[-1.36, .1, .1, 0], [-1.36, .4, .2, .2], [-1.36, 1.9, .76, .17]], 4, () => BARK2);
    tube(o, [[-1.36, 1.86, .74, .16], [-1.36, 2.1, .84, .36], [-1.36, 3.8, 1.5, 0]], far ? 4 : 5, () => P.bone);
    ink(o, P.gold, .1, .5); tube(o, [[-1.36, 1.72, .69, .28], [-1.36, 1.96, .79, .3]], far ? 4 : 6);
    if (!far) { ink(o, P.bone); spike(o, [-1.36, 2.5, 1.1], [0, .2, 1], .15, .44); spike(o, [-1.36, 2.84, 1.02], [0, .9, -.9], .13, .4); }
  }});

  add('titan', {far:true, top:6.4, portrait:{yaw:-.42, pitch:.08, tight:.8, pose:{phase:.5, motion:.3}}, build(o, far) {
    const n = far ? 5 : 6;
    for (const s of SIDES) {
      o.bone(61, s * .72, 1.4, 0); ink(o, IDOL2);
      tube(o, [[s * .7, 1.6, 0, .62], [s * .74, .35, 0, .54]], n);
      box(o, s * .76, 0, .14, 1.16, .5, 1.36, .8, .82);
    }
    o.bone(60); ink(o, IDOL);
    tube(o, [[0, .95, 0, 0], [0, 1, 0, 1, .7], [0, 1.8, 0, 1.36, 1.05], [0, 3.1, 0, 1.54, 1.1], [0, 3.8, 0, 1.1, .8]], far ? 6 : 8, null, .5);
    for (const s of SIDES) {
      o.bone(62, s * 1.46, 3.2, 0); ink(o, IDOL2);
      blob(o, [s * 1.46, 3.15, 0], [.68, .62, .66], n, far ? 3 : 4, .1, 4 + s);
      tube(o, [[s * 1.56, 3, 0, .42], [s * 1.6, 1.6, .22, .46]], far ? 4 : 6);
      ink(o, P.gold, .1, .5); tube(o, [[s * 1.6, 2.1, .14, .56], [s * 1.6, 1.78, .18, .64]], n);
      ink(o, FACE); blob(o, [s * 1.6, 1.06, .36], [.88, .84, .94], n, far ? 3 : 4, .1, 9 + s);
      if (!far) for (const y of [1.3, .76]) box(o, s * 1.48, y - .22, 1.06, .86, .46, .46, .85);
      // A rune down the arm, for the camera that watches from the side.
      crack(o, [[s * 1.94, 3, .08, 0], [s * 2.02, 2.72, .3], [s * 2.02, 2.56, -.1], [s * 2, 2.24, .16, 0]], .11);
    }
    o.bone(60); ink(o, FACE);
    tube(o, [[0, 3.3, .2, .9, .7], [0, 3.9, .22, 1.34, 1], [0, 5, .16, 1.3, .98], [0, 5.7, .1, .9, .7], [0, 5.85, .1, 0]], far ? 6 : 8, null, .5);
    ink(o, IDOL2); blob(o, [0, 4.3, 1.3], [.36, .32, .36], n, 3);
    if (!far) for (const s of SIDES) { ink(o, IDOL); box(o, s * 1.36, 3.95, .1, .36, 1, .66, .85); }
    // Sleepy lamps: heavy rolled lids, and one is nearly shut.
    for (const s of SIDES) {
      const y = s < 0 ? 4.94 : 4.74;
      ink(o, P.gold, 1.2); spike(o, [s * .58, 4.6, 1.08], [s * .2, 0, 1], .46, .14, 6);
      ink(o, IDOL); tube(o, [[s * .1, y + .06, 1.1, .06], [s * .28, y + .04, 1.16, .26], [s * .9, y - .06, 1.06, .28], [s * 1.12, y - .09, .9, .06]], far ? 4 : 6);
    }
    // Moss for a beard and on one shoulder.
    const moss = (t, h) => (t >> 1) + h & 1 ? MOSS : MOSS2;
    o.bone(72, 0, 4, 1);
    jag(o, [0, 4.04, .98], [[0, -1], [.56, -.76, .12, -.64], [1.14, -.12, .04, -.2], [.62, .1]], far ? 8 : 10, 1, .5, moss);
    o.bone(60);
    if (!far) jag(o, [1.4, 3.5, 0], [[.8, -.12, .1, -.26], [.62, .2], [0, .42]], 6, 1, 1, (t, h) => h ? MOSS2 : MOSS);
    ink(o, P.bark); tube(o, [[-1.36, 3.4, -.05, .3], [-1.54, 4.1, -.08, .17], [-1.72, 4.7, -.08, .18]], 5);
    blob(o, [-1.76, 4.96, -.08], [.86, .5, .84], n, far ? 3 : 4, .14, 21, (t, h) => h ? P.lilac : P.grape);
    ink(o, P.lilac); blob(o, [-1.62, 5.5, -.12], [.54, .42, .54], 5, 3, .1, 22);
    // The crown is far too small and sits askew.
    o.at(.3, 5.66, .15, 0, 1, .05, -.2); ink(o, P.gold, .15, .5);
    jag(o, [0, 0, 0], [[.46, 0], [.44, .26, .08, .36], [.3, .22]], far ? 8 : 10); o.at();
    o.bone(78);
    crack(o, [[-.84, 3.3, .96, 0], [-.48, 2.7, 1.14], [-.7, 2.3, 1.12], [-.12, 1.9, 1.08], [-.24, 1.4, .92, 0]], .12);
    if (!far) crack(o, [[-.3, 5.75, .6, 0], [-.62, 5.5, .78], [-.45, 5.3, .94], [-.8, 5.12, .98, 0]], .11);
    crack(o, [[.5, 3.5, -.95, 0], [.1, 2.9, -1.12], [.45, 2.5, -1.12], [-.1, 1.9, -1.07, 0]], .12);
  }});

  // These two fly nose first along +Z, so their rows turn about Z.
  const along = (o, roll = 0) => o.at(0, 0, 0, 0, 1, Math.PI / 2, roll);
  add('wisps', {top:.6, portrait:{yaw:-.5, pitch:.1, tight:.7}, build(o) {
    o.bone(60); along(o);
    jag(o, [0, 0, 0], [[0, -.5], [.52, -.12, .14, -.42], [.52, .2], [.4, .42], [0, .46]], 8, 1, 1, (t, h) => h > 2 ? [P.lilac, .45] : h > 1 ? [0xa772ff, .5] : [h ? P.grape : 0x6a2fd0, .45]);
    o.at(); ink(o, P.grape, .55);
    tube(o, [[0, .34, .14, .26], [0, .66, -.06, .2], [0, .78, -.56, 0]], 4);
    o.bone(71, 0, 0, -.25); ink(o, P.grape, .5); tube(o, [[0, 0, -.2, .38], [0, .1, -.78, .24], [0, -.02, -1.45, 0]], 4, (t, h) => h ? [P.lilac, .5] : [P.grape, .5]);
    // A scowl and a pout.
    o.bone(60);
    for (const s of SIDES) {
      ink(o, DARK); poly(o, .47, [[.04, .03], [.3, .2], [.3, .02], [.22, -.1], [.1, -.1]], s);
      ink(o, P.white, .4); poly(o, .485, [[.12, .03], [.2, .08], [.2, -.01], [.12, -.01]], s);
    }
    ink(o, DARK);
    for (const s of SIDES) poly(o, .47, [[0, -.16], [0, -.24], [.13, -.33], [.16, -.25]], s);
  }});

  add('stars', {top:.6, portrait:{yaw:-.5, pitch:.1, tight:.7}, build(o) {
    o.bone(60); along(o, Math.PI);
    jag(o, [0, 0, 0], [[0, -.38], [.64, 0, -.22], [.46, .3, -.11], [0, .38]], 10, 1, 1, (t, h) => h > 1 ? [0xffe07a, .6] : [P.gold, .6]);
    o.at();
    // Eyes squeezed shut with joy above a huge grin.
    for (const s of SIDES) {
      ink(o, DARK);
      poly(o, .4, [[.15, .21], [.04, .05], [.1, .03], [.15, .12]], s); poly(o, .4, [[.15, .21], [.15, .12], [.2, .03], [.26, .05]], s);
      ink(o, P.ember, .3); poly(o, .38, [[.24, -.02], [.35, -.02], [.34, -.11], [.25, -.11]], s);
    }
    ink(o, DARK); poly(o, .4, [[-.21, -.02], [.21, -.02], [.16, -.18], [.07, -.27], [-.07, -.27], [-.16, -.18]]);
    ink(o, P.ember, .3); poly(o, .42, [[-.09, -.16], [.09, -.16], [.06, -.25], [-.06, -.25]]);
    ink(o, P.white, .2); poly(o, .42, [[-.15, -.03], [.15, -.03], [.13, -.09], [-.13, -.09]]);
    for (const [x, y, l, c] of [[0, .12, 1, P.ember], [.24, -.14, .7, AMBER], [-.24, -.14, .7, AMBER]]) { o.bone(71, x, y, -.2); ink(o, c, .9); spike(o, [x, y, -.16], [x * .5, y * .5, -1], .26, l, 4); }
  }});

  add('wyvern', {far:true, top:1.9, portrait:{yaw:-.62, pitch:.16, tight:.52, pose:{phase:2.2}}, build(o, far) {
    const n = far ? 6 : 8, belly = (t, h) => t < 2 || t >= n - 2 ? h % 2 ? AMBER : P.gold : P.grape;
    const stripe = (a, b) => (t, h) => t === a || t === b ? h % 2 ? AMBER : P.gold : P.grape;
    o.bone(60);
    tube(o, [[0, 0, -1, .24], [0, -.02, -.4, .46], [0, 0, .1, .52], [0, .02, .55, .46], [0, .1, 1, .26]], n, belly);
    for (const s of SIDES) {
      // Dangling legs with feet that are much too big.
      o.bone(61, s * .3, -.3, -.3); ink(o, P.plum);
      tube(o, ends(far, [[s * .3, -.25, -.3, .2], [s * .42, -.8, -.14, .12], [s * .42, -1, -.2, .16]]), 4);
      ink(o, P.gold); tube(o, [[s * .42, -.98, -.36, .12], [s * .46, -1.02, .12, .3, .14], [s * .46, -1.02, .3, .2, .1], [s * .46, -1.02, .31, 0]], 4);
      o.bone(67, s * .5, .3, .1); wing(o, s, [.34, .3, .1], 2.9, 1.6, [P.lilac], [P.plum], .11, far);
    }
    o.bone(71, 0, 0, -.85);
    ink(o, P.grape); tube(o, [[0, 0, -.7, .32], [0, .06, -1.3, .2], [0, .24, -1.9, .14], [0, .4, -2.3, .1]], far ? 4 : 6, far ? null : stripe(0, 5));
    ink(o, P.plum); tube(o, [[0, .36, -2.15, 0], [0, .46, -2.45, .36, .12], [0, .62, -2.95, 0]], 4);
    o.bone(70, 0, .1, .75);
    tube(o, ends(far, [[0, .05, .6, .36], [0, .42, 1.12, .2], [0, .8, 1.35, .17], [0, 1.1, 1.55, .24]]), 6, stripe(2, 3));
    ink(o, P.grape); blob(o, [0, 1.2, 1.75], [.42, .36, .46], far ? 5 : 7, 4);
    tube(o, [[0, 1.14, 1.9, .3, .24], [0, 1.04, 2.3, .24, .18], [0, 1.02, 2.62, .3, .2], [0, 1.0, 2.75, 0]], far ? 4 : 6);
    // Eyes like a pair of flying goggles, looking two ways at once.
    for (const s of SIDES) {
      const p = [s * .34, 1.46, 1.86], d = norm([s * .3, .3, 1]);
      ink(o, P.gold, .1, .5); tube(o, [[...go(p, d, -.24), 0], [...go(p, d, -.16), .36], [...go(p, d, .14), .42], [...go(p, d, .14), .3]], far ? 6 : 8);
      eye(o, go(p, d, .1), d, .33, P.white, .35, s > 0 ? [.22, .2] : [.2, -.24], far ? 5 : 7);
      if (far) continue;
      ink(o, P.plum); spike(o, [s * .22, 1.4, 1.42], [s * .5, .7, -1], .15, .5, 4);
      ink(o, P.night); spike(o, [s * .13, 1.16, 2.66], [s * .2, .6, 1], .07, .08, 4);
    }
    if (!far) { ink(o, P.bone); box(o, 0, .72, 2.56, .26, .2, .12); }
    o.bone(60); ink(o, P.plum);
    for (const [y, z, r] of [[.46, .55, .2], [.48, .1, .24], [.4, -.4, .22]]) spike(o, [0, y - .06, z], [0, 1, -.6], r * .6, r * 1.8, 4, r);
  }});

  add('dragon', {far:true, top:3, portrait:{yaw:-.62, pitch:.12, tight:.6, pose:{phase:1.7}}, build(o, far) {
    const n = far ? 8 : 12, low = n / 4;
    const hide = (t, h) => t < low || t >= n - low ? h % 2 ? AMBER : P.gold : t === n / 2 || t === n / 2 - 1 || (t * 5 + h * 3) % 7 < 1 ? PLUM2 : P.plum;
    o.bone(60);
    tube(o, [[0, 0, -2, 0], [0, 0, -1.8, .9], [0, 0, -1, 1.68], [0, 0, 0, 1.98], [0, 0, 1, 1.72], [0, 0, 1.8, .95], [0, 0, 2, 0]], n, hide);
    ink(o, P.grape);
    for (const [y, z, r] of [[1.55, 1.05, .36], [1.92, .3, .48], [1.85, -.6, .48], [1.3, -1.45, .4]]) spike(o, [0, y - .1, z], [0, 1, -.5], r * .6, r * 1.7, 4, r);
    for (const s of SIDES) {
      for (const z of [.85, -.8]) {
        o.bone(61, s * 1.2, -1.2, z); ink(o, P.plum);
        tube(o, [[s * 1.1, -1.1, z, .56], [s * 1.5, -1.8, z + .1, .4], [s * 1.56, -2.02, z + .14, .48], [s * 1.57, -2.05, z + .14, 0]].slice(0, far ? 2 : 4), far ? 4 : 5);
        if (!far) { ink(o, P.gold); for (const k of SIDES) spike(o, [s * 1.56 + k * .2, -1.9, z + .44], [k * .2, -.1, 1], .16, .3, 3); }
      }
      o.bone(67, s * 1.2, 1.3, .1); wing(o, s, [1.2, 1.3, .1], 2.25, 1.3, [P.grape], [P.gold], .15, far);
    }
    o.bone(71, 0, 0, -1.5);
    tube(o, [[0, 0, -1.3, 1, .95], [0, -.05, -2.1, .62], [0, .1, -2.9, .38], [0, .45, -3.5, .22]], far ? 6 : 8, (t, h) => t < 2 || t >= (far ? 4 : 6) ? h % 2 ? AMBER : P.gold : P.plum);
    ink(o, P.grape); tube(o, [[0, .4, -3.3, 0], [0, .6, -3.75, .55, .18], [0, .95, -4.3, 0]], 4);
    // Head: cheeks full of fire it is trying to hold in.
    o.bone(70, 0, .5, 1.5); ink(o, P.plum);
    blob(o, [0, .95, 2.5], [1.15, 1, 1.05], far ? 7 : 10, far ? 4 : 5);
    ink(o, PLUM2); blob(o, [0, .85, 3.4], [.74, .46, .5], far ? 6 : 8, far ? 3 : 4);
    for (const s of SIDES) {
      ink(o, P.ember, .35); blob(o, [s * .78, .6, 3], [.56, .52, .56], far ? 5 : 7);
      ink(o, P.ember, 1.4); dome(o, [s * .3, 1.16, 3.66], [s * .2, .6, 1], .17, .14, 5);
      eye(o, [s * .5, 1.66, 2.98], [s * .34, .4, 1], .5, P.white, .35, [-s * .2, .1], far ? 5 : 8, !far);
    }
    if (!far) { ink(o, DARK); tube(o, [[-.4, .64, 3.72, .05], [-.15, .78, 3.87, .09], [.13, .6, 3.85, .09], [.4, .74, 3.72, .05]], 4); }
    ink(o, P.gold, .1, .5);
    for (let i = 0; i < 5; i++) { const q = i * 1.2566; spike(o, [Math.sin(q) * .42, 1.78, 2.35 + Math.cos(q) * .42], [Math.sin(q) * .4, 1, Math.cos(q) * .4], .2, i ? .55 : .75, far ? 3 : 4); }
  }});
})((globalThis.WG = globalThis.WG || {}));
