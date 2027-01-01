'use strict';
const assert = require('node:assert/strict');
for (const file of ['engine','sim','tech','traffic','roster']) require('./modern/'+file+'.js');

// Use the same actions as the keyboard and on-screen controls. No funds,
// deliveries, technologies, cooldowns or battlefield positions are injected.
function replayCampaign({seed,days=WG.lastTechDay,period=35,operation='nuke',baseDeals=true,cause="goose"}) {
  const sim=new WG.Sim(seed,cause), counts=[0,0], loads=new Set(), types={};
  const orbits=new Set();
  const maxRacks=WG.UPGRADES.find(p=>p.id==='crate').max;
  let tick=0,bought=0;
  function count(key) {types[key]=(types[key]||0)+1}

  while (sim.day<=days && sim.phase!=='over') {
    if (sim.phase==='dawn') {
      if(baseDeals){
        // Prefer the trailing HQ. Only serve a customer exposed to a real
        // threat, with a defense or refill we can finance at this closing.
        const trailing=Number(sim.lead>=0);
        for(let n=0;n<WG.DEFENSES.length*2;n++){
          const kind=sim.suggestedDefense();
          const q=[trailing,1-trailing].map(i=>sim.baseQuote(i,kind)).find(q=>q&&!q.reason);
          if(!q)break;
          const cash=sim.purse;
          assert(q.cost>0&&cash>=q.cost&&q.gain===q.bid-q.cost);
          assert(WG.DEFENSES.find(d=>d.id===kind).day||sim.k[q.side].threats[kind],'towers open by day, batteries by threat');
          assert(sim.sellBase(q.side,kind));
          assert(!sim.sellBase(q.side,kind),'full stores cannot be sold twice');
          assert.equal(sim.purse,cash+q.gain);
          assert.equal(sim.defenseAmmo(q.side,kind).ammo,q.capacity);
          count('baseSale');
          count(q.restock?'restock':'install');
          if(baseDeals==='one')break;
        }
      }
      // Extra trucks prevent long gaps between deliveries. Once the fleet
      // is full, favor better bids (especially from the trailing army),
      // larger shipments, and discounts over more specialized perks.
      const priority=['wagon','bonds','tongue','crate','bulk','axle','mason','engineers','orders','plating','service'];
      const rank=offer=>priority.includes(offer.id)?priority.indexOf(offer.id):priority.length;
      const offers=sim.offers.slice().sort((a,b)=>rank(a)-rank(b));
      for (const offer of offers) {
        if (sim.purse>=sim.upCost(offer.id)+sim.cost(1)*3 && sim.buy(offer.id)) {
          bought++;
          assert.equal(sim.buy(offer.id),false);
          break;
        }
      }
      // Exercise the actual reservation, shared cooldown and dawn charge.
      if (sim.day<days && !sim.operationQuote(operation).reason) {
        const cash=sim.purse;
        assert(sim.selectOperation(operation));
        const quote=sim.operation;
        assert.equal(sim.purse,cash);
        sim.nextDay();
        assert.equal(sim.purse,cash-quote.cost);
        assert.equal(sim.operation,null);
      } else sim.nextDay();
      continue;
    }
    if (tick++%period===0) {
      // Favor the trailing buyer, alternate in a close fight, and rotate
      // through that side's available goods. Break up severe advances.
      const leader=Number(sim.lead<0),side=Math.abs(sim.lead)>.08?1-leader:(Math.floor((tick-1)/period)+1)%2;
      const options=[0,1,2,3].filter(slot=>sim.unlocked(slot)&&!sim.why(side,slot));
      if (options.length) {
        const slot=options[counts[side]++%options.length];
        const margin=i=>sim.price(side,i)-sim.cost(i);
        // With full cargo racks and better bids, take profitable priority
        // orders. Otherwise keep rotating through the four supply lines.
        const trading=sim.upg.crate===maxRacks && sim.upg.tongue>0;
        const rush=trading && sim.want?.side===side && options.includes(sim.want.good)
          && margin(sim.want.good)>margin(slot);
        assert(sim.send(side,rush?sim.want.good:slot));
        // Three levels of Lobbyists raise prices by over 40%. Use a spare
        // truck for the best remaining bid, leaving another truck ready.
        // Read quotes again because that first shipment lowered demand.
        if (trading && sim.upg.tongue>=3 && sim.wagons.filter(w=>w.state==='idle').length>=2) {
          const best=options.reduce((a,b)=>margin(a)>margin(b)?a:b);
          if (margin(best)>0 && !sim.why(side,best)) assert(sim.send(side,best));
        }
      }
      if (Math.abs(sim.lead)>.52) {
        if (!sim.brickReason(leader)) sim.brick(leader);
        else if (Math.abs(sim.lead)>.65 && sim.orders && !sim.offline(leader)) sim.forge();
      }
    }
    sim.step(WG.TUNE.STEP);
    for (const p of sim.shots) {
      assert(Number.isFinite(p.x+p.y+p.z+p.yaw+p.pitch));
      if (p.loitering) orbits.add(p.uid);
    }
    for (const k of sim.k) {
      assert(k.powder>=0 && k.droneQueue>=0);
      for(const rack of [k.ciws,...Object.values(k.defense)]){
        assert(rack.ammo>=0 && rack.ammo<=rack.max && rack.reserve>=0);
        assert(rack.reserve+rack.ammo<=rack.capacity);
      }
      assert(Object.values(k.air).every(x=>Number.isFinite(x)&&x>=0));
      assert.equal(k.powder,k.supply.powder.reduce((sum,lot)=>sum+lot.n,0));
      for (const b of Object.values(k.hardware)) if (!b.dead) assert(Number.isFinite(b.x+b.y+b.z+b.hp));
    }
    for (const m of sim.mechs) assert(Number.isFinite(m.x+m.z+m.hp+m.yaw+m.pitch));
    for (const e of sim.drain()) {
      if (e.type==='sale') loads.add(e.load.name);
      if (e.type==='operation') count(e.kind);
      if (['ram','ramdown','overrun','atshot','athit','tankshot'].includes(e.type)) {
        count(e.type==='athit'&&!e.hit?'atMiss':e.armor?'duel':e.type);
      }
      if (e.type==='beam'||e.type==='burst') {
        count(e.kind||e.type);
        assert(Number.isFinite(e.x+e.y+e.z+e.tx+e.ty+e.tz));
      }
      if (['unitdown','boom','shot','crash'].includes(e.type)) {
        const key=e.type==='unitdown'?e.kind:e.type==='crash'?'crash':e.type+(e.rocket?'Rocket':e.drone?'Drone':e.missile?'Missile':'Shell');
        count(key);
        assert(Number.isFinite(e.x+e.y+e.z));
      }
    }
    assert(sim.purse>=0&&Number.isFinite(sim.purse+sim.profit+sim.lead+sim.fallout+sim.emp));
    assert(tick<=days*WG.TUNE.DAY/WG.TUNE.STEP);
  }
  const summary={seed,days:sim.day-1,baseSales:types.baseSale||0,installs:types.install||0,refills:types.restock||0,operation,uses:types[operation]||0,bought,sold:sim.stats.sold,
    profit:WG.fmt(sim.profit),intercepts:sim.stats.intercepts,shutdowns:sim.stats.bricks,cargoTypes:loads.size,
    airLosses:sim.stats.airLosses,orbits:orbits.size,jetsDown:types.jet||0,helisDown:types.gunship||0};
  return {sim,summary,loads,types};
}

module.exports=replayCampaign;

if (require.main===module) {
  const aggregate={};
  for (let seed=1;seed<=8;seed++) {
    const {summary,types}=replayCampaign({seed,baseDeals:true,operation:seed%2?'nuke':'emp'});
    console.log(JSON.stringify(summary));
    for (const [k,v] of Object.entries(types)) aggregate[k]=(aggregate[k]||0)+v;
  }
  console.log(aggregate);
}
