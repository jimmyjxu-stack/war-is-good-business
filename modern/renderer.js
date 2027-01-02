(function (ut) {
    "use strict";
    const { V: et, clamp: ct, lerp: V, smooth: St, damp: F, hex: _t } = ut,
      at = ut.World,
      G = {
        vertex: [
          [0, 3],
          [1, 3],
          [2, 4],
          [3, 4],
          [4, 2],
        ],
        instance: [
          [5, 4],
          [6, 4],
          [7, 4],
          [8, 4],
        ],
      },
      W = [_t(0xff332c), _t(0x167bff)],
      gt = [
        { name: "High", scale: 1, dpr: 1.35, samples: 4, ao: !0, dof: !0, shadow: 2048, parts: 1 },
        { name: "Medium", scale: 0.85, dpr: 1, samples: 0, ao: !0, dof: !1, shadow: 2048, parts: 0.7 },
        { name: "Low", scale: 0.7, dpr: 1, samples: 0, ao: !1, dof: !1, shadow: 1024, parts: 0.45 },
      ];
    const LAMPS = [-.62, .62], NO_GROVES = [0, 0, 0, 0];
    function segment(x,y,z,tx,ty,tz){
      const dx=tx-x,dy=ty-y,dz=tz-z,d=Math.hypot(dx,dz);
      return {x:(tx+x)*.5,y:(ty+y)*.5,z:(tz+z)*.5,
        yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,d),range:Math.hypot(d,dy)+.016};
    }
    class Z {
      constructor(u) {
        (this.max = u), (this.list = []), (this.free = []);
      }
      add(u) {
        // Sandy dust takes the colour of the ground it came from, such as snow.
        this.powder && !u.type && u.c && u.c[0] > .3 && u.c[2] < u.c[0] * .76 && (u.c = this.powder);
        this.list.length >= this.max ||
          this.list.push(
            Object.assign(
              {
                x: 0,
                y: 0,
                z: 0,
                vx: 0,
                vy: 0,
                vz: 0,
                g: 0,
                drag: 0,
                life: 1,
                t: 0,
                s0: 1,
                s1: 1,
                c: [1, 1, 1],
                a: 1,
                rot: Math.random() * 6,
                vr: 0,
                type: 0,
                add: 0,
                soft: 1,
                floor: !1,
              },
              u,
            ),
          );
      }
      update(u) {
        let m = 0;
        const p = this.list;
        for (let r = 0; r < p.length; r++) {
          const t = p[r];
          if (((t.t += u), t.t >= t.life)) continue;
          t.vy -= t.g * u;
          const a = Math.exp(-t.drag * u);
          if (
            ((t.vx *= a),
            (t.vy *= a),
            (t.vz *= a),
            (t.x += t.vx * u),
            (t.y += t.vy * u),
            (t.z += t.vz * u),
            (t.rot += t.vr * u),
            t.floor)
          ) {
            const e = at.height(t.x, t.z) + 0.1;
            t.y < e && ((t.y = e), (t.vy *= -0.4), (t.vx *= 0.6), (t.vz *= 0.6));
          }
          p[m++] = t;
        }
        p.length = m;
      }
      write(u) {
        let m = 0;
        for (const p of this.list) {
          const r = p.t / p.life,
            t = p.a * Math.min(1, r * 12) * (1 - r * r);
          (u[m++] = p.x),
            (u[m++] = p.y),
            (u[m++] = p.z),
            (u[m++] = V(p.s0, p.s1, Math.sqrt(r))),
            (u[m++] = p.c[0]),
            (u[m++] = p.c[1]),
            (u[m++] = p.c[2]),
            (u[m++] = t),
            (u[m++] = p.rot),
            (u[m++] = p.type),
            (u[m++] = p.add),
            (u[m++] = p.soft);
        }
        return this.list.length;
      }
    }
    class S {
      constructor(u) {
        this.canvas = u;
        const m = (this.G = Octant.createDevice(u));
        if (!m) throw new Error("This game needs WebGL2, which this browser did not provide.");
        const p = ut.Shaders;
        this.p = {
          mesh: m.program("mesh", p.meshVS, p.meshFS),
          depth: m.program("depth", p.meshVS, p.depthFS),
          part: m.program("part", p.partVS, p.partFS),
          ao: m.program("ao", p.fullVS, p.aoFS),
          blur: m.program("blur", p.fullVS, p.blurFS),
          down: m.program("down", p.fullVS, p.downFS),
          up: m.program("up", p.fullVS, p.upFS),
          final: m.program("final", p.fullVS, p.finalFS),
        };
        const r = ut.Models,
          t = (this.mesh = (a, e = 1) => m.mesh(a, { ...G, max: e }));
        (this.m = {
          scenery: t(r.scenery()),
          castle: [0, 1].map((a) => t(r.castle(a))),
          rounds:[0,1,2].map(i=>t(r.round(i),100)), tracers:t(r.tracer(),400),
          energy:t(r.tracer(0xffffff),768),walkers:{}
        }),
          this.interceptors=[],this.bursts=[],this.beams=[],this.rays=[],this.exhaust=new WeakMap(),
          this.satellite=ut.Satellite&&new ut.Satellite(this.mesh),
          this.roster=new ut.Roster((verts,max,index)=>m.mesh(verts,{...G,max,index})),
                    this.m.scenery.push(0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0),
          this.m.scenery.upload(),
          // Stores around the bases come from the model pack. One draw covers both sides.
          (this.dressing = r.dressing && r.dressing()),
          this.dressing && (this.dressing = this.still(this.dressing)),
          (this.quads = m.quads(3e3)),
          (this.parts = new Z(3e3)),
          (this.paint = m.texture(744, 456, "rgba8", { data: r.paint(744, 456) })),
          (this.SW = 124),
          (this.SH = 76),
          (this.scorch = new Float32Array(this.SW * this.SH)),
          (this.scorch8 = new Uint8Array(this.SW * this.SH)),
          (this.scorchTex = m.texture(this.SW, this.SH, "r8", { data: this.scorch8 })),
          (this.scorchT = 0),
          (this.tier = 0),
          (this.time = 0),
          (this.shake = 0),
          (this.flashes = []),
          (this.recoil = [9, 9]),
          (this.crumble = [0, 0]),
          (this.coins = []),
          (this.look = ut.theater()),
          (this.stage = null),
          (this.stages = {}),
          (this.dayU = 0.1),
          (this.fade = 0),
          (this.stagger = 0),
          this.clearWorks(),
          (this.cam = {
            x: 0,
            z: 5,
            dist: 104,
            yaw: 0,
            tx: 0,
            tz: 5,
            tdist: 104,
            tyaw: 0,
            low: 0,
            tlow: 0,
            vp: null,
            eye: [0, 0, 0],
          }),
          this.setTier(0);
      }
      setTier(u) {
        (this.tier = ct(u, 0, 2)), (this.q = gt[this.tier]), (this.w = 0);
        const m = this.G;
        this.sm && this.sm.free(), (this.sm = m.target(this.q.shadow, this.q.shadow, "shadow")), this.resize();
      }
      resize() {
        const field=document.getElementById('fieldBounds')?.getBoundingClientRect();
        this.framing=field?.width ? [1-field.width/innerWidth,1-field.height/innerHeight] : [0,0];
        const u = this.canvas,
          m = this.G,
          [p, r] = Octant.drawSize(u, { dpr: this.q.dpr, scale: this.q.scale, limit: 32e5 });
        if (p === this.w && r === this.h) return;
        (this.w = p),
          (this.h = r),
          (u.width = p),
          (u.height = r),
          this.t &&
            Object.values(this.t)
              .flat()
              .forEach((n) => n && n.free());
        const t = p >> 1,
          a = r >> 1,
          e = m.target(p, r, "hdr", { depth: !0 });
        this.t = {
          ms: this.q.samples ? m.target(p, r, "hdr", { samples: this.q.samples }) : null,
          main: e,
          ao: m.target(t, a, "r8"),
          ao2: m.target(t, a, "r8"),
          bloom: Octant.bloomLevels(m, t, a),
          over: m.target(p, r, "hdr", { from: e }),
        };
      }
      camera(u) {
        const m = this.cam;
        this.limit(m);
        // One speed for all four, so a zoom or a turn stays centered on the same spot on the way.
        // Under a finger the camera follows closely. Otherwise it glides.
        const pace = m.held ? 30 : 9;
        for (const [I, st, mt] of [
          ["x", "tx", pace],
          ["z", "tz", pace],
          ["dist", "tdist", pace],
          ["yaw", "tyaw", pace],
          ["low", "tlow", 2.2],
        ])
          m[I] = F(m[I], m[st], mt, u);
        const a = this.shake * this.shake * m.dist * 0.012,
          N = (this.view = this.pose(m.x, m.z, m.dist, m.yaw + Math.sin(this.time * 0.21) * 0.006, m.low,
            (ut.noise(this.time * 23, 1) - 0.5) * a, (ut.noise(this.time * 23, 9) - 0.5) * a));
        for (const I of ["eye", "near", "far", "fov", "view", "proj", "vp", "inv", "invP"]) m[I] = N[I];
      }
      // How far the camera may go. The far view keeps the battlefield on the screen.
      reach(dist) {
        const u = V(1, 0.5, St(75, 145, dist));
        return { tx: [-52 * u, 52 * u, 9], tz: [9 - 37 * u, 9 + 42 * u, 9] };
      }
      // Under a finger the edges give way a little and spring back, so they never feel like a jam.
      limit(m) {
        const give = m.held ? 1 : 0;
        m.tdist = ct(m.tdist, 15 - 2 * give, 145 + 15 * give);
        const u = this.reach(m.tdist);
        for (const I of ["tx", "tz"]) m[I] = ct(m[I], u[I][0] - u[I][2] * give, u[I][1] + u[I][2] * give);
      }
      // The view from a distance and direction toward a spot on the ground.
      pose(x, z, dist, yaw, low, e = 0, n = 0) {
        const p = V(V(0.53, 0.85, St(20, 106, dist)), 0.3, low),
          R = [x + e, at.height(x, z) * 0.6 + 1 + n, z],
          E = Math.cos(p) * dist,
          eye = [R[0] + Math.sin(yaw) * E, R[1] + Math.sin(p) * dist, R[2] + Math.cos(yaw) * E];
        // Cliffs surround the valley. Rise over one instead of looking out from inside it.
        eye[1] = Math.max(eye[1], at.height(eye[0], eye[2]) + 4);
        // Shift the projection to keep both bases inside the interactive area.
        const D=this.w/this.h,[side,bottom]=this.framing||[0,0],
          v=2*Math.atan(Math.max(.346/(1-bottom),.526/D/(1-side)));
        const N = Octant.lookView({ eye, at: R, fov: v, aspect: D, near: Math.max(1, dist * 0.12), far: dist + 260 });
        N.proj[8]=side;
        N.proj[9]=-bottom+.014;
        N.vp=Octant.mat.mul(N.proj,N.view);
        N.inv=Octant.mat.inv(N.vp);N.invP=Octant.mat.inv(N.proj);
        N.pitch = Math.asin(ct((eye[1] - R[1]) / Math.hypot(eye[0] - R[0], eye[1] - R[1], eye[2] - R[2]), 0, 1));
        return N;
      }
      // Moves the camera so that the ground under one screen point ends up under another.
      // Zoom and turn happen around that point. Both points are fractions of the canvas.
      steer(from, to, zoom = 1, turn = 0) {
        const m = this.cam, before = this.pose(m.tx, m.tz, m.tdist, m.tyaw, m.tlow);
        // Past the nearest or farthest view, most of the pinch is lost.
        (m.tdist *= (m.tdist > 145 && zoom > 1) || (m.tdist < 15 && zoom < 1) ? zoom ** 0.3 : zoom), (m.tyaw += turn), this.limit(m);
        const after = this.pose(m.tx, m.tz, m.tdist, m.tyaw, m.tlow);
        // Near the horizon a pixel covers a huge distance. Treat such a point as if it were lower on the screen.
        const top = (N) => (1 - Math.tan(N.pitch - 0.24) * N.proj[5] + N.proj[9]) / 2,
          sink = Math.max(0, top(before) - from[1], top(after) - to[1]),
          a = Octant.groundAt(before.inv, from[0], from[1] + sink, 0.5),
          b = Octant.groundAt(after.inv, to[0], to[1] + sink, 0.5);
        const u = this.reach(m.tdist), move = (I, d) => {
          const [lo, hi] = u[I], past = d > 0 ? m[I] + d - Math.max(hi, m[I]) : Math.min(lo, m[I]) - m[I] - d;
          m[I] += d - Math.sign(d) * Math.max(0, past) * 0.65;
        };
        move("tx", a[0] - b[0]), move("tz", a[1] - b[1]), this.limit(m);
      }
      ground(u, m) {
        return Octant.groundAt(this.cam.inv, u, m, 0.5);
      }
      screen(u, m, p) {
        // A campaign can start before the first frame has placed the camera.
        this.cam.vp || this.camera(0);
        return Octant.toScreen(this.cam.vp, [u, m, p], this.canvas.clientWidth, this.canvas.clientHeight);
      }
      burn(u, m, p, r) {
        const { SW: t, SH: a } = this,
          e = ((u / at.HX) * 0.5 + 0.5) * t,
          n = ((m / at.HZ) * 0.5 + 0.5) * a;
        for (let w = Math.floor(n - p); w <= n + p; w++)
          for (let R = Math.floor(e - p); R <= e + p; R++)
            if (R >= 0 && w >= 0 && R < t && w < a) {
              const E = Math.hypot(R + 0.5 - e, w + 0.5 - n) / p;
              E < 1 && (this.scorch[w * t + R] = Math.min(1, this.scorch[w * t + R] + r * (1 - E * E)));
            }
      }
      light(u, m, p, r, t, a) {
        this.flashes.push({ x: u, y: m, z: p, c: r, r: t, life: a, t: 0 }),
          this.flashes.length > 5 && this.flashes.shift();
      }
      boom(u, m, p = 1) {
        const r = at.height(u, m),
          t = this.parts,
          a = this.q.parts,
          e = Math.random;
        this.shake = Math.min(1, this.shake + 0.42 * p);
        const n = St(75, 25, this.cam.dist),
          w = (1 - 0.62 * n) * (1 - 0.3 * (this.night || 0)),
          R = et.mul([60 * p, 28 * p, 9 * p], w);
        this.light(u, r + 2, m, R, 17 * p, 0.55),
          this.burn(u, m, 2.6 * p, 0.6),
          t.add({
            x: u,
            y: r + 0.3,
            z: m,
            s0: 0.6,
            s1: 6.5 * p,
            life: 0.45,
            type: 2,
            add: 1,
            c: [2.5, 1.6, 0.8],
            a: 0.6,
          }),
          t.add({
            x: u,
            y: r + 1,
            z: m,
            s0: 3 * p,
            s1: 5 * p,
            life: 0.22,
            type: 1,
            add: 1,
            c: et.mul([9, 5, 2.4], w),
          });
        for (let E = 0; E < 16 * a; E++) {
          const D = e() * 6.28,
            v = e() * 5 * p;
          t.add({
            x: u,
            y: r + 0.6,
            z: m,
            vx: Math.cos(D) * v,
            vy: 2 + e() * 6,
            vz: Math.sin(D) * v,
            drag: 3,
            life: 0.4 + e() * 0.35,
            s0: 0.9 * p,
            s1: 1.9 * p,
            type: 4,
            add: 0.85 - 0.7 * n,
            c: et.mul([4, 2.6, 1.3], 0.35 + 0.65 * w),
            vr: e() * 4 - 2,
          });
        }
        for (let E = 0; E < 13 * a; E++) {
          const D = e() * 6.28,
            v = 1 + e() * 3.5,
            N = 0.16 + e() * 0.12;
          t.add({
            x: u,
            y: r + 0.8,
            z: m,
            vx: Math.cos(D) * v,
            vy: 1.5 + e() * 3.5,
            vz: Math.sin(D) * v,
            drag: 1.5,
            life: 1.6 + e() * 1.6,
            s0: 0.8 * p,
            s1: 3.4 * p,
            type: 0,
            c: [N, N * 0.94, N * 0.88],
            a: 0.6,
            vr: e() - 0.5,
            soft: 1.5,
          });
        }
        for (let E = 0; E < 22 * a; E++) {
          const D = e() * 6.28,
            v = 3 + e() * 9;
          t.add({
            x: u,
            y: r + 0.4,
            z: m,
            vx: Math.cos(D) * v,
            vy: 5 + e() * 9,
            vz: Math.sin(D) * v,
            g: 20,
            life: 0.7 + e() * 0.8,
            s0: 0.17,
            s1: 0.06,
            type: E % 3 ? 5 : 1,
            add: E % 3 ? 0 : 1,
            c: E % 3 ? [0.12, 0.08, 0.05] : [7, 3.5, 1.1],
            floor: !0,
            soft: 0.2,
          });
        }
      }
      dust(u, m, p, r = [0.55, 0.45, 0.32], t = 0.6) {
        const a = at.height(u, m),
          e = Math.random;
        for (let n = 0; n < p * this.q.parts; n++)
          this.parts.add({
            x: u + e() - 0.5,
            y: a + 0.2,
            z: m + e() - 0.5,
            vx: (e() - 0.5) * 1.6,
            vy: t * e() * 1.5,
            vz: (e() - 0.5) * 1.6,
            drag: 1.5,
            life: 0.7 + e() * 0.7,
            s0: 0.25,
            s1: 1.1,
            type: 0,
            c: r,
            a: 0.3,
            soft: 0.6,
          });
      }
      sparkle(u, m, p, r, t, a = 3) {
        const e = Math.random;
        for (let n = 0; n < r; n++) {
          const w = e() * 6.28;
          this.parts.add({
            x: u,
            y: m,
            z: p,
            vx: Math.cos(w) * a * e(),
            vy: 2 + e() * a,
            vz: Math.sin(w) * a * e(),
            g: 9,
            life: 0.4 + e() * 0.6,
            s0: 0.22,
            s1: 0.03,
            type: 1,
            add: 1,
            c: t,
            soft: 0.2,
          });
        }
      }
      coinBurst(u, m, p) {
        const r = at.height(u, m) + 1.4,
          t = Math.random;
        for (let a = 0; a < p; a++) {
          const e = t() * 6.28;
          this.parts.add({
            x: u,
            y: r,
            z: m,
            vx: Math.cos(e) * 3 * t(),
            vy: 6 + t() * 6,
            vz: Math.sin(e) * 3 * t(),
            g: 17,
            life: 0.9 + t() * 0.6,
            s0: 0.3,
            s1: 0.3,
            type: 3,
            c: [1.9, 1.15, 0.22],
            floor: !0,
            soft: 0.2,
          });
        }
      }
      // CIWS is a rapid pulse of separate incandescent rounds. The shell
      // remains visible on its arc until the lead round reaches it.
      gunBurst(e){
        const dx=e.tx-e.x,dy=e.ty-e.y,dz=e.tz-e.z,range=Math.hypot(dx,dy,dz);
        if(!Number.isFinite(range)||range<.01)return;
        const start=this.time+(e.fireDelay||0),flight=e.flight||Math.min(.205,.08+range*.003);
        this.bursts.push({e,start,flight,dx,dy,dz,range,hit:false,flash:0,cut:Infinity,
          count:e.paired?7:11,yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))});
      }
      drawBursts(sim){
        if(!this.bursts.length)return;
        const b=this.m.tracers,scale=St(31,115,this.cam.dist),step=.020;
        let keep=0;
        for(const burst of this.bursts){
          const {e,start,flight,dx,dy,dz,range,count,yaw,pitch}=burst;
          const age=this.time-start,k=sim.k[e.side];
          if(!k.hardware.ciws||k.hardware.ciws.dead||sim.offline(e.side)||k.gate<=0)burst.cut=Math.min(burst.cut,age);
          if(e.shell&&age<flight){
            const a=ct((age+(e.fireDelay||0))/(flight+(e.fireDelay||0)),0,1),s=e.shell,
              x=V(s.x,e.tx,a),z=V(s.z,e.tz,a),y=V(s.y,e.ty,a)+4*s.arc*a*(1-a),
              el=Math.atan2(e.ty-s.y+4*s.arc*(1-2*a),Math.hypot(e.tx-s.x,e.tz-s.z));
            this.m.rounds[0].push(x,y,z,Math.atan2(e.tx-s.x,e.tz-s.z),0,0,0,0,...W[1-e.side],0,
              1.06*(.92+.29*scale),0,el,0);
          }
          if(age>=flight&&!burst.hit){
            burst.hit=true;
            if(e.aa)this.sparkle(e.tx,e.ty,e.tz,10,[7,3.6,.7],3.4);
            else this.interceptFlash(e);
          }
          if(age>flight+step*(count-1))continue;
          this.bursts[keep++]=burst;
          if(age<0)continue;
          if(age<burst.cut&&age>=burst.flash&&age<count*step){
            burst.flash=age+.029;
            this.light(e.x,e.y,e.z,[12,5.6,1.4],5,.088);
            this.parts.add({x:e.x,y:e.y,z:e.z,s0:.87+scale*.76,s1:.11,life:.074,
              type:1,add:1,c:[10,4.5,.82],soft:.16});
            this.parts.add({x:e.x,y:e.y,z:e.z,vx:dx/range*1.5,vy:1.3,vz:dz/range*1.5,
              life:.56,s0:.26,s1:.97,type:0,a:.28,c:[.58,.54,.46]});
          }
          for(let j=0;j<count;j++){
            const birth=j*step,f=(age-birth)/flight;
            if(birth>=burst.cut||f<0||f>=1)continue;
            // Limit each dash to half the gap. Adjacent bullets must not
            // merge into a solid line even on a point-blank interception.
            const tail=Math.min(.046,step*.52/flight,1.85/range),back=Math.max(0,f-tail);
            const a=(f+back)*.5,hot=j%3===0,width=(.086+.094*scale)*(hot?1.16:.89);
            b.push(e.x+dx*a,e.y+dy*a,e.z+dz*a,yaw,0,0,0,0,
              hot?8:5,hot?3.8:1.26,hot?1.55:.39,0,width,(f-back)*range/width,pitch,0);
          }
        }
        this.bursts.length=keep;
      }
      interceptFlash(u){
        this.light(u.tx,u.ty,u.tz,[48,19,6],11,.47);
        this.sparkle(u.tx,u.ty,u.tz,32,[9,5.7,1.5],9);
        this.parts.add({x:u.tx,y:u.ty,z:u.tz,s0:2.8,s1:5.5,life:.35,type:2,add:1,c:[4.4,2,.5]});
        this.parts.add({x:u.tx,y:u.ty,z:u.tz,s0:1,s1:4,life:1.7,vy:1.3,type:0,a:.62,c:[.19,.16,.15]});
      }
      streak(s,side,defense){
        const dx=s.tx-s.x,dz=s.tz-s.z,dist=Math.hypot(dx,dz),y=s.y??at.height(s.x,s.z)+1.35,
          dy=(s.ty??at.height(s.tx,s.tz)+1.1)-y, length=Math.hypot(dist,dy);
        if(!isFinite(length)||length<.6)return;
        const color=side?[.46,.82,2.8]:[1.9,.66,.29],t=this.time;
        const count=s.escort?4:defense?9:2;
        for(let i=0;i<count;i++)this.beams.push({x:s.x,y,z:s.z,dx,dy,dz,range:length,size:defense?.087:.058,
          duration:defense?.25:.135,delay:t+i*(defense?.021:.058),color,yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,dist)});
        this.parts.add({x:s.x+.83*dx/length,y:y+.83*dy/length,z:s.z+.83*dz/length,s0:defense?1.6:.85,s1:.07,life:.14,type:1,c:[8,4,1],add:1});
      }
      // Launchers scatter burning fragments across the ground. Guided rounds
      // punch a narrow vertical plume through a bright, short detonation.
      detonate(u){
        const {x,z}=u,base=at.height(x,z),y=Math.max(base,u.y??base)+.25,
          jet=!!u.missile,rand=Math.random,q=this.q.parts,r=jet?3.5:5.6,
          add=o=>this.parts.add({x,y,z,...o}),ground=y-base<2;
        this.shake=Math.min(1,this.shake+(jet?.32:.48));
        this.light(x,y+1,z,jet?[54,41,25]:[69,25,6],r*3.2,jet?.28:.51);
        if(ground)this.burn(x,z,r*.67,.82);
        add({type:1,add:1,s0:1.8,s1:r*1.24,life:jet?.16:.25,c:jet?[11,9,6]:[9,4.6,1.4],soft:.41});
        if(ground){
          add({type:2,add:1,s0:.4,s1:r*1.58,life:.33,c:jet?[3.6,2.7,1.7]:[2.4,1.3,.52],a:.58});
          for(let i=0,n=Math.ceil(18*q);i<n;i++){
            const a=i*6.283/n,speed=r*(2.8+rand()*1.6);
            add({vx:Math.sin(a)*speed,vz:Math.cos(a)*speed,vy:.5+rand()*1.35,
              s0:.44,s1:1.8+rand(),drag:3.4,life:.53+.53*rand(),type:0,a:.53,c:[.55,.38,.24],soft:.4,vr:rand()*2-1});
          }
        }
        // Keep the debris paths coherent as the flare gives way to soot.
        for(let i=0,n=Math.ceil((jet?8:12)*q);i<n;i++){
          const a=(i+rand()*.63)*6.283/n,speed=jet?1+rand()*3:4+rand()*8,
            vx=Math.sin(a)*speed,vz=Math.cos(a)*speed,vy=jet?9+rand()*12:3+rand()*9;
          add({vx,vy,vz,life:.62+rand()*.43,g:19,drag:.65,type:1,s0:.46,s1:.07,soft:.19,c:[8,3.5,.5],add:1,floor:true});
          for(let j=0;j<5;j++){
            const t=.03+j*.046;
            add({vx:vx*t*4,vy:vy*t*4,vz:vz*t*4,g:1,drag:2.5,life:.38+rand()*.46,vr:rand()*2-1,
              type:0,s0:.09,s1:jet?.53:.69,c:[.156,.126,.094],soft:.26,a:.83});
          }
        }
        for(let i=0;i<12*q;i++){
          const a=rand()*6.283,v=rand()*(jet?3.4:8.1);
          add({vx:Math.sin(a)*v,vz:Math.cos(a)*v,vy:jet?4+rand()*9:1+rand()*6,drag:2.1,life:jet?.23+rand()*.21:.39+rand()*.41,
            type:4,add:.55,vr:rand()*5-2.5,s0:.45,s1:jet?1.41:2.33,c:jet?[4,3,1.58]:[4,1.85,.63]});
        }
        this.sparkle(x,y,z,Math.ceil(28*q),[9,4.3,1.4],jet?7:10);
        this.later(jet?.09:.22,()=>{
          if(!jet)this.light(x,y+2,z,[21,7,2],9,.29);
          for(let i=0;i<11*q;i++){
            const a=rand()*6.283,v=rand()*(jet?1.8:4.2);
            add({vx:Math.sin(a)*v+.36,vz:Math.cos(a)*v,vy:jet?3+rand()*6:1+rand()*4,
              life:1+rand()*1.5,type:0,s0:.58,s1:jet?2.44:3.25,drag:.82,
              c:jet?[.12,.121,.12]:[.158,.129,.102],a:.73,vr:rand()*1.6-.8});
          }
        });
      }
      down(u){
        const {x,y,z}=u;
        this.sparkle(x,y,z,21,[8,3.9,1.1],6.2);
        this.light(x,y,z,[32,11,3],8,.31);
        this.parts.add({x,y,z,s0:.6,s1:2.75,life:.31,type:4,add:.57,c:[6,3.5,.86]});
        if(!u.air&&u.kind!=='ciws')this.boom(x,z,u.kind==='launcher'?1:.76);
        if(u.kind==='ciws')for(let i=0;i<12;i++)this.parts.add({x,y,z,s0:.76,s1:2.32,vy:1+Math.random()*4,
          vx:Math.random()*3-1.5,vz:Math.random()*3-1.5,type:0,c:[.14,.118,.1],life:1.52+Math.random(),a:.77});
      }
      // Hitscan shots occupy the whole optical path, independent of the
      // projectile tracers. Keep each electrical path stable as it fades.
      beam(u){
        const {x,y,z,tx,ty,tz,source,kind}=u,dx=tx-x,dy=ty-y,dz=tz-z,len=Math.hypot(dx,dy,dz);
        if(!Number.isFinite(len)||len<.04)return;
        const rail=kind==='rail',arc=kind==='arc',support=source==='support';
        const heavy=u.heavy||support||source==='mech',power=support?2.8:heavy?1.84:source==='chain'?.76:1;
        const c=arc?[.13,2.28,3.83]:rail?[5.9,1.38,.124]:[.062,1.02,5.55];
        const width=(rail?.096:arc?.069:.078)*power;
        const life=(heavy?.239:.122)*(arc?.9:1);
        const segments=arc?Math.min(10,Math.max(3,Math.ceil(len/1.8))):1;
        let ox=x,oy=y,oz=z;
        for(let i=1;i<=segments;i++){
          const f=i/segments,jitter=i===segments?0:Math.min(1.2,len*.111);
          const X=x+f*dx+(Math.random()-.5)*jitter;
          const Y=y+f*dy+(Math.random()-.5)*jitter;
          const Z=z+f*dz+(Math.random()-.5)*jitter;
          this.rays.push({...segment(ox,oy,oz,X,Y,Z),c,width,life,rail,t:this.time});
          ox=X;oy=Y;oz=Z;
        }
        for(const f of [0,1]){
          this.parts.add({x:x+dx*f,y:y+dy*f,z:z+dz*f,type:1,add:1,c,life:life*(f?1.42:1),
            s0:power*(f?1.14:.742),s1:.16,soft:.11});
        }
        if(rail){
          // A white-hot core cools to amber. Ionized air lingers along
          // the line of fire, including any segment beyond the first hit.
          const n=Math.min(22,Math.ceil(len*(heavy?.76:.34)*this.q.parts));
          for(let i=0;i<n;i++){
            const f=(i+.5)/n;
            this.parts.add({x:x+f*dx,y:y+f*dy,z:z+f*dz,type:1,add:1,soft:.14,
              vy:.71,vx:.22,life:life*1.85,s0:power*.427,s1:.067,c:[4.12,.72,.089],a:.82});
          }
          if(heavy)this.shake=Math.min(1,this.shake+.145);
          else this.sparkle(tx,ty,tz,2,c,2.21);
        }
        if(heavy){
          this.light(tx,ty,tz,et.mul(c,11),power*4,.274);
          this.sparkle(tx,ty,tz,Math.ceil(power*5*this.q.parts),c,power*2.3);
          this.parts.add({x:tx,y:ty,z:tz,type:2,add:1,s0:.14,s1:power*1.64,c,a:.61,life:.31});
          if(!arc)this.burn(tx,tz,power*.75,.52);
        }
      }
      operation(kind){
        this.satellite?.reset();
        const emp=kind==='emp',q=this.q.parts,rand=Math.random;
        // Clear trails, delayed detonations and point lights from the old wave.
        this.parts.list.length=this.beams.length=this.rays.length=this.flashes.length=0;
        this.interceptors=[];this.bursts=[];this.queue=[];this.exhaust=new WeakMap();
        this.pulse={emp,start:this.time};
        this.shake=emp?.38:.93;
        const z=-3,y=at.height(0,z)+1,c=emp?[.17,2.1,4.8]:[4.3,1.84,.36];
        this.parts.add({x:0,y,z,s0:7,s1:emp?21:36,life:emp?.32:.57,type:1,add:1,c});
        this.light(0,y+7,z,et.mul(c,84),64,emp?.5:1.23);
        if(emp){
          for(let i=0;i<14;i++){
            const a=(i+rand()*.54)*Math.PI/7,r=13+rand()*28,tx=Math.sin(a)*r,tz=z+Math.cos(a)*r*.51;
            this.later(r*.011,()=>this.beam({source:'mech',kind:'arc',x:tx*.52,y:y+1,z:z+(tz-z)*.52,
              tx,ty:at.height(tx,tz)+.73,tz}));
          }
          return;
        }
        this.burn(0,z,22,.98);
        // Dust rolls out along the floor. The hot column rises into a
        // spreading, slower crown of ash, leaving the trade routes visible.
        for(let i=0,n=Math.ceil(43*q);i<n;i++){
          const a=i*6.283/n,v=24+rand()*15;
          this.parts.add({x:0,y,z,vx:Math.sin(a)*v,vz:Math.cos(a)*v,vy:1+rand()*3,drag:1.29,
            type:0,c:[.57,.38,.19],a:.64,s0:.47,s1:3+rand()*4,life:1.29+rand(),vr:rand()-.5});
        }
        for(let i=0;i<6;i++)this.later(.1*i,()=>{
          const crown=i<3;
          for(let j=0;j<10*q;j++){
            const a=(j+rand()*.58)*6.283/Math.ceil(10*q),v=crown?(i===1?rand()*5:10+rand()*5):rand()*2.4;
            const plume={x:0,y,z,vx:Math.sin(a)*v,vz:Math.cos(a)*v*.72,
              vy:crown?19+rand()*4:6+rand()*8,drag:.69,vr:rand()*2-1};
            this.parts.add({...plume,type:0,c:[.129,.093,.073],s0:1.11,s1:crown?6+rand()*3:4.2,
              life:2.5+rand()*.74,a:.75});
            this.parts.add({...plume,type:4,c:[4.8,1.32,.17],s0:2,s1:crown?6.8:3.8,
              life:crown?1.35+rand()*.43:.86+rand()*.41,add:.61});
          }
        });
      }
      lateTech(sim,alpha,dt){
        const {energy,walkers}=this.m,towers=this.m.towers||(this.m.towers={});
        for(const mesh of Object.values(towers))mesh.clear();
        for(const k of sim.k)for(const id in k.towers||{}){
          const tw=k.towers[id],mesh=towers[id]||(towers[id]=this.mesh(ut.Models.tower(id),2));
          mesh.push(tw.x,at.height(tw.x,tw.z)-.12,tw.z,k.i?-Math.PI/2:Math.PI/2,0,0,0,0,...W[k.i],Math.max(0,.5-tw.hurt*3),1,0,0,0);
        }
        for(const mesh of Object.values(towers))if(mesh.count)mesh.upload();
        for(const mesh of Object.values(walkers))mesh.clear();
        for(const m of sim.mechs||[]){
          if(m.dead)continue;
          const mesh=walkers[m.tier]||(walkers[m.tier]=this.mesh(ut.Models.mech(m.tier),32));
          mesh.push(...ut.mechPose(m,alpha,sim.offline(m.s)));
          if(dt>0&&m.hp<m.max*.36&&Math.random()<dt*6*this.q.parts){
            this.parts.add({x:m.x,y:at.height(m.x,m.z)+ut.mechPivot(m.tier),z:m.z,type:0,c:[.13,.111,.108],a:.57,
              vy:1.74,vx:.62,s0:.32,s1:1.14,life:1.42});
          }
        }
        for(const mesh of Object.values(walkers))if(mesh.count)mesh.upload();
        energy.clear();
        if(this.rays.length){
          this.rays=this.rays.filter(r=>this.time-r.t<r.life);
          for(const r of this.rays){
            const f=(this.time-r.t)/r.life;
            const size=r.width*(1-.85*f*f);
            const tint=r.rail?et.mix([7,5.39,3.94],r.c,St(.28,.67,f)):r.c;
            energy.push(r.x,r.y,r.z,r.yaw,0,0,0,0,...tint,0,size,r.range/size,r.pitch,0);
          }
        }
        this.satellite?.fill(this.time,energy,this.cam);
        if(energy.count)energy.upload();
        if(sim.fallout>0&&dt>0){
          const amount=dt*45*this.q.parts*St(0,2,sim.fallout);
          for(let i=0;i<Math.floor(amount+Math.random());i++){
            const x=Math.random()*85-42.5,z=Math.random()*31-18;
            this.parts.add({x,y:at.height(x,z)+2+Math.random()*3,z,type:1,c:[1.57,2.77,.24],
              add:1,soft:.21,vy:-1.77,vx:2,s0:.155,s1:.084,life:2.44});
          }
        }
      }
      // A direct optical intercept has no ballistic delay or ground scorch.
      laserIntercept({x,y,z,tx,ty,tz}){
        const c=[.056,4.8,2.48],path=segment(x,y,z,tx,ty,tz);
        this.rays.push({...path,c,width:.129,life:.206,t:this.time});
        for(const [X,Y,Z] of [[x,y,z],[tx,ty,tz]]){
          this.parts.add({x:X,y:Y,z:Z,type:1,add:1,c,life:.24,s0:1.39,s1:.11,soft:.11});
          this.light(X,Y,Z,[1,19,9],4,.175);
        }
        this.sparkle(tx,ty,tz,9,[8,3.6,.55],3.7);
        this.parts.add({x:tx,y:ty,z:tz,type:0,c:[.135,.169,.178],a:.65,s0:.49,s1:2.09,vy:.77,life:.83});
      }
      // A defense event commits one missile. Its nose follows a climb out of
      // the launcher cell and a turn toward the shell, airframe or decoy.
      launchInterceptor(e,from,end){
        const dome=e.defense==='dome',side=dome?e.side:1-e.side,
          tilt=(dome?ut.baseMounts.dome:ut.baseMounts.patriot).tilt,
          span=e.flight??(dome?.36:.46),rise=dome?26:34;
        const shot={e,side,from,end,span,start:this.time,tail:from,
          liftX:(side?-1:1)*rise*Math.sin(tilt),liftY:rise*Math.cos(tilt)};
        (this.interceptors??=[]).push(shot);
        this.light(from.x,from.y,from.z,[24,11,3],5,.17);
        this.parts.add({...from,type:1,add:1,c:[11,5.8,1.4],s0:1.72,s1:.21,soft:.11,life:.15});
        this.parts.add({...from,type:0,c:[.62,.58,.51],s0:.62,s1:2.29,a:.59,vy:1.31,life:.75});
        this.later(span,()=>{
          shot.hit=true;
          const {x:tx,y:ty,z:tz}=shot.end;
          this.interceptFlash({tx,ty,tz});
        });
      }
      drawInterceptors(sim,alpha){
        if(!this.interceptors?.length)return;
        const rounds=this.m.rounds,zoom=St(37,117,this.cam.dist),lag=(1-alpha)*ut.TUNE.STEP;
        let keep=0;
        for(const shot of this.interceptors){
          if(shot.hit)continue;
          this.interceptors[keep++]=shot;
          const {e,side,from,span,liftX,liftY}=shot,age=this.time-shot.start,
            t=ct(age/span,0,1),dome=e.defense==='dome';
          // Use the same orbit or crash path as the rendered aircraft.
          // A new sortie in the same slot cannot inherit the target lock.
          if(e.type==='sam'&&e.uid!=null){
            const remaining=span-age-lag,k=sim.k[e.side];
            const wreck=sim.wreckage?.find(w=>w.uid===e.uid);
            if(wreck){
              const contact=Math.max(0,wreck.age+remaining);
              const delay=shot.fatal?Math.min(wreck.duration*.8,contact):0;
              if(delay)this.roster.hitDelay.set(wreck,delay);
              shot.end=ut.crashPose(wreck,contact,delay);
            }
            else for(const id in k.hardware){
              const b=k.hardware[id];
              if(b.uid!==e.uid||b.dead)continue;
              shot.end=ut.airPose(b.kind,e.side,ut.airTime(k,b.kind,-remaining));
              break;
            }
          }
          const {end}=shot,s=e.shell;
          if(dome&&s){
            // Keep the incoming round visible until both trajectories meet.
            const arc=s.arc||0,dx=end.x-s.x,dz=end.z-s.z,kind=e.tier>=9?2:e.tier===6?1:0;
            rounds[kind].push(V(s.x,end.x,t),V(s.y,end.y,t)+4*arc*t*(1-t),V(s.z,end.z,t),
              Math.atan2(dx,dz),0,0,0,0,...W[1-side],0,(kind===2?.88:kind?1:1.06)*(.92+.29*zoom),
              kind?.56:0,Math.atan2(end.y-s.y+4*arc*(1-2*t),Math.hypot(dx,dz)),0);
          }
          // Apply the derivative of the curved trajectory to the actual
          // finned missile, its motor and the smoke emitted at its nozzle.
          // On a diversion, follow the original heading until the flares
          // spread out. The last turn crosses the outer flare at its apex.
          const turn=e.type==='flare'?ct((t-.37)/.63,0,1):1,
            blend=turn*turn*(3-2*turn),rate=6*turn*(1-turn)/.63,
            dx=V(e.x,end.x,blend)-from.x,dy=V(e.y,end.y,blend)-from.y,dz=V(e.z,end.z,blend)-from.z,
            f=t*t*(2-t),df=t*(4-3*t),climb=t*(1-t),slope=1-2*t,
            vx=dx*df+liftX*slope+(end.x-e.x)*rate*f,
            vy=dy*df+liftY*slope+(end.y-e.y)*rate*f,vz=dz*df+(end.z-e.z)*rate*f,
            speed=Math.max(.001,Math.hypot(vx,vy,vz)),size=(dome?.78:.96)*(.93+.31*zoom),
            center=size*V(1.22,-1.4,t)/speed,
            x=from.x+dx*f+liftX*climb+vx*center,y=from.y+dy*f+liftY*climb+vy*center,
            z=from.z+dz*f+vz*center;
          rounds[2].push(x,y,z,Math.atan2(vx,vz),0,0,0,0,...W[side],0,size,
            1.42+.13*Math.sin(age*87),Math.atan2(vy,Math.hypot(vx,vz)),0);
          const d=size*1.22/speed,tail={x:x-vx*d,y:y-vy*d,z:z-vz*d},last=shot.tail;
          const gap=Math.hypot(tail.x-last.x,tail.y-last.y,tail.z-last.z);
          if(gap<.09)continue;
          shot.tail=tail;
          this.parts.add({...tail,type:1,add:1,c:[5.8,7.8,12],s0:1.08*size,s1:.12,soft:.12,life:.09});
          const n=Math.min(28,Math.ceil(gap*(1.15+1.3*this.q.parts)));
          for(let j=0;j<n;j++){
            const a=(j+.5)/n;
            this.parts.add({x:V(last.x,tail.x,a),y:V(last.y,tail.y,a),z:V(last.z,tail.z,a),
              type:0,c:[.74,.76,.77],life:.83,a:.59,s0:.31*size,s1:1.23*size,vy:.52,vx:.19,vr:.29});
          }
        }
        this.interceptors.length=keep;
      }
      domeIntercept(e){
        this.launchInterceptor(e,{x:e.x,y:e.y,z:e.z},{x:e.tx,y:e.ty,z:e.tz});
      }
      airDefense(e){
        const {type,x,y,z,yaw=0,tx,ty,tz}=e;
        const divert=type==='flare',s=Math.sin(yaw),c=Math.cos(yaw);
        const hot=[11,5.34,1.15],quality=this.q.parts;
        // Released decoys fan out aft. The outermost flare shares its
        // coordinates with the missile's terminal flash.
        const decoy=(d,j,t)=>{
          const aft=2.5+t*(8.6-j*.78),spread=d*(.68+t*(5+j*4));
          return {x:x-s*aft+c*spread,y:y-.33+t*(j-1.29)-6*t*t,z:z-c*aft-s*spread};
        };
        if(divert)for(const d of [-1,1])for(let j=0;j<3;j++){
          const steps=Math.ceil(8+11*quality);
          for(let i=0;i<=steps;i++){
            const t=.76*i/steps;
            this.later(t,()=>{
              const p=decoy(d,j,t);
              this.parts.add({...p,type:1,add:1,c:hot,life:.106,s0:1.02,s1:.32});
              this.parts.add({...p,type:0,c:[.59,.58,.52],life:.85,a:.46,s0:.17,s1:.68,vy:.49});
            });
          }
        }
        const end=divert?decoy(1,2,e.flight??.46):{x,y,z};
        this.launchInterceptor(e,{x:tx,y:ty,z:tz},end);
      }
      event(u) {
        const m = (r, t) => at.height(r, t),
          p = Math.random;
        switch (u.type) {
          case 'burst':{
            // One committed round per event. Each burst can be interrupted.
            const {x,y,z,tx,ty,tz}=u,dx=tx-x,dy=ty-y,dz=tz-z,run=Math.hypot(dx,dz);
            const range=Math.hypot(run,dy);
            if(range<.06)break;
            // A cannon pulse leaves a short train of visible tracers.
            for(let j=0;j<(u.air?3:1);j++)this.beams.push({x,y,z,dx,dy,dz,range,yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,run),
              size:u.air?.143:u.tier<=12?.085:.106,color:[3.5,1.61,.56],duration:u.air?.218:.142,delay:this.time+j*.047});
            this.light(x,y,z,[12,6.2,1.4],3,.112);
            this.parts.add({x,y,z,type:1,add:1,s0:.81,s1:.21,c:[8.7,3.9,.7],life:.116,soft:.1});
            this.sparkle(tx,ty,tz,3,[4.8,2.3,.49],2.3);
            break;
          }
          case 'refit':{
            const y=m(u.x,u.z);
            this.sparkle(u.x,y+1.7,u.z,11,[.32,3.9,2.1],2.7);
            this.parts.add({x:u.x,y:y+.2,z:u.z,vy:3.7,type:2,add:1,s0:2.3,s1:1.7,c:[.34,2.4,1.55],life:.73});
            break;
          }
          case 'beam':this.beam(u);break;
          case 'operation':this.operation(u.kind);break;
          case 'flare':
          case 'sam':this.airDefense(u);break;
          case 'flak':
            if(u.aa){this.gunBurst(u);break}
            this.streak(u,u.side,false);
            this.sparkle(u.tx,u.ty,u.tz,5,[7,3.6,.7],3.4);
            break;
          case 'unitdown':{
            // The committed Patriot schedules its own hit at the airframe.
            const shot=u.air&&this.interceptors?.find(m=>m.e.type==='sam'&&m.e.uid===u.uid&&m.start===this.time);
            if(shot)shot.fatal=true;
            else this.down(u);
            break;
          }
          case 'droneLost':
            this.sparkle(u.x,u.y,u.z,10,[3,1.6,.5],2);
            this.parts.add({x:u.x,y:u.y,z:u.z,vy:-1,life:1.1,s0:.4,s1:1.54,type:0,c:[.18,.17,.16],a:.61});
            break;
          case 'crash':this.boom(u.x,u.z,1.27);break;
          case 'overrun':
            this.dust(u.x,u.z,8,[.47,.345,.209],1.32);
            this.shake=Math.min(1,this.shake+.038);
            break;
          case 'atshot': {
            const {x,y,z,tx,ty,tz}=u,d=Math.hypot(tx-x,tz-z)||1;
            const dx=(tx-x)/d,dz=(tz-z)/d;
            this.light(x,y,z,[15,8,2.4],4,.115);
            this.parts.add({x,y,z,s0:.64,s1:.17,life:.103,type:1,add:1,c:[12,5.8,1.7]});
            // Backblast starts behind the shoulder and disperses into dust.
            for(let i=0;i<10*this.q.parts;i++){
              const v=2.8+5.3*p();
              this.parts.add({x:x-1.8*dx,y:y+.08,z:z-1.8*dz,vx:-dx*v+p()-.5,vy:p()*.9,vz:-dz*v+p()-.5,
                drag:3.6,s0:.17,s1:1.06,life:.34+p()*.54,type:0,c:[.56,.498,.406],a:.51,soft:.4});
            }
            break;
          }
          case 'athit': {
            if(u.lethal)break;
            if(!u.hit){this.dust(u.x,u.z,5,[.4,.31,.2],.92);break}
            const {x,y,z}=u;
            this.light(x,y,z,[45,18,3],7,.21);
            this.shake=Math.min(1,this.shake+.135);
            this.sparkle(x,y,z,21,[10,5.4,1.4],6.5);
            this.parts.add({x,y,z,life:.175,type:1,add:1,s0:.56,s1:2.3,soft:.17,c:[10,7,3.1]});
            for(let i=0;i<10*this.q.parts;i++){
              const a=p()*6.283,vel=1+p()*3;
              this.parts.add({x,y,z,vx:Math.cos(a)*vel,vz:Math.sin(a)*vel,vy:2.4+p()*3,drag:2,
                type:4,s0:.43,s1:1.25,life:.16+p()*.27,c:[5,2.5,.68],add:.62});
              this.parts.add({x,y,z,vx:Math.cos(a)*vel,vz:Math.sin(a)*vel,vy:1+p()*2.7,drag:1.4,
                type:0,s0:.37,s1:1.43,life:.8+p()*.78,c:[.15,.126,.107],a:.69});
            }
            break;
          }
          case 'tankshot': {
            const {x,y,z,tx,ty,tz}=u, dx=tx-x,dz=tz-z,dy=ty-y,
              range=Math.hypot(dx,dy,dz),yaw=Math.atan2(dx,dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));
            this.beams.push({x,y,z,dx,dy,dz,yaw,pitch,range,size:.15,color:[4,2,.51],duration:u.duration||.2,delay:this.time});
            this.light(x,y,z,[48,25,8],9,.19);
            this.shake=Math.min(1,this.shake+.099);
            this.parts.add({x,y,z,type:1,s0:1.7,s1:.3,c:[13,8,2],life:.15,add:1});
            for(let i=0;i<10*this.q.parts;i++){
              const speed=(p()*.84+.53)*5/Math.max(.1,range);
              this.parts.add({x,y,z,type:0,s0:.35,s1:1.43,vx:dx*speed+(p()-.5)*3,vy:.47+p()*.86,vz:dz*speed+(p()-.5)*3,drag:3,c:[.46,.425,.37],life:.52+p()*.43,a:.54});
            }
            break;
          }
          case 'tankhit': {
            if(u.armor&&u.hit){
              this.light(u.x,u.y,u.z,[42,19,4],8,.25);
              this.sparkle(u.x,u.y,u.z,26,[10,5,1.3],7);
              this.dust(u.x,u.z,10,[.34,.32,.29],1.26);
            }else if(!u.hq){
              this.boom(u.x,u.z,.51);
              this.sparkle(u.x,u.y+.2,u.z,11,[6,3,.79],5.5);
            }
            break;
          }
          case 'volley': if(this.beams.length<230)this.streak(u,u.side,false);break;
          case 'intercept': {
            if(u.defense==='laser'){this.laserIntercept(u);break}
            if(u.defense==='dome'){this.domeIntercept(u);break}
            else if(u.escort)this.streak(u,u.side,true);
            else {this.gunBurst(u);break}
            this.later(.20,()=>this.interceptFlash(u));break;
          }
          case 'brick':{
            this.satellite?.start(this.time,u.side);
            for(let i=0;i<4;i++)this.later(.32+i*.16,()=>this.sparkle((u.side?1:-1)*46,7,(Math.random()-.5)*12,22,[2,6,10],5));
            break;
          }
          case 'towerdown': {
            const y=m(u.x,u.z);
            this.sparkle(u.x,y+2.5,u.z,40,[9,5.2,1.6],9);
            this.sparkle(u.x,y+1,u.z,24,[2.4,2.2,2],4);
            break;
          }
          case 'tower':
            if(u.kind!=='barracks')this.sparkle(u.x,m(u.x,u.z)+(u.kind==='hive'?5.6:3),u.z,6,u.kind==='hive'?[2,6,10]:[10,6,2],3);
            break;
          case 'aps':
            // The interceptor meets the round a few meters short of the turret.
            this.sparkle(u.x, m(u.x, u.z) + 2.6, u.z, 18, [9, 7, 3.4], 6.5);
            this.sparkle(u.x, m(u.x, u.z) + 2.6, u.z, 8, [3, 3, 3], 3);
            break;
          case 'era':
            this.sparkle(u.x, m(u.x, u.z) + 1.2, u.z, 12, [8, 4.6, 1.6], 4.8);
            break;
          case "hit":
            this.sparkle(u.x, m(u.x, u.z) + 0.8, u.z, 3, [6, 4.4, 2.2], 2.4);
            break;
          case "cleave":
            this.parts.add({
              x: u.x,
              y: m(u.x, u.z) + 0.85,
              z: u.z,
              s0: 0.5,
              s1: 1.7,
              life: 0.2,
              type: 2,
              add: 1,
              c: [2.6, 2.7, 3.1],
              a: 0.75,
            });
            break;
          case "die":
            this.dust(u.x, u.z, 3), this.burn(u.x, u.z, 1.1, 0.05);
            break;
          case "equip": {
            const r = W[u.side];
            for (let t = 0; t < 5; t++)
              this.parts.add({
                x: u.x + (p() - 0.5) * 0.6,
                y: m(u.x, u.z) + p() * 0.6,
                z: u.z + (p() - 0.5) * 0.6,
                vy: 1.6 + p() * 1.6,
                life: 0.8,
                s0: 0.24,
                s1: 0.05,
                type: 1,
                add: 1,
                c: u.kind === "armed" ? [4, 4, 5] : [5, 3.6, 1],
              });
            this.parts.add({
              x: u.x,
              y: m(u.x, u.z) + 0.15,
              z: u.z,
              s0: 0.3,
              s1: 1.3,
              life: 0.6,
              type: 2,
              add: 1,
              c: et.mul(r, 5),
              a: 0.8,
            });
            break;
          }
          case "shot": {
            if(u.drone||u.tier===7||u.tier===8)break;
            this.recoil[u.side] = 0;
            const r = u.y ?? (m(u.x, u.z) + 2.4);
            if(u.tier>=9){
              this.light(u.x,r,u.z,[15,8,3],5,.145);
              break;
            }
            this.light(u.x, r, u.z, [22, 12, 5], 9, 0.25), (this.shake = Math.min(1, this.shake + 0.1));
            for (let t = 0; t < 9 * this.q.parts; t++)
              this.parts.add({
                x: u.x,
                y: r,
                z: u.z,
                vx: (p() - 0.5) * 3,
                vy: 2 + p() * 4,
                vz: (p() - 0.5) * 3 - 2,
                drag: 2,
                life: 0.9 + p() * 0.8,
                s0: 0.5,
                s1: 2.1,
                type: 0,
                c: [0.5, 0.48, 0.45],
                a: 0.55,
              });
            this.parts.add({
              x: u.x,
              y: r,
              z: u.z,
              s0: 1.4,
              s1: 2.2,
              life: 0.14,
              type: 1,
              add: 1,
              c: [9, 5.5, 2.4],
            });
            break;
          }
          case "boom":
            if(u.missile||u.rocket)this.detonate(u);
            else if(u.y>m(u.x,u.z)+3)this.down({...u,air:true});
            else this.boom(u.x,u.z,u.drone?.65:1);
            break;
          case "news":
            this.news(u.kind, u.at);
            break;
          case "retreat":
            this.papers(u.side, this.men || []);
            break;
          case "gatehit":
            {
              const r = (u.side ? 1 : -1) * (at.GATE_X - 0.7);
              p() < 0.5 && this.dust(r, u.z, 2, [0.5, 0.47, 0.42], 1.4),
                this.sparkle(r, m(r, u.z) + 1, u.z, 2, [5, 4, 2.6]);
            }
            break;
          case "ramhit":
            (this.shake = Math.min(1, this.shake + 0.35)),
              this.dust(u.x, u.z, 14, [0.5, 0.47, 0.42], 3),
              this.sparkle(u.x, m(u.x, u.z) + 1.8, u.z, 14, [6, 4.2, 2], 5);
            break;
          case "ramdown":
            this.boom(u.x, u.z, 1.02);
            this.sparkle(u.x,m(u.x,u.z)+1.9,u.z,26,[7,3.5,.45],7);
            for (let r = 0; r < 26 * this.q.parts; r++) {
              const t = p() * 6.28,
                a = 2 + p() * 6;
              this.parts.add({
                x: u.x,
                y: m(u.x, u.z) + 1.6,
                z: u.z,
                vx: Math.cos(t) * a,
                vy: 5 + p() * 7,
                vz: Math.sin(t) * a,
                g: 18,
                life: 1 + p() * 0.8,
                s0: .16+p()*.152,
                s1: .096,
                type: 5,vr:p()*23-11,
                c: r % 3 ? [.092,.052,.025] : [.17,.138,.132],
                floor: !0,
                soft: 0.2,
              });
            }
            break;
          case "dispatch":
            this.dust(u.side ? 3 : -3, 26, 7);
            break;
          case "sale": {
            const r = at.CAMP[u.side];
            
              this.dust(r.x, r.z, 5),
              this.sparkle(r.x, m(r.x, r.z) + 1.6, r.z, 10, [7, 4.6, 1.2], 5);
            break;
          }
          case "fall":
            (this.crumble[u.side] = 0.001), (this.shake = 1);
            {
              const r = (u.side ? 1 : -1) * at.CASTLE_X;
              for (let t = 0; t < 9; t++)
                this.later(t * 0.33, () => {
                  this.boom(r + (p() - 0.5) * 13, (p() - 0.5) * 17, 1.4),
                    this.dust(r + (p() - 0.5) * 12, (p() - 0.5) * 16, 12, [0.6, 0.56, 0.5], 4);
                });
            }
            break;
        }
      }
      news(u, m) {
        const p = Math.random,
          r = W[m],
          t = m ? -1 : 1,
          a = -t * at.CASTLE_X,
          e = a + t * -2,
          n = a + t * 7.5,
          w = this.parts,
          R = this.q.parts,
          E = (N, I, st, mt, l, c, s = 0.36, x = 2.6) =>
            w.add({
              x: N,
              y: I,
              z: st,
              vx: (p() - 0.5) * l,
              vy: c * (0.6 + p() * 0.6),
              vz: (p() - 0.5) * l,
              g: c > 0 ? 9 : 1.4,
              drag: 0.7,
              life: x * (0.7 + p() * 0.6),
              s0: s,
              s1: s * 0.7,
              type: 3,
              c: mt,
              vr: 7,
            }),
          D = (N, I, st = 9) =>
            w.add({ x: a, y: N, z: 0, s0: 1.5, s1: st, life: 0.9, type: 2, add: 1, c: I, a: 0.7 }),
          v = (N, I, st) => {
            for (let mt = 0; mt < N; mt++) this.later(mt * I, () => st(mt));
          };
        u === "circus"
          ? v(7, 0.42, (N) => {
              const I = a + (p() - 0.5) * 13,
                st = (p() - 0.5) * 12,
                mt = 14 + p() * 5,
                l = [
                  [6, 1.4, 1],
                  [1.2, 2.6, 7],
                  [6, 4.4, 1],
                  [1.4, 5.5, 2],
                  [5, 1.6, 5],
                ][N % 5];
              this.light(I, mt, st, et.mul(l, 4), 20, 0.5),
                w.add({ x: I, y: mt, z: st, s0: 2, s1: 8, life: 0.3, type: 1, add: 1, c: et.mul(l, 1.4) });
              for (let c = 0; c < 46 * R; c++) {
                const s = p() * 6.28,
                  x = p() * 2 - 1,
                  M = Math.sqrt(1 - x * x) * 10;
                w.add({
                  x: I,
                  y: mt,
                  z: st,
                  vx: Math.cos(s) * M,
                  vy: x * 10 + 1.5,
                  vz: Math.sin(s) * M,
                  g: 3.5,
                  drag: 1.5,
                  life: 0.9 + p() * 0.8,
                  s0: 1.05,
                  s1: 0.2,
                  type: 1,
                  add: 1,
                  c: et.mul(l, 1.5),
                });
              }
            })
          : u === "treasure"
            ? v(26, 0.09, () => {
                for (let N = 0; N < 5 * R; N++) E(e, 13, 0, [1.6, 1.05, 0.14], 11, 13, 0.46, 2.4);
                w.add({ x: e, y: 13.5, z: 0, s0: 3.5, s1: 5, life: 0.4, type: 1, add: 1, c: [1.6, 1.05, 0.3] });
              })
            : u === "speech"
              ? (v(4, 0.5, () => D(9, et.mul(r, 5), 13)),
                v(30, 0.08, () => {
                  for (let N = 0; N < 3 * R; N++)
                    E(a + t * 5 + (p() - 0.5) * 3, 7, (p() - 0.5) * 16, p() < 0.6 ? r : [0.95, 0.9, 0.8], 6, 8);
                }))
              : u === "armoury"
                ? v(22, 0.12, () => {
                    const N = (p() - 0.5) * 8;
                    for (let I = 0; I < 3 * R; I++) E(n, 2, N, [1.1, 1.2, 1.4], 7, 12, 0.42, 1.8);
                    w.add({
                      x: n,
                      y: 2 + p() * 2,
                      z: N,
                      s0: 0.6,
                      s1: 2.6,
                      life: 0.3,
                      type: 1,
                      add: 1,
                      c: [3, 3.6, 5],
                    });
                  })
                : u === "mercenaries"
                  ? v(24, 0.11, () => {
                      const N = (p() - 0.5) * 12;
                      w.add({
                        x: n + t * p() * 5,
                        y: 0.8,
                        z: N,
                        vx: t * 2,
                        vy: 1 + p(),
                        drag: 0.8,
                        life: 2,
                        s0: 1,
                        s1: 3.6,
                        type: 0,
                        c: [0.72, 0.58, 0.38],
                        a: 0.6,
                      }),
                        p() < 0.7 && E(n, 2, N, [1.6, 1.05, 0.14], 6, 11, 0.4, 1.7);
                    })
                  : u === "oysters"
                    ? v(40, 0.16, () =>
                        w.add({
                          x: a + (p() - 0.5) * 11,
                          y: 5 + p() * 5,
                          z: (p() - 0.5) * 13,
                          vx: (p() - 0.5) * 0.8,
                          vy: 1.1 + p(),
                          vz: 0,
                          drag: 0.2,
                          life: 3.4,
                          s0: 0.7,
                          s1: 3,
                          type: 0,
                          c: [0.42, 0.62, 0.16],
                          a: 0.62,
                        }),
                      )
                    : u === "visitors"
                      ? v(34, 0.1, () => {
                          w.add({
                            x: n + t * (p() - 0.3) * 8,
                            y: 1 + p() * 2,
                            z: (p() - 0.5) * 16,
                            vy: 1.5 + p(),
                            life: 2,
                            s0: 0.8,
                            s1: 2.6,
                            type: 0,
                            c: [1, 1, 1],
                            a: 0.6,
                          }),
                            E(a + t * 5, 8, (p() - 0.5) * 16, [1, 0.96, 0.9], 6, 6, 0.42);
                        })
                      : u === "rats" &&
                        v(26, 0.09, () => {
                          const N = 5 + (p() - 0.5) * 3,
                            I = 27 + (p() - 0.5) * 2;
                          this.dust(N, I, 2),
                            w.add({
                              x: N,
                              y: at.height(N, I) + 0.4,
                              z: I,
                              vx: 1 + p() * 7,
                              vz: -3 - p() * 4,
                              vy: 2.4,
                              g: 9,
                              life: 2,
                              s0: 0.42,
                              s1: 0.4,
                              type: 3,
                              c: [0.12, 0.1, 0.1],
                              floor: !0,
                            });
                        });
      }
      papers(u, m) {
        const p = Math.random;
        for (const r of m)
          r.s === u &&
            !r.dead &&
            p() < 0.75 * this.q.parts &&
            this.later(p() * 0.7, () =>
              this.parts.add({
                x: r.x,
                y: at.height(r.x, r.z) + 4 + p() * 3,
                z: r.z,
                vx: (p() - 0.5) * 2,
                vy: -0.8,
                vz: (p() - 0.5) * 2,
                g: 1.2,
                drag: 1.4,
                life: 2.4,
                s0: 0.3,
                s1: 0.26,
                type: 3,
                c: [0.93, 0.88, 0.74],
                vr: 5,
              }),
            );
      }
      later(u, m) {
        (this.queue || (this.queue = [])).push({ t: u, f: m });
      }
      reset() {
        this.satellite?.reset();
        this.interceptors=[];this.bursts=[];this.beams=[];this.flashes=[];this.rays=[];this.pulse=null;
        (this.crumble = [0, 0]),
          (this.coins = []),
          this.scorch.fill(0),
          (this.scorchT = 0),
          (this.queue = []),
          (this.parts.list.length = 0),
          (this.shake = 0),
          this.clearWorks();
      }
      clearWorks() {
        this.stall && this.stall.mesh.free(), (this.stall = null);
        for (const u of [this.works, this.fort, ...(this.fresh || []).map((m) => m.mesh)]) u && u.free();
        (this.own = {}), (this.fresh = []), (this.works = this.fort = null), (this.fortN = 0);
      }
      settle() {
        const u = ut.Models,
          m = this.own,
          p = (e) => (this.fresh.some((n) => n.id === e && n.t > 0) ? 0 : m[e] || 0),
          r = Object.keys(u.WORKS)
            .filter(p)
            .map((e) => this.built(e, p(e))),
          t = new Float32Array(r.reduce((e, n) => e + n.length, 0));
        let a = 0;
        for (const e of r) t.set(e, a), (a += e.length);
        this.works && this.works.free(),
          (this.works = a ? this.still(t) : null),
          m.mason &&
            this.fortN !== m.mason &&
            (this.fort && this.fort.free(),
            (this.fortN = m.mason),
            (this.fort = this.mesh(u.fort(1, m.mason), 2)));
      }
      built(u, m) {
        const p = this.cache || (this.cache = {}),
          r = ut.Models;
        return u === "orders" && (m = Math.min(m, 4)), p[u + m] || (p[u + m] = r.works(u, m));
      }
      still(u) {
        const m = this.mesh(u, 1);
        return m.push(0, 0, 0, 0, 0, 0, 9, 0, 1, 1, 1, 0, 1, 0, 0, 0), m.upload(), m;
      }
      invest(u, m) {
        const p = ut.Models,
          r = u.upg;
        let t = !1;
        if (u.phase !== "over")
          for (const e of ["mason", ...Object.keys(p.WORKS)]) {
            const n = r[e],
              w = this.own[e] || 0,
              R = this.fresh.find((E) => E.id === e);
            n > w &&
              !R &&
              this.fresh.push({
                id: e,
                n,
                y: 0,
                on: !1,
                t: -0.9 - this.fresh.length * 0.45,
                mesh: e === "mason" ? this.mesh(p.fort(w + 1, n), 2) : this.still(this.built(e, n)),
              });
          }
        if (u.phase === "dawn") return;
        for (const e of this.fresh) {
          const n = e.t;
          e.t += m;
          const w = e.t,
            R = w < 0 ? 72 * w * w : 0,
            E = p.WORKS[e.id],
            D = w > 0 ? 1 - 0.16 * Math.exp(-7 * w) * Math.cos(w * 22) : 1;
          if (((e.on = w > -0.5), n < 0 && w >= 0))
            if (((t = !0), (this.shake = Math.min(1, this.shake + 0.25)), E)) this.landed(E.x, E.z + 1.5, 5);
            else for (const v of [-1, 1]) this.landed(v * at.CASTLE_X, 9, 12);
          E
            ? (e.mesh.clear(),
              e.mesh.push(
                E.x * (1 - D),
                R + at.height(E.x, E.z) * (1 - D),
                E.z * (1 - D),
                0,
                0,
                0,
                9,
                0,
                1,
                1,
                1,
                w > 0 ? Math.max(0, 0.35 - w) : 0,
                D,
                0,
                0,
                0,
              ),
              e.mesh.upload())
            : (e.y = R);
        }
        const a = this.fresh.filter((e) => e.t > 0.9);
        if (a.length) {
          for (const e of a) (this.own[e.id] = e.n), e.mesh.free();
          (this.fresh = this.fresh.filter((e) => e.t <= 0.9)), (t = !0);
        }
        t && this.settle();
      }
      today(u, m) {
        const p = ut.Models,
          r = p.STALL,
          t = u.cond && p.DAYS[u.cond.id] ? u.cond.id : null;
        let a = this.stall;
        if (
          (a &&
            a.id !== t &&
            ((a.out = (a.out || 0) + m), a.out > 0.8 && (a.mesh.free(), (a = this.stall = null))),
          !a && t && u.phase === "war" && (a = this.stall = { id: t, t: -1.1, mesh: this.still(p.day(t)) }),
          !a)
        )
          return;
        const e = a.t,
          n = (a.t += m),
          w = a.out ? 90 * a.out * a.out : n < 0 ? 72 * n * n : 0,
          R = n > 0 ? 1 - 0.16 * Math.exp(-7 * n) * Math.cos(n * 22) : 1;
        e < 0 && n >= 0 && ((this.shake = Math.min(1, this.shake + 0.2)), this.landed(r.x, r.z + 1.5, 6)),
          a.mesh.clear(),
          a.mesh.push(
            r.x * (1 - R),
            w + at.height(r.x, r.z) * (1 - R),
            r.z * (1 - R),
            0,
            0,
            0,
            9,
            0,
            1,
            1,
            1,
            n > 0 ? Math.max(0, 0.35 - n) : 0,
            R,
            0,
            0,
            0,
          ),
          a.mesh.upload();
      }
      landed(u, m, p) {
        const r = at.height(u, m) + 0.4;
        for (let t = 0; t < 6; t++) this.dust(u + (t / 5 - 0.5) * p, m, 5, [0.6, 0.52, 0.4], 1);
        this.sparkle(u, r + 1.5, m, 14, [7, 4.8, 1.4], 6),
          this.parts.add({
            x: u,
            y: r,
            z: m - 1,
            s0: 1,
            s1: p,
            life: 0.6,
            type: 2,
            add: 1,
            c: [2.4, 1.7, 0.7],
            a: 0.6,
          });
      }
      sky(u) {
        u -= Math.floor(u);
        let m = 0;
        const {sky: pt, arc, dark} = this.look;
        for (; pt[m + 1][0] < u; ) m++;
        const p = pt[m],
          r = pt[m + 1],
          t = St(0, 1, (u - p[0]) / (r[0] - p[0])),
          a = (w) => et.mix(p[w], r[w], t),
          e = arc[0] + arc[1] * Math.cos(u * 6.2832),
          n = arc[2] + arc[3] * Math.sin(u * 6.2832 - 0.3);
        return {
          sun: et.norm([Math.sin(e) * Math.cos(n), Math.sin(n), Math.cos(e) * Math.cos(n) * 0.75]),
          sunC: a(1),
          sky: a(2),
          ground: a(3),
          bg: a(4),
          night: dark[0] + (1 - dark[0]) * St(dark[1], dark[2], u) * (1 - St(dark[3], dark[4], u)),
        };
      }
      // Change the look when a campaign names another theater. Programs, ground
      // map and edge scenery are made on first use and kept for the next visit.
      dress(id) {
        this.theater = id;
        const look = ut.theater(id);
        if (look === this.look) return;
        this.look = look;
        this.parts.powder = look.powder;
        this.stage = look.shader && (this.stages[look.id] ||= this.build(look));
      }
      build(look) {
        const G = this.G, p = ut.Shaders, head = `#define LOOK\n#define ${look.shader}\n`, stage = {props: [], sparks: null, spark: 0};
        stage.mesh = G.program("mesh-" + look.id, head + p.meshVS, head + p.meshFS);
        stage.depth = look.groves ? this.p.depth : G.program("depth-" + look.id, head + p.meshVS, p.depthFS);
        stage.groves = look.groves ? null : ut.Models.groves;
        if (look.flakes && !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
          stage.flakes = G.program("flakes", p.flakeVS, p.flakeFS);
        const {width, height, draw} = look.map;
        stage.base = draw(width, height);
        stage.live = look.beams ? new Uint8Array(stage.base) : stage.base;
        stage.tex = G.texture(width, height, "rgba8", {data: stage.live});
        // One instanced mesh per model key. Without the shared pack nothing stands here.
        const lit = [];
        for (const key in look.scatter) {
          const verts = ut.Borrowed?.mesh(key), list = look.scatter[key];
          if (!verts || !list.length) continue;
          let top = 0, lampX = 0, lampZ = 0, n = 0;
          for (let i = 0; i < verts.length; i += 16) top = Math.max(top, verts[i + 1]);
          const mesh = this.mesh(verts, list.length);
          for (const [x, z, h, yaw] of list) {
            const size = h / top, y = Math.abs(x) > at.HX || Math.abs(z) > at.HZ ? ut.Models.bed(x, z)[1] : at.height(x, z);
            mesh.push(x, y - 0.12, z, yaw, 0, 0, 0, 0, 1, 1, 1, 0, size, 0, 0, 0);
            if (key === "floodlight") {
              if (!n) {
                for (let i = 0; i < verts.length; i += 16) if (verts[i + 1] > top * .9) { lampX += verts[i]; lampZ += verts[i + 2]; n++; }
                lampX /= n; lampZ = lampZ / n + .2;
              }
              const s = Math.sin(yaw), c = Math.cos(yaw);
              lit.push(x + (lampX * c + lampZ * s) * size, y + h * .95, z + (lampZ * c - lampX * s) * size);
            }
          }
          mesh.upload();
          stage.props.push(mesh);
        }
        // Glowing lamp heads, then room for four lights on each moving truck.
        if (look.beams) {
          stage.sparks = new Float32Array((lit.length / 3 + 4 * 16) * 12);
          for (let i = 0; i < lit.length; i += 3) this.spark(stage, lit[i], lit[i + 1], lit[i + 2], 1.15, 4.6, 2.7, 1.25, .8);
          stage.masts = stage.spark;
        }
        return stage;
      }
      spark(stage, x, y, z, size, r, g, b, a) {
        const d = stage.sparks, k = stage.spark * 12;
        if (k >= d.length) return;
        stage.spark++;
        d[k] = x; d[k + 1] = y; d[k + 2] = z; d[k + 3] = size;
        d[k + 4] = r; d[k + 5] = g; d[k + 6] = b; d[k + 7] = a;
        d[k + 8] = 0; d[k + 9] = 1; d[k + 10] = 1; d[k + 11] = .3;
      }
      // Headlights of one truck: a soft fan in the ground map and four glints.
      headlights(stage, pose) {
        const {width, height} = this.look.map, data = stage.live, s = Math.sin(pose.yaw), c = Math.cos(pose.yaw),
          x = pose.x + s * 2.1, z = pose.z + c * 2.1, reach = 12.5, w2 = at.HX * 2 / width, h2 = at.HZ * 2 / height,
          cx = x + s * reach * .5, cz = z + c * reach * .5, span = reach * .5 + 2.4,
          i0 = Math.max(1, Math.floor((cx - span + at.HX) / w2)), i1 = Math.min(width - 2, Math.ceil((cx + span + at.HX) / w2)),
          j0 = Math.max(1, Math.floor((cz - span + at.HZ) / h2)), j1 = Math.min(height - 2, Math.ceil((cz + span + at.HZ) / h2));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const dx = (i + .5) * w2 - at.HX - x, dz = (j + .5) * h2 - at.HZ - z, along = dx * s + dz * c;
          if (along < -.4 || along > reach) continue;
          const side = (dx * c - dz * s) / (.95 + along * .26), q = 1 - side * side;
          if (q <= 0) continue;
          const f = 1 - along / reach, k = (j * width + i) * 4 + 1;
          data[k] = Math.min(255, data[k] + 255 * q * f * Math.min(1, (along + .4) * 1.2));
        }
        const y = at.height(pose.x, pose.z) + .78;
        for (const d of LAMPS) {
          this.spark(stage, pose.x + s * 2.34 + c * d, y, pose.z + c * 2.34 - s * d, .5, 7, 6, 4.2, .9);
          this.spark(stage, pose.x - s * 2.2 + c * d, y + .1, pose.z - c * 2.2 - s * d, .27, 5, .5, .22, .85);
        }
      }
      // Bake new parts only when an HQ changes appearance. Both render passes
      // share its existing instance, faction transform and destruction clock.
      fitBase(side,base){
        const key=(base?.ciws>0)|((base?.dome>0)<<1)|((base?.laser>0)<<2)|((base?.patriot>0)<<3);
        const old=this.m.castle[side];
        if((old.upgradeKey||0)===key)return;
        const next=this.mesh(ut.Models.castle(side,base));
        next.upgradeKey=key;
        this.m.castle[side]=next;
        old.free();
      }
      // Reconstruct both plumes from the same clock as the trucks. A bounded
      // tail of the existing soft-particle buffer keeps combat effects first.
      exhaustStacks(data,n,time){
        const count=Math.round(11+9*this.q.parts),interval=3/count;
        for(const [i,stack] of ut.Models.flues.entries()){
          const phase=time+i*.83,head=Math.floor(phase/interval);
          for(let j=count-1;j>=0&&n<data.length/12;j--){
            const id=head-j,t=phase-id*interval,f=t/3;
            const spin=(id*2.41+i*1.2)%6.283,wind=1+.19*Math.sin(phase-t*.8);
            const shade=.078+.47*St(.08,.73,f)+.046*Math.cos(spin);
            const k=n++*12;
            data[k]=stack.x-.96*t*t*wind+.26*t*Math.sin(spin);
            data[k+1]=stack.y+t*(3.85-.41*t+.28*Math.cos(spin));
            data[k+2]=stack.z+.19*t*(Math.sin(spin*3)+1);
            data[k+3]=.52+f*(2.76+.44*Math.sin(spin));
            data[k+4]=shade;data[k+5]=shade*.98;data[k+6]=shade*.94;
            data[k+7]=.88*(20/count)*Math.min(1,t*14)*(1-f)*St(1,.52,f);
            data[k+8]=spin+t*.16;data[k+9]=0;data[k+10]=0;data[k+11]=.26;
          }
        }
        return n;
      }
      // Lamp heads and truck lights share the same bounded tail.
      glints(n){
        const s=this.stage;
        if(!s?.spark)return n;
        const count=Math.min(s.spark,this.quads.max-n);
        this.quads.data.set(s.sparks.subarray(0,count*12),n*12);
        return n+count;
      }
      // A slab of air around the view. Storm forecasts bring three times the flakes.
      snowfall(program,light,storm){
        const gl=this.G.gl,cam=this.cam,half=cam.dist*.56,pixel=2*cam.dist*Math.tan(cam.fov/2)/this.h;
        program.use().set({
          uVP:cam.vp,uRight:this.view.right,uUp:this.view.up,uDepth:this.t.main.depth,
          uRes:[this.w,this.h],uNF:[cam.near,cam.far],uTime:this.time,
          uSize:Math.max(.085,pixel),uAir:[cam.x,cam.z,half,half*.72],uLight:et.mul(light,1.05),
        });
        gl.bindVertexArray(this.G.empty);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.round(this.look.flakes*this.q.parts*(1+2*storm)));
        this.G.draws++;
      }
      dock(time){
        const mesh=this.m.scenery;
        let moved=false;
        for(let bay=-1;bay<=1;bay++){
          const opening=Math.fround(ut.Freight.door(time,bay));
          if(mesh.data[5+bay]!==opening){mesh.data[5+bay]=opening;moved=true}
        }
        if(moved)mesh.upload();
      }
      fill(u, m, p) {
        const {castle:D,tracers:b}=this.m,N=Math.random,I=this.parts;
        this.invest(u,p);this.today(u,p);b.clear();this.men=u.men;
        this.yardTime=u.time-(1-m)*ut.TUNE.STEP;
        this.dock(this.yardTime);
        for(const mesh of this.m.rounds)mesh.clear();
        this.drawInterceptors(u,m);
        this.roster.fill(u,this.time,p,m,this.cam);
        this.lateTech(u,m,p);
        this.drawBursts(u);
        this.beams=this.beams.filter(l=>this.time-l.delay<l.duration);
        for(const l of this.beams){
          const a=(this.time-l.delay)/l.duration;
          if(a<0||a>1)continue;
          let k=.14+.77*a;
          b.push(l.x+l.dx*k,l.y+l.dy*k,l.z+l.dz*k,l.yaw,0,0,0,0,...l.color,0,l.size,Math.min(3.4,l.range*.17)/l.size,l.pitch,0)
        }
        b.upload();
        const beams=this.stage?.sparks&&this.stage;
        if(beams){beams.live.set(beams.base);beams.spark=beams.masts}
        for(const s of u.wagons){
          const pose=ut.truckPose(s,m);
          if(beams&&pose.visible&&!pose.parked)this.headlights(beams,pose);
          if(pose.moving&&N()<p*13*this.q.parts)
            this.dust(pose.x-Math.sin(pose.yaw)*1.8,pose.z-Math.cos(pose.yaw)*1.8,1,[.54,.4,.26],.55);
        }
        if(p>0)for(const w of u.wreckage||[]){
          const now=Math.max(0,w.age-(1-m)*ut.TUNE.STEP);
          const delay=this.roster.hitDelay.get(w)||0;
          const n=Math.max(1,Math.min(5,Math.ceil(p*54*this.q.parts)));
          for(let j=0;j<n;j++){
            const age=Math.max(0,now-p*j/n);
            if(age<delay)continue;
            const {x,y,z}=ut.crashPose(w,age,delay);
            I.add({x,y,z,s0:.58,s1:2.38,vy:1+N()*1.83,vx:.55,life:1.38+N()*.6,vr:N()*2-1,type:0,c:[.104,.092,.082],a:.76});
            I.add({x,y,z,s0:.88,s1:1.42,vy:1.71,life:.18+N()*.12,type:4,c:[6,2.46,.54],add:.51});
          }
        }
        for(const k of u.k){
          const ram=k.ram;
          if(!ram||p<=0)continue;
          const x=V(ram.px,ram.x,m),dir=k.i?-1:1;
          const rear=x-dir*2.11;
          if(Math.abs(ram.x-ram.px)>.001){
            for(const dz of [-1,1]){
              if(N()<p*12*this.q.parts)this.dust(rear,ram.z+dz,1,[.45,.35,.25],.7);
              this.burn(rear,ram.z+dz,.83,.87*p);
            }
          }
          if(ram.hp/ram.max<.46&&N()<p*14*this.q.parts){
            I.add({x:rear,y:at.height(x,ram.z)+1.6,z:ram.z+.4,life:1.25+N()*.95,s0:.35,s1:1.32,
              vy:1.7+N()*1.5,vx:.4+N()*.7,vz:.17,type:0,vr:.67,c:[.127,.121,.112],a:.59});
          }
        }
        for(const h of u.hulks||[]){
          if(p<=0||h.age>h.duration-1)continue;
          const x=h.x+(h.side?1:-1)*1.17,y=at.height(x,h.z)+1.36,z=h.z;
          if(N()<p*17*this.q.parts){
            const a=1-h.age/h.duration;
            I.add({x,y,z,life:1.7+N()*1.04,vy:2.33+N()*2.85,vx:.86+N()*.83,vz:-.68+N()*.64,vr:N()-.5,
              s0:.47,s1:1.83+N()*.66,soft:.74,a:.44+.34*a,type:0,c:[.081,.076,.068]});
            if(h.age<4.2)I.add({x:x+N()-.5,y,z:z+N()-.5,s0:.37,s1:1.23*a,vy:1.95+N()*1.93,vr:3*N()-1.5,
              life:.42+N()*.27,type:4,add:.63,a,c:[6.4,2.48,.36]});
          }
        }
        const projectiles=this.m.rounds;

        for(const s of u.atRounds||[]){
          const x=V(s.px,s.x,m),y=V(s.py,s.y,m),z=V(s.pz,s.z,m),size=.53+.12*St(45,106,this.cam.dist);
          projectiles[1].push(x,y,z,s.yaw,0,0,0,0,...W[s.side],0,size,1.12,s.pitch,0);
          if(p<=0)continue;
          const dx=Math.sin(s.yaw)*Math.cos(s.pitch),dy=Math.sin(s.pitch),dz=Math.cos(s.yaw)*Math.cos(s.pitch);
          const n=Math.ceil(Math.min(10,p*93*this.q.parts));
          for(let j=0;j<n;j++){
            const d=size*1.23+j/n*Math.min(2.7,p*26);
            I.add({x:x-dx*d,y:y-dy*d,z:z-dz*d,vy:.24,life:.36+N()*.19,s0:.114,s1:.47+N()*.29,
              c:[.74,.708,.62],type:0,a:.44,soft:.17,vr:.46});
          }
          I.add({x:x-dx*size*1.28,y:y-dy*size*1.28,z:z-dz*size*1.28,life:.095,s0:.37,s1:.07,soft:.12,type:1,add:1,c:[9,3.5,.61]});
        }
        for(const s of u.shots){
          // The drone mesh is itself the expendable munition. No projectile or smoke underneath.
          if(s.done || s.drone || s.tier===7 || s.tier===8)continue;
          const x=V(s.px??s.x,s.x,m),y=V(s.py??s.y,s.y,m),z=V(s.pz??s.z,s.z,m),
            dx=s.x-(s.px??s.x0),dy=s.y-(s.py??s.y0),dz=s.z-(s.pz??s.z0),
            length=Math.hypot(dx,dy,dz);
          if(length<.00001)continue;
          const side=s.s,kind=s.tier>=9?2:s.tier===6?1:0,
            age=Math.max(0,(s.t-(1-m)*ut.TUNE.STEP)/s.T),
            yaw=Math.atan2(dx,dz),pitch=Math.atan2(dy,Math.hypot(dx,dz)),
            size=(kind===0?1.06:kind===1?1:.88)*(.92+.29*St(37,117,this.cam.dist)),
            guided=kind===2,
            throttle=guided?St(.045,.117,age)*(1-St(.84,.98,age)):(1-St(.56,.74,age)),
            fire=kind?throttle*(guided?1.17:1.43)*(.95+.11*Math.sin(this.time*91+side)):0;
          projectiles[kind].push(x,y,z,yaw,0,0,0,0,...W[side],0,size,fire,pitch,0);
          if(!kind||p<=0)continue;
          const tail=1.22*size/length,tx=x-dx*tail,ty=y-dy*tail,tz=z-dz*tail;
          if(fire>.07){
            I.add({x:tx,y:ty,z:tz,life:.106,s0:.565*size*fire,s1:.09,soft:.13,type:1,add:1,c:guided?[3.8,5.3,8.7]:[7,2.6,.39],a:.83});
          }
          // Sample by distance, so smoke remains continuous at speed and low frame rates.
          const previous=this.exhaust.get(s)||[s.x0,s.y0,s.z0],
            span=Math.hypot(tx-previous[0],ty-previous[1],tz-previous[2]),
            samples=Math.min(26,Math.ceil(span*(1.1+1.8*this.q.parts)));
          if(span<.15)continue;
          this.exhaust.set(s,[tx,ty,tz]);
          if(fire<.03||age<.018)continue;
          for(let i=0;i<samples;i++){
            const u=(i+.4)/samples,spread=.089+age*.04;
            I.add({x:V(previous[0],tx,u)+(N()-.5)*spread,y:V(previous[1],ty,u),z:V(previous[2],tz,u)+(N()-.5)*spread,
              vx:.17+N()*.24,vy:N()*.46+.11,vz:N()*.33-.14,vr:.23,soft:.27,life:guided?.31+N()*.18:.68+N()*.45,
              s0:guided?.117:.24,s1:guided?.61+N()*.2:1.07+N()*.51,type:0,c:guided?[.79,.82,.87]:[.68,.63,.55],a:(.25+N()*.09)*fire});
          }
        }
        for(const mesh of projectiles)if(mesh.count)mesh.upload();
        for (let s = 0; s < 2; s++) {
          const x = u.k[s],
            M = W[s],
            $ = (s ? 1 : -1) * at.CASTLE_X,
            g = 1 - x.gate / x.gateMax;
          this.fitBase(s,x.base);
          (this.recoil[s] += p), this.crumble[s] > 0 && (this.crumble[s] += p);
          for (const [Q, ot] of [
            [this.fort, 0],
            ...this.fresh.filter((Pt) => Pt.id === "mason").map((Pt) => [Pt.mesh, Pt.y]),
          ])
            Q &&
              (s || Q.clear(),
              Q.push(
                $,
                at.height($, 0) - 0.1 + ot,
                0,
                s ? Math.PI : 0,
                0,
                0,
                9,
                this.crumble[s],
                M[0],
                M[1],
                M[2],
                0,
                1,
                0,
                0,
                0,
              ),
              s && Q.upload());
          D[s].clear(),
            D[s].push(
              $,
              at.height($, 0) - 0.1,
              0,
              s ? Math.PI : 0,
              0,
              0,
              9,
              this.crumble[s],
              M[0],
              M[1],
              M[2],
              0,
              1,
              x.gate <= 0 ? 1 : 0,
              0,
              0,
            ),
            D[s].upload();
          const h=at.CAMP[s];
          const H = (s ? 1 : -1) * at.GATE_X;
          if (g > 0.15 && N() < p * 26 * g * this.q.parts) {
            const Q = (N() - 0.5) * 8;
            I.add({
              x: H,
              y: 1 + N() * 3,
              z: Q,
              vy: 1.6 + N(),
              life: 0.8,
              s0: 0.9,
              s1: 0.3,
              type: 4,
              add: 0.85,
              c: [3.6, 2.2, 1.1],
            }),
              I.add({
                x: H,
                y: 3,
                z: Q,
                vx: 0.8,
                vy: 2 + N(),
                life: 3,
                drag: 0.2,
                s0: 0.8,
                s1: 3.6,
                type: 0,
                c: [0.12, 0.11, 0.1],
                a: 0.6,
              });
          }
          const T = h.x + (s ? 2.4 : -2.4),
            X = h.z - 2.6;
          if (
            (N() < p * 16 * this.q.parts &&
              I.add({
                x: T + (N() - 0.5) * 0.4,
                y: at.height(T, X) + 0.3,
                z: X + (N() - 0.5) * 0.4,
                vy: 1.1 + N(),
                life: 0.6,
                s0: 0.55,
                s1: 0.15,
                type: 4,
                add: 0.85,
                c: [3, 1.9, 1],
                soft: 0.4,
              }),
            N() < p * 2 &&
              I.add({
                x: T,
                y: 1.4,
                z: X,
                vx: 0.4,
                vy: 1.3,
                life: 3.5,
                s0: 0.3,
                s1: 1.6,
                type: 0,
                c: [0.4, 0.4, 0.4],
                a: 0.22,
              }),
            x.rally > 0 && N() < p * 22)
          ) {
            const Q = u.men[(N() * u.men.length) | 0];
            Q &&
              Q.s === s &&
              !Q.dead &&
              I.add({
                x: Q.x,
                y: 1.4,
                z: Q.z,
                vy: 1.4,
                life: 0.7,
                s0: 0.35,
                s1: 0.05,
                type: 1,
                add: 1,
                c: et.mul(M, 7),
              });
          }
          x.plague > 0 &&
            N() < p * 12 &&
            I.add({
              x: $ + (N() - 0.5) * 9,
              y: 2 + N() * 3,
              z: (N() - 0.5) * 13,
              vy: 0.6,
              life: 2.4,
              s0: 0.6,
              s1: 2,
              type: 0,
              c: [0.35, 0.55, 0.16],
              a: 0.4,
            });
        }
      }
      drawAll(u, m) {
        const p = this.m;
        u.set({ uCastle: 0 }),
          this.G.gl.disable(this.G.gl.CULL_FACE),
          this.roster.draw(),
          this.G.gl.enable(this.G.gl.CULL_FACE),
          p.rounds.forEach(mesh=>{if(mesh.count)mesh.draw()}),
          Object.values(p.walkers).forEach(mesh=>{if(mesh.count)mesh.draw()}),
          Object.values(p.towers||{}).forEach(mesh=>{if(mesh.count)mesh.draw()}),
          !m && p.tracers.draw(),
          !m && p.energy.count && p.energy.draw(),
          !m && this.satellite?.draw(),
          u.set({ uCastle: 1 }),
          p.castle[0].draw(),
          p.castle[1].draw(),
          this.fort && this.fort.draw();
        for (const r of this.fresh) r.on && r.id === "mason" && r.mesh.draw();
        u.set({ uCastle: 2 }),

          this.stage?.groves && u.set({ uGroves: this.stage.groves }),
          p.scenery.draw(),
          this.dressing && this.dressing.draw(),
          this.stage && this.edges(u, m),
          this.works && this.works.draw(),
          this.stall && this.stall.mesh.draw();
        for (const r of this.fresh) r.on && r.id !== "mason" && r.mesh.draw();
      }
      // Trees, rocks and masts of the current look, one instanced draw per model.
      // Low graphics leaves out their shadows.
      edges(u, shadow) {
        const s = this.stage;
        if (s.groves) u.set({ uGroves: NO_GROVES });
        if (s.props.length && !(shadow && this.tier > 1)) {
          u.set({ uCastle: 3 });
          for (const mesh of s.props) mesh.draw();
          u.set({ uCastle: 2 });
        }
      }
      frame(u, m, p) {
        u.theater !== this.theater && this.dress(u.theater);
        const look = this.look, stage = this.stage, shown = stage ? stage.mesh : this.p.mesh, cast = stage ? stage.depth : this.p.depth;
        const r = this.G,
          t = r.gl,
          a = this.t,
          e = this.cam;
        if (
          ((r.draws = r.tris = 0),
          (this.time += p),
          (this.shake = Math.max(0, this.shake - p * 1.7)),
          this.queue)
        ) {
          for (const $ of this.queue) ($.t -= p) <= 0 && $.f();
          this.queue = this.queue.filter(($) => $.t > 0);
        }
        const n = u.phase === "dawn" ? 1 : (u.clock / ut.TUNE.DAY) * 0.97 + 0.03;
        u.phase !== "dawn" && this.dayU > 0.9 && n < 0.3 && (this.dayU -= 1),
          (this.dayU = F(this.dayU, u.phase === "over" ? 0.7 : n, 2.2, p));
        const w = this.sky(this.dayU),
          R = 0.8 + 0.4 * ut.noise(this.time * 0.2, 3);
        (this.night = w.night),
          (this.rain = F(this.rain || 0, u.is("rain") && u.phase !== "over" ? 1 : 0, 0.8, p));
        const E = this.rain;
        const fallout=St(0,2,u.fallout||0),emp=this.pulse?.emp;
        const age=this.pulse?this.time-this.pulse.start:2;
        const wave=1-St(.86,1.42,age),flash=1-St(0,.44,age);
        if(!wave)this.pulse=null;
        if (
          ((this.wet = F(this.wet || 0, E > 0.5 ? 1 : 0, E > 0.5 ? 0.35 : 0.08, p)),
          (w.sunC = et.mul(w.sunC, 1 - 0.62 * E)),
          (w.sky = et.mix(w.sky, et.mul([0.5, 0.56, 0.64], 1 - 0.51 * w.night), 0.55 * E)),
          (this.fade = F(this.fade, u.phase === "over" ? 0.45 : 0, 1.2, p)),
          this.camera(p),
          this.fill(u, m, p),
          this.parts.update(p),
          (this.scorchT -= p) <= 0)
        ) {
          this.scorchT = 0.25;
          for (let $ = 0; $ < this.scorch.length; $++)
            (this.scorch[$] *= 0.9975), (this.scorch8[$] = this.scorch[$] * 255);
          r.update(this.scorchTex, this.SW, this.SH, "r8", this.scorch8);
        }
        // This frame's headlights join the lamps in the ground map.
        stage?.sparks && r.update(stage.tex, look.map.width, look.map.height, "rgba8", stage.live);
        const D = new Float32Array(40),
          v = new Float32Array(40);
        let N = 0;
        const I = ($, g, h, k, H, T = 0.12) => {
            N < 10 && (D.set([$, g, h, k], N * 4), v.set([H[0], H[1], H[2], T], N * 4), N++);
          },
          st = 0.85 + 0.3 * ut.noise(this.time * 9, 4),
          mt = look.lamp[0] + w.night * look.lamp[1];
        look.glow && I(-52, 9, 55, 95, et.mul(look.glow, st), 0.006);
        for (const $ of [-1, 1])
          I(
            $ * 39.4,
            1.8,
            14.4,
            15,
            et.mul([10, 4.8, 1.5], mt * (0.8 + 0.4 * ut.noise(this.time * 8, $ + 20))),
            0.1,
          );
        I(0, 3.4, 25, 14, et.mul([6, 3.4, 1.4], mt), 0.1),
          I(-43, 4.4, 0, 13, et.mul([7, 3.4, 1.3], mt), 0.1),
          I(43, 4.4, 0, 13, et.mul([7, 3.4, 1.3], mt), 0.1);
        for (const $ of this.flashes) {
          $.t += p;
          const g = 1 - $.t / $.life;
          g > 0 && I($.x, $.y, $.z, $.r, et.mul($.c, g * g), 0.12);
        }
        this.flashes = this.flashes.filter(($) => $.t < $.life);
        const l = w.sun,
          c = Octant.sunView(l, { back: 120, half: [68, 50], near: 20, far: 220 });
        t.enable(t.DEPTH_TEST),
          t.depthMask(!0),
          t.disable(t.BLEND),
          t.enable(t.CULL_FACE),
          t.cullFace(t.BACK),
          this.sm.bind(),
          t.clear(t.DEPTH_BUFFER_BIT),
          t.enable(t.POLYGON_OFFSET_FILL),
          t.polygonOffset(1.5, 3),
          cast.use().set({ uVP: c, uTime: this.time, uWind: R }),
          this.drawAll(cast, !0),
          t.disable(t.POLYGON_OFFSET_FILL),
          (a.ms || a.main).bind(),
          t.clearColor(...[0.26, 0.244, 0.22].map((v, i) => w.bg[i] + v * (1 - w.night)), 1),
          t.clear(t.COLOR_BUFFER_BIT | t.DEPTH_BUFFER_BIT),
          shown
            .use()
            .set({
              uVP: e.vp,
              uTime: this.time,
              uWind: R,
              uEye: e.eye,
              uSun: l,
              uSunC: w.sunC,
              uSky: w.sky,
              uGround: w.ground,
              uBg: w.bg,
              uTeamA: W[0],
              uTeamB: W[1],
              uShadowVP: c,
              uShadow: this.sm.depth,
              uShadowTexel: 1 / this.q.shadow,
              uScorch: this.scorchTex,
              uPaint: this.paint,
              uLP: D,
              uLC: v,
              uFront: u.frontLine,
              uNight: w.night,
              uRain: look.wet ? E : 0,
              uWet: look.wet ? this.wet : 0,
              uPulse: [age*53,wave,Number(!!emp),fallout],
              uGlow: Math.abs(u.lead),
              uHalf: [at.HX, at.HZ],
              uBand: [at.ZMIN - 2, at.ZMAX + 2],
            }),
          stage && shown.set({ uMap: stage.tex }),
          this.drawAll(shown, !1),
          a.ms && r.resolve(a.ms, a.main),
          t.disable(t.CULL_FACE),
          t.disable(t.DEPTH_TEST),
          t.depthMask(!1);
        const x = [e.near, e.far],
          M = this.glints(this.exhaustStacks(this.quads.data,this.parts.write(this.quads.data),this.yardTime)),
          light = et.add(et.mul(w.sunC, 0.35), w.sky),
          grade = [1-.115*fallout+flash*(emp?-.21:1.12), 1+.092*fallout+flash*.67, 1-.19*fallout+flash*(emp?1.63:.14)];
        if (look.tint) for (let i = 0; i < 3; i++) grade[i] *= look.tint[i];
        a.over.bind(),
          t.enable(t.BLEND),
          t.blendFunc(t.ONE, t.ONE_MINUS_SRC_ALPHA),
          this.p.part
            .use()
            .set({
              uVP: e.vp,
              uRight: this.view.right,
              uUp: this.view.up,
              uDepth: a.main.depth,
              uRes: [this.w, this.h],
              uNF: x,
              uLight: light,
            }),
          this.quads.draw(M),
          stage?.flakes && this.tier < 2 && this.snowfall(stage.flakes, light, E),
          t.disable(t.BLEND),
          this.q.ao &&
            Octant.occlusion(r, {
              program: this.p.ao,
              blur: this.p.blur,
              scene: a.main,
              view: this.view,
              rough: a.ao,
              into: a.ao2,
            }),
          Octant.bloom(r, { shrink: this.p.down, grow: this.p.up, from: a.main, levels: a.bloom, k: 0.42 }),
          r.pass(r.screen, this.p.final, {
            uT: a.main.tex,
            uBloom: a.bloom[0].tex,
            uAO: a.ao2.tex,
            uDepth: a.main.depth,
            uRes: [this.w, this.h],
            uNF: x,
            uFocus: e.dist,
            uDof: this.q.dof ? .5 : 0,
            uTime: this.time,
            uAOk: this.q.ao ? 1 : 0,
            uFade: this.fade,
            uNight: w.night,
            uRain: E,
            uTint: grade,
          });
      }
    }
    Object.assign(ut, { Renderer: S, TEAM: W, TIERS: gt });
  })((globalThis.WG = globalThis.WG || {}));
