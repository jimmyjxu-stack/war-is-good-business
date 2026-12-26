// Compare the same scripted play styles across local builds, e.g.
// node campaign-profiles.cjs ../previous-source --count 8
// node campaign-profiles.cjs --count 8 [--start 1] [--defenses one] [--profile mixed] [--json]
// Counts describe scripted campaigns, not player win rates. No simulation state
// or randomness is overridden. Both profiles leave calls and field orders alone.
'use strict';
const {parseArgs}=require('node:util');
const path=require('node:path');
const assert=require('node:assert/strict');
const {values,positionals}=parseArgs({allowPositionals:true,options:{
  count:{type:'string',default:'8'},start:{type:'string',default:'1'},
  defenses:{type:'string',default:'all'},profile:{type:'string',default:'both'},
  json:{type:'boolean',default:false}
}});
const count=Number(values.count),start=Number(values.start);
assert.ok(positionals.length<=1&&Number.isSafeInteger(count)&&count>0&&
  Number.isSafeInteger(start)&&start>0&&Number.isSafeInteger(start+count));
assert.ok(['all','one','none'].includes(values.defenses));
assert.ok(['mixed','greedy','both'].includes(values.profile));
const root=path.resolve(positionals[0]||__dirname);
for(const file of ['engine','sim','tech','traffic','roster'])require(path.join(root,'modern',file+'.js'));
const {Sim,TUNE,fmt,fmtExact}=globalThis.WG;
const milestones=[4,7,11,14,16],last=16;
const stepCount=seconds=>Math.round(seconds/TUNE.STEP);
const hp=k=>Math.ceil(100*k.gate/k.gateMax);

function shop(sim,profile,run){
  // Follow the suggested defense first. Refresh prices after each sale.
  // Old builds block additional orders automatically through their quotes.
  const limit=values.defenses==='all'?2*WG.DEFENSES.length:values.defenses==='one'?1:0;
  for(let i=0;i<limit;i++){
    const kind=sim.suggestedDefense();
    if(!kind)break;
    // Alternate equal offers between sides across days and seed pairs.
    const first=(run.seed+sim.day)%2;
    const bids=[first,1-first].map(side=>sim.baseQuote(side,kind)).filter(q=>q&&!q.reason);
    if(!bids.length)break;
    if(profile==='mixed')bids.sort((a,b)=>hp(sim.k[a.side])-hp(sim.k[b.side]));
    else bids.sort((a,b)=>b.gain-a.gain);
    const q=bids[0],cash=sim.purse;
    assert.ok(sim.sellBase(q.side,kind));
    assert.equal(sim.purse,cash+q.gain);
    assert.equal(sim.defenseAmmo(q.side,kind).ammo,q.capacity);
    run[q.restock?'refills':'installs']++;
    run.byBuyer[q.side]++;
  }
  const offers=sim.offers.slice();
  // Pick the first affordable card, moving repairs to the front for a
  // damaged HQ or better bids to the front for the profit-seeking profile.
  const preferred=profile==='greedy'?['tongue','crate','service']:
    sim.k.some(k=>hp(k)<70)?['mason','engineers']:[];
  offers.sort((a,b)=>Number(preferred.includes(b.id))-Number(preferred.includes(a.id)));
  for(const offer of offers)if(sim.buy(offer.id)){run.perks++;break}
  sim.nextDay();
}

