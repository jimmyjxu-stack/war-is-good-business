'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
for(const file of ['engine','sim','tech','traffic','roster','models','renderer'])require('../'+file+'.js');

test('all mechs fire through the visible emitter, including traverse, recoil and gait',()=>{
  for(const tier of [11,12,13,14,16]){
    const v=WG.Models.mech(tier);
    assert(v.every(Number.isFinite));
    let lip=-Infinity;
    for(let i=0;i<v.length;i+=16)if(v[i+10]===25)lip=Math.max(lip,v[i+2]);
    for(const s of [0,1])for(const atk of [0,.06,.36])for(const pitch of [-.43,.06]){
      const m={s,tier,x:6,z:-3,yaw:s?-1.9:1.38,pitch,walk:.47,mv:.8,atk};
      const [x,y,z,body,,traverse,lift,kick,,,,,scale,,,angle]=WG.mechPose(m);
      const vehicle=tier===11||tier===16,yaw=body+(vehicle?traverse:0);
      const reach=scale*(lip+kick),muzzle=WG.mechMuzzle(m);
      assert(Math.hypot(
        x+Math.sin(yaw)*Math.cos(angle)*reach-muzzle.x,
        y+WG.mechPivot(tier)+(vehicle?0:lift*scale)+Math.sin(angle)*reach-muzzle.y,
        z+Math.cos(yaw)*Math.cos(angle)*reach-muzzle.z
      )<1e-5);
    }
  }
});

for(const tier of [11,16])test('tier '+tier+' wheels track signed movement while the turret pivots to either flank',()=>{
  const v=WG.Models.mech(tier),hubs=new Set();
  for(let i=0;i<v.length;i+=16)if(v[i+10]===26)hubs.add([v[i+12],v[i+13]].join());
  assert.equal(hubs.size,tier===11?6:10);
  for(const s of [0,1]){
    const dir=s?-1:1,m={s,tier,x:-dir*15,z:-6,yaw:dir*Math.PI/2};
    const start=WG.mechPose(m)[4];
    for(const delta of [-.9,0,1.4]){
      m.x=dir*(delta-15);
      m.yaw=-dir*2.38;
      const [,,,body,spin,traverse,,,,,,,size]=WG.mechPose(m);
      assert.equal(body,dir*Math.PI/2);
      assert(Math.abs(body+traverse-m.yaw)<1e-6);
      assert(Math.abs((spin-start)*(tier===11?.334:.314)*size-delta)<1e-6);
    }
  }
});

test('walker soles stay planted through the support stroke on both sides',()=>{
  for(const tier of [12,13,14])for(const s of [0,1]){
    const size=WG.mechScale(tier),dir=s?-1:1,dog=tier===12;
    const span=dog?1.36:2.16,width=dog?.403:tier===13?.323:.46;
    const link=dog?.562:.84,offset=dog?.688:0;
    for(const leg of [-1,1]){
      for(const u of [0,.14,.27,.43,.5]){
        const m={s,tier,x:dir*u*span*size,z:3,yaw:dir*Math.PI/2,walk:size*(leg>0?span*.5:0)+u*span*size,mv:1};
        const [x,y,z,,l0,r0,bob,,,,,,,l1,r1]=WG.mechPose(m);
        const [hip,knee]=leg<0?[l0,l1]:[r0,r1];
        const X=x+dir*size*((offset?0:-.09)+link*(Math.sin(hip)+Math.sin(knee)));
        const Y=y+size*((dog?.906:1.32)+bob-link*(Math.cos(hip)+Math.cos(knee)));
        const ground=d=>WG.World.height(X+d*dir*size*offset,z-dir*size*width*leg*d);
        assert(Math.abs(X-dir*size*span*.25)<1e-5);
        assert(Math.abs(Y-(offset?(ground(1)+ground(-1))*.5:ground(1)))<1e-5);
      }
    }
  }
});

test('both operations remove old particle trails and pending impacts before new effects',()=>{
  for(const kind of ['emp','nuke']){
    const r=Object.create(WG.Renderer.prototype),old={};
    Object.assign(r,{time:1,q:{parts:1},beams:[old],rays:[old],flashes:[old],queue:[old],
      parts:{list:[old],add(p){this.list.push(p)}},SW:124,SH:76,scorch:new Float32Array(124*76)});
    r.event({type:'operation',kind});
    for(const list of [r.parts.list,r.beams,r.rays,r.flashes,r.queue])assert(!list.includes(old));
    assert.equal(r.pulse.emp,kind==='emp');
    r.reset();
    assert(!r.pulse&&!r.parts.list.length&&!r.queue.length);
  }
});
