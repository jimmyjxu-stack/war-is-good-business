'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','traffic','roster'])require('../'+file+'.js');
const {TUNE:T,World:V,TANK_HULL:H}=WG,dt=T.STEP;

function field(){
  const s=new WG.Sim(58);
  while(s.day<T.RAM_DAY){s.dawn();s.nextDay()}
  s.eventT=s.letterT=90;
  s.men.length=0;
  for(const k of s.k)Object.assign(k,{alive:0,acc:0,queue:0,plague:90,ramT:90});
  s.drain();
  return s;
}
function tank(s,side,x){
  const team=s.k[side];
  s.lead=side?-.6:.6;team.ramT=0;
  s.siege(team,dt);
  s.lead=0;
  if(x!=null)team.ram.x=team.ram.px=x;
  return team.ram;
}
function soldier(s,side,x,z,spd=0){
  const u=s.spawn(side);
  return Object.assign(u,{x,px:x,z,pz:z,lane:z,hp:220,spd,cd:90});
}
function outside(u,r){
  const x=(r.s?-1:1)*(u.x-r.x),z=Math.abs(u.z-r.z);
  assert(x< -H.halfLength||x>H.halfLength||z>H.halfWidth,'infantry inside tracks');
  assert(x<0||x>H.blade||z>H.bladeWidth,'infantry inside blade');
}
function tickArmor(s){
  s.landTankRounds(dt);
  for(const k of s.k)s.siege(k,dt);
}

test('only enemy infantry contacted by an advancing blade or track are overrun, once each',()=>{
  for(const side of [0,1]){
    const s=field(),r=tank(s,side,0),dir=side?-1:1;
    const blade=soldier(s,1-side,dir*(H.blade+.06),r.z);
    const track=soldier(s,1-side,blade.x,r.z+(H.bladeWidth+H.halfWidth)/2);
    const clear=soldier(s,1-side,blade.x,r.z-H.halfWidth-.08);
    const behind=soldier(s,1-side,-dir*(H.halfLength+.16),r.z);
    s.siege(s.k[side],dt);
    assert(blade.dead&&!track.dead&&!clear.dead&&!behind.dead);
    const events=s.drain().filter(e=>e.type==='overrun');
    assert.equal(events.length,1);
    assert.equal(events[0].side,side);
    assert.deepEqual([events[0].x,events[0].y,events[0].z],[blade.x,V.height(blade.x,blade.z),blade.z]);
    for(let i=0;i<25;i++)s.siege(s.k[side],dt);
    assert(track.dead&&!clear.dead&&!behind.dead);
    assert.equal(s.drain().filter(e=>e.type==='overrun').length,1);
    assert.equal(s.stats.dead,2);
    assert.equal(r.hp,r.max);
    assert(Math.abs(dir*r.x-26*dt*T.RAM_SPEED)<1e-6);
  }
});

test('allies yield and mobile enemies can sidestep an advancing tank',()=>{
  for(const side of [0,1])for(const friendly of [true,false]){
    const s=field(),r=tank(s,side,0),dir=side?-1:1;
    const u=soldier(s,friendly?side:1-side,dir*5.5,r.z+(friendly?0:.84),friendly?.25:1);
    for(let i=0;i<120;i++){
      s.step(dt);
      assert(!u.dead);
      outside(u,r);
    }
    assert(dir*(u.x-r.x)< -H.halfLength);
    assert(!s.drain().some(e=>e.type==='overrun'));
  }
});

test('a glancing sidestep past the blade corner slides clear without a false overrun',()=>{
  const s=field(),r=tank(s,0,0);
  const u=soldier(s,1,H.blade-.03,r.z+H.bladeWidth-.03);
  u.px=H.blade-.008;
  u.pz=r.z+H.bladeWidth+.005;
  s.siege(s.k[0],dt);
  outside(u,r);
  assert(!u.dead);
  assert(!s.drain().some(e=>e.type==='overrun'));
});

