'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const file of ['engine','sim','tech','traffic','roster']) require('../'+file+'.js');

// Isolate the shop at a particular closing bell, without playing a battle.
function field(day=1, cash=4000) {
  const s = new WG.Sim(73);
  s.day = day;
  s.purse = cash;
  s.advanceSystems();
  s.drain();
  return s;
}
function close(s, ...ids) {
  s.dawn();
  // Pin the hand only in tests of a specific purchase. Offer generation
  // and eligibility are exercised separately with the actual dealer.
  if (ids.length) s.offers = ids.map(id=>({id,sold:false}));
}
const empty = {ciws:0,dome:0,laser:0,patriot:0,era:0,aps:0,barracks:0,hive:0,bay:0};
// Towers open by day, not by threat, and have their own tests.
const batteryStock=(sim,...a)=>sim.defenseStock(...a).filter(d=>!d.tower);
// Tank kits have their own contracts and tests. These cover the four HQ batteries.
const batteries = WG.DEFENSES.filter(d=>!d.kit);

test('invalid buyers, unknown products, and sales outside closing time have no effect', () => {
  const s = field(8);
  for (const phase of ['war','over']) {
    s.phase = phase;
    assert.ok(s.baseQuote(0,'ciws').reason);
    assert.equal(s.sellBase(0,'ciws'),false);
  }
  s.phase = 'war';
  close(s);
  for (const side of [-1,2,'0',false,null,NaN,undefined]) {
    assert.equal(s.baseQuote(side,'dome'),null);
    assert.equal(s.sellBase(side,'dome'),false);
  }
  for (const kind of ['sword','shield','__proto__','constructor','',null,{},undefined]) {
    assert.equal(s.baseQuote(1,kind),null);
    assert.equal(s.sellBase(1,kind),false);
  }
  assert.deepEqual(s.k.map(k=>k.base),[empty,empty]);
  assert.deepEqual([s.baseSale,s.purse,s.profit],[null,4000,0]);
  assert.ok(!s.drain().some(e=>e.type==='baseSale'));
});

function attack(s,buyer,tier,slot=3){
  const enemy=s.k[1-buyer],target=s.men.find(u=>u.s===buyer);
  if(slot===3&&WG.flights[tier])s.stock(enemy,s.item(3,tier),1);
  if(tier===16||tier===14)s.gunRun(enemy,target,tier);
  else s.launch(enemy,target,tier,slot,WG.TUNE.STEP);
}

test('a later day, a parked shipment and an unfired mortar never unlock a defense',()=>{
  const s=field(16);
  s.stock(s.k[0],s.item(3,3),3);
  s.stock(s.k[1],s.item(3,6),4);
  s.receiveTech(0,s.item(1,8));
  s.deploy(s.k[0],'evac',7,8);
  s.hardwareStep(s.k[0],.1);
  close(s);
  assert.deepEqual(batteryStock(s),[]);
  assert(WG.DEFENSES.find(d=>d.id===s.suggestedDefense()).tower,'with no threat only a tower is on offer');
  for(const system of WG.DEFENSES.filter(d=>!d.tower))for(const k of s.k){
    const q=s.baseQuote(k.i,system.id);
    assert(!q.unlocked);
    assert.match(q.reason,/No hostile/);
    assert(!s.sellBase(k.i,system.id));
  }
  assert.equal(s.purse,4000);
  s.nextDay();
  assert.equal(s.day,17);
  assert.deepEqual(batteryStock(s),[]);
});

test('the buyer under attack unlocks the matching contract and skipping keeps the offer',()=>{
  for(const side of [0,1])for(const [tier,slot,expected] of [
    [3,3,['ciws']],[4,3,['ciws']],[5,3,['ciws']],[6,3,['ciws','dome']],
    [7,3,['laser']],[8,1,['laser']],[9,3,['patriot']],[10,3,['patriot']],
    [12,3,['laser','patriot']],[14,3,['patriot']],[15,3,['laser']],[16,3,['patriot']]
  ]){
    const s=field(tier);
    attack(s,side,tier,slot);
    assert(!s.sellBase(side,expected[0]));
    close(s);
    for(const stock of [batteryStock(s),batteryStock(s,side)])
      assert.deepEqual(stock.map(d=>d.id),expected);
    assert.deepEqual(batteryStock(s,1-side),[]);
    assert.equal(s.suggestedDefense(),expected.at(-1));
    for(const kind of expected){
      assert.equal(s.baseQuote(side,kind).reason,'');
      assert(!s.sellBase(1-side,kind));
    }
    s.nextDay();
    assert.deepEqual([s.purse,s.profit,s.baseSale,s.offers],[4000,0,null,[]]);
    close(s);
    assert.deepEqual(batteryStock(s,side).map(d=>d.id),expected);
    assert.deepEqual(s.k.map(k=>k.base),[empty,empty]);
  }
});

