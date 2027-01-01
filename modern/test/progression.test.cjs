'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','traffic','roster'])require('../'+file+'.js');
const {TUNE:T}=WG;

test('a trapped force can still recruit complete squads on both fronts through day 16',()=>{
  for(const side of [0,1])for(const day of [7,11,14,16]){
    const s=new WG.Sim(1),k=s.k[side];
    s.day=day;
    s.lead=side?1:-1;
    k.queue=k.acc=0;
    const before=k.alive;
    for(let i=0;i<9/T.STEP;i++)s.kingdom(k,T.STEP);
    assert.ok(k.alive>=before+T.SQUAD);
    k.acc=T.SQUAD;
    // The ceiling of 96 shrinks with the late-war infantry share.
    const ceiling=Math.floor(96*s.infantryShare());
    k.alive=ceiling-T.SQUAD;
    s.kingdom(k,T.STEP);
    assert.equal(k.alive,ceiling);
  }
});

test('mass rifle fire gives a reinforcement truck time to travel but a sustained breach is lethal',()=>{
  for(const side of [0,1])for(const day of [3,11,16]){
    const s=new WG.Sim(19,'bridge'),home=s.k[side];
    s.day=day;
    s.cond=WG.CONDITIONS.find(c=>c.id==='rain');
    s.eventT=s.wantT=s.letterT=90;
    assert(s.send(side,0));
    let arrival=0;
    for(let i=0;i<25/T.STEP&&home.gate>0;i++){
      s.time=s.clock=i*T.STEP;
      s.economy(T.STEP);
      for(let n=0;n<60;n++)s.breach(home,2);
      if(!arrival&&s.stats.sold){
        arrival=s.time;
        assert.ok(home.gate>0);
      }
    }
    assert.ok(arrival>0&&arrival<10);
    assert.ok(home.gate<=0&&s.time>arrival+2);
  }
});

test('an outbreak clears only on the affected HQ’s logistics delivery or after eight seconds',()=>{
  const s=new WG.Sim(23),[east,west]=s.k;
  s.day=16;
  const event=WG.NEWS.find(n=>n.id==='oysters');
  event.go(s,east,west);
  assert.equal(west.plague,8);
  const deliver=(side,good)=>s.deliver({side,good,load:s.item(good),cost:s.cost(good),price:s.price(side,good)});
  deliver(0,0);deliver(1,1);
  assert.equal(west.plague,8);
  assert(s.send(1,0));
  assert.equal(west.plague,8);
  s.drain();
  for(let i=0;i<6/T.STEP;i++)s.step(T.STEP);
  assert.equal(west.plague,0);
  assert.equal(s.drain().filter(e=>e.type==='sale'&&e.recruits).length,1);
  event.go(s,east,west);
  for(let i=0;i<161;i++)s.kingdom(west,T.STEP);
  assert.equal(west.plague,0);
});
