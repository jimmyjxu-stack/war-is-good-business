'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
for(const file of ['engine','sim','tech','traffic','roster','models','renderer'])require('../'+file+'.js');
const types=['carrier','quad','ac130'];
globalThis.rosterBytes=fs.readFileSync(__dirname+'/../roster.bin');
function mesh(v){
  return {v,count:0,data:[],clear(){this.count=this.data.length=0},
    push(...values){assert(values.every(Number.isFinite));this.data.push(values);this.count++},upload(){}};
}
test('both aircraft sets fly in the roster, with distinct rotors, markings, scale and cloak',()=>{
  const r=new WG.Roster(mesh),s=new WG.Sim(821);
  s.phase='war';s.day=16;
  for(const k of s.k)for(const [index,id] of types.entries()){
    s.deploy(k,id,12+index*2,16);
    k.hardware[id].cloaked=id==='quad'&&k.i===1;
  }
  r.fill(s,1,.05);
  const lengths=[];
  for(const [index,id] of types.entries()){
    const {v,data}=r.models[id],rotors=new Set();
    let lo=Infinity,hi=-Infinity,paint=0;
    for(let j=0;j<v.length;j+=16){
      if(v[j+10]===(id==='ac130'?45:44))rotors.add(v.slice(j+11,j+14).join());
      lo=Math.min(lo,v[j+2]);hi=Math.max(hi,v[j+2]);paint+=v[j+9];
    }
    assert(v.every(Number.isFinite)&&paint>0);
    assert.equal(rotors.size,index===0?2:4);
    assert.equal(data.length,2);
    assert.notDeepEqual(data[0].slice(8,11),data[1].slice(8,11));
    assert.equal(data[0][13],0);assert.equal(data[1][13],id==='quad'?-5:0);
    lengths.push((hi-lo)*data[0][12]);
  }
  assert(lengths[1]<4.6&&lengths[0]>lengths[1]&&lengths[2]>lengths[0]);
  s.k[1].hardware.quad.cloaked=false;
  r.fill(s,1,.05);assert.equal(r.models.quad.data[1][13],0);
});
test('flight tangents, inward side fire, barrel tips and aircraft retirement',()=>{
  const r=new WG.Roster(mesh),s=new WG.Sim(925);
  s.phase='war';s.day=16;
  for(const k of s.k)for(const [i,kind] of types.entries())s.deploy(k,kind,12+2*i,16);
  r.fill(s,0,.05);
  for(const side of [0,1])for(const kind of types){
    const {v,data}=r.models[kind],scale=data[side][12];
    for(const pod of kind==='quad'?[-1,0,1]:[0]){
      const lip=WG.airMuzzle({kind,x:0,y:0,z:0},pod);
      let distance=Infinity;
      for(let i=0;i<v.length;i+=16)
        distance=Math.min(distance,Math.hypot(lip.x-v[i]*scale,lip.y-v[i+1]*scale,lip.z-v[i+2]*scale));
      assert(distance<.16,kind+' muzzle or bay at the model');
    }
    for(let t=0;t<16;t+=.25){
      const p=WG.airPose(kind,side,t),q=WG.airPose(kind,side,t+.0001);
      assert(Math.cos(Math.atan2(q.x-p.x,q.z-p.z)-p.yaw)>.99999);
      const muzzle=WG.airMuzzle({kind,...p});
      if(kind==='ac130')assert((muzzle.x-p.x)*p.x+(muzzle.z-p.z)*(p.z+3)<0);
      const w={...p,side,kind,flight:t,duration:1.1};
      const crash=WG.crashPose(w,w.duration);
      assert(Math.abs(crash.y-WG.World.height(crash.x,crash.z))<1e-6);
    }
    s.retire(s.k[side],s.k[side].hardware[kind]);
  }
  r.fill(s,0,.05);
  for(const kind of types)assert.equal(r.models[kind].count,0);
});
test('flare diverts the missile, final strike reaches the aircraft, escort uses local muzzle',()=>{
  const r=Object.create(WG.Renderer.prototype),hits=[];
  Object.assign(r,{q:{parts:1},parts:{add(){}},beams:[],queue:[],time:2,light(){},sparkle(...p){hits.push(p)}});
  const u={x:3,y:19,z:7,yaw:.2,tx:-34,ty:4,tz:-7,side:0};
  for(const type of ['flare','sam']){
    r.event({...u,type});
    for(const event of r.queue.splice(0))event.f();
  }
  assert.notDeepEqual(hits[0].slice(0,3),[3,19,7]);
  assert.deepEqual(hits[1].slice(0,3),[3,19,7]);
  r.event({...u,type:'intercept',escort:true});
  assert(r.beams.length>0&&r.beams.every(b=>b.x===3&&b.y===19&&b.z===7));
});