test('an active combat sortie creates Patriot demand, a disabled or grounded flight does not',()=>{
  const s=field(9),[a]=s.k;
  s.emp=3;
  s.stock(a,s.item(3,9),2);
  s.hardwareStep(a,.1);
  assert.deepEqual(batteryStock(s),[]);
  s.emp=0;
  s.hardwareStep(a,.1);
  assert.deepEqual(batteryStock(s,1).map(d=>d.id),['patriot']);
  assert.deepEqual(batteryStock(s,0),[]);
});

test('each contract credits its margin once, leaves the crew available and never consumes a truck',()=>{
  for(const side of [0,1]){
    const s=field(6);
    attack(s,side,6);
    assert(s.send(side,0));
    close(s);
    const cash=s.purse,trucks=structuredClone(s.wagons),stats=structuredClone(s.stats);
    const q=s.baseQuote(side,'dome');
    assert.deepEqual([q.cost,q.bid,q.gain,q.quantity,q.ammo],[368,598,230,24,0]);
    assert(!q.restock&&q.unlocked);
    assert(s.sellBase(side,'dome'));
    const receipt={...q,installed:true,level:1,ammo:24};
    assert.deepEqual(s.baseSale,receipt);
    assert.match(s.baseQuote(side,'dome').reason,/full/);
    assert(!s.sellBase(side,'dome'));
    assert.equal(s.baseQuote(side,'ciws').reason,'');
    for(const kind of ['ciws','dome']){
      assert.match(s.baseQuote(1-side,kind).reason,/No hostile/);
      assert(!s.sellBase(1-side,kind));
    }
    assert.deepEqual(s.baseSales,[receipt]);
    assert.deepEqual([s.purse,s.profit,s.today.profit,s.today.sold],[cash+230,230,230,0]);
    assert.deepEqual(s.stats,stats);
    assert.deepEqual(s.wagons,trucks);
    assert.deepEqual(s.sent,[]);
    assert.deepEqual(s.k[1-side].base,empty);
    assert.deepEqual(s.drain().filter(e=>e.type==='baseSale'),[{type:'baseSale',...receipt}]);
    s.nextDay();
    assert.deepEqual([s.baseSale,s.today.profit,s.profit],[null,0,230]);
    close(s);
    assert.match(s.baseQuote(side,'dome').reason,/full/);
    assert(!s.sellBase(side,'dome'));
    assert.equal(s.suggestedDefense(),'ciws');
    assert.deepEqual([s.k[side].base.dome,s.profit],[1,230]);
  }
});

test('one spent round can be resold, a full magazine and reserve cannot',()=>{
  for(const [kind,tier] of [['ciws',3],['dome',6],['laser',7],['patriot',9]]){
    const s=field(10);
    attack(s,0,tier);
    close(s);
    assert(s.sellBase(0,kind));
    const installed=s.baseSale;
    s.nextDay();
    const rack=kind==='ciws'?s.k[0].ciws:s.k[0].defense[kind];
    rack.ammo--;
    const before=rack.ammo,profit=s.profit;
    close(s);
    const refill=s.baseQuote(0,kind);
    assert(refill.restock&&refill.quantity===1);
    assert(refill.cost>0&&refill.cost<installed.cost&&refill.bid>refill.cost);
    assert(s.sellBase(0,kind));
    assert.equal(rack.ammo,before,'restock must not bypass the magazine');
    assert.equal(s.k[0].base[kind],1);
    assert.equal(s.profit,profit+refill.gain);
    assert.equal(s.defenseAmmo(0,kind).ammo,installed.capacity);
    s.nextDay();close(s);
    const full=s.baseQuote(0,kind);
    assert.deepEqual([full.quantity,full.cost,full.bid,full.gain],[0,0,0,0]);
    assert(!s.sellBase(0,kind));
  }
});

