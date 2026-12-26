'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const f of ['engine','sim','tech','traffic','roster'])require('../'+f+'.js');
const dt=WG.TUNE.STEP;
function field(day=4){
 const s=new WG.Sim(5);
 while(s.day<day){s.dawn();s.nextDay()}
 s.drain();s.men=[];
 s.letterT=s.eventT=90;
 for(const k of s.k)Object.assign(k,{alive:0,acc:0,queue:0,ramT:99,plague:100});
 return s;
}
function unit(s,side,x,z){
 return Object.assign(s.spawn(side,1),{x,px:x,z,pz:z,spd:1,size:1,lane:z,born:3,cd:0});
}
function heavy(s,side,x,z=-1){
 const yaw=side?-Math.PI/2:Math.PI/2;
 return s.k[side].ram={s:side,x,px:x,z,yaw,pyaw:yaw,pitch:0,ppitch:0,ph:0,hit:9,fire:0,hp:345,max:345};
}
function arm(s,side,tier){
 s.deliver({side,good:1,load:s.item(1,tier),price:100,cost:50});
}
test('weapon kits follow the purchased tier and reach only the buyer, two once per load',()=>{
 const s=field(5);
 const east=unit(s,0,-10,0),west=unit(s,1,10,-1);
 arm(s,0,3);assert.equal(east.atAmmo,0);
 arm(s,0,4);assert.equal(west.atAmmo,0);assert.equal(east.atTier,4);
 assert.equal(east.atAmmo,1);assert.deepEqual(s.k[0].atKits,[4]);
 assert.equal(s.spawn(0).atAmmo,1);assert.equal(s.spawn(0).atAmmo,0);
 assert.equal(s.item(1,4).name,'Armor-Piercing Rounds');
 assert.equal(WG.hardware.filter(item=>item.day<=10).length,33);
});
test('both shoulder stances align with the visible muzzle, spend one rocket and return to rifles',()=>{
 for(const side of [0,1]){
  const s=field(),dir=side?-1:1;
  const u=unit(s,side,-9*dir,1.2),r=heavy(s,1-side,7*dir);
  arm(s,side,4);s.drain();
  for(let i=0;i<20&&!s.atRounds.length;i++)s.step(dt);
  const shot=s.drain().find(e=>e.type==='atshot');assert(shot);
  const origin=WG.atMuzzle(u);
  for(const k of ['x','y','z'])assert(Math.abs(origin[k]-shot[k])<1e-5);
  assert(Math.cos(Math.atan2(shot.tx-shot.x,shot.tz-shot.z)-u.yaw)>.99999);
  assert.equal(u.atAmmo,0);assert.equal(r.hp,r.max);
  s.dawn();const age=s.atRounds[0].t;s.step(dt);assert.equal(s.atRounds[0].t,age);
  s.nextDay();
  for(let i=0;i<30;i++)s.step(dt);
  const log=s.drain();
  assert.equal(log.filter(e=>e.type==='atshot').length,0);
  assert.equal(log.filter(e=>e.type==='athit'&&e.uid===shot.uid&&e.hit).length,1);
  assert.equal(s.atRounds.length,0);assert.equal(u.atAim,false);assert(r.hp<r.max);
 }
});
test('unguided rockets cannot redirect to a replacement or charge damage on a miss',()=>{
 const s=field();const u=unit(s,0,-12,-1),r=heavy(s,1,3);
 arm(s,0,4);
 for(let i=0;i<15&&!s.atRounds.length;i++)s.antiArmor(u,dt);
 assert.equal(s.atRounds.length,1);
 r.z=7;
 for(let i=0;i<20;i++)s.moveAT(dt);
 assert.equal(r.hp,r.max);
 assert.equal(s.drain().filter(e=>e.type==='athit'&&!e.hit).length,1);
});
test('frontal armor absorbs more of the same rocket than side and rear hits',()=>{
 const hits=[];
 for(const [x,z] of [[-14,-1],[0,12],[14,-1]]){
  const s=field();const u=unit(s,0,x,z),r=heavy(s,1,0);
  arm(s,0,4);
  for(let i=0;i<32&&!s.atRounds.length;i++)s.antiArmor(u,dt);
  for(let i=0;i<20;i++)s.moveAT(dt);
  const e=s.drain().find(q=>q.type==='athit'&&q.hit);
  hits.push([e.face,r.max-r.hp]);
 }
 assert.deepEqual(hits.map(e=>e[0]),['front','side','rear']);
 assert(hits[0][1]<hits[1][1]&&hits[1][1]<hits[2][1]);
});
test('a retreat, infantry shutdown, and point-blank contact cannot launch rockets',()=>{
 for(const mode of ['retreat','cut','close']){
  const s=field(),u=unit(s,0,-10,-1);
  heavy(s,1,mode==='close'?-6.2:3);
  arm(s,0,4);
  if(mode==='cut'){s.k[0].dependency=100;s.brick(0)}
  if(mode==='retreat')s.k[0].rout=5;
  for(let i=0;i<20;i++)assert(!s.antiArmor(u,dt));
  assert.equal(s.atRounds.length,0);assert.equal(u.atAmmo,1);
 }
});
test('all four burned hulls block low fire and troops pass around both ends without clipping',()=>{
 for(const o of WG.solidWrecks){
  assert(WG.wreckBlocks(o.x-3,o.z,o.x+3,o.z));
  assert(!WG.wreckBlocks(o.x-3,o.z+4,o.x+3,o.z+4));
  for(const side of [0,1])for(const offset of [-1,0,1]){
   const dir=side?-1:1,s=field(),u=unit(s,side,o.x-dir*7,o.z+offset);
   for(let i=0;i<150;i++){
    s.fight(dt);
    const dx=u.x-o.x,dz=u.z-o.z;
    assert(Math.abs(dx*o.s+dz*o.c)>o.length+.3||Math.abs(dx*o.c-dz*o.s)>o.width+.3);
   }
   assert(dir*(u.x-o.x)>4);
  }
 }
});
test('a disabled jet keeps flying, carries no frozen attack through shutdown and resumes from its new position',()=>{
 const s=field(10),k=s.k[0];
 unit(s,1,10,-1);
 s.stock(k,s.item(3,10),4);s.k[1].ciws.ammo=0;
 k.dependency=50;s.brick(0);
 const jet=k.hardware.jet,initial=jet.x;
 for(let i=0;i<23;i++)s.step(dt);
 assert(Math.abs(jet.x-initial)>1);assert.equal(k.powder,4);
 assert(!s.drain().some(e=>e.type==='shot'));
 while(k.freeze>0)s.step(dt);
 s.step(dt);const shot=s.drain().find(e=>e.type==='shot');
 assert(shot);
 assert.deepEqual([shot.x,shot.y,shot.z],[jet.x,jet.y,jet.z]);
});
test('destroyed hulls block direct fire and passage temporarily, without blocking other matches',()=>{
 const s=field(),other=field(),h=heavy(s,0,0);
 s.batter(s.k[0],h.max);assert.equal(s.hulks.length,1);
 const blocked=world=>WG.wreckBlocks(-7,-1,7,-1,world.obstacles);
 assert(blocked(s));assert(!blocked(other));
 const u=unit(s,1,7,-1);
 for(let i=0;i<154;i++){
   s.wreckStep(dt);s.fight(dt);
   assert(Math.abs(u.x)>2.77||Math.abs(u.z+1)>1.28);
 }
 assert(u.x<-3&&blocked(s));
 s.wreckStep(1.3);
 assert.equal(s.hulks.length,0);assert(!blocked(s));
});

test('projectile fins wrap the rear axis and exhaust trails the body',()=>{
 require('../models.js');
 for(const kind of [0,1,2]){
   const v=WG.Models.round(kind),motor=kind!==0;
   const quadrants=new Set();
   let nose=-Infinity,plume=0;
   for(let i=0;i<v.length;i+=16){
     const x=v[i],y=v[i+1],z=v[i+2],r=Math.hypot(x,y);
     if(v[i+10]===20){
       assert.ok(z<=-1.219);
       plume++;
       continue;
     }
     nose=Math.max(nose,z);
     if(r>(motor?.37:.22)){
       assert.ok(z<(motor?-.9:-.35),'tail fin must be aft');
       quadrants.add(Math.atan2(y,x).toFixed(1));
     }
     if(z>(motor?.92:.43))assert.ok(r<.18,'nose tapers toward +Z');
   }
   assert.ok(quadrants.size>=4);
   assert.ok(nose>(motor?1.39:.53));
   assert.equal(plume>0,motor);
 }
});
