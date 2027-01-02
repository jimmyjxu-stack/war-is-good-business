// Model library. Every mesh the game can draw, on a turntable.
// The page reuses the game's own vertex shader, so joints, rotors and walker
// legs sit exactly where they do in play. Only the lighting is simpler.
(() => {
  'use strict';
  const WG = globalThis.WG, M = WG.Models, $ = id => document.getElementById(id);
  const stage = $('stage'), grid = $('grid');
  const gl = stage.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) {
    $('name').textContent = 'This page needs WebGL2';
    $('note').textContent = 'This browser did not provide it, so the models cannot be drawn here.';
    return;
  }

  const HEADER = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
  const FS = `
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vM; out vec4 o;
uniform vec3 uEye; uniform vec3 uKey;
void main(){
  vec3 n=normalize(vN); if(!gl_FrontFacing)n=-n;
  vec3 v=normalize(uEye-vP);
  float metal=vM.y>1.5?0.:vM.y, glow=vM.x;
  float key=max(dot(n,uKey),0.), fill=max(dot(n,normalize(vec3(-uKey.x,.2,-uKey.z))),0.);
  vec3 sky=mix(vec3(.17,.16,.15),vec3(.5,.55,.63),.5+.5*n.y);
  float spec=pow(max(dot(n,normalize(uKey+v)),0.),mix(10.,60.,metal))*mix(.05,.5,metal);
  float rim=pow(1.-max(dot(n,v),0.),3.)*.1;
  vec3 c=vC*(sky+key*vec3(1.55,1.45,1.25)+fill*vec3(.15,.19,.27))+spec+rim+vC*glow*1.4;
  c=c*1.08/(1.+c*.55);
  o=vec4(pow(max(c,0.),vec3(1./2.2)),1.);
}`;
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, HEADER + source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, WG.Shaders.meshVS));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const U = Object.fromEntries(['uVP', 'uTime', 'uCastle', 'uWind', 'uEye', 'uKey'].map(n => [n, gl.getUniformLocation(program, n)]));
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  // The roster decodes its packed models through a mesh factory. Keep the
  // arrays instead of uploading them, and do the same for the satellite.
  const keep = (verts, max, index) => ({ verts, index, count: 0, clear() {}, push() {}, upload() {}, draw() {}, free() {} });
  const roster = new WG.Roster(keep);
  let satellite = null;
  try {
    const pass = new WG.Satellite((verts) => (satellite = keep(verts)));
    pass.start(0, 0);
    pass.fill(.5, { push() {} }, { x: 0, y: 40, z: 60, yaw: 0, dist: 100 });
  } catch { /* The pass needs a live camera. The body is already captured. */ }

  const stand = (tier, s) => ({ tier, s, x: 0, z: 0, px: 0, pz: 0, mv: 0, walk: 0, atk: 99, hurt: 99, ammo: 3, pitch: 0,
    yaw: tier === 16 || tier === 11 ? (s ? -1 : 1) * Math.PI / 2 : 0 });
  const TEAM = [WG.mechPose(stand(13, 0)).slice(8, 11), WG.mechPose(stand(13, 1)).slice(8, 11), [1, 1, 1]];
  const upgrades = Object.fromEntries(WG.UPGRADES.map(u => [u.id, u]));
  const forecasts = Object.fromEntries(WG.CONDITIONS.map(c => [c.id, c.name]));

  // [x,y,z,yaw, phase,motion,kick,fall, r,g,b,flash, scale,param,pitch,bank]
  const unit = (team, phase = 0, motion = 0, param = 0) => [0, 0, 0, 0, phase, motion, 0, 0, ...TEAM[team], 0, 1, param, 0, 0];
  const fixed = team => [0, 0, 0, 0, 0, 0, 9, 0, ...TEAM[team], 0, 1, 0, 0, 0];
  const entries = [];
  const add = e => entries.push({ team: 2, mode: 0, note: '', source: 'Built in code', inst: (team) => unit(team), ...e });
  const forge = (id, group, name, team, note, rate = 1) => {
    const m = roster.models[id];
    if (!m) return;
    const far = [roster.models[id + '-mid'], roster.models[id + '-far']].filter(Boolean).map(l => (l.index.length / 3).toLocaleString('en-US'));
    const walk = group === 'Infantry' && far.length;
    add({ id, group, name, team, source: 'Forge model', get: () => m,
      note: [note, far.length ? 'Lighter versions for distance: ' + far.join(' and ') + ' triangles.' : ''].filter(Boolean).join(' '),
      inst: (t, time, moving) => walk ? unit(t, moving ? time * 6.4 : 0, moving ? 1 : 0)
        : id.endsWith('-ciws') ? unit(t, 0, moving ? time * 1.4 : 0) : unit(t, moving ? time * rate : 0) });
  };
  const built = (id, group, name, make, extra = {}) => add({ id, group, name, make, ...extra });

  for (const [side, label, t] of [['east', 'Eastern Coalition', 0], ['west', 'Western Alliance', 1]]) {
    forge(side + '-rifle', 'Infantry', 'Rifleman, ' + label, t, 'The basic soldier on each side.');
    forge(side + '-powered', 'Infantry', 'Powered exoskeleton, ' + label, t, 'Infantry after an exoskeleton delivery.');
    forge(side + '-suit', 'Infantry', 'Advanced suit, ' + label, t, 'Infantry in late-game sealed suits.');
  }
  forge('atTube', 'Infantry', 'Anti-tank launcher', 2, 'Single-use tube carried on the shoulder or slung on the pack.');
  // The shader lifts the tube from its own origin to the shoulder mount.
  Object.assign(entries[entries.length - 1], { source: 'Built in code', bounds: { center: [.29, 1.64, .3], radius: .78 } });
  forge('east-tank', 'Armor and mechs', 'Breacher tank, Eastern Coalition', 0, 'Rolls on the enemy HQ once a side leads.', 2);
  forge('west-tank', 'Armor and mechs', 'Breacher tank, Western Alliance', 1, 'Rolls on the enemy HQ once a side leads.', 2);
  for (const [tier, name] of [[11, 'Sentry Rover'], [12, 'Gun Dog'], [13, 'Robot Gunner'], [14, 'Siege Exosuit'], [16, 'Tracked Escort']]) {
    const size = WG.mechScale(tier), top = WG.mechTop(tier), reach = WG.mechReach(tier) * size;
    built('mech-' + tier, 'Armor and mechs', name, () => ({ verts: M.mech(tier) }), { team: 0,
      note: 'Protection delivery from day ' + tier + '.',
      bounds: { center: [0, top / 2, 0], radius: Math.hypot(top / 2, reach * .75) + .2 },
      inst: (t, time, moving) => {
        const pose = WG.mechPose({ ...stand(tier, t === 1 ? 1 : 0), mv: moving ? 1 : 0, walk: moving ? time * 2.4 : 0 });
        pose[0] = pose[1] = pose[2] = 0;
        if (t === 2) pose.splice(8, 3, ...TEAM[2]);
        return pose;
      } });
  }
  forge('east-ciws', 'Base defense', 'CIWS, Eastern Coalition', 0, 'Rotary gun that shoots down incoming rounds at the HQ.');
  forge('west-ciws', 'Base defense', 'CIWS, Western Alliance', 1, 'Rotary gun that shoots down incoming rounds at the HQ.');
  forge('truck-logistics', 'Supply fleet', 'Logistics truck', 2, 'Your truck for rations and medical cargo.', 3);
  forge('truck-weapons', 'Supply fleet', 'Weapons truck', 2, 'Your truck for rifles and drones.', 3);
  forge('truck-protection', 'Supply fleet', 'Protection truck', 2, 'Your truck for exoskeletons and mechs.', 3);
  forge('truck-firepower', 'Supply fleet', 'Firepower truck', 2, 'Your truck for mortars, rockets and air support.', 3);
  forge('medevac', 'Supply fleet', 'Medevac helicopter', 2, 'Medical Evacuation, day 6.');
  forge('airlift', 'Supply fleet', 'Airlift helicopter', 2, 'Airlift Reinforcements, day 7.');
  forge('rover', 'Supply fleet', 'Supply rover', 2, 'Automated Logistics, day 8.', 5);
  forge('medic', 'Supply fleet', 'Robotic medic', 2, 'Robotic Medics, day 9.');
  forge('mortar', 'Fire support', 'Mortar', 0, 'Mortars, day 3.');
  forge('howitzer', 'Fire support', 'Howitzer', 0, 'Howitzers, day 5.');
  forge('himars', 'Fire support', 'M142 HIMARS', 0, 'Rocket launcher, day 6.', 3);
  forge('swarm-carrier', 'Fire support', 'Drone swarm launcher', 0, 'Ground rack for the Drone Swarm, day 7.');
  forge('drone', 'Drones', 'Combat drone', 0, 'One-way attack drone from a weapons delivery.');
  forge('swarm', 'Drones', 'Swarm drone', 0, 'One of the drones a swarm launches.');
  forge('propDrone', 'Drones', 'Rack drone', 0, 'The small drone that leaves the swarm launcher.');
  forge('gunship', 'Aircraft', 'Attack helicopter', 0, 'Attack Helicopters, day 9.');
  forge('jet', 'Aircraft', 'Strike jet', 0, 'Advanced Air Support, day 10.');
  built('carrier', 'Aircraft', 'Drone carrier', () => ({ verts: M.supportAircraft('carrier') }), { team: 0, note: 'Drone Carrier, day 12.', inst: (t, time, moving) => unit(t, moving ? time : 0) });
  built('quad', 'Aircraft', 'Quad gunship', () => ({ verts: M.supportAircraft('quad') }), { team: 0, note: 'Cloaked Quad Gunship, day 14.', inst: (t, time, moving) => unit(t, moving ? time : 0) });
  built('ac130', 'Aircraft', 'AC-130 gunship', () => ({ verts: M.supportAircraft('ac130') }), { team: 0, note: 'AC-130 Gunship, day 16.', inst: (t, time, moving) => unit(t, moving ? time : 0) });
  for (const [kind, name] of [[0, 'Mortar shell'], [1, 'Rocket'], [2, 'Air-launched missile']]) {
    built('round-' + kind, 'Munitions', name, () => ({ verts: M.round(kind) }), { team: 0, note: 'Drawn in flight with its exhaust plume.', inst: t => unit(t, 0, 0, 1) });
  }
  const armed = { ciws: 1, dome: 1, laser: 1, patriot: 1 };
  built('hq-east', 'Buildings', 'Headquarters, Eastern Coalition', () => ({ verts: M.castle(0, armed) }), { team: 0, mode: 1, inst: fixed, note: 'Shown with all four defenses fitted: CIWS, Iron Dome, laser battery and Patriot.' });
  built('hq-west', 'Buildings', 'Headquarters, Western Alliance', () => ({ verts: M.castle(1, armed) }), { team: 1, mode: 1, inst: fixed, note: 'Shown with all four defenses fitted: CIWS, Iron Dome, laser battery and Patriot.' });
  built('retrofit', 'Buildings', 'HQ Retrofit', () => ({ verts: M.fort(1, upgrades.mason.max) }), { mode: 1, inst: fixed, note: 'Armor added by the HQ Retrofit upgrade, at level ' + upgrades.mason.max + '.' });
  for (const d of WG.DEFENSES.filter(d => d.tower)) {
    built('tower-' + d.id, 'Buildings', d.name, () => ({ verts: M.tower(d.id) }), { team: 0, note: 'Sold to either side after day ' + d.day + '. ' + d.text,
      source: { public: 'Public model pack', private: 'From Rookford' }[WG.Borrowed?.from(d.id)] || 'Built in code' });
  }
  // The rest of the public model pack.
  for (const [key, name, team, note] of [['floodlight', 'Light mast', 0], ['sandbags', 'Sandbag wall'], ['wire', 'Coiled wire'], ['container', 'Shipping container', 0],
    ['crates', 'Crates and drum', 0], ['generator', 'Field generator', 0], ['watertower', 'Water tower', 0], ['fuel-truck', 'Fuel truck', 0],
    ['pine-a', 'Snowy pine A'], ['pine-b', 'Snowy pine B'], ['pine-c', 'Snowy pine C'], ['rock-snow', 'Snow-capped rock']]) {
    if (WG.Borrowed?.has(key)) built('pack-' + key, 'Base dressing', name, () => ({ verts: WG.Borrowed.mesh(key) }), { team: team ?? 2, source: 'Public model pack', note: 'Sources and rights are in PACK-CREDITS.md.' });
  }
  // Shared from the Rookford model library and waiting for the coastal map.
  for (const [key, name] of [['hovercraft', 'Hovercraft'], ['landing-craft', 'Landing craft']]) {
    if (WG.Borrowed?.has(key)) built(key, 'Naval, not in play yet', name, () => ({ verts: WG.Borrowed.mesh(key) }), { source: 'From Rookford', note: 'Brought over from Frontline Defense: Rookford for the coastal map. It does not appear in battle yet.' });
  }
  for (const id of Object.keys(M.WORKS)) {
    const level = Math.min(upgrades[id]?.max || 1, 4);
    built('works-' + id, 'Depot', upgrades[id]?.name || id, () => ({ verts: M.works(id, level) }), { mode: 2, inst: fixed, note: 'Built at your depot by this upgrade. Shown at level ' + level + '.' });
  }
  for (const id of Object.keys(M.DAYS)) {
    built('day-' + id, 'Depot', 'Forecast stall, ' + (forecasts[id] || id), () => ({ verts: M.day(id) }), { mode: 2, inst: fixed, note: 'Appears beside the depot on a ' + (forecasts[id] || id) + ' day.' });
  }
  if (satellite) add({ id: 'satellite', group: 'Battlefield', name: 'Satellite', get: () => satellite, note: 'Passes overhead when a shutdown order is accepted.' });
  roster.wrecks.forEach((w, i) => add({ id: 'wreck-' + i, group: 'Battlefield', name: 'Tank wreck ' + (i + 1), source: 'Forge model, burnt in code', get: () => w.model,
    note: 'A burnt-out ' + (i < 2 ? 'Eastern' : 'Western') + ' Breacher with debris and scorched ground. Blocks the line of fire.', inst: t => unit(2) }));
  built('scenery', 'Battlefield', 'Battlefield', () => ({ verts: M.scenery() }), { mode: 2, heavy: true, inst: () => [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0],
    note: 'Terrain, roads, depot and scenery as one mesh. The game adds painted textures on top.' });

  // Geometry, bounds and buffers.
  const cache = new Map();
  function data(e) {
    if (cache.has(e.id)) return cache.get(e.id);
    const d = e.get ? e.get() : e.make();
    if (!e.heavy) cache.set(e.id, d);
    return d;
  }
  function measure(e, d) {
    e.triangles = d.index ? d.index.length / 3 : d.verts.length / 48;
    e.tinted = false;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], v = d.verts;
    for (let i = 0; i < v.length; i += 16) {
      if (v[i + 9] > 0) e.tinted = true;
      for (let a = 0; a < 3; a++) { const p = v[i + a]; if (p < lo[a]) lo[a] = p; if (p > hi[a]) hi[a] = p; }
    }
    if (!e.bounds) e.bounds = { center: lo.map((l, a) => (l + hi[a]) / 2), radius: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 };
    if (e.bounds.radius <= 0) e.bounds.radius = 1;
  }
  function upload(d) {
    const vao = gl.createVertexArray(), vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, d.verts, gl.STATIC_DRAW);
    for (const [at, size, offset] of [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 4, 40], [4, 2, 56]]) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 64, offset);
    }
    let ibo = null;
    if (d.index) {
      ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.index, gl.STATIC_DRAW);
    }
    gl.bindVertexArray(null);
    return { vao, vbo, ibo, count: d.index ? d.index.length : d.verts.length / 16, indexed: !!d.index,
      free() { gl.deleteVertexArray(vao); gl.deleteBuffer(vbo); if (ibo) gl.deleteBuffer(ibo); } };
  }

  // Camera.
  const FOV = 30 * Math.PI / 180;
  function viewProjection(b, yaw, pitch, zoom, aspect) {
    const fit = Math.min(1, aspect) * Math.sin(FOV / 2) || 1;
    const dist = b.radius / fit * .86 * zoom;
    const c = b.center, cp = Math.cos(pitch);
    const eye = [c[0] + dist * cp * Math.sin(yaw), c[1] + dist * Math.sin(pitch), c[2] + dist * cp * Math.cos(yaw)];
    const f = WG.V.norm([c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]]);
    const s = WG.V.norm(WG.V.cross(f, [0, 1, 0])), u = WG.V.cross(s, f);
    const near = Math.max(.02, dist - b.radius * 1.6), far = dist + b.radius * 1.6;
    const t = 1 / Math.tan(FOV / 2), n = 1 / (near - far);
    const P = [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) * n, -1, 0, 0, 2 * far * near * n, 0];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const Vw = [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, eye), -dot(u, eye), dot(f, eye), 1];
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += P[k * 4 + row] * Vw[col * 4 + k];
      out[col * 4 + row] = sum;
    }
    return { vp: out, eye };
  }
  function draw(e, buffer, inst, yaw, pitch, zoom, time) {
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const { vp, eye } = viewProjection(e.bounds, yaw, pitch, zoom, w / h);
    gl.uniformMatrix4fv(U.uVP, false, vp);
    gl.uniform3fv(U.uEye, eye);
    gl.uniform3fv(U.uKey, WG.V.norm([Math.sin(yaw - .75), .95, Math.cos(yaw - .75)]));
    gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uCastle, e.mode);
    gl.uniform1f(U.uWind, 1);
    gl.bindVertexArray(buffer.vao);
    for (let i = 0; i < 4; i++) gl.vertexAttrib4f(5 + i, inst[i * 4], inst[i * 4 + 1], inst[i * 4 + 2], inst[i * 4 + 3]);
    if (buffer.indexed) gl.drawElements(gl.TRIANGLES, buffer.count, gl.UNSIGNED_SHORT, 0);
    else gl.drawArrays(gl.TRIANGLES, 0, buffer.count);
    gl.bindVertexArray(null);
  }

  // Page.
  const HOME = { yaw: .62, pitch: .3 };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const view = { i: -1, yaw: HOME.yaw, pitch: HOME.pitch, zoom: 1, spin: !still, moving: !still, team: 2, buffer: null, entry: null };
  const count = n => Math.round(n).toLocaleString('en-US');
  let group = null;
  entries.forEach((e, i) => {
    if (e.group !== group) {
      group = e.group;
      const h = document.createElement('h2');
      h.textContent = group;
      h.dataset.group = group;
      grid.append(h);
    }
    const card = document.createElement('button');
    card.type = 'button'; card.className = 'card'; card.dataset.i = i; card.setAttribute('aria-pressed', 'false');
    card.innerHTML = '<canvas width="320" height="240" aria-hidden="true"></canvas><b></b><span>Loading</span>';
    card.querySelector('b').textContent = e.name;
    e.card = card;
    grid.append(card);
  });
  for (const h of grid.querySelectorAll('h2')) {
    const n = entries.filter(e => e.group === h.dataset.group).length;
    h.insertAdjacentHTML('beforeend', ' <small>' + n + '</small>');
  }

  function resize(wide, high) {
    if (stage.width !== wide || stage.height !== high) { stage.width = wide; stage.height = high; }
  }
  function fitStage() {
    const ratio = Math.min(devicePixelRatio || 1, 2), box = stage.getBoundingClientRect();
    resize(Math.max(2, Math.round(box.width * ratio)), Math.max(2, Math.round(box.height * ratio)));
  }
  function paint() {
    if (!view.buffer) return;
    const e = view.entry, t = performance.now() / 1000;
    fitStage();
    draw(e, view.buffer, e.inst(view.team, t, view.moving), view.yaw, view.pitch, view.zoom, view.moving ? t : 0);
  }
  function thumb(e) {
    const d = data(e);
    if (!e.bounds || e.triangles === undefined) measure(e, d);
    const buffer = e === view.entry ? view.buffer : upload(d);
    const target = e.card.querySelector('canvas');
    resize(target.width, target.height);
    draw(e, buffer, e.inst(e.team, 0, false), HOME.yaw, HOME.pitch, 1, 0);
    const ctx = target.getContext('2d');
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(stage, 0, 0);
    if (buffer !== view.buffer) buffer.free();
    e.card.querySelector('span').textContent = count(e.triangles) + ' triangles';
    e.ready = true;
    paint();
  }
  function totals() {
    const done = entries.filter(e => e.ready);
    $('total').textContent = done.length < entries.length
      ? 'Drawing ' + (done.length + 1) + ' of ' + entries.length
      : entries.length + ' models, ' + count(done.reduce((n, e) => n + e.triangles, 0)) + ' triangles';
  }
  function select(i, reveal) {
    i = (i + entries.length) % entries.length;
    const e = entries[i];
    if (view.entry === e) return;
    const d = data(e);
    if (e.triangles === undefined) measure(e, d);
    view.buffer?.free();
    view.buffer = upload(d);
    view.entry?.card.setAttribute('aria-pressed', 'false');
    Object.assign(view, { i, entry: e, yaw: HOME.yaw, pitch: HOME.pitch, zoom: 1, team: e.team });
    e.card.setAttribute('aria-pressed', 'true');
    if (reveal) e.card.scrollIntoView({ block: 'nearest' });
    $('name').textContent = e.name;
    $('facts').textContent = [e.group, e.source, count(e.triangles) + ' triangles'].join(' · ');
    $('note').textContent = e.note;
    $('team').hidden = !e.tinted;
    labels();
    paint();
  }
  function labels() {
    $('team').textContent = view.team === 1 ? 'Colors: West' : view.team === 0 ? 'Colors: East' : 'Colors: neutral';
    $('spin').setAttribute('aria-pressed', view.spin);
    $('move').setAttribute('aria-pressed', view.moving);
  }
  grid.addEventListener('click', ev => {
    const card = ev.target.closest('.card');
    if (card) select(+card.dataset.i);
  });
  $('prev').onclick = () => select(view.i - 1, true);
  $('next').onclick = () => select(view.i + 1, true);
  $('spin').onclick = () => { view.spin = !view.spin; labels(); };
  $('move').onclick = () => { view.moving = !view.moving; labels(); paint(); };
  $('team').onclick = () => { view.team = (view.team + 1) % 3; labels(); paint(); };
  $('reset').onclick = () => { Object.assign(view, HOME, { zoom: 1 }); paint(); };
  addEventListener('keydown', ev => {
    if (ev.target.closest('input,textarea,select')) return;
    if (ev.key === 'ArrowRight') { select(view.i + 1, true); ev.preventDefault(); }
    if (ev.key === 'ArrowLeft') { select(view.i - 1, true); ev.preventDefault(); }
  });

  // Drag to orbit, pinch or wheel to zoom.
  const touches = new Map();
  let idle = 0, span = 0;
  const hold = () => { idle = performance.now() + 2500; };
  stage.addEventListener('pointerdown', ev => { stage.setPointerCapture(ev.pointerId); touches.set(ev.pointerId, [ev.clientX, ev.clientY]); span = 0; hold(); });
  stage.addEventListener('pointermove', ev => {
    const last = touches.get(ev.pointerId);
    if (!last) return;
    touches.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (touches.size === 1) {
      view.yaw -= (ev.clientX - last[0]) * .009;
      view.pitch = Math.min(1.45, Math.max(-.35, view.pitch + (ev.clientY - last[1]) * .007));
    } else if (touches.size === 2) {
      const [a, b] = [...touches.values()], now = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (span) view.zoom = Math.min(2.5, Math.max(.18, view.zoom * span / now));
      span = now;
    }
    hold();
    paint();
  });
  for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, ev => { touches.delete(ev.pointerId); span = 0; hold(); });
  stage.addEventListener('wheel', ev => {
    ev.preventDefault();
    view.zoom = Math.min(2.5, Math.max(.18, view.zoom * Math.exp(ev.deltaY * .0012)));
    hold();
    paint();
  }, { passive: false });

  let before = performance.now();
  function frame(now) {
    const dt = Math.min(.1, (now - before) / 1000);
    before = now;
    if (view.spin && !touches.size && now > idle) view.yaw += dt * .45;
    if (view.spin || view.moving) paint();
    requestAnimationFrame(frame);
  }
  addEventListener('resize', paint);

  // Show the first model at once, then fill the cards in one at a time.
  const pending = entries.slice();
  function next() {
    const e = pending.shift();
    if (!e) return totals();
    try { thumb(e); } catch (error) { e.card.querySelector('span').textContent = 'Could not draw'; console.error(e.id, error); }
    totals();
    let done = false;
    const go = () => { if (!done) { done = true; next(); } };
    requestAnimationFrame(go);
    setTimeout(go, 150);
  }
  select(0);
  totals();
  requestAnimationFrame(frame);
  next();
  window.modelLibrary = { entries, view, select };
})();
