// Builds modern/pack.bin, the public model pack: three production towers, pines, a snowy rock, a light
// mast and base dressing. borrowed.js reads it. Sources and rights are listed in modern/PACK-CREDITS.md.
//
//   node modern/pack-build.mjs [only,these,keys]
//
// Twelve of the models are drawn by the code below. The rest also use the four CC0 parts in
// modern/pack-src. Each part is checked against its SHA-256 before use, so the same sources always write
// the same bytes. Naming keys only reports on them and writes nothing. No package is needed.
//
// Every model is in game units (about one metre), +Y up, standing on y = 0, with its front toward +Z.
// That is the local frame Models.tower and the unit meshes use. The renderer turns +Z toward the enemy.
// Foundations reach below y = 0, because one plot sits on the river bank.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Each revision is a commit at the download source.
const PACKS = {
  'kaykit-medieval': '84fa4e91af6a88989be7c99e0891cede11f2ca38',
  'kaykit-city': '63976910ca04d16f0fc531b9c614244be8128713',
  'kenney-survival': '3694c6879e487c108f55677be7dd2ca75b07cc3b',
};
// SHA-256 of each part in modern/pack-src
const SOURCES = {
  crate: '5c61ea33b4129f804683e9d3d989607b224d4a035016138d196b339655f352dc',
  pallet: 'cecb961d03b2c0d753a494af3a7480c4e6f599c140ce4b055eea09e28abd0935',
  drum: '7985b99d9a1a8365c42da865eb09f04f3c085351f31d714b7e22e761b8125f39',
  tank: 'fd72d3a4b8a09e4258bd4b818dc9a4111cfedf47e575326c76ee2882cca02b6d',
};

// ---- Reading the source files ----
const only = process.argv[2]?.split(',');
// Positions, normals, colors and UVs of every triangle in a static GLB. All of these files hold one
// unskinned mesh with no transform on its node.
function load(id) {
  const glb = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'pack-src', id + '.glb'));
  if (crypto.createHash('sha256').update(glb).digest('hex') !== SOURCES[id]) throw Error('Unexpected contents: ' + id + '.glb');
  const n = glb.readUInt32LE(12), json = JSON.parse(glb.toString('utf8', 20, 20 + n)), bin = glb.subarray(28 + n);
  const read = i => {
    const a = json.accessors[i], view = json.bufferViews[a.bufferView], width = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4}[a.type];
    const [size, get, top] = {5126: [4, 'readFloatLE', 1], 5125: [4, 'readUInt32LE', 1], 5123: [2, 'readUInt16LE', 65535], 5121: [1, 'readUInt8', 255]}[a.componentType];
    const step = view.byteStride || size * width, start = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({length: a.count}, (_, k) => Array.from({length: width}, (_, j) => bin[get](start + k * step + j * size) / (a.normalized ? top : 1)));
  };
  const out = [], {attributes: at, indices} = json.meshes[0].primitives[0];
  const p = read(at.POSITION), normal = read(at.NORMAL), color = at.COLOR_0 === undefined ? null : read(at.COLOR_0), uv = at.TEXCOORD_0 === undefined ? null : read(at.TEXCOORD_0);
  const index = read(indices).flat();
  for (let i = 0; i < index.length; i += 3) {
    const v = [index[i], index[i + 1], index[i + 2]];
    out.push({p: v.map(j => p[j]), n: v.map(j => normal[j]), c: color && v.map(j => color[j].slice(0, 3).map(x => x ** (1 / 2.2))), uv: uv && uv[v[0]]});
  }
  return out;
}

// ---- Modelling kit ----
// team weight, glow, metal: the values the mesh shader already uses for paint, lamps and steel.
// A metal value of 4 draws the sand-filled wire mesh of the HQ walls.
const MATERIALS = {matte: [0, .012, .2], steel: [0, .014, .42], glass: [0, .065, .46], team: [1, .1, .2], mesh: [0, 0, 4], lamp: [0, 1.7, 0]};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const random = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rgb = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => v / 255);
const both = [-1, 1];
class Kit {
  constructor(seed) { this.faces = []; this.rnd = random(seed); this.M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.use('matte', 0x888888); }
  use(mat, hex, vary = .035) { this.mat = mat; this.hex = rgb(hex); this.vary = vary; return this; }
  matte(hex, vary) { return this.use('matte', hex, vary); }
  steel(hex, vary) { return this.use('steel', hex, vary); }
  glass(hex = 0x24495b) { return this.use('glass', hex); }
  team(hex = 0xd6d6d6) { return this.use('team', hex, 0); }
  lamp(hex = 0xffbc64) { return this.use('lamp', hex, 0); }
  // Runs draw in a local frame: scaled, turned about Z, X, then Y, and moved.
  in(x, y, z, {ry = 0, rx = 0, rz = 0, s = 1}, draw) {
    const old = this.M, [cy, sy, cx, sx, cz, sz] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx), Math.cos(rz), Math.sin(rz)];
    const R = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx].map(v => v * s);
    const N = [R[0], R[1], R[2], x, R[3], R[4], R[5], y, R[6], R[7], R[8], z], M = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) M.push(old[r * 4] * N[c] + old[r * 4 + 1] * N[4 + c] + old[r * 4 + 2] * N[8 + c] + (c === 3 ? old[r * 4 + 3] : 0));
    this.M = M; draw(); this.M = old;
    return this;
  }
  point(p) { const M = this.M; return [0, 4, 8].map(r => M[r] * p[0] + M[r + 1] * p[1] + M[r + 2] * p[2] + M[r + 3]); }
  turn(n) { const M = this.M; return unit([0, 4, 8].map(r => M[r] * n[0] + M[r + 1] * n[1] + M[r + 2] * n[2])); }
  shade() { const f = 1 + (this.rnd() - .5) * 2 * this.vary; return this.hex.map(c => Math.min(1, c * f)); }
  // A flat convex polygon, counterclockwise from outside. Pass normals for a curved surface.
  face(points, {n, c = this.shade(), mat = this.mat} = {}) {
    const p = points.map(q => this.point(q));
    let flat = null;
    if (!n) { flat = [0, 0, 0]; for (let i = 1; i + 1 < p.length; i++) flat = add(flat, cross(sub(p[i], p[0]), sub(p[i + 1], p[0]))); flat = unit(flat); }
    this.faces.push({p, n: n ? n.map(v => this.turn(v)) : p.map(() => flat), c: Array.isArray(c[0]) ? c : p.map(() => c), mat});
    return this;
  }
  // Centered on x and z, standing on y. tw and td scale the top. skip names faces to leave out:
  // x, y, z for the negative sides and X, Y, Z for the positive ones.
  box(x, y, z, w, h, d, {tw = 1, td = tw, skip = 'y', bevel = 0, dx = 0, dz = 0} = {}) {
    if (bevel) { this.box(x, y, z, w, h - bevel, d, {skip: skip + 'Y'}); return this.box(x, y + h - bevel, z, w, bevel, d, {tw: 1 - 2 * bevel / w, td: 1 - 2 * bevel / d, skip}); }
    const a = w / 2, b = d / 2, A = a * tw, B = b * td, t = y + h, c = this.shade();
    const P = [[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], [x + dx - A, t, z + dz - B], [x + dx + A, t, z + dz - B], [x + dx + A, t, z + dz + B], [x + dx - A, t, z + dz + B]];
    for (const [name, i] of [['Z', [3, 2, 6, 7]], ['z', [1, 0, 4, 5]], ['X', [2, 1, 5, 6]], ['x', [0, 3, 7, 4]], ['Y', [7, 6, 5, 4]], ['y', [0, 1, 2, 3]]])
      if (!skip.includes(name)) this.face(i.map(j => P[j]), {c});
    return this;
  }
  // A plate fixed to a surface that faces +Z: no back.
  plate(x, y, z, w, h, d, o = {}) { return this.box(x, y, z + d / 2, w, h, d, {...o, skip: 'yz' + (o.skip || '')}); }
  // Only the outward face of a plate.
  decal(x, y, z, w, h) { return this.face([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]]); }
  // A bar from a to b with a square or three-sided section. Ends are open.
  beam(a, b, w, {h = w, sides = 4} = {}) {
    const f = unit(sub(b, a)), s = unit(cross(f, Math.abs(f[1]) > .9 ? [0, 0, 1] : [0, 1, 0])), u = cross(s, f), c = this.shade();
    const ring = sides === 4 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, -.6], [1, -.6], [0, 1.15]];
    const at = (o, [i, j]) => add(add(o, s, i * w / 2), u, j * h / 2);
    for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; this.face([at(a, q), at(a, p), at(b, p), at(b, q)], {c}); }
    return this;
  }
  // A surface of revolution about +Y through [radius, height] pairs. Sides are smooth, rings are sharp
  // where the profile repeats a point.
  lathe(x, y, z, profile, n = 12, {turn = 0, flat = false, axis = 'y'} = {}) {
    const draw = () => {
      const c = this.shade(), dir = i => { const a = turn + i * 2 * Math.PI / n; return [Math.sin(a), Math.cos(a)]; };
      const slope = profile.slice(1).map(([r, h], i) => unit([h - profile[i][1], profile[i][0] - r, 0]));
      const same = (i, j) => slope[i] && slope[j] && dot(slope[i], slope[j]) > .6;
      for (let k = 0; k + 1 < profile.length; k++) {
        const [r, h] = profile[k], [R, H] = profile[k + 1];
        if (r === R && h === H) continue;
        const low = unit(same(k, k - 1) ? add(slope[k], slope[k - 1]) : slope[k]), high = unit(same(k, k + 1) ? add(slope[k], slope[k + 1]) : slope[k]);
        if (r === 0 || R === 0) if (Math.abs(h - H) < 1e-6) {
          const e = r || R, up = r ? 1 : -1, ring = Array.from({length: n}, (_, i) => { const [s, t] = dir(up * i); return [s * e, h, t * e]; });
          this.face(ring, {c}); continue;
        }
        for (let i = 0; i < n; i++) {
          const [s, t] = dir(i), [S, T] = dir(i + 1), m = (q, u, v) => [u * q[0], q[1], v * q[0]];
          const p = [[s * r, h, t * r], [S * r, h, T * r], [S * R, H, T * R], [s * R, H, t * R]], normals = [m(low, s, t), m(low, S, T), m(high, S, T), m(high, s, t)];
          const keep = r === 0 ? [0, 2, 3] : R === 0 ? [0, 1, 2] : [0, 1, 2, 3];
          this.face(keep.map(j => p[j]), flat ? {c} : {c, n: keep.map(j => normals[j])});
        }
      }
    };
    return this.in(x, y, z, axis === 'x' ? {rz: -Math.PI / 2} : axis === 'z' ? {rx: Math.PI / 2} : {}, draw);
  }
  // A cylinder or cone. caps: b for the base, t for the top.
  cyl(x, y, z, r, h, n = 10, {top = r, caps = 't', ...o} = {}) {
    return this.lathe(x, y, z, [...(caps.includes('b') ? [[0, 0]] : []), [r, 0], [top, h], ...(caps.includes('t') ? [[0, h]] : [])], n, o);
  }
  // Adds triangles of a source file. paint returns [material, [r, g, b] per corner] or null to drop one.
  // flat squashes the model in height.
  mesh(list, paint, flat = 1) {
    for (const t of list) {
      const look = paint(t);
      if (look) this.face(t.p.map(([x, y, z]) => [x, y * flat, z]), {n: t.n.map(([x, y, z]) => unit([x, y / flat, z])), c: look[1].map(c => Array.isArray(c) ? c.map(v => Math.min(1, v)) : look[1]), mat: look[0]});
    }
    return this;
  }
}

