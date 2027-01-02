'use strict';
// Lasting company progress, medals, boardroom offers and the first contract.
const {test}=require('node:test'),assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','meta','company','medals','campaign','deals','intro','traffic','roster'])require('../'+file+'.js');
const G=globalThis.WG,T=G.TUNE;
const memory=()=>{const data=new Map();return {get:(k,d)=>data.has(k)?structuredClone(data.get(k)):d,set:(k,v)=>data.set(k,structuredClone(v)),data}};
const toDawn=g=>{while(g.phase==='war'){for(const k of g.k)k.gate=k.gateMax;g.step(T.STEP)}return g.drain()};

test('a plain simulation has no campaign extras',()=>{
  const a=new G.Sim(5),b=G.Campaign.prepare(new G.Sim(5),{offers:false});
  for(const g of [a,b]){g.send(0,0);toDawn(g);g.nextDay();for(let i=0;i<200;i++)g.step(T.STEP)}
  assert.equal(a.boardroom,undefined);
  for(const key of ['purse','profit','lead','time'])assert.equal(a[key],b[key],key);
  assert.equal(a.men.length,b.men.length);
});

test('favors buy upgrades once each level is paid for, and survive a reload',()=>{
  const store=memory(),c=G.Company.create(store);
  assert.equal(c.buy('capital'),false);
  c.earn(13);
  assert.equal(c.level(),1);
  assert.equal(c.buy('capital'),true);
  assert.equal(c.buy('capital'),true);
  assert.equal(c.state().favors,0);
  assert.equal(c.buy('capital'),false);
  const again=G.Company.create(store);
  assert.equal(again.state().upgrades.capital,2);
  // Spending never lowers the company level.
  assert.equal(again.level(),1);
  assert.equal(again.state().earned,13);
});

test('damaged or hostile saved data falls back to a valid company',()=>{
  for(const bad of [null,5,'x',{favors:-4,earned:NaN},{favors:1e9,earned:3,upgrades:{capital:99,roads:'x'},livery:{},theater:7}]){
    const store=memory();store.set('company',bad);
    const c=G.Company.create(store),s=c.state();
    assert.ok(s.favors>=0&&s.favors<=s.earned);
    assert.ok(G.Company.UPGRADES.every(u=>s.upgrades[u.id]>=0&&s.upgrades[u.id]<=u.cost.length));
    assert.equal(c.livery().id,'depot');
    assert.equal(c.theater(),'river');
  }
});

test('paint and levels open in order and locked paint cannot be used',()=>{
  const c=G.Company.create(memory());
  assert.equal(c.paint('gold'),false);
  c.earn(G.Company.LEVELS.at(-1).at);
  assert.equal(c.paint('gold'),true);
  assert.equal(c.livery().id,'gold');
  assert.equal(c.nextLevel(),null);
});

test('every upgrade changes the campaign it is meant to change',()=>{
  const top=Object.fromEntries(G.Company.UPGRADES.map(u=>[u.id,u.cost.length]));
  const plain=new G.Sim(3),g=G.Campaign.prepare(new G.Sim(3),{upgrades:top});
  assert.equal(g.purse,plain.purse+60);
  assert.equal(g.orders,plain.orders+2);
  assert.equal(g.mods.truck,2);
  assert.equal(g.mods.hold,9);
  assert.ok(g.mods.speed>1.11&&g.mods.speed<1.13);
  toDawn(g);
  const id=g.offers[0].id,before=g.upCost(id);
  assert.ok(before<=Math.ceil(G.UPGRADES.find(u=>u.id===id).cost/2));
  const old=g.offers.map(o=>o.id);
  assert.equal(g.redraw(),true);
  assert.ok(g.offers.every(o=>!old.includes(o.id)));
  assert.equal(new Set(g.offers.map(o=>o.id)).size,3);
  assert.equal(g.redraw(),false);
  g.purse=5000;
  assert.equal(g.buy(g.offers[0].id),true);
  // Only the first perk is discounted.
  assert.equal(g.upCost('tongue'),Math.round(120*Math.pow(1.8,g.upg.tongue)));
});

test('medals count across campaigns, award each grade once and keep their place',()=>{
  const store=memory(),m=G.Medals.create(store),g=new G.Sim(1);
  m.begin(g,'river');
  const sale=side=>m.track({type:'sale',side,boost:1},g);
  let won=[];
  for(let i=0;i<30;i++)won.push(...sale(i%2));
  assert.deepEqual(won.map(w=>w.id+w.grade),['bothsides0','freight0']);
  m.end();
  const again=G.Medals.create(store);
  again.begin(g,'river');
  assert.equal(again.all().find(x=>x.id==='freight').value,30);
  assert.equal(again.all().find(x=>x.id==='freight').grade,1);
  assert.deepEqual(again.track({type:'sale',side:0,boost:1},g),[]);
  // A best-in-one-campaign medal starts from zero, and its record stays.
  assert.equal(again.all().find(x=>x.id==='bothsides').value,15);
  assert.equal(again.nearest(3).length,3);
});

