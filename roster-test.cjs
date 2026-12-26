'use strict';
for(const m of ['engine','sim','tech','traffic','roster'])require('./modern/'+m+'.js');
const fs=require('fs'), assert=require('node:assert/strict');
globalThis.rosterBytes=fs.readFileSync(__dirname+'/modern/roster.bin');
const expected=require('./forge/catalog.json').map(a=>a[0]);
const seen=new Set();
function mesh(verts,max,index){
  const n=verts.length/16;
  assert(verts.every(Number.isFinite));
  assert(index.every(i=>i<n));assert.equal(index.length%3,0);
  for(let i=0;i<verts.length;i+=16)assert(Math.abs(Math.hypot(verts[i+3],verts[i+4],verts[i+5])-1)<1e-6);
  return {verts,n,index,count:0,data:[],
    clear(){this.count=0;this.data=[]},
    push(...args){assert.equal(args.length,16);assert(args.every(Number.isFinite));this.data.push(args);assert(++this.count<=max)},
    upload(){assert(this.count>0)},draw(){assert(this.count>0)},free(){}};
}
const r=new WG.Roster(mesh);let maxTris=0;
function test(sim,d=105){
  r.fill(sim,sim.time,.03,.5,{dist:d});r.draw();
  let count=0;
  for(const [key,m]of Object.entries(r.models)){
    assert.equal(m.count>0,r.active.includes(m));
    if(!m.count)continue;
    if(key.endsWith("-ciws"))assert(sim.k[key.startsWith("east")?0:1].base.ciws);
    seen.add(key);count+=m.count*m.index.length/3;
    if(key.startsWith('truck-')) {
      assert(m.data.every(data=>data[12]===WG.TRAFFIC.scale));
      for(let j=0;j<m.verts.length;j+=16) {
        assert(m.verts[j+2]<=WG.TRAFFIC.front&&m.verts[j+2]>=WG.TRAFFIC.rear&&Math.abs(m.verts[j])<=WG.TRAFFIC.halfWidth);
      }
    }
  }
  if(d>70)maxTris=Math.max(maxTris,count);
}
for(let day=1;day<=10;day++){
 const sim=new WG.Sim(day);
 sim.day=day;sim.phase='war';sim.clock=10;
 for(const s of sim.men){
   sim.equip(s,1,day);
   if(day>1)sim.equip(s,2,day);
 }
 for(const k of sim.k){
   // Exercise the bare base first, then both faction-specific purchased guns.
   assert.equal(k.base.ciws,0);
   if(day>=4)sim.fitDefense(k,'ciws');
   for(let slot=0;slot<4;slot++) {
     const item=sim.item(slot,day);
     if(!item)continue;
     sim.receiveTech(k.i,item);
     if(slot===3) sim.stock(k,item,12);
   }
   if(day>4)k.ram={x:k.i?28:-28,z:-1,px:k.i?28:-28,hp:200,max:200,ph:0,hit:1,s:k.i};
 }
 sim.wagons=Array.from({length:4},(_,i)=>Object.assign(sim.newWagon(i),{good:i,state:'out',side:i%2,load:sim.item(i,day)}));
 for(let i=0;i<80;i++){
   sim.step(WG.TUNE.STEP);
   if(i%10===0)test(sim,[105,15,45][i%3]);
 }
}
assert.deepEqual(expected.filter(name=>!seen.has(name)),[]);
// One projectile, one aircraft. Timers and parked launchers must never create
// sky meshes, even if a save contains support timers from the earlier build.
const flight=new WG.Sim(77);
flight.phase='war';flight.day=8;flight.men.length=0;
const flying=()=>r.models.drone.count+r.models.propDrone.count+r.models.swarm.count;
const carrier=r.models['swarm-carrier'].verts;
for(let i=0;i<carrier.length;i+=16)assert(![45,46,47].includes(carrier[i+10]));
for(const k of flight.k){
  k.air.drone=30;k.air.swarm=30;
  assert.equal(WG.airPose('drone',k.i,3),null);
  assert.equal(WG.airPose('swarm',k.i,3),null);
  const sockets=new Set();
  const base=WG.World.CAMP[k.i];
  for(let port=0;port<6;port++){
    const p=WG.dronePort(k.i,port);
    sockets.add([p.x,p.y,p.z].join());
    assert.deepEqual(p,WG.dronePort(k.i,port+6));
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    let d=Infinity;
    for(let i=0;i<carrier.length;i+=16){
      const x=base.x+.61*(carrier[i]*c+carrier[i+2]*s);
      const z=base.z+.61*(-carrier[i]*s+carrier[i+2]*c);
      const y=WG.World.height(base.x,base.z)+.61*carrier[i+1];
      d=Math.min(d,Math.hypot(x-p.x,y-p.y,z-p.z));
    }
    assert(d<.04,'Port should sit within the visible launch cell');
  }
  assert.equal(sockets.size,6);
}
test(flight);assert.equal(flying(),0);
for(const [tier,slot,key] of [[7,3,'propDrone'],[8,3,'swarm'],[8,1,'drone'],[9,1,'swarm'],[10,1,'swarm']]){
  const shot=flight.shots.length;
  const k=flight.k[shot%2];
  flight.launch(k,{x:k.i?-4:4,z:-3,hp:99},tier,slot,WG.TUNE.STEP);
  const p=flight.shots.at(-1);
  flight.moveShot(p,p.T*.37);test(flight);
  assert.equal(flying(),shot+1);
  const [x,y,z,yaw,,,,,,,,,,,pitch]=r.models[key].data.at(-1);
  assert.equal(x,(p.px+p.x)/2);assert.equal(y,(p.py+p.y)/2);assert.equal(z,(p.pz+p.z)/2);
  assert.equal(yaw,p.yaw);assert.equal(pitch,p.pitch);
}
flight.shots[1].done=true;test(flight);assert.equal(flying(),4);
for(const shot of flight.shots){
  if(shot.done)continue;
  flight.moveShot(shot,shot.T*.55);assert(shot.diving&&shot.pitch<0);
}
test(flight);assert.equal(flying(),4);
for(const shot of flight.shots)if(!shot.done)flight.moveShot(shot,shot.T);
test(flight);assert.equal(flying(),0);
flight.shots.length=0;test(flight);assert.equal(flying(),0);
// Check the simulated muzzle against the two corresponding glTF barrel
// vertices transformed with the same pivot order as the draw stream.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
for(const side of [0,1]){
  const sign=side?-1:1;
  const model=r.models[side?'west-tank':'east-tank'];
  for(const x of [-36,-20,-7,0,19,34])for(const slope of [-.3,.09,.28]){
    const ram=flight.k[side].ram={x,px:x,z:-1,hit:9,fire:9,ph:0};
    const end={x:x+sign*11,y:.92,z:slope*28};
    Object.assign(ram,WG.tankAim(side,ram,end.x,end.y,end.z));
    let muzzle=WG.tankMuzzle(side,ram),ray=WG.tankAim(side,ram,muzzle.x,muzzle.y,muzzle.z);
    assert(Math.abs(Math.sin(ray.yaw-ram.yaw))<1e-7&&Math.abs(ray.pitch-ram.pitch)<1e-7);
    const range=distance(end,muzzle);
    assert(distance(end,{
      x:muzzle.x+range*Math.sin(ram.yaw)*Math.cos(ram.pitch),
      y:muzzle.y+range*Math.sin(ram.pitch),
      z:muzzle.z+range*Math.cos(ram.yaw)*Math.cos(ram.pitch)
    })<1e-7,'Muzzle should point along sight line');
    for(const fired of [9,.06,.36]){
      ram.fire=fired;
      r.fill(flight,flight.time,.05,1,{dist:15});
      const data=model.data[0],target=WG.tankMuzzle(side,ram);
      const [X,Y,Z,yaw,,pitch,kick,,,,,,scale,az,elev]=data;
      assert(Math.abs(distance(muzzle,target)-(fired===.06?.47*scale:0))<1e-7);
      const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
      let nearest=Infinity;
      const v=model.verts;
      for(let j=0;j<v.length;j+=16){
        if(v[j+10]!==51)continue;
        let p=v[j],q=v[j+1]-v[j+12],s=v[j+2]-v[j+13];
        [q,s]=rot(q,s,.028-pitch);
        q+=v[j+12]-.47*kick*Math.sin(pitch);
        s+=v[j+13]-.47*kick*Math.cos(pitch);
        [p,s]=rot(p,s+.291,-az);
        [q,s]=rot(q,s-.291,-elev);
        [p,s]=rot(p,s,-yaw);
        nearest=Math.min(nearest,distance(target,{x:X+scale*p,y:Y+scale*q,z:Z+scale*s}));
      }
      assert(nearest<.125,'Muzzle missing gun barrel '+nearest);
    }
  }
}
// Reconstruct the center of the launcher lip at each LOD, transform it
// through the mirrored shoulder and ensure that shots leave that position.
const rangeTest=new WG.Sim(52);
rangeTest.phase='war';rangeTest.men.length=0;
for(const side of [0,1]){
  const m=rangeTest.spawn(side,1);
  Object.assign(m,{x:-6,z:0,px:-6,pz:0,weapon:3,ph:1.51,mv:.32,size:1.04});
  for(const dist of [17,100]){
    const tube=dist===17?r.models.atTube:r.models.atTubeFar;
    const soldier=r.infantry[side][0][dist===17?2:0];
    const v=tube.verts;
    let tip=0;
    for(let i=0;i<v.length;i+=16)if(v[i+10]===52)tip=Math.max(tip,v[i+2]);
    Object.assign(m,{atAmmo:1,atAim:false,atFlash:99});
    r.fill(rangeTest,0,.01,1,{dist});
    assert.equal(tube.count,1);assert.equal(tube.data[0][5],1);
    assert.equal(soldier.data[0][13],3,'Rifle stays in hand when carrying a slung tube');
    for(const yaw of [-2.87,.51,1.75])for(const atPitch of [-.23,.11]){
      Object.assign(m,{atAim:true,yaw,atPitch});
      r.fill(rangeTest,0,.01,1,{dist});
      const [x,y,z,a,,sling,pitch,,,,,,size,tag]=tube.data[0];
      assert.equal(sling,0);assert.equal(pitch,atPitch);
      assert.equal(tag,side?-8:-9);assert.equal(soldier.data[0][13],tag);
      const forward=v[13]+tip*Math.cos(pitch),lateral=(side?1:-1)*v[11];
      const lip={x:x+size*(Math.cos(a)*lateral+Math.sin(a)*forward),
        y:y+size*(v[12]+tip*Math.sin(pitch)),z:z+size*(Math.cos(a)*forward-Math.sin(a)*lateral)};
      assert(distance(lip,WG.atMuzzle(m))<1e-6);
    }
    Object.assign(m,{atAmmo:0,atAim:false,atFlash:.11});
    r.fill(rangeTest,0,.01,1,{dist});assert.equal(tube.count,1);
    m.atFlash=.35;
    for(const alpha of [0,.5,1]){
      r.fill(rangeTest,0,.01,alpha,{dist});
      assert.equal(tube.count,0);assert.equal(soldier.data[0][13],3);
    }
  }
  rangeTest.men.length=0;
}
// A clockwise and a counterclockwise search should bank in opposite
// directions. Update T naturally on acquisition and level off for the dive.
for(const port of [0,1]){
  rangeTest.shots.length=0;rangeTest.k[0].dronePort=port;
  rangeTest.launch(rangeTest.k[0],null,8,3,.05);
  const shot=rangeTest.shots[0];
  let gotBank=false,gotDive=false;
  while(shot.t<5){
    if(rangeTest.moveShot(shot,.05))break;
    r.fill(rangeTest,0,.01,1,{dist:18});
    const roll=r.models.swarm.data[0][15];
    if(shot.loitering&&shot.t-shot.orbitStart>.35){
      assert(roll*shot.orbitSign<-.68);
      gotBank=true;
      if(!rangeTest.men.length)Object.assign(rangeTest.spawn(1,1),{x:shot.x+4,z:shot.z-2});
    }
    if(shot.diving){assert(Math.abs(roll)<.05);gotDive=true;}
  }
  assert(gotBank&&gotDive);
  rangeTest.men.length=0;
}
console.log('Pass',seen.size,'meshes,',maxTris,'peak strategic triangles');
