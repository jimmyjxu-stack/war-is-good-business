// Bakes a few code-built models from the studio's Rookford model library into modern/borrowed.bin.
//   node modern/borrow-build.mjs <path to projects/rookford/remake/models> <game-assets commit>
// Rookford is a private project. borrowed.bin is ignored by git and the game runs without it
// (towers then use their code-built stand-ins). Commit it only with the owner's say-so.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = path.resolve(process.argv[2] || ''), commit = process.argv[3] || 'unknown';
const load = file => import(pathToFileURL(path.join(root, file)).href);
const {defs} = await load('src/catalog.mjs'), {Forge, bake} = await load('src/core/forge.mjs'), {DUST} = await load('src/core/palette.mjs');
// [key in the game, Rookford id, tier, quality, height in game units]
const wanted = [
  ['tower-barracks', 'bunker', 3, 'medium', 3.9],
  ['tower-hive', 'drone', 3, 'medium', 4.1],
  ['tower-bay', 'ugv', 3, 'medium', 4.3],
  ['hovercraft', 'hovercraft-light', 1, 'low', 4.2],
  ['landing-craft', 'air-cushion-craft', 1, 'low', 3.4],
];
const out = [], chunks = [];
for (const [key, id, tier, quality, height] of wanted) {
  const list = defs[id], def = Array.isArray(list) ? list[Math.min(tier, list.length) - 1] : list;
  const f = new Forge({quality, seed: 1, unitsPerMeter: def.upm});
  if (def.maxEdge) f.maxEdge = f.level === 2 ? def.maxEdge : 99;
  def.build(f, def);
  const b = bake(f, {dust: def.dust === undefined ? DUST : def.dust, ground: def.ground === undefined ? 0 : def.ground, ao: def.ao ?? .85, cells: def.cells});
  const scale = height / (b.bounds.max[1] - Math.min(0, b.bounds.min[1]));
  let vertices = 0, triangles = 0;
  const parts = [];
  for (const [name, g] of Object.entries(b.groups)) {
    if (g.morph || name === 'blur' || name === 'fx') continue;
    const n = g.position.length / 3, points = Buffer.alloc(n * 12);
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < 3; a++) {
        points.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(g.position[i * 3 + a] * scale * 1024))), i * 12 + a * 2);
        points.writeInt8(Math.round(g.normal[i * 3 + a] * 127), i * 12 + 6 + a);
        points[i * 12 + 9 + a] = g.aCol[i * 4 + a];
      }
    }
    const index = Uint32Array.from(g.index);
    parts.push([n, index.length]);
    chunks.push(points, Buffer.from(index.buffer));
    vertices += n; triangles += index.length / 3;
  }
  out.push({key, from: id, tier, quality, name: def.name || id, parts});
  console.log(key, 'from', id, vertices, 'vertices', triangles, 'triangles', 'scale', scale.toFixed(3));
}
const head = Buffer.from(JSON.stringify({source: 'Xu Design Studio, Frontline Defense: Rookford model library', commit, models: out}));
const size = Buffer.alloc(4); size.writeUInt32LE(head.length);
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'borrowed.bin');
fs.writeFileSync(file, Buffer.concat([size, head, Buffer.alloc((4 - head.length % 4) % 4), ...chunks]));
console.log('Wrote', fs.statSync(file).size, 'bytes');
