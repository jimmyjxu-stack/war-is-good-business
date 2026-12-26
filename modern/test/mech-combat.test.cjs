'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
for(const f of ['engine','sim','tech','traffic','roster'])require('../'+f+'.js');
const dt=WG.TUNE.STEP;
function field(side,tier){
  const s=new WG.Sim(89);
  s.phase='war';
  s.men.length=0;
  const m=s.deliverMech(side,tier);
  m.x=m.px=0;
  return {s,m,team:s.k[side],enemy:s.k[1-side],dir:side?-1:1};
}
function tank(team,x){
  return team.ram={x,px:x,s:team.i,z:-1,hp:4000,max:4000};
}
function run(s,seconds){
  for(let i=0;i<Math.round(seconds/dt);i++){
    s.mechStep(dt);s.moveAT(dt);s.fly(dt);
  }
  return s.drain();
}
for(const side of [0,1]){
  test('side '+side+' rotary burst stops for cooldown and can be bricked mid-burst',()=>{
    const {s,m,team,dir}=field(side,14),u=s.spawn(1-side);
    Object.assign(u,{x:dir*9,z:m.z,hp:1000});
    const events=run(s,1.3),rounds=events.filter(e=>e.type==='burst');
    assert.equal(rounds.length,6);
    assert.equal(u.hp,1000-6*21);
    assert.ok(!events.some(e=>e.type==='beam'||e.type==='atshot'));
    assert.ok(m.cd>0);
    run(s,m.cd+.14);
    const hp=u.hp;
    assert.ok(hp<1000-6*21);
    team.freeze=2;
    assert.ok(!run(s,1).some(e=>e.type==='burst'));
    assert.equal(u.hp,hp);
  });

  test('side '+side+' shoulder rocket leaves the pod and only damages armor after contact',()=>{
    const {s,m,enemy,dir}=field(side,14),r=tank(enemy,dir*12),u=s.spawn(1-side);
    Object.assign(u,{x:dir*8,z:m.z});
    for(let i=0;i<1/dt&&!s.atRounds.length;i++)s.mechStep(dt);
    assert.equal(s.atRounds.length,1);
    const [rocket]=s.atRounds,port=WG.mechRocketMuzzle(m);
    for(const key of ['x','y','z'])assert.equal(rocket[key],port[key]);
    assert.equal(r.hp,r.max);
    assert.ok(!s.drain().some(e=>e.type==='beam'||e.type==='burst'));
    const hits=run(s,.6).filter(e=>e.type==='athit');
    assert.equal(hits.length,1);
    assert.ok(hits[0].hit&&hits[0].uid===rocket.uid&&r.hp<r.max);
    assert.equal(s.atRounds.length,0);
  });

  for(const tier of [8,11,12,13,15])test('side '+side+' escort stops three of six tier '+tier+' drones, then must reload',()=>{
    const {s,m,team,enemy,dir}=field(side,16),r=tank(team,0);
    if(tier===12)s.deploy(enemy,'carrier',tier,8);
    for(let i=0;i<6;i++)s.launch(enemy,r,tier,3,dt);
    const events=run(s,3);
    const kills=events.filter(e=>e.type==='intercept'&&e.escort);
    const bursts=events.filter(e=>e.type==='burst');
    const impacts=events.filter(e=>e.type==='boom');
    assert.equal(kills.length,3);assert.equal(s.stats.intercepts,3);
    assert.equal(bursts.length,3);assert.equal(impacts.length,3);
    assert.equal(new Set([...kills,...impacts].map(e=>e.uid)).size,6);
    assert.ok(r.hp<r.max&&m.reload>0&&m.ammo===0);
    if(tier===11)assert.equal(r.hp,r.max-3*276);
    assert.ok(Math.abs(m.x-dir*(dir*r.x-1.8))<.01);
    for(const [i,a] of kills.entries()){
      const b=bursts[i];
      assert.ok(Math.abs(Math.hypot(b.x-a.x,b.z-a.z)-2*WG.escortBore*WG.mechScale(16))<1e-6);
      assert.equal(a.tx,b.tx);
    }
    r.x=dir*5;
    run(s,2.5);
    assert.equal(m.ammo,3);assert.equal(m.reload,0);
    assert.ok(Math.abs(m.x-dir*(dir*r.x-1.8))<.01);
  });
}

test('escort ignores allies, missiles, spent and distant drones, respects shutdown and the two-unit cap',()=>{
  const {s,m,team}=field(0,16);
  const p={s:1,x:8,y:4,z:m.z,drone:true};
  s.shots=[{...p,s:0},{...p,drone:false,missile:true},{...p,done:true},{...p,x:35}];
  for(let i=0;i<1/dt;i++)s.mechStep(dt);
  assert.equal(m.ammo,3);
  team.freeze=2;s.shots.push(p);
  for(let i=0;i<1/dt;i++)s.mechStep(dt);
  assert.ok(!p.done);
  team.freeze=0;
  const other=s.deliverMech(0,11);
  const refit=s.deliverMech(0,16);
  assert.equal(s.mechs.length,2);assert.equal(refit,other);
  assert.equal(refit.ammo,3);
  refit.x=m.x;
  for(let i=0;i<1/dt;i++)s.mechStep(dt);
  assert.ok(p.done);
  assert.equal(s.stats.intercepts,1);
  assert.equal(m.ammo+other.ammo,5);
});