test('installed hardware and empty ammunition persist after either field order but not a restart',()=>{
  for(const order of ['emp','nuke']){
    const s=field(8);
    for(const [side,kind,tier] of [[0,'ciws',3],[1,'dome',6],[1,'laser',7],[0,'patriot',9]]){
      attack(s,side,tier);close(s);
      assert(s.sellBase(side,kind));
      if(kind==='ciws')Object.assign(s.k[0].ciws,{ammo:0,reserve:0});
      if(kind==='patriot')assert(s.selectOperation(order));
      s.nextDay();
    }
    assert(order==='emp'?s.emp>0:s.fallout>0);
    assert.deepEqual(s.k.map(k=>k.base),[{...empty,ciws:1,patriot:1},{...empty,dome:1,laser:1}]);
    assert.equal(s.defenseAmmo(0,'ciws').ammo,0);
    assert(s.k[0].defense.patriot&&s.k[1].defense.dome&&s.k[1].defense.laser);
    const fresh=new WG.Sim(73);
    assert.deepEqual(fresh.k.map(k=>k.base),[empty,empty]);
    assert.deepEqual(fresh.k.map(k=>k.defense),[{},{}]);
    assert.deepEqual(batteryStock(fresh),[]);
  }
});

test('a perk and an installation are independent, with no retroactive service bonus or order repricing',()=>{
  for(const perkFirst of [false,true]){
    const s=field(8);
    attack(s,0,9);attack(s,1,9);
    s.lead=.5;
    s.k[0].dependency=25;
    assert(s.brick(0));
    close(s,'service','engineers','plating');
    assert(s.selectOperation('nuke'));
    // Leading HQ pays a premium, reduced by anger after a shutdown.
    assert.equal(s.baseQuote(0,'patriot').gain,472);
    assert.equal(s.baseQuote(1,'patriot').gain,484);
    if(perkFirst)assert(s.buy('service'));
    const gain=perkFirst?637:472;
    assert.equal(s.baseQuote(0,'patriot').gain,gain);
    assert(s.sellBase(0,'patriot'));
    if(!perkFirst)assert(s.buy('service'));
    for(const id of ['service','engineers','plating'])assert(!s.buy(id));
    assert.deepEqual(s.offers.map(o=>o.sold),[true,false,false]);
    assert.deepEqual([s.offers[0].paid,s.baseSale.gain,s.profit,s.today.profit],[95,gain,gain,gain]);
    assert.equal(s.operationQuote('nuke').cost,400);
    assert.equal(s.purse,4000-95+gain);
    s.nextDay();
    assert.equal(s.purse,4000-95+gain-400);
    close(s,'service');
    assert.equal(s.upCost('service'),162);
    assert(s.buy('service'));
    assert.equal(s.baseQuote(1,'patriot').gain,843);
  }
});

test('upfront financing protects a reserved order, even for a profitable sale',()=>{
  for(const gap of [1,0]){
    const s=field(3);
    attack(s,1,3);
    close(s,'plating');
    const quote=s.baseQuote(1,'ciws');
    s.purse=140+quote.cost-gap;
    s.operationBudget=s.purse;
    const before=s.purse;
    assert(s.selectOperation('nuke'));
    assert.equal(s.sellBase(1,'ciws'),!gap);
    if(gap){
      assert.deepEqual([s.purse,s.profit,s.k[1].base.ciws,s.baseSale],[before,0,0,null]);
      assert.match(s.baseQuote(1,'ciws').reason,/Insufficient/);
      assert(s.selectOperation('nuke'));
      assert(s.sellBase(1,'ciws'));
    }
    assert.equal(s.purse,before-quote.cost+quote.bid);
    assert(s.buy('plating'));
    s.nextDay();
    assert.equal(s.purse,before+quote.gain-98-(gap?0:140));
    assert(s.send(0,0));
  }
});

test('lobbyists, cargo racks and credit line raise the bid and the delivery pays the locked price', () => {
  const s = field();
  for (const [id,bid] of [['tongue',46],['crate',64],['bonds',66]]) {
    close(s,id);
    s.tomorrow = null;
    assert.ok(s.buy(id));
    s.nextDay();
    assert.equal(s.price(1,0),bid);
  }
  s.lead = .1;
  const truck = s.idle(), queue = s.k[1].queue;
  assert.ok(s.send(1,0));
  assert.deepEqual([truck.price,truck.cost],[83,25]);
  s.lead = 0;
  assert.notEqual(s.price(1,0),truck.price);
  s.deliver(truck);
  assert.deepEqual([s.profit,s.today.profit,s.k[1].queue-queue],[58,58,9]);
});

