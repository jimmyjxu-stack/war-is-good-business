// Model packs. The public pack (pack.bin, from pack-build.mjs) loads first and ships with the game.
// An optional private pack (borrowed.bin, from borrow-build.mjs) can then replace any of its keys.
// Without a pack, or for a key that neither holds, every caller falls back to its own mesh.
((WG) => {
  'use strict';
  const models = new Map(), packs = {};
  function read(bytes, from) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = view.getUint32(0, true);
    const info = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))), wide = info.index !== 2, found = [];
    let at = 4 + n + (4 - n % 4) % 4;
    for (const m of info.models) {
      const list = [];
      // team, glow and metal are optional. They hold for a whole part.
      for (const [count, indices, team, glow, metal] of m.parts) {
        const start = at, index = at + count * 12;
        at = index + indices * (wide ? 4 : 2);
        list.push({count, indices, start, index, team, glow: glow ?? .012, metal: metal ?? .22});
      }
      // The private pack names its towers tower-barracks and so on. They replace the public ones.
      found.push([m.key.replace(/^tower-/, ''), {...m, list, view, wide, from}]);
    }
    if (at !== bytes.byteLength) throw Error('Invalid model pack length');
    for (const [key, m] of found) models.set(key, m);
    packs[from] = info;
  }
  // 16 floats per corner, three corners per triangle, as Models.Builder emits.
  function mesh(key, team = 0) {
    const m = models.get(key);
    if (!m) return null;
    const total = m.list.reduce((sum, p) => sum + p.indices, 0), out = new Float32Array(total * 16), view = m.view;
    let o = 0;
    for (const p of m.list) for (let j = 0; j < p.indices; j++) {
      const v = p.start + (m.wide ? view.getUint32(p.index + j * 4, true) : view.getUint16(p.index + j * 2, true)) * 12;
      for (let a = 0; a < 3; a++) {
        out[o + a] = view.getInt16(v + a * 2, true) / 1024;
        out[o + 3 + a] = view.getInt8(v + 6 + a) / 127;
        out[o + 6 + a] = Math.pow(view.getUint8(v + 9 + a) / 255, 2.2);
      }
      const length = Math.hypot(out[o + 3], out[o + 4], out[o + 5]) || 1;
      for (let a = 3; a < 6; a++) out[o + a] /= length;
      out[o + 9] = p.team ?? team; out[o + 14] = p.glow; out[o + 15] = p.metal;
      o += 16;
    }
    return out;
  }
  // One damaged pack must not take the other one down.
  for (const [from, bytes] of [['public', globalThis.packBytes], ['private', globalThis.borrowedBytes]])
    try { if (bytes) read(bytes, from); } catch (error) { console.warn('Skipped the ' + from + ' model pack', error); }
  WG.Borrowed = {has: key => models.has(key), mesh, keys: () => [...models.keys()],
    from: key => models.get(key)?.from, info: (from = 'public') => packs[from] || null};
})(globalThis.WG = globalThis.WG || {});