function campaign(seed,profile){
  const sim=new Sim(seed),cargo=[0,0];
  const run={seed,installs:0,refills:0,perks:0,recalls:0,sold:[0,0],byBuyer:[0,0],firepower:{}};
  let turns=0,dispatches=0,dayTick=0,lastRecall=-Infinity;
  while(sim.phase!=='over'){
    if(sim.phase==='dawn'){
      if(sim.day===last)break; // No extra shop profit beyond the cutoff.
      shop(sim,profile,run);
      dayTick=0;
    }
    assert.ok(dayTick<=stepCount(TUNE.DAY)+1);
    // A first click after one second and then at most one action every
    // three seconds. A missed opportunity or recall uses the whole turn.
    if(dayTick++%stepCount(3)===stepCount(1)){
      turns++;
      if(profile==='mixed'){
        const front=Math.round(50+49*sim.lead);
        if(Math.abs(front-50)>=32&&turns-lastRecall>=5&&sim.orders&&sim.forge()){
          lastRecall=turns;
          run.recalls++;
        }else{
          // Rotate available goods for each buyer. Alternate in a close
          // game, diverting two out of three turns when one side is losing.
          const delta=hp(sim.k[0])-hp(sim.k[1]);
          let side=(seed+dispatches)%2;
          if(turns%3){
            if(Math.abs(front-50)>=10)side=Number(front>50);
            else if(Math.abs(delta)>=25)side=Number(delta>0);
          }
          const slots=[0,1,2,3].filter(i=>!sim.why(side,i));
          if(slots.length){
            const slot=slots[cargo[side]++%slots.length];
            assert.ok(sim.send(side,slot));
            dispatches++;
          }
        }
      }else{
        // Take the best profitable visible margin, alternating ties.
        const bids=[];
        for(const side of [0,1])for(let slot=0;slot<4;slot++){
          if(sim.why(side,slot))continue;
          const margin=sim.price(side,slot)-sim.cost(slot);
          if(margin>0)bids.push({side,slot,margin:margin<100?margin:Math.round(margin/10)*10});
        }
        const best=bids.sort((a,b)=>b.margin-a.margin||
          Number(b.side===(seed+dispatches)%2)-Number(a.side===(seed+dispatches)%2))[0];
        if(best){assert.ok(sim.send(best.side,best.slot));dispatches++}
      }
    }
    sim.step(TUNE.STEP);
    for(const event of sim.drain())if(event.type==='sale'){
      run.sold[event.side]++;
      // Attribute late arrivals to the purchased weapon, never to the
      // delivery day's unlock or an order that left the depot but failed.
      if(event.good===3){
        const tier=event.load.day;
        run.firepower[tier]=(run.firepower[tier]||0)+1;
      }
    }
  }
  assert.equal(run.sold[0]+run.sold[1],sim.stats.sold);
  run.reached=sim.day;
  run.outcome=sim.phase==='dawn'?'completed':sim.winner===-1?'broke':sim.winner===0?'westFell':'eastFell';
  run.profit=fmtExact(sim.profit);
  run.profitUnits=sim.profit;
  return run;
}

for(const profile of values.profile==='both'?['mixed','greedy']:[values.profile]){
  const runs=Array.from({length:count},(_,i)=>campaign(start+i,profile));
  const sorted=runs.map(r=>r.profitUnits).sort((a,b)=>a-b);
  const middle=Math.floor(count/2);
  const tally=f=>runs.filter(f).length;
  const days=Object.fromEntries(milestones.map(d=>[d,tally(r=>r.reached>=d)]));
  const outcomes=Object.fromEntries(['eastFell','westFell','broke','completed'].map(o=>[o,tally(r=>r.outcome===o)]));
  const firepower=WG.hardware.filter(i=>i.slot===3).map(({day,name})=>({
    day,name,campaigns:tally(r=>r.firepower[day]),loads:runs.reduce((n,r)=>n+(r.firepower[day]||0),0)
  }));
  const medianProfit=fmt((sorted[middle]+sorted[count-1-middle])/2);
  const result={profile,start,count,defenses:values.defenses,days,outcomes,medianProfit,firepower,runs};
  if(values.json)console.log(JSON.stringify(result));
  else{
    console.log({profile,start,count,defenses:values.defenses,days,outcomes,medianProfit});
    console.table(runs.map(({firepower,sold,byBuyer,profitUnits,...r})=>({...r,east:sold[0],west:sold[1],lastFirepower:Math.max(0,...Object.keys(firepower))})));
    console.table(firepower);
  }
}