test('Cargo Racks apply to the next load, even when the same truck returns', () => {
  const s = field();
  const trucks = [0,1].map(side => {
    const truck = s.idle();
    assert.ok(s.send(side,0));
    return {truck, price:truck.price, cost:truck.cost, load:truck.load};
  });
  close(s,'crate');
  s.tomorrow = null;
  assert.ok(s.buy('crate'));
  s.nextDay();
  s.lead = 0;
  for (const {truck,price,cost,load} of trucks) {
    const team = s.k[truck.side], queue = team.queue, cash = s.purse;
    s.deliver(truck);
    const sale = s.drain().find(e=>e.type==='sale');
    assert.deepEqual([sale.load,sale.price,sale.gain,s.purse-cash],[load,price,price-cost,price]);
    assert.equal(team.queue-queue,load.n);
    truck.state = 'idle';
  }
  const queue = s.k[0].queue;
  assert.equal(s.idle(),trucks[0].truck);
  assert.ok(s.send(0,0));
  s.deliver(trucks[0].truck);
  assert.equal(s.k[0].queue-queue,9);
});

test('cargo retains earlier racks but uses the frontline bonus at arrival, rounded once', () => {
  const s = field();
  s.upg.crate = 1;
  const truck = s.idle();
  assert.ok(s.send(1,0));
  close(s,'crate');
  s.tomorrow = null;
  assert.ok(s.buy('crate'));
  s.nextDay();
  s.lead = .45;
  const queue = s.k[1].queue;
  s.deliver(truck);
  const sale = s.drain().find(e=>e.type==='sale');
  assert.ok(sale.boost>1);
  assert.equal(s.k[1].queue-queue,Math.round(truck.load.n*1.15*sale.boost));
});

test('perk hands respect unlocks and limits and respond to truck loss or a damaged base', () => {
  const s = field();
  for (const [id,day] of [['service',2],['plating',3],['engineers',5]]) {
    const perk = WG.UPGRADES.find(p=>p.id===id);
    // Leave exactly one unfilled perk so eligibility is independent of random draws.
    for (const p of WG.UPGRADES) s.upg[p.id] = p.max;
    s.upg[id]--;
    s.day = day-1;
    assert.deepEqual(s.perkOffers(),[]);
    s.day = day;
    assert.deepEqual(s.perkOffers(),[{id,sold:false}]);
    s.upg[id] = perk.max;
    assert.deepEqual(s.perkOffers(),[]);
  }
  const g = field(5);
  g.wagons[0].state = 'repair';
  close(g);
  const ids = g.offers.map(o=>o.id);
  assert.equal(new Set(ids).size,3);
  assert.ok(['wagon','axle','crate'].includes(ids[0]));
  assert.ok(['tongue','bonds','bulk','service'].includes(ids[1]));
  assert.equal(ids[2],'plating');
  g.k[0].gate = 10;
  assert.ok(['mason','engineers'].includes(g.perkOffers()[2].id));
});

test('armored cabs add 30 HP per level only to newly dispatched trucks', () => {
  const s = field(3);
  for (const [level,hp] of [45,75,105].entries()) {
    if (level) {
      close(s,'plating');
      assert.ok(s.buy('plating'));
      s.nextDay();
    }
    const truck = s.idle();
    assert.ok(s.send(level%2,0));
    assert.equal(truck.hp,hp);
  }
  assert.deepEqual(s.wagons.map(w=>w.hp),[45,75,105]);
  for (const w of s.wagons) s.damageHardware({kind:'truck',side:w.side,w},75);
  assert.deepEqual(s.wagons.map(w=>w.state),['repair','repair','out']);
  assert.equal(s.wagons[2].hp,30);
});

