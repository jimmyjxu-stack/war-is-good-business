// Rift War infantry, five ranks a side. mystic-0 to mystic-4 and human-0 to
// human-4. A weapon is held on the +X side and points along +Z.
((WG) => {
  'use strict';
  const {add, PAL:P} = WG.RiftArt;
  const WOOD = 0xc98a4b, IRON = 0x7566a8, NIGHT = 0x2a2f8f, ROSY = 0xe88a6a, BOWL = 0x66d3e0;
  const TAU = Math.PI * 2;

  // Joins rings of points into a skin. A ring of radius 0 closes to a point.
  const join = (o, n, rings, radii) => {
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, a = rings[i], b = rings[i + 1];
      if (radii[i] > 0) o.tri(a[k], a[m], b[radii[i + 1] > 0 ? m : k]);
      if (radii[i + 1] > 0) o.tri(a[k], b[m], b[k]);
    }
    return o;
  };
  // Upright turned shape with a flat side to the front. Profile rows are
  // [radius, height] and depth squashes it front to back.
  const turn = (o, n, x, y, z, rows, depth = 1) => join(o, n, rows.map(([r, h]) => Array.from({length:n}, (_, k) => {
    const a = (k - .5) / n * TAU;
    return [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r * depth];
  })), rows.map(r => r[0]));
  // Bent pipe through points [x, y, z, radius]. Repeat a point to cap it.
  const pipe = (o, n, pts) => {
    let ex = [1, 0, 0];
    const far = (i, step) => { let j = i; while (pts[j + step]) { j += step; if (Math.hypot(...[0, 1, 2].map(a => pts[j][a] - pts[i][a])) > .001) return pts[j]; } return pts[i]; };
    join(o, n, pts.map((p, i) => {
      const a = far(i, -1), b = far(i, 1), t = WG.V.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const d = ex[0] * t[0] + ex[1] * t[1] + ex[2] * t[2];
      ex = WG.V.norm(ex.map((v, c) => v - t[c] * d));
      const ez = WG.V.cross(ex, t);
      return Array.from({length:n}, (_, k) => {
        const g = (k - .5) / n * TAU, s = Math.sin(g) * p[3], c = Math.cos(g) * p[3];
        return [0, 1, 2].map(v => p[v] + ex[v] * s + ez[v] * c);
      });
    }), pts.map(p => p[3]));
  };
  const orb = (o, n, x, y, z, r, depth = 1) => turn(o, n, x, y, z, [[0, -r], [r * .86, -r * .5], [r * .86, r * .5], [0, r]], depth);
  // Low dome on a surface that faces front, turned by yaw and pitch. Used for
  // eyes, lenses and lamps.
  const stud = (o, n, x, y, z, r, d, yaw = 0, pitch = 0, depth = 1) => {
    o.at(x, y, z, yaw, 1, Math.PI / 2 + pitch);
    turn(o, n, 0, 0, 0, [[r, 0], [0, d]], depth);
    o.at();
  };
  // Star with a raised middle on both faces, standing in the XY plane.
  const star = (o, points, r, k, d, both = true) => {
    const rim = Array.from({length:points * 2}, (_, i) => { const a = i / points * Math.PI, q = i % 2 ? r * k : r; return [Math.sin(a) * q, Math.cos(a) * q, 0]; });
    rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length]; o.tri(b, a, [0, 0, d]); if (both) o.tri(a, b, [0, 0, -d]); });
  };
  // Sun mask facing front: a low dome of radius k, with solid rays of the given
  // lengths that sweep backward.
  const sun = (o, rays, k, far) => {
    const n = rays.length, at = (i, r, z) => { const a = i / n * TAU; return [Math.sin(a) * r, Math.cos(a) * r, z]; };
    rays.forEach((len, i) => {
      const a = at(i - .5, k, .3), b = at(i + .5, k, .3), tip = at(i, len, -.06), back = at(i, k * .9, .02);
      o.tri(b, a, [0, 0, .5]).tri(a, b, tip);
      if (!far) o.tri(back, a, tip).tri(b, back, tip);
    });
  };
  // Flat painted diamond facing front.
  const gem = (o, r, h = r, x = 0, y = 0, z = 0) => o.quad([x - r, y, z], [x, y - h, z], [x + r, y, z], [x, y + h, z]);
  // Moves the brush onto one stave of an eight or six sided body of radius r,
  // leaning back by `lean`.
  const stave = (o, n, k, y, r, lean = 0) => { const a = k / n * TAU, q = r * Math.cos(Math.PI / n) + .015; o.at(Math.sin(a) * q, y, Math.cos(a) * q, a, 1, -lean); };
  // Upright painted rectangle facing front.
  const card = (o, w, h, x = 0, y = 0, z = 0) => o.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]);
  const hoop = (o, n, y, r, h = .14, d = .08) => turn(o, n, 0, y, 0, [[r, 0], [r + d, h / 2], [r, h]]);
  const legs = (o, far, leg, boot, x = .22, w = 1) => {
    for (const s of [-1, 1]) {
      o.bone(61, s * x, .6, 0);
      if (far) { o.col(boot); turn(o, 4, s * x, 0, .03, [[.25 * w, 0], [.19 * w, .5]]); continue; }
      o.col(boot).box(s * x, 0, .07, .33 * w, .25, .5 * w, .8);
      if (leg) { o.col(leg); turn(o, 4, s * x, .2, 0, [[.2 * w, 0], [.2 * w, .4]]); }
    }
    o.bone(60);
  };
  // Sleeve and mitten from shoulder to hand. The cuff stops short of the hand
  // so it never pokes through. The caller sets the joint.
  const arm = (o, far, from, to, sleeve, hand, r = .15, grip = .2, elbow = 0) => {
    const mid = elbow || [(from[0] * .6 + to[0] * .4) * 1.06, (from[1] + to[1]) / 2 - .05, (from[2] + to[2]) / 2 - .04];
    const d = WG.V.norm(to.map((v, i) => v - mid[i])), cuff = to.map((v, i) => v - d[i] * (far ? .04 : .11));
    o.col(sleeve); pipe(o, far ? 3 : 5, far ? [[...(elbow || from), r], [...cuff, r]] : [[...from, .13], [...mid, .15], [...cuff, r + .01]]);
    o.col(hand);
    if (far) turn(o, 3, ...to, [[0, -grip * 1.1], [grip * 1.2, grip * .6]]); else orb(o, 5, ...to, grip);
  };
  // A pair of toy eyes: white buttons with flat pupils. `look` shifts the gaze.
  const eyes = (o, far, x, y, z, r, yaw = .2, pitch = 0, look = 0, white = P.white) => {
    for (const s of [-1, 1]) {
      if (far) { o.col(P.black).at(s * x, y, z - .01, s * yaw, 1, pitch); card(o, r * .8, r * 1.5); continue; }
      o.at(s * x, y, z, s * yaw, 1, Math.PI / 2 + pitch).col(white).mat(.15); turn(o, 6, 0, 0, 0, [[r * .9, -.12], [r, .02], [0, .03]]);
      o.col(P.black).mat(); turn(o, 6, look * r - s * r * .16, .035, 0, [[r * .52, 0], [0, .01]]);
    }
    o.at().mat();
  };
  const nose = (o, y, z, r) => { o.at(0, y, z, 0, 1, Math.PI / 2).col(ROSY); turn(o, 5, 0, 0, 0, [[r, -.06], [r * .9, r * .8], [0, r * 1.2]]); o.at(); };
  const hold = (o, x, y = 1.06) => o.bone(62, x, y, 0);

  // Volunteer: a round apprentice who borrowed the kitchen.
  add('mystic-0', {far:true, top:2.3, portrait:{yaw:-.55, pitch:.14, tight:.76}, build(o, far) {
    const n = far ? 5 : 8;
    legs(o, far, P.bark, P.bark);
    o.col(P.plum); turn(o, n, 0, .4, 0, far ? [[.5, 0], [.66, .25], [.34, .8]] : [[.5, 0], [.64, .2], [.55, .52], [.3, .78]]);
    if (!far) {
      o.col(P.gold); hoop(o, 8, .58, .62);
      o.col(P.grape); stave(o, 8, 0, .9, .57, .2); o.quad([-.14, -.12, 0], [.1, -.14, 0], [.13, .1, 0], [-.11, .13, 0]); o.at();
    }
    o.col(P.skin); turn(o, far ? 6 : 8, 0, 1.06, 0, far ? [[.4, 0], [.52, .62]] : [[0, 0], [.42, .08], [.52, .36], [.5, .64]]);
    eyes(o, far, .185, 1.45, .48, .17);
    if (!far) {
      nose(o, 1.33, .5, .11);
      stave(o, 8, 0, 1.2, .445, -.34); o.col(P.night); card(o, .27, .11); o.col(P.white); card(o, .1, .1, .05, .01, .01); o.at();
    }
    // The saucepan sits askew, with its handle out behind like a ponytail.
    o.at(.01, 1.6, -.02, 0, 1, -.08, -.14).col(P.gold).mat(0, .5); turn(o, far ? 6 : 8, 0, 0, 0, [[.68, 0], [.61, .13]]);
    o.col(IRON); turn(o, far ? 6 : 8, 0, .13, 0, far ? [[.61, 0], [.56, .42], [0, .42]] : [[.61, 0], [.6, .34], [.52, .43], [0, .43]]);
    o.col(WOOD).mat(); pipe(o, far ? 3 : 4, [[-.24, .12, -.5, .1], [-.66, .24, -1.2, .14], ...(far ? [] : [[-.66, .24, -1.2, 0]])]);
    o.at();
    hold(o, -.46); arm(o, far, [-.42, 1.04, 0], [-.7, .76, .16], P.plum, P.skin);
    hold(o, .46); arm(o, far, [.42, 1.04, 0], [.56, .88, .42], P.plum, P.skin);
    o.col(WOOD); pipe(o, far ? 3 : 4, [[.6, .78, .16, .08], [.38, 1.05, .86, .08]]);
    o.at(.33, 1.14, 1.06, -.2, 1, .25); turn(o, far ? 4 : 6, 0, 0, 0, far ? [[0, -.14], [.25, .02]] : [[0, -.16], [.25, 0], [.22, .06], [0, .04]], 1.4);
    o.col(P.grape).mat(1); turn(o, far ? 4 : 5, 0, .02, 0, [[.18, 0], [0, .18]]);
    o.mat().at().bone(60);
  }});

  // Acolyte: all hat. He cut two holes in it to see out.
  add('mystic-1', {far:true, top:2.3, portrait:{yaw:-.42, pitch:.04, tight:.78}, build(o, far) {
    legs(o, far, 0, P.gold, .2, .95);
    o.col(P.plum); turn(o, far ? 5 : 7, 0, .16, 0, far ? [[.56, 0], [.3, .7]] : [[.58, 0], [.46, .3], [.3, .7]]);
    if (!far) { o.col(P.gold); turn(o, 7, 0, .12, 0, [[.62, 0], [.57, .15]]); }
    o.col(ROSY); if (far) stud(o, 5, 0, .8, .4, .2, .36); else { nose(o, .8, .52, .21); o.col(P.skin); orb(o, 5, 0, .84, .14, .38); }
    hold(o, -.34, .8); arm(o, far, [-.28, .8, 0], [-.6, .52, .2], P.plum, P.skin);
    hold(o, .34, .8); arm(o, far, [.28, .8, 0], [.52, .62, .5], P.plum, P.skin);
    o.col(P.bark); pipe(o, far ? 3 : 4, [[.58, .36, .3, .08], [.42, .94, 1, .07]]);
    if (!far) { o.col(P.gold); pipe(o, 5, [[.45, .86, .88, .07], [.4, 1, 1.07, .19]]); }
    o.col(P.grape).mat(1.1); far ? turn(o, 4, .38, 1.12, 1.12, [[0, -.24], [.24, 0], [0, .24]]) : orb(o, 6, .38, 1.12, 1.14, .21); o.mat();
    // The hat hangs from its brim, so it whips back when he casts.
    o.bone(72, 0, 1, 0).col(P.grape);
    o.at(0, .97, 0, 0, 1, -.1); turn(o, far ? 6 : 8, 0, 0, 0, far ? [[0, .06], [.96, 0], [.5, .17]] : [[.3, .08], [.94, 0], [.97, .07], [.52, .18]]); o.at();
    pipe(o, far ? 5 : 8, far ? [[0, 1, 0, .62], [-.06, 1.85, -.12, .36], [-.32, 2.16, -.34, .2], [-.64, 1.96, -.58, 0]] : [[0, 1.2, 0, .605], [0, 1.52, -.04, .47], [-.08, 1.9, -.14, .33], [-.32, 2.17, -.32, .21], [-.58, 2.08, -.48, .13]]);
    o.col(P.gold);
    if (far) for (const t of [0, Math.PI]) { o.at(-.68, 1.84, -.58, t - .7).mat(.6); gem(o, .3); }
    else { turn(o, 8, 0, 1.04, 0, [[.65, 0], [.6, .23]]); o.at(-.7, 1.84, -.56, -.6, 1, 0, .2).mat(.35); star(o, 5, .36, .52, .14); }
    o.at().mat();
    if (far) { for (const s of [-1, 1]) { o.at(s * .22, 1.5, .5, s * .3, 1, -.3).col(P.white).mat(.3); gem(o, .18, .2); o.col(P.black).mat(); gem(o, .08, .11, 0, 0, .02); } } else eyes(o, far, .21, 1.47, .46, .17, .36, -.42, 0, P.spark);
    o.at().mat().bone(60);
  }});

  // Rune guard: a stone barrel with a bucket on top.
  add('mystic-2', {far:true, top:2.3, portrait:{yaw:-.5, pitch:.14, tight:.76}, build(o, far) {
    legs(o, far, P.plum, P.plum, .27, 1.15);
    o.col(P.stone); turn(o, far ? 6 : 8, 0, .34, 0, far ? [[.58, 0], [.8, .46], [.46, .92]] : [[.54, 0], [.74, .2], [.8, .48], [.74, .74], [.48, .92]]);
    if (!far) { o.col(P.gold).mat(0, .4); hoop(o, 8, .42, .68, .12); }
    // Glowing glyphs: a ringed diamond in front, a zigzag on each side.
    o.mat(1).col(P.grape);
    if (far) { stave(o, 6, 0, .82, .8); gem(o, .24, .26); }
    else {
      stave(o, 8, 0, .83, .81);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) a * b < 0 ? o.quad([a * .25, 0, 0], [a * .15, 0, 0], [0, b * .15, 0], [0, b * .25, 0]) : o.quad([0, b * .25, 0], [0, b * .15, 0], [a * .15, 0, 0], [a * .25, 0, 0]);
      gem(o, .08);
      for (const k of [-1, 1]) { stave(o, 8, k, .83, .81); for (const [x, y, e] of [[-.13, .25, .13], [.13, .12, -.13], [-.13, -.01, .13]]) { const q = [[x, y, 0], [x, y - .13, 0], [e, y - .26, 0], [e, y - .13, 0]]; x < e ? o.quad(...q) : o.quad(...q.reverse()); } }
    }
    o.at().mat().col(P.grape); turn(o, far ? 5 : 8, 0, 1.22, 0, far ? [[.5, 0], [.38, .68], [0, .68]] : [[.5, 0], [.39, .68], [0, .7]]);
    if (!far) { o.col(P.gold).mat(0, .4); hoop(o, 8, 1.2, .5); o.mat(); }
    o.col(P.night).at(0, 1.58, .42, 0, 1, -.16); o.quad([-.3, -.1, 0], [.3, -.1, 0], [.27, .12, .0], [-.27, .12, 0]); o.at();
    o.col(P.gold).mat(.9); for (const s of [-1, 1]) if (far) { o.at(s * .13, 1.59, .45); gem(o, .1); o.at(); } else stud(o, 5, s * .13, 1.59, .41, .09, .05);
    o.mat().col(P.bone); for (const s of [-1, 1]) pipe(o, far ? 3 : 5, far ? [[s * .3, 1.68, 0, .17], [s * .76, 1.82, 0, .14], [s * .8, 2.3, 0, 0]] : [[s * .34, 1.68, 0, .15], [s * .66, 1.7, 0, .14], [s * .84, 1.94, 0, .11], [s * .78, 2.3, 0, 0]]);
    hold(o, -.66); arm(o, far, [-.6, 1.02, 0], [-.94, .64, .14], P.plum, P.gold, .17, .2);
    hold(o, .66); arm(o, far, [.6, 1.02, 0], [.76, .78, .46], P.plum, P.gold, .17, .2);
    o.col(P.bark); pipe(o, far ? 3 : 4, [[.84, .62, .1, .09], [.52, 1.06, .96, .09]]);
    o.at(.48, 1.12, 1.06, -.3, 1, -.44).col(P.slate2).box(0, -.27, 0, .74, .54, .44);
    o.col(P.grape).mat(1); if (!far) for (const x of [-.18, .18]) gem(o, .14, .18, x, 0, .23);
    for (const s of far ? [-1] : [-1, 1]) { o.at(.48 + s * .38 * Math.cos(.3), 1.12, 1.06 + s * .38 * Math.sin(.3), s * Math.PI / 2 - .3); gem(o, .15); }
    o.at().mat().bone(60);
  }});

  // Star seer: the telescope never comes off his face.
  add('mystic-3', {far:true, top:2.5, portrait:{yaw:-.55, pitch:.1, tight:.76}, build(o, far) {
    const n = far ? 6 : 8;
    legs(o, far, 0, P.gold, .2, .95);
    o.bone(72, 0, 1.3, 0).col(NIGHT); turn(o, n, 0, .14, 0, far ? [[.64, 0], [.32, 1.16]] : [[.66, 0], [.48, .5], [.34, 1.16]]);
    o.col(P.gold); if (!far) hoop(o, 8, .1, .63, .14, .06);
    o.mat(.4);
    for (const [k, y, r] of far ? [[0, .6, .2], [3, .7, .26], [1, .75, .16]] : [[0, .42, .15], [1, .74, .13], [-1, .7, .15], [-2, .44, .14], [2, .46, .15], [3, .8, .13], [-3, .74, .14], [4, .46, .18]]) {
      const low = y < .64, q = far ? .64 - (y - .14) * .276 : low ? .66 - (y - .14) * .36 : .48 - (y - .64) * .212;
      stave(o, n, k, y, q, far ? .24 : low ? .32 : .19); far ? gem(o, r) : star(o, 4, r, .42, .025, false);
    }
    o.at().mat().bone(60);
    // Collar: tall points at the sides and a dip behind the head.
    const rim = [[2.2, .46, 1.42], [1.6, .72, 1.85], [.95, .76, 2.5], [0, .58, 1.95], [-.95, .76, 2.5], [-1.6, .72, 1.85], [-2.2, .46, 1.42]].filter((_, i) => !far || i !== 1 && i !== 5);
    for (let i = 0; i + 1 < rim.length; i++) {
      const [a, r, y] = rim[i], [b, q, h] = rim[i + 1], put = (g, s, t) => [Math.sin(g) * s, t, -Math.cos(g) * s];
      o.col(P.grape).quad(put(b, .36, 1.2), put(a, .36, 1.2), put(a, r, y), put(b, q, h));
      o.col(NIGHT).quad(put(b, .42, 1.2), put(b, q + .05, h), put(a, r + .05, y), put(a, .42, 1.2));
    }
    o.col(P.lilac); far ? turn(o, 5, 0, 1.64, 0, [[.4, -.2], [.36, .22], [0, .42]]) : orb(o, 7, 0, 1.64, .02, .42);
    o.col(P.bone).mat(.2).bone(72, 0, 1.5, .2); pipe(o, far ? 3 : 5, [[0, 1.52, .32, .3], [0, .8, .56, 0]]); o.mat().bone(60);
    o.col(P.gold).mat(0, .6); pipe(o, far ? 5 : 8, far ? [[0, 1.68, .2, .22], [0, 1.76, .92, .4]] : [[0, 1.68, .25, .25], [0, 1.71, .55, .25], [0, 1.71, .55, .33], [0, 1.75, .92, .4], [0, 1.75, .92, .3]]);
    o.mat(.5).col(P.spark); stud(o, far ? 5 : 8, 0, 1.75, .9, far ? .38 : .34, .07, 0, -.11);
    o.mat().col(P.night); if (far) { o.at(0, 1.76, .99, 0, 1, -.11); gem(o, .17); o.at(); } else { o.at(0, 1.755, .965, 0, 1, -.11); star(o, 5, .19, .5, .03, false); o.at(); }
    hold(o, -.46); arm(o, far, [-.28, 1.12, 0], [-.68, .84, .2], NIGHT, P.lilac, .19);
    hold(o, .46); arm(o, far, [.28, 1.12, 0], [.58, .88, .42], NIGHT, P.lilac, .19);
    o.col(P.bark); pipe(o, far ? 3 : 4, [[.68, .66, .16, .07], [.44, 1.02, .84, .07]]);
    // Crescent moon on a stick.
    o.at(.4, 1.14, .98, -.72, 1, 0, .35).col(P.gold).mat(.5);
    pipe(o, far ? 3 : 4, (far ? [-2, 0, 2] : [-2.3, -1.1, 0, 1.1, 2.3]).map(a => [Math.cos(a) * .22, Math.sin(a) * .22, 0, [.14, .11, 0][Math.round(Math.abs(a) * .87)]]));
    o.at().mat().bone(60);
  }});

  // Ascended: too grand for legs, in a sun mask two sizes too large.
  add('mystic-4', {far:true, top:2.6, portrait:{yaw:-.5, pitch:.1, tight:.72}, build(o, far) {
    o.bone(68, 0, 1, 0).col(P.plum);
    pipe(o, far ? 5 : 8, far ? [[0, .36, -1.25, 0], [0, .48, -.2, .42], [0, .95, 0, .34]] : [[0, .5, -1.3, 0], [0, .34, -.78, .2], [0, .46, -.25, .42], [0, .92, 0, .36]]);
    o.col(P.lilac).mat(.45); turn(o, far ? 5 : 8, 0, .9, 0, far ? [[.34, 0], [.26, .42]] : [[.36, 0], [.44, .22], [.26, .42]]);
    far ? turn(o, 4, 0, 1.72, -.08, [[0, -.4], [.42, 0], [0, .4]]) : orb(o, 7, 0, 1.72, -.06, .42);
    o.mat(0, .5).col(P.gold); if (!far) hoop(o, 8, .84, .36, .14, .06);
    // The mask is a dome whose rays sweep back round the head, so it still
    // looks like a sun from the side.
    o.mat(.28, .3).at(0, 1.72, 0, 0, 1, -.06); sun(o, far ? [.88, .82, .78, .62, .62, .78, .82] : [.9, .8, .8, .74, .62, .62, .74, .8, .8], .47, far);
    // Sleepy eyes and a smug smile.
    o.mat().col(P.plum);
    for (const s of [-1, 1]) o.at(s * .2, 1.79, .44, s * .3, 1, -.14, s * -.12).quad([-.14, -.06, 0], [.14, -.06, 0], [.14, .06, 0], [-.14, .06, 0]);
    if (!far) { const lip = [[-.2, .08], [-.11, -.02], [.11, -.02], [.2, .08]]; o.at(0, 1.55, .45, 0, 1, .2); for (let i = 0; i < 3; i++) { const [a, b] = [lip[i], lip[i + 1]]; o.quad([a[0], a[1] - .04, 0], [b[0], b[1] - .04, 0], [b[0] * .8, b[1] + .04, 0], [a[0] * .8, a[1] + .04, 0]); } }
    o.at();
    o.mat(.45); arm(o, far, [-.34, 1.14, 0], [-.78, 1.18, .2], P.lilac, P.lilac);
    hold(o, .4, 1.14); arm(o, far, [.3, 1.14, 0], [.52, 1.12, .58], P.lilac, P.lilac);
    o.col(P.white).mat(1).at(.36, 1.22, .98, -.5); far ? turn(o, 4, 0, 0, 0, [[0, -.26], [.2, 0], [0, .26]]) : star(o, 4, .32, .42, .16);
    // Two gold hoops tilt against each other round his waist.
    for (const s of [-1, 1]) {
      o.bone(69, 0, .6, 0).at(0, .6, 0, .6, 1, 0, s * .26).col(P.gold).mat(.3, .5);
      turn(o, far ? 8 : 10, 0, 0, 0, far ? [[.9, 0], [.7, .03]] : [[.74, 0], [.9, -.06], [.9, .07], [.74, 0]]);
    }
    o.at().mat().bone(60);
  }});

  // Volunteer: brave, mostly. The hat was guarding a pothole this morning.
  add('human-0', {far:true, top:2.7, portrait:{yaw:-.5, pitch:.1, tight:.78}, build(o, far) {
    legs(o, far, P.cream, P.slate);
    o.col(P.cream); turn(o, far ? 5 : 8, 0, .42, 0, far ? [[.5, 0], [.56, .46]] : [[.48, 0], [.58, .18], [.5, .46]]);
    o.col(P.slate); turn(o, far ? 5 : 8, 0, .88, 0, [[far ? .56 : .5, 0], [.32, .28]]);
    if (!far) for (const s of [-1, 1]) {
      o.col(P.cream); o.quad([s * .2 - .08, .86, .48], [s * .2 + .08, .86, .48], [s * .2 + .08, 1.15, .32], [s * .2 - .08, 1.15, .32]);
      o.quad([s * .2 + .08, .86, -.48], [s * .2 - .08, .86, -.48], [s * .2 - .08, 1.15, -.32], [s * .2 + .08, 1.15, -.32]);
      o.col(P.orange).at(s * .2, .84, .505); card(o, .15, .15); o.at();
    }
    o.col(P.skin); turn(o, far ? 6 : 8, 0, 1.06, 0, far ? [[.4, 0], [.52, .62]] : [[0, 0], [.42, .08], [.52, .34], [.5, .66]]);
    eyes(o, far, .19, 1.44, .48, .18);
    if (!far) { nose(o, 1.25, .48, .1); stave(o, 8, 0, 1.13, .44, -.3); o.col(P.navy); card(o, .2, .07); o.at(); }
    o.at(0, 1.64, -.03, 0, 1, -.08, .07).col(P.orange);
    if (far) turn(o, 4, 0, 0, 0, [[.82, 0], [.3, .22]]); else o.box(0, 0, 0, 1.16, .13, 1.16, .94);
    const m = far ? 5 : 8;
    turn(o, m, 0, .12, 0, [[.44, 0], [.34, .28]]);
    o.col(P.white); turn(o, m, 0, .4, 0, [[.34, 0], [.24, .27]]);
    o.col(P.orange); turn(o, m, 0, .67, 0, far ? [[.24, 0], [0, .4]] : [[.24, 0], [.14, .3], [0, .32]]);
    o.at();
    hold(o, -.46); arm(o, far, [-.4, 1.04, 0], [-.7, .74, .14], P.slate, P.skin);
    hold(o, .46); arm(o, far, [.4, 1.04, 0], [.54, .88, .42], P.slate, P.skin);
    // Pop gun with its cork in.
    if (!far) { o.col(WOOD); pipe(o, 4, [[.6, .74, .06, .17], [.48, .98, .5, .1]]); }
    o.col(P.steel); pipe(o, far ? 3 : 6, far ? [[.55, .86, .2, .13], [.36, 1.14, 1.02, .2]] : [[.5, .96, .4, .13], [.39, 1.1, .86, .13], [.36, 1.14, 1.02, .21]]);
    o.col(P.orange); pipe(o, far ? 3 : 6, [...(far ? [] : [[.36, 1.14, 1.02, .21]]), [.36, 1.14, 1.02, .13], [.32, 1.19, 1.2, .15], [.32, 1.19, 1.2, 0]]);
    o.bone(60);
  }});

  // Rifleman: helmet first, soldier second.
  add('human-1', {far:true, top:2.3, portrait:{yaw:-.5, pitch:.1, tight:.74}, build(o, far) {
    const n = far ? 6 : 8;
    legs(o, far, P.cream, P.slate);
    o.col(P.slate); turn(o, far ? 5 : 8, 0, .42, 0, far ? [[.5, 0], [.56, .25], [.32, .72]] : [[.5, 0], [.56, .22], [.52, .5], [.32, .72]]);
    if (!far) { o.col(P.orange); turn(o, 8, 0, .5, 0, [[.57, 0], [.585, .13]]); }
    o.col(P.skin); turn(o, n, 0, 1.04, 0, far ? [[.4, 0], [.48, .5]] : [[.4, .06], [.5, .3], [.5, .6]]);
    const dome = far ? [[.7, 0], [.62, .42], [0, .8]] : [[.5, .02], [.7, 0], [.72, .1], [.66, .42], [.42, .72], [0, .79]];
    o.at(0, 1.56, -.04, 0, 1, -.14).col(P.orange); turn(o, n, 0, 0, 0, dome);
    // A racing stripe over the top, front facet and back facet.
    o.col(P.cream);
    for (const t of [0, Math.PI]) {
      const c = Math.cos(Math.PI / n), path = dome.slice(far ? 0 : 1).map(([r, h], i, all) => [r * c + (r && .015), h + (i < all.length - 1 ? 0 : .015)]);
      o.at(0, 1.56, -.04, t, 1, t ? .14 : -.14);
      for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]]; o.quad([-.11, a[1], a[0]], [.11, a[1], a[0]], [.11, b[1], b[0]], [-.11, b[1], b[0]]); }
    }
    if (far) { o.at(0, 1.43, .52).col(P.slate); card(o, .96, .34); o.col(P.cyan).mat(.6); for (const s of [-1, 1]) card(o, .32, .22, s * .22, 0, .03); }
    else for (const s of [-1, 1]) {
      o.at(s * .23, 1.42, .42, s * .18, 1, Math.PI / 2).col(P.slate).mat(); turn(o, 6, 0, 0, 0, [[.28, .04], [.19, .17]]);
      o.col(P.cyan).mat(.5); turn(o, 6, 0, .165, 0, [[.2, 0], [0, .05]]);
    }
    o.at().mat(); if (!far) nose(o, 1.22, .46, .1);
    // Both hands stay on the toy rifle.
    hold(o, .46); arm(o, far, [-.4, 1.04, 0], [.16, .84, .74], P.cream, P.skin, .15, .18, [-.5, .82, .44]); arm(o, far, [.4, 1.04, 0], [.54, .76, .3], P.cream, P.skin);
    o.at(.42, .94, .46, -.1, 1, -.16).col(P.orange); o.box(0, -.13, -.1, .24, .28, .74);
    o.col(P.slate); pipe(o, far ? 3 : 5, far ? [[0, .02, .2, .15], [0, .02, .78, .18]] : [[0, .02, .25, .13], [0, .02, .58, .13], [0, .02, .62, .19], [0, .02, .8, .19], [0, .02, .8, 0]]);
    if (!far) o.box(0, -.34, .02, .16, .24, .2);
    o.at().bone(60);
  }});

  // Exo trooper: more fist than trooper.
  add('human-2', {far:true, top:2.2, portrait:{yaw:-.35, pitch:.12, tight:.74}, build(o, far) {
    legs(o, far, P.slate, P.cream, .3, 1.25);
    o.col(P.slate); turn(o, far ? 5 : 8, 0, .46, 0, far ? [[.4, 0], [.66, .55], [.4, .76]] : [[.38, 0], [.46, .2], [.66, .56], [.4, .76]], .85);
    if (!far) { o.col(P.orange); stave(o, 8, 0, .86, .5, -.4); gem(o, .17, .2); o.at().col(P.cream).box(0, .68, -.58, .62, .5, .3, .85); }
    o.col(P.cream); far ? turn(o, 5, 0, 1.2, .08, [[.42, 0], [.46, .44], [0, .76]]) : turn(o, 8, 0, 1.16, .08, [[.38, 0], [.5, .12], [.5, .46], [.33, .74], [0, .8]]);
    // Orange crest, a wedge along the top of the helmet.
    const wedge = (x, [z, y]) => [x, y, z], [f, t, b] = far ? [[.36, 1.7], [.03, 2.18], [-.22, 1.72]] : [[.42, 1.72], [.04, 2.17], [-.26, 1.72]];
    o.col(P.orange).quad(wedge(-.1, f), wedge(.1, f), wedge(.1, t), wedge(-.1, t)).quad(wedge(.1, b), wedge(-.1, b), wedge(-.1, t), wedge(.1, t));
    o.tri(wedge(.1, f), wedge(.1, b), wedge(.1, t)).tri(wedge(-.1, b), wedge(-.1, f), wedge(-.1, t));
    o.col(P.cyan).mat(.8);
    // The visor wraps three facets, with two dark slits for eyes.
    for (const k of [-1, 0, 1]) { const a = k * TAU / (far ? 5 : 8), q = far ? .4 : .478; o.at(Math.sin(a) * q, 1.5, Math.cos(a) * q + .08, a); card(o, far ? .54 : .396, .27); }
    o.at(0, 1.5, far ? .5 : .575).mat().col(P.navy); for (const s of [-1, 1]) card(o, .09, .17, s * .11);
    o.at().mat().col(P.cream);
    for (const s of [-1, 1]) far ? turn(o, 4, s * .74, 1.1, 0, [[.46, 0], [.34, .36]]).quad([s * .74 - .24, 1.46, .24], [s * .74 + .24, 1.46, .24], [s * .74 + .24, 1.46, -.24], [s * .74 - .24, 1.46, -.24]) : turn(o, 6, s * .76, 1.08, 0, [[.34, 0], [.46, .1], [.37, .35], [0, .47]]);
    if (!far) { o.col(P.orange); for (const s of [-1, 1]) turn(o, 6, s * .76, 1.17, 0, [[.475, 0], [.45, .11]]); }
    // A fist is drawn along its own +Z, with two grooves between the fingers.
    const fist = (from, to, yaw, pitch) => {
      o.at().col(P.slate); pipe(o, far ? 3 : 5, [[...from, .17], [...to, .15]]);
      o.at(...to, yaw, 1, pitch);
      if (!far) { o.col(P.cream); pipe(o, 6, [[0, 0, -.3, 0], [0, 0, -.3, .2], [0, 0, .02, .31]]); }
      o.col(P.orange);
      if (far) { pipe(o, 4, [[0, 0, 0, .3], [0, 0, .62, .42]]); o.quad([-.3, -.3, .62], [.3, -.3, .62], [.3, .3, .62], [-.3, .3, .62]); return o.at(); }
      o.box(Math.sign(to[0]) * -.36, -.18, .2, .18, .28, .32);
      pipe(o, 4, [[0, 0, -.02, .3], [0, 0, .13, .44], [0, 0, .48, .44], [0, 0, .62, .33], [0, 0, .62, 0]]);
      o.col(P.slate);
      for (const x of [-.1, .1]) {
        const [l, r] = [x - .03, x + .03];
        o.quad([l, .32, .48], [r, .32, .48], [r, .32, .2], [l, .32, .2]).quad([l, .24, .63], [r, .24, .63], [r, .32, .48], [l, .32, .48]).quad([l, -.14, .63], [r, -.14, .63], [r, .24, .63], [l, .24, .63]);
      }
      o.at();
    };
    hold(o, -.74, 1.2); fist([-.78, 1.16, 0], [-.95, .8, .14], -.1, 1.25);
    hold(o, .74, 1.2); fist([.78, 1.16, 0], [.72, .9, .46], -.17, -.2);
    o.bone(60);
  }});

  // Laser trooper: the fishbowl still had a tenant.
  add('human-3', {far:true, top:2.6, portrait:{yaw:-.72, pitch:.1, tight:.76}, build(o, far) {
    legs(o, far, P.orange, P.cream);
    const n = far ? 6 : 8;
    o.col(P.orange); turn(o, n, 0, .42, 0, far ? [[.48, 0], [.5, .6]] : [[.46, 0], [.56, .22], [.46, .6]]);
    if (!far) { o.col(P.slate); turn(o, 8, 0, 1, 0, [[.5, 0], [.5, .14]]); }
    // Nothing here is see-through: the bowl is solid and his face is painted
    // on the front of it. The water is still in, and so is the goldfish.
    o.col(BOWL).mat(.25); turn(o, n, 0, 1.06, 0, far ? [[.44, 0], [.72, .54], [.54, 1.1], [0, 1.06]] : [[.46, 0], [.68, .26], [.7, .6], [.5, 1.02]]);
    if (!far) {
      o.col(P.white).mat(.3); turn(o, 8, 0, 2.06, 0, [[.48, 0], [.57, .12]]);
      o.col(P.cyan).mat(.5); turn(o, 8, 0, 2.11, 0, [[.53, 0], [0, .01]]);
      o.col(P.white).mat(.4); for (const k of [-2, 2]) { stave(o, 8, k, 1.87, .6, .41); o.quad([-.09, -.18, 0], [.04, -.18, 0], [.12, .17, 0], [-.01, .17, 0]); }
    }
    o.at(0, 1.6, 0, 0, 1, Math.PI / 2).col(P.skin).mat(.1); turn(o, far ? 5 : 8, 0, 0, 0, far ? [[.44, .46], [0, .74]] : [[.44, .48], [.39, .665], [0, .7]]);
    eyes(o, far, .17, 1.68, .67, .17, .1, 0, -.2);
    if (!far) { o.at(0, 1.4, .695, 0, 1, .06).col(P.black); gem(o, .08, .08); o.at(); }
    // The goldfish bobs in the open top.
    o.bone(68, 0, 2.3, 0).col(P.orange).mat(.15);
    const ring = [[0, 2.53, .04], [.17, 2.29, .1], [0, 2.06, .04], [-.17, 2.29, .1]];
    ring.forEach((a, i) => { const b = ring[(i + 1) % 4]; o.tri([0, 2.28, .38], b, a).tri([0, 2.29, -.2], a, b); });
    for (const s of [-1, 1]) {
      const fin = [[0, 2.29, -.12], [0, 2.56, -.44], [0, 2.29, -.34], [0, 2.06, -.44]];
      o.col(P.orange); s < 0 ? o.quad(...fin) : o.quad(...fin.reverse());
      if (!far) { o.at(s * .1, 2.37, .18, s * 1.0, 1, -.35).col(P.white); gem(o, .09); o.col(P.black); gem(o, .05, .05, 0, 0, .01); o.at(); }
    }
    o.mat().bone(60);
    hold(o, -.46); arm(o, far, [-.38, 1.0, 0], [-.68, .72, .14], P.orange, P.cream);
    hold(o, .46); arm(o, far, [.38, 1.0, 0], [.54, .84, .4], P.orange, P.cream);
    const ray = f => [.5 - f * .18, .94 + f * .24, .3 + f * .86];
    o.col(P.slate); pipe(o, far ? 3 : 5, far ? [[...ray(0), .22], [...ray(1), .1]] : [[...ray(0), 0], [...ray(0), .21], [...ray(.4), .21], [...ray(1), .1]]);
    o.col(P.cyan).mat(.5);
    if (far) pipe(o, 4, [[...ray(.4), 0], [...ray(.5), .32], [...ray(.7), 0]]);
    else for (const [f, r] of [[.4, .35], [.64, .28], [.86, .21]]) pipe(o, 5, [[...ray(f), r], [...ray(f + .11), r], [...ray(f + .11), 0]]);
    pipe(o, far ? 3 : 5, [[...ray(.96), 0], [...ray(1.06), .14], [...ray(1.2), 0]]);
    o.mat().bone(60);
  }});

  // Arc legion: a sealed suit with its own weather.
  add('human-4', {far:true, top:2.7, portrait:{yaw:-.55, pitch:.14, tight:.76}, build(o, far) {
    const n = far ? 6 : 8;
    legs(o, far, P.slate, P.orange, .28, 1.1);
    o.col(P.cream); turn(o, n, 0, 1.1, 0, far ? [[.5, -.66], [.78, 0], [.5, .6], [0, .74]] : [[.48, -.68], [.74, -.34], [.78, .08], [.56, .56], [0, .74]]);
    // Porthole with two cheerful lights behind it.
    o.at(0, 1.28, .58, 0, 1, Math.PI / 2 - .22).col(P.orange);
    if (far) { turn(o, 5, 0, 0, 0, [[.46, .06], [0, .12]]); o.col(P.navy).at(0, 1.3, .72, 0, 1, -.22); gem(o, .32); }
    else { turn(o, 8, 0, 0, 0, [[.48, 0], [.42, .16], [.34, .16]]); o.col(P.navy); turn(o, 8, 0, .14, 0, [[.35, 0], [0, .02]]); }
    o.col(P.cyan).mat(.9); for (const s of [-1, 1]) { o.at(s * .13, 1.33, .76, 0, 1, -.22); gem(o, .08, .11); }
    o.at().mat();
    if (far) { o.col(P.orange); turn(o, 6, 0, 1.44, 0, [[.68, 0], [.59, .16]]); }
    else { o.col(P.orange); hoop(o, 8, .6, .66, .14, .05); turn(o, 8, 0, 1.5, 0, [[.66, 0], [.6, .14]]); }
    hold(o, -.7); arm(o, far, [-.64, 1.1, 0], [-.94, .7, .16], P.cream, P.orange, .17, .2);
    hold(o, .7); arm(o, far, [.64, 1.1, 0], [.72, .84, .5], P.cream, P.orange, .17, .2);
    o.col(P.slate); pipe(o, far ? 3 : 6, [[.78, .74, .28, .15], [.58, 1.04, .84, .17], ...(far ? [] : [[.58, 1.04, .84, 0]])]);
    o.col(P.cyan).mat(.6);
    for (const s of [-1, 1]) pipe(o, far ? 3 : 4, far ? [[.57, 1.03 + s * .08, .76, .12], [.48 + s * .08, 1.14 + s * .26, 1.24, 0]] : [[.58, 1.03 + s * .06, .78, .1], [.53 + s * .1, 1.09 + s * .27, .94, .11], [.46 + s * .05, 1.16 + s * .17, 1.3, 0]]);
    // Tesla coil on the back, taller than he is.
    o.mat().bone(60).col(P.slate); if (!far) o.box(0, .74, -.78, .7, .66, .34, .85);
    pipe(o, far ? 3 : 5, [[0, far ? 1 : 1.3, far ? -.6 : -.74, .15], [0, 2.3, -.8, .11]]);
    o.col(P.orange); for (const [y, r] of far ? [[1.9, .32]] : [[1.64, .36], [1.95, .3]]) turn(o, far ? 3 : 6, 0, y, -.77, far ? [[0, -.06], [r, 0], [0, .14]] : [[.12, -.1], [r, 0], [.12, .1]]);
    o.bone(78).col(P.cyan).mat(.8); far ? turn(o, 4, 0, 2.38, -.8, [[0, -.26], [.3, 0], [0, .26]]) : orb(o, 6, 0, 2.38, -.8, .27);
    o.mat().bone(60);
  }});
})((globalThis.WG = globalThis.WG || {}));
