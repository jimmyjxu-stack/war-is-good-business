// Scripted beginners: on which day does a new player lose, and with how much money?
// node beginners.cjs [game directory] [--count 60] [--start 1] [--days 5] [--jobs n]
//   [--shop mixed|none|cheap] [--profiles 1,2,3,4,5,6,7] [--cause goose] [--rookie] [--field river] [--json]
// Seeds, clicks and purchases are repeatable. No simulation state is changed.
// --rookie adds the help for a player's first campaigns. --field applies a battlefield's rules.
// --shop mixed: odd seeds buy nothing, even seeds buy the cheapest perk they can afford.
'use strict';
const path=require('node:path'),{spawn}=require('node:child_process'),{parseArgs}=require('node:util');
const {values:V,positionals}=parseArgs({allowPositionals:true,options:{
  count:{type:'string',default:'60'},start:{type:'string',default:'1'},days:{type:'string',default:'5'},
  jobs:{type:'string',default:String(Math.max(2,Math.min(8,require('node:os').availableParallelism())))},shop:{type:'string',default:'mixed'},profiles:{type:'string',default:'1,2,3,4,5,6,7'},
  cause:{type:'string',default:'goose'},rookie:{type:'boolean'},field:{type:'string',default:'river'},json:{type:'boolean'},worker:{type:'boolean'}}});
const root=path.resolve(positionals[0]||'.'),days=+V.days;

