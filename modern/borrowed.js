// Models shared from other Xu Design Studio games, packed by borrow-build.mjs.
// The pack is optional. Without it every caller falls back to its own mesh.
((WG) => {
  'use strict';
  const models = new Map();
  let info = null;
  function read(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = view.getUint32(0, true);
    info = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n)));
    let at = 4 + n + (4 - n % 4) % 4;
    for (const m of info.models) {
      const list = [];
      for (const [count, indices] of m.parts) {
        const start = at, index = at + count * 12;
        at = index + indices * 4;
        list.push({count, indices, start, index});
      }
      models.set(m.key, {...m, list, view});
    }
  }
  // 16 floats per corner, three corners per triangle, as Models.Builder emits.
  function mesh(key, team = 0) {
    const m = models.get(key);
    if (!m) return null;
    const total = m.list.reduce((sum, p) => sum + p.indices, 0), out = new Float32Array(total * 16), view = m.view;
    let o = 0;
    for (const p of m.list) for (let j = 0; j < p.indices; j++) {
      const v = p.start + view.getUint32(p.index + j * 4, true) * 12;
      for (let a = 0; a < 3; a++) {
        out[o + a] = view.getInt16(v + a * 2, true) / 1024;
        out[o + 3 + a] = view.getInt8(v + 6 + a) / 127;
        out[o + 6 + a] = Math.pow(view.getUint8(v + 9 + a) / 255, 2.2);
      }
      const length = Math.hypot(out[o + 3], out[o + 4], out[o + 5]) || 1;
      for (let a = 3; a < 6; a++) out[o + a] /= length;
      out[o + 9] = team; out[o + 14] = .012; out[o + 15] = .22;
      o += 16;
    }
    return out;
  }
  try { if (globalThis.borrowedBytes) read(globalThis.borrowedBytes); } catch { models.clear(); }
  WG.Borrowed = {has: key => models.has(key), mesh, keys: () => [...models.keys()], info: () => info};
})(globalThis.WG = globalThis.WG || {});
