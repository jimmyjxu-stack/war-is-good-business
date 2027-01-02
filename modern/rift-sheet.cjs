// Draws Rift War models outside the game, with the game's own vertex shader.
//   node modern/rift-sheet.cjs out.png [id ...]   contact sheet to look at
//   node modern/rift-sheet.cjs --portraits        the shop pictures in assets/
// A sheet row shows one model: front, side, back, attacking in mid-step, and
// the way it looks at the size of a phone. It also prints triangle counts.
'use strict';
const fs = require('fs'), path = require('path');
const {chromium} = require('playwright');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const FILES = ['engine', 'borrowed', 'traffic', 'freight', 'sim', 'tech', 'rift-text', 'rift', 'rift-battle', 'shaders', 'models',
  'rift-art', 'rift-troops', 'rift-beasts', 'rift-machines', 'rift-turrets', 'rift-base'].filter(f => fs.existsSync(path.join(__dirname, f + '.js')));

// Runs inside the page.
function painter() {
  const WG = globalThis.WG, A = WG.RiftArt, canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {antialias:true, alpha:true, premultipliedAlpha:true, preserveDrawingBuffer:true});
  const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
  const FS = `in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vM; out vec4 o; uniform vec3 uEye; uniform vec3 uKey;
  void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing)n=-n; vec3 v=normalize(uEye-vP);
    float glow=vM.x,metal=vM.y>1.5?0.:vM.y;
    float key=max(dot(n,uKey),0.),fill=max(dot(n,normalize(vec3(-uKey.x,.2,-uKey.z))),0.);
    vec3 sky=mix(vec3(.2,.19,.2),vec3(.55,.6,.68),.5+.5*n.y);
    float spec=pow(max(dot(n,normalize(uKey+v)),0.),mix(10.,60.,metal))*mix(.05,.5,metal);
    float rim=pow(1.-max(dot(n,v),0.),3.)*.14;
    vec3 c=vC*(sky+key*vec3(1.55,1.45,1.3)+fill*vec3(.15,.19,.27))+spec+rim+vC*glow*1.5;
    c=c*1.1/(1.+c*.5); o=vec4(pow(max(c,0.),vec3(1./2.2)),1.); }`;
  const shader = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, HEAD + source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, WG.Shaders.meshVS)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const U = Object.fromEntries(['uVP', 'uTime', 'uCastle', 'uWind', 'uEye', 'uKey'].map(n => [n, gl.getUniformLocation(program, n)]));
  gl.enable(gl.DEPTH_TEST);
  const V = WG.V, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function view(c, r, yaw, pitch, aspect, fov = .5) {
    const dist = r / Math.sin(fov / 2) * 1.02, cp = Math.cos(pitch), eye = [c[0] + dist * cp * Math.sin(yaw), c[1] + dist * Math.sin(pitch), c[2] + dist * cp * Math.cos(yaw)];
    const f = V.norm([c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]]), s = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(s, f);
    const near = Math.max(.02, dist - r * 2), far = dist + r * 2, t = 1 / Math.tan(fov / 2), n = 1 / (near - far);
    const P = [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) * n, -1, 0, 0, 2 * far * near * n, 0];
    const W = [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, eye), -dot(u, eye), dot(f, eye), 1], out = new Float32Array(16);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { let sum = 0; for (let k = 0; k < 4; k++) sum += P[k * 4 + b] * W[a * 4 + k]; out[a * 4 + b] = sum; }
    return {vp:out, eye};
  }
  globalThis.boundsOf = verts => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < verts.length; i += 16) { if (verts[i + 10] === 16) continue; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], verts[i + a]); hi[a] = Math.max(hi[a], verts[i + a]); } }
    const c = lo.map((l, a) => (l + hi[a]) / 2);
    return {lo, hi, c, r:Math.hypot(...hi.map((h, a) => h - c[a])) || 1};
  };
  // Returns a data URL. `pose` is {phase, motion, kick, param}.
  globalThis.paint = ({id, far = false, w = 300, h = 300, yaw = .6, pitch = .25, pose = {}, tight = 1, type = 'image/png', time = .4, span = 0, quality = .9, squad = [[0, 0, 0, pose.phase || 0]]}) => {
    const verts = A.verts(id, far), b = boundsOf(verts), spec = A.models[id];
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const {vp, eye} = view(span ? [b.c[0], b.c[1], b.c[2]] : b.c, span || b.r * tight, yaw, pitch, w / h);
    gl.uniformMatrix4fv(U.uVP, false, vp); gl.uniform3fv(U.uEye, eye); gl.uniform3fv(U.uKey, V.norm([Math.sin(yaw - .75), .95, Math.cos(yaw - .75)]));
    gl.uniform1f(U.uTime, time); gl.uniform1f(U.uCastle, spec.kind === 'castle' ? 1 : 0); gl.uniform1f(U.uWind, 1);
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    for (const [at, size, offset] of [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 4, 40], [4, 2, 56]]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 64, offset); }
    for (const [x, z, turn, phase] of squad) {
      const inst = [x, 0, z, turn, phase, pose.motion || 0, pose.kick || 0, pose.fall || 0, 1, 1, 1, 0, 1, pose.param ?? spec.param ?? 0, pose.pitch || 0, pose.bank || 0];
      for (let i = 0; i < 4; i++) gl.vertexAttrib4f(5 + i, ...inst.slice(i * 4, i * 4 + 4));
      gl.drawArrays(gl.TRIANGLES, 0, verts.length / 16);
    }
    gl.deleteBuffer(buffer);
    return canvas.toDataURL(type, quality);
  };
}
async function open() {
  const browser = await chromium.launch({args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport:{width:1560, height:900}});
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.setContent('<body style="margin:0;background:#7fae5b;font:600 15px sans-serif;color:#15230c"></body>');
  await page.evaluate(() => { globalThis.Octant ??= {}; });
  for (const f of FILES) await page.addScriptTag({content:read(f + '.js').replace('/*ROSTER*/', () => read('roster.glsl'))});
  await page.addScriptTag({content:'(' + painter + ')()'});
  return {browser, page, errors};
}
(async () => {
  const args = process.argv.slice(2), {browser, page, errors} = await open();
  try {
    if (args[0] === '--portraits') {
      const ids = args.slice(1).length ? args.slice(1) : await page.evaluate(() => Object.keys(WG.RIFT.arms));
      for (const id of ids) {
        const url = await page.evaluate(id => {
          // Troops are sold by the squad, so their picture shows three.
          const arm = WG.RIFT.arms[id], rank = arm.branch === 0 && WG.RiftArt.models[WG.RIFT.SIDES[arm.side].id + '-' + arm.tier];
          if (rank) return paint({id:rank.id, w:288, h:288, yaw:.5, pitch:.2, tight:1.24, pose:{...rank.portrait?.pose}, squad:[[-1, .06, .12, 1], [.66, -.85, -.1, 2.4], [.2, .4, 0, 0]], type:'image/webp', quality:.84});
          const spec = WG.RiftArt.models['icon-' + id] || WG.RiftArt.models[id] || WG.RiftArt.models[WG.RiftArt.portrait?.[id]];
          if (!spec) return null;
          const p = spec.portrait || {};
          return paint({id:spec.id, w:288, h:288, yaw:p.yaw ?? .55, pitch:p.pitch ?? .22, tight:p.tight ?? .82, pose:p.pose || {}, type:'image/webp', quality:.84});
        }, id);
        if (!url) { console.log('no model for', id); continue; }
        fs.writeFileSync(path.join(__dirname, 'assets', 'rift-' + id + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
      }
      console.log('Wrote', ids.length, 'portraits');
    } else {
      const ids = args.length > 1 ? args.slice(1) : await page.evaluate(() => Object.keys(WG.RiftArt.models));
      const table = await page.evaluate(ids => {
        const rows = [];
        for (const id of ids) {
          const spec = WG.RiftArt.models[id];
          if (!spec) { rows.push(id + ' MISSING'); continue; }
          const row = document.createElement('div');
          row.style = 'display:flex;align-items:center;border-bottom:1px solid #0003';
          const near = WG.RiftArt.verts(id), far = spec.far ? WG.RiftArt.verts(id, true) : near, b = boundsOf(near);
          const walk = {phase:1.1, motion:1, kick:.8, param:spec.param ?? .6}, px = 300;
          const shots = [{yaw:.6}, {yaw:1.57, pitch:.1}, {yaw:3.6}, {yaw:.9, pitch:.3, pose:walk, tight:1.15}, {yaw:.9, pitch:.55, far:true, pose:{phase:.8, motion:1}}];
          for (const s of shots) { const img = new Image(); img.width = img.height = px; img.src = paint({id, w:px * 1.5, h:px * 1.5, ...s}); row.append(img); }
          // Real size on a phone with the whole lane in view, tripled so it can be judged.
          const small = new Image(); small.width = small.height = 60; small.style = 'margin:10px'; small.src = paint({id, far:true, w:60, h:60, yaw:.9, pitch:.85, span:5.4, pose:{motion:1, phase:.8, param:spec.param}}); row.append(small);
          const big = new Image(); big.width = big.height = 120; big.style = 'image-rendering:pixelated'; big.src = small.src; row.append(big);
          const note = document.createElement('div');
          const line = id + ': ' + near.length / 48 + ' tris' + (spec.far ? ', far ' + far.length / 48 : '') + ', ' + b.hi.map((h, i) => (h - b.lo[i]).toFixed(1)).join(' x ') + ', y ' + b.lo[1].toFixed(2) + ' to ' + b.hi[1].toFixed(2);
          note.textContent = line.replaceAll(', ', ',\n'); note.style = 'white-space:pre;padding:8px';
          row.append(note); document.body.append(row); rows.push(line);
        }
        return rows;
      }, ids);
      console.log(table.join('\n'));
      await page.setViewportSize({width:1920, height:Math.min(8000, 302 * ids.length)});
      await page.waitForTimeout(150);
      await page.screenshot({path:path.resolve(args[0])});
    }
    if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
  } finally { await browser.close(); }
})();
