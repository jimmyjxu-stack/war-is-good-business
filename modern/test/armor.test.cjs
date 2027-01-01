'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','meta','traffic','roster'])require('../'+file+'.js');
const {TUNE:T,Sim}=WG;
const tank=(s,side,hp=1000)=>(s.k[side].ram={s:side,x:side?6:-6,z:-1,px:side?6:-6,hp,max:hp,hit:9,ph:0,fire:9,aim:null});
const closing=s=>{s.phase='dawn';s.purse=1e5;s.drain();return s};
const war=(day=16)=>{const s=new Sim(5);s.day=day;s.phase='war';s.eventT=s.wantT=s.letterT=900;return s};

test('tank kits are offered only once the buyer\u2019s tank has taken anti-tank fire',()=>{
  const s=closing(new Sim(5));
  assert.equal(s.baseQuote(0,'era').reason,'No hostile anti-tank fire');
  assert.equal(s.baseQuote(0,'aps').reason,'No hostile anti-tank rockets');
  assert(!s.sellBase(0,'era')&&!s.sellBase(0,'aps'));
  assert(!s.defenseStock().some(d=>d.kit));
  tank(s,0);
  s.batter(s.k[0],10);
  assert(!s.k[0].threats.era,'rifle fire is not anti-tank fire');
  s.batter(s.k[0],10,'kinetic');
  assert.equal(s.baseQuote(0,'era').reason,'');
  assert.equal(s.baseQuote(0,'aps').reason,'No hostile anti-tank rockets');
  s.batter(s.k[0],10,'shaped');
  assert.equal(s.baseQuote(0,'aps').reason,'');
  assert.equal(s.baseQuote(1,'era').reason,'No hostile anti-tank fire','the other buyer has seen none');
  assert.deepEqual(s.defenseStock().filter(d=>d.kit).map(d=>d.id),['era','aps']);
});

test('reactive armor blunts one hit per tile and is refilled between waves',()=>{
  const s=closing(new Sim(5)),k=s.k[0],r=tank(s,0);
  k.threats.era=true;
  const q=s.baseQuote(0,'era'),before=s.profit;
  assert(s.sellBase(0,'era'));
  assert.equal(s.profit,before+q.gain);
  assert.deepEqual(s.defenseAmmo(0,'era'),{ammo:6,capacity:6});
  assert.equal(s.baseQuote(0,'era').reason,'Ammo full');
  s.phase='war';s.drain();
  s.batter(k,100,'shaped');
  assert.equal(r.hp,1000-100*T.ERA_SHAPED);
  s.batter(k,100,'kinetic');
  assert.equal(r.hp,1000-100*T.ERA_SHAPED-100*T.ERA_KINETIC);
  s.batter(k,50);
  assert.equal(s.defenseAmmo(0,'era').ammo,4,'small arms spend no tile');
  assert.equal(s.drain().filter(e=>e.type==='era').length,2);
  for(let i=0;i<4;i++)s.batter(k,10,'shaped');
  const hp=r.hp;
  s.batter(k,100,'shaped');
  assert.equal(r.hp,hp-100,'bare armor once the tiles are gone');
  s.phase='dawn';
  const refill=s.baseQuote(0,'era');
  assert(refill.restock&&refill.quantity===6&&refill.cost<q.cost);
  assert(s.refillAll());
  assert.equal(s.defenseAmmo(0,'era').ammo,6);
});

test('Trophy destroys shaped charges before the armor, needs power and ignores tank rounds',()=>{
  const s=closing(new Sim(5)),k=s.k[0],r=tank(s,0);
  k.threats.era=k.threats.aps=true;
  assert(s.sellBase(0,'era')&&s.sellBase(0,'aps'));
  s.phase='war';s.drain();
  s.batter(k,300,'shaped');
  assert.equal(r.hp,1000);
  assert.deepEqual([s.defenseAmmo(0,'aps').ammo,s.defenseAmmo(0,'era').ammo],[3,6]);
  assert.equal(s.drain().filter(e=>e.type==='aps').length,1);
  s.batter(k,100,'kinetic');
  assert.equal(r.hp,1000-100*T.ERA_KINETIC);
  assert.equal(s.defenseAmmo(0,'aps').ammo,3,'a tank round is not intercepted');
  s.emp=5;
  s.batter(k,100,'shaped');
  assert.equal(s.defenseAmmo(0,'aps').ammo,3,'no power, no intercept');
  assert.equal(s.defenseAmmo(0,'era').ammo,4,'the tiles still work');
  s.emp=0;
  for(let i=0;i<3;i++)s.batter(k,300,'shaped');
  assert.equal(s.defenseAmmo(0,'aps').ammo,0);
  const hp=r.hp;
  s.batter(k,100,'shaped');
  assert.equal(r.hp,hp-100*T.ERA_SHAPED);
  assert.equal(s.k[1].kits.aps,undefined,'kits belong to the side that bought them');
});

test('a tracked escort with a clear sky fights on the ground and keeps its drone magazine',()=>{
  const s=war(),escort=s.deliverMech(0,16),foe=s.deliverMech(1,13);
  foe.x=escort.x+9;foe.z=escort.z;
  s.men.length=0;
  for(let t=0;t<4;t+=T.STEP)s.mechStep(T.STEP);
  assert(foe.hp<foe.max,'the escort damaged the enemy mech');
  assert.equal(escort.ammo,3);
  assert(s.drain().some(e=>e.type==='burst'&&e.mech===escort));
  // A drone overhead takes priority and spends the magazine.
  const hp=foe.hp;
  s.shots.push({drone:true,s:1,done:false,x:escort.x+3,y:WG.World.height(escort.x,escort.z)+6,z:escort.z,meta:{uid:99,side:1,tier:8,drone:true}});
  for(let t=0;t<1.2&&!s.shots[0].done;t+=T.STEP)s.mechStep(T.STEP);
  assert(s.shots[0].done,'the drone was shot down');
  assert.equal(escort.ammo,2);
  assert(foe.hp>=hp-45,'ground fire paused for the intercept');
});

test('mechs accumulate late in the war and turn on each other first',()=>{
  for(const [day,limit] of [[11,2],[12,2],[13,3],[14,3],[15,4],[20,4]]){
    const s=war(day);
    for(let i=0;i<6;i++)s.deliverMech(0,11);
    assert.equal(s.mechs.filter(m=>m.s===0).length,limit,'day '+day);
    assert.equal(new Set(s.mechs.map(m=>m.z)).size,limit,'each machine has its own lane');
  }
  const s=war(14),mine=s.deliverMech(0,13),theirs=s.deliverMech(1,13);
  theirs.x=mine.x+11;theirs.z=mine.z;
  s.men.length=0;
  const bait=s.spawn(1,0);bait.x=bait.px=mine.x+7;bait.z=bait.pz=mine.z+1;
  for(let t=0;t<3;t+=T.STEP)s.mechStep(T.STEP);
  assert(theirs.hp<theirs.max,'fired at the mech');
  assert.equal(bait.hp,T.HP,'ignored the nearer rifleman');
});

test('infantry thins out from day 11 and never below 55 percent',()=>{
  const s=new Sim(5);
  const share=day=>{s.day=day;return +s.infantryShare().toFixed(3)};
  assert.deepEqual([1,10,11,12,14,16,17,30].map(share),[1,1,.925,.85,.7,.55,.55,.55]);
});