test('field engineers repair only the receiving HQ on logistics delivery and cannot revive it', () => {
  const s = field(5);
  for (const k of s.k) k.gate = k.gateMax-40;
  function deliver(side,good) {
    s.deliver({side,good,price:50,cost:25,load:s.item(good)});
  }
  for (const level of [1,2]) {
    close(s,'engineers');
    assert.ok(s.buy('engineers'));
    s.nextDay();
    const before = s.k[0].gate;
    deliver(0,1);
    assert.equal(s.k[0].gate,before);
    deliver(0,0);
    assert.equal(s.k[0].gate,before+10*level);
    assert.equal(s.k[1].gate,s.k[1].gateMax-40);
  }
  s.k[0].rammed = 1;
  deliver(0,0);
  assert.deepEqual([s.k[0].gate,s.k[0].rammed],[s.k[0].gateMax,0]);
  s.k[1].gate = 0;
  deliver(1,0);
  assert.equal(s.k[1].gate,0);
});

test('both buyers can fill all eight orders in one closing and refill the next day',()=>{
  const s=field(16);
  for(const side of [0,1])for(const tier of [6,7,9])attack(s,side,tier);
  close(s,'service','engineers');
  assert(!s.refillAll(),'no automatic installation');
  let gain=0,initial=s.purse;
  for(const {id} of batteries)for(const side of [0,1]){
    const q=s.baseQuote(side,id);
    assert.equal(q.reason,'');
    assert(s.sellBase(side,id));
    gain+=q.gain;
    assert(!s.sellBase(side,id));
    assert.equal(s.purse,initial+gain);
  }
  assert.equal(s.baseSales.length,8);
  assert.equal(s.profit,gain);
  assert(s.buy('service'));
  assert(!s.buy('engineers'));
  assert.equal(s.drain().filter(e=>e.type==='baseSale').length,8);
  s.nextDay();
  assert.equal(s.baseSales.length,0);
  assert(!s.refillAll());
  for(const k of s.k)for(const rack of [k.ciws,...Object.values(k.defense)]){
    if(k.i)rack.ammo--;
    else rack.ammo=rack.reserve=0;
    rack.reload=1.25;
  }
  close(s);
  const batch=s.refillQuote(),before=s.purse;
  assert.equal(batch.count,8);
  assert.equal(batch.gain,batch.bid-batch.totalCost);
  assert(s.refillAll());
  assert.equal(s.purse,before+batch.gain);
  assert.equal(s.today.profit,batch.gain);
  assert.equal(s.baseSales.length,8);
  assert.equal(s.drain().filter(e=>e.type==='baseSale').length,8);
  for(const k of s.k)for(const {id,capacity} of batteries){
    assert.equal(k.base[id],1);
    assert.equal(s.defenseAmmo(k.i,id).ammo,capacity);
    const rack=id==='ciws'?k.ciws:k.defense[id];
    assert.equal(rack.reload,1.25);
  }
  assert(!s.refillAll());
  assert.equal(s.refillQuote().count,0);
  assert.equal(s.purse,before+batch.gain);
  assert.equal(s.baseSales.length,8);
});

test('Refill all uses earlier margins, leaves a reserved field order intact and never partially commits',()=>{
  const s=field(9);
  attack(s,0,6);attack(s,1,9);
  close(s);
  assert(s.sellBase(0,'ciws')&&s.sellBase(1,'patriot'));
  s.nextDay();
  const racks=[s.k[0].ciws,s.k[1].defense.patriot];
  for(const rack of racks)rack.reserve=rack.ammo=0;
  close(s);
  assert(s.selectOperation('nuke'));
  const reserve=s.operation.cost,q=s.refillQuote(),profit=s.profit;
  assert.equal(q.count,2);
  assert.equal(q.cost,q.orders[1].cost-q.orders[0].gain);
  assert(q.cost<q.orders[1].cost);
  s.purse=reserve+q.cost-1;
  assert.match(s.refillQuote().reason,/funds/);
  assert(!s.refillAll());
  assert.deepEqual(racks.map(r=>r.ammo+r.reserve),[0,0]);
  assert.deepEqual([s.purse,s.profit,s.baseSales.length],[reserve+q.cost-1,profit,0]);
  s.purse++;
  assert(s.refillAll());
  assert.equal(s.operation.cost,reserve);
  assert.equal(s.k[0].base.dome,0);
  assert(s.sellBase(0,'dome'));
  const cash=s.purse;
  s.nextDay();
  assert.equal(s.purse,cash-reserve);
  assert.equal(s.fallout,15);
});
