// The look of Rift War. Every model is drawn in code from flat-shaded parts,
// in the same vertex format as the rest of the game, so the download stays
// small. The files rift-troops, rift-beasts, rift-machines, rift-turrets and
// rift-base register their models here. See rift-view.js for how they move.
//
// Facing: a model looks along +Z and stands on y = 0. One unit is about 60 cm
// of toy world, and a soldier is 2 units tall without the hat.
//
// Joints, set with o.bone(type, x, y, z) where x, y, z is the pivot:
//   60 rigid body, follows pitch and bank    61 leg, swings while walking
//   62 arm, swings and throws on attack      63 part that recoils along -Z
//   64 slow spin about Y                     65 rotor spin about Y
//   66 barrel spin about Z while firing      67 wing, side from the sign of x
//   68 gentle float                          69 orbit around the pivot, floating
//   70 jaw or head, tips up on attack        71 tail, sways about Y
//   72 cloth or hat tip, trails motion       73 flame, height from the parameter
//   74 turret head, yaw from the parameter   75 the same with recoil
//   76 propeller, always spins about Z        77 soft breathing squash
//   78 rigid with a pulsing glow
((WG) => {
  'use strict';
  const {Builder} = WG.Models;
  // Two worlds, two palettes. Mystics are dark and rich with gold trim. Humans
  // are light, toy-like and trimmed in orange.
  const PAL = {
    grape:0x8c4bff, plum:0x3b1a6e, night:0x241047, gold:0xffc933, lilac:0xc9a2ff, ember:0xff6a3d, spark:0xe6c4ff,
    skin:0xf2b48c, sprout:0x9be26a, stone:0x77708c, slate2:0x554d6b, moss:0x6fae3f, bark:0x7a4a2c, bone:0xf4ead2,
    orange:0xff8a1e, cream:0xf2e8d5, slate:0x2b4656, navy:0x1c2f3b, steel:0x8fa3ab, cyan:0x3fd9e6, white:0xffffff, black:0x15151b, red:0xe8402c
  };
  const models = Object.create(null);
  // spec: {build(o, far), far:true when a lighter copy exists, kind, top}
  // build draws with the Builder `o`. far is true for the copy used when the
  // camera shows the whole lane.
  const add = (id, spec) => { models[id] = {id, kind:'unit', top:2, ...spec}; };
  const made = new Map();
  const verts = (id, far = false) => {
    const spec = models[id];
    if (!spec) return null;
    const key = id + (far && spec.far ? '~' : '');
    if (!made.has(key)) {
      const o = new Builder();
      spec.build(o, far && !!spec.far);
      made.set(key, o.done());
    }
    return made.get(key);
  };
  // A few rounded shapes the Builder lacks. All take the Builder first and
  // respect its current transform, color and joint.
  const shape = {
    // Rounded barrel or head: radius r, height h, flattened at both ends.
    pill(o, x, y, z, r, h, n = 8) { return o.lathe(x, y, z, [[0, 0], [r * .72, 0], [r, h * .22], [r, h * .74], [r * .68, h], [0, h]], n); },
    // Egg or ball with its center at y.
    egg(o, x, y, z, r, h = r, n = 8) { return o.lathe(x, y, z, [[0, -h], [r * .62, -h * .78], [r, -h * .15], [r * .9, h * .42], [r * .48, h * .88], [0, h]], n); },
    // Flat coin lying on y.
    disc(o, x, y, z, r, h, n = 10) { return o.lathe(x, y, z, [[0, 0], [r, 0], [r, h], [0, h]], n); },
    // Ring lying flat: outer r, inner k, height h.
    ring(o, x, y, z, r, k, h, n = 16) { return o.lathe(x, y, z, [[k, 0], [r, 0], [r, h], [k, h], [k, 0]], n); }
  };
  WG.RiftArt = {PAL, models, add, verts, shape, drop() { made.clear(); }};
})((globalThis.WG = globalThis.WG || {}));