test('the traveling medal needs a second pairing of scenario and battlefield',()=>{
  const store=memory(),m=G.Medals.create(store),g=new G.Sim(1);g.day=3;
  const visit=place=>{m.begin(g,place);const won=m.track({type:'dawn'},g).some(w=>w.id==='abroad');m.end();return won};
  assert.equal(visit('river'),false);
  assert.equal(visit('river'),false);
  assert.equal(visit('night'),true);
});
test('events outside a campaign never count',()=>{
  const m=G.Medals.create(memory());
  assert.deepEqual(m.track({type:'sale',side:0,boost:1},new G.Sim(1)),[]);
  assert.equal(m.earned(),0);
});

test('a boardroom offer comes from its own random stream',()=>{
  const a=G.Campaign.prepare(new G.Sim(9)),b=new G.Sim(9);
  for(const g of [a,b]){toDawn(g);g.nextDay();toDawn(g)}
  assert.ok(a.boardroom.offer);
  assert.deepEqual(a.offers.map(o=>o.id),b.offers.map(o=>o.id));
  assert.equal(a.r(),b.r());
  // The same seed brings the same offer, so the daily operation stays fair.
  const c=G.Campaign.prepare(new G.Sim(9));toDawn(c);c.nextDay();toDawn(c);
  assert.equal(c.boardroom.offer.id,a.boardroom.offer.id);
});

const offered=(id,day=4,seed=2)=>{
  const g=G.Campaign.prepare(new G.Sim(seed));
  for(let d=1;d<day;d++){toDawn(g);g.boardroom.offer=null;g.nextDay()}
  toDawn(g);g.purse=Math.max(g.purse,4000);g.today.profit=600;
  const d=G.Deals.DEALS.find(x=>x.id===id),terms=d.make(g,600);
  g.boardroom.offer={id,...terms,answer:null};
  return g;
};
test('every boardroom offer states its terms and keeps them',()=>{
  for(const d of G.Deals.DEALS){
    const g=offered(d.id),o=g.boardroom.offer,purse=g.purse;
    const words=d.terms(o);
    assert.ok(words.length<110,d.id+': '+words.length);
    assert.ok(!/NaN|undefined/.test(words),d.id);
    for(const line of d.lines)assert.ok(line.length<100,d.id);
    assert.equal(G.Deals.answer(g,true),true,d.id);
    assert.equal(G.Deals.answer(g,true),false,d.id+' answers once');
    if(o.fee)assert.equal(g.purse,purse-o.fee,d.id);
    g.drain();g.nextDay();
    assert.ok(Object.values(g.mods).every(v=>v===true||Number.isFinite(v)),d.id);
    toDawn(g);g.boardroom.offer=null;g.nextDay();toDawn(g);g.boardroom.offer=null;g.nextDay();
    // All one- and two-day effects are over.
    for(const key of ['bid','east','west','cost','speed'])assert.equal(g.mods[key],1,d.id+' '+key);
    assert.ok(Number.isFinite(g.purse)&&Number.isFinite(g.profit));
  }
});
test('saying nothing is the same as saying no',()=>{
  const g=offered('union'),purse=g.purse;
  g.nextDay();
  assert.equal(g.mods.speed,.8);
  assert.ok(g.purse<=purse);
  toDawn(g);g.boardroom.offer=null;g.nextDay();
  assert.equal(g.mods.speed,1,'one slow day, as after a refusal');
  const h=offered('fuel');h.nextDay();
  assert.equal(h.mods.speed,1);
});
test('a discount is over when the shop opens, so the cash reserve counts full prices',()=>{
  const g=offered('auction');G.Deals.answer(g,true);g.nextDay();
  assert.equal(g.mods.cost,.65);
  toDawn(g);
  assert.equal(g.mods.cost,1);
  const need=g.breadMin();
  g.boardroom.offer=null;g.nextDay();
  assert.ok(need>=g.cost(0,g.day,g.cond,1));
});
test('recruits from the talent agency arrive after a nuclear reset',()=>{
  const queues=accept=>{const g=offered('extras');g.boardroom.offer.s=1;G.Deals.answer(g,accept);g.operation={kind:'nuke',cost:0,key:'nuke'};g.executeOperation=()=>{for(const k of g.k)k.queue=24};g.nextDay();return g.k[1].queue};
  assert.equal(queues(true)-queues(false),24);
});
test('rented trucks use free bays and leave again',()=>{
  const g=offered('rental'),own=g.wagons.length;
  G.Deals.answer(g,true);g.nextDay();
  assert.equal(g.wagons.length,own+2);
  assert.equal(new Set(g.wagons.map(w=>w.i)).size,own+2);
  toDawn(g);g.boardroom.offer=null;g.nextDay();
  assert.equal(g.wagons.filter(w=>!w.rented).length,own);
  assert.equal(g.wagons.length,own);
});
test('a rented truck on the road at sunset leaves once it is home',()=>{
  const g=offered('rental'),own=g.wagons.length;
  G.Deals.answer(g,true);g.nextDay();
  while(g.clock<T.DAY-4){for(const k of g.k)k.gate=k.gateMax;g.step(T.STEP)}
  for(let i=0;i<own+2;i++)assert.ok(g.send(i%2,0));
  toDawn(g);
  assert.equal(g.wagons.length,own+2);
  g.boardroom.offer=null;g.nextDay();
  assert.equal(g.wagons.length,own+2,'a truck never vanishes from the road');
  for(let i=0;i<700&&g.wagons.length>own;i++){g.step(T.STEP);g.drain()}
  assert.equal(g.phase,'war');
  assert.equal(g.wagons.length,own);
  assert.ok(!g.wagons.some(w=>w.rented));
});
test('buying a truck during a rental never leaves the yard short of bays',()=>{
  const g=offered('rental');
  while(g.wagons.length<4)g.addTruck();
  G.Deals.answer(g,true);g.addTruck();g.nextDay();
  assert.deepEqual(g.wagons.map(w=>w.i).sort(),[0,1,2,3,4,5,6]);
  assert.equal(g.wagons.filter(w=>w.rented).length,2);
  g.addTruck();
  assert.equal(g.wagons.length,7);
  assert.equal(g.wagons.filter(w=>!w.rented).length,6);
});
test('a loan is collected in full, and never takes the last load',()=>{
  const g=offered('loan'),o=g.boardroom.offer,profit=g.profit;
  G.Deals.answer(g,true);
  assert.equal(g.profit,profit);
  g.nextDay();toDawn(g);g.boardroom.offer=null;g.nextDay();
  g.purse=30;toDawn(g);
  assert.ok(g.debt&&g.debt.owe>0);
  assert.ok(g.purse>=g.breadMin());
  g.boardroom.offer=null;g.nextDay();g.purse=5000;toDawn(g);
  assert.equal(g.debt,null);
  assert.ok(o.owe>o.pay);
});
test('insured trucks pay for lost cargo and return quickly',()=>{
  const g=offered('insurance');G.Deals.answer(g,true);g.nextDay();
  g.send(0,0);const w=g.wagons.find(x=>x.state==='out'),purse=g.purse;
  g.damageHardware({w,side:0,dead:false},999);
  assert.equal(g.purse,purse+w.price);
  assert.equal(w.repair,.5);
});