// ---- Shared details. Wall details are drawn in a frame whose +Z points out of the wall. ----
const wall = (k, x, y, z, side, draw) => k.in(x, y, z, {ry: {Z: 0, X: Math.PI / 2, z: Math.PI, x: -Math.PI / 2}[side]}, draw);
function shutter(k, x, y, w, h, lit) {
  k.steel(0x31383a).plate(x, y, 0, w + .16, h + .16, .06);
  if (lit) k.lamp(0xa88a52); else k.glass(0x1d3743);
  k.decal(x, y + .08, .078, w, h);
  k.steel(0x565c54).plate(x, y + h + .14, 0, w + .3, .08, .24);
  for (const s of both) k.beam([x + s * w * .17, y + .08, .09], [x + s * w * .17, y + .08 + h, .09], .05, {sides: 3});
}
function louvre(k, x, y, w, h, n) {
  k.steel(0x2b3234).plate(x, y, 0, w, h, .07);
  k.steel(0x6a7068);
  for (let i = 0; i < n; i++) { const a = y + .07 + i * (h - .1) / n; k.face([[x - w / 2 + .06, a, .13], [x + w / 2 - .06, a, .13], [x + w / 2 - .06, a + (h - .1) / n * .8, .075], [x - w / 2 + .06, a + (h - .1) / n * .8, .075]]); }
}
function ladder(k, x, y, h, rungs) {
  k.steel(0x8f938c);
  for (const s of both) k.beam([x + s * .2, y, .16], [x + s * .2, y + h, .16], .06, {sides: 3});
  for (let i = 0; i < rungs; i++) k.beam([x - .2, y + (i + .5) * h / rungs, .16], [x + .2, y + (i + .5) * h / rungs, .16], .05, {sides: 3});
}
// Infantry chevrons, points up.
function chevrons(k, x, y, z, w, n, gap = .36) {
  k.matte(0xf2e8cb, 0);
  for (let i = 0; i < n; i++) for (const s of both) {
    const a = y + i * w * gap, t = w * .22, p = [[x, a + w * .36, z], [x, a + w * .36 + t, z], [x + s * w / 2, a + t, z], [x + s * w / 2, a, z]];
    k.face(s > 0 ? [p[3], p[2], p[1], p[0]] : p);
  }
}
function bag(k, x, y, z, ry = 0) {
  k.matte(0xb39c6e, .1).in(x, y, z, {ry}, () => { k.box(0, 0, 0, .62, .1, .36, {tw: 1.16, td: 1.2, skip: 'yY'}); k.box(0, .1, 0, .72, .12, .43, {tw: .8, td: .66}); });
}
function aerial(k, x, y, z, h) {
  k.steel(0x59605d).cyl(x, y, z, .1, h, 6, {top: .035, caps: ''});
  k.cyl(x, y, z, .24, .14, 6, {top: .18});
  k.lamp(0xff4426).box(x, y + h, z, .14, .16, .14);
}
function dish(k, x, y, z, r, ry, rx) {
  k.steel(0x343b3b).cyl(x, y, z, r * .2, r * .9, 6, {caps: ''});
  k.in(x, y + r * .9, z, {ry, rx}, () => {
    k.steel(0x59605d).lathe(0, 0, 0, [[0, -r * .18], [r * .6, .0], [r, r * .32]], 12);
    k.matte(0xd3d2c1).lathe(0, 0, 0, [[r, r * .33], [r * .6, r * .06], [0, -r * .06]], 12);
    k.steel(0x343b3b).beam([0, -r * .05, 0], [0, r * .75, 0], r * .07, {sides: 3}).box(0, r * .7, 0, r * .18, r * .2, r * .18);
  });
}
function fan(k, x, y, z, r) {
  k.steel(0x363831).cyl(x, y, z, r, .2, 10, {caps: ''});
  k.steel(0x1b2022).cyl(x, y + .1, z, r * .98, .01, 10);
  k.steel(0x8d9188);
  for (let i = 0; i < 4; i++) k.in(x, y + .15, z, {ry: i * Math.PI / 4}, () => k.face([[-r, 0, .05], [r, 0, .05], [r, 0, -.05], [-r, 0, -.05]]));
}
function hazard(k, x, y, z, w, h, n) {
  k.matte(0xe2a52e, 0).decal(x, y, z, w, h);
  k.matte(0x22282a, 0);
  const s = w / n;
  for (let i = 0; i < n; i++) { const a = x - w / 2 + i * s; k.face([[a, y, z + .015], [a + s * .5, y, z + .015], [a + s, y + h, z + .015], [a + s * .5, y + h, z + .015]]); }
}
const CONCRETE = 0x8d8a7f, DARK = 0x1b2126, STEEL = 0x59605d, TAR = 0x30373a;