test('stationary, recalled and shut-down tanks remain solid and cannot overrun anyone',()=>{
  for(const side of [0,1])for(const state of ['gate','recall','shutdown']){
    const s=field(),team=s.k[side],dir=side?-1:1;
    const x=state==='gate'?dir*(V.GATE_X-T.TANK_STOP):0;
    const r=tank(s,side,x);
    if(state==='recall')team.rout=10;
    if(state==='shutdown'){team.dependency=50;assert(s.brick(side))}
    const u=soldier(s,1-side,x+dir*(H.blade+.05),r.z,1);
    for(let i=0;i<70;i++){
      s.step(dt);
      assert.equal(r.x,x);
      assert(!u.dead);
      outside(u,r);
    }
    assert(dir*(u.x-r.x)< -H.halfLength);
    assert(!s.drain().some(e=>e.type==='overrun'));
  }
});

test('opposing tanks stop clear of each other and exchange delayed armor shots before advancing again',()=>{
  for(const side of [0,1]){
    const s=field(),dir=side?-1:1;
    const r=tank(s,side,-dir*6),enemy=tank(s,1-side,dir*6);
    const infantry=soldier(s,1-side,r.x+dir*6.8,r.z+4);
    enemy.hp=enemy.max*.6;
    tickArmor(s);
    const shots=s.drain().filter(e=>e.type==='tankshot');
    assert.equal(shots.length,2);
    assert(shots.every(e=>e.armor&&!e.hq));
    assert.equal(r.aim,enemy);
    for(let i=1;i<Math.round(T.TANK_DELAY/dt);i++)tickArmor(s);
    assert.equal(r.hp,r.max);
    assert.equal(enemy.hp,enemy.max*.6);
    tickArmor(s);
    assert(r.hp<r.max&&enemy.hp<enemy.max*.6);
    const hits=s.drain().filter(e=>e.type==='tankhit');
    assert.equal(hits.length,2);
    assert(hits.every(e=>e.armor&&e.hit&&shots.some(shot=>shot.uid===e.uid)));
    let stopped=false;
    for(let i=0;i<80&&!enemy.dead;i++){
      tickArmor(s);
      assert(dir*(enemy.x-r.x)>2*H.blade);
      if(enemy.x===enemy.px&&r.x===r.px)stopped=true;
    }
    assert(stopped&&enemy.dead&&!r.dead);
    assert.equal(s.k[1-side].ram,null);
    assert.equal(s.drain().filter(e=>e.type==='ramdown').length,1);
    assert.equal(infantry.hp,220);
    const x=r.x;
    tickArmor(s);
    assert(dir*(r.x-x)>0);
  }
});

test('armor fire cannot damage a destroyed tank twice or detonate on nearby infantry',()=>{
  const s=field(),r=tank(s,0,-7),enemy=tank(s,1,7);
  const u=soldier(s,1,enemy.x-1,enemy.z+1);
  s.siege(s.k[0],dt);
  assert.equal(r.aim,enemy);
  s.batter(s.k[1],enemy.hp);
  s.landTankRounds(T.TANK_DELAY);
  const events=s.drain();
  assert.equal(events.filter(e=>e.type==='ramdown').length,1);
  assert(events.some(e=>e.type==='tankhit'&&e.armor&&!e.hit));
  assert.equal(u.hp,220);
});

test('a frozen opposing tank still blocks the lane, and an HQ breach has targeting priority',()=>{
  for(const side of [0,1]){
    const s=field(),dir=side?-1:1;
    const r=tank(s,side,-dir*5),other=tank(s,1-side,dir*5);
    s.k[1-side].dependency=50;
    assert(s.brick(1-side));
    for(let i=0;i<30;i++)s.step(dt);
    assert.equal(other.x,dir*5);
    assert.equal(r.x,r.px);
    assert(dir*(other.x-r.x)>2*H.blade);
    assert(s.drain().filter(e=>e.type==='tankshot').every(e=>e.side===side));

    const gate=field(),attacker=tank(gate,side,dir*(V.GATE_X-T.TANK_STOP));
    const defender=tank(gate,1-side);
    assert(dir*(defender.x-attacker.x)>2*H.blade);
    for(let i=0;i<4;i++)tickArmor(gate);
    assert(gate.drain().some(e=>e.type==='tankshot'&&e.side===side&&e.hq&&!e.armor));
  }
});
