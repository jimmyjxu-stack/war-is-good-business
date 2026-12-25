(function (ut) {
    "use strict";
    const { V: et, rng: ct, fbm: V, noise: St, clamp: F, lerp: _t, smooth: at } = ut,
      G = ut.World,
      W = {
        NONE: 0,
        LEG: 1,
        ARM: 2,
        WHEEL: 3,
        FLAG: 4,
        WIND: 5,
        SWORD: 6,
        SHIELD: 7,
        CARGO: 8,
        CRUMBLE: 9,
        WATER: 10,
        STICK: 11,
        FLAME: 12,
        TERRAIN: 13,
        TABLE: 14,
        GATE: 15,
        RUBBLE: 16,
      },
      gt = (l) =>
        [((l >> 16) & 255) / 255, ((l >> 8) & 255) / 255, (l & 255) / 255].map((c) => Math.pow(c, 2.2)),
      pt = { 11117206: 2, 9143676: 2, 13219983: 2, 9274745: 2, 3107674: 3, 3108784: 3, 11680308: 3 };
    class Z {
      constructor() {
        (this.v = []), this.reset();
      }
      reset() {
        return (
          (this.c = [1, 1, 1]),
          (this.tm = 0),
          (this.b = [0, 0, 0, 0]),
          (this.m = [0, 0]),
          (this.T = (c) => c),
          this
        );
      }
      col(c, s = 0) {
        return (
          (this.c = Array.isArray(c) ? c : gt(c)),
          (this.tm = s),
          pt[c] ? (this.m = [0, pt[c]]) : this.m[1] > 1 && (this.m = [0, 0]),
          this
        );
      }
      bone(c = 0, s = 0, x = 0, M = 0) {
        return (this.b = [c, s, x, M]), this;
      }
      mat(c = 0, s = 0) {
        return (this.m = [c, s]), this;
      }
      at(c = 0, s = 0, x = 0, M = 0, $ = 1, g = 0, h = 0) {
        const k = Math.cos(M),
          H = Math.sin(M),
          T = Math.cos(g),
          X = Math.sin(g),
          Q = Math.cos(h),
          ot = Math.sin(h);
        return (
          (this.T = (Pt) => {
            let [ft, Mt, U] = Pt;
            return (
              (ft *= $),
              (Mt *= $),
              (U *= $),
              ([Mt, U] = [Mt * T - U * X, Mt * X + U * T]),
              ([ft, Mt] = [ft * Q - Mt * ot, ft * ot + Mt * Q]),
              [ft * k + U * H + c, Mt + s, -ft * H + U * k + x]
            );
          }),
          this
        );
      }
      tri(c, s, x, M) {
        (c = this.T(c)), (s = this.T(s)), (x = this.T(x));
        const $ = et.norm(et.cross(et.sub(s, c), et.sub(x, c)));
        return (
          [c, s, x].forEach((g, h) => {
            const k = M ? M[h] : this.c;
            this.v.push(g[0], g[1], g[2], $[0], $[1], $[2], k[0], k[1], k[2], this.tm, ...this.b, ...this.m);
          }),
          this
        );
      }
      quad(c, s, x, M) {
        return this.tri(c, s, x).tri(c, x, M);
      }
      box(c, s, x, M, $, g, h = 1, k = h) {
        const H = M / 2,
          T = g / 2,
          X = H * h,
          Q = T * k,
          ot = [
            [c - H, s, x - T],
            [c + H, s, x - T],
            [c + H, s, x + T],
            [c - H, s, x + T],
            [c - X, s + $, x - Q],
            [c + X, s + $, x - Q],
            [c + X, s + $, x + Q],
            [c - X, s + $, x + Q],
          ];
        return this.quad(ot[3], ot[2], ot[6], ot[7])
          .quad(ot[1], ot[0], ot[4], ot[5])
          .quad(ot[2], ot[1], ot[5], ot[6])
          .quad(ot[0], ot[3], ot[7], ot[4])
          .quad(ot[7], ot[6], ot[5], ot[4])
          .quad(ot[0], ot[1], ot[2], ot[3]);
      }
      lathe(c, s, x, M, $ = 8, g = 0, h = Math.random) {
        const k = M.map(([H, T]) =>
          Array.from({ length: $ }, (X, Q) => {
            const ot = (Q / $) * 6.2832,
              Pt = H * (1 + (h() - 0.5) * g);
            return [c + Math.sin(ot) * Pt, s + T + (h() - 0.5) * g * H * 0.6, x + Math.cos(ot) * Pt];
          }),
        );
        for (let H = 0; H + 1 < M.length; H++)
          for (let T = 0; T < $; T++) {
            const X = (T + 1) % $;
            M[H][0] > 0.001 && this.tri(k[H][T], k[H][X], k[H + 1][X]),
              M[H + 1][0] > 0.001 && this.tri(k[H][T], k[H + 1][X], k[H + 1][T]);
          }
        return this;
      }
      cyl(c, s, x, M, $, g = 8, h = M) {
        return this.lathe(
          c,
          s,
          x,
          [
            [0, 0],
            [M, 0],
            [h, $],
            [0, $],
          ],
          g,
        );
      }
      cone(c, s, x, M, $, g = 8) {
        return this.lathe(
          c,
          s,
          x,
          [
            [0, 0],
            [M, 0],
            [0, $],
          ],
          g,
        );
      }
      ball(c, s, x, M, $ = 8, g = 1) {
        const h = [];
        for (let k = 0; k <= 5; k++) {
          const H = (k / 5) * Math.PI;
          h.push([Math.sin(H) * M, (1 - Math.cos(H)) * M * g]);
        }
        return this.lathe(c, s - M * g, x, h, $);
      }
      done() {
        return new Float32Array(this.v);
      }
    }
    const S = {},
      j = 9067060,
      u = 4861984,
      m = 12173512,
      p = 15250572,
      r = 11117206,
      t = 9143676,
      a = 13221021,
      e = 15906354;;

{
    // Painted steel, sun-baked canvas and dark anti-glare glass.
    const sand=0xc6ad86, tar=0x282e30, steel=0x59605d, zinc=0xb9bbae,
      ivory=0xf2e8cb, glass=0x24495b, safety=0xb77734, olive=0x78784d,
      teamPaint=[0xbc402b,0x286591], both=[-1,1];
    function lamp(o,x,y,z,w=.19,h=.18,d=.19,color=0xffbc64) {
      o.col(color).mat(1.7).box(x,y,z,w,h,d).mat();
    }
    // Intermodal steel containers, with corner castings, seals and tie-downs.
    function iso(o,color=0x9b5931){
      const coat=gt(color),rib=et.mul(coat,.68),light=et.mul(coat,1.24);
      o.mat(0,.21).col(rib).box(0,0,0,5.92,2.38,2.36);
      for(let j=-8;j<=8;j++){
        o.col(coat).box(j*.32,.12,0,.206,2.17,2.43).col(light).box(j*.32,2.38,0,.18,.034,2.19);
      }
      for(const d of both){
        for(const y of [.02,2.29])o.col(rib).box(0,y,1.206*d,6,.15,.12);
        for(const e of both){
          o.col(coat).box(d*2.887,.02,e*1.18,.218,2.37,.16);
          for(const y of [0,2.3])o.col(steel).box(d*2.89,y,e*1.19,.224,.164,.188).col(tar).box(d*2.89,y+.059,e*1.291,.13,.06,.031);
          o.col(coat).box(d*2.968,.13,.53*e,.089,2.11,1.015)
           .col(steel).box(3.039*d,.21,.57*e,.047,1.99,.053)
           .col(zinc).box(3.055*d,.71,.42*e,.06,.06,.33);
          for(const y of [.27,1.92])o.col(rib).box(d*3.025,y,e*1.033,.098,.14,.2);
        }
        o.col(ivory).box(-2.06,1.41,1.23*d,.62,.38,.035);
        for(let k=0;k<3;k++)o.col(tar).box(-2.11,1.49+k*.081,1.253*d,.38-k*.074,.035,.023);
        o.col(0xeec167).box(2.47,.24,1.22*d,.36,.18,.028);
      }
      o.mat();
    }
    function caseBox(o,color=olive){
      o.mat(0,.17).col(0x322e23).box(0,.01,0,1.34,.86,.9,.966)
       .col(color).box(0,.09,0,1.35,.591,.94,.96).box(0,.73,0,1.378,.16,.974,.942);
      for(const i of both){
        o.col(tar).box(.44*i,.003,0,.101,.916,.99)
          .col(0x999381).box(.44*i,.601,.498,.12,.152,.038);
        o.col(0x34362d).box(.68*i,.42,0,.03,.14,.45);
      }
      o.col(ivory).box(0,.29,.476,.44,.193,.027).col(tar).box(0,.38,.493,.33,.035,.012);
      o.col(0xcc9030).box(0,.892,-.21,.47,.016,.121).mat();
    }
    function barrel(o,color){
      o.mat(0,.25).col(color).cyl(0,0,0,.449,1.32,12);
      for(const y of [.02,.4,.921,1.312])o.col(y>.05&&y<1.1?steel:tar).cyl(0,y,0,.467,.044,12);
      o.col(ivory).cyl(0,.5,0,.455,.221,12).col(tar).cyl(0,1.308,0,.40,.04,12);
      o.col(color).cyl(0,1.33,0,.371,.025,12).col(tar).cyl(.21,1.355,0,.082,.04,7).mat();
    }
    // Panelled dish with triangular feed stays, LNB and focus cable.
    function dish(o){
      o.col(tar).mat(0,.38).cyl(0,-.51,0,.45,.41,16,.62);
      o.col(steel).lathe(0,0,0,[[0,-.24],[.54,-.13],[1.17,.17],[1.56,.51],[1.56,.62]],24)
       .col(0xd3d2c1).mat(0,.14).lathe(0,0,0,[[1.55,.62],[1.12,.29],[.72,.136],[.375,.063],[0,.05]],24)
       .col(0x888d87).lathe(0,0,0,[[1.56,.54],[1.59,.6],[1.54,.66],[1.5,.604]],24);
      for(let j=0;j<12;j++){
        const u=Math.sin(j*Math.PI/6),v=Math.cos(j*Math.PI/6);
        function strip(rad,y){return [u*rad,y,v*rad]}
        const left=(r,y)=>[u*r-v*.018,y,v*r+u*.018],right=(r,y)=>[u*r+v*.018,y,v*r-u*.018];
        o.col(0x93958d).quad(left(.16,.08),left(.9,.235),right(.9,.235),right(.16,.08)).quad(left(.9,.235),left(1.48,.583),right(1.48,.583),right(.9,.235));
        if(j%4===0)for(const d of both){
          const A=left(1.39,.53),B=right(1.39,.53),C=left(.089,1.32),D=right(.089,1.32);
          o.col(tar);if(d>0)o.quad(A,B,D,C);else o.quad(B,A,C,D);
        }
      }
      o.col(tar).cyl(0,1.17,0,.195,.26,10,.12).col(zinc).cyl(0,1.44,0,.127,.15,10).mat();
    }
    function aerial(o,height){
      o.col(steel).cyl(0,0,0,.124,height,8,.049);
      for(const i of both){
        o.col(tar).box(.23*i,height*.69,0,.46,.085,.1).col(0xb6b7a9).box(.43*i,height*.55,0,.12,height*.26,.17);
        o.col(tar).box(.43*i,height*.57,.09,.13,.05,.045);
      }
      for(const y of [.08,.39,.84])o.col(0x2b3637).cyl(0,height*y,0,.161,.103,8);
      o.col(steel).cyl(0,0,0,.33,.2,10,.27);
      lamp(o,0,height,0,.18,.21,.18,0xff4426);
    }
    function hvac(o,x,y,z,w=1){
      o.col(0x363831).box(x,y,z,1.4*w,.43*w,1.21*w).col(0x83847b).box(x,y+.09*w,z,1.38*w,.38*w,1.25*w);
      o.col(steel).cyl(x,y+.46*w,z,.544*w,.07*w,12).col(tar).cyl(x,y+.53*w,z,.444*w,.04*w,12);
      for(let i=-2;i<=2;i++)o.col(zinc).box(x+i*.14*w,y+.574*w,z,.042*w,.036*w,(.88-.061*i*i)*w);
      for(const s of both)for(let i=0;i<3;i++)o.col(tar).box(x,y+(.16+.09*i)*w,z+s*.63*w,1.12*w,.038*w,.057*w);
    }
    function tower(o,x,z,color){
      o.at(x,0,z).col(tar);
      for(const a of both)for(const b of both){
        o.at(x,0,z).col(0x716a58).box(a,-.52,b,.51,1.3,.51,.81).col(tar).box(a,.67,b,.22,3.55,.22);
        o.at(x,2.45,z+a,0,1,0,b*.52).box(0,-1.89,0,.125,3.78,.135);
        o.at(x+a,2.45,z,0,1,b*.52).box(0,-1.89,0,.135,3.78,.125);
      }
      o.at(x,0,z).col(steel).box(0,4.05,0,3.44,.33,3.44)
        .col(0x6a6957).box(0,4.38,0,3.12,.92,3.12,.92)
        .col(color).box(0,5.02,0,3.19,.24,3.16)
        .col(tar).box(0,5.26,0,3.22,.22,3.22)
        .col(glass).mat(.06,.51).box(0,5.48,0,2.94,1,2.94,1.056)
        .mat().col(0x242b29).box(0,6.47,0,3.4,.15,3.4)
        .col(0x8a8977).box(0,6.62,0,3.56,.225,3.56,.95)
        .col(0x45493f).cyl(0,6.845,0,1.22,.12,16);
      for(const a of both){
        for(const b of [-1.47,-.51,.51,1.47]){
          o.col(0x31393a).box(b,5.45,a*1.543,.098,1.07,.074).box(a*1.543,5.45,b,.074,1.07,.098);
        }
        for(const b of both)o.col(steel).box(a*1.42,4.44,b*1.48,.188,.55,.16);
        o.col(tar).box(1.69,6.17,a*.99,.25,.34,.49);
        lamp(o,1.83,6.22,a*.99,.06,.212,.368,0xffefc2);
        if(x<0)o.col(tar).box(0,6.86,a*1.47,2.97,.089,.1);
      }
      if(x<0){hvac(o,.45,6.92,.34,1.22);o.at(x-.91,6.84,z-.92);aerial(o,3.46);}
    }
    S.castle=side=>{
      const o=new Z(),rnd=ct(2026+side),team=teamPaint[side],orient=side?-1:1;
      function chunk(x,z,deep=false){
        o.at(x,0,z).mat().bone(W.CRUMBLE,x,z,(deep?10:0)+.08+(6-x)*.043+rnd()*.12);
      }
      // Stacked HESCO cells. Each wall section has its own failure time.
      for(const z of both)for(let i=-4;i<=4;i++){
        const x=i*1.27;chunk(x,8*z);
        o.col(i%2?0x9c8664:0x85775f).mat(0,4).box(0,-.64,0,1.24,1.95,1.36).col(i%3?0xab9877:0xb6a385).mat(0,4).box(0,1.32,0,1.24,1.16,1.22);
        o.col(0x71614c).box(0,2.46,0,1.25,.08,1.25).col(0x98896e).box(0,2.54,0,1.13,.074,1.11,.91);
        for(const d of both)o.col(0x736650).box(d*.567,-.16,0,.029,2.63,1.36);
        o.col(0x655844).box(0,1.28,0,1.249,.073,1.389);
      }
      for(const i of both)for(let j=0;j<12;j++){
        if(i===1&&(j===5||j===6))continue;
        const z=(j-5.5)*1.3;chunk(i*5.7,z);
        o.col(j%2?0x998869:0x8f7e61).mat(0,4).box(0,-.64,0,1.32,2.12,1.27)
          .col(j%3?0xafa183:0xb8a17e).mat(0,4).box(0,1.48,0,1.2,1.26,1.27).col(0x917b5b).box(0,2.73,0,1.21,.075,1.28).col(0xad9e82).box(0,2.81,0,1.12,.04,1.17);
        o.col(0x736650).box(0,1.42,0,1.35,.061,1.28);
        for(const d of both)o.col(0x655844).box(0,-.2,d*.601,1.34,2.86,.035);
      }
      for(const dir of both){
        const x=dir>0?5.23:-5.68,z=dir*orient*7.45;
        chunk(x,z,true);tower(o,x,z,team);
      }
      // Steel vehicle gate, ribbed roller door and striped barrier.
      chunk(5.44,0,true);
      for(const d of both)o.col(steel).box(0,-.42,d*1.96,1.83,4.29,.85);
      o.col(tar).box(0,3.13,0,2.26,1.17,5.12).col(team).box(0,3.44,0,2.31,.79,5.2);
      for(const d of both)lamp(o,1.18,3.22,1.98*d,.09,.18,.58);
      o.bone(W.GATE).col(steel).box(0,0,0,.42,3.17,3.3);
      for(let k=0;k<7;k++)o.col(0x373c3c).box(.24,.24+k*.42,0,.1,.09,3.19);
      o.col(tar).box(.31,1.16,0,.14,.49,3.22);
      for(let k=-2;k<=2;k++)o.at(5.87,1.4,k*.64,0,1,.4).col(0xffb625).box(0,-.26,0,.08,.52,.29);
      // Reinforced command shelter, with rails, rooftop fans and a comms mezzanine.
      chunk(-1.16,.11,true);
      const facade=side?0x737b76:0x857b66,edge=0x303733;
      o.col(0x4c5048).box(0,-.45,0,6.44,1.09,8.2,.93)
       .col(facade).box(0,.6,0,6,3.12,7.68)
       .col(tar).box(0,3.67,0,6.51,.39,8.16)
       .col(0xaaa188).box(0,4.01,0,6.44,.43,8.08,.939)
       .col(0x706f5c).box(0,4.42,0,5.96,.15,7.52)
       .col(edge).box(-.23,4.57,-.21,4.43,.55,4.08)
       .col(team).box(-.23,4.89,-.21,4.51,.21,4.12)
       .col(glass).mat(.08,.48).box(-.23,5.12,-.21,4.22,1.1,3.9,1.03)
       .mat().col(tar).box(-.23,6.22,-.21,4.68,.18,4.24)
       .col(0x9d9982).box(-.23,6.4,-.21,4.8,.245,4.34,.98);
      for(const d of both){
        // Exposed ribs, shuttered access points and color-coded blast panels.
        for(let i=-3;i<=3;i++){
          o.col(0x565c54).box(3*d,.38,i*1.194,.29,3.25,.17)
           .col(edge).box(-.23+i*.69,5.09,-.21+d*1.99,.104,1.15,.14);
          if(i>-3&&i<3)o.box(-.23+2.151*d,5.1,-.19+i*.72,.13,1.14,.129);
        }
        o.col(0x363d37).box(0,1.81,3.865*d,6.01,1.42,.12)
         .col(glass).mat(.065,.44).box(.08,2.21,3.91*d,5.38,.77,.14).mat()
         .col(team).box(0,1.59,3.927*d,5.96,.36,.091);
        for(let i=-2;i<=2;i++)o.col(0x343631).box(i*1.08,1.9,3.98*d,.16,1.29,.14);
        o.col(tar).box(0,3.18,4*d,6.08,.15,.55);
        for(let i=-3;i<=3;i++)o.col(0x4d534c).box(i*.94,4.45,3.82*d,.066,.78,.065);
        o.col(0x454a44).box(0,5.17,3.82*d,5.84,.074,.08).box(0,4.86,3.82*d,5.84,.056,.058);
        for(let i=0;i<5;i++)o.col(0x888776).box(d*2.761,4.57,i*.57-1.14,.358,.128,.49);
        lamp(o,2.23,6.31,d*1.59,.14,.166,.18,0xf39752);
      }
      for(let j=0;j<3;j++)hvac(o,-1.91+j*1.58,4.57,orient*2.815,.95);
      for(let i=-3;i<=3;i++)o.col(steel).box(i*.56,4.59,-orient*3,.35,.29,.88);
      o.col(0x23292c).box(3.13,0,0,.33,3.48,4.77).col(steel).box(3.29,.07,0,.14,3.04,4.3);
      for(let i=0;i<11;i++)o.col(0x343b3c).box(3.37,.24+i*.265,0,.05,.055,4.28);
      o.col(team).box(3.37,1.51,0,.086,.27,4.26);
      for(const d of both){
        o.col(tar).box(3.22,.19,d*2.28,.38,3.1,.31);
        lamp(o,3.41,1.65,d*2.28,.067,.265,.153,0xffb937);
        o.col(steel).box(-.18,6.638,d*1.793,4.41,.098,.124);
      }
      lamp(o,3.38,3.24,0,.11,.18,2.1);
      o.col(tar).cyl(-.59,6.637,-.31,.98,.24,16,.86)
       .col(steel).cyl(-.59,6.877,-.31,.64,.74,16,.43)
       .col(0x726f60).box(1.61,6.62,-.81,.57,.34,1.25);
      o.at(-1.74,7.91,-.18,1.3*orient,1.17,.856);dish(o);
      o.at(-3.36,6.62,1.62*orient);aerial(o,3.41);
      // Triangular steel signal mast. Distinct team identification lights replace cloth.
      const mx=1.64,mz=-5.13*orient;
      chunk(mx,mz,true);o.col(0x6c6a5c).box(0,-.22,0,1.7,1.24,1.69,.8);
      o.col(tar).box(0,1.02,0,1.39,.24,1.39);
      for(const a of both)for(const b of both)o.col(0x5c625b).cyl(a*.432,1.24,b*.432,.103,8,7,.061);
      for(let j=0;j<6;j++){
        const y=1.29+j*1.234;
        for(const d of both){
          o.at(mx,.52+y,mz+d*.43,0,1,0,(j%2?1:-1)*.626).col(steel).box(0,-.733,0,.081,1.47,.087);
          o.at(mx+d*.43,.52+y,mz,0,1,(j%2?1:-1)*.626).box(0,-.733,0,.087,1.47,.081);
        }
        o.at(mx,0,mz).col(j===5?team:tar).box(0,y,0,1,.121,1);
      }
      o.col(0x343b34).box(0,8.38,0,1.24,1.24,1.22).col(team).box(0,8.54,0,1.256,.71,1.243);
      for(const d of both)for(let i=0;i<2;i++)lamp(o,0,8.64+i*.31,d*.631,1.14,.138,.044,team);
      o.col(0x252a27).cyl(0,9.61,0,.126,2.22,8,.053);
      lamp(o,0,11.85,0,.15,.165,.156,0xec5022);
      chunk(-1.1,5.56*orient);o.at(-1.1,.09,5.56*orient);iso(o,side?0x485c62:0x77624a);
      for(let j=0;j<3;j++){chunk(-3+j*1.42,-5.58*orient);caseBox(o);}
      for(let i=0;i<98;i++){
        const x=rnd.range(-7.5,7.2),z=rnd.range(-9.1,9.1);
        o.bone(W.RUBBLE,x,z,rnd()*1.16).at(x,-.17,z,rnd()*6,rnd.range(.62,1.33),rnd.range(-.52,.52))
          .col(rnd.pick([tar,sand,steel,0x655549,team])).box(0,0,0,rnd.range(.72,1.96),rnd.range(.5,1.34),rnd.range(.62,1.34),.78);
      }
      return o.done();
    };
    S.fort=(start,end)=>{
      const o=new Z();
      for(let level=start;level<=end;level++)for(const d of both){
        const pose=(x,y,z)=>o.at(x,y,z*d).bone(W.CRUMBLE,x,z*d,10.15+(6-x)*.046);
        if(level===1)for(let i=-3;i<=3;i++){
          pose(i*1.41,0,9.33).col(0x99978a).box(0,-.6,0,1.36,1.85,1.14,1,.48).col(sand).box(0,1.25,0,1.33,.12,.53);
        }
        if(level===2)for(let i=0;i<4;i++)pose(6.86,0,2.69+i*1.23).col(steel).box(0,-.45,0,.94,2.76,1.19,.42,1);
        if(level===3){
          pose(0,2.56,8).col(steel).box(-.1,0,0,9,.84,1.23);
          for(let j=-3;j<=3;j++)o.col(sand).box(j*1.23,0,0,1.1,.93,1.32);
        }
        if(level===4){
          pose(-1.29,3.48,8).col(tar).box(0,0,0,2.8,.4,2.72).col(olive).cyl(0,.38,0,.95,.69,8)
            .box(0,1,0,1.98,.97,1.43,.84).col(tar).box(1.72,1.48,0,2.32,.28,.29);
        }
        if(level===5)pose(5.44,4.28,1).col(steel).box(0,0,0,2.28,1.55,2).col(glass).box(.04,.59,0,2.4,.66,1.67).col(0xffffff,1).box(0,1.55,0,2.64,.27,2.09);
        if(level===6){
          pose(5.42,5.95,.78).col(tar).cyl(0,0,0,.29,.62,7).col(zinc).cyl(0,.59,0,.56,.69,8,.37);
          lamp(o,0,1.26,0,.3,.31,.3,0xff291b);
        }
      }
      return o.done();
    };
    S.STALL={x:29.7,z:30.7};
    function slab(o,w,d){
      o.col(0x857f70).box(0,-.84,0,w,.85,d).col(zinc).box(0,0,0,w,.1,d);
      for(const i of both)o.col(0xf7ac3c).box(0,.1,i*(d*.5-.2),w-.42,.025,.13);
    }
    function shed(o,width,color){
      o.col(0x323633).box(0,0,0,width,2.27,2.55)
       .col(color).box(0,.15,0,width+.04,.86,2.594)
       .col(glass).mat(.085,.52).box(0,1.16,0,width-.36,.84,2.58)
       .mat().col(0x3b3e34).box(0,2.12,0,width+.21,.22,2.82)
       .col(0xaaa791).box(0,2.336,0,width+.15,.159,2.76,.964);
      for(const i of both){
        o.col(0x4f554d).box(i*(width-.18)/2,.07,0,.18,2.26,2.63);
        for(let j=-2;j<=2;j++)o.col(0x292e2b).box(j*width*.175,1.06,i*1.302,.09,1.08,.101);
        o.col(0x282f2d).box(0,.92,1.314*i,width,.126,.1);
        o.col(steel).box(0,2.485,1.18*i,width*.91,.066,.073);
        lamp(o,.16,2.12,i*1.415,.74,.084,.06,0xffe4ab);
      }
      hvac(o,width*.24,2.502,-.18,.94);
      for(let i=0;i<6;i++)o.col(0x797d72).box(-width*.25,2.497,-.757+i*.31,width*.335,.057,.092);
    }
    // Shared steelwork for depot modules. The locator c() allows each site to
    // remain a single mesh while the investment animation drops it into place.
    const yardPaint={
      armor:0x686d59, fabric:0x94896b, trim:0xb5ac91, stripe:0xe49a36,
      panel:0x485042, edge:0x3e4140, seal:0x222627, label:0xede0bd,
      deck:0x77746a, conduit:0x8f948c, rubber:0x2a2927, blue:0x39545f
    };
    function yardTools(o,c){
      const P=yardPaint;
      function beam(a,b,w,col=P.edge,d=w){
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
        c(...a,Math.atan2(dx,dz),1,Math.atan2(Math.hypot(dx,dz),dy));
        o.col(col).mat(0,.22).box(0,0,0,w,Math.hypot(dx,dy,dz),d);
      }
      function hazard(x,y,z,w,h=.25,n=5){
        c(x,y,z);
        o.col(P.seal).box(0,0,0,w,h,.045);
        const gap=w/(n+.65);
        for(let i=0;i<n;i++){
          const a=-w*.5+gap*(.09+i),b=a+gap*.52,u=gap*.6;
          o.col(P.stripe).quad([a,0,.028],[b,0,.028],[b+u,h,.028],[a+u,h,.028]);
        }
      }
      function pad(w,d){
        c();
        o.col(0x766e60).box(0,-1.3,0,w,1.18,d)
          .col(P.edge).box(0,-.14,0,w+.018,.065,d+.018)
          .col(0x9f9989).box(0,-.08,0,w,.08,d);
        for(const s of [-1,1]){
          o.col(P.trim).box(s*(w/2-.12),0,0,.075,.012,d-.32);
          for(const a of [-1,1]){
            o.col(P.edge).box(s*(w/2-.2),-.19,a*(d/2-.13),.28,.2,.24);
            o.col(P.stripe).box(s*(w/2-.2),.01,a*(d/2-.13),.27,.035,.24);
          }
        }
      }
      function cooler(x,y,z,w=1.75,d=1.12){
        c(x,y,z);
        o.col(P.edge).box(0,0,0,w,.12,d).col(P.conduit).mat(0,.22).box(0,.1,0,w*.97,.44,d*.94)
          .col(P.seal).box(0,.22,d*.48,w*.82,.21,.035).box(0,.54,0,w*.86,.03,d*.78);
        for(let j=0;j<7;j++)o.col(P.deck).box((j-3)*w*.112,.57,0,w*.061,.042,d*.79);
        for(let j=0;j<3;j++)o.col(P.trim).box(0,.23+j*.065,d*.51,w*.81,.025,.04);
      }
      function rail(x,y,z,width,yaw=0,h=.8){
        c(x,y,z,yaw);
        const n=Math.max(1,Math.ceil(width/1.4));
        for(let j=0;j<=n;j++)o.col(P.panel).box(width*(j/n-.5),0,0,.06,h,.06);
        o.col(P.conduit).box(0,h*.48,0,width,.05,.05)
          .col(P.stripe).box(0,h,0,width+.07,.065,.07);
      }
      function reel(x,y,z,r=.46){
        c(x,y,z,0,r,Math.PI/2);
        o.col(P.rubber).lathe(0,0,0,[[.85,-.43],[1,-.28],[1,.28],[.85,.43],[.52,.43],[.52,-.43],[.85,-.43]],12);
        o.col(P.panel).cyl(0,-.38,0,.53,.78,10).col(P.conduit).cyl(0,.4,0,.26,.055,8);
      }
      // Tensioned fabric panels over an angular frame. Duplicate the inside
      // of the cloth so a low camera looking up into the bay sees a lining.
      function canopy(x,z,w,d,h,tone=P.fabric){
        const arch=[[-.5,0],[-.43,.28],[-.22,.48],[0,.57],[.22,.48],[.43,.28],[.5,0]];
        const a=(i,k)=>[x+arch[i][0]*w,h+arch[i][1],z+k*d*.5];
        for(let i=0;i<6;i++){
          c();
          const A=a(i,1),B=a(i+1,1),C=a(i+1,-1),D=a(i,-1);
          o.col(et.mul(gt(tone),[.76,.91,1,.96,.9,.71][i])).quad(A,B,C,D)
            .col(P.panel).quad(D,C,B,A);
          for(const k of [-1,0,1])beam(a(i,k),a(i+1,k),.062,k?P.edge:P.trim,.077);
        }
        for(const k of [-1,1]){
          for(const v of [-1,1]){
            const X=x+v*(w*.5-.04),Z=z+k*d*.5;
            c(X,0,Z);
            o.col(P.edge).box(0,0,0,.105,h,.115)
              .col(P.deck).box(0,0,0,.22,.32,.235)
              .col(P.stripe).box(0,.35,0,.116,.24,.127);
            beam([X,h-.49,Z],[X-v*.51,h+.12,Z],.065);
          }
          c(x,h,z+k*d*.5);
          o.col(P.edge).box(0,-.08,0,w,.16,.12);
          lamp(o,0,-.14,.02,w*.42,.065,.086,0xffe6b2);
        }
        for(const v of [-1,1])beam(a(v<0?0:6,-1),a(v<0?0:6,1),.079);
      }
      function locker(x,y,z,w,color){
        c(x,y,z);
        o.col(P.edge).box(0,0,0,w,.13,.57).col(color).box(0,.13,0,w*.97,1.1,.54)
          .col(P.conduit).box(0,1.23,0,w+.04,.075,.61)
          .col(P.seal).box(0,.8,.276,w*.77,.23,.034);
        for(let i=0;i<3;i++)o.col(P.deck).box(0,.8+i*.08,.301,w*.76,.033,.032);
        o.col(P.label).box(-.2*w,.43,.28,w*.29,.125,.03);
      }
      return {beam,hazard,pad,cooler,rail,reel,canopy,locker};
    }
    function workshop(x,z,make){return {x,z,make};}
    S.WORKS={
      // The new garages stand behind the west dispatch road, clear of the
      // medical and cargo robots that patrol the near edge of the battle.
      wagon:workshop(-22.3,32.08,(o,c,n)=>{
        const k=yardTools(o,c),P=yardPaint;
        k.pad(n*2.56+.48,5.36);
        for(let i=0;i<n;i++){
          const x=(i-(n-1)*.5)*2.56;
          k.canopy(x,-.25,2.43,4.2,2.31,i%2?0x73775e:0x9f9071);
          c(x,0,-2.28);
          o.col(P.panel).box(0,.08,0,2.34,2.21,.14);
          for(let j=0;j<5;j++)o.col(P.edge).box((j-2)*.47,.13,.075,.063,2.14,.065);
          // Twin hydraulic ramps, tool chest and service wheel.
          c(x,0,.35);
          for(const s of both)o.col(P.edge).box(s*.68,.02,0,.42,.12,3.75)
            .col(0x94927f).box(s*.68,.14,0,.37,.05,3.62)
            .col(P.stripe).box(s*.68,.19,1.62,.35,.025,.24);
          k.locker(x-.36,0,-1.78,1.21,i%2?P.armor:0xa45534);
          k.reel(x+.49,.59,-.82,.49);
          k.hazard(x,2.26,1.926,2.13,.19,6);
        }
      }),
      axle:workshop(-7.48,19.47,(o,c,n)=>{
        const k=yardTools(o,c),P=yardPaint;
        k.pad(4.52,4.54);
        for(let j=0;j<n;j++){
          const z=-1.46+j*1.16;
          for(const a of both){
            c(a*1.04,0,z);
            o.col(P.edge).box(0,0,0,.26,.68,.8,.8,1.23);
          }
          c(0,.97,z,0,1,0,-Math.PI/2);
          o.col(j===0?P.fabric:P.armor).mat(0,.23).lathe(0,0,0,
            [[0,-1.86],[.37,-1.8],[.533,-1.62],[.533,1.62],[.37,1.8],[0,1.86]],12);
          for(const x of [-1.22,-.98,.98,1.22])o.col(Math.abs(x)>1.1?P.edge:P.trim).cyl(0,x,0,.547,.085,12);
          c(-.4,1.46,z);o.col(P.edge).cyl(0,0,0,.225,.12).col(P.stripe).cyl(0,.12,0,.253,.084);
          k.beam([1.78,.97,z],[1.78,.24,z],.115,P.conduit);
        }
        k.beam([1.78,.27,-1.46],[1.78,.27,1.57],.132,P.edge);
        k.locker(-1.4,0,1.69,.96,0xb97533);
        k.reel(-.29,.45,1.68,.43);
        k.rail(1.07,0,1.86,1.74,0,.59);
      }),
      bulk:workshop(22.35,32.55,(o,c,n)=>{
        const k=yardTools(o,c);
        k.pad(6.91,5.75);
        for(let i=0;i<n;i++){
          c(0,.076+Math.floor(i/2)*2.48,i%2?1.29:-1.29,0,.982);
          iso(o,[0xb15b32,0x697055,0xb99967,0x525e59][i]);
        }
        if(n===1)for(let j=-1;j<=1;j++){c(j*1.63,0,1.21);caseBox(o,j?0x5a6048:0xae7f4a)}
      }),
      tongue:workshop(-2.65,19.53,(o,c,n)=>{
        const k=yardTools(o,c),P=yardPaint,h=1.39+n*.57;
        k.pad(4.14,4.31);
        c();
        o.col(P.edge).cyl(0,0,0,1.51,.28,12).col(P.armor).cyl(0,.28,0,1.28,.46,12,1.04)
          .col(P.seal).cyl(0,.74,0,.88,.22,12).col(P.conduit).cyl(0,.96,0,.42,h-.87,10);
        for(let i=0;i<n;i++){
          c(0,.97+i*.57,0);
          o.col(i%2?P.edge:P.stripe).cyl(0,0,0,.71,.115,10);
          for(const s of both)for(const d of both)
            k.beam([.47*s,.97+i*.57,.47*d],[.47*s,1.54+i*.57,.47*d],.075,P.panel);
        }
        c(0,h,0);
        o.col(P.edge).cyl(0,0,0,.77,.18,10).box(0,.18,0,.74,.58,.67);
        c(0,h+.75,0,-.69,1.09,.81);dish(o);
        k.locker(-1.15,0,1.59,1.22,P.armor);
        k.rail(1,0,1.86,1.65);
      }),
      orders:workshop(2.08,19.61,(o,c,n)=>{
        const k=yardTools(o,c),P=yardPaint;
        k.pad(4.23,4.12);
        c(0,0,-.32);shed(o,3.5,0x59634f);
        for(let i=0;i<Math.min(n,4);i++){
          c(-1.32+i*.88,2.5,.58,0,.74);aerial(o,2.3+i*.64);
        }
        k.locker(-.98,0,1.51,1.35,0x81765e);
        c(.98,0,1.51,0,.82);caseBox(o,0xba6c36);
      }),
      bonds:workshop(7.19,19.5,(o,c,n)=>{
        const k=yardTools(o,c);
        k.pad(4.99,4.39);
        c(0,0,-.24);shed(o,4.37,0x9b9278);
        if(n===2){c(-.21,2.49,-.35,0,.67);iso(o,0x56604e)}
        k.rail(0,0,1.8,4.43,0,.65);
        for(let i=-1;i<=1;i++){c(i*1.46,0,1.4,0,.72);caseBox(o,i?0x726950:0x495046)}
      }),
      crate:workshop(-30.1,34.93,(o,c,n)=>{
        const k=yardTools(o,c),P=yardPaint;
        k.pad(6.11,4.11);
        // Mobile gantry with an overhead trolley and two lifting straps.
        for(const s of both){
          const x=s*2.52;
          c(x,0,0);o.col(P.edge).box(0,0,0,.5,.26,3.29)
            .col(P.stripe).box(0,3.85,0,.48,.53,.76);
          for(const a of both)k.beam([x,.24,a*1.48],[x,3.94,a*.12],.19,0xbf823a,.26);
        }
        c();o.col(P.edge).box(0,3.85,0,5.68,.1,.6)
          .col(P.stripe).box(0,3.94,0,5.57,.38,.36)
          .col(P.trim).box(0,4.32,0,5.72,.088,.65);
        k.hazard(0,3.96,.197,4.51,.32,9);
        c(.33,3.58,0);
        o.col(P.panel).box(0,0,0,1.26,.28,.85).col(P.edge).box(0,.78,0,.84,.26,.86);
        for(const a of both)k.beam([.33+a*.41,3.63,0],[.33+a*.66,2.83,0],.05,P.seal);
        c(.33,1.66,0,0,1.23);caseBox(o,0xb16a37);
        for(let i=0;i<n;i++){c(-1.48+i*1.48,0,1.29);caseBox(o,i%2?0x9a8b66:0x535a42)}
      })
    };
    const kiosk=(color,prop)=>(o,c)=>{
      const k=yardTools(o,c);k.pad(6.86,3.92);
      c(-1.26,0,-.36);shed(o,3.74,color);
      prop(o,c,k);
      for(let i=0;i<3;i++){c(-2.49+i*1.25,0,1.36,0,.79);caseBox(o,i===0?color:olive)}
      k.hazard(1.98,-.238,1.98,2.36,.2,6);
    };
    S.DAYS={
      harvest:kiosk(0x728263,(o,c)=>{for(let i=0;i<4;i++){c(1.4+i%2*1.15,0,-.83+Math.floor(i/2)*1.2,0,.94);barrel(o,i?0x90937d:0xc7bc9f)}}),
      payday:kiosk(0xb58042,(o,c)=>{for(let i=0;i<3;i++){c(1.86,i*.88,-.27,0,.91);caseBox(o,i%2?0x737968:0x94704a)}}),
      auction:kiosk(0xb45935,(o,c)=>{c(1.97,0,0,1.57,.6);iso(o,0xbd6332)}),
      inspection:kiosk(0x657378,(o,c)=>{c(1.94,0,0);aerial(o,4.51)}),
      audit:kiosk(0x536675,(o,c)=>{c(1.96,0,0);o.col(steel).cyl(0,0,0,.41,1.56);c(1.96,1.57,0,.44,.77,.84);dish(o)})
    };
    function site(model,n){
      const o=new Z();
      const base=Math.max(...[-1,0,1].flatMap(a=>[-1,0,1].map(b=>G.height(model.x+2*a,model.z+1.87*b))))+.14;
      model.make(o,(x=0,y=0,z=0,...angles)=>o.bone().mat().at(model.x+x,base+y,model.z+z,...angles),n);
      return o.done();
    }
    S.works=(id,n)=>site(S.WORKS[id],n);
    S.day=id=>site({...S.STALL,make:S.DAYS[id]});

    function laneDist(x,z){
      // Nearest point on the dispatch spline, without stair-stepped tire tracks.
      x=Math.abs(x);
      let t=F((x-3)/34,0,1);
      for(let i=0;i<3;i++){
        const p=G.road(1,t),dx=40.88-13.76*t,dz=3-24*t;
        t=F(t+((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz),0,1);
      }
      const p=G.road(1,t);
      return Math.hypot(x-p.x,z-p.z);
    }
    S.colAt=(x,z)=>{
      const broad=V(x*.111+31,z*.135,3),fine=St(x*.84,z*.91),dust=St(x*2.6,z*2.6);
      let c=et.mix(gt(0xae7955),gt(0xe8c899),at(.2,.76,broad));
      const field=at(20,9,Math.abs(z+3))*at(47,30,Math.abs(x));
      c=et.mix(c,gt(0xb29676),field*(.19+.51*at(.32,.63,fine)));
      const road=laneDist(x,z)+(dust-.5)*.13;
      const yard=Math.min(Math.hypot(x,z-26)-5.46,Math.hypot(Math.abs(x)-37,z-17)-4,Math.max(Math.abs(Math.abs(x)-49)-7.11,Math.abs(z)-8.74));
      c=et.mix(c,gt(0x987e64),at(1.17,-.48,yard+fine-.51));
      c=et.mix(c,gt(0xd4ad7d),at(3.52,2.96,road));
      c=et.mix(c,gt(0x635c55),at(3.03,2.76,road));
      c=et.mix(c,gt(0x6e7560),at(4.16,2.46,Math.abs(z-G.riverZ(x))+fine-.5));
      const lot=Math.max(Math.abs(x)-11.67,Math.abs(z-29.41)-5.93);
      const loop=Math.hypot(Math.abs(x)-30.7,z-20.8);
      c=et.mix(c,gt(0x6b625a),at(5.37,4.66,loop));
      c=et.mix(c,gt(0x5c5755),at(.56,-.54,lot));
      const tracks=at(.28,.06,Math.abs(Math.abs(road-1.55)-.74));
      return et.mul(c,(.79+fine*.21+dust*.19)*(1-.23*tracks*at(5,9,Math.abs(x))*at(30.72,27.3,Math.abs(x))));
    };
    S.paint = (l, c) => {
        const s = new Uint8Array(l * c * 4);
        for (let x = 0; x < c; x++)
          for (let M = 0; M < l; M++) {
            const $ = S.colAt((((M + 0.5) / l) * 2 - 1) * G.HX, (((x + 0.5) / c) * 2 - 1) * G.HZ),
              g = (x * l + M) * 4;
            for (let h = 0; h < 3; h++) s[g + h] = Math.pow(F($[h], 0, 1), 1 / 2.2) * 255;
            s[g + 3] = 255;
          }
        return s;
      };
      S.scenery = () => {
        const l = new Z(),
          c = ct(42),
          s = ct(91),
          x = G.height,
          M = 1;
        l.bone(W.TERRAIN);
        for (let U = -G.HZ; U < G.HZ; U += M)
          for (let q = -G.HX; q < G.HX; q += M) {
            const dt = (Xt, Yt) => [Xt, x(Xt, Yt), Yt],
              bt = dt(q, U),
              Tt = dt(q + M, U),
              Ft = dt(q + M, U + M),
              Lt = dt(q, U + M),
              It = et.mul([1, 1, 1], c.range(0.94, 1.06)),
              Rt = et.mul([1, 1, 1], c.range(0.94, 1.06));
            l.tri(bt, Lt, Ft, [It, It, It]).tri(bt, Ft, Tt, [Rt, Rt, Rt]);
          }
        l.bone();
        l.bone(W.WATER);
        for (let U = -G.HX; U < G.HX; U++)
          for (let q = -12; q < 12; q++) {
            const dt = (Rt, Xt) => [U + Rt, G.WATER_Y, G.riverZ(U + Rt) + (q + Xt) * 0.35],
              bt = (Rt) => [F(G.WATER_Y - x(Rt[0], Rt[2]) + 0.5, 0, 2), 0, 0],
              Tt = dt(0, 1),
              Ft = dt(1, 1),
              Lt = dt(1, 0),
              It = dt(0, 0);
            l.tri(Tt, Ft, Lt, [bt(Tt), bt(Ft), bt(Lt)]).tri(Tt, Lt, It, [bt(Tt), bt(Lt), bt(It)]);
          }
        l.bone();
      const o=l, rnd=c, H=G.height;
      // Beyond the painted valley use broader facets, grading into distant mesas.
      function bed(X,Z){
        let dx=Math.max(0,Math.abs(X)-G.HX),dz=Math.max(0,Math.abs(Z)-G.HZ);
        const edge=Math.max(dx,dz);
        const y=H(X,Z), m=at(0,14,edge);
        return [X,_t(y,-4.2+at(8,37,edge)*(V(.04*X,.052*Z)-.2)*5,m),Z];
      }
      function rim(X,Z,X1,Z1,step){
        for(let xx=X;xx<X1;xx+=step)for(let zz=Z;zz<Z1;zz+=step){
          const r=Math.min(X1,xx+step),b=Math.min(Z1,zz+step);
          o.bone(W.TERRAIN).col(et.mul([1,1,1],rnd.range(.96,1.04))).quad(bed(xx,b),bed(r,b),bed(r,zz),bed(xx,zz));
        }
      }
      rim(-62,-53,62,-38,1);rim(-62,38,62,53,1);
      rim(-76,-53,-62,53,1);rim(62,-53,76,53,1);
      rim(-76,-221,76,-53,4);rim(-76,53,76,221,4);rim(-240,-221,-76,221,4);rim(76,-221,240,221,4);
      o.bone();
      // Stratified cliffs: wind-eroded lips project beyond darker seams.
      const geology=ct(75764);
      function mesa(X,Z,radius,height){
        const r=geology,b=bed(X,Z)[1],sides=r.int(5)+15,tilt=r.range(-.091,.091);
        const angles=Array.from({length:sides},(_,i)=>{
          const a=(i+r.range(-.32,.32))*6.283/sides;
          return [Math.sin(a),Math.cos(a),r.range(.83,1.21),r.range(-.056,.056)+tilt*Math.sin(a),r.range(.0,.07)];
        });
        const ring=(k,h)=>angles.map(([x,z,f,skew,lip])=>{
          const width=(k+lip*.25+r.range(-.039,.039))*radius*f;
          return [X+x*width,b+height*(h+skew+r.range(-.014,.014)),Z+z*width*.78];
        });
        o.bone(18);
        let edge=ring(1.37,-.41);
        const tint=r.range(.87,1.13);
        for(const [k,f,col] of [[1.1,.098,0xac815e],[.91,.28,0xbe956f],[.81,.34,0xb58f6a],[.815,.394,0x93684e],[.76,.46,0xac805b],[.7,.62,0xb38059],[.653,.67,0xcc9b6e],[.63,.71,0x94664b],[.65,.77,0x976747],[.57,.95,0xb1805d],[.51,1,0xd6ad83]]){
          const next=ring(k,f);
          for(let j=0;j<sides;j++){
            const n=(j+1)%sides;
            o.col(et.mul(gt(col),tint*r.range(.89,1.09))).quad(edge[j],edge[n],next[n],next[j]);
          }
          edge=next;
        }
        for(let i=0;i<sides;i++)o.col(0xc39976).tri(edge[i],edge[(i+1)%sides],[X,b+height*1.02,Z]);
        o.bone();
      }
      for(let i=-9;i<=9;i++){
        mesa(i*16+rnd.range(-4,4),rnd.range(-91,-68),rnd.range(11,23),rnd.range(12,33));
        mesa(i*12+rnd.range(-5,5),rnd.range(-58,-48),rnd.range(6,13),rnd.range(6,16));
      }
      for(const d of both)for(let i=-4;i<=5;i++)mesa(d*rnd.range(70,85),i*13,rnd.range(7,17),rnd.range(4,18));
      for(const [x,z,r,h] of [[-47,-36,7,7],[-39,-37,4,5],[-14,-39,5,6],[24,-39,7,5],[39,-36,4,6],[46,-38,6,9],[52,-36,3,4],[-54,27,6,4],[-49,29,3,3],[55,28,7,4],[28,37,3,2],[-38,32,3,3]])mesa(x,z,r,h);
      function rock(X,Z,size){
        const y=H(X,Z);
        o.bone(18).at(X,y-.15*size,Z,rnd()*6.28,size).col(rnd.pick([0xb59070,0xc7946b,0x906d55,0x987c69,0xd4af88]))
          .lathe(0,0,0,[[.7,-.2],[.62,.24],[.29,.53],[0,.59]],6,.33,rnd);
      }
      // Layered, jointed date palm fronds with lighter folded upper surfaces.
      function palm(X,Z,k){
        const y=H(X,Z);
        o.at(X,y-.31,Z,rnd()*6.28,k,0,rnd.range(-.18,.18)).bone().col(0x6c503a).cyl(0,0,0,.237,4.62,7,.112);
        for(let j=0;j<14;j++)o.col(j%3?0x916947:0x7d593d).lathe(0,.32+j*.293,0,[[.2-j*.004,0],[.264-j*.007,.208],[.15-j*.003,.27]],6,.13,geology);
        o.col(0x765732).cyl(0,4.17,0,.18,.42,7,.5).bone(W.WIND,y+3*k,0,.49);
        for(let i=0;i<11;i++){
          const t=i*2.399,dx=Math.sin(t),dz=Math.cos(t),scale=rnd.range(.82,1.17),arching=i/12;
          const P=(r,w,h)=>[(dx*r+dz*w)*scale,4.4+h+arching*r*1.04,(dz*r-dx*w)*scale];
          const tone=gt(i<3?0x797038:rnd.pick([0x687833,0x8a9842,0x53682c,0x617a38]));
          for(const a of both){
            const leaf=(x,t=0)=>P(x,t, .57*x-.548*x*x);
            for(let l=0;l<6;l++){
              const A=leaf(l*.332),B=leaf((l+1)*.332),C=leaf(.11+l*.332,.08*a);
              const size=.19+.221*Math.sin(l*.68);
              const D=leaf(l*.332+.58,size*a);
              D[1]-=.22;
              o.col(et.mul(tone,(.74+l*.076)*(a>0?1:.87))).tri(A,B,C).tri(C,B,A).tri(A,C,D).tri(D,C,A).tri(B,C,D).tri(D,C,B);
            }
          }
        }
        o.bone().at();
      }
      for(const [a,b,n] of [[-51,-21,5],[-28,-21,4],[7,-23,3],[32,-21,4],[52,-23,3],[-48,17,3],[47,16,2],[-31,29,2],[37,28,3],[-22,39,2],[55,24,1]]){
        for(let k=0;k<n;k++)palm(a+(k-n*.5)*2.52,b+rnd.range(-1.3,1.51),rnd.range(.65,1.25));
      }
      function clear(X,Z){
        return G.roadDist(X,Z)<4.11 || Math.hypot(Math.abs(X)-30.7,Z-20.8)<5.96 || Math.hypot(Math.abs(X)-52,Z+15)<5.61 || Math.abs(Z-G.riverZ(X))<3 || (Math.abs(X)>40&&Math.abs(X)<57&&Math.abs(Z)<10) ||
          (Math.abs(X)<25&&Z>15&&Z<37.94) || (Math.abs(X)<34&&Math.abs(X)>25&&Z>28&&Z<38) || Math.hypot(Math.abs(X)-39,Z-17)<6.4;
      }
      for(let i=0;i<213;i++){
        const X=rnd.range(-59,59),Z=rnd.range(-34,36);
        if(clear(X,Z))continue;
        const size=(Z>-19&&Z<13&&Math.abs(X)<55)?.43:rnd.range(.5,1.84);
        rock(X,Z,size);
        for(let t=0;t<2;t++)rock(X+rnd.range(-.8,.8)*size,Z+rnd.range(-.8,.8)*size,size*rnd.range(.24,.51));
      }
      for(let i=0;i<990;i++){
        const X=rnd.range(-61,61),Z=rnd.range(-37,37);
        if(clear(X,Z)||V(X*.098,Z*.15,2)<.39)continue;
        const y=H(X,Z),k=rnd.range(.45,1.2)*(Z>-19&&Z<14?.54:1.07);
        o.at(X,y-.07,Z,rnd()*6,k).bone(W.WIND,y,0,.56);
        const top=gt(rnd.pick([0x9b9e56,0xbcb16d,0xc6a457,0xcabe91,0x7f9147])),base=et.mul(top,.32);
        for(let j=0;j<7;j++){
          const a=j*.9,dx=Math.cos(a),dz=Math.sin(a),v=rnd.range(.12,.45);
          const A=[dz*.11,0,-dx*.11],B=[-dz*.11,0,dx*.11],C=[dx*v,rnd.range(.29,.75),dz*v];
          o.tri(A,B,C,[base,base,top]).tri(B,A,C,[base,base,top]);
        }
      }
      // Gravel, scree and desert scrub around outcrops, stream and the back of the yard.
      for(let i=0;i<485;i++){
        const X=geology.range(-57,57),Z=i<195?geology.range(-36,-31):i<386?geology.range(37.52,43.8):G.riverZ(X)+geology.range(2.45,3.3);
        const k=geology.range(.18,1.39),Y=bed(X,Z)[1];
        o.bone(18).at(X,Y-k*.24,Z,geology()*4,k).col(geology.pick([0x85634c,0xb29373,0xb29980,0xa27c60])).lathe(0,0,0,[[.57,-.27],[.69,.19],[.5,.47],[0,.65]],6,.33,geology);
        if(i%3===0)for(let j=0;j<9;j++){
          const a=geology()*6.284,dt=Math.sin(a),ds=Math.cos(a);
          o.at(X+.83,Y-.064,Z,0,.84).bone(W.WIND,Y,0,.67).col(geology.pick([0x867f46,0x71653a,0xbdac6c]));
          const A=[ds*.072,0,-dt*.072],B=[-ds*.072,0,dt*.072],C=[dt*.48,geology.range(.25,.875),ds*.48];
          o.tri(A,B,C).tri(B,A,C);
        }
      }
      // Burnt-out hulls and blackened blast depressions around the old crossing.
      o.at().bone();
      const erosion=ct(229),soot=gt(0x312c26);
      for(let k=0;k<21;k++){
        const X=rnd.range(-37,37),Z=rnd.range(-18,12),scale=rnd.range(.51,1.61);
        const center=[X,H(X,Z)+.052,Z],ring=[];
        for(let j=0;j<13;j++){
          const a=(j+erosion.range(-.22,.22))*Math.PI*2/13, rad=scale*erosion.range(.81,1.19);
          const P=(v,h)=>{const xx=X+Math.cos(a)*v*rad,zz=Z+Math.sin(a)*v*rad*.89;return [xx,H(xx,zz)+h,zz];};
          ring.push({rim:P(.65,erosion.range(.14,.27)),edge:P(1.45,0),burnt:et.mul(gt(0x8c6752),erosion.range(.56,1.14)),dry:et.mul(gt(0xc29c70),erosion.range(.72,1.3))});
        }
        for(let j=0;j<13;j++){
          const A=ring[j],B=ring[(j+1)%13];
          if(j%2===0){
            const i=geology.range(.78,1.24),x=X+(A.rim[0]-X)*i,z=Z+(A.rim[2]-Z)*i;
            o.at(x,H(x,z)+.11,z,geology()*3,scale*geology.range(.08,.26)).col(geology.pick([0x7d5f4e,0x624e3c,0x87684f])).lathe(0,0,0,[[.84,0],[.7,.42],[.1,.61],[0,.62]],5,.48,geology);
            o.at();
          }
          o.tri(center,B.rim,A.rim,[soot,B.burnt,A.burnt])
           .tri(A.rim,B.rim,B.edge,[A.burnt,B.burnt,B.dry])
           .tri(A.rim,B.edge,A.edge,[A.burnt,B.dry,A.dry]);
        }
      }
      for(const i of [0,1]){
        const X=G.CAMP[i].x,Z=G.CAMP[i].z,d=i?1:-1,team=teamPaint[i];
        o.at(X+d*5.26,H(X+d*5.26,Z)-.18,Z,-d*1.44,.91);iso(o,i?0x465d68:0x825840);
        o.at(X+d*5.23,H(X+d*5.26,Z)+2.07,Z,-d*1.44,.92);shed(o,4.92,0xc4b692);
        o.col(team).box(0,.626,0,4.939,.374,2.66);
        o.at(X+d*5.26,H(X+d*5.26,Z)+4.378,Z-.64,.3,.695,.87);dish(o);
        o.at(X+d*5.53,H(X+d*5.26,Z)+4.38,Z-1.7);aerial(o,2.72);
        for(const e of both){
          o.at(X+d*3.88,H(X+d*3.88,Z)+.12,Z+e*2.83);
          o.col(tar).cyl(0,0,0,.102,2.16,8);lamp(o,0,2.12,0,.26,.24,.26,team);
        }
        o.at(X+d*2.4,H(X+d*2.4,Z-2.6),Z-2.6,0,.77);barrel(o,0x774031);
        for(let j=0;j<4;j++){o.at(X+d*(1.72+j*1.52),H(X+d*(1.72+j*1.52),Z+4.35),Z+4.35,.08);caseBox(o,j===1?team:olive);}
        for(let j=0;j<3;j++){o.at(X+d*(1.06+j*1.08),H(X+d*(1.06+j*1.08),Z+5.63),Z+5.63);barrel(o,j?steel:team);}
        // Landing pad beyond the base.
        const padX=52*d,padZ=-15;
        o.at(padX,H(padX,padZ)+.26,padZ).col(0x454942).cyl(0,-1,0,5.48,1,32)
          .col(0x7d7563).lathe(0,.015,0,[[5.37,0],[4.78,0]],48)
          .col(0x585b52).cyl(0,0,0,4.65,.012,40)
          .col(ivory).lathe(0,.02,0,[[4.39,0],[4.04,0]],32)
          .box(-1.42,.022,0,.74,.033,4.43).box(1.42,.022,0,.74,.033,4.43).box(0,.022,0,2.26,.033,.68);
        for(let j=-3;j<=3;j++){
          const len=Math.sqrt(4.6*4.6-j*j*1.27*1.27)*2;
          o.col(0x363a38).box(j*1.27,.013,0,.037,.012,len).box(0,.015,j*1.27,len,.012,.037);
        }
        for(let j=0;j<28;j++){
          const a=j*Math.PI/14;
          o.at(padX+5.03*Math.sin(a),H(padX,padZ)+.29,padZ+5.03*Math.cos(a),a).col(j%7?0xb8a57b:0xf3ad41).box(0,0,0,.7,.014,.239);
        }
        o.at(padX,H(padX,padZ)+.26,padZ);
        for(let j=0;j<8;j++)lamp(o,4.65*Math.cos(j*.785),.03,4.65*Math.sin(j*.785),.24,.17,.24,team);
      }
      // Forward logistics depot. Keep the loading lane open for dispatches.
      {
        const P=yardPaint, asphalt=0x4e4c48, paint=0xe2d7b6, amber=0xe5a444;
        const bays=[-9.3,-6.2,-3.1,0,3.1,6.2,9.3];
        const mark=(x,z,w,d,color=paint,y=.028,angle=0)=>{
          o.bone().mat().at(x,H(x,z)+y,z,angle).col(color)
            .quad([-w*.5,0,d*.5],[w*.5,0,d*.5],[w*.5,0,-d*.5],[-w*.5,0,-d*.5]);
        };
        // Painted bay numbers. Match the fleet slot order as it expands from
        // the center toward the outside. Each stroke is an individual stencil.
        const masks=[6,91,79,102,109,125,7];
        function stencil(x,z,n){
          const bits=masks[n-1];
          for(const [j,u,v] of [[0,0,-.49],[1,.29,-.25],[2,.29,.25],[3,0,.49],[4,-.29,.25],[5,-.29,-.25],[6,0,0]]){
            if(bits&(1<<j))mark(x+(n===1?-.29:0)+u,z+v,u?.116:.52,u?.4:.115,paint,.047);
          }
        }
        const ink=ct(151);
        for(let j=0;j<7;j++){
          const X=bays[j],number=[6,4,2,1,3,5,7][j];
          // Asphalt patches, seams and paired tire marks stay below the
          // clearance envelope, even on the tightest reverse turns.
          mark(X,32.58,3.02,4.84,j%2?0x514e49:asphalt,.013);
          for(const s of both){
            mark(X+s*.677,32.32,.24,4.24,0x433f3b,.022);
            for(let i=0;i<8;i++)mark(X+s*.677+ink.range(-.06,.06),30.47+.51*i,.16,.11,0x393836,.029,-s*.26);
            mark(X+s*1.185,30.34,.55,.145,paint,.043);
            mark(X+s*1.185,34.75,.55,.14,paint,.043);
            mark(X+s*1.15,33.92,.14,.59,amber,.042);
          }
          stencil(X,32.21,number);
          mark(X,34.61,1.81,.18,amber,.045);
          // Low black-and-amber concrete wheel stops, behind all rear bumpers.
          o.at(X,H(X,35.22)-.06,35.22);
          o.col(P.seal).box(0,0,0,2.08,.23,.31,.91,.67);
          for(let i=-2;i<=2;i++)o.col(i%2?P.edge:P.stripe).box(i*.366,.222,0,.36,.036,.222);
        }
        for(let i=0;i<=7;i++){
          const x=(i-3.5)*3.1;
          for(let j=0;j<6;j++)mark(x,30.68+j*.747,.118,.732,paint,.045);
          mark(x,30.4,.18,.39,amber,.051);
        }
        // Weathered stop line, raised-dot guides, and opposing direction
        // arrows on the two junction lanes. No solid objects on the apron.
        for(let i=-8;i<=8;i++)mark(i*1.28,29.85,1.12,.085,0xbb9660,.037);
        for(const d of both){
          for(let j=0;j<10;j++){
            const t=.119+j*.071,p=G.road(d>0?1:0,t),angle=d*Math.atan2(24*t-3,40.88-13.76*t);
            mark(p.x,p.z,1.24,.111,paint,.055,angle);
          }
          for(const z of [24.62,27.69]){
            const sign=(z<26?-1:1)*d,X=7.51*d;
            mark(X,z,1.42,.136,0xc8be9f,.052);
            for(const s of both)mark(X+sign*.46,z+s*.164,.752,.15,0xc8be9f,.053,sign*s*.55);
          }
          for(let j=0;j<7;j++)mark(d*(11.44+j*.097),31.67+j*.461,.93,.106,0xd49a4a,.043,d*.61);
        }
        // Two functional sides to the compound: vehicle service to the west
        // and an elevated dispatch office facing the loading line to the east.
        for(const side of both){
          const X=15.11*side,Z=33.17,Y=H(X,Z)+.125;
          const c=(x=0,y=0,z=0,...args)=>o.bone().mat().at(X+x,Y+y,Z+z,...args);
          const kit=yardTools(o,c);
          kit.pad(5.59,6.92);
          const outer=side*1.39, inner=-side*1.28;
          c(outer,.091,0,Math.PI*.5,.989);
          iso(o,side<0?0xb66030:0x6c7256);
          if(side<0){
            // An open service tent with a fabric canopy, steel storage rack,
            // spares, roll-up shade and a hoist on the container roof.
            kit.canopy(inner,-.38,2.42,5.3,2.53,0x9b8967);
            c(inner,0,-2.93);
            o.col(P.panel).box(0,.11,0,2.32,2.42,.1);
            kit.locker(inner,0,-2.57,1.99,0x99603e);
            kit.reel(inner-.45,.56,1.22,.535);
            c(inner+.49,.04,1.59,0,.81);barrel(o,0x837260);
            c(inner,2.39,2.34);
            o.col(P.conduit).box(0,0,0,2.32,.29,.175);
            kit.hazard(inner,2.415,2.451,2.32,.244,6);
            for(let i=0;i<3;i++){
              c(outer,2.568,-2.02+i*1.25,.021*i,.96);caseBox(o,i===2?0x66694e:0x856d48);
            }
            // Tubular hoist, inclined jib, two pulley lines, and lifting hook.
            c(outer,2.53,2.01);
            o.col(P.edge).cyl(0,0,0,.557,.21,10).col(P.stripe).cyl(0,.2,0,.327,1.06);
            kit.beam([outer,3.56,2.01],[outer+1.74,4.67,2.01],.23,0xbf8038,.29);
            kit.beam([outer,3.18,2.01],[outer+1.23,4.24,2.01],.105,P.edge);
            for(const d of both)kit.beam([outer+1.68,4.68,2.01+d*.077],[outer+1.68,3.31,2.01+d*.077],.032,P.seal);
            c(outer+1.68,3.21,2.01);o.col(P.seal).box(0,0,0,.21,.21,.24);
          }else{
            c(inner,0,0,-Math.PI*.5,.95);shed(o,5.81,0x6d7269);
            c(outer,2.57,0,Math.PI*.5,.938);iso(o,0xb06438);
            // Observation cabin on the loading side. The viewports are
            // recessed behind dark frames, with a metal sun visor above.
            c(inner,2.39,1.02);
            o.col(P.edge).box(0,0,0,2.51,.18,3.14)
              .col(0xafa58b).box(0,.18,0,2.34,.82,2.96)
              .col(P.seal).box(0,1,0,2.39,.988,2.99)
              .col(P.blue).mat(.079,.39).box(0,1.087,0,2.425,.798,3.018,.954,.955)
              .mat(0,.21).col(P.edge).box(0,1.982,0,2.59,.156,3.26)
              .col(P.fabric).box(0,2.138,0,2.61,.135,3.27,.916,.923);
            for(const u of both){
              o.col(P.edge).box(.52*u,1.029,1.502,.092,.95,.099)
                .box(-1.182,1.029,.54*u,.099,.95,.107);
              for(const v of both)o.box(1.17*u,.164,1.481*v,.107,1.826,.111);
              lamp(o,u*.94,1.974,1.661,.24,.099,.086,0xfdd196);
            }
            o.col(P.stripe).box(0,.665,0,2.356,.162,2.975);
            kit.cooler(inner,4.67,1.46,1.77,1.26);
            c(inner,2.41,-1.76);
            o.col(P.edge).cyl(0,0,0,.42,.33,10).col(P.conduit).cyl(0,.33,0,.21,.42);
            c(inner,3.19,-1.76,-.69,.672,.93);dish(o);
            c(outer+.44,4.98,-1.88,0,.84);aerial(o,3.59);
            kit.rail(outer,4.995,2.65,1.95,0,.56);
            kit.cooler(outer,4.997,.87,1.5,1.21);
          }
          // Rear service shelves, strapped loads and fuel cans.
          for(let i=0;i<3;i++){
            c(inner+(i-1)*.78,0,2.977,0,.654);
            barrel(o,[0x596055,0xae6330,0x766a5b][i]);
          }
          kit.hazard(outer,.36,3.08,1.94,.28,5);
          for(const s of both){
            c(outer+s*.958,0,3.124);
            o.col(P.edge).cyl(0,0,0,.095,.91,8);
            o.col(P.stripe).cyl(0,.62,0,.107,.214,8);
          }
          // Clear the truck envelope by keeping the footing outside x=11.5.
          const post=side*11.86,Yp=H(post,30.55);
          o.at(post,Yp,30.55).mat().col(P.edge).box(0,-.12,0,.49,.37,.48,.83)
            .col(P.conduit).cyl(0,.19,0,.111,4.88,8,.081)
            .col(P.seal).box(0,.27,0,.277,.8,.281)
            .col(P.stripe).box(0,.46,0,.286,.42,.289)
            .col(P.panel).box(0,4.71,0,1.74,.119,.204);
          for(const s of both){
            o.at(post+s*.458,Yp+4.88,30.55,-side*.35,1,.57);
            o.col(P.edge).box(0,0,0,.795,.46,.29)
              .col(P.conduit).box(0,.035,.142,.736,.395,.072);
            lamp(o,0,.079,.191,.62,.296,.065,0xc9deeb);
          }
          o.at(post,Yp+5.12,30.55);
          o.col(P.seal).cyl(0,0,0,.149,.081,8);
          lamp(o,0,.081,0,.188,.181,.188,0xff972b);
        }
        // A low curb at the rear keeps parked vehicles visible at grazing angles.
        for(let i=-4;i<=4;i++){
          const x=i*2.46,y=H(x,35.95);
          o.at(x,y,35.95).mat().col(0x888477).box(0,-.43,0,2.391,.71,.48,.968,.617)
            .col(P.edge).box(0,.27,0,2.297,.09,.295);
          for(const s of both)o.col(P.stripe).box(.85*s,.275,0,.277,.103,.306);
        }
        o.at().bone().mat();
      }
      o.at().bone();
      for(const [X,Z,r,h] of [[-36,49,10,7],[-29,45,6,4],[21,47,8,5],[14,47,4,3],[37,51,13,9],[2,54,12,9],[-12,58,14,11],[-41,66,17,12],[31,64,12,12]])mesa(X,Z,r,h);
      for(const d of both){
        palm(d*20,40,.9);palm(d*21.6,41,1.23);
      }
      return o.done();
    };

}
 // Local +Z is the flight direction. The plume stretches independently of the fuselage.
 S.round=(kind)=>{
   const o=new Z(),motor=kind!==0,air=kind===2;
   o.bone(19).at(0,0,0,0,1,Math.PI*.5);
   if(motor){
     o.col(air?0xb7c2bb:0x777d5a).mat(0,.28)
       .lathe(0,0,0,[[0,-1.21],[.154,-1.21],[.178,-1.12],[.178,.82],[.166,.92],[.106,1.18],[.023,1.39],[0,1.4]],14);
     o.col(0x373c34).cyl(0,-1.22,0,.142,.125,14,.189)
      .col(0x333334).cyl(0,.83,0,.178,.074,14,.173)
      .col(air?0x363d42:0xe4dcc1).lathe(0,0,0,[[.174,.9],[.13,1.13],[.091,1.26],[.028,1.391],[0,1.4]],14);
     o.col(0xf6ad29).cyl(0,.57,0,.184,.098,14).col(0xffffff,1).cyl(0,-.68,0,.181,.264,14);
     o.col(0x2f3538).cyl(0,-.43,0,.183,.061,14);
     for(let j=0;j<4;j++){
       // Roll around the flight axis so each fin stays at the tail.
       o.at(0,0,0,0,1,0,Math.PI/2*j+Math.PI/4);
       const fin=(a,b,c,d,col)=>{
         const points=[[.127,a],[.127,b],[d,c],[d,a-.058]];
         const P=(k,y)=>[points[k][0],y,points[k][1]];
         o.col(col);
         for(const dir of [1,-1]){
           const y=.018*dir;
           const quad=[0,1,2,3].map(i=>P(i,y));
           o.quad(...(dir>0?quad:quad.reverse()));
         }
         for(let j=0;j<4;j++)o.quad(P(j,.018),P(j,-.018),P((j+1)%4,-.018),P((j+1)%4,.018));
       };
       fin(-1.116,-.54,-.962,air?.481:.404,0x414b43);
       if(air)fin(.103,.591,.226,.34,0x6b756e);
       o.col(0xd8d6c8).box(.178,-.019,-.113,.025,.038,.494);
     }
     o.at(0,0,-1.22,0,1,-Math.PI/2).bone(20)
       .col(air?0xaddbff:0xffbe58).mat(4.3,.02).lathe(0,0,0,[[0,0],[.12,0],[.132,.22],[.061,.75],[0,1.44]],10)
       .col(0xffefc4).mat(6.6,.02).cyl(0,.001,0,.132,.267,10,.143);
   }else{
     o.col(0x515938).mat(0,.23).lathe(0,0,0,[[0,-.55],[.079,-.55],[.098,-.26],[.182,-.12],[.19,.12],[.146,.314],[.066,.481],[0,.53]],12);
     o.col(0xe3b149).cyl(0,.12,0,.192,.079,12,.178).col(0x292c23).cyl(0,.425,0,.111,.112,12,.057);
     for(let i=0;i<3;i++)o.at(0,0,0,0,1,0,i*Math.PI/3).col(0x5c6251).box(0,-.017,-.491,.476,.035,.22);
   }
   return o.done();
 };
 S.tracer=()=>new Z().bone(17).col(0xffcf77,1).mat(3).box(0,-.5,0,1,1,1).done();
 (ut.Models = S),
      (ut.BONE = W),
      (ut.hex = gt);
  })((globalThis.WG = globalThis.WG || {}));
