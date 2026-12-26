'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const file of ['engine','sim','tech','traffic','roster','models','renderer']) require('../'+file+'.js');

const kinds=['ciws','dome','laser','patriot'];
test('HQ batteries clear the gate and CIWS, and both factions fire from their actual launcher faces', () => {
  for (const side of [0, 1]) {
    const old = WG.Models.castle(side), dir = side ? -1 : 1;
    const center = -dir * WG.World.CASTLE_X, floor = WG.World.height(center,0)-.1;
    for(const kind of kinds){
      const full = WG.Models.castle(side,{[kind]:1});
      assert(full.every(Number.isFinite) && full.length>old.length);
      const origin = kind!=='ciws' && WG.baseEmitter(side,kind);
      // Existing parts retain their vertex order and individual collapse times.
      let i = 0, distance=Infinity;
      for (let j = 0; j < full.length; j += 16) {
        let same = true;
        for (let n = 0; n < 16; n++) if (full[j+n] !== old[i+n]) { same = false; break; }
        if (same) { i += 16; continue; }
        const x = full[j], y = full[j+1], z = dir * full[j+2];
        assert.equal(full[j+10], 9); // CRUMBLE
        assert(Math.abs(z)>2.6 && Math.abs(z)<7 && x>-4 && x<6.4);
        assert(x<3 || z<5.66);
        if(origin)distance=Math.min(distance, Math.hypot(center+x*dir-origin.x,floor+y-origin.y,z-origin.z));
      }
      assert.equal(i,old.length);
      if(origin)assert(distance<.02,kind+' port offset '+distance);
    }
  }
});

test('only fresh installations change a base mesh and restart clears all hardware', () => {
  const r = Object.create(WG.Renderer.prototype);
  r.mesh = v => ({v, free(){this.freed = true;}});
  r.m = {castle: [0, 1].map(s => r.mesh(WG.Models.castle(s)))};
  const [east, west] = r.m.castle, base={};
  r.fitBase(0, undefined);
  assert.equal(r.m.castle[0], east);
  for (const kind of kinds) {
    const before = r.m.castle[0];
    base[kind]=1;
    r.fitBase(0,base);
    const installed = r.m.castle[0];
    assert(before.freed && installed.v.length>before.v.length);
    base[kind]++;
    r.fitBase(0,base);
    assert.equal(r.m.castle[0],installed);
  }
  r.fitBase(0,{});
  assert.deepEqual(r.m.castle[0].v,east.v);
  assert.equal(r.m.castle[1],west);
});

function field(){
  const r=Object.create(WG.Renderer.prototype),parts=[],hits=[],rounds=[[],[],[]];
  Object.assign(r,{time:2,q:{parts:1},flashes:[],parts:{add(p){parts.push(p)},list:parts},
    queue:[],rays:[],beams:[],cam:{dist:110},roster:{hitDelay:new WeakMap()},scorch:new Uint8Array(1),
    m:{rounds:rounds.map(arr=>({push(...data){assert(data.every(Number.isFinite));arr.push(data)}}))},
    sparkle(x,y,z){hits.push({x,y,z})}});
  function step(dt,sim={}){
    r.time+=dt;
    for(const q of r.queue)if((q.t-=dt)<=0)q.f();
    r.queue=r.queue.filter(q=>q.t>0);
    for(const row of rounds)row.length=0;
    r.drawInterceptors(sim,1);
  }
  return {r,parts,hits,rounds,step};
}
const at=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<1e-5;
function along([x,y,z,yaw,,,,,,,,,size,,pitch],d){
  const m=size*d;
  return {x:x+m*Math.sin(yaw)*Math.cos(pitch),y:y+m*Math.sin(pitch),z:z+m*Math.cos(yaw)*Math.cos(pitch)};
}

