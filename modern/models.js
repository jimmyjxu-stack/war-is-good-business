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
        SHUTTER: 29,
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
    // Armored replenishment rack above the ammunition pallets, below the mast.
    function magazine(o,dir,team){
      const x=-1.58,z=-5.58*dir;
      o.at(x,.92,z).col(tar).box(0,0,0,4.26,.17,2.05)
        .col(team).box(0,.17,0,4.22,.24,2);
      for(let i=-1;i<=1;i++){
        o.at(x+1.39*i,1.33,z).col(olive).box(0,0,0,1.31,.86,1.83)
          .col(0x969569).box(0,.86,0,1.34,.15,1.89)
          .col(0xeab94f).box(0,1.01,-.55,.57,.025,.24);
        for(const k of both)o.col(tar).box(k*.435,.015,0,.104,1.01,1.95)
          .col(zinc).box(0,.39,k*.924,.4,.16,.066);
      }
    }
    // Use the same tilted local frame as baseEmitter. All three installations
    // ride their supporting structure's collapse transform.
    function mount(o,dir,team,key){
      const {x,y,z,tilt,reach}=ut.baseMounts[key],h=key==='patriot'?2.505:2.85;
      if(key==='dome')for(const d of both)
        o.at(x-.33,h-.57,z*dir+d*.74,0,1,0,.69).col(steel).box(0,-.77,0,.135,1.54,.15);
      o.at(x,h,z*dir).mat(0,.25).col(tar).box(0,0,0,1.78,.16,2.12)
        .col(team).box(0,.16,0,1.66,.19,2.09);
      if(key==='laser'){
        // Directed-energy turret with a gimballed sapphire lens and cooling fins.
        o.col(steel).cyl(0,.35,0,.83,.5,12,.67).col(tar).cyl(0,.85,0,.7,.23,12);
        for(const d of both)o.col(0xc7c6ac).box(-.09,1.08,d*.672,.94,1.37,.18,.7);
        o.at(x,y,z*dir,0,1,0,-tilt).col(0x9ea99d).box(0,-.94,0,1.13,1.3,1.13,.87)
          .col(tar).cyl(0,.36,0,.535,.31,12)
          .col(zinc).cyl(0,.67,0,.47,.09,12)
          .col(0x106477).cyl(0,.76,0,.383,.055,12)
          .col(0x52eaf2).mat(.7).cyl(0,.815,0,.247,reach-.815,12);
        for(let i=0;i<4;i++)o.mat().col(tar).box(0,-.88+i*.165,0,1.19,.078,1.19);
        return;
      }
      const patriot=key==='patriot',coat=patriot?0x68734d:0xcaa575;
      // Load-bearing side cheeks clear the center of the launcher as it elevates.
      for(const d of both)o.col(steel).box(0,.35,d*1.035,1.55,y-h-.08,.135,.44)
        .col(tar).box(0,y-h-.19,d*1.103,.45,.42,.19);
      o.at(x,y,z*dir,0,1,0,-tilt);
      if(patriot){
        // Four long square Patriot canisters with paired collars and recessed caps.
        for(const a of both)for(const b of both){
          const i=a*.46,j=b*.46;
          o.col(coat).box(i,-reach,j,.878,2*reach-.09,.878);
          for(const r of [-1.84,-.74,.95,2.17])o.col(tar).box(i,r,j,.912,.094,.912);
          o.col(0x343c33).box(i,reach-.09,j,.782,.09,.782)
            .col(0xdbc78f).box(i-.28,reach,j,.061,.01,.65)
            .col(steel).cyl(i,reach,j,.107,.013,8);
        }
      }else{
        // A shorter twenty-cell interceptor pod. Rings sit proud of the face.
        o.col(coat).box(0,-reach,0,1.61,reach*2-.14,1.98)
          .col(0x534938).box(0,reach-.14,0,1.63,.065,2);
        for(const r of [-1.44,-.68,.71,1.24])o.col(0x817055).box(0,r,0,1.67,.087,2.04);
        for(let a=-1.5;a<=1.5;a++)for(let b=-2;b<=2;b++)
          o.col(sand).cyl(a*.38,reach-.075,b*.38,.179,.063,8)
            .col(tar).cyl(a*.38,reach-.012,b*.38,.137,.012,8);
      }
      o.mat();
    }
    S.castle=(side,base={})=>{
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
        if(i===1&&j===(side?9:2)&&base.dome>0)mount(o,orient,team,'dome');
        if(i===1&&j===(side?2:9)&&base.laser>0)mount(o,orient,team,'laser');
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
      if(base.patriot>0)mount(o,orient,team,'patriot');
      for(let j=0;j<3;j++){chunk(-3+j*1.42,-5.58*orient);caseBox(o);}
      if(base.ciws>0)magazine(o,orient,team);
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

    // The incoming service road runs beside the numbered bays, leaving the
    // two dispatch circuits free. Terrain and road share one grade beyond HZ.
    const serviceX=z=>G.SERVICE_X+6*at(53,79,z);
    const serviceY=z=>.18-F((z-53)/24,0,1)*4.38;
    // The mouth and the plume share a single attachment point.
    S.flues=[0,1].map(i=>({x:-8.83+i*1.79,y:.26+10.51-i*1.84+.16,z:42.8+2.66}));
    function factory(o) {
      const floor=.26, P=yardPaint, trim=0x465053, rust=0x9e5732, wall=0xb0a38a;
      const c=(x=0,y=0,z=0,...r)=>o.bone().mat().at(x,floor+y,z+42.8,...r);
      const kit=yardTools(o,c);
      c();
      o.col(0x817a6d).box(0,-.65,0,21.7,.65,9.9)
        .col(0x645c52).box(0,0,0,19.6,1.18,7.46)
        .col(wall).box(0,1.18,0,19.52,2.02,7.36)
        .col(rust).box(0,2.68,0,19.68,.45,7.54)
        .col(trim).box(0,3.11,0,19.87,.21,7.68);
      // Three north-light roof spans, with glazed clerestories facing
      // the camera. Closed triangular ends survive rotation either way.
      for(let j=0;j<3;j++){
        const z=-3.72+j*2.51,back=z+2.45, rise=.59+j*.31;
        const panel=(x,y,lip=0)=>[x,3.32+rise*y+lip,z+(back-z)*y];
        o.col(j%2?0x667271:0x737e7a).quad(panel(-9.84,1),panel(9.84,1),panel(9.84,0),panel(-9.84,0));
        for(let i=0;i<19;i++){
          const x=-9.68+i*1.07;
          o.col(0x49585c).quad(panel(x,1,.018),panel(x+.06,1,.018),panel(x+.06,0,.018),panel(x,0,.018));
        }
        o.col(trim).box(0,3.3,back,19.72,rise,.14)
          .col(0x486677).mat(.13,.42).box(0,3.42,back+.063,19.42,rise-.22,.058)
          .mat().col(0xb5b2a1).box(0,3.29+rise,back,19.81,.093,.22);
        for(let i=-6;i<=6;i++)o.col(trim).box(i*1.42,3.37,back+.09,.095,rise-.07,.09);
        for(const sign of both){
          const x=sign*9.84;
          o.col(wall).tri(panel(x,0),sign>0?panel(x,1):[x,3.32,back],sign>0?[x,3.32,back]:panel(x,1));
        }
      }
      // Ventilation plant sits on rubber isolators over the right trusses.
      c(6.99,3.33,1.16);
      o.col(P.seal).box(0,0,0,4.72,1.21,2.48)
        .col(0x9e9b86).box(0,1.19,0,4.83,.28,2.59);
      for(const d of both){
        const x=6.99+d*1.145;
        c(x,4.78,1.16);
        o.col(0x5c6666).cyl(0,0,0,1.014,.156,12)
          .col(0x233235).cyl(0,.15,0,.874,.04,12)
          .col(zinc).cyl(0,.19,0,.158,.086);
        for(let i=-3;i<=3;i++){
          const w=2*Math.sqrt(.755-i*i*.049);
          o.col(0x72807b).box(0,.295,i*.221,w,.038,.068);
        }
        kit.beam([1.56,4.51,d*.37+1.18],[4.61,4.51,d*.37+1.18],.43,0xb4ac91);
      }
      kit.cooler(.44,4.25,1.16,2.28,1.74);
      // Orbital delta stencil from mark.svg. Mount on the maintenance
      // deck so neither a roof rib nor the clerestory breaks the silhouette.
      c(-3.68,4.55,.12,0,1,.075);
      o.col(trim).box(0,-.91,0,4.91,.9,3.09)
        .col(0x293638).box(0,-.012,0,4.96,.095,3.21);
      const stencil=(u,v,h=.108)=>[(u-64)*.034,h,(v-44)*.034];
      const triangle=(a,b,c,h)=>o.tri(stencil(...a,h),stencil(...c,h),stencil(...b,h));
      o.col(0xffab37);triangle([7,81],[88,5],[46,70],.108);
      o.col(0xe79126);triangle([88,5],[79,80],[57,62],.108);
      // Sweep the launch arc and four-point orbital glint on the roof.
      o.col(0xfff1cf);
      function sweep(t,outer){
        const q=1-t;
        return stencil(3*q*q+2*t*q*(outer?84:73)+104*t*t,
          (outer?84:76)*q*q+130*t*q+25*t*t,.123);
      }
      for(let i=0;i<12;i++)o.quad(sweep(i/12,false),sweep(i/12,true),sweep((i+1)/12,true),sweep((i+1)/12,false));
      o.col(0xffd27b);
      const star=[[106,2],[110,14],[123,17],[110,21],[105,34],[102,21],[89,18],[102,14]];
      for(let i=0;i<8;i++)triangle([106,17],star[i],star[(i+1)%8],.139);
      // Shuttered bays and amber awnings face the lower yard.
      for(let bay=-1;bay<=1;bay++){
        const x=bay*4.45;
        c(x,0,3.73);
        o.col(P.seal).box(0,0,0,3.93,2.68,.25)
          .col(0x171d1e).box(0,.08,.12,3.48,2.43,.021)
          .col(0xc58941).box(0,2.62,.29,4.19,.213,.84);
        // Roll into the header as the truck reverses. The darker recess
        // stays fixed in the wall while the pallet slides into the building.
        o.bone(W.SHUTTER,bay+1,floor+2.49)
          .col(0x7d8277).box(0,.1,.153,3.44,2.36,.039)
          .col(0x454b4d).box(0,1.65,.178,3.45,.48,.046);
        for(let i=0;i<6;i++)o.col(0x555b58).box(0,.18+i*.26,.18,3.38,.034,.035);
        o.bone().col(0x434548).box(0,.08,.53,2.52,.71,.64);
        for(const d of both)o.col(P.stripe).box(d*1.21,.79,.53,.09,.025,.64);
        for(const d of both)o.col(P.stripe).box(d*1.948,0,.41,.147,.82,.15);
        lamp(o,0,2.45,.16,1.52,.076,.09,0xffdba5);
        kit.hazard(x,.04,4.64,3.45,.23,8);
      }
      // Furnace flues with sooted rims, bands, pipe feeds and service gallery.
      for(let i=0;i<2;i++){
        const flue=S.flues[i],x=flue.x,h=flue.y-floor-.16;
        c(x,0,flue.z-42.8);
        o.col(trim).cyl(0,0,0,.862,3.96,12,.752)
          .col(0xb9ae96).cyl(0,3.94,0,.655,h-3.94,12,.537)
          .col(0xb75336).cyl(0,h-.68,0,.585,.69,12,.568).cyl(0,h-2.05,0,.641,.643,12,.621)
          .col(0x342f2b).lathe(0,h,0,[[.62,-.1],[.62,.16],[.448,.16],[.428,.012],[0,.012]],12);
        for(let k=0;k<3;k++)o.col(P.edge).cyl(0,.18+k*1.43,0,.892-k*.032,.139,10);
        o.col(P.edge).cyl(0,5.11,0,.736,.2,10);
        lamp(o,-.558,h-.1,.19,.129,.16,.124,0xff6036);
      }
      c(-8.01,2.83,4.12);
      o.col(P.edge).box(0,0,0,3.86,.14,.91);
      kit.rail(-8.01,2.98,4.49,3.84,0,.68);
      for(const d of both)kit.beam([-8.01+d*1.3,1.91,3.67],[-8.01+d*1.3,2.86,4.52],.111);
      kit.beam([-9.57,4.9,2.62],[-9.57,4.9,-1.97],.36,P.conduit);
      kit.beam([-9.57,4.92,-1.96],[-9.57,3.54,-1.96],.36,P.conduit);
      // Ventilation deck and wall louvers on the east end.
      c(8.28,0,3.67);
      o.col(P.panel).box(0,0,0,2.71,2.76,1.83)
        .col(P.seal).box(0,.42,.92,2.29,1.97,.067);
      for(let i=0;i<8;i++)o.col(trim).box(0,.46+i*.245,.986,2.36,.104,.126);
      kit.cooler(8.31,2.76,3.71,2.45,1.56);
      for(const sign of both){
        c(sign*9.78,0,0,sign*Math.PI*.5);
        o.col(trim).box(0,1.24,.03,6.94,1.37,.09);
        for(let i=-2;i<=2;i++)o.col(glass).mat(.17,.52).box(i*1.34,1.45,.09,1.17,.97,.03);
        o.mat().col(steel).box(0,.44,.04,6.64,.19,.18);
      }
      // A concrete apron reaches the inbound road through a break in its
      // shoulder. Keep clear space for a full-length truck at each door.
      c(0,-.084,7.48);
      const shoulder=G.SERVICE_X+2.5;
      o.col(0x877e6f).box((10.85+shoulder)*.5,0,0,10.85-shoulder,.062,5.17);
      for(let i=-2;i<=2;i++)o.col(0x6f675e).box(4.45*i,.063,0,.06,.012,5.08);
      for(let i=-2;i<=1;i++)o.col(0xd6ae66).box(4.45*i+2.225,.078,-.09,.12,.011,4.32);
      for(let i=-1;i<=1;i++)for(const d of both){
        const x=4.45*i+d*.74;
        o.col(0x776f63).box(x,.067,-.14,.26,.01,4.01);
        for(let j=0;j<5;j++)o.col(0x675e54).box(x,.08,-1.74+j*.68,.215,.01,.14);
      }
      for(let i=0;i<6;i++)o.col(0xcabe9b).box(shoulder+1.43,.083,i*.8-2,1.78,.013,.29);
      for(let i=0;i<4;i++){
        c(7.73+i%2*1.46,-.029,5.62+Math.floor(i/2)*1.13);
        caseBox(o,i%2?olive:0x83583b);
      }
      o.at().mat().bone();
    }

    function serviceRoad(o) {
      const paint=0xdccdac, stripe=0xdfa047;
      // Join the painted junction onto the terrain apron, then descend
      // between the mesas. Ground shading fades out past the texture edge.
      o.at().mat().bone();
      const strip=(x,w,a,b,y,color)=>{
        const pt=(j,z)=>[serviceX(z)+x+j*w*.5,serviceY(z)+y,z];
        o.col(color).quad(pt(-1,b),pt(1,b),pt(1,a),pt(-1,a));
      };
      for(let z=29;z<221;){
        const end=Math.min(z+(z<53?1:z<81?4:10),221);
        if(z>=38){
          strip(0,5.48,z,end,.025,0x8c7862);
          strip(0,5.12,z,end,.038,0x655e57);
          for(const x of [-2.07,-.76,.76,2.07])strip(x,.21,z,end,.043,0x5c554f);
        }
        for(const d of both)if(d<0||end<=48||z>=53)strip(d*2.37,.10,z,end,.05,paint);
        z=end;
      }
      for(let z=29;z<220;z+=3.0)strip(0,.117,z,z+1.42,.058,stripe);
      strip(1.34,2.37,29.26,29.52,.069,paint);
      // Roadside guide posts, leaving a turning gap at the service apron.
      for(const d of both)for(let z=38;z<76;z+=6){
        if(z===50&&d>0)continue;
        const X=serviceX(z)+3.29*d;
        o.at(X,serviceY(z),z).col(0x43423c).box(0,-.17,0,.183,1.04,.167)
          .col(stripe).box(0,.57,0,.197,.303,.182);
      }
      o.at().bone().mat();
    }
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
    S.laneDist=laneDist;
    S.colAt=(x,z)=>{
      const broad=V(x*.111+31,z*.135,3),fine=St(x*.84,z*.91),dust=St(x*2.6,z*2.6);
      let c=et.mix(gt(0xae7955),gt(0xe8c899),at(.2,.76,broad));
      const field=at(20,9,Math.abs(z+3))*at(47,30,Math.abs(x));
      c=et.mix(c,gt(0xb29676),field*(.19+.51*at(.32,.63,fine)));
      const entry=Math.abs(x-G.SERVICE_X)+.31-1.24*at(31.2,27.6,z);
      const road=(z>26.5?Math.min(laneDist(x,z),entry):laneDist(x,z))+(dust-.5)*.13;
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
      // Baked once into the existing terrain map. The tank route crosses
      // both gates at z=-1. Dust interrupts the tread marks in exposed sand.
      const shoulder=at(.49,.02,Math.abs(road-2.9)+.27*(fine-.5));
      const ruts=tracks*at(5,9,Math.abs(x))*at(30.72,27.3,Math.abs(x));
      const lane=Math.abs(z+1+.11*Math.sin(x*.35));
      const tread=at(.45,.19,Math.abs(lane-1.29)+.15*(dust-.5))*at(47,39,Math.abs(x));
      const print=tread*(.11+.17*dust+.065*Math.cos(x*9.2))*at(.22,.67,fine);
      const scuff=at(2.74,1.55,lane+fine*.56)*at(47,38,Math.abs(x));
      const apron=at(2.35,.28,yard+fine*.62);
      const bank=at(1.39,.12,Math.abs(Math.abs(z-G.riverZ(x))-2.35)+fine*.45);
      return et.mul(c,(.76+fine*.23+dust*.22)*(1-.23*ruts-.12*shoulder-print-.07*scuff-.13*apron-.23*bank));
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
        // Continue both banks through the outer rim, sampling the last
        // playable cross-section along the bend for terrain and water depth.
        const riverEnd=76;
        function riverBed(X,Z){
          const edge=F(X,-G.HX,G.HX);
          if(edge===X)return x(X,Z);
          const taper=1+.12*at(0,9,Math.abs(X-edge));
          return x(edge,G.riverZ(edge)+(Z-G.riverZ(X))*taper);
        }
        l.bone(W.WATER);
        for (let U = -riverEnd; U < riverEnd; U++)
          for (let q = -9; q < 9; q++) {
            const dt = (Rt, Xt) => [U + Rt, G.WATER_Y, G.riverZ(U + Rt) + (q + Xt) * (4.2/9)],
              bt = (Rt) => [F(G.WATER_Y - riverBed(Rt[0], Rt[2]) + 0.5, 0, 2), 0, 0],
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
        let floor=_t(y,-4.2+at(8,37,edge)*(V(.04*X,.052*Z)-.2)*5,m);
        if(dx>0 && Math.abs(X)<=riverEnd && Z< -15)
          floor=_t(floor,riverBed(X,Z),at(10,5,Math.abs(Z-G.riverZ(X))));
        if(Z>=G.HZ){
          const lane=at(14,8,Math.abs(X-serviceX(Z)));
          const yard=at(30,25,Math.abs(X))*at(62,53,Z);
          floor=_t(floor,serviceY(Z),Math.max(lane,yard)*at(38,41,Z));
        }
        return [X,floor,Z];
      }
      S.bed=bed;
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
      for(const d of both)for(let i=-4;i<=5;i++){
        // Bury the end of the water strip beneath an existing cliff.
        const side=d*rnd.range(70,85), X=i===-2?d*(riverEnd+2):side;
        const Z=i===-2?G.riverZ(X):i===-3?-42:i*13;
        mesa(X,Z,rnd.range(7,17),rnd.range(4,18));
      }
      for(const [x,z,r,h] of [[-47,-36,7,7],[-39,-37,4,5],[-14,-39,5,6],[24,-39,7,5],[39,-36,4,6],[46,-38,6,9],[52,-36,3,4],[-54,27,6,4],[-49,29,3,3],[55,28,7,4],[28,37,3,2],[-38,32,3,3]])mesa(x,z,r,h);
      function rock(X,Z,size,r=rnd){
        const y=riverBed(X,Z);
        o.bone(18).at(X,y-.15*size,Z,r()*6.28,size).col(r.pick([0xb59070,0xc7946b,0x906d55,0x987c69,0xd4af88]))
          .lathe(0,0,0,[[.7,-.2],[.62,.24],[.29,.53],[0,.59]],6,.33,r);
      }
      // Overlapping spurs hide the channel as it bends behind the canyon rim.
      for(const d of both){
        mesa(d*72,G.riverZ(d*72)+3.6,4.9,5.3);
        mesa(d*70,G.riverZ(d*70)-4.2,3.6,4.2);
      }
      const shoal=ct(536);
      for(const side of both)for(const bank of both)for(let i=0;i<3;i++){
        const X=side*(G.HX+shoal.range(.3,5.1));
        rock(X,G.riverZ(X)+bank*shoal.range(2.3,3.4),shoal.range(.7,2.1),shoal);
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
      // Vertex ranges of the date palms, for a look that leaves them out.
      const grove=S.groves=[o.v.length/16];
      for(const [a,b,n] of [[-51,-21,5],[-28,-21,4],[7,-23,3],[32,-21,4],[52,-23,3],[-48,17,3],[47,16,2],[-31,29,2],[37,28,3],[-31,42,2],[55,24,1]]){
        for(let k=0;k<n;k++)palm(a+(k-n*.5)*2.52,b+rnd.range(-1.3,1.51),rnd.range(.65,1.25));
      }
      grove.push(o.v.length/16);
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
        if(Z>37&&X>-26&&X<12)continue;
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
          const X=side<0?-21.64:15.11,Z=side<0?38.98:33.17,Y=bed(X,Z)[1]+.125;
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
      factory(o);
      serviceRoad(o);
      o.at().bone();
      for(const [X,Z,r,h] of [[-36,49,10,7],[-30,47,6,4],[21,49,8,5],[14,53,4,3],[37,51,13,9],[6,66,10,9],[-28,58,9,11],[-41,66,17,12],[31,64,12,12]])mesa(X,Z,r,h);
      grove.push(o.v.length/16);
      for(const d of both){
        palm(d<0?-28:20,40,.9);palm(d<0?-29.6:21.6,41,1.23);
      }
      grove.push(o.v.length/16);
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
 // All three aircraft share the roster's shadow pass and rotor joints.
 // Dimensions use a nose-forward (+Z) frame, with the belly below Y=0.
 S.supportAircraft=kind=>{
   const o=new Z().bone(30),quad=kind==='quad',ac=kind==='ac130',
     body=quad?0x696967:ac?0x636c73:0x8e8977,edge=0x969d98,
     shadow=0x42484c,black=0x202629,glass=0x233e4a,pi=Math.PI;
   const metal=c=>o.col(c).mat(.012,.34);
   const band=()=>o.col(0xf8f5e6,1).mat(.21,.21);
   const lamp=()=>o.col(0xffd795).mat(2.08,.11);
   // Loft parallel bulkheads, from the tail toward the nose.
   const hull=(rows,c=body)=>{
     let last;
     for(const [z,y,w,h] of rows){
       const ring=[[1,0],[.82,.68],[.45,.95],[0,1],[-.45,.95],[-.82,.68],
         [-1,0],[-.85,-.67],[-.49,-.93],[0,-1],[.49,-.93],[.85,-.67]]
         .map(([u,v])=>[w*u,y+h*v,z]);
       if(last)for(let i=0;i<12;i++){
         const j=(i+1)%12;
         metal(i<6?c:shadow).quad(last[i],last[j],ring[j],ring[i]);
       }
       last=ring;
     }
   };
   // Horizontal rotors turn about joint 44. Forward-facing propellers
   // use joint 45. Leave the cowling and spinner fixed to each nacelle.
   const fan=(x,y,z,r,n)=>{
     o.bone(ac?45:44,x,y,z);
     for(let i=0;i<n;i++){
       const a=i*2*pi/n;
       if(ac)o.at(x,y,z,0,1,0,a);
       else o.at(x,y,z,a,1,-pi/2);
       metal(black).box(0,.08*r,0,.145*r,.92*r,.037*r,.72);
       metal(edge).box(0,.92*r,0,.108*r,.07*r,.04*r);
     }
     o.at(x,y,z,0,1,ac?pi/2:0).bone(30);
     metal(shadow).cyl(0,-.16*r,0,.206*r,.28*r,10,.164*r);
     metal(edge).cyl(0,.12*r,0,.136*r,.041*r,10,.096*r);
     o.at();
   };
   if(quad){
     hull([[-4.72,.49,0,0],[-4.1,.44,.35,.21],[-2.26,.21,.59,.406],
       [-.23,.03,.88,.62],[2.11,.024,.74,.57],[3.89,-.03,.55,.421],
       [4.44,-.103,.31,.28],[4.49,-.116,0,0]]);
     for(let j=0;j<2;j++){
       const z=1.19+1.22*j,h=.84-.155*j;
       hull([[z-.8,h-.52,.31,.156],[z-.53,h-.13,.49,.31],[z+.09,h-.09,.472,.26],[z+.88,h-.46,.352,.11]],glass);
       metal(edge).box(0,h+.115,z-.33,.92,.058,.086);
     }
     metal(shadow).box(0,.47,-1,.98,.343,2.06,.81);
     for(let i=0;i<7;i++)metal(black).box(0,.818,-1.73+i*.176,.645,.04,.09);
     for(const d of [-1,1]){
       metal(body).box(.335*d,.48,-4.16,.122,.875,1.09,.53,.59);
       band().box(.335*d,1.018,-4.16,.1,.178,.841);
       metal(shadow).box(1.34*d,-.157,.084,1.77,.318,4.241,.87);
       for(const f of [-1,1]){
         const x=d*2.497,z=f*1.936;
         metal(body).lathe(x,0,z,[[1.53,-.237],[1.723,-.24],[1.808,-.089],
           [1.808,.236],[1.698,.402],[1.517,.402],[1.517,-.237]],24);
         metal(edge).lathe(x,0,z,[[1.706,.386],[1.693,.423],[1.508,.423],[1.504,.327]],24);
         metal(black).lathe(x,0,z,[[1.502,.323],[1.502,-.24]],24);
         fan(x,.105,z,1.46,7);
         for(let i=0;i<8;i++){
           o.at(x,.402,z,i*pi/4);
           metal(shadow).box(0,.003,1.625,.05,.024,.168);
         }
         o.at();
         for(const i of [-1,1])band().box(x+i*.166,-.1,z+1.791,.207,.41,.059);
         lamp().box(x+d*1.8,.029,z,.049,.108,.28);
       }
       const x=1.58*d;
       metal(body).box(x,-.373,3.017,.907,.61,1.572,.865);
       metal(black).box(x,-.319,3.796,.807,.47,.144);
       o.at(x,-.074,3.84,0,1,pi/2);
       for(const i of [-1,0,1])for(const j of [-1,1])
         metal(0xb19e72).cyl(i*.244,0,j*.115,.092,.129,7,.053);
       o.at();
       band().box(.817*d,.016,.031,.125,.489,.56);
     }
     metal(shadow).ball(0,-.15,4.417,.214,10);
     lamp().ball(0,-.147,4.569,.085,8);
     metal(black).ball(0,-.45,3.241,.435);
     o.at(0,-.788,0,0,1,pi/2);
     metal(shadow).cyl(0,2.891,0,.219,1.523,10,.19);
     for(let j=0;j<6;j++)metal(black).cyl(.117*Math.sin(j*pi/3),4.34,.117*Math.cos(j*pi/3),.049,1.28,6);
     for(const z of [4.73,5.397])metal(edge).cyl(0,z,0,.19,.112,10);
     return o.done();
   }
   const span=ac?9.54:5.42,tail=ac?-5.91:-4.11,wingY=ac?.85:.834;
   hull(ac?[[-7.39,1,0,0],[-6.54,.91,.314,.297],[-4.742,.536,.82,.73],
     [-2.79,.113,1.22,1.16],[3.586,.05,1.31,1.27],[5.14,.06,1.148,1.213],
     [6.211,-.216,.826,.799],[6.754,-.237,.514,.541],[7.036,-.221,0,0]]:
     [[-5.13,.409,0,0],[-4.16,.346,.42,.462],[-2.556,.09,1.085,.864],
     [-1.912,.038,1.196,1.133],[2.617,.025,1.115,1.114],[3.34,.068,.89,1.037],
     [4.014,-.116,.674,.744],[4.466,-.226,0,0]]);
   const nose=ac?5.55:3.44;
   hull([[nose-.87,.53,.01,.01],[nose-.709,.568,.91,.547],[nose-.41,.674,.984,.636],
     [nose+.33,.499,.994,.317],[nose+.576,.362,.731,.112],[nose+.59,.362,0,0]],glass);
   // Reinforced glazing struts, nose radome and dorsal service panels.
   for(let j=-2;j<=2;j++){
     o.at(j*.355,1.291-Math.abs(j)*.105,nose-.397,0,1,.652);
     metal(body).box(0,-.05,.001,.075,.096,1.128);
   }
   o.at();
   metal(shadow).ball(0,-.22,ac?6.652:4.142,ac?.503:.365,12,.94);
   metal(black).ball(0,ac?-.864:-.718,nose,.23,10);
   const top=ac?1.294:1.16;
   metal(shadow).box(0,top,-.286,.917,.081,1.927,.897);
   metal(body).box(0,top+.083,-.286,.733,.072,1.785,.934);
   for(let j=0;j<5;j++)metal(shadow).box(0,top+.151,-.912+j*.181,.58,.032,.087);
   metal(shadow).box(0,top-.095,1.356,.074,.527,.272,.457);
   lamp().box(0,top+.434,1.356,.05,.083,.107);
   for(const d of [-1,1]){
     // Tapered upper wing, two IFF chevrons, wingtip marker, tailplane.
     const foil=(x0,x1,z,w,v,c,team=false)=>{
       const x=(x0+x1)*d*.5;
       o.at(x,wingY,z,0,1,0,-d*pi/2);
       (team?band():metal(c)).box(0,(x0-x1)/2,0,.31,x1-x0,w,1,v/w);
       o.at();
     };
     const mark=ac?.753:.633;
     foil(.32,span*mark,.236,2.48,2.133,body);
     foil(span*mark,span*(mark+.046),.236,2.133,2.041,edge,true);
     foil(span*(mark+.046),span*(mark+.069),.236,2.041,1.982,body);
     foil(span*(mark+.069),span*(mark+.111),.236,1.982,1.924,edge,true);
     foil(span*(mark+.111),span,.236,1.924,1.486,body);
     // Flap hinges on the trailing edge and chordwise panel joins.
     for(let j=0;j<5;j++){
       const section=(span*mark-1.1)/5;
       o.at((1.1+section*(j+.5))*d,wingY+.155,-.889+.029*j);
       metal(shadow).box(0,.002,.272,section-.016,.011,.041);
       metal(shadow).box(section*.5,.002,1.109,.021,.008,2.074);
       metal(edge).box(-.137,.006,.197,.067,.028,.186);
     }
     o.at();
     lamp().box(d*span,wingY,.31,.112,.122,.31);
     metal(body).box(d*(ac?1.862:1.333),.84,tail,ac?3.712:2.672,.21,1.357,.907);
     for(const offset of ac?[3.03,6.46]:[5.076]){
       const x=offset*d;
       if(ac){
         o.at(x,.64,0,0,1,pi/2);
         metal(body).cyl(0,-1.08,0,.297,2.916,12,.549);
         metal(shadow).cyl(0,1.836,0,.55,.321,12,.43);
         metal(black).cyl(0,2.145,0,.386,.347,12,.265);
         fan(x,.64,2.463,1.482,5);
       }else{
         metal(shadow).cyl(x,-.644,.286,.312,2.645,10,.51);
         metal(body).box(x,-.462,.286,1.143,2.047,1.379,.858);
         metal(edge).cyl(x,1.585,.286,.51,.451,10,.367);
         fan(x,2.11,.286,2.574,4);
         metal(body).box(2.586*d,.365,tail,.144,1.836,1.33,.78,.639);
         band().box(2.586*d,1.427,tail,.145,.266,1.114);
         metal(shadow).box(.77*d,-1.55,-.42,.089,.88,2.834);
       }
     }
     for(let j=0;j<3;j++)metal(black).ball((ac?1.29:1.14)*d,.225,2.01-j*.786,.173,8);
     metal(shadow).box((ac?1.21:1.056)*d,-.66,-.192,.416,.477,3.51,.876);
   }
   if(ac){
     o.at(0,.894,tail,0,1,-.274);
     metal(body).box(0,0,0,.272,3.581,2.524,.48,.496);
     for(const h of [2.226,2.692])band().box(0,h,0,.195,.286,1.789-(h-2.226)*.32);
     lamp().box(0,3.571,0,.101,.103,.306);
     for(const z of [1.35,-1.971]){
       o.at(0,-.48,z,0,1,0,-pi/2);
       metal(shadow).cyl(0,1.16,0,.237,.626,10,.196);
       metal(black).cyl(0,1.736,0,.106,.904,10);
       metal(edge).cyl(0,2.461,0,.143,.117,10);
     }
   }else{
     metal(black).box(0,-1.139,-.42,1.518,.183,2.82);
     metal(shadow).cyl(0,-1.189,-.42,.198,.074,10);
     for(const z of [-1.33,-.42,.49])lamp().box(0,-1.151,z,1.392,.036,.046);
   }
   return o.done();
 };

 // Single instanced mesh per chassis. Legs are drawn in local joint space
 // (hip, knee, ankle), with the torso on a separate traversing ring.
 S.mech=tier=>{
   const o=new Z(),dog=tier===12,humanoid=tier===13,escort=tier===16,end=ut.mechReach(tier);
   const frame=0x202631,iron=0x515b62,armor=dog?0xdda631:humanoid?0xd7ddde:tier===11?0x888e8c:0xbca27e,
     rim=0xe5e0d1,core=escort?0xffad38:0x51ceff;
   const paint=()=>o.col(0xd6d6d6,1).mat(.11,.24);
   const hot=()=>o.col(core).mat(2.25,.3);
   const metal=c=>o.col(c).mat(.014,.36);
   // Common belt-fed gun with a muzzle brake, slotted handguard, ammunition
   // box, optic and exposed feed. Joint 25 pivots about the bore.
   function machineGun(){
     const y=ut.mechPivot(tier)/ut.mechScale(tier);
     o.at().bone(25,y,tier===11?1:0);
     metal(frame).box(0,y-.108,.19,.234,.217,.803,.942);
     metal(iron).box(0,y-.087,.61,.192,.161,.536,.921);
     metal(frame).box(0,y+.085,.224,.161,.061,.52);
     for(let j=0;j<6;j++)metal(frame).box(0,y-.029,.422+.073*j,.199,.061,.04);
     metal(0x636545).box(-.202,y-.238,.231,.227,.326,.406,.88);
     metal(frame).box(-.211,y+.039,.231,.235,.062,.411);
     for(let j=0;j<5;j++)metal(0xd8a444).box(-.2+.035*j,y+.113,.205,.024,.047,.163);
     o.at(0,y,0,0,1,Math.PI/2);
     metal(frame).cyl(0,.831,0,.052,end-.87,10);
     metal(iron).cyl(0,.813,0,.096,.194,10,.067);
     metal(iron).cyl(0,end-.179,0,.092,.172,10,.084);
     metal(frame).cyl(0,end-.018,0,.055,.018,10);
     for(let i=0;i<3;i++)metal(frame).cyl(0,end-.145+i*.039,0,.096,.016,8);
     metal(iron).cyl(0,.663,.106,.044,.521,7);
     metal(frame).cyl(0,-.053,-.17,.072,.268,8);
     hot().cyl(0,.214,-.17,.05,.008,8);
   }
   if(tier===11){
     // Six individually treaded hubs with sprung axles. The armored tub
     // faces down the lane, while the gun and paired optics track targets.
     const rubber=0x222328,brass=0xf0ac3d;
     for(const d of [-1,1]){
       for(const z of [-.711,0,.711]){
         const x=.693*d;
         o.bone(26,.334,z,d).at(x,.334,z,0,1,0,-d*Math.PI/2);
         o.col(rubber).mat(.003,.018).cyl(0,-.146,0,.306,.292,14);
         metal(iron).cyl(0,.14,0,.204,.036,10);
         metal(frame).cyl(0,.169,0,.157,.044,10);
         metal(brass).cyl(0,.208,0,.063,.029,6);
         for(let i=0;i<12;i++){
           o.at(x,.334,z,0,1,i*Math.PI/6);
           o.col(0x383936).mat(.004,.079).box(0,.294,0,.29,.041,.094,.93);
           if(i%3===0)metal(armor).box(.219*d,.066,0,.029,.104,.042);
         }
       }
     }
     o.at().bone(27);
     metal(frame).box(0,.209,0,1.22,.419,1.876,1.013,1.039);
     metal(armor).box(0,.576,0,1.266,.235,2.083,.886,.868);
     paint().box(0,.726,-.015,1.232,.139,1.866,.904);
     metal(iron).box(0,.423,.98,.993,.214,.172,.973);
     for(let j=-2;j<=2;j++)metal(frame).box(j*.094,.461,1.058,.061,.139,.026);
     for(const d of [-1,1]){
       metal(frame).box(.684*d,.68,0,.431,.077,2.152,.941);
       paint().box(.701*d,.741,.081,.318,.091,1.856,.893);
       metal(brass).box(.71*d,.812,.632,.329,.044,.147);
       metal(frame).box(d*.432,.521,1.004,.247,.185,.142);
       hot().box(d*.432,.578,1.071,.169,.072,.024);
       for(let i=0;i<4;i++)metal(frame).box(.304*d,.85,-.803+.094*i,.343,.041,.046);
     }
     metal(frame).cyl(0,.842,0,.448,.094,12);
     o.bone(28);
     metal(iron).cyl(0,.923,0,.381,.131,12,.337);
     paint().box(0,1.017,-.151,.796,.256,.649,.893);
     metal(frame).box(0,1.243,-.213,.68,.132,.415,.783);
     metal(iron).cyl(-.217,1.302,-.291,.034,.462,7,.021);
     metal(brass).cyl(-.217,1.735,-.291,.034,.067,6);
     metal(iron).box(.294,1.189,.058,.176,.289,.19);
     metal(frame).box(.282,1.411,.059,.412,.241,.332,.908);
     o.at(.26,1.532,.222,0,1,Math.PI/2);
     metal(armor).cyl(0,0,0,.104,.077,10);
     hot().cyl(0,.068,0,.071,.02,10);
     metal(brass).cyl(.137,.009,0,.036,.039,6);
     machineGun();
     return o.done();
   }
   if(dog){
     // The front and opposite rear paws plant together. The forward pair
     // folds back at the elbow, while the hind knees point forward.
     for(const d of [-1,1])for(const pair of [-1,1]){
       const x=.403*d,offset=pair*.688;
       o.bone(21,d*pair,offset).at(x-.114,0,0,0,1,0,-Math.PI/2);
       metal(frame).cyl(0,0,0,.188,.228,10);
       metal(iron).cyl(0,-.016,0,.128,.26,10);
       metal(rim).cyl(0,-.022,0,.061,.272,6);
       o.at();
       metal(frame).box(x,-.579,0,.132,.562,.147);
       paint().box(x,-.474,0,.188,.38,.209,1.12);
       metal(armor).box(x,-.468,0,.191,.082,.214);
       o.bone(22,d*pair,offset).at(x-.109,0,0,0,1,0,-Math.PI/2);
       metal(frame).cyl(0,0,0,.115,.218,8);
       metal(iron).cyl(0,-.011,0,.078,.24,8);
       o.at();
       metal(iron).box(x,-.57,0,.091,.552,.092,1.2);
       metal(frame).box(x,-.351,0,.131,.349,.143);
       metal(rim).cyl(x,-.536,pair*.071,.024,.448,6);
       o.bone(23,d*pair,offset);
       metal(frame).ball(x,-.035,.023,.121,8,.83);
       metal(iron).box(x,-.112,.051,.206,.067,.25,.847);
     }
     o.bone(24).at();
     metal(frame).box(0,.813,0,.681,.428,1.911,.904);
     metal(armor).box(0,.906,0,.738,.304,1.826,.944);
     paint().box(0,1.138,-.045,.709,.167,1.732,.891);
     metal(frame).box(0,.945,.918,.548,.238,.19,.837);
     for(const d of [-1,1]){
       o.at(d*.139,1.067,1.003,0,1,Math.PI/2);
       metal(iron).cyl(0,0,0,.104,.061,10);
       hot().cyl(0,.058,0,.066,.012,8);
       o.at();
       for(let j=0;j<5;j++)metal(iron).box(.366*d,.984,-.27+j*.136,.034,.128,.075);
       metal(frame).box(.188*d,1.222,-.577,.153,.129,.387);
     }
     metal(iron).cyl(0,1.247,-.062,.279,.118,12);
     metal(frame).cyl(0,1.361,-.062,.17,.143,8);
     machineGun();
     return o.done();
   }
   if(humanoid){
     // A narrow waist, separate optical head, elbow actuators and a two-hand
     // grip distinguish this upright industrial unit from a powered suit.
     for(const d of [-1,1]){
       const x=.323*d;
       o.at().bone(21,d);
       metal(frame).box(x,-.84,0,.236,.794,.24);
       metal(armor).box(x,-.641,.027,.292,.473,.304,1.197);
       metal(iron).cyl(x+d*.136,-.72,-.126,.048,.6,6);
       o.bone(22,d).at(x-.181,0,0,0,1,0,-Math.PI/2);
       metal(frame).cyl(0,0,0,.178,.362,10);
       metal(rim).cyl(0,-.015,0,.1,.392,8);
       o.at();
       metal(iron).box(x,-.83,0,.163,.798,.191,1.44);
       metal(frame).cyl(x,-.79,-.108,.061,.618,8);
       metal(armor).box(x,-.613,.108,.241,.506,.171,1.28);
       paint().box(x,-.399,.128,.322,.198,.17);
       o.bone(23,d);
       metal(frame).box(x,-.268,.084,.356,.121,.679,.951);
       metal(armor).box(x,-.163,.062,.322,.264,.522,.839,.584);
       o.bone(24);
       metal(frame).ball(x,1.577,-.09,.194,8);
       metal(iron).box(.301*d,1.557,-.014,.23,.332,.382,.781);
       metal(armor).box(.522*d,2.424,.006,.322,.386,.528,.811);
       paint().box(.522*d,2.552,.007,.329,.187,.551,.881);
       metal(frame).cyl(.572*d,1.971,.017,.107,.546,8);
       metal(iron).ball(.569*d,2.012,.079,.151,8);
       // Swept forearms converge at the pistol grip and forward support.
       const grab=d===-1?.775:.282;
       o.at(.556*d,2.027,.099,-d*Math.atan2(.44,grab-.099),1,1.399);
       const reach=Math.hypot(.44,grab-.099);
       metal(frame).cyl(0,0,0,.096,reach,8);
       metal(armor).cyl(0,.095,0,.131,reach-.226,8,.091);
       metal(frame).box(0,reach-.133,.01,.216,.176,.223,.918);
       o.at();
     }
     metal(frame).box(0,1.471,-.049,.76,.27,.425,.819);
     metal(iron).cyl(0,1.72,-.064,.247,.577,8,.323);
     for(let j=0;j<3;j++)metal(frame).cyl(0,1.768+j*.13,-.061,.277,.068,8);
     metal(frame).box(0,2.068,-.075,.625,.638,.565,1.33);
     paint().box(0,2.384,-.035,.811,.342,.667,1.1,.847);
     metal(armor).box(0,2.421,.192,.673,.298,.251,.848);
     metal(frame).box(0,2.491,.312,.353,.144,.079);
     hot().box(0,2.543,.357,.226,.037,.018);
     metal(iron).cyl(0,2.685,0,.143,.26,8);
     metal(armor).ball(0,3.055,.064,.284,10,1.189);
     metal(frame).box(0,2.952,.23,.494,.249,.29,.984,.84);
     hot().box(0,3.02,.382,.327,.061,.019);
     for(const d of [-1,1])metal(iron).box(d*.242,2.971,.028,.116,.251,.271);
     machineGun();
     return o.done();
   }

   if(escort){
     // Low armored tub on twin tracks. Each side has five driven road
     // wheels, a skirt over the return run and pads around both end wheels.
     const y=ut.mechPivot(tier)/ut.mechScale(tier);
     for(const d of [-1,1]){
       const x=.956*d;
       o.at().bone(27);
       metal(frame).box(x,.038,0,.441,.576,2.104);
       for(const side of [-1,1]){
         for(let i=-5;i<=5;i++)metal(iron).box(x,side<0?0:.583,i*.21,.484,.053,.178);
         for(let j=1;j<5;j++){
           o.at(x,.314,side*1.05,0,1,side*j*Math.PI/5);
           metal(iron).box(0,.267,0,.484,.054,.164);
         }
         o.at();
       }
       for(let i=-2;i<=2;i++){
         const z=i*.525;
         o.bone(26,.314,z,2*d).at(x,.314,z,0,1,0,-d*Math.PI/2);
         metal(frame).cyl(0,-.21,0,.279,.442,12);
         metal(iron).cyl(0,.229,0,.219,.041,12);
         metal(armor).cyl(0,.261,0,.148,.037,8);
         metal(frame).cyl(0,.288,0,.059,.023,6);
         metal(rim).box(.104,.289,0,.04,.021,.043);
       }
       o.at().bone(27);
       metal(armor).box(x,.633,0,.561,.209,2.709,.96,.905);
       paint().box(x,.751,.901,.563,.126,.214);
       metal(frame).box(x,.655,1.328,.384,.14,.116);
       hot().box(x,.704,1.388,.263,.059,.02);
       for(let j=0;j<4;j++)metal(frame).box(x,.832,-1.066+.128*j,.4,.025,.063);
     }
     metal(frame).box(0,.224,0,1.687,.478,2.689);
     metal(armor).box(0,.626,0,1.827,.347,2.898,.911,.79);
     paint().box(0,.957,-.162,1.707,.089,1.827,.927);
     for(let i=-3;i<=3;i++)metal(iron).box(i*.124,.416,1.362,.077,.16,.044);
     metal(frame).cyl(0,1.022,0,.69,.149,14);
     o.bone(28);
     metal(armor).box(0,1.127,-.141,1.487,.579,1.247,.847,.829);
     for(const d of [-1,1]){
       paint().box(d*.586,1.178,-.122,.272,.436,1.179,.809);
       metal(frame).box(d*.586,1.344,.453,.193,.099,.054);
     }
     metal(iron).cyl(0,1.651,-.364,.228,.389,8);
     metal(frame).box(0,1.936,-.378,1.434,.604,.352,.952);
     metal(armor).box(0,2.023,-.38,1.496,.498,.296,.945);
     metal(iron).box(0,2.079,-.377,1.343,.337,.393);
     for(let i=1;i<=3;i++){
       o.bone(28,i);
       hot().box((i-2)*.412,2.15,-.377,.33,.124,.412);
     }
     o.bone(25,y,1);
     for(const d of [-1,1]){
       o.at(d*ut.escortBore,y,0,0,1,Math.PI/2);
       metal(frame).cyl(0,.181,0,.18,.63,10,.147);
       metal(iron).cyl(0,.714,0,.128,.414,10,.087);
       metal(frame).cyl(0,.831,0,.066,end-.831,10);
       metal(iron).cyl(0,end-.261,0,.101,.248,10,.091);
       for(let i=0;i<3;i++)metal(frame).cyl(0,end-.201+i*.053,0,.103,.026,8);
     }
     return o.done();
   }
   for(const d of [-1,1]){
     const x=.46*d;
     // Recessed drive joints, shin plate, hydraulic piston and split toe.
     o.bone(21,d).at();
     metal(frame).box(x,-.85,0,.32,.88,.32);
     metal(armor).box(x,-.62,.04,.415,.55,.42,1.16);
     metal(iron).cyl(x,-.81,-.186,.056,.64,6);
     metal(rim).cyl(x+d*.209,-.815,-.112,.041,.578,6);
     metal(frame).box(x,-.476,.269,.284,.136,.026);
     for(let j=0;j<3;j++)metal(iron).box(x,-.434+.044*j,.291,.241,.019,.032);
     metal(armor).box(x,-.304,.235,.356,.123,.108,.816);
     o.bone(22,d).at(x-.28,0,0,0,1,0,-Math.PI/2);
     metal(frame).cyl(0,0,0,.248,.56,10);
     metal(iron).cyl(0,-.016,0,.175,.592,8);
     metal(rim).cyl(0,-.034,0,.092,.628,6);
     metal(frame).cyl(0,-.047,0,.048,.654,6);
     o.at();
     metal(iron).box(x,-.82,0,.272,.845,.267);
     metal(frame).box(x,-.64,.038,.44,.56,.36,1.1);
     paint().box(x,-.585,.175,.425,.51,.169,1.17);
     metal(rim).box(x,-.573,.187,.427,.067,.18);
     metal(armor).box(x,-.373,.276,.36,.241,.096,.834);
     metal(frame).box(x,-.342,.325,.24,.077,.02);
     metal(rim).cyl(x+.157*d,-.82,-.16,.043,.607,6);
     metal(0xe69e22).box(x,-.327,.339,.197,.039,.022);
     o.bone(23,d);
     metal(frame).box(x,-.265,.052,.54,.13,.824,.94);
     metal(iron).box(x,-.14,.014,.52,.257,.57,.74);
     for(const f of [-1,1]){
       metal(armor).box(x+.127*f,-.154,.339,.214,.143,.355,.71,.65);
       metal(frame).box(x+.127*f,-.173,.379,.215,.058,.309);
     }
     metal(iron).box(x,-.198,-.322,.429,.127,.184,.726);
   }
   o.bone(24);
   metal(frame).box(0,1.39,-.055,1.36,.36,.682,.85);
   metal(iron).cyl(0,1.66,0,.462,.39,10,.39);
   metal(rim).cyl(0,1.76,0,.467,.066,10);
   // Faceted shoulder yoke with a raised optical block and rear power pack.
   metal(frame).box(0,1.91,0,1.07,.61,.986,1.32,1.17);
   paint().box(0,2.5,0,1.448,.363,1.199,.79,.8);
   metal(armor).ball(0,3.018,.154,.441,10,1.119);
   metal(0xe6a528).ball(0,3.067,.19,.407,10,1.13);
   metal(iron).box(0,2.82,.134,.726,.271,.655,.817);
   metal(frame).box(0,2.847,.231,.801,.171,.632,.94);
   o.col(0x4db6ff).mat(.79,.41).box(0,2.878,.468,.653,.308,.369,.851);
   metal(frame).box(0,3.187,.262,.684,.082,.708,.81);
   // Optical rangefinder, protective cheeks and transverse coolant lines.
   for(const d of [-1,1]){
     metal(iron).box(.468*d,2.704,.33,.141,.218,.468,.68);
     metal(armor).box(.461*d,2.767,.478,.176,.214,.219,.683);
     metal(frame).box(.49*d,2.03,.427,.223,.283,.217,.848);
     for(let j=0;j<3;j++)metal(iron).box(.49*d,2.084+.07*j,.54,.164,.033,.046);
     metal(rim).box(.488*d,2.488,.579,.14,.113,.061);
     metal(frame).box(.488*d,2.509,.612,.087,.067,.024);
   }
   for(const d of [-1,1]){
     metal(frame).box(d*.412,1.94,-.596,.475,.882,.489,.849);
     for(let j=0;j<4;j++)metal(iron).box(d*.412,2.1+.152*j,-.828,.367,.061,.097);
     metal(iron).box(d*.819,2.298,0,.621,.289,.515);
     // Power armor encloses the shoulder, vents and gauntlet.
     const sx=d*.934;
     metal(frame).box(sx,1.867,-.017,.579,.764,.776,.948);
     metal(armor).box(sx,2.302,0,.638,.881,1.29,.807);
     paint().box(sx,2.566,0,.624,.503,1.33,.88);
     metal(rim).box(sx,2.601,0,.638,.071,1.343,.99);
     const front=.656;
     metal(iron).box(sx,2.333,front,.386,.181,.07,.89);
     for(let j=0;j<3;j++)metal(frame).box(sx,2.357+.049*j,front+.036,.301,.023,.032);
     // Stencilled diagonal stripes on the outboard armor panel.
     metal(iron).box(d*1.193,2.373,-.044,.115,.369,.714,.887);
     for(let j=0;j<3;j++){
       o.at(d*1.252,2.443,-.292+.183*j,0,1,.368);
       metal(0xf4b438).box(0,0,0,.034,.278,.107);
     }
     o.at();
     metal(frame).box(sx,3.04,-.16,.431,.357,.954,.824);
     for(let j=0;j<3;j++)hot().box(sx,3.387,-.389+.186*j,.25,.025,.093);
     metal(iron).box(1.212*d,1.89,.103,.196,.584,.774,.82);
     // Both armored forearms converge on the rotary weapon's handles.
     o.at(sx,2.06,.076,-d*.627,1,1.781);
     metal(frame).cyl(0,0,0,.198,1.058,8);
     metal(armor).box(0,.198,0,.443,.559,.468,.841);
     paint().box(0,.59,0,.416,.117,.447);
     o.at();
     metal(frame).box(.419*d,1.686,.899,.318,.366,.389,.86);
     for(let j=-1;j<=1;j++)metal(iron).box(.41*d,1.839+j*.092,1.099,.289,.066,.074);
     metal(iron).box(.357*d,1.622,.907,.117,.474,.104);
   }
   // Six shoulder tubes. The rocket socket sits in the upper middle tube.
   const pod=ut.siegePod;
   metal(armor).box(pod.x,3.164,.035,.862,.531,1.325,.922);
   metal(frame).box(pod.x,3.185,.678,.811,.448,.093,.95);
   for(let j=-1;j<=1;j++)for(let i=0;i<2;i++){
     o.at(pod.x+j*.243,pod.y-.195*i,pod.z,0,1,Math.PI/2);
     metal(iron).cyl(0,-.064,0,.102,.055,10);
     metal(0x101416).cyl(0,-.015,0,.074,.015,10);
   }
   const y=ut.mechPivot(tier)/ut.mechScale(tier);
   o.bone(25,y).at(0,y,0,0,1,Math.PI/2);
   metal(frame).cyl(0,.457,0,.344,.834,12);
   metal(armor).cyl(0,.612,0,.372,.528,12);
   metal(iron).cyl(0,1.162,0,.394,.215,12,.339);
   o.bone(25,y,0,1);
   for(let j=0;j<6;j++){
     const angle=j*Math.PI/3,x=.197*Math.sin(angle),z=.197*Math.cos(angle);
     metal(frame).cyl(x,1.302,z,.074,end-1.302,8);
     metal(iron).cyl(x,end-.083,z,.083,.073,8);
     metal(0x090c0e).cyl(x,end-.012,z,.053,.012,8);
   }
   for(const z of [1.486,2.04,end-.24]){
     metal(iron).cyl(0,z,0,.305,.143,12);
     metal(frame).cyl(0,z+.052,0,.317,.044,12);
   }
   return o.done();
 };
 S.Builder=Z;
 // Cloth team pennants on the poles of the public tower models: [x, y, z].
 const pennants={barracks:[[2.3,4.88,2.1],[-2.3,4.88,2.1]]};
 // Production towers sold to either side. Local +Z faces the front.
 S.tower=kind=>{
   // Prefer the building from a model pack. The public ones carry team paint.
   // A private one does not, so a pad and a pennant mark its owner.
   const shared=ut.Borrowed?.mesh(kind);
   if(shared){
     const mark=new Z().bone(),paint=()=>mark.col(0xd6d6d6,1).mat(.1,.2);
     if(ut.Borrowed.from(kind)==='private'){
       paint().box(0,.02,0,5.6,.08,5.6);
       mark.col(0x59636a).mat(.014,.42).cyl(2.3,0,-2.3,.05,5.4,6);
       paint().bone(4,-2.3).box(2.3,4.6,-1.78,.04,.72,1.04).bone();
     }else for(const [x,y,z] of pennants[kind]||[])paint().bone(4,z).box(x,y,z+.55,.04,.72,1.1).bone();
     const flag=mark.done(),all=new Float32Array(shared.length+flag.length);
     all.set(shared);all.set(flag,shared.length);
     return all;
   }
   const o=new Z().bone(),concrete=0x8d8a7f,olive=0x5f6a4c,steel=0x59636a,dark=0x1b2126,sand=0xb7a17a;
   const paint=()=>o.col(0xd6d6d6,1).mat(.1,.2),plain=c=>o.col(c).mat(.012,.2),metal=c=>o.col(c).mat(.014,.42);
   plain(concrete).box(0,0,0,kind==='bay'?6.4:4.4,.32,kind==='bay'?5.6:4.4);
   if(kind==='barracks'){
     plain(olive).box(0,.32,0,2.9,4.6,2.9,.86);
     paint().box(0,3.5,0,2.72,.46,2.72);
     plain(concrete).box(0,4.92,0,3.3,.3,3.3);
     plain(olive).box(0,5.22,0,2.2,1.1,2.2,.8);
     plain(dark).box(0,.32,1.46,1,1.9,.08).box(0,5.5,1.02,1.3,.34,.08);
     for(const x of [-1.55,1.55])plain(sand).box(x,.32,1.75,1.1,.62,.7,.86);
     metal(steel).cyl(.8,6.32,-.6,.045,2.3,6);
     paint().bone(4,-.6).box(.8,7.95,-.16,.04,.62,.9).bone();
   }else if(kind==='hive'){
     metal(steel).cyl(0,.32,0,1.15,3.9,10,.95);
     paint().cyl(0,3.1,0,1.04,.42,10,1.02);
     metal(0x3d464c).cyl(0,4.22,0,1.75,.28,6);
     for(let i=0;i<6;i++){
       const a=i*Math.PI/3;
       o.at(Math.sin(a)*1.18,4.5,Math.cos(a)*1.18,a);
       metal(olive).box(0,0,0,.86,.95,.86);
       plain(dark).box(0,.95,0,.66,.03,.66);
     }
     o.at();
     metal(steel).cyl(0,4.5,0,.3,1.4,8,.2).cyl(0,5.9,0,.03,1.5,5);
     o.col(0x5cecff).mat(2).box(0,5.86,0,.16,.16,.16);
     plain(dark).box(0,.32,1.13,.8,1.7,.08);
   }else{
     metal(olive).box(0,.32,-.3,5.2,3.1,4.2);
     metal(steel).box(0,3.42,-.3,5.5,.26,4.5).box(0,3.68,-.3,3.6,.5,4.1,.7,1);
     plain(dark).box(0,.32,1.82,3.5,2.6,.1);
     paint().box(0,2.98,1.84,5.1,.34,.08);
     for(const x of [-2.2,2.2]){
       metal(steel).box(x,.32,2.6,.22,5,.22).box(x,4.1,1.2,.16,.16,3);
       o.col(0xe9b530).mat(.02,.2).box(x,.32,2.6,.5,.5,.5);
     }
     metal(steel).box(0,5.12,2.6,4.7,.3,.3);
     metal(0x3d464c).box(.7,4.62,2.6,.5,.5,.5).cyl(.7,3.72,2.6,.03,.9,5);
     o.col(0xffad38).mat(2).box(-2.2,5.44,2.6,.16,.16,.16);
     metal(steel).cyl(-1.9,3.68,-1.6,.32,1.1,8,.26);
   }
   return o.done();
 };
 // Stores around each base: [model, x, z, yaw]. These are the West positions. The East mirrors x. They
 // keep clear of the road, the tower plots, the battery stands, the helipad and the fight lane.
 // Long or soft pieces marked true follow the ground.
 S.DRESSING=[
   ['sandbags',45.5,12.2,-1.57,true],['fuel-truck',51,12,-1.5],['floodlight',45.9,16.4,-.7],
   ['watertower',46.9,21.3,-.3],['container',43.9,24.8,1.63],['crates',39.5,25.1,.35],['sandbags',35.6,25.4,-.45,true],
   ['generator',59.7,-14.4,-1.57],['crates',59.4,-10.6,-1.2],['floodlight',46.4,-20.6,.8],['wire',45.6,-14.3,1.5,true],
 ];
 // One static mesh for both sides, in world space with the faction paint already in its colors.
 S.dressing=()=>{
   const pack=ut.Borrowed,list=S.DRESSING.filter(d=>pack?.has(d[0]));
   if(!list.length)return null;
   const parts=[],height=G.height,base=gt(0xd6d6d6)[0];
   for(const side of [0,1])for(const [key,X,z,turn,follow] of list){
     const v=pack.mesh(key),d=side?1:-1,x=X*d,c=Math.cos(turn*d),s=Math.sin(turn*d),team=gt([0xbc402b,0x286591][side]),y=height(x,z);
     for(let i=0;i<v.length;i+=16){
       const [a,b,e,n,m,q]=v.subarray(i,i+6);
       v[i]=x+a*c+e*s;v[i+2]=z-a*s+e*c;v[i+1]=b+(follow?height(v[i],v[i+2]):y)-.03;
       v[i+3]=n*c+q*s;v[i+5]=q*c-n*s;
       if(v[i+9]){for(let j=0;j<3;j++)v[i+6+j]*=team[j]/base;v[i+9]=0}
     }
     parts.push(v);
   }
   const all=new Float32Array(parts.reduce((n,v)=>n+v.length,0));
   let at=0;
   for(const v of parts){all.set(v,at);at+=v.length}
   return all;
 };
 S.tracer=(color=0xffcf77)=>new Z().bone(17).col(color,1).mat(3).box(0,-.5,0,1,1,1).done();
 (ut.Models = S),
      (ut.BONE = W),
      (ut.hex = gt);
  })((globalThis.WG = globalThis.WG || {}));
