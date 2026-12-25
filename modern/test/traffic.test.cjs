'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
require('../engine.js');
require('../sim.js');
require('../tech.js');
require('../traffic.js');
const {TRAFFIC:g, TUNE:t, World:world, truckPose, moveTraffic}=globalThis.WG;
const speed=t.WAGON_SPEED/world.ROAD_LEN, pressSpeed=1.625/24;

// Covered volume of every truck model, including mirrors and cargo. Test
// true oriented rectangles rather than a center distance that misses turns.
function checker(scale){
  const length=(g.front-g.rear)*scale/2, width=g.halfWidth*scale;
  const offset=(g.front+g.rear)*scale/2;
  let minimum=Infinity, frames=0, pairs=0;
  function bounds(p){
    const u=Math.sin(p.yaw),v=Math.cos(p.yaw);
    return {x:p.x+u*offset,z:p.z+v*offset,u,v};
  }
  function compare(a,b){
    const x=a.x-b.x,z=a.z-b.z;
    if(x*x+z*z>49)return;
    const c=Math.abs(a.u*b.u+a.v*b.v),s=Math.abs(a.u*b.v-a.v*b.u);
    const long=length*(1+c)+width*s,short=width*(1+c)+length*s;
    const gap=Math.max(
      Math.abs(x*a.u+z*a.v)-long, Math.abs(x*a.v-z*a.u)-short,
      Math.abs(x*b.u+z*b.v)-long, Math.abs(x*b.v-z*b.u)-short
    );
    pairs++;
    minimum=Math.min(minimum,gap);
    if(!(gap>.3))assert.fail('Truck clearance '+JSON.stringify({a,b,gap}));
  }
  function verify(wagons){
    // Include the parked, held and queued fleet at each render interpolation.
    for(let frame=0;frame<=8;frame++){
      const cars=wagons.map(s=>bounds(truckPose(s,frame/8)));
      for(let j=0;j<cars.length;j++)for(let k=0;k<j;k++)compare(cars[j],cars[k]);
      frames++;
    }
  }
  return {bounds,compare,verify,stats:()=>({frames,pairs,minimum})};
}
function fixture(){
  const wagons=Array.from({length:7},(_,i)=>({i,state:'idle',side:0,t:0,pt:0,good:0}));
  return {wagons,job:{side:0},issued:0,paid:0,press:0,refused:0,finished:0,commissions:0,
    count(){this.commissions++},
    deliver(s){assert(s.good>=0&&!s.paid&&!s.denied);s.paid=true;this.paid++},
    emit(name){assert.equal(name,'home');this.finished++},
    dispatch(s,side,good){
      assert.equal(s.state,'idle');
      Object.assign(s,{state:'out',side,good,paid:false,denied:false,held:false});
      if(good<0)this.press++;
      this.issued++;
    }
  };
}
test('both routes clear all possible headways, opposite lanes and parking spaces',ctx=>{
  // A margin above the render scale accounts for body roll and suspension.
  const check=checker(g.scale+.03),distanceStep=.01;
  const parking=fixture().wagons.map(s=>check.bounds(truckPose(s)));
  const samples=[];
  const gap=Math.floor(g.gap/distanceStep);
  for(let side=0;side<2;side++){
    const row=[];
    for(let i=0;i<=Math.ceil(g.routeLength/distanceStep);i++){
      const d=Math.min(i*distanceStep,g.routeLength);
      const p=truckPose({state:'out',side,trip:{side,started:true,at:d,before:d}});
      const box=check.bounds(p);
      row.push(box);
      for(const space of parking)check.compare(box,space);
    }
    for(let i=0;i<row.length;i++)for(let j=i+gap;j<row.length;j++)check.compare(row[i],row[j]);
    samples.push(row);
  }
  for(const a of samples[0])for(const b of samples[1])check.compare(a,b);
  ctx.diagnostic(JSON.stringify(check.stats()));
});
test('a held convoy queues, releases and settles every order exactly once',()=>{
  const f=fixture(),check=checker(g.scale);
  const tick=(rate=speed)=>{moveTraffic(f,t.STEP,rate,pressSpeed);check.verify(f.wagons)};
  for(const w of f.wagons)f.dispatch(w,0,0);
  for(let i=0;i<32;i++)tick();
  const lead=f.wagons[0],at=lead.t;
  lead.held=true;
  for(let i=0;i<260;i++)tick(speed*2*1.14**3);
  assert.equal(lead.t,at);assert.equal(f.paid,0);
  assert(f.wagons.some(w=>truckPose(w).queued));
  assert(f.wagons.some(w=>w!==lead&&!truckPose(w).parked));
  lead.held=false;
  for(let i=0;i<420;i++)tick();
  assert.equal(f.paid,7);assert.equal(f.commissions,7);assert.equal(f.finished,7);
  f.dispatch(lead,1,-1);
  let steps=0;
  while(lead.state!=='idle'&&steps<600){tick();steps++}
  assert.equal(steps*t.STEP,24);assert.equal(f.paid,7);
});
test('seven-truck stress includes maximum turbo, floods, detours, variable speed, confiscations and press convoys',ctx=>{
  const check=checker(g.scale),r=WG.rng(413058);
  const f=fixture();
  let holds=0;
  function tick(rate=speed){moveTraffic(f,t.STEP,rate,pressSpeed);check.verify(f.wagons)}
  for(let cycle=0;cycle<24;cycle++){
    for(let i=0;i<3600;i++){
      const rate=speed*(1.14**(cycle%4))*(i%101<54?2:.75)*(cycle%2?.8:1);
      for(const w of f.wagons){
        if(w.state==='idle'&&r()<.5){
          const side=cycle%3===2?+(r()>.5):cycle%3;
          f.dispatch(w,side,r()<.105?-1:Math.floor(r()*4));
        }
        if(w.state==='out'&&w.good>=0&&!w.held&&w.t>.08&&w.t<.8&&r()<.006){
          w.held=true;holds++;
        }
        if(w.held&&r()<.04){
          w.held=false;
          if(r()<.4){w.state='back';w.denied=true;f.refused++}
        }
      }
      tick(rate);
    }
    for(const w of f.wagons)w.held=false;
    for(let i=0;i<1200&&f.wagons.some(w=>w.state!=='idle');i++)tick();
    assert(f.wagons.every(w=>w.state==='idle'),'queue failed to drain after releasing the checkpoint');
    assert.equal(f.issued,f.finished);
    assert.equal(f.issued,f.paid+f.press+f.refused);
  }
  const {issued,finished,paid,press,refused}=f;
  ctx.diagnostic(JSON.stringify({...check.stats(),issued,finished,paid,press,refused,holds}));
});
