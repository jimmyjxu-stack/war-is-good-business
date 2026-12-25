const assert=require("node:assert/strict");
for(const f of ["engine","sim","tech","traffic","roster"])require("./modern/"+f+".js");
let aggregate={};
for(let seed=1;seed<=8;seed++){
  const sim=new WG.Sim(seed),counts=[0,0],loads=new Set(), types={};let tick=0,bought=0,spins=0;
  while(sim.day<=11&&sim.phase!=='over'){
    if(sim.phase==='dawn'){
      for(const o of sim.offers)if(sim.purse>=sim.upCost(o.id)+sim.cost(1)*3&&sim.buy(o.id))bought++;
      sim.nextDay();continue;
    }
    if(tick++%45===0){
      const leader=Number(sim.lead<0),side=Math.abs(sim.lead)>.08?1-leader:tick%2;
      const options=[0,1,2,3].filter(slot=>sim.unlocked(slot)&&!sim.why(side,slot));
      if(options.length)sim.send(side,options[counts[side]++%options.length]);
      if(Math.abs(sim.lead)>.52){
        if(!sim.brickReason(leader))sim.brick(leader);
        else if(Math.abs(sim.lead)>.65&&sim.orders&&!sim.offline(leader))sim.forge();
      }
    }
    sim.step(WG.TUNE.STEP);
    for(const p of sim.shots){
      assert(Number.isFinite(p.x+p.y+p.z+p.yaw+p.pitch));
      if(p.loitering&&!p.alreadyNoted){p.alreadyNoted=true;spins++}
    }
    for(const k of sim.k){
      assert(k.powder>=0);
      for(const b of Object.values(k.hardware))if(!b.dead)assert(Number.isFinite(b.x+b.y+b.z+b.hp));
    }
    for(const e of sim.drain()){
      if(['ram','ramdown','overrun','atshot','athit','tankshot'].includes(e.type)){
        const name=e.type==='athit'&&!e.hit?'atMiss':e.armor?'duel':e.type;
        aggregate[name]=(aggregate[name]||0)+1;
      }
      if(e.type==='sale')loads.add(e.load.name);
      if(e.type==='unitdown'||e.type==='boom'||e.type==='shot'||e.type==='crash'){
        const key=e.type==='unitdown'?e.kind:e.type==='crash'?'crash':e.type+(e.rocket?'Rocket':e.drone?'Drone':e.missile?'Missile':'Shell');
        types[key]=(types[key]||0)+1;aggregate[key]=(aggregate[key]||0)+1;
        assert(Number.isFinite(e.x+e.y+e.z));
      }
    }
    assert(sim.purse>=0&&Number.isFinite(sim.lead));assert(tick<=11*WG.TUNE.DAY/WG.TUNE.STEP);
  }
  console.log(seed,sim.day-1,'days',sim.stats.sold,'sales',sim.stats.airLosses,'air losses',spins,'orbiting drones',types.jet||0,'jets down',types.gunship||0,'helis down');
}
console.log(aggregate);
