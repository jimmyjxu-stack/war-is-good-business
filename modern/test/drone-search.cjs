'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','traffic','roster'])require('../'+file+'.js');
const dt=WG.TUNE.STEP;

function emptySector(){
  const s=new WG.Sim(915);
  while(s.day<9){s.dawn();s.nextDay()}
  s.men.length=0;
  for(const k of s.k){k.alive=0;k.queue=k.acc=0}
  s.groundTargets=()=>[];
  s.drain();
  return s;
}
function soldier(s,x,z,side=1){
  const unit=s.spawn(side);
  return Object.assign(unit,{x,z,px:x,pz:z,hp:220});
}
function advance(s,until,limit=200){
  for(let i=0;i<limit&&!until();i++)s.fly(dt);
  assert(until(),'flight state not reached within '+(dt*limit)+' seconds');
}
function eventsFor(s,p){
  return s.drain().filter(e=>e.uid===p.uid).map(e=>e.type);
}
test('both racks launch without targets, orbit visibly and spend a finite fuel supply',()=>{
  for(const [slot,tier] of [[1,8],[3,7],[3,8]]){
    const s=emptySector(),k=s.k[0],item=s.item(slot,tier);
    if(slot===3)s.stock(k,item,1);
    else s.receiveTech(0,item);
    s.kingdom(k,dt);
    assert.equal(s.shots.length,1);
    const p=s.shots[0];
    assert(p.drone&&p.searching&&!p.diving);
    advance(s,()=>p.loitering);
    let arc=0;
    const fuel=p.fuel;
    for(let i=0;i<74;i++){
      const yaw=p.yaw,x=p.x,y=p.y,z=p.z;
      s.fly(dt);
      assert.deepEqual([p.px,p.py,p.pz],[x,y,z]);
      assert(p.loitering&&!p.done&&!p.diving);
      assert(Math.abs(Math.hypot(p.x-p.cx,p.z-p.cz)-p.radius)<1e-6);
      assert(Math.hypot(p.x-x,p.z-z)<.6);
      arc+=Math.atan2(Math.sin(p.yaw-yaw),Math.cos(p.yaw-yaw));
    }
    assert(Math.abs(arc)>2*Math.PI);
    assert(p.fuel<fuel);
    advance(s,()=>p.done);
    assert.equal(s.shots.length,0);
    assert.equal(p.fuel,0);
    assert.deepEqual(eventsFor(s,p),['shot','droneLost']);
  }
});
test('losing a lock before the dive allows reacquisition, but the attack only commits once',()=>{
  const s=emptySector(),target=soldier(s,20,0),friendly=soldier(s,2,3,0);
  s.launch(s.k[0],target,8,3,dt);
  const p=s.shots[0],uid=p.uid;
  s.fly(.5*p.T);target.dead=1;
  advance(s,()=>p.loitering);
  for(let j=0;j<14;j++)s.fly(dt);
  assert(!p.tgt&&p.loitering);
  const second=soldier(s,8,-4);
  advance(s,()=>p.tgt===second);
  assert.equal(p.uid,uid);
  s.fly(dt);second.hp=0;
  advance(s,()=>p.loitering);
  const third=soldier(s,10,2);
  advance(s,()=>p.diving);
  assert.equal(p.tgt,third);
  const impact=[p.x1,p.y1,p.z1];
  third.x+=12;third.dead=1;
  const decoy=soldier(s,17,11);
  advance(s,()=>p.done);
  assert.deepEqual([p.x,p.y,p.z],impact);
  assert.equal(friendly.hp,220);assert.equal(decoy.hp,220);
  assert.equal(s.shots.length,0);
  assert.deepEqual(eventsFor(s,p),['shot','dive','boom']);
});
test('search favors mobile targets near the front, then static assets only inside the sector',()=>{
  const s=emptySector();
  const far={kind:'ciws',x:32,y:8,z:0,hp:200},near={kind:'launcher',x:4,y:1,z:0,hp:150};
  const mobile={kind:'rover',x:13,y:1,z:-4,hp:90};
  s.groundTargets=()=>[far];
  s.launch(s.k[0],null,7,3,dt);
  const p=s.shots[0];
  advance(s,()=>p.loitering);
  for(let j=0;j<20;j++)s.fly(dt);
  assert(p.loitering&&!p.tgt);
  s.groundTargets=()=>[far,near,mobile];
  advance(s,()=>p.tgt);
  assert.equal(p.tgt,mobile);
  mobile.dead=true;
  advance(s,()=>p.tgt===near);
  advance(s,()=>p.done);
  assert.equal(p.y,near.y);
  assert.deepEqual(eventsFor(s,p),['shot','dive','boom']);
});
test('an orbiting drone can be shot down without a dive, impact or second loss',()=>{
  const s=emptySector();
  s.front=15;
  s.fitDefense(s.k[1],"ciws");
  s.launch(s.k[0],null,8,1,dt);
  const p=s.shots[0];
  advance(s,()=>p.loitering);
  for(let j=0;j<80&&!p.done;j++){
    s.defend(s.k[1],dt);s.fly(dt);
  }
  assert(p.done);
  assert.equal(s.shots.length,0);
  s.fly(10);
  assert.deepEqual(eventsFor(s,p),['shot','intercept']);
});