const MODELS = {};
// Recruiting office: a two-storey barrack block behind sandbags, with a guard tower at the back. The
// chevrons on the roof and both long sides point at the front. Models.tower adds the two flags.
MODELS.barracks = k => {
  const plaster = 0xb0a27e, trim = 0x5a5c4f;
  k.matte(CONCRETE).box(0, -2.1, 0, 5.2, 2.6, 5.6, {bevel: .1});
  for (const s of both) for (const z of [-2.1, 0, 2.1]) k.box(s * 2.66, -2.1, z, .3, 2.1, .5, {tw: .3, td: .8});
  k.matte(0x77725f).box(0, .5, -.3, 4.34, .6, 4.5, {skip: 'yY'});
  k.matte(plaster).box(0, 1.1, -.3, 4.2, 2.95, 4.36, {skip: 'yY'});
  k.matte(trim).box(0, 2.48, -.3, 4.34, .14, 4.5).box(0, 4.05, -.3, 4.6, .18, 4.76);
  k.matte(0x807a6a).box(0, 4.23, -.3, 4.1, .02, 4.3);
  for (const s of both) {
    k.matte(plaster).box(s * 2.1, 4.23, -.3, .22, .42, 4.62).box(0, 4.23, -.3 + s * 2.2, 4, .42, .22);
    k.matte(trim).box(s * 2.1, 4.65, -.3, .3, .07, 4.7).box(0, 4.65, -.3 + s * 2.2, 4, .07, .3);
  }
  for (const s of both) wall(k, s * 2.1, 0, -.3, s > 0 ? 'X' : 'x', () => {
    for (const u of [-2.06, -.56, .56, 2.06]) k.matte(0x958868).plate(u, 1.1, 0, .2, 2.95, .1, {skip: 'Y'});
    for (const u of both) for (const [x, y, lit] of [[1.64, 1.38, 0], [.96, 1.38, 0], [1.64, 2.82, s * u > 0], [.96, 2.82, 1]]) shutter(k, u * x, y, .42, .72, lit);
    k.team().plate(0, .95, 0, .9, 3.1, .13);
    chevrons(k, 0, 2.2, .15, .72, 3);
    k.matte(0xf2e8cb, 0).decal(0, 1.5, .15, .66, .12).decal(0, 1.74, .15, .66, .12);
  });
  // Front door, canopy and name board.
  wall(k, 0, .5, 1.88, 'Z', () => {
    k.steel(TAR).plate(0, 0, 0, 1.7, 2.25, .14);
    for (const s of both) { k.steel(0x4c5a52).decal(s * .38, .06, .16, .7, 2.05); k.glass().decal(s * .38, 1.3, .175, .4, .5); k.lamp(0xffd99a).box(s * 1.12, 1.9, .12, .16, .34, .18); }
    k.team().box(0, 2.3, .5, 2.5, .26, 1.1, {skip: 'z'});
    for (const s of both) k.steel(STEEL).beam([s * 1.12, 0, .95], [s * 1.12, 2.3, .95], .1);
    k.matte(0xe9dfc0, 0).plate(0, 2.66, .02, 2.9, .74, .1);
    k.matte(0x2a3134, 0).decal(0, 3.08, .14, 2.3, .16).decal(-.2, 2.8, .14, 1.9, .12);
    for (const s of both) shutter(k, s * 1.66, .42, .4, .8, 0);
  });
  for (let i = 0; i < 2; i++) k.matte(0x9d998c).box(0, .5 - .17 * (i + 1) - .5, 2.8 + .16 + i * .3, 2.2, .5, .34, {skip: 'yz'});
  for (const s of both) for (let r = 0; r < 3; r++) for (let i = 0; i < 2 - (r === 2); i++) bag(k, s * (1.5 + .68 * i + (r % 2 ? .1 : 0) + (r === 2 ? .34 : 0)), .5 + r * .2, 2.48, (k.rnd() - .5) * .16);
  // Roof: painted panel, vents, hatch and an air handler.
  k.team().box(0, 4.25, .42, 3, .06, 2.5);
  k.in(0, 4.335, .1, {rx: -Math.PI / 2, rz: Math.PI}, () => chevrons(k, 0, -1.05, 0, 2, 3, .3));
  for (const s of both) { k.steel(0x7d8077).box(s * 1.62, 4.25, -1.5, .62, .5, .8, {bevel: .06}); fan(k, s * 1.62, 4.75, -1.5, .26); }
  // Guard tower.
  k.matte(0xa59776).box(0, .5, -2.02, 1.8, 5.2, 1.46, {skip: 'yY'});
  for (const a of both) for (const b of both) k.matte(0x8b7f61).box(a * .88, .5, -2.02 + b * .71, .16, 5.2, .16, {skip: 'yY'});
  k.matte(trim).box(0, 5.55, -2.02, 2.5, .2, 2.16);
  k.team().box(0, 5.75, -2.02, 2.3, .62, 1.96, {skip: 'yY'});
  k.glass().box(0, 6.37, -2.02, 2.16, .7, 1.82, {tw: 1.06, skip: 'yY'});
  k.steel(0x2f3739);
  for (const s of both) { for (const u of [-1.1, 0, 1.1]) k.beam([u, 6.35, -2.02 + s * .96], [u * 1.03, 7.08, -2.02 + s * 1], .1, {sides: 3}); k.beam([s * 1.12, 6.35, -2.02], [s * 1.17, 7.08, -2.02], .1, {sides: 3}); }
  k.matte(TAR).box(0, 7.05, -2.02, 2.84, .14, 2.5).matte(0x8a8977).box(0, 7.19, -2.02, 2.7, .12, 2.36, {tw: .9});
  k.steel(TAR).box(.7, 7.31, -1.2, .16, .26, .16).cyl(.7, 7.72, -1.34, .25, .42, 8, {axis: 'z'}).lamp(0xfff0c8).cyl(.7, 7.72, -.915, .21, .01, 8, {axis: 'z'});
  aerial(k, -.85, 7.3, -2.6, 2);
  dish(k, .25, 7.3, -2.4, .5, -.5, .75);
  for (const s of both) wall(k, s * .9, 0, -2.02, s > 0 ? 'X' : 'x', () => { ladder(k, .3, 4.3, 1.3, 4); k.steel(0x6b6d63).beam([-.45, .5, .06], [-.45, 5.5, .06], .09, {sides: 3}); });
  wall(k, 0, 0, -2.75, 'z', () => { louvre(k, 0, .9, 1.1, .8, 4); for (const y of [2.6, 4.1]) { k.steel(0x31383a).plate(0, y, 0, .5, .7, .06); k.lamp(0xa88a52).decal(0, y + .08, .078, .34, .54); } });
  for (const s of both) { k.steel(0x8f938c).cyl(s * 2.3, .5, 2.1, .07, 5.1, 6, {top: .045, caps: ''}).cyl(s * 2.3, .5, 2.1, .2, .16, 6, {top: .14}); k.box(s * 2.3, 5.6, 2.1, .13, .13, .13); }
};
// Drone tower: a power bunker, a braced steel pylon and a launch deck with two racks of ready drones.
function quadcopter(k, x, y, z, s, ry = 0, rotors = true) {
  k.in(x, y, z, {ry, s}, () => {
    k.steel(0x3c4543).box(0, .1, 0, .3, .17, .62, {tw: .7, td: .8}).box(0, .05, .1, .17, .1, .22, {skip: 'yY'});
    k.lamp(0x5cecff).box(0, .14, .31, .12, .06, .04);
    for (const a of both) for (const b of both) {
      k.steel(0x272e30).beam([a * .08, .16, b * .14], [a * .46, .2, b * .46], .06, {sides: 3});
      if (!rotors) continue;
      k.cyl(a * .46, .14, b * .46, .06, .12, 5);
      k.matte(0x9aa19a, .1).in(a * .46, .27, b * .46, {ry: k.rnd() * 3}, () => k.face([[-.33, 0, .035], [.33, 0, .035], [.33, 0, -.035], [-.33, 0, -.035]]));
    }
  });
}
MODELS.hive = k => {
  k.matte(CONCRETE).box(0, -.7, 0, 4.4, 1, 4.4, {bevel: .1});
  for (const s of both) wall(k, 0, 0, s * 2.2, s > 0 ? 'Z' : 'z', () => hazard(k, 0, .03, .006, 3.9, .16, 9));
  // Bunker: battery room, doors and cooling.
  k.matte(0x8f8c6e).box(0, .3, 0, 3.3, 1.5, 3.3, {tw: .93, skip: 'yY'});
  k.matte(0x5a5c4f).box(0, 1.8, 0, 3.4, .2, 3.4).matte(0x86826f).box(0, 2, 0, 3.1, .1, 3.1);
  for (const s of both) wall(k, s * 1.6, 0, 0, s > 0 ? 'X' : 'x', () => {
    k.team().plate(0, 1.36, -.06, 3.2, .3, .12);
    louvre(k, -.85, .45, 1.1, .75, 4);
    k.steel(0x4c5a52).plate(.9, .3, 0, .85, 1, .09).lamp(0xffd99a).decal(.9, 1.1, .1, .5, .1);
  });
  wall(k, 0, 0, 1.6, 'Z', () => { k.steel(TAR).plate(0, .3, -.02, 1.3, 1.15, .12); for (const s of both) k.steel(0x4c5a52).decal(s * .3, .34, .118, .55, 1.04); k.team().plate(0, 1.5, -.06, 2.9, .22, .13); hazard(k, 0, .3, .2, 1.3, .1, 5); });
  wall(k, 0, 0, -1.6, 'z', () => { louvre(k, 0, .5, 2, .9, 5); k.team().plate(0, 1.5, -.06, 2.9, .22, .13); });
  // Braced pylon around the drone lift.
  const leg = (a, b, t) => [a * (1.16 - .2 * t), 2.05 + 2.6 * t, b * (1.16 - .2 * t)];
  for (const a of both) for (const b of both) k.steel(0x667073).beam(leg(a, b, 0), leg(a, b, 1), .22);
  k.steel(0x98a099);
  for (const s of both) for (const p of [(u, t) => leg(u, s, t), (u, t) => leg(s, u, t)]) {
    k.beam(p(-1, .52), p(1, .52), .11, {sides: 3});
    for (const [u, a, b] of [[-1, .02, .5], [1, .02, .5], [-1, .54, 1], [1, .54, 1]]) k.beam(p(u, a), p(-u, b), .08, {sides: 3});
  }
  k.steel(0x59605d).box(0, 2.1, 0, .86, 2.5, .86, {skip: 'yY'});
  for (const s of both) { wall(k, s * .43, 0, 0, s > 0 ? 'X' : 'x', () => { k.lamp(0x3fb6cc).decal(0, 2.3, .01, .1, 2.1); }); wall(k, 0, 0, s * .43, s > 0 ? 'Z' : 'z', () => k.team().decal(0, 2.9, .01, .6, .9)); }
  // Launch deck.
  const oct = {turn: Math.PI / 8, flat: true};
  k.steel(0x343b3d).cyl(0, 4.42, 0, 1.5, .26, 8, {top: 2.44, caps: 'b', ...oct});
  k.team().cyl(0, 4.68, 0, 2.5, .3, 8, {caps: '', ...oct});
  k.matte(0x555b58, 0).cyl(0, 4.97, 0, 2.5, .01, 8, oct);
  k.matte(0xf2e8cb, 0).lathe(0, 5, .1, [[1, 0], [.88, 0]], 16);
  k.matte(0xe2a52e, 0);
  for (const s of both) k.in(0, 5, .1, {ry: s * Math.PI / 4}, () => k.face([[-.62, 0, .05], [.62, 0, .05], [.62, 0, -.05], [-.62, 0, -.05]]));
  quadcopter(k, 0, 5.02, .1, 1.35, .25);
  // Racks: six open cells facing out on each side, each with a drone ready to leave.
  for (const s of both) wall(k, s * 1.42, 4.98, 0, s > 0 ? 'X' : 'x', () => {
    k.matte(0x868a69).box(0, 0, 0, 2.6, .12, 1).box(0, 1.28, -.02, 2.7, .1, 1.08);
    k.team().box(0, 1.38, -.02, 2.6, .09, .98, {tw: .96});
    k.matte(0x757959).box(0, .1, -.44, 2.6, 1.2, .1).matte(0x868a69);
    for (const u of [-1.26, -.42, .42, 1.26]) k.box(u, .1, 0, .09, 1.2, .96, {skip: 'yY'});
    k.box(0, .66, 0, 2.5, .07, .94);
    for (let i = -1; i <= 1; i++) for (const y of [.13, .74]) {
      k.matte(0x14191b, 0).decal(i * .84, y, -.38, .76, .52);
      quadcopter(k, i * .84, y + .06, .12, .7, 0, false);
      k.lamp(i === s && y > .5 ? 0xe2a52e : 0x54c46a).decal(i * .84 + .28, y + .46, .485, .12, .05);
    }
  });
  // Railing at the front and back, mast, radar panel and ladder.
  k.steel(0xa6a99c);
  for (const z of [-2.2, 2.2]) for (const s of both) { k.beam([s * .9, 4.95, z], [s * .9, 5.65, z], .06, {sides: 3}); if (s > 0) for (const y of [5.3, 5.65]) k.beam([-.9, y, z], [.9, y, z], .05, {sides: 3}); }
  k.steel(STEEL).cyl(0, 4.95, -1.72, .13, 2.5, 6, {top: .08, caps: ''});
  for (const a of both) k.beam([a * .6, 4.98, -1.5], [0, 6.4, -1.72], .07, {sides: 3});
  k.in(0, 6.55, -1.72, {ry: 0, rx: -.2}, () => { k.steel(0x3c4543).box(0, 0, .2, 1.3, .8, .14, {skip: ''}); k.matte(0x78806f, 0).decal(0, .06, .285, 1.18, .68); k.steel(0x3c4543); for (let i = -1; i <= 1; i++) k.decal(i * .3, .06, .3, .04, .68); });
  aerial(k, 0, 7.42, -1.72, 1.1);
  for (const s of both) k.steel(0x59605d).cyl(s * .55, 7, -1.72, .03, 1, 4, {caps: ''}).beam([0, 7.05, -1.72], [s * .55, 7.05, -1.72], .05, {sides: 3});
  wall(k, 0, 0, -1.02, 'z', () => ladder(k, 0, 2.05, 2.9, 9));
};
// Repair bay: a corrugated hall with an open front and a gantry that lowers armor onto a walker.
function walker(k, x, y, z, s) {
  k.in(x, y, z, {s}, () => {
    for (const a of both) {
      k.steel(0x30373a).box(a * .52, 0, .12, .44, .2, .95, {tw: .8, td: .75});
      k.matte(0x7d8268).box(a * .52, .2, -.06, .26, .85, .34, {dz: -.16, skip: 'yY'}).box(a * .52, .98, -.2, .34, .78, .42, {dz: .18, tw: 1.1});
      k.steel(0x30373a).cyl(a * .52 - .22, 1.02, -.2, .2, .44, 8, {axis: 'x', caps: 'bt'});
      k.steel(0x868c83).beam([a * .52, .5, -.3], [a * .52, 1.3, -.42], .09, {sides: 3});
    }
    k.steel(0x30373a).box(0, 1.6, 0, .95, .34, .62);
    k.matte(0x878c6f).box(0, 1.9, .04, 1.3, .9, .95, {tw: 1.16, td: 1.05, skip: 'yY'}).box(0, 2.8, .04, 1.51, .2, 1, {tw: .75});
    k.team().box(0, 2.02, .52, .9, .3, .1);
    k.lamp(0xff9a3c).box(0, 2.5, .53, .62, .12, .06);
    k.steel(0x30373a).box(0, 2, -.55, .9, .6, .3);
    for (const a of both) k.cyl(a * .3, 2.3, -.72, .08, .7, 6);
    k.matte(0x878c6f).box(-1.02, 2.1, .04, .5, .66, .7, {tw: .9});
    k.steel(0x30373a).cyl(-1.02, 2.1, .3, .15, 1.15, 8, {axis: 'z'}).box(-1.02, 1.85, .1, .3, .3, .5);
    k.steel(0x30373a).cyl(.72, 2.4, .04, .17, .2, 8, {axis: 'x'}).lamp(0x8fe9ff).box(.9, 2.33, .0, .1, .14, .14);
  });
}
function gear(k, x, y, z, r) {
  k.matte(0xf2e8cb, 0);
  const n = 8, at = (a, q) => [x + Math.sin(a) * q, y + Math.cos(a) * q, z];
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n, b = a + 2 * Math.PI / n, m = (a + b) / 2, t = .17;
    k.face([at(a, r * .48), at(b, r * .48), at(b, r * .8), at(m, r * .82), at(a, r * .8)]);
    k.face([at(a - t * 1.5, r * .77), at(a + t * 1.5, r * .77), at(a + t, r), at(a - t, r)]);
  }
}
MODELS.bay = k => {
  const sheet = 0x8d8f74, frame = 0x4a5252;
  k.matte(CONCRETE).box(0, -.7, -.05, 6.3, .95, 5.7, {bevel: .08});
  k.matte(0x6f6c63).box(0, .25, 1.9, 3.6, .03, 1.7);
  for (const s of both) k.matte(0xe2a52e, 0).box(s * 1.75, .25, 1.9, .1, .04, 1.7);
  // Steel frame, corrugated walls and a shallow roof.
  const X = 2.75, back = -2.75, front = .95, mid = (back + front) / 2, deep = front - back, eave = 3.75, ridge = 4.5;
  for (const s of both) {
    k.matte(sheet, 0).box(s * X, .25, mid, .12, eave - .25, deep, {skip: 'yY'});
    for (const z of [back, mid, front]) k.steel(frame).box(s * X, .25, z, .34, eave - .2, .26, {skip: 'yY'});
    wall(k, s * (X + .06), 0, mid, s > 0 ? 'X' : 'x', () => {
      k.matte(0x57584d).plate(0, .25, 0, deep, .5, .08);
      for (let i = 0; i < 12; i++) { const u = -1.58 + i * .287; if (Math.abs(u) > .12) k.matte(0xa3a585, .05).plate(u, .75, 0, .13, 2.3, .07, {skip: 'Y'}); }
      k.steel(TAR).plate(-.9 * s, .25, .03, .95, 1.95, .09).steel(0x4c5a52).decal(-.9 * s, .3, .135, .8, 1.82).lamp(0xffd99a).plate(-.9 * s, 2.35, .05, .5, .14, .16);
      k.steel(TAR).plate(.88 * s, 1.15, .03, 1.1, 1.1, .1);
      k.in(.88 * s, 1.7, .12, {rx: Math.PI / 2}, () => fan(k, 0, 0, 0, .46));
      k.team().plate(0, 3.05, 0, deep + .3, .62, .16);
      gear(k, 0, 3.36, .185, .27);
      for (const u of both) hazard(k, u * 1.1, 3.13, .18, 1.1, .1, 5);
    });
  }
  k.matte(sheet, 0).box(0, .25, back, 2 * X, eave - .25, .12, {skip: 'yY'});
  wall(k, 0, 0, back - .06, 'z', () => { for (let i = 0; i < 15; i++) k.matte(0xa3a585, .05).plate(-2.45 + i * .35, .4, 0, .15, 2.6, .07, {skip: 'Y'}); k.team().plate(0, 3.05, 0, 5.7, .6, .14); louvre(k, 0, 1, 1.7, 1.1, 5); });
  k.matte(0x474b42).face([[-X, .29, front], [X, .29, front], [X, .29, back + .07], [-X, .29, back + .07]]);
  wall(k, 0, 0, back + .08, 'Z', () => {
    k.matte(0x3b403b).decal(0, .3, 0, 5.3, 3.4);
    k.lamp(0xffe2a8).decal(-1.3, 3.1, .02, 1.5, .1).decal(1.3, 3.1, .02, 1.5, .1);
    for (const s of both) { k.steel(0x8a3b2c).plate(s * 1.9, .3, .01, .9, 1.35, .5); k.steel(0xa6a99c); for (let i = 0; i < 4; i++) k.decal(s * 1.9, .45 + i * .3, .52, .74, .05); }
    k.steel(0x8d9188).plate(0, 1.5, .01, 1.5, .9, .05).steel(0x2b3234); for (let i = -2; i <= 2; i++) k.decal(i * .27, 1.62, .07, .07, .62);
  });
  for (const s of both) k.matte(0x4d524a).face(s > 0 ? [[X - .07, .3, back], [X - .07, .3, front], [X - .07, eave, front], [X - .07, eave, back]] : [[-X + .07, .3, front], [-X + .07, .3, back], [-X + .07, eave, back], [-X + .07, eave, front]]);
  const zf = front + .25, zb = back - .25, over = X + .28;
  k.matte(0x7d8170, 0);
  for (const s of both) k.face(s > 0 ? [[0, ridge, zf], [over, eave, zf], [over, eave, zb], [0, ridge, zb]] : [[-over, eave, zf], [0, ridge, zf], [0, ridge, zb], [-over, eave, zb]]);
  for (const [z, f] of [[zf, 1], [zb, -1]]) {
    const p = [[-over, eave, z], [over, eave, z], [0, ridge, z]];
    k.matte(sheet).face(f > 0 ? p : [p[1], p[0], p[2]]);
    k.steel(frame); for (const s of both) k.beam([s * over, eave, z], [0, ridge, z], .16);
  }
  const tilt = Math.atan2(ridge - eave, over), slope = Math.hypot(ridge - eave, over);
  for (const s of both) k.in(s * over / 2, (eave + ridge) / 2, mid, {rz: -s * tilt}, () => {
    for (let i = 0; i < 7; i++) { const z = -1.95 + i * .65; k.matte(0x90947f, .06).box(0, 0, z, slope, .06, .1, {skip: 'yxX'}); }
    k.team().box(-s * .05, .03, 0, 2.05, .05, 2.05);
    k.in(-s * .05, .11, 0, {rx: -Math.PI / 2}, () => gear(k, 0, 0, 0, .86));
    for (const z of both) k.lamp(0x6f8f93).box(0, .02, z * 1.5, 2, .05, .36);
  });
  k.matte(0x646a60).box(0, ridge - .08, mid, .5, .34, 2.9, {tw: .6, td: .96});
  k.steel(0x343b3d).cyl(-1.9, 4.1, -2.1, .24, 1.3, 8, {caps: ''}).cyl(-1.9, 5.4, -2.1, .34, .16, 8);
  // Door frame.
  wall(k, 0, 0, front, 'Z', () => {
    for (const s of both) { k.steel(frame).plate(s * 2.45, .25, 0, .66, 3.1, .2); k.in(s * 2.45, 1.8, .205, {rz: Math.PI / 2}, () => hazard(k, 0, -.17, 0, 2.9, .34, 9)); }
    k.team().plate(0, 3.02, 0, 5.6, .7, .24); gear(k, 0, 3.37, .265, .31);
    k.steel(0x8d9188); for (let i = 0; i < 3; i++) k.plate(0, 2.58 + i * .15, -.06, 4.2, .12, .1);
    for (const s of both) k.lamp(0xffefc2).box(s * 1.5, 2.94, .34, .7, .1, .22, {skip: ''});
  });
  // Gantry over the apron, with a shoulder plate on the hook.
  for (const s of both) {
    k.matte(0xd29a35).box(s * 2.7, .25, 2.5, .24, 4.85, .24, {skip: 'yY'}).beam([s * 2.7, 3.9, 2.5], [s * 2.7, 4.95, 1.5], .14, {sides: 3});
    k.box(s * 2.7, 4.85, .95, .22, .26, 3.5, {skip: ''});
    k.steel(TAR).box(s * 2.7, .25, 2.5, .5, .24, .5, {tw: .8});
    hazard(k, s * 2.7, .9, 2.63, .24, .9, 1);
  }
  k.matte(0xd29a35).box(0, 5.11, 1.9, 5.9, .32, .34, {skip: ''});
  k.steel(TAR).box(.95, 4.78, 1.9, .66, .5, .6, {skip: ''}).box(-2.2, 5.43, 1.9, .5, .26, .4);
  k.beam([.95, 3.5, 1.9], [.95, 4.8, 1.9], .07, {sides: 3}).box(.95, 3.4, 1.9, .2, .16, .2, {skip: ''});
  for (const s of both) k.steel(0xa6a99c).beam([.95, 3.45, 1.9], [.95 + s * .32, 3.05, 1.9], .04, {sides: 3});
  k.team().in(.95, 2.5, 1.9, {rz: .08}, () => k.box(0, 0, 0, .74, .56, .8, {tw: .8, skip: ''}));
  k.lamp(0xffad38).box(2.7, 5.11, 2.5, .2, .2, .2);
  walker(k, 0, .28, 1.65, .92);
  // Spares against the walls.
  for (const s of both) { k.steel(0x5f6a5a).cyl(s * 2.98, .25, -2.2, .13, 1.15, 7).steel(0x8a3b2c).cyl(s * 2.98, .25, -1.9, .13, 1.15, 7); }
};
// Trailer light mast: genset, outriggers, telescopic mast and six lamps.
MODELS.floodlight = k => {
  k.steel(0x343b3d).box(0, .42, 0, 1, .12, 1.9).beam([0, .48, .9], [0, .42, 1.95], .12).cyl(0, .06, 1.75, .06, .4, 6);
  k.matte(0x6f7159).box(0, .54, -.28, .96, .82, 1.15, {bevel: .08});
  k.team().box(0, 1.1, -.28, .99, .14, 1.18, {skip: 'yY'});
  for (const s of both) {
    wall(k, s * .48, 0, -.28, s > 0 ? 'X' : 'x', () => louvre(k, .2 * s, .62, .6, .42, 3));
    k.matte(0x1d2224).cyl(s * .5 + (s < 0 ? -.2 : 0), .33, -.3, .33, .2, 12, {axis: 'x', caps: s > 0 ? 't' : 'b'});
    k.steel(0x8d9188).cyl(s * .71 - (s < 0 ? .005 : .005), .33, -.3, .15, .02, 8, {axis: 'x', caps: 'bt'});
    for (const z of [-.95, .85]) { k.steel(0x59605d).beam([s * .4, .5, z], [s * 1.15, .5, z], .1).beam([s * 1.15, .06, z], [s * 1.15, .62, z], .08, {sides: 3}).box(s * 1.15, 0, z, .34, .07, .34); }
  }
  k.steel(0x363831).cyl(.28, 1.3, -.65, .05, .45, 6);
  k.steel(0x8d9188).box(0, .54, .55, .3, 2.5, .3, {skip: 'yY'}).steel(0xa6a99c).box(0, 3.04, .55, .22, 1.9, .22, {skip: 'yY'}).box(0, 4.94, .55, .14, 1.2, .14, {skip: 'yY'});
  k.steel(0x343b3d).box(0, 2.96, .55, .38, .14, .38).box(0, 4.88, .55, .3, .12, .3).box(0, 6.1, .55, 1.9, .1, .12, {skip: ''}).box(0, 5.55, .55, 1.9, .1, .12, {skip: ''});
  for (const x of [-.68, 0, .68]) for (const y of [5.62, 6.17]) k.in(x, y, .62, {rx: .32}, () => {
    k.steel(0x343b3d).box(0, 0, .06, .56, .4, .2, {skip: 'Z'}).lamp(0xffefc2).decal(0, .03, .165, .5, .34);
  });
};
// Six-wheel refueller, cab over the front axle.
MODELS['fuel-truck'] = k => {
  const olive = 0x85866a, dark = 0x262c2c;
  for (const s of both) {
    k.steel(0x2c3232).box(s * .5, .78, -.35, .2, .24, 7.1, {skip: 'y'});
    for (const z of [2.45, -1.55, -2.9]) {
      k.matte(0x1b1f1f).cyl(s > 0 ? .86 : -1.3, .56, z, .56, .44, 11, {axis: 'x', caps: s > 0 ? 't' : 'b'});
      k.steel(0x7d806a).cyl(s > 0 ? 1.29 : -1.4, .56, z, s > 0 ? .31 : .17, .11, 7, {axis: 'x', caps: s > 0 ? 't' : 'b', top: s > 0 ? .17 : .31});
    }
    k.matte(olive).box(s * 1.05, 1.16, -2.22, .5, .08, 2.75).box(s * 1.02, .62, .45, .48, .5, 1.5).steel(0x343b3b).box(s * 1.02, .6, -.62, .44, .44, .5);
    k.steel(dark).box(s * 1.3, 1.95, 3.35, .07, .5, .24, {skip: ''});
  }
  // Cab: side profile swept across the width.
  const cab = [[1.55, 1], [3.42, 1], [3.5, 1.75], [3.18, 2.72], [1.55, 2.78]], w = 1.16;
  k.matte(olive, 0);
  for (let i = 0; i < cab.length; i++) { const [z, y] = cab[i], [Z, Y] = cab[(i + 1) % cab.length]; if (i) k.face([[-w, y, z], [w, y, z], [w, Y, Z], [-w, Y, Z]]); }
  for (const s of both) { const p = cab.map(([z, y]) => [s * w, y, z]); k.face(s > 0 ? p.reverse() : p); }
  const glass = (p, c) => k.glass(c).face(p);
  const screen = (x0, x1) => glass([[x0, 1.86, 3.475], [x1, 1.86, 3.475], [x1, 2.58, 3.24], [x0, 2.58, 3.24]], 0x24495b);
  screen(-1.04, -.05); screen(.05, 1.04);
  for (const s of both) {
    const g = [[s * (w + .01), 1.86, 3.3], [s * (w + .01), 1.86, 2.35], [s * (w + .01), 2.55, 2.35], [s * (w + .01), 2.55, 3.08]];
    glass(s > 0 ? g : g.reverse(), 0x24495b);
    wall(k, s * w, 0, 0, s > 0 ? 'X' : 'x', () => { k.steel(0x5c5e46).plate(-s * 2.8, 1.12, 0, .95, .06, .03).plate(-s * 2.32, 1.12, 0, .05, 1.5, .03).team().decal(-s * 2.8, 1.3, .012, .6, .34); });
    k.lamp(0xffefc2).box(s * .88, 1.08, 3.47, .28, .2, .06).steel(0xb0632c).box(s * 1.05, 1.34, 3.48, .14, .1, .05);
  }
  k.steel(dark).box(0, .62, 3.5, 2.4, .36, .26, {skip: ''}).plate(0, 1.08, 3.44, 1.3, .58, .05);
  k.steel(0x6d705c); for (let i = -2; i <= 2; i++) k.decal(i * .24, 1.12, 3.5, .1, .5);
  k.matte(olive).box(0, 2.74, 2.35, 1.1, .1, .9, {bevel: .03}).steel(dark).cyl(.95, 1.2, 1.3, .12, 1.9, 6);
  k.lamp(0xffad38).cyl(-.7, 2.78, 2.6, .09, .14, 6);
  // Elliptical tank with straps, walkway, hatches and a team band.
  const ring = (z, r, mat, d, h = 1) => { mat(); const n = 14, q = i => { const a = i * 2 * Math.PI / n; return [Math.sin(a), Math.cos(a)]; };
    for (let i = 0; i < n; i++) { const [s, c] = q(i), [S, C] = q(i + 1), p = (u, v, e, f) => [u * 1.14 * f, 2.02 + v * .88 * f, e]; k.face([p(s, c, z, r), p(s, c, z + d, r * h), p(S, C, z + d, r * h), p(S, C, z, r)], {c: k.hex, n: [[s, c, 0], [s, c, 0], [S, C, 0], [S, C, 0]]}); } };
  const body = () => k.matte(0x8f8f72, 0), strap = () => k.steel(0x565947, 0);
  ring(-3.7, 1, body, 1.5); ring(-2.2, 1.005, () => k.team(0xc8c8c8), .5); ring(-1.7, 1, body, 2.75);
  for (const z of [-3.1, .1]) ring(z, 1.022, strap, .14);
  ring(-3.88, .8, body, .18, 1.25); ring(1.05, 1, body, .18, .8);
  for (const [z, f] of [[-3.88, -1], [1.23, 1]]) { const p = Array.from({length: 14}, (_, i) => { const a = -f * i * Math.PI / 7; return [Math.sin(a) * .912, 2.02 + Math.cos(a) * .704, z]; }); body(); k.face(p); }
  k.steel(0x565947).box(0, 2.86, -1.3, .66, .09, 4.3, {skip: 'y'});
  for (const z of [-2.7, -1.2, .2]) k.steel(0x343b3b).cyl(0, 2.94, z, .24, .13, 6);
  for (const s of both) { k.steel(0x8d9188).beam([s * .36, 3.25, -3.3], [s * .36, 3.25, .7], .045, {sides: 3}); for (const z of [-3.3, .7]) k.beam([s * .36, 2.9, z], [s * .36, 3.25, z], .045, {sides: 3}); }
  wall(k, 0, 0, -3.88, 'z', () => { ladder(k, -.5, 1.2, 1.75, 4); k.steel(0x343b3b).box(.35, 1.2, .18, .62, .6, .3, {skip: 'z'}); k.matte(0xe2a52e, 0).decal(.35, 1.5, .335, .36, .2); });
  k.steel(dark).box(0, .72, -3.95, 2.3, .22, .14, {skip: ''}); for (const s of both) k.lamp(0xc8321e).box(s * .95, .78, -4.03, .24, .12, .03, {skip: 'Z'}).face([[s * .95 + .12, .78, -4.045], [s * .95 - .12, .78, -4.045], [s * .95 - .12, .9, -4.045], [s * .95 + .12, .9, -4.045]]);
};
// Spruces under fresh snow, drawn ten metres tall. Each tier is a ring of drooping boughs. A bough has two
// upper faces that meet on a ridge, two dark ones below, and on most of them a slab of snow.
const PINES = {
  'pine-a': {hem: .55, tiers: 7, reach: 2.05, snow: .62, top: 0x3f6b55, low: 0x1d3a33, droop: .5},
  'pine-b': {hem: 1.5, tiers: 6, reach: 2.0, snow: .36, top: 0x6c7550, low: 0x2c4034, droop: .42},
  'pine-c': {hem: .7, tiers: 8, reach: 1.8, snow: .8, top: 0x46706f, low: 0x1d3c42, droop: .58},
};
for (const [key, o] of Object.entries(PINES)) MODELS[key] = k => {
  k.matte(0x6a3d26).lathe(0, 0, 0, [[.34, 0], [.2, .5], [.16, 3]], 7, {flat: true});
  for (let i = 0; i < 5; i++) k.in(0, 0, 0, {ry: i * 1.257 + k.rnd() * .4}, () => k.box(0, 0, .22, .14, .3, .26, {tw: .3, td: .2, dz: -.1}));
  const step = (9.1 - o.hem) / o.tiers;
  for (let t = 0; t < o.tiers; t++) {
    const u = t / o.tiers, base = o.hem + t * step, R = o.reach * (1 - u) ** .82 + .22, n = Math.max(5, 9 - Math.round(u * 4)), rise = step * 1.55;
    for (let i = 0; i < n; i++) {
      const a = (i + (t % 2) / 2 + (k.rnd() - .5) * .35) * 2 * Math.PI / n, r = R * (.84 + k.rnd() * .3), w = Math.PI / n * 1.3, lift = (k.rnd() - .5) * step * .35;
      const at = (radius, turn, y) => [Math.sin(a + turn) * radius, base + lift + y, Math.cos(a + turn) * radius];
      const hip = o.droop * r * .45, root = at(r * .08, 0, rise), tip = at(r, 0, -o.droop * r * .5);
      const ridge = at(r * .6, 0, hip + rise * .18), left = at(r * .72, -w, 0), right = at(r * .72, w, 0), under = at(r * .2, 0, rise * .2);
      const L = at(r * .88, -w * .52, -o.droop * r * .42), T = at(r * .88, w * .52, -o.droop * r * .42);
      const green = k.matte(o.top, .16).shade(), shade = k.matte(o.low, .12).shade();
      k.face([root, left, ridge], {c: green}).face([root, ridge, right], {c: green});
      k.face([ridge, left, L], {c: green}).face([ridge, L, tip], {c: green}).face([ridge, tip, T], {c: green}).face([ridge, T, right], {c: green});
      k.face([under, tip, L], {c: shade}).face([under, L, left], {c: shade}).face([under, T, tip], {c: shade}).face([under, right, T], {c: shade});
      if (k.rnd() > o.snow) continue;
      const up = (p, h) => [p[0], p[1] + h, p[2]], mix = (p, q, f) => add(p, sub(q, p), f), h = .09 + .05 * k.rnd();
      const edge = [mix(root, left, .5), mix(ridge, left, .78), mix(ridge, L, .66), mix(ridge, tip, .6), mix(ridge, T, .66), mix(ridge, right, .78), mix(root, right, .5)];
      const peak = up(ridge, h * 1.7), crown = up(root, h * .5), white = k.matte(0xeef2f7, .03).shade(), rim = k.matte(0xaab6c4, .03).shade();
      for (let j = 0; j + 1 < edge.length; j++) { k.face([peak, up(edge[j], h), up(edge[j + 1], h)], {c: white}); k.face([up(edge[j], h), edge[j], edge[j + 1], up(edge[j + 1], h)], {c: rim}); }
      k.face([crown, up(edge[0], h), peak], {c: white}).face([crown, peak, up(edge[6], h)], {c: white});
    }
  }
  k.matte(o.top).lathe(0, 8.5, 0, [[.34, 0], [0, 1.5]], 6, {flat: true}).matte(0xeef2f7, .02).lathe(0, 9.05, 0, [[.25, 0], [0, 1]], 6, {flat: true});
};
// A boulder: a dented dome, stone on the flanks and snow on everything that faces the sky.
MODELS['rock-snow'] = k => {
  const n = 11, rows = [[1, 0], [1.06, .34], [.95, .72], [.7, 1.06], [.36, 1.28]], bump = Array.from({length: n}, () => .86 + k.rnd() * .3), lean = rows.map(() => [(k.rnd() - .5) * .16, (k.rnd() - .5) * .16]);
  const P = rows.map(([r, y], j) => Array.from({length: n}, (_, i) => { const a = i * 2 * Math.PI / n, f = r * (1 + (bump[i] - 1) * (1 - j * .16)) * (.95 + k.rnd() * .1); return [Math.sin(a) * f * 1.36 + lean[j][0], y + (j ? (k.rnd() - .5) * .1 : 0), Math.cos(a) * f * 1.02 + lean[j][1]]; }));
  const paint = y => { const f = Math.min(1, Math.max(0, (y - .5) / .4)); return rgb(0x8d8272).map((v, a) => v + (rgb(0xeef2f7)[a] - v) * f); };
  const tri = (...p) => k.face(p, {c: p.map(q => paint(q[1]))});
  k.matte(0x8d8272);
  for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; tri(P[j][i], P[j][m], P[j + 1][m]); tri(P[j][i], P[j + 1][m], P[j + 1][i]); }
  const top = [lean[4][0], 1.38, lean[4][1]];
  for (let i = 0; i < n; i++) tri(P[4][i], P[4][(i + 1) % n], top);
};
// A breastwork of filled bags, three high and open at the ends, bent toward the front.
MODELS.sandbags = k => {
  for (let row = 0; row < 3; row++) {
    const n = 6 - row;
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * .245 + (k.rnd() - .5) * .03, tilt = (k.rnd() - .5) * .14;
      k.in(Math.sin(a) * 2.9, row * .225, Math.cos(a) * 2.9 - 2.62, {ry: a + tilt, s: 1.08}, () => bag(k, 0, 0, 0));
    }
  }
};
// Three coils of concertina wire pegged to the ground.
MODELS.wire = k => {
  for (const x of [-3, -1, 1, 3]) k.matte(0x6a5a44).box(x, 0, 0, .09, 1.3, .09, {tw: .6});
  const turns = 15, sides = 7, at = i => { const a = i * 2 * Math.PI / sides; return [-3 + 6 * i / (turns * sides), .55 + Math.sin(a) * .47, Math.cos(a) * .44]; };
  k.steel(0x9fa39c, .12);
  for (let i = 0; i < turns * sides; i++) k.beam(at(i), at(i + 1), .035, {sides: 3});
};
// A twenty-foot container. The long sides take a dull team coat. Posts, rails and doors stay steel.
MODELS.container = k => {
  const W = 1.22, L = 3.03, H = 2.6, rib = 14;
  k.steel(0x3c4445);
  for (const x of both) for (const z of both) k.box(x * (W - .08), 0, z * (L - .08), .18, H, .18, {skip: ''});
  for (const x of both) { k.box(x * (W - .06), 0, 0, .14, .16, L * 2 - .3).box(x * (W - .06), H - .13, 0, .14, .13, L * 2 - .3); }
  for (const z of both) { k.box(0, 0, z * (L - .06), W * 2 - .3, .16, .14).box(0, H - .13, z * (L - .06), W * 2 - .3, .13, .14); }
  k.team(0xa2a2a2).box(0, H - .1, 0, W * 2 - .24, .05, L * 2 - .24);
  for (const s of both) wall(k, s * (W - .1), 0, 0, s > 0 ? 'X' : 'x', () => {
    const w = (L * 2 - .34) / rib;
    for (let i = 0; i < rib; i++) {
      const x = -L + .17 + i * w, y = .16, t = H - .13, q = [[x, 0], [x + w * .3, .06], [x + w * .7, .06], [x + w, 0]];
      for (let j = 0; j < 3; j++) k.team(j === 1 ? 0xb4b4b4 : 0x8e8e8e).face([[q[j][0], y, q[j][1]], [q[j + 1][0], y, q[j + 1][1]], [q[j + 1][0], t, q[j + 1][1]], [q[j][0], t, q[j][1]]]);
    }
    k.matte(0xf2e8cb, 0).decal(-1.9, 1.75, .075, 1, .34).matte(0x2a3134, 0).decal(-1.95, 1.84, .085, .74, .14);
  });
  for (const s of both) wall(k, 0, 0, s * (L - .1), s > 0 ? 'Z' : 'z', () => {
    k.team(0x9c9c9c).decal(0, .16, 0, W * 2 - .2, H - .29);
    if (s < 0) return;
    k.steel(0x8d9188);
    for (const x of [-.75, -.3, .3, .75]) k.beam([x, .2, .05], [x, H - .18, .05], .05, {sides: 3});
    for (const x of [-.52, .52]) k.beam([x - .2, 1.1, .09], [x + .2, 1.1, .09], .05, {sides: 3});
    k.steel(0x2f3638).decal(0, .18, .01, .04, H - .33);
  });
};
// ---- Models that start from a source file ----
const wood = (t, hex) => { const n = t.n[0], f = .84 + .16 * n[1] + (Math.round(t.uv[0] * 97 + t.uv[1] * 61) % 5) * .025; return ['matte', rgb(hex).map(v => v * f)]; };
// Three band colors across the drum: body, label stripe and lid.
const drum = hex => t => { const v = t.uv[1]; return t.uv[0] < .4 ? v > .8 ? ['matte', rgb(0xd9cfae)] : ['steel', rgb(0x3a4142)] : ['steel', rgb(hex)]; };
MODELS.crates = k => {
  const crate = load('crate'), deck = .27;
  k.in(0, 0, 0, {s: 6.2}, () => k.mesh(load('pallet'), t => wood(t, 0x8a7350), deck / .467));
  for (const [x, y, z, s, ry, hex] of [[-.42, deck, -.38, 4.2, 0, 0x7c7d57], [.48, deck, -.4, 4.2, .05, 0x868460], [-.02, deck + .88, -.4, 3.7, .22, 0x6d7052]])
    k.in(x, y, z, {s, ry}, () => k.mesh(crate, t => wood(t, hex)));
  for (const x of [-.42, .48]) for (const s of both) k.steel(0x343b3b).box(x + s * .22, deck, -.39, .07, .9, .96);
  k.in(.42, deck, .52, {s: 2.5}, () => k.mesh(load('drum'), drum(0x59605d)));
  // Ammunition case on the free corner.
  k.matte(0x5f6446).box(-.42, deck, .5, .82, .36, .5).matte(0x6d7052).box(-.42, deck + .36, .5, .86, .1, .54, {tw: .95}).matte(0xeab94f, 0).decal(-.42, deck + .11, .752, .4, .1);
  k.team().box(-.42, deck + .46, .5, .5, .015, .34);
};
// A diesel generator on a skid, with its fuel drum and a cable reel.
MODELS.generator = k => {
  k.steel(0x343b3b).box(0, .2, 0, 2.5, .2, 1.3, {bevel: .04});
  for (const s of both) for (const x of [-.85, .85]) k.steel(0x2c3232).box(x, 0, s * .5, .4, .2, .2);
  k.matte(0x7b7c5b).box(0, .4, 0, 2.2, 1.16, 1, {bevel: .1}).matte(0x67694d).box(0, 1.5, 0, 2, .1, .84, {tw: .96});
  for (const s of both) wall(k, 0, 0, s * .5, s > 0 ? 'Z' : 'z', () => {
    k.team().decal(0, 1.28, .012, 2.1, .14);
    louvre(k, -.55 * s, .58, .8, .58, 5);
    k.steel(0x2f3638).plate(.45 * s, .56, 0, .62, .62, .03).matte(0xeab94f, 0).decal(.45 * s, .74, .045, .26, .2);
  });
  for (const s of both) wall(k, s * 1.1, 0, 0, s > 0 ? 'X' : 'x', () => { k.steel(0x2f3638).plate(0, .56, 0, .72, .66, .03); });
  k.steel(0x8d9188).beam([-.9, 1.66, -.3], [.9, 1.66, -.3], .05, {sides: 3}).beam([-.9, 1.66, .3], [.9, 1.66, .3], .05, {sides: 3});
  k.steel(0x59605d).cyl(-.8, 1.6, 0, .1, .5, 8).cyl(-.8, 1.9, 0, .14, .16, 8).lamp(0x54c46a).box(.93, 1.42, .5, .1, .07, .05);
  k.in(1.7, 0, -.1, {s: 2.6}, () => k.mesh(load('drum'), drum(0x8a3b2c)));
  k.matte(0x8a7350).cyl(-1.75, .42, -.3, .42, .07, 10, {axis: 'z', caps: 'bt'}).cyl(-1.75, .42, .23, .42, .07, 10, {axis: 'z', caps: 'bt'}).matte(0x1d2224).cyl(-1.75, .42, -.23, .28, .46, 10, {axis: 'z', caps: ''});
  k.matte(0x1d2224, 0).beam([1.1, .7, -.1], [1.6, .95, -.1], .05, {sides: 3}).beam([-1.1, .55, .1], [-1.7, .18, .1], .06, {sides: 3});
};
// The tank comes from the CC0 pack. Its short timber legs are replaced by a braced steel stand.
MODELS.watertower = k => {
  const low = 3.7, s = 6, foot = .23;
  k.in(0, low - foot * s, 0, {s}, () => k.mesh(load('tank'), t => {
    const y = Math.min(...t.p.map(p => p[1])), high = Math.max(...t.p.map(p => p[1]));
    if (high < .24) return null;
    return y > .46 || high > .52 ? ['matte', rgb(0x6f7564)] : ['matte', rgb(0xa8a68c)];
  }));
  k.team().cyl(0, low + .72, 0, 1.22, .42, 12, {caps: '', turn: Math.PI / 12});
  k.steel(0x434a49).cyl(0, low - .16, 0, 1.7, .18, 12, {caps: 'bt'});
  const leg = (a, b, t) => [a * (1.5 - .35 * t), .2 + (low - .36) * t, b * (1.5 - .35 * t)];
  for (const a of both) for (const b of both) { k.matte(CONCRETE).box(a * 1.5, -.3, b * 1.5, .6, .55, .6, {tw: .8}); k.steel(0x6a7270).beam(leg(a, b, 0), leg(a, b, 1), .18); }
  k.steel(0x8d948d);
  for (const q of both) for (const p of [(u, t) => leg(u, q, t), (u, t) => leg(q, u, t)]) for (const [a, b] of [[.02, .5], [.5, .98]]) {
    k.beam(p(-1, b), p(1, b), .09, {sides: 3});
    for (const u of both) k.beam(p(u, a), p(-u, b), .055, {sides: 3});
  }
  k.steel(0x59605d).cyl(0, .1, 0, .15, low - .2, 8, {caps: ''}).matte(CONCRETE).box(0, -.3, 0, .7, .6, .7);
  k.steel(0xa6a99c);
  const rail = j => [Math.sin(j * Math.PI / 6) * 1.64, low, Math.cos(j * Math.PI / 6) * 1.64];
  for (let i = 0; i < 12; i++) { const up = add(rail(i), [0, .6, 0]); k.beam(rail(i), up, .05, {sides: 3}).beam(up, add(rail(i + 1), [0, .6, 0]), .05, {sides: 3}); }
  k.in(0, 0, 1.64, {}, () => ladder(k, 0, 0, low + .6, 9));
};

