'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','traffic','roster','models','renderer'])require('../'+file+'.js');

test('gun follows an inbound mortar before firing and its tracer train reaches one visible airburst',()=>{
  const s=new WG.Sim(86);
  s.day=3;
  s.advanceSystems();
  const west=s.k[1];
  s.fitDefense(west,'ciws');
  s.launch(s.k[0],{x:32,z:2},3,3,.05);
  const gun=west.ciws,initial=gun.ammo,events=[],bearings=new Set(),elevations=new Set();
  for(let i=0;i<70;i++){
    s.defend(west,.05);
    s.fly(.05);
    events.push(...s.drain().filter(e=>e.type==='intercept'));
    if(!events.length){
      assert.equal(gun.ammo,initial);
      bearings.add(gun.yaw);
      elevations.add(gun.pitch);
    }
  }
  assert.ok(bearings.size>5&&elevations.size>5);
  assert.equal(events.length,1);
  assert.equal(gun.ammo,initial-1);
  const [e]=events,shells=[],traces=[],hits=[];
  assert.ok(e.shell&&e.flight>0);
  const r=Object.assign(Object.create(WG.Renderer.prototype),{
    time:0,bursts:[],cam:{dist:110},light(){},parts:{add(){}},
    m:{rounds:[{push(...p){shells.push(p)}}],tracers:{push(...p){traces.push(p)}}},
    interceptFlash(impact){hits.push(impact)}
  });
  r.gunBurst(e);
  r.time=e.flight*.8;
  r.drawBursts(s);
  assert.equal(shells.length,1);
  assert.ok(shells[0][0]>e.shell.x&&shells[0][0]<e.tx);
  assert.ok(traces.length>=6&&traces.every((p,i)=>!i||p[0]>traces[i-1][0]));
  assert.equal(hits.length,0);
  for(const time of [e.flight,e.flight+.08,e.flight+.25]){
    r.time=time;
    r.drawBursts(s);
  }
  assert.deepEqual(hits,[e]);
  assert.equal(shells.length,1);
  assert.equal(r.bursts.length,0);
});

test('both exhaust plumes animate within the remaining particle buffer',()=>{
  const r=Object.assign(Object.create(WG.Renderer.prototype),{q:{parts:1}});
  const data=new Float32Array(42*12).fill(-100);
  assert.equal(WG.Models.flues.length,2);
  assert.equal(r.exhaustStacks(data,2,8.2),42);
  assert.ok(data.subarray(0,24).every(x=>x===-100));
  assert.ok(data.every(Number.isFinite));
  const first=data.slice();
  r.exhaustStacks(data,2,8.25);
  for(const pos of [2,22])assert.notEqual(first[pos*12+1],data[pos*12+1]);
  assert.equal(r.exhaustStacks(data,41,8.3),42);
});
