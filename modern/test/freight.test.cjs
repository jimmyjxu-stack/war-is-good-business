'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
require('../engine.js');
require('../traffic.js');
require('../freight.js');

const {Freight,TRAFFIC,World}=WG;
const {sin,cos,abs}=Math;
const length=TRAFFIC.front*TRAFFIC.scale,width=TRAFFIC.halfWidth*TRAFFIC.scale;
const center=z=>World.SERVICE_X+6*WG.smooth(53,79,z);

// Project both truck rectangles, including the mirrors, onto each local axis.
// The larger bumper overhang is used at both ends as a safety margin.
function separated(a,b){
  const other=b.yaw??0;
  return [a.yaw,a.yaw+Math.PI/2,other,other+Math.PI/2].some(theta=>{
    const d=abs((b.x-a.x)*sin(theta)+(b.z-a.z)*cos(theta));
    const extent=(h,w,yaw)=>h*abs(cos(theta-yaw))+w*abs(sin(theta-yaw));
    return d>extent(length,width,a.yaw)+extent(b.h??length,b.w??width,other)+.08;
  });
}

test('factory trucks clear each other, the unloading doors, crates and guide posts',()=>{
  const obstacles=[{x:0,z:42.8,w:10,h:4.47},{x:8.47,z:48.98,w:1.44,h:1.13}];
  for(const side of [-1,1])for(let z=44;z<=74;z+=6){
    if(side===1&&z===50)continue;
    obstacles.push({x:center(z)+3.29*side,z,w:.1,h:.1});
  }
  let passing=false;
  for(let frame=0;frame<Freight.period*60;frame++){
    const trucks=Freight.poses(frame/60);
    for(const p of trucks){
      assert(p.z-length*abs(cos(p.yaw))-width*abs(sin(p.yaw))>47.35,'truck entered dispatch area');
      for(const block of obstacles)assert(separated(p,block),'obstruction at '+block.x+', '+block.z);
      for(const q of trucks)if(p!==q){
        assert(separated(p,q),'two resupply trucks overlap');
        if(p.z<65&&abs(p.z-q.z)<1)passing=true;
      }
      if(p.z>=56){
        assert((p.loaded?1:-1)*(p.x-center(p.z))>0,'wrong side of road');
        for(const axle of [-2.67,-1.24,2.31])for(const side of [-1,1]){
          const along=axle*TRAFFIC.scale,across=side*.74;
          const x=p.x+along*sin(p.yaw)+across*cos(p.yaw),z=p.z+along*cos(p.yaw)-across*sin(p.yaw);
          assert(abs(x-center(z))<2.56,'wheel off asphalt');
          const road=.218-4.38*Math.max(0,Math.min(1,(z-53)/24));
          assert(abs(p.y+sin(p.pitch)*along-road)<.1,'wheel missed grade');
        }
      }
    }
  }
  assert(passing,'no two-way traffic');
});

test('each truck arrives loaded, reverses, unloads once and departs empty without teleporting',()=>{
  const history=new Map(),unloads=[],backing=new Set();
  for(let frame=0;frame<Freight.period*60;frame++){
    const t=frame/60,trucks=Freight.poses(t);
    for(const bay of [-1,0,1]){
      const p=trucks.find(truck=>truck.bay===bay),q=history.get(bay);
      history.set(bay,p);
      if(!p){
        if(q)assert(!q.loaded&&q.z>126,'truck disappeared in view');
        assert.equal(Freight.door(t,bay),0);
        continue;
      }
      if(!q&&frame>0)assert(p.loaded&&p.z>126,'truck appeared on the map');
      if(q){
        assert(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.17,'truck jumped');
        assert(abs(p.yaw-q.yaw)<.03,'cab snapped');
        assert(p.transfer>=q.transfer);
        if(p.distance<q.distance){
          assert(p.loaded&&p.z<53,'unexpected reverse');
          backing.add(bay);
        }
        if(q.loaded&&!p.loaded)unloads.push(bay);
      }
      if(p.transfer>0&&p.transfer<1){
        assert.equal(Freight.door(t,bay),1);
        assert(p.docked&&p.z===49.7&&p.x===bay*4.45&&p.yaw===0);
      }
    }
  }
  assert.deepEqual([...backing],[-1,0,1]);
  assert.deepEqual(unloads,[-1,0,1]);
});

test('factory truck instances use fleet scale, roll, transfer the pallet and respect culling',()=>{
  const truck={},models={'truck-weapons':truck};
  function draw(time,visible=1){
    const instances=[];
    Freight.fill(models,time,null,(...args)=>instances.push(args),()=>visible);
    return instances;
  }
  assert.deepEqual(draw(8.5,-1),[]);
  const a=draw(7.45)[0],b=draw(8.5)[0],c=draw(9.8)[0];
  assert.equal(a[0],truck);
  assert.equal(a[6],TRAFFIC.scale);
  assert.equal(a[7],b[7]);
  assert.notEqual(draw(4)[0][7],a[7]);
  assert.equal(a[8],0);
  assert(b[8]>0&&b[8]<c[8]);
  assert.equal(a[10],1);
  assert.equal(c[10],0);
  const next=draw(8.5+Freight.period)[0];
  assert.deepEqual(next.slice(0,7),b.slice(0,7));
  assert(abs(next[8]-b[8])<1e-10);
});