test('laser pulse, Dome arc and Patriot decoy trail each have distinct endpoints and timing',()=>{
  for(const side of [0,1]){
    const origin=key=>WG.baseEmitter(side,key),{r,parts,hits,rounds,step}=field();
    const target={x:3,y:11,z:1},aim={tx:3,ty:11,tz:1};
    r.event({type:'intercept',side,defense:'laser',...origin('laser'),...aim});
    assert.equal(r.rays.length,1);
    assert(at(parts[0],origin('laser')) && at(hits.pop(),target));
    parts.length=0;
    const shell={x:side?-9:9,y:18,z:7,arc:2};
    r.event({type:'intercept',side,defense:'dome',...origin('dome'),...aim,tier:3,shell,flight:.36});
    step(0);
    assert(at(along(rounds[2][0],-1.22),origin('dome')));
    assert(at(along(rounds[0][0],0),shell));
    step(.18);
    assert(Math.abs(rounds[0][0][1]-16.5)<1e-5);
    assert.equal(hits.length,0);
    step(.17999);
    assert.equal(hits.length,0);
    step(.02);
    assert(rounds.every(list=>!list.length));
    assert(at(parts[0],origin('dome')) && at(hits.pop(),target));
    assert(parts.some(p=>p.y>target.y));
    const p=origin('patriot');
    for(const type of ['flare','sam']){
      parts.length=0;
      r.event({type,side:1-side,defense:'patriot',...target,tx:p.x,ty:p.y,tz:p.z,flight:.46});
      step(0);
      assert(at(along(rounds[2][0],-1.22),p));
      const [,,,yaw,,,,,,,,,size,flame,pitch]=rounds[2][0];
      assert(Math.abs(Math.sin(yaw)-(side?-1:1))<1e-6);
      assert(Math.abs(pitch+WG.baseMounts.patriot.tilt-Math.PI/2)<1e-6);
      assert(size>0&&flame>0);
      step(.25);
      const nozzle=along(rounds[2][0],-1.22);
      assert(parts.some(q=>q.add===1&&at(q,nozzle)));
      assert(parts.filter(q=>q.type===0).length>5);
      step(.20999);
      assert.equal(hits.length,0);
      step(.02);
      assert.equal(rounds[2].length,0);
      assert(parts.some(q=>at(p,q)));
      assert.equal(at(hits.pop(),target),type==='sam');
    }
    assert.equal(r.beams.length,0);
  }
});

test('Patriot tracks the fatal hit without premature fire, then the original crash deadline and site are preserved',()=>{
  for(const side of [0,1]){
    const sim=new WG.Sim(86),home=sim.k[side],enemy=sim.k[1-side];
    sim.phase='war';sim.day=16;
    sim.deploy(enemy,'ac130',16,18);
    enemy.hardware.ac130.flares=0;
    sim.drain();
    sim.defend(home,4);
    assert(!sim.drain().some(e=>e.type==='sam'));
    sim.fitDefense(home,'patriot');
    sim.defend(home,4);
    const {r,step,hits,rounds}=field();
    for(const e of sim.drain())r.event(e);
    const wreck=sim.wreckage[0];
    step(0,sim);
    const delay=r.roster.hitDelay.get(wreck);
    assert.equal(delay,.46);
    sim.wreckStep(.4);step(.4,sim);
    assert.equal(hits.length,0);
    assert.equal(rounds[2].length,1);
    assert.equal(WG.crashPose(wreck,.4,delay).bank,wreck.bank);
    sim.wreckStep(.061);step(.061,sim);
    assert.equal(hits.length,1);
    assert(at(hits[0],WG.crashPose(wreck,delay,delay)));
    assert.equal(rounds[2].length,0);
    assert(at(WG.crashPose(wreck,wreck.duration,delay),WG.crashPose(wreck,wreck.duration)));
    assert.equal(sim.stats.airLosses,1);
  }
});

test('a campaign restart clears in-flight interceptors and delayed detonations',()=>{
  const {r,step,hits,rounds}=field();
  r.event({type:'intercept',side:0,defense:'dome',...WG.baseEmitter(0,'dome'),tx:12,ty:13,tz:5});
  step(.15);
  assert.equal(rounds[2].length,1);
  r.reset();step(1);
  assert.equal(rounds[2].length,0);
  assert.equal(hits.length,0);
});