// ---- Baking ----
// Drops the triangles no camera can see, then the least visible ones until the limit holds. Sight lines
// come from the upper half of the sky, where every camera in the game is. Each triangle is tested at its
// middle and near its corners. All source files end up as single triangles.
function prune(faces, limit, sights) {
  const tris = [];
  for (const f of faces) for (let i = 1; i + 1 < f.p.length; i++) { const at = [0, i, i + 1]; tris.push({...f, p: at.map(j => f.p[j]), n: at.map(j => f.n[j]), c: at.map(j => f.c[j])}); }
  const cast = caster(tris.map(t => t.p)), seen = new Float64Array(tris.length);
  const spots = [[1 / 3, 1 / 3], [.08, .08], [.84, .08], [.08, .84]];
  tris.forEach((t, j) => {
    const a = sub(t.p[1], t.p[0]), b = sub(t.p[2], t.p[0]), across = cross(a, b), area = Math.hypot(...across), n = unit(across);
    const from = spots.map(([u, v]) => add(add(add(t.p[0], a, u), b, v), n, .004));
    for (let i = 0; i < sights; i++) {
      const y = -.12 + 1.1 * (i + .5) / sights, w = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), d = unit([Math.sin(w) * r, y, Math.cos(w) * r]), facing = dot(n, d);
      if (facing > 0) for (const o of from) if (cast(o, d, 60) === Infinity) seen[j] += area * facing;
    }
  });
  const keep = new Set([...tris.keys()].filter(i => seen[i] > 0).sort((a, b) => seen[b] - seen[a] || a - b).slice(0, limit));
  return tris.filter((_, i) => keep.has(i));
}
// Nearest hit distance along a ray, either side of a triangle.
function caster(tris) {
  const data = new Float64Array(tris.length * 13);
  tris.forEach((t, i) => {
    const a = sub(t[1], t[0]), b = sub(t[2], t[0]), c = [0, 1, 2].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3);
    data.set([...t[0], ...a, ...b, ...c, Math.max(...t.map(p => dot(sub(p, c), sub(p, c))))], i * 13);
  });
  return (o, d, far) => {
    let best = Infinity;
    for (let i = 0; i < data.length; i += 13) {
      const X = data[i + 9] - o[0], Y = data[i + 10] - o[1], Z = data[i + 11] - o[2], along = X * d[0] + Y * d[1] + Z * d[2];
      if (X * X + Y * Y + Z * Z - along * along > data[i + 12]) continue;
      const ax = data[i + 3], ay = data[i + 4], az = data[i + 5], bx = data[i + 6], by = data[i + 7], bz = data[i + 8];
      const px = d[1] * bz - d[2] * by, py = d[2] * bx - d[0] * bz, pz = d[0] * by - d[1] * bx, det = ax * px + ay * py + az * pz;
      if (Math.abs(det) < 1e-9) continue;
      const tx = o[0] - data[i], ty = o[1] - data[i + 1], tz = o[2] - data[i + 2], u = (tx * px + ty * py + tz * pz) / det;
      if (u < 0 || u > 1) continue;
      const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const t = (bx * qx + by * qy + bz * qz) / det;
      if (t > 1e-4 && t < best && t < far) best = t;
    }
    return best;
  };
}
// Soft contact shade and desert dust, written into the vertex colors.
function finish(faces, {ao = .62, dust = .34, reach = 2.2}) {
  const tris = [];
  for (const f of faces) for (let i = 1; i + 1 < f.p.length; i++) tris.push([f.p[0], f.p[i], f.p[i + 1]]);
  const cast = caster(tris), rays = 20, sand = rgb(0xb89a74);
  for (const f of faces) {
    if (f.mat === 'lamp') continue;
    const mid = [0, 1, 2].map(a => f.p.reduce((s, p) => s + p[a], 0) / f.p.length);
    f.c = f.c.map((c, i) => {
      const n = f.n[i], s = unit(cross(n, Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(n, s);
      const inward = sub(mid, f.p[i]), o = add(add(f.p[i], inward, Math.min(.3, .09 / (Math.hypot(...inward) || 1))), n, .02);
      let shut = 0;
      for (let r = 0; r < rays; r++) {
        const h = Math.sqrt((r + .5) / rays), a = r * 2.39996, w = Math.sqrt(1 - h * h), d = add(add([n[0] * w, n[1] * w, n[2] * w], s, h * Math.cos(a)), t, h * Math.sin(a));
        let hit = cast(o, d, reach);
        if (d[1] < -.01) hit = Math.min(hit, Math.max(.05, (o[1] + .02) / -d[1]) * 2.2);
        if (hit < reach) shut += 1 - hit / reach;
      }
      const lit = (1 - ao * Math.min(1, shut / rays * 1.35)) ** (1 / 2.2);
      const low = f.mat === 'team' ? 0 : dust * Math.max(0, 1 - Math.max(0, f.p[i][1]) / 1.3) ** 1.5 + (n[1] > .8 ? dust * .3 : 0);
      return c.map((v, a) => (v + (sand[a] - v) * low) * lit);
    });
  }
}

const TRIANGLES = {barracks: 2500, hive: 2500, bay: 2500};
const LOOK = {
  'pine-a': {limit: 860, ao: .45, dust: 0, reach: 1}, 'pine-b': {limit: 860, ao: .45, dust: 0, reach: 1}, 'pine-c': {limit: 860, ao: .45, dust: 0, reach: 1},
  crates: {limit: 900}, generator: {limit: 900}, 'fuel-truck': {limit: 900},
  'rock-snow': {ao: .2, dust: 0}, sandbags: {ao: .45, dust: .2, reach: .7}, wire: {ao: 0, dust: 0}, container: {ao: .3, dust: .4},
};
const KEYS = ['barracks', 'hive', 'bay', 'pine-a', 'pine-b', 'pine-c', 'rock-snow', 'floodlight', 'sandbags', 'wire', 'container', 'crates', 'generator', 'watertower', 'fuel-truck'];
const models = [], chunks = [];
for (const [i, key] of KEYS.entries()) {
  if (only && !only.includes(key)) continue;
  const k = new Kit(1971 + i * 97), look = LOOK[key] || {};
  MODELS[key](k);
  let faces = k.faces.filter(f => f.p.length > 3 || Math.hypot(...cross(sub(f.p[1], f.p[0]), sub(f.p[2], f.p[0]))) > 1e-7);
  if (look.limit) faces = prune(faces, look.limit, 120);
  finish(faces, look);
  const parts = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  let triangles = 0, bytes = 0;
  for (const [mat, values] of Object.entries(MATERIALS)) {
    const points = [], index = [], known = new Map();
    for (const f of faces) {
      if (f.mat !== mat) continue;
      const id = f.p.map((p, j) => {
        const b = Buffer.alloc(12);
        p.forEach((v, a) => {
          lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v);
          if (Math.abs(v) > 31.9) throw Error(key + ' is too large for the format');
          b.writeInt16LE(Math.round(v * 1024), a * 2);
          b.writeInt8(Math.round(f.n[j][a] * 127), 6 + a);
          b[9 + a] = Math.round(Math.min(1, Math.max(0, f.c[j][a])) * 255);
        });
        const name = b.toString('latin1');
        if (!known.has(name)) { known.set(name, points.length); points.push(b); }
        return known.get(name);
      });
      for (let j = 1; j + 1 < id.length; j++) index.push(id[0], id[j], id[j + 1]);
    }
    if (!index.length) continue;
    if (points.length > 65535) throw Error(key + ' needs wider indices');
    parts.push([points.length, index.length, ...values]);
    chunks.push(...points, Buffer.from(Uint16Array.from(index).buffer));
    triangles += index.length / 3; bytes += points.length * 12 + index.length * 2;
  }
  if (triangles > (TRIANGLES[key] || 900)) console.warn('Over budget:', key);
  const round = v => Math.round(v * 100) / 100;
  models.push({key, min: lo.map(round), max: hi.map(round), parts});
  console.log(key.padEnd(11), String(triangles).padStart(5), 'triangles', String(bytes).padStart(6), 'bytes', lo.map((v, a) => v.toFixed(2) + '..' + hi[a].toFixed(2)).join('  '));
}
if (only) process.exit();
const head = Buffer.from(JSON.stringify({name: 'Public model pack', credits: 'modern/PACK-CREDITS.md', packs: PACKS, units: 'about one metre, +Y up, front toward +Z', index: 2, models}));
const size = Buffer.alloc(4);
size.writeUInt32LE(head.length);
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'pack.bin');
fs.writeFileSync(file, Buffer.concat([size, head, Buffer.alloc((4 - head.length % 4) % 4), ...chunks]));
console.log('Wrote', fs.statSync(file).size, 'bytes');