// The player's own randomness, separate from the campaign's.
function random(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const open=(g,side)=>[0,1,2,3].filter(slot=>!g.why(side,slot));
const any=(g,r,side)=>{const o=open(g,side);return o.length?[side,o[Math.floor(r()*o.length)]]:null};
// act returns [side, cargo] or null. pace is the time between clicks in seconds.
// The first truck always leaves at second 0: a first campaign waits for it.
const PROFILES={
  1:{name:'1 highest bid',pace:[3,5],act(g){
    let best=null,most=-Infinity;
    for(const side of [0,1])for(const slot of open(g,side)){
      const margin=g.price(side,slot)-g.cost(slot); // The number printed on the button.
      if(margin>most){most=margin;best=[side,slot]}
    }
    return best}},
  2:{name:'2 left button',pace:[3,5],act:g=>g.why(0,0)?null:[0,0]},
  3:{name:'3 alternates sides',pace:[4,6],act:(g,r,n)=>any(g,r,n%2)},
  4:{name:'4 random',pace:[6,10],act:(g,r)=>any(g,r,r()<.5?0:1)},
  5:{name:'5 slow random',pace:[15,15],act:(g,r)=>any(g,r,r()<.5?0:1)},
  6:{name:'6 follows the coach',pace:[4,7],act(g,r,n){const side=g.lead>=0?1:0,o=open(g,side);return o.length?[side,o[n%o.length]]:null}},
  7:{name:'7 idle after one',pace:[1e9,1e9],act:()=>[0,0]}
};
function campaign(seed,id){
  const {TUNE,Sim}=WG,p=PROFILES[id],r=random(seed*7919+13);
  const g=WG.Campaign.prepare(new Sim(seed,V.cause),{rookie:!!V.rookie,theater:V.field,offers:false});
  const buys=V.shop==='cheap'||V.shop==='mixed'&&seed%2===0;
  const run={id,seed,purse:[],trucks:0,reprieve:null,fall:null};
  let next=0,even=0;
  while(g.phase!=='over'){
    if(g.phase==='dawn'){
      run.purse[g.day]=g.purse;
      if(g.day===1){
        const spare=g.purse-g.breadMin()-4;
        run.shop={offers:g.offers.filter(o=>g.upCost(o.id)<=spare).length,
          perks:WG.UPGRADES.filter(u=>!u.day||u.day<=1).map(u=>[u.name,g.upCost(u.id),g.upCost(u.id)<=spare]),
          tower:g.defenseStock().some(d=>[0,1].some(s=>!g.baseQuote(s,d.id).reason))};
      }
      if(g.day>=days)break;
      if(buys)for(const o of g.offers.slice().sort((a,b)=>g.upCost(a.id)-g.upCost(b.id)))if(g.buy(o.id))break;
      g.nextDay();
      next=id==='7'?Infinity:1+2*r();
      continue;
    }
    if(g.clock>=next){
      const a=p.act(g,r,run.trucks);
      if(a&&g.send(...a))run.trucks++;
      next=g.clock+p.pace[0]+(p.pace[1]-p.pace[0])*r();
    }
    g.step(TUNE.STEP);
    if(Math.abs(g.lead)<.5)even=g.time;
    for(const e of g.drain()){
      // First alarm of each HQ: every later one is a repeated warning.
      if(e.type==='alarm')(run.alarms||=[])[e.side]??=g.time;
      if(e.type==='reprieve')run.reprieve=g.time;
      if(e.type==='fall'){run.fall=g.time;run.slide=g.time-even;run.alarm=g.time-(run.alarms?.[e.side]??g.time)}
    }
  }
  run.day=g.day;run.lost=g.phase==='over';run.broke=run.lost&&g.winner<0;
  return run;
}
const median=list=>{const a=list.filter(Number.isFinite).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:null};

if(V.worker){
  for(const file of ['engine','traffic','freight','sim','tech','campaign','shaders','models','roster','theaters'])require(path.join(root,'modern',file+'.js'));
  let text='';process.stdin.on('data',d=>text+=d).on('end',()=>{
    for(const [seed,id] of JSON.parse(text))process.stdout.write(JSON.stringify(campaign(seed,id))+'\n');
  });
}else(async()=>{
  const ids=V.profiles.split(','),count=+V.count,work=[],runs=[],began=Date.now();
  for(let i=0;i<count;i++)for(const id of ids)work.push([+V.start+i,id]);
  await Promise.all(Array.from({length:+V.jobs},(_,j)=>new Promise((done,fail)=>{
    const child=spawn(process.execPath,['--max-semi-space-size=32',__filename,...process.argv.slice(2),'--worker'],{stdio:['pipe','pipe','inherit']});
    let out='';child.stdout.on('data',d=>out+=d);
    child.on('close',code=>{if(code)return fail(Error('worker failed'));for(const line of out.split('\n'))if(line)runs.push(JSON.parse(line));done()});
    child.stdin.end(JSON.stringify(work.filter((_,i)=>i%+V.jobs===j)));
  })));
  if(V.json)return console.log(JSON.stringify(runs));
  for(const file of ['engine','sim'])require(path.join(root,'modern',file+'.js'));
  const cash=n=>n==null?'-':WG.fmt(n),pct=n=>Math.round(100*n)+'%',sec=n=>n==null?'-':n.toFixed(0)+' s';
  const table={},shop={};
  for(const id of ids){
    const list=runs.filter(r=>r.id===id),share=f=>pct(list.filter(f).length/list.length),row=table[PROFILES[id].name]={};
    for(let d=1;d<=days;d++)row['lost d'+d]=share(r=>r.lost&&r.day===d);
    row['sees d'+days]=share(r=>r.day>=days);
    row['median day']=median(list.map(r=>r.day))+(list.filter(r=>!r.lost).length*2>list.length?'+':'');
    for(let d=1;d<=3;d++)row['cash d'+d]=cash(median(list.map(r=>r.purse[d])));
    row.trucks=median(list.map(r=>r.trucks));
    // Medians for the campaigns that end in a fall, in seconds of battle before it.
    row['lead 50% >']=sec(median(list.map(r=>r.slide)));
    row['1st alarm >']=sec(median(list.map(r=>r.alarm)));
    row['reprieve >']=sec(median(list.map(r=>r.reprieve&&r.fall?r.fall-r.reprieve:null)));
    row.reprieved=share(r=>r.reprieve);
    if(list.some(r=>r.broke))row.broke=share(r=>r.broke);
    const first=list.filter(r=>r.shop);
    if(!first.length)continue;
    const buy=shop[PROFILES[id].name]={'a tower':pct(first.filter(r=>r.shop.tower).length/first.length),
      'any of the 3 perks':pct(first.filter(r=>r.shop.offers).length/first.length)};
    first[0].shop.perks.forEach(([name,cost],i)=>buy[name+' '+WG.fmt(cost)]=pct(first.filter(r=>r.shop.perks[i][2]).length/first.length));
  }
  console.log(`${count} seeds per beginner · scenario ${V.cause} · shop ${V.shop} · ${V.rookie?'first-campaign help':'plain rules'} · ${V.field} · days 1 to ${days}`);
  console.table(table);
  console.log('Share that can afford it in the first shop');
  console.table(shop);
  console.log(((Date.now()-began)/1000).toFixed(0)+' s');
})().catch(e=>{console.error(e);process.exitCode=1});
