'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','traffic','roster','models','satellite','renderer'])require('../'+file+'.js');

function scene(){
  const body={count:0,draws:0,clear(){this.count=0},draw(){this.draws++},upload(){},
    push(...args){this.count++;this.instance=args}};
  const satellite=new WG.Satellite(v=>{body.vertices=v;return body});
  const r=Object.assign(Object.create(WG.Renderer.prototype),{time:1,satellite});
  const s=new WG.Sim(86);
  s.drain();
  const attempt=side=>{s.brick(side);for(const event of s.drain())r.event(event)};
  return {s,r,body,satellite,attempt};
}

test('only a successful hardware shutdown starts a satellite pass, and reset clears it',()=>{
  const {s,body,satellite,attempt}=scene();
  attempt(0);
  assert.equal(satellite.pass,null);
  assert.equal(body.vertices,undefined);
  s.k[0].dependency=s.k[1].dependency=50;
  attempt(1);
  attempt(0);
  assert.equal(satellite.pass.side,1);
  assert.equal(s.stats.bricks,1);
  satellite.fill(1.7,[],{dist:110});
  satellite.draw();
  assert.equal(body.draws,1);
  assert.equal(body.count,1);
  const positions=[];
  for(let i=0;i<body.vertices.length;i+=16)positions.push(body.vertices[i]);
  const span=Math.max(...positions)-Math.min(...positions);
  assert(span>5&&span<6.59,'keep the array narrower than the smaller breacher');
  satellite.reset();
  satellite.draw();
  assert.equal(body.draws,1);
  assert.equal(body.count,0);
});

test('both passes cross the field, pulse towards the selected roof dish and finish cleanly',()=>{
  for(const side of [0,1]){
    const {s,body,satellite,attempt}=scene();
    s.k[side].dependency=100;
    attempt(side);
    const [x,y,z]=satellite.pass.target,dir=side?-1:1;
    const hull=WG.Models.castle(side),base=-dir*WG.World.CASTLE_X;
    let closest=Infinity;
    for(let i=0;i<hull.length;i+=16)closest=Math.min(closest,Math.hypot(
      x-base-dir*hull[i],y-WG.World.height(base,0)+.1-hull[i+1],z-dir*hull[i+2]));
    assert(closest<.17,'signal missed dish feed');
    let last=-Infinity,pulses=0,active=false;
    for(let frame=0;frame<150;frame++){
      const lines=[];
      satellite.fill(1+frame/60,{push(...args){lines.push(args)}},{dist:116});
      if(frame>=138){
        assert.equal(lines.length,0);
        assert.equal(body.count,0);
        continue;
      }
      const [sx,sy]=body.instance;
      assert(sx*dir>last&&sy>17);
      last=sx*dir;
      assert(lines.length<100&&lines.every(l=>l.every(Number.isFinite)));
      // Count the moving pulse reaching each dish using the expanding rings.
      const ripple=lines.some(l=>Math.abs(l[1]-y)<1e-6&&Math.hypot(l[0]-x,l[2]-z)<3.1);
      if(ripple&&!active)pulses++;
      active=ripple;
    }
    assert.equal(pulses,3);
    assert.equal(satellite.pass,null);
  }
});