test('the first contract pays three tasks in order and finishes on day 3',()=>{
  const c=G.Intro.contract(),g=new G.Sim(1),purse=g.purse;
  assert.equal(c.view(g).id,'first');
  assert.equal(c.sale({side:1},g).id,'first');
  assert.equal(c.view(g).aid,0);
  assert.equal(c.sale({side:1},g),null);
  assert.equal(c.sale({side:0},g).id,'other');
  g.lead=.3;
  assert.equal(c.view(g).aid,1);
  assert.equal(c.sale({side:0},g),null);
  assert.equal(c.sale({side:1},g).id,'behind');
  // The goal stays on the screen after the tasks, and points at an army that is losing badly.
  g.lead=0;assert.deepEqual([c.view(g).id,c.view(g).aid],['keep',-1]);
  g.lead=.5;assert.equal(c.view(g).aid,1);assert.match(c.view(g).title,/^West is losing/);
  assert.equal(g.purse,purse+30);
  assert.equal(g.profit,0);
  assert.equal(c.dawn(g),null);
  g.day=3;
  assert.equal(c.dawn(g).cash,G.Intro.FINISH.cash);
  assert.equal(c.dawn(g),null);
  assert.equal(c.view(g),null);
});
test('the first task reports the truck on the road instead of asking for another one',()=>{
  const c=G.Intro.contract(),g=new G.Sim(1);
  assert.equal(c.view(g).aid,2);
  g.phase='war';g.send(1,0);
  assert.deepEqual([c.view(g).id,c.view(g).aid],['road',-1]);
});
test('the title battle is built in slices and has both armies fighting',()=>{
  const gen=G.Intro.stage();let n=0,r;
  do{r=gen.next();n++}while(!r.done);
  const g=r.value;
  assert.ok(n>100);
  assert.equal(g.day,12);
  assert.equal(g.phase,'war');
  for(const side of [0,1])assert.ok(g.men.filter(m=>m.s===side&&!m.dead).length>40);
  assert.ok(g.mechs.length>=2);
  // Every line the generals say is short enough to read at a glance.
  const I=G.Intro;
  for(const line of [...I.WAITING.map(w=>w[1]),...I.FED,...I.JEALOUS,...I.BOTH,...I.AHEAD,...I.BEHIND,...I.SUNSET])assert.ok(line.split(' ').length<=8,line);
});
