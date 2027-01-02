// Battlefields. A campaign names one in sim.theater and the renderer reads its
// look from there. Without a name, or with an unknown one, it is the river
// valley. A look changes light, ground and edge scenery. Positions stay.
// campaign.js applies the rules of the place, and company.js the level it needs.
((WG) => {
  'use strict';
  const {smooth, clamp} = WG, {abs, hypot, max, min, sin, cos, exp} = Math;

  const river = {
    id: 'river', name: 'River Valley',
    note: 'Desert river crossing, from morning to a short night.',
    level: 0, brief: 'No special rules',
    // Extra #define for the shaders. The river valley has none, so its
    // programs, uniforms and draw calls are the plain ones.
    shader: null,
    // Time of day, linear sun, sky fill, bounce from the ground and haze.
    sky: [
      [0, [2.22, 1.63, 1.22], [0.40, 0.48, 0.59], [0.32, 0.26, 0.22], [0.18, 0.15, 0.13]],
      [0.25, [2.25, 2.10, 1.84], [0.41, 0.52, 0.64], [0.34, 0.29, 0.24], [0.22, 0.21, 0.2]],
      [0.52, [2.39, 2.08, 1.69], [0.42, 0.5, 0.61], [0.35, 0.29, 0.24], [0.21, 0.19, 0.16]],
      [0.7, [2.69, 1.51, 0.82], [0.39, 0.41, 0.53], [0.35, 0.25, 0.19], [0.19, 0.125, 0.095]],
      [0.82, [0.61, 0.77, 1.04], [0.21, 0.27, 0.38], [0.13, 0.14, 0.17], [0.06, 0.075, 0.105]],
      [0.94, [0.57, 0.70, 0.97], [0.22, 0.27, 0.37], [0.14, 0.15, 0.17], [0.06, 0.07, 0.095]],
      [1, [2.22, 1.63, 1.22], [0.40, 0.48, 0.59], [0.32, 0.26, 0.22], [0.18, 0.15, 0.13]],
    ],
    // Sun azimuth a+b*cos(day) and elevation c+d*sin(day-.3), in radians.
    arc: [-0.55, -0.75, 0.74, 0.25],
    // Night level at the ends of the day, then when it falls and when it lifts.
    dark: [0, 0.7, 0.82, 0.94, 1],
    // Low warm light across the whole valley. null leaves its slot to flashes.
    glow: [1.8, 1, 0.45],
    // Camp, depot and HQ lamps: level by day, and how much the night adds.
    lamp: [0.12, 1.45],
    tint: null,     // final colour grade
    powder: null,   // what sandy dust looks like here
    groves: true,   // the date palms in the valley mesh
    wet: true,      // rain darkens the ground and stands in puddles
    flakes: 0,      // falling snow, never on Low or with reduced motion
    map: null,      // ground map for the shader, see below
    beams: false,   // headlights on moving trucks, drawn into the map
    scatter: {},    // [x, z, height, yaw] by model key in WG.Borrowed
  };

  // Lamps stand on the far verge, so a mast never hides the road or a truck.
  // [x, z, height, yaw, pool radius, pool reach in front of the mast]
  const masts = [
    [-11.3, 20.9, 6.2, 0.1, 8.4, 4.9], [11.3, 20.9, 6.2, -0.1, 8.4, 4.9],
    [-21, 20.6, 6.2, 0.1, 8.4, 4.4], [21, 20.6, 6.2, -0.1, 8.4, 4.4],
    [-45.4, 11.2, 6.4, 2.88, 9, 7.4], [45.4, 11.2, 6.4, -2.88, 9, 7.4],
    [-54.3, 10.6, 6.4, 2.6, 9, 6.6], [54.3, 10.6, 6.4, -2.6, 9, 6.6],
    [-46, -11, 6.4, -0.35, 9, 6.6], [46, -11, 6.4, 0.35, 9, 6.6],
  ];
  // Pools that need no mast: both gates, the truck turning circles, the yard.
  const pools = [
    [-43, 0, 9, 0.8], [43, 0, 9, 0.8], [-49, 0, 11, 0.62], [49, 0, 11, 0.62],
    [-28, 22.4, 6.5, 0.6], [28, 22.4, 6.5, 0.6], [-34, 19.4, 7.5, 0.75], [34, 19.4, 7.5, 0.75],
    [-8, 31, 9, 0.62], [0, 32, 9, 0.62], [8, 31, 9, 0.62],
    [-14.9, 38, 8, 0.5], [-52, -15, 6.5, 0.42], [52, -15, 6.5, 0.42],
  ];

  const night = {
    ...river, id: 'night', name: 'Night Shift',
    note: 'The same valley by moonlight. Lamps on the road and at both bases.',
    level: 1, brief: 'Slower trucks, higher bids, longer deepfakes',
    rules: {speed: .9, fooled: 1.5, bid: 1.08},
    shader: 'NIGHT',
    sky: [
      [0, [1.02, 0.66, 0.66], [0.25, 0.28, 0.46], [0.17, 0.15, 0.21], [0.085, 0.075, 0.13]],
      [0.15, [0.43, 0.64, 1.0], [0.115, 0.19, 0.33], [0.07, 0.09, 0.145], [0.018, 0.03, 0.062]],
      [0.5, [0.49, 0.72, 1.12], [0.12, 0.20, 0.35], [0.075, 0.095, 0.15], [0.016, 0.028, 0.06]],
      [0.84, [0.43, 0.64, 1.0], [0.115, 0.19, 0.33], [0.07, 0.09, 0.145], [0.018, 0.03, 0.062]],
      [1, [1.02, 0.66, 0.66], [0.25, 0.28, 0.46], [0.17, 0.15, 0.21], [0.085, 0.075, 0.13]],
    ],
    arc: [-2.35, 0.3, 0.72, 0.1],
    dark: [0.62, 0.02, 0.13, 0.86, 1],
    glow: null,
    lamp: [0.3, 1.1],
    tint: [0.96, 0.99, 1.07],
    map: {width: 248, height: 152, draw: lamplight},
    beams: true,
    scatter: {floodlight: masts.map(([x, z, h, yaw]) => [x, z, h, yaw])},
  };

  const winter = {
    ...river, id: 'winter', name: 'Winter Line',
    note: 'Snow on the valley, ploughed roads and a low cold sun.',
    level: 2, brief: 'Fewer recruits, slower trucks, much higher bids',
    rules: {speed: .92, spawn: .88, bid: 1.15},
    shader: 'SNOW',
    sky: [
      [0, [1.66, 1.14, 0.93], [0.40, 0.48, 0.66], [0.30, 0.31, 0.37], [0.13, 0.14, 0.19]],
      [0.25, [1.62, 1.50, 1.38], [0.42, 0.53, 0.70], [0.32, 0.35, 0.41], [0.20, 0.26, 0.35]],
      [0.52, [1.70, 1.50, 1.30], [0.42, 0.52, 0.69], [0.32, 0.34, 0.40], [0.19, 0.24, 0.33]],
      [0.7, [1.78, 0.98, 0.72], [0.38, 0.41, 0.61], [0.28, 0.27, 0.35], [0.17, 0.12, 0.18]],
      [0.82, [0.44, 0.57, 0.86], [0.17, 0.23, 0.37], [0.11, 0.14, 0.20], [0.045, 0.065, 0.11]],
      [0.94, [0.42, 0.54, 0.82], [0.18, 0.23, 0.36], [0.12, 0.14, 0.20], [0.05, 0.065, 0.10]],
      [1, [1.66, 1.14, 0.93], [0.40, 0.48, 0.66], [0.30, 0.31, 0.37], [0.13, 0.14, 0.19]],
    ],
    arc: [-0.75, -0.55, 0.6, 0.16],
    glow: null,
    tint: [0.985, 1, 1.03],
    powder: [0.78, 0.83, 0.9],
    groves: false,
    wet: false,
    flakes: 620,
    map: {width: 496, height: 304, draw: ploughed},
    scatter: {
      'pine-a': [[-62,-20.7,4.7,5.4],[55.9,-21.3,4.9,2.6],[-14.6,-24,4.6,3.9],[14.6,-22,4.4,0.9],[49,-23.1,4.4,5.3],[-47.9,-22.8,4.7,3.3],[-1.7,-22.7,4.5,3.9],[-28.7,-35.3,7.3,4.9],[2.7,-34.1,7.8,3.8],[31.8,-35.4,6.9,1.2],[61.5,-37.7,5.9,2],[-56.4,16.5,5.6,2.7],[-60.5,12.3,8.3,5.3],[53.4,16.7,6,0.3],[-39.4,35.4,6.1,4.9],[-43.7,30.8,7.3,4.8],[44.7,27.2,6.9,6.2],[38.8,30.5,5.8,4.2],[-58.7,31.9,6.7,0.8],[60.1,42.6,6.1,0.4],[30.4,40.3,8.3,4.2],[21.2,40.6,6.5,5.6]],
      'pine-b': [[-58.8,-20.9,5.9,0.2],[-22.6,-22.3,5.6,4.3],[-19.2,-22.3,4.4,3.3],[9.9,-22.1,4.4,4.4],[47.1,-23.4,5.4,6.2],[-45.4,-22.9,6,5.2],[-23.6,-35.7,6,2.5],[-31.8,-35.1,7,4.2],[-2.1,-34.8,7.4,5.2],[30.2,-33.8,6.2,1.4],[-54.2,-38.6,6.1,5.7],[-56.9,18.6,5.7,5.9],[54.8,21.3,5.7,0.5],[57.4,21.8,7.2,1.8],[-44.7,36.4,7.9,1.9],[49.6,33.4,7.2,1],[38.9,39.1,6.7,2.8],[-54.2,35.2,7.2,4.3],[53,36.5,7.2,4.2],[25.5,40,6.6,2.2],[-28.4,40.8,6.4,2.2],[23.5,38,7.5,3.9]],
      'pine-c': [[56.7,-23.1,5.1,0.1],[-25,-23.9,4.5,0.8],[18.5,-22.1,4.8,3.1],[13,-22,4.5,0.9],[45.1,-22.3,5.9,5.1],[-4.3,-24.3,5.3,0.6],[-20.8,-36.7,7.7,4.7],[-5.2,-38.1,5.9,6.1],[6.9,-34.9,7.6,4.7],[55.5,-37.6,7.2,0.8],[-59.6,-38.3,5.9,2],[-57.6,12.7,6.5,2.4],[55.1,18.7,8.3,1.2],[-42,37.8,6.3,1.1],[-48.9,34.8,8.4,1.2],[43.6,31,6.8,5.4],[46.8,33.8,7.7,2.4],[-59.9,41.4,7.9,3.8],[58.5,37.2,8.1,0.2],[28,41.3,6.6,4.5],[-30.9,40.7,5.8,5.6]],
      'rock-snow': [[-18.6,-25,1.1,0.9],[-42.9,-23.5,1,5.7],[-38.4,-22.7,0.9,5],[42.4,-22.5,1.5,3.4],[40.3,-22.4,0.9,0.6],[13.3,-36.2,1.1,3.6],[17.8,-34,1.5,5.4],[26.2,-32.8,1,1.6],[35.2,-33,1.5,1.9],[-54.1,19.9,1.7,4.3],[-51.3,18.1,1.4,3.4],[-49.1,21.8,1.8,0.2],[-56.9,39.4,2.2,0.7],[47.2,31.2,1.2,6.1],[60.8,35.6,0.9,0.1],[49.4,38.9,1.5,0.2],[43.9,34.9,1,0.2],[20.4,37.9,1.2,3],[23.4,40.1,0.9,1.5],[-26.9,31.2,1.2,3.1]],
    },
  };

  // The Meadow belongs to the two-world war, so it is not on the campaign's list.
  const meadow = {
    ...river, id: 'meadow', name: 'The Meadow',
    note: 'The nice bit of grass between two worlds. Everyone wants it. Nobody mows it.',
    shader: 'MEADOW',
    sky: [
      [0, [2.35, 1.95, 1.60], [0.56, 0.60, 0.80], [0.36, 0.38, 0.28], [0.34, 0.30, 0.46]],
      [0.35, [2.45, 2.20, 1.85], [0.55, 0.66, 0.84], [0.36, 0.40, 0.28], [0.30, 0.38, 0.52]],
      [0.7, [2.60, 1.85, 1.35], [0.60, 0.55, 0.76], [0.40, 0.36, 0.28], [0.44, 0.27, 0.36]],
      [1, [2.35, 1.95, 1.60], [0.56, 0.60, 0.80], [0.36, 0.38, 0.28], [0.34, 0.30, 0.46]],
    ],
    arc: [-0.55, -0.35, 0.86, 0.12],
    dark: [0, 2, 3, 4, 5],
    glow: null,
    tint: [1.06, 1.03, 1.05],
    powder: [0.62, 0.5, 0.32],
    groves: false,
    wet: false,
    map: {width: 496, height: 304, draw: ploughed},
    scatter: {'pine-a': winter.scatter['pine-a'], 'pine-b': winter.scatter['pine-b'], 'pine-c': winter.scatter['pine-c']},
  };

  // Ground maps cover the painted valley, x from -HX to HX and z from -HZ to HZ.
  const each = (width, height, f) => {
    const {HX, HZ} = WG.World, out = new Uint8Array(width * height * 4);
    for (let j = 0, k = 0; j < height; j++) for (let i = 0; i < width; i++, k += 4)
      f(((i + .5) / width * 2 - 1) * HX, ((j + .5) / height * 2 - 1) * HZ, (n, v) => { out[k + n] = clamp(v, 0, 1) * 255; });
    return out;
  };
  // Red is lamp light. Green is left empty for the headlights of this frame.
  function lamplight(width, height) {
    const lights = [...pools, ...masts.map(([x, z, , yaw, r, reach]) => [x + sin(yaw) * reach, z + cos(yaw) * reach, r, .95])];
    return each(width, height, (x, z, set) => {
      let sum = 0;
      for (const [X, Z, r, level] of lights) {
        const d = ((x - X) ** 2 + (z - Z) ** 2) / (r * r);
        if (d < 1) sum += level * (1 - d) * (1 - d);
      }
      set(0, 1 - exp(-1.25 * sum));
    });
  }
  // Red is worn tyre tracks, green bare churned earth, blue ploughed asphalt
  // and alpha the height of the snow banks the plough left behind.
  function ploughed(width, height) {
    const {World} = WG, lane = WG.Models.laneDist, band = (d, a, b) => smooth(b, a, abs(d));
    return each(width, height, (x, z, set) => {
      const X = abs(x), bend = X < 40 && z > 12 ? lane(x, z) : 99;
      const entry = z > 26.5 ? abs(x - World.SERVICE_X) + .31 - 1.24 * smooth(31.2, 27.6, z) : 99;
      const road = min(bend, entry), loop = hypot(X - 30.7, z - 20.8);
      const lot = max(X - 11.67, abs(z - 29.41) - 5.93);
      const edge = min(road - 2.95, loop - 5.1, lot);           // metres outside the asphalt
      const pad = hypot(X - 52, z + 15) - 5.9, yard = max(abs(X - 49) - 7.5, abs(z) - 9.1);
      const gate = hypot(X - 43, z + 1) - 2, camp = hypot(X - 37, z - 17) - 5.2;
      // Trucks keep to two lanes, each with a pair of wheel tracks.
      const wheels = band(abs(road - 1.55) - .74, .1, .36);
      const circle = X > 24 ? band(abs(loop - 1.55) - .74, .1, .36) : 0; // where they turn around and unload
      set(0, max(wheels * smooth(.4, -.3, road - 2.95) * smooth(31.2, 30.2, X), circle, .8 * smooth(.6, -1, lot)));
      // Tanks grind two trenches between the gates. Camps, gates and yards are trodden.
      const rut = abs(abs(z + 1 + .11 * sin(x * .35)) - 1.29);
      set(1, max(smooth(.62, .16, rut) * smooth(46, 41, X) * .95, smooth(1.5, -2.6, yard) * .6,
        smooth(2.6, -2.4, gate) * .7, smooth(1.8, -2.6, camp) * .72, smooth(1.1, 0, pad) * .3));
      set(2, smooth(.16, -.14, edge));
      set(3, max(band(edge - .62, .1, .68), .8 * band(pad - .5, .1, .7)));
    });
  }

  const looks = new Map([river, night, winter, meadow].map(look => [look.id, look]));
  WG.THEATERS = [river, night, winter].map(({id, name, note, level, brief, rules}) => ({id, name, note, level, brief, ...rules && {rules}}));
  WG.theater = id => looks.get(id) || river;
  // The daily operation moves to the next battlefield every UTC day, open or not.
  WG.dailyTheater = key => WG.THEATERS[(Math.floor(Date.parse(key) / 864e5) || 0) % WG.THEATERS.length].id;
})(globalThis.WG = globalThis.WG || {});
