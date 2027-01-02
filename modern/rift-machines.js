// Human heavies and flyers: chunky wind-up toys with rounded corners, big
// rivets, oversized wheels and headlight eyes. Flyers sit on the origin.
// Humans march to the left, so the camera sees their +X side from above. Faces
// therefore turn toward +X a little, like an actor who plays to the audience.
((WG) => {
  'use strict';
  const {add, PAL:P} = WG.RiftArt, V = WG.V, Q = Math.PI / 2;
  const RUST = 0xd9620c, INK = P.black, CHEAT = .5, GLANCE = .8;
  const both = draw => { draw(-1); draw(1); };
  const ink = (o, color, glow = 0, metal = 0) => o.col(color, 0).mat(glow, metal);
  // Convex polygon turned so its front looks toward dir.
  const face = (o, dir, pts) => {
    const n = V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0]));
    if (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0) pts = [...pts].reverse();
    for (let i = 1; i + 1 < pts.length; i++) o.tri(pts[0], pts[i], pts[i + 1]);
  };
  // Painted shape on a flat front (looking along +Z) at depth z.
  const front = (o, z, pts) => face(o, [0, 0, 1], pts.map(([x, y]) => [x, y, z]));
  // Stacked rectangles [y, width, depth, z shift]. ends: 1 top, 2 bottom, 3 both.
  // paint(side) may set a color: 0 front, 1 right, 2 back, 3 left, 4 the ends.
  const loft = (o, x, y, z, rings, ends = 3, paint) => {
    const k = rings.map(([h, w, d, s = 0]) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a * w / 2, y + h, z + s + b * d / 2]));
    for (let i = 0; i + 1 < k.length; i++) for (let j = 0; j < 4; j++) { if (paint) paint(j); o.quad(k[i][j], k[i][(j + 1) % 4], k[i + 1][(j + 1) % 4], k[i + 1][j]); }
    if (paint) paint(4);
    const t = k[k.length - 1], b = k[0];
    if (ends & 1) o.quad(t[0], t[1], t[2], t[3]);
    if (ends & 2) o.quad(b[3], b[2], b[1], b[0]);
  };
  // Box with soft top and bottom edges.
  const crate = (o, x, y, z, w, h, d, b = .12, ends = 3) => loft(o, x, y, z, [[0, w - b * 2, d - b * 2], [b, w, d], [h - b, w, d], [h, w - b * 2, d - b * 2]], ends);
  // Body lofted along Z from rings [z, rx, ry, lift]. Side j faces the angle
  // j / n of a turn from straight up toward +X. paint(ring, side) sets colors.
  const ringPoint = (r, n, j) => { const a = (j - .5) / n * Math.PI * 2; return [Math.sin(a) * r[1], Math.cos(a) * r[2] + (r[3] || 0), r[0]]; };
  const hull = (o, x, y, z, rings, n = 8, paint) => {
    const k = rings.map(r => Array.from({length:n}, (_, j) => { const p = ringPoint(r, n, j); return [p[0] + x, p[1] + y, p[2] + z]; }));
    for (let i = 0; i + 1 < k.length; i++) for (let j = 0; j < n; j++) {
      const m = (j + 1) % n;
      if (paint) paint(i, j);
      if (rings[i][1] > .001) o.tri(k[i][j], k[i + 1][m], k[i][m]);
      if (rings[i + 1][1] > .001) o.tri(k[i][j], k[i + 1][j], k[i + 1][m]);
    }
  };
  // Polygon painted on such a body. Points are [ring, side], both fractional,
  // where side 2 is the middle of side 2. All points share one side strip.
  const decal = (o, rings, n, lift, pts) => {
    const mid = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
    const at = (u, a) => {
      const i = Math.min(rings.length - 2, Math.floor(u)), f = u - i, j = Math.round(mid[1]), g = a - j + .5;
      const p = V.lerp(ringPoint(rings[i], n, j), ringPoint(rings[i], n, j + 1), g), q = V.lerp(ringPoint(rings[i + 1], n, j), ringPoint(rings[i + 1], n, j + 1), g);
      return V.lerp(p, q, f);
    };
    const e = .05, c = at(...mid), dir = V.norm(V.cross(V.sub(at(mid[0] + e, mid[1]), c), V.sub(at(mid[0], mid[1] + e), c)));
    face(o, dir, pts.map(p => V.add(at(...p), V.mul(dir, lift))));
  };
  // Headlight eye: a lamp with a big pupil. turn swings it from +Z toward +X.
  const eye = (o, x, y, z, r, rim, n = 8, glow = P.white, look = 0, turn = 0) => {
    if (turn) { o.at(x, y, z, turn); x = y = z = 0; }
    ink(o, rim); hull(o, x, y, z, [[-r * .7, 0, 0], [r * .4, r, r]], n);
    ink(o, glow, .55); hull(o, x, y, z, [[r * .4, r, r], [r * .55, 0, 0]], n);
    ink(o, INK); front(o, z + r * .55 + .02, [[-.34, -.5], [.34, -.5], [.38, .34], [-.38, .34]].map(([a, b]) => [x + a * r + look, y + b * r]));
    o.mat(); if (turn) o.at();
  };
  // Wind-up key behind a toy, turning about its own axis.
  const key = (o, x, y, z, r, color, far) => {
    o.bone(76, x, y, z); ink(o, color);
    hull(o, x, y, z - r * .55, [[0, r * .2, r * .2], [r * .6, r * .2, r * .2]], far ? 3 : 4);
    const b = z - r * .5, f = b - r * .3;
    both(s => {
      const ear = [[.08, .2], [.6, .62], [1.05, .3], [1.05, -.3], [.6, -.62], [.08, -.2]].map(([a, c]) => [x + s * a * r, y + c * r]);
      front(o, b, ear); face(o, [0, 0, -1], ear.map(([a, c]) => [a, c, f]));
      if (!far) for (let i = 0; i < 5; i++) { const [a, c] = ear[i], [d, e] = ear[i + 1]; face(o, [(a + d) / 2 - x - s * r * .55, (c + e) / 2 - y, 0], [[a, c, b], [d, e, b], [d, e, f], [a, c, f]]); }
      ink(o, P.slate); face(o, [0, 0, -1], [[.4, 0], [.62, .26], [.84, 0], [.62, -.26]].map(([a, c]) => [x + s * a * r, y + c * r, f - .02])); ink(o, color);
    });
    o.bone(60);
  };
  // Slab cut along X from a convex outline of [z, y] points, front first and
  // then upward. rim(i) sets the color of each edge. inner = false leaves out
  // the side that faces the middle of the model.
  const slab = (o, pts, x0, x1, rim, inner = true) => {
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (rim) rim(i); o.quad([x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]]); });
    if (rim) rim(-1);
    const cap = (x, s) => face(o, [s, 0, 0], pts.map(([z, y]) => [x, y, z]));
    if (inner || x1 > 0) cap(x1, 1);
    if (inner || x0 < 0) cap(x0, -1);
  };

  // Breacher tank. The plow and the headlights make one big grinning face.
  add('tank', {top:2.3, far:true, portrait:{yaw:.55, pitch:.2, tight:.8, pose:{param:0}}, build(o, far) {
    o.bone(60);
    const tread = [[1.32, .42], [1.2, .74], [.95, .88], [-1.1, 1.22], [-1.55, 1.06], [-1.76, .62], [-1.56, .2], [-1.2, 0], [.95, 0], [1.2, .12]];
    both(s => {
      const a = s < 0 ? -1.42 : .8, b = s < 0 ? -.8 : 1.42;
      slab(o, tread, a, b, i => ink(o, i < 0 || i % 2 ? P.slate : P.navy), false);
      // Oversized back wheel, small front wheel.
      for (const [z, y, r] of [[-1.13, .61, .5], [.88, .44, .34]]) {
        ink(o, P.cream); o.at(s * 1.4, y, z, 0, 1, 0, -s * Q).lathe(0, 0, 0, [[r, 0], [r * .85, .14], [0, .14]], far ? 5 : 8);
        if (!far) { ink(o, P.orange); o.lathe(0, .13, 0, [[r * .42, 0], [0, .12]], 4); }
        o.at();
      }
    });
    ink(o, P.cream); loft(o, 0, .3, .1, [[0, 1.7, 3.6], [.74, 1.7, 3.6], [.9, 1.44, 3.1, -.14]], 1);
    // Swept plow. The grin is painted around both corners, so it shows from
    // the side as well.
    const py = [.08, .3, 1.05], pz = [2.2, 2.12, 2.06], edge = [[-1.5, -.6], [-.8, 0], [.8, 0], [1.5, -.6]];
    for (let i = 0; i < 3; i++) {
      const [a, za] = edge[i], [b, zb] = edge[i + 1], at = (x, z, k, d = 0) => [x, py[k], pz[k] + z + d];
      ink(o, P.slate); o.quad(at(a, za, 0), at(b, zb, 0), at(b, zb, 1), at(a, za, 1));
      ink(o, P.orange); o.quad(at(a, za, 1), at(b, zb, 1), at(b, zb, 2), at(a, za, 2));
      o.quad(at(a, za, 2), at(b, zb, 2), at(b, zb, 2, -.24), at(a, za, 2, -.24));
      ink(o, RUST); o.quad(at(b, zb, 0, -.24), at(a, za, 0, -.24), at(a, za, 2, -.24), at(b, zb, 2, -.24));
    }
    const on = (lift, pts) => face(o, [0, 0, 1], pts.map(([x, y]) => [x, y, 2.145 - y * .08 + lift - Math.max(0, Math.abs(x) - .8) * .857]));
    ink(o, INK); on(.03, [[-.8, .34], [.8, .34], [.8, .86], [-.8, .86]]);
    both(s => {
      const x = s * 1.5; ink(o, RUST); face(o, [s, 0, 0], [[x, .08, 1.6], [x, 1.05, 1.46], [x, 1.05, 1.22], [x, .08, 1.36]]);
      ink(o, INK); on(.03, [[s * .8, .34], [s * 1.16, .46], [s * 1.42, .98], [s * .8, .86]]);
      ink(o, P.white);
      on(.06, [[s * .03, .42], [s * .36, .42], [s * .36, .78], [s * .03, .78]]);
      on(.06, [[s * .42, .42], [s * .76, .42], [s * .76, .78], [s * .42, .78]]);
      on(.06, [[s * .84, .43], [s * 1.07, .51], [s * 1.12, .84], [s * .84, .79]]);
      on(.06, [[s * 1.15, .57], [s * 1.32, .9], [s * 1.18, .86]]);
      eye(o, s * .76, 1.29, 1.32, .39, P.slate, far ? 5 : 8, P.white, .05, GLANCE);
    });
    key(o, 0, .87, -1.68, .58, P.orange, far);
    // Round turret and barrel turn about the same ring.
    const tz = -.35;
    o.bone(74, 0, 1.2, tz); ink(o, P.orange);
    o.lathe(0, 1.16, tz, [[.82, 0], [1.02, .34], [.88, .74], [.45, .92], [0, .92]], far ? 7 : 10);
    ink(o, P.cream); o.lathe(0, 2.02, tz - .12, [[.42, 0], [.34, .2], [0, .28]], far ? 5 : 8);
    o.bone(75, 0, 1.2, tz);
    ink(o, P.slate); hull(o, 0, 1.9, tz, [[.5, .24, .24], [1.4, .24, .24]], 6);
    ink(o, P.cream); hull(o, 0, 1.9, tz, [[1.3, .24, .24], [1.42, .37, .37], [1.86, .37, .37], [1.86, .25, .25]], 6);
    ink(o, INK); hull(o, 0, 1.9, tz, [[1.86, .25, .25], [1.7, 0, 0]], 6);
  }});

  // Gun dog. It wags its antenna and lets its tongue hang out.
  add('dogs', {top:1.75, far:true, portrait:{yaw:.85, pitch:.18, tight:.82}, build(o, far) {
    o.bone(60);
    ink(o, P.cream); far ? loft(o, 0, .56, -.3, [[0, .8, 1.3], [.56, .72, 1.22]]) : crate(o, 0, .56, -.3, .8, .56, 1.3, .1);
    ink(o, P.orange); loft(o, 0, .58, .36, [[0, .6, .26], [.5, .7, .3]], 0);
    // Head, snout, nose and tongue, turned at the neck.
    const neck = () => o.at(0, 0, .55, CHEAT);
    neck();
    ink(o, P.cream); crate(o, 0, .66, .25, .94, .74, .68, .1);
    loft(o, 0, .68, .73, [[0, .6, .38], [.32, .52, .34]], 3);
    ink(o, INK); loft(o, 0, .9, .93, [[0, .32, .14], [.2, .28, .12]], 1);
    if (!far) ink(o, P.red), loft(o, .06, .4, .87, [[0, .2, .14, .06], [.3, .28, .12]], 2);
    ink(o, P.slate); loft(o, 0, 1, .28, [[0, .98, .7], [.33, .98, .7]], 0);
    ink(o, P.cyan, 1.1); both(s => front(o, .65, [[s * .06, 1.04], [s * .4, 1.04], [s * .4, 1.29], [s * .06, 1.29]]));
    both(s => {
      o.bone(72, s * .47 * Math.cos(CHEAT) + .2 * Math.sin(CHEAT), 1.38, .55 + .2 * Math.cos(CHEAT) - s * .47 * Math.sin(CHEAT)); ink(o, P.orange);
      loft(o, s * .58, .7, .14, far ? [[0, .24, .46], [.72, .16, .28]] : [[0, .2, .36], [.16, .24, .48], [.72, .16, .28]]);
    });
    o.at();
    o.bone(71, 0, 1, -.9);
    ink(o, P.slate); o.at(0, .98, -.86, 0, 1, -.5); loft(o, 0, 0, 0, [[0, .17, .17], [.56, .13, .13]], 0);
    ink(o, P.cyan, 1); loft(o, 0, .5, 0, [[0, .14, .14], [.14, .32, .32], [.28, .14, .14]], 3); o.at();
    for (const s of [-1, 1]) for (const z of [.34, -.74]) {
      o.bone(61, s * .36, .72, z); ink(o, P.slate);
      loft(o, s * .38, .2, z, [[0, .22, .24], [.5, .28, .34]], 1);
      ink(o, P.orange); loft(o, s * .38, 0, z + .05, [[0, .36, .48], [.24, .28, .34]], 2);
    }
    // The gun clears the head.
    o.bone(63, 0, 1.4, -.4);
    ink(o, P.slate); loft(o, 0, 1.1, -.4, [[0, .56, .76], [.18, .44, .6]], 0);
    ink(o, P.orange); loft(o, 0, 1.27, -.4, [[0, .5, .7], [.46, .4, .58]], 1);
    ink(o, P.slate); hull(o, 0, 1.58, -.4, [[.3, .13, .13], [.95, .13, .13]], far ? 4 : 6);
    hull(o, 0, 1.58, -.4, [[.85, .12, .12], [.92, .2, .2], [1.16, .2, .2], [1.06, 0, 0]], far ? 4 : 6, i => ink(o, i > 1 ? INK : P.orange));
  }});

  // Siege suit. The pilot sits in an open glass bowl behind a huge mustache,
  // and the boxing gloves swing up in an uppercut.
  add('siegesuit', {top:3.2, far:true, portrait:{yaw:.45, pitch:.16, tight:.8}, build(o, far) {
    const n = far ? 5 : 8;
    both(s => {
      o.bone(61, s * .42, 1.15, 0); ink(o, P.slate);
      loft(o, s * .46, .36, -.05, [[0, .34, .38], [.8, .48, .54]], 0);
      ink(o, P.cream); loft(o, s * .5, 0, .1, far ? [[0, .72, 1.04], [.46, .5, .66, -.05]] : [[0, .72, 1.04], [.24, .7, .96], [.46, .46, .56, -.1]]);
    });
    o.bone(60);
    ink(o, P.cream); o.lathe(0, .9, 0, [[.5, 0], [.9, .44], [.86, .84]], far ? 6 : 8);
    ink(o, P.orange); o.lathe(0, 1.72, 0, [[.98, 0], [.98, .18], [.6, .18]], far ? 6 : 8);
    // Bowl: the back half of a bubble, drawn inside and out.
    const arc = [-1.7, -.85, 0, .85, 1.7], bowl = [[.9, 1.88], [1.02, 2.4], [.74, 3]], top = [0, 3.2, -.2], inner = 0x1f7f96;
    const at = ([r, y, z = 0], a, k) => [-Math.sin(a) * r * k, 1.88 + (y - 1.88) * k, z - Math.cos(a) * r * k];
    for (let i = 0; i < 4; i++) {
      const a = arc[i], b = arc[i + 1], mid = (a + b) / 2, out = [-Math.sin(mid), .2, -Math.cos(mid)], back = out.map(v => -v);
      for (const [k, dir, color, glow] of [[1, out, P.cyan, .1], [.95, back, inner, 0]]) {
        ink(o, color, glow);
        for (const m of [0, 1]) face(o, dir, [at(bowl[m], a, k), at(bowl[m], b, k), at(bowl[m + 1], b, k), at(bowl[m + 1], a, k)]);
        face(o, dir, [at(bowl[2], a, k), at(bowl[2], b, k), at(top, 0, k)]);
      }
    }
    // Pilot: big head, flying cap, pink nose, enormous mustache.
    ink(o, P.skin); o.lathe(0, 1.84, .12, [[.36, 0], [.56, .36], [.54, .7]], n);
    ink(o, P.orange); o.lathe(0, 2.5, .12, [[.62, 0], [.54, .34], [0, .54]], n);
    o.at(0, 0, .12, CHEAT);
    ink(o, INK); both(s => front(o, .56, [[s * .1, 2.3], [s * .29, 2.3], [s * .29, 2.5], [s * .1, 2.5]]));
    ink(o, 0xe8805e); loft(o, 0, 2.14, .62, [[0, .26, .28], [.24, .16, .14, -.05]], 1);
    ink(o, P.bark); both(s => { o.at(.62 * Math.sin(CHEAT), 2.06, .12 + .62 * Math.cos(CHEAT), CHEAT + s * Q); hull(o, 0, 0, 0, [[0, .12, .15], [.4, .18, .22, -.08], [.84, .14, .15, .04], [1.0, 0, 0, .44]], 4); o.at(); });
    both(s => {
      // Rocket box behind the shoulder, clear of the pilot's face.
      o.bone(60); loft(o, s * 1.08, 2.28, -.72, [[0, .66, .72], [.7, .6, .72]], 3, j => ink(o, [P.slate, P.cream, P.cream, P.cream, P.orange][j]));
      ink(o, P.orange);
      for (const [a, b] of far ? [[0, .2], [0, .52]] : [[-.16, .2], [.16, .2], [-.15, .52], [.15, .52]]) { o.at(s * 1.08 + a, 2.27 + b, -.37, 0, 1, Q).lathe(0, 0, 0, [[.16, 0], [0, .36]], 4); o.at(); }
      // Arm and boxing glove share one tilted frame.
      o.bone(62, s * 1.02, 1.74, 0); ink(o, P.slate); o.at(s * 1.06, 1.74, -.05, 0, 1, 2.15);
      loft(o, 0, -.15, 0, [[0, .42, .42], [.75, .36, .36]], 2);
      ink(o, P.cream); loft(o, 0, .48, 0, [[0, .46, .46], [.22, .58, .58]], 0);
      ink(o, P.orange); o.lathe(0, .68, 0, [[.36, 0], [.54, .28], [.52, .56], [.26, .8], [0, .8]], far ? 5 : 7);
      if (!far) loft(o, -s * .4, .76, -.24, [[0, .2, .24], [.36, .26, .28]], 1); o.at();
    });
  }});

  // Mortar shell: a fat cartoon bomb. The grumpy face sits between its top and
  // its +X side with the brows toward the tail, so the camera sees it all the
  // way down.
  add('mortar', {top:.45, portrait:{yaw:.85, pitch:.3, tight:.8, pose:{pitch:-1.1}}, build(o) {
    o.bone(60);
    const b = [[-.5, 0, 0], [-.1, .45, .45], [.28, .44, .44], [.52, .24, .24], [.6, 0, 0]], n = 6, roll = -.8;
    o.at(0, 0, 0, 0, 1, 0, Math.PI / 6 + roll);
    hull(o, 0, 0, 0, b, n, i => ink(o, i === 1 || i === 2 ? P.orange : P.slate));
    both(s => {
      const d = (lift, pts) => decal(o, b, n, lift, pts.map(([t, u]) => [u, .5 + s * t]));
      ink(o, P.white); d(.02, [[.08, 1.5], [.84, 1.16], [.84, 1.84], [.08, 1.94]]);
      ink(o, INK); d(.04, [[.14, 1.6], [.46, 1.5], [.46, 1.86], [.14, 1.9]]);
      d(.02, [[0, 2.14], [0, 2.44], [.8, 2.85], [.8, 2.5]]);
      ink(o, P.slate); d(.05, [[.03, 1.4], [.03, 1.66], [.95, 1.3], [.95, 1.02]]);
    });
    o.at(0, 0, 0, 0, 1, 0, roll);
    ink(o, P.cream);
    for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const q = [[.22, -.14], [.36, -.42], [.36, -.66], [.05, -.46]].map(([r, z]) => [x * r, y * r, z]);
      face(o, [x, -y, 0], q); face(o, [-x, y, 0], q);
    }
    o.at();
  }});

  // Swarm drone: a cross bee with one cyan eye.
  add('drones', {top:.35, portrait:{yaw:.6, pitch:.35, tight:.84}, build(o) {
    o.bone(60);
    const b = [[-.56, 0, 0], [-.36, .2, .18], [-.16, .31, .29], [.04, .33, .31], [.22, .26, .24], [.22, 0, 0]];
    hull(o, 0, 0, 0, b, 6, i => ink(o, i % 2 ? P.orange : P.slate));
    o.at(0, 0, .22, CHEAT);
    ink(o, P.cyan, 1); hull(o, 0, 0, 0, [[-.12, .29, .28], [.14, .25, .24], [.23, 0, 0]], 6);
    ink(o, INK); front(o, .25, [[-.09, -.15], [.09, -.15], [.09, .08], [-.09, .08]]);
    // One cross brow over the eye.
    ink(o, P.slate); both(s => {
      const a = [0, .17, .28], c = [s * .27, .3, .2];
      face(o, [0, 0, 1], [[0, .03, .28], [s * .3, .16, .2], c, a]);
      face(o, [0, 1, 0], [a, c, [s * .25, .3, .08], [0, .19, .14]]);
    });
    o.at();
    for (const a of [1, -1]) {
      const w = [.05, 0, -.05 * a];
      both(s => { const p = [.42 * a * s, .36, .42 * s], c = [.2 * a * s, .2, .16 * s], q = [V.add(c, w), V.sub(c, w), V.sub(p, w), V.add(p, w)]; ink(o, P.cream); face(o, [0, 1, 0], q); face(o, [0, -1, 0], q); });
    }
    for (const [x, z] of [[-.42, .42], [.42, .42], [-.42, -.42], [.42, -.42]]) {
      o.bone(65, x, .38, z); ink(o, P.cream);
      const q = [[x - .28, .38, z - .1], [x + .28, .38, z - .1], [x + .28, .38, z + .1], [x - .28, .38, z + .1]];
      face(o, [0, 1, 0], q); face(o, [0, -1, 0], q);
    }
  }});

  // Cannon lying along Z, with a flared muzzle and a dark bore.
  const barrel = (o, x, y, z0, z1, r, n, body, ring) => {
    ink(o, body); hull(o, x, y, 0, [[z0, 0, 0], [z0, r, r], [z1 - r * 1.1, r, r]], n);
    ink(o, ring); hull(o, x, y, 0, [[z1 - r * 1.4, r, r], [z1 - r * 1.1, r * 1.35, r * 1.35], [z1, r * 1.35, r * 1.35], [z1, r * .85, r * .85]], n);
    ink(o, INK); hull(o, x, y, 0, [[z1, r * .85, r * .85], [z1 - r * .5, 0, 0]], n);
  };
  // Warning stripes across a flat panel. pt(u, v) maps the unit square to it.
  const hazard = (o, dir, count, pt) => {
    ink(o, INK);
    for (let i = 0; i < count; i++) { const a = (i + .1) / count, w = .5 / count, k = .4 / count; face(o, dir, [pt(a, 0), pt(a + w, 0), pt(a + w + k, 1), pt(a + k, 1)]); }
  };

  // Colossus: shipping crates, a traffic light face and a cone for a hat.
  add('colossus', {top:6.3, far:true, portrait:{yaw:.42, pitch:.1, tight:.84}, build(o, far) {
    const n = far ? 5 : 8;
    both(s => {
      o.bone(61, s * .7, 1.75, 0); ink(o, P.slate);
      loft(o, s * .68, .7, 0, [[0, .62, .7], [1.1, .66, .74]], 0);
      loft(o, s * .76, 0, .2, [[0, 1.3, 1.9], [.3, 1.3, 1.9]]);
      ink(o, P.orange); loft(o, s * .76, .3, .2, far ? [[0, 1.2, 1.8], [.6, .9, 1.1, -.2]] : [[0, 1.2, 1.8], [.34, 1.16, 1.66], [.6, .84, .94, -.3]], 1);
    });
    o.bone(60);
    // Hips with warning stripes, a cream crate and the big orange container.
    ink(o, P.orange); loft(o, 0, 1.55, 0, [[0, 2, 1.4], [.5, 2, 1.4]], 2);
    hazard(o, [0, 0, 1], 5, (u, v) => [u * 2 - 1, 1.55 + v * .5, .72]);
    if (!far) both(s => hazard(o, [s, 0, 0], 3, (u, v) => [s * 1.02, 1.55 + v * .5, u * 1.4 - .7]));
    ink(o, P.cream); crate(o, 0, 2.05, 0, 2.3, .68, 1.6, .08, 0);
    ink(o, P.orange); crate(o, 0, 2.66, 0, 2.8, 1.4, 1.9, .12);
    if (!far) {
      ink(o, RUST);
      both(s => { for (let i = 0; i < 4; i++) { const z = -.66 + i * .36; face(o, [s, 0, 0], [[s * 1.42, 2.84, z], [s * 1.42, 2.84, z + .18], [s * 1.42, 3.88, z + .18], [s * 1.42, 3.88, z]]); } });
      for (const x of [-1.18, -.8, -.42]) front(o, .97, [[x, 2.84], [x + .2, 2.84], [x + .2, 3.88], [x, 3.88]]);
      // Rivets.
      ink(o, P.slate); both(s => { for (const y of [2.22, 2.5]) { o.at(s * .98, y, .79, 0, 1, Q).lathe(0, 0, 0, [[.13, 0], [0, .1]], 4); o.at(); } });
    }
    key(o, 0, 3.1, -.95, .85, P.cream, far);
    // The driver leans out of a window and waves.
    const wx = .6;
    ink(o, P.cream); loft(o, wx, 2.84, .96, [[0, 1.14, .1], [1.04, 1.14, .1]], 3);
    ink(o, P.navy); front(o, 1.03, [[wx - .44, 2.98], [wx + .44, 2.98], [wx + .44, 3.74], [wx - .44, 3.74]]);
    ink(o, P.skin); loft(o, wx + .1, 2.98, 1.05, [[0, .42, .3], [.36, .44, .34]], 0);
    ink(o, P.cyan); loft(o, wx + .1, 3.34, 1.08, [[0, .54, .46], [.22, .4, .3]], 3);
    if (!far) ink(o, INK), both(s => front(o, 1.24, [[wx + .1 + s * .04, 3.14], [wx + .1 + s * .14, 3.14], [wx + .1 + s * .14, 3.28], [wx + .1 + s * .04, 3.28]]));
    o.bone(71, wx - .32, 3.1, .5); ink(o, P.slate);
    o.at(wx - .32, 2.98, 1.08, 0, 1, .2, .1); loft(o, 0, 0, 0, [[0, .18, .18], [.44, .18, .18]], 0);
    ink(o, P.skin); loft(o, 0, .42, 0, far ? [[0, .28, .24], [.3, .28, .24]] : [[0, .2, .2], [.14, .3, .24], [.3, .22, .2]], 3); o.at();
    // Head: jaw with a smile, lamps for eyes and a red nose.
    o.bone(60); o.at(0, 0, 0, CHEAT * .85);
    ink(o, P.cream); loft(o, 0, 4.04, .05, [[0, 1.3, .96], [.4, 1.56, 1.06]]);
    ink(o, INK); front(o, .6, [[-.6, 4.4], [-.34, 4.16], [.34, 4.16], [.6, 4.4], [.28, 4.3], [-.28, 4.3]]);
    ink(o, P.white); front(o, .62, [[.03, 4.18], [.2, 4.18], [.2, 4.3], [.03, 4.3]]);
    ink(o, P.slate); crate(o, 0, 4.44, 0, 2.06, .98, 1.06, .1);
    both(s => {
      eye(o, s * .58, 4.9, .48, .39, P.navy, n, P.cyan, -s * .05);
      ink(o, P.orange); loft(o, s * .58, 5.27, .66, [[0, .84, .36], [.16, .74, .28, -.04]], 3);
    });
    ink(o, P.red, .8); hull(o, 0, 4.7, 0, [[.5, .17, .17], [.66, .12, .12], [.66, 0, 0]], 6);
    // Traffic cone hat.
    ink(o, P.orange); loft(o, 0, 5.4, 0, [[0, 1, 1], [.12, 1, 1]], 1);
    for (const [y, h, a, b, c] of [[5.52, .26, .36, .28, P.orange], [5.78, .24, .28, .2, P.white], [6.02, .28, .2, .1, P.orange]]) { ink(o, c); o.lathe(0, y, 0, c === P.orange && y > 6 ? [[a, 0], [b, h], [0, h]] : [[a, 0], [b, h]], n); }
    o.at();
    both(s => {
      o.bone(63, s * 1.52, 4.48, 0); ink(o, P.slate); loft(o, s * 1.4, 4.0, -.2, [[0, .5, .9], [.3, .4, .7]], 0);
      barrel(o, s * 1.52, 4.48, -1.3, .95, .34, n, P.slate, P.cream);
      o.bone(62, s * 1.6, 3.6, 0); ink(o, P.slate); loft(o, s * 1.68, 2.6, 0, [[0, .5, .54], [1.1, .56, .66]], 1);
      ink(o, P.cream); far ? loft(o, s * 1.72, 1.95, .05, [[0, .82, .94], [.86, .74, .86]]) : crate(o, s * 1.72, 1.95, .05, .84, .86, .96, .1);
      ink(o, P.orange); o.lathe(s * 1.72, 1.3, .1, [[0, 0], [.36, .02], [.52, .3], [.4, .68]], far ? 5 : 6);
      if (!far) loft(o, s * 1.5, 1.42, .55, [[0, .24, .26], [.34, .28, .3]], 3);
    });
  }});

  // Attack helicopter: an egg with a shark grin, a dorsal fin and a fish tail.
  add('heli', {top:2.1, far:true, portrait:{yaw:.7, pitch:.14, tight:.78}, build(o, far) {
    o.bone(60);
    const n = 8, b = [[-1.1, .36, .36, .24], [-.4, 1.08, 1.02, .04], [.5, 1.3, 1.22, 0], [1.5, 1.16, 1.08, -.02], [2.25, .72, .68, -.12], [2.55, 0, 0, -.16]];
    hull(o, 0, 0, 0, b, n, (i, j) => {
      (i === 2 || i === 3) && (j < 2 || j === 7) ? ink(o, P.cyan, .15, .5) : ink(o, i === 4 ? P.orange : P.cream);
    });
    // Shark grin: it runs from high on each cheek to under the nose.
    const mark = (color, lift, pts) => { ink(o, color); decal(o, b, n, lift, pts); };
    for (const j of [3, 4, 5]) mark(INK, .02, [[4, j - .5], [4, j + .5], [4.6, j + .5], [4.6, j - .5]]);
    for (const a of [3.62, 4.02]) mark(P.white, .03, [[4.58, a], [4.58, a + .36], [4.1, a + .18]]);
    both(s => {
      const d = (color, lift, pts) => mark(color, lift, pts.map(([u, a]) => [u, s > 0 ? a : 8 - a]));
      d(INK, .02, [[2.4, 1.6], [3, 1.8], [3, 2.5], [2.8, 2.5]]); d(INK, .02, [[2.8, 2.5], [3, 2.5], [3, 2.85]]);
      d(INK, .02, [[3, 1.8], [4, 2.4], [4, 2.5], [3, 2.5]]); d(INK, .02, [[3, 2.5], [4, 2.5], [4, 3.5], [3, 2.85]]);
      for (const [u, v, a, c, tip] of [[2.62, 2.97, 1.67, 1.79, 2.38], [3.04, 3.38, 1.83, 2.03, 2.49], [3.44, 3.78, 2.07, 2.27, 2.49]]) d(P.white, .035, [[u, a], [v, c], [(u + v) / 2, tip]]);
      for (const [u, v, a, c, tip] of [[3.1, 3.42, 2.91, 3.12, 2.56], [3.56, 3.88, 3.22, 3.42, 2.8]]) d(P.white, .035, [[u, a], [v, c], [(u + v) / 2, tip]]);
      if (!far) for (const u of [1.1, 1.45]) d(P.slate, .02, [[u, 1.6], [u + .18, 1.6], [u + .18, 2.3], [u, 2.3]]);
      eye(o, s * .68, .78, 1.68, .42, P.slate, far ? 5 : n, P.white, .05, GLANCE);
      // Stub wing and rocket pod.
      o.mat(); ink(o, P.orange); loft(o, s * 1.5, -.42, .2, [[0, 1, .7], [.18, 1, .86]]);
      ink(o, P.slate); hull(o, s * 1.9, -.4, 0, [[-.65, 0, 0], [-.45, .36, .36], [.75, .36, .36], [.75, 0, 0]], far ? 5 : n);
      ink(o, P.orange); for (const [x, y] of far ? [[0, 0]] : [[0, .15], [-.15, -.1], [.15, -.1]]) { o.at(s * 1.9 + x, -.4 + y, .74, 0, 1, Q).lathe(0, 0, 0, [[.15, 0], [0, .34]], 4); o.at(); }
    });
    // Tail boom, fish tail and dorsal fin.
    ink(o, P.cream); hull(o, 0, 0, 0, [[-3, 0, 0, .44], [-2.95, .2, .22, .44], [-.95, .36, .36, .24]], 6);
    ink(o, P.orange);
    slab(o, [[-2.2, .6], [-2.75, 1.4], [-3.12, 1.4], [-2.95, .5]], -.09, .09); slab(o, [[-2.3, .3], [-2.95, .4], [-3.05, -.2], [-2.75, -.2]], -.09, .09);
    slab(o, [[-.05, 1], [-.82, 1.62], [-1.1, 1.56], [-.95, .5]], -.1, .1);
    o.bone(76, 0, .44, -3.1); ink(o, P.slate);
    for (const [w, h] of [[.12, .62], [.62, .12]]) { const q = [[-w, .44 - h, -3.14], [w, .44 - h, -3.14], [w, .44 + h, -3.14], [-w, .44 + h, -3.14]]; face(o, [0, 0, -1], q); front(o, -3.12, q); }
    // Main rotor.
    o.bone(65, 0, 1.85, .45);
    ink(o, P.slate); o.lathe(0, 1.1, .45, [[.22, 0], [.17, .75]], 6);
    for (let i = 0; i < 4; i++) {
      o.at(0, 1.82, .45, i * Q + .4);
      const at = (z, w) => [[-w, 0, z], [w, 0, z], [w, .13, z], [-w, .13, z]], k = [at(.1, .15), at(1.95, .2), at(2.5, .2)];
      k.slice(1).forEach((q, m) => { const p = k[m]; ink(o, m ? P.orange : P.slate); for (let e = 0; e < 4; e += far ? 2 : 1) o.quad(p[e], p[(e + 1) % 4], q[(e + 1) % 4], q[e]); });
      o.quad(...k[2]);
    }
    o.at(); ink(o, P.orange); o.lathe(0, 1.77, .45, [[.36, 0], [.32, .24], [0, .34]], 6);
  }});

  // Gunship: a fat cargo plane with frog eyes, a cargo door smile and three
  // cannons of growing size on its left (+X) side.
  add('gunship', {top:2.3, far:true, portrait:{yaw:.75, pitch:.2, tight:.7}, build(o, far) {
    o.bone(60);
    const n = 12, b = [[-4, 0, 0, .78], [-3.9, .2, .24, .76], [-2, .88, .86, .2], [-1, 1.2, 1.18, 0], [1.9, 1.2, 1.18, 0], [3, 1.12, 1.1, -.02], [3.65, .92, .9, -.06], [4, 0, 0, -.06]];
    hull(o, 0, 0, 0, b, n, (i, j) => i === 5 && (j < 2 || j === 11) ? ink(o, P.cyan, .15, .5) : ink(o, i > 0 && i < 5 && j % 6 === 3 ? P.orange : P.cream));
    const d = (color, glow, lift, pts) => { ink(o, color, glow); decal(o, b, n, lift, pts); };
    for (let j = 4; j < 9; j++) d(INK, 0, .02, [[6.06, j - .5], [6.06, j + .5], [6.48, j + .5], [6.48, j - .5]]);
    ink(o, P.orange); hull(o, 0, 0, 0, [[3.8, .26, .26, -.02], [4.06, .24, .24, -.02], [4.16, 0, 0, -.02]], 6);
    both(s => {
      const m = a => 6 + s * a;
      d(INK, 0, .02, [[6.06, m(2.5)], [6.1, m(3.45)], [6.48, m(2.5)]]);
      // The smile curls up over each cheek.
      d(INK, 0, .02, [[6, m(2.5)], [6, m(1.5)], [5.6, m(2.5)]]);
      d(INK, 0, .02, [[6, m(2.5)], [5.6, m(2.5)], [5.22, m(3.3)], [5.36, m(3.45)], [5.66, m(3.2)], [6, m(3.1)]]);
      d(P.white, 0, .04, [[5.72, m(3.1)], [5.95, m(3.05)], [5.95, m(2.56)], [5.72, m(2.56)]]);
      d(P.white, 0, .04, [[6.16, m(.05)], [6.16, m(.48)], [6.5, m(.48)], [6.5, m(.05)]]);
      eye(o, s * .58, 1.1, 2.7, .52, P.slate, far ? 5 : 8, P.white, .06, GLANCE);
      for (const z of far ? [] : [4.15, 4.5, 4.85]) d(P.cyan, .5, .02, [[z, m(2.72)], [z, m(3.28)], [z + .2, m(3.28)], [z + .2, m(2.72)]]);
    });
    // Wings, tailplane and fin. Sections are [x, y, front, back, half height].
    const wing = (secs, paint) => {
      const k = secs.map(([x, y, f, r, t]) => [[x, y, f], [x, y + t, f - (f - r) * .35], [x, y, r], [x, y - t, f - (f - r) * .35]]);
      for (let i = 0; i + 1 < k.length; i++) { paint(i); for (let e = 0; e < 4; e++) { const q = [k[i][e], k[i + 1][e], k[i + 1][(e + 1) % 4], k[i][(e + 1) % 4]]; face(o, [0, e === 0 || e === 1 ? 1 : -1, 0], q); } }
      face(o, [-1, 0, 0], k[0]); face(o, [1, 0, 0], k[k.length - 1]);
    };
    wing([[-4.5, 1.2, .7, -.3, .1], [-3.9, 1.15, .9, -.45, .14], [0, 1.02, 1.3, -.9, .24], [3.9, 1.15, .9, -.45, .14], [4.5, 1.2, .7, -.3, .1]], i => ink(o, i % 3 ? P.cream : P.orange));
    wing([[-1.8, 1, -3.1, -3.9, .1], [0, 1, -2.7, -3.95, .16], [1.8, 1, -3.1, -3.9, .1]], () => ink(o, P.cream));
    ink(o, P.orange); slab(o, [[-2.3, .9], [-3.2, 2.3], [-3.95, 2.3], [-3.9, .9]], -.12, .12);
    for (const x of [-3.35, -1.95, 1.95, 3.35]) {
      const y = 1.02 + Math.abs(x) * .033;
      o.bone(60); ink(o, P.slate); hull(o, x, y, 0, [[-.5, 0, 0], [.3, .34, .34], [1.55, .3, .3], [1.55, 0, 0]], far ? 5 : 8);
      o.bone(76, x, y, 1.66); ink(o, P.orange); hull(o, x, y, 1.55, [[0, .2, .2], [.4, 0, 0]], far ? 4 : 6);
      ink(o, P.navy);
      for (const [w, h] of [[.11, .68], [.68, .11]]) { const q = [[x - w, y - h, 1.66], [x + w, y - h, 1.66], [x + w, y + h, 1.66], [x - w, y + h, 1.66]]; front(o, 1.66, q); face(o, [0, 0, -1], q); }
    }
    o.bone(60); ink(o, P.slate); loft(o, 1.05, -.5, -.05, [[0, .5, 2.5], [.66, .5, 2.5]]);
    for (const [z, r, x] of [[-.95, .2, 2.3], [-.15, .25, 2.55], [.75, .31, 2.85]]) {
      o.bone(63, 1, -.16, z); o.at(0, -.16, z, Q);
      barrel(o, 0, 0, 1.1, x, r, far ? 5 : 8, P.slate, P.orange); o.at();
    }
  }});
})((globalThis.WG = globalThis.WG || {}));
