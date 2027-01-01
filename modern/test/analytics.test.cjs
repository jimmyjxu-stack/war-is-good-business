'use strict';
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const assert = require('node:assert/strict'), test = require('node:test');
const script = fs.readFileSync(path.resolve(__dirname,'../analytics.js'),'utf8');
const gameURL = 'https://jimmyjxu-stack.github.io/war-is-good-business/';
const token = 'phc_mockAnalyticsGameOnlyFakeKey';

function client({href=gameURL,navigator={},touch=false,storage=new Map(),configured=true,
  offline=false,region='us',status=200,result='ok',hidden=false,writable=true,now=1700000000000}={}) {
  const events=[], listeners={};
  const mock={
    location:new URL(href), navigator, crypto, performance:{now:()=>now}, Date:class extends Date{static now(){return now}},
    WG:{TUNE:{DAY:45},UPGRADES:[{id:'axle'},{id:'orders'}],DEFENSES:[{id:'dome'}]},
    matchMedia:()=>({matches:touch}), AbortController, URLSearchParams, setTimeout, clearTimeout,
    document:{hidden},addEventListener:(name,fn)=>listeners[name]=fn,
    Octant:{store:()=>({
      get:(k,otherwise)=>storage.get(k)??otherwise,
      set:(k,v)=>writable && storage.set(k,v), remove:k=>storage.delete(k)
    })},
    async fetch(url,opts){
      const wire=JSON.parse(opts.body), e=wire.batch[0];
      events.push({url,opts,wire,...e});
      if (offline) throw Error('Connection unavailable');
      return {status,ok:status===200,headers:new Headers(),json:async()=>({results:{[e.uuid]:{result}}})};
    }
  };
  const conf=configured?{region,token,build:'0.0.0'}:null;
  vm.runInNewContext(script.replace('/*PLAY_STATS*/null',JSON.stringify(conf)),mock);
  return {stats:mock.WG.stats,storage,events,now:()=>now,advance:ms=>now+=ms,
    visible(){mock.document.hidden=false;listeners.visibilitychange()},
    elsewhere(k,v){storage.set(k,v);listeners.storage({key:'wgb.posthog.'+k})}};
}
const names = events => events.map(e=>e.event.slice(4));

test('Default visible load and campaigns have separate IDs and store only running totals',()=>{
  const {stats,events,storage,visible}=client({hidden:true,href:gameURL+'index.html?utm_source=untrusted',touch:true});
  assert(stats.allowed);
  assert.equal(events.length,0);
  visible();visible();
  stats.start();stats.event('dispatch',1);stats.retire();stats.start();
  assert.deepEqual(names(events),['pageview','start','dispatch','retire','start']);
  assert.deepEqual([...storage.keys()],['totals']);
  assert.deepEqual(Object.keys(storage.get('totals')).sort(),['day','days','ms','runs','seen','sitting']);
  assert.notEqual(events[0].distinct_id,events[1].distinct_id);
  assert.notEqual(events[1].distinct_id,events[4].distinct_id);
  assert.equal(events[1].distinct_id,events[2].distinct_id);
  assert.equal(events[1].properties.run_id,events[1].distinct_id);
  assert.equal(events[1].properties.linked,false);
  assert.equal(events[1].properties.device,'touch');
  assert.deepEqual(Object.keys(events[0].properties).sort(),['$geoip_disable','$ip','build','is_test']);
  assert.deepEqual(Object.keys(events[1].properties).sort(),['$geoip_disable','$ip','active_seconds','build','day','device','game_seconds','is_test','linked','new_day','play_days','player_minutes','player_minutes_from','run_id','run_n','session_run']);
  assert.deepEqual(Object.keys(events[2].properties).sort(),['$geoip_disable','$ip','active_seconds','build','day','device','game_seconds','is_test','linked','player_minutes','player_minutes_from','run_id']);
  for(const {url,opts,wire,properties} of events){
    assert.equal(url,'https://us.i.posthog.com/i/v1/analytics/events');
    assert.equal(opts.headers.Authorization,'Bearer '+token);
    assert.equal(opts.headers['PostHog-Attempt'],'1');
    assert.equal(opts.headers['PostHog-Sdk-Info'],'wgb/0.0.0');
    assert.equal(wire.batch.length,1);
    const e=wire.batch[0];
    assert.deepEqual(Object.keys(e).sort(),['distinct_id','event','options','properties','timestamp','uuid']);
    assert.equal(wire.created_at,e.timestamp);
    assert.equal(e.options.process_person_profile,false);
    assert.equal(properties.$ip,null);assert.equal(properties.$geoip_disable,true);
    assert(!opts.body.includes('untrusted'));
    assert.notEqual(e.uuid,opts.headers['PostHog-Request-Id']);
    assert.equal(opts.method,'POST');assert.equal(opts.referrerPolicy,'no-referrer');assert.equal(opts.credentials,'omit');
  }
});

test('Privacy signals, unsupported hosts, automation and offline copies override saved choices',()=>{
  for(const variant of [{configured:false},{href:'file:///game.html'},{href:'https://example.invalid/'},
    {href:gameURL+'preview'},{href:gameURL+'?noanalytics'},{href:gameURL+'?seed=8'},{href:gameURL+'?war=trial'},
    {navigator:{globalPrivacyControl:true}},{navigator:{webdriver:true}},{navigator:{doNotTrack:'1'}},
    {navigator:{msDoNotTrack:'1'}},{navigator:{doNotTrack:'yes'}}]){
    const {stats,events,storage}=client({...variant,storage:new Map([['enabled',true],['remember',true]])});
    assert(!stats.available);
    stats.start();stats.event('sale',1);
    assert.equal(events.length,0);assert(!storage.has('visitor'));
  }
});

test('An earlier denial survives reload and sends no reports',()=>{
  const storage=new Map([['enabled',false],['remember',true],['visitor',{id:crypto.randomUUID()}]]);
  for (let i=0;i<2;i++){
    const {stats,events}=client({storage});
    stats.start();stats.event('sale',1);stats.retire();
    assert(!stats.allowed);assert.deepEqual(events,[]);
    assert.equal(storage.get('enabled'),false);
    assert(!storage.has('visitor')&&!storage.has('remember'));
  }
});

test('Milestones are deduplicated per run or day. Only confirmed, allowlisted receipts repeat',()=>{
  const {stats,events}=client();
  stats.start();
  for(const kind of ['day','deny','news','dispatch','dispatch','sale','sale','retreat','brick','reduced','dawn','dawn'])
    stats.event(kind,1);
  stats.event('buy',1,{id:'axle',price:500,text:'untrusted'});
  stats.event('baseSale',1,{kind:'dome',side:0,restock:false});
  for(const kind of ['day','day','dispatch','sale','dawn'])stats.event(kind,2);
  stats.event('buy',2,{id:'orders'});
  stats.event('baseSale',2,{kind:'dome',side:0,restock:true});
  stats.event('baseSale',2,{kind:'untrusted',side:0});
  stats.event('operation',3,{kind:'untrusted'});
  stats.event('operation',3,{kind:'emp'});
  for(const kind of ['day','broke','fall','home'])stats.event(kind,3);
  assert.deepEqual(names(events),['pageview','start','dispatch','delivery','recall','shutdown','reduced','dawn',
    'purchase','upgrade','purchase','day','dawn','purchase','purchase','purchase','day','broke']);
  assert.deepEqual(events.filter(e=>e.event==='wgb_purchase').map(e=>[e.properties.category,e.properties.item]),
    [['upgrade','axle'],['defense','dome'],['upgrade','orders'],['refill','dome'],['operation','emp']]);
  assert.equal(events.find(e=>e.event==='wgb_dawn').properties.days_survived,1);
  assert.equal(events.at(-1).properties.days_survived,2);
  assert.equal(events.at(-1).properties.end_reason,'credit_exhausted');
  assert(!events.some(e=>e.opts.body.includes('untrusted')||e.opts.body.includes('"price"')));
  stats.start();stats.event('fall',1,{side:1});
  assert.equal(events.at(-1).properties.side,'west');
  assert.equal(events.at(-1).properties.end_reason,'hq_fell');
  assert.equal(events.at(-1).properties.days_survived,0);
  stats.start();stats.event('day',2);stats.retire();
  assert.equal(events.at(-1).properties.end_reason,'retired');
});

test('No returning visitor identity survives migration, restart or reload',()=>{
  const old=crypto.randomUUID(), storage=new Map([['enabled',true],['remember',true],['visitor',{id:old,until:1700000010000}]]);
  const ids=new Set();
  for(let i=0;i<2;i++){
    const {stats,events}=client({storage});
    for(let n=0;n<3;n++){stats.start();stats.event('dispatch',1);stats.retire()}
    assert(!storage.has('visitor')&&!storage.has('remember'));
    assert.equal(events.length,10);
    for(const e of events.slice(1)){
      assert.equal(e.properties.linked,false);
      assert.equal(e.properties.run_id,e.distinct_id);
      assert.notEqual(e.distinct_id,old);
      if(e.event==='wgb_start')ids.add(e.distinct_id);
    }
  }
  assert.equal(ids.size,6);
});

test('An older tab cannot enable linked reporting or resume a stopped campaign',()=>{
  const {stats,events,elsewhere}=client();
  stats.start();elsewhere('remember',true);stats.event('sale',1);
  assert.equal(events.at(-1).properties.linked,false);
  elsewhere('enabled',false);elsewhere('enabled',true);stats.start();
  assert.deepEqual(names(events),['pageview','start','delivery']);
});

test('Retries keep the same deduplication key and stop on opt-out or permanent failure',async()=>{
  const offline=client({offline:true});
  const declined=client({region:'eu',result:'drop'});
  const blocked=client({status:401});
  const retry=client({result:'retry'});
  const revoked=client({offline:true});
  revoked.elsewhere('enabled',false);
  await new Promise(resolve=>setTimeout(resolve,850));
  const {events}=offline;
  assert.equal(events.length,2);assert.deepEqual(events[0].wire,events[1].wire);
  assert.equal(events[0].opts.headers['PostHog-Request-Id'],events[1].opts.headers['PostHog-Request-Id']);
  assert.equal(events[1].opts.headers['PostHog-Attempt'],'2');
  assert.equal(declined.events[0].url,'https://eu.i.posthog.com/i/v1/analytics/events');
  assert.equal(declined.events.length,1);assert.equal(blocked.events.length,1);
  assert.equal(retry.events.length,2);assert.equal(revoked.events.length,1);
});

test('Legacy denial cancels pending requests even for a completed run',async()=>{
  const {stats,events,elsewhere}=client({offline:true});
  stats.start();stats.retire();elsewhere('enabled',false);
  await new Promise(resolve=>setTimeout(resolve,850));
  assert.deepEqual(names(events),['pageview','start','retire']);
  assert(events.every(e=>e.opts.signal.aborted));
});

test('A real truck returns before the shop. The same campaign tracks Day 2 and only a deliberate exit retires it',()=>{
  for (const file of ['engine','sim','tech','traffic','roster']) require('../'+file+'.js');
  const {stats,events,advance}=client();
  const sim=new WG.Sim(86);
  const drain=()=>{
    for (const e of sim.drain()) {
      if (e.type==='home') returns++;
      stats.event(e.type,sim.day,e);
    }
  };
  let returns=0;
  stats.start();
  assert(sim.send(0,0));
  for (let i=0;i<900;i++) {
    advance(50);
    sim.step(WG.TUNE.STEP);
    stats.progress(sim.day,sim.clock);
    drain();
  }
  assert(returns>0);
  assert.equal(sim.phase,'dawn');
  assert.deepEqual(names(events),['pageview','start','dispatch','delivery','progress','progress','progress','dawn']);
  assert.deepEqual(events.filter(e=>e.event==='wgb_progress').map(e=>e.properties.checkpoint_seconds),[15,30,45]);
  assert.equal(events.at(-1).properties.active_seconds,45);
  advance(8000); // The shop is not combat time.
  sim.nextDay();drain();
  assert.equal(events.at(-1).event,'wgb_day');
  assert.equal(events.at(-1).properties.day,2);
  assert.equal(events.at(-1).properties.active_seconds,45);
  advance(16000);stats.progress(2,15);stats.event('home',2);
  assert.equal(events.at(-1).properties.game_seconds,60);
  assert.equal(events.at(-1).properties.checkpoint_seconds,15);
  stats.pause();advance(2200);stats.retire();stats.retire();stats.event('day',3);
  assert.equal(events.at(-1).properties.active_seconds,61);
  assert.equal(events.at(-1).properties.days_survived,1);
  assert.equal(names(events).filter(n=>n==='retire').length,1);
  assert.equal(new Set(events.slice(1).map(e=>e.properties.run_id)).size,1);
});

test('Repeated pauses, page visibility and restored pages freeze elapsed time without false quits',()=>{
  const {stats,advance,events}=client();
  stats.start();
  advance(19300);stats.progress(1,15);stats.progress(1,15);
  stats.pause('hidden');stats.pause('hidden');
  advance(10000);stats.pagehide(true);advance(3500);
  stats.resume();stats.resume();
  advance(1000);stats.pause('manual');advance(5000);stats.resume();
  advance(500);stats.pause('player');stats.hidden();stats.pagehide(false);
  stats.retire();stats.resume();stats.progress(1,30);
  assert.deepEqual(names(events),['pageview','start','progress','pause','pagehide','resume','pause','resume','pause','hidden','pagehide']);
  assert.deepEqual(events.slice(1).map(e=>e.properties.active_seconds),[0,19.3,19.3,19.3,19.3,20.3,20.3,20.8,20.8,20.8]);
  assert.equal(events[3].properties.reason,'hidden');
  assert.equal(events[4].properties.persisted,true);
  assert.equal(events.at(-1).properties.persisted,false);
  assert.equal(events.at(-1).properties.game_seconds,15);
  assert(!events.at(-1).properties.end_reason);
  stats.start();assert.equal(events.at(-1).properties.active_seconds,0);
});

test('Live verification is explicitly marked and never links test traffic to returning players',()=>{
  const href=gameURL+'#stats-test';
  const {stats,events}=client({href,navigator:{webdriver:true},storage:new Map([['remember',true]])});
  stats.start();stats.progress(1,15);stats.pause();stats.retire();
  assert.deepEqual(names(events),['pageview','start','progress','pause','retire']);
  assert(events.every(e=>e.properties.is_test===true&&!e.properties.linked));
  assert.equal(client().events[0].properties.is_test,false);
  for(const variant of [{navigator:{doNotTrack:'1'}},{navigator:{globalPrivacyControl:true}},
    {href:gameURL+'?noanalytics#stats-test'},{storage:new Map([['enabled',false]])}]) {
    const c=client({href,...variant});
    c.stats.start();c.stats.progress(1,15);c.stats.pause();c.stats.pagehide(false);
    assert.equal(c.events.length,0);
  }
});

test('A legacy opt-out also stops all lifecycle and progress events',()=>{
  const {stats,events,elsewhere}=client();
  stats.start();elsewhere('enabled',false);stats.progress(1,15);
  stats.pause();stats.hidden();stats.resume();stats.pagehide(false);stats.retire();
  assert.deepEqual(names(events),['pageview','start']);
});

test('Operations executed before the day event use the new day clock and exclude the shop',()=>{
  const {stats,advance,events}=client();
  stats.start();
  for (const clock of [15,30,45]) { advance(15000);stats.progress(1,clock); }
  stats.event('dawn',1);advance(8000);
  stats.event('operation',2,{kind:'emp'});
  stats.event('day',2);stats.event('home',2);
  assert.deepEqual(events.slice(-2).map(e=>[e.event,e.properties.game_seconds,e.properties.active_seconds]),
    [['wgb_purchase',45,45],['wgb_day',45,45]]);
});

const startCounts = events => events.filter(e=>e.event==='wgb_start')
  .map(({properties:p})=>[p.run_n,p.session_run,p.play_days,p.new_day,p.player_minutes]);

// The whole minutes of a browser's total that these events report as newly reached.
const crossed = events => [...new Set(events.filter(e=>e.properties.run_id).flatMap(({properties:p})=>
  Array.from({length:p.player_minutes-p.player_minutes_from},(_,i)=>p.player_minutes_from+1+i)))];

test('Restarts, replays and time per player add up across runs, reloads and days',()=>{
  const storage=new Map(), minute=60e3;
  let now=new Date(2027,0,1,12).getTime();
  const visit=()=>client({storage,now});
  let c=visit();
  c.stats.start();c.advance(3*minute);c.stats.event('fall',1,{side:0});
  c.advance(minute);                                 // Reading the results is not battle time.
  c.stats.start();c.advance(2.5*minute);c.stats.pagehide(false);
  now=c.now()+5*minute;c=visit();                    // A quick reload stays in the same sitting.
  c.stats.start();c.advance(minute);c.stats.pause();
  c.advance(90*minute);c.stats.resume();             // A long pause adds no time.
  c.advance(4*minute);c.stats.retire();
  assert.deepEqual(startCounts(c.events),[[3,3,1,false,5]]);
  assert.equal(c.events.at(-1).properties.player_minutes,10);
  assert.equal(c.events.at(-1).properties.active_seconds,300);
  now=c.now()+45*minute;c=visit();                   // Later the same day: a new sitting.
  c.stats.start();c.advance(minute);c.stats.pagehide(false);
  now=new Date(2027,0,4,9).getTime();c=visit();      // Three days later.
  c.stats.start();c.stats.retire();c.stats.start();
  assert.deepEqual(startCounts(c.events),[[5,1,2,true,11],[6,2,2,false,11]]);
});

test('Each player crosses every total once, so runs alone give time per player',()=>{
  const reached=new Map(), length=[4.2,.4,11,2.9,7.7], minute=60e3;
  for(let player=0;player<3;player++){
    const storage=new Map();
    let now=1700000000000;
    for(let run=0;run<=player+1;run++){
      const c=client({storage,now});
      c.stats.start();c.advance(length[run]*minute);c.stats.retire();
      for(const m of crossed(c.events))reached.set(m,(reached.get(m)||0)+1);
      now=c.now()+2*60*minute;
    }
  }
  // Totals are 4.6, 15.6 and 18.5 minutes.
  for(let m=1;m<=18;m++)assert.equal(reached.get(m),[4.6,15.6,18.5].filter(t=>t>=m).length,'minute '+m);
  assert.equal(reached.has(19),false);
});

test('An idle or resumed tab never claims minutes played in another tab',()=>{
  const storage=new Map(), minute=60e3, a=client({storage});
  a.stats.start();a.advance(5*minute);a.stats.pause('hidden');
  const b=client({storage,now:a.now()});
  b.stats.start();b.advance(15*minute);b.stats.retire();
  a.advance(15*minute);a.stats.hidden();
  assert.deepEqual(crossed(a.events),[1,2,3,4,5]);
  a.stats.resume();a.advance(3*minute);a.stats.pagehide(false);
  assert.deepEqual(crossed(a.events),[1,2,3,4,5,21,22,23]);
  assert.deepEqual(crossed(b.events),Array.from({length:15},(_,i)=>i+6));
  // A lost report in the middle of a campaign loses no minute.
  const c=client({storage,now:a.now()});
  c.stats.start();c.advance(2*minute);c.stats.pause();c.stats.resume();c.advance(2*minute);c.stats.retire();
  assert.deepEqual(crossed(c.events.filter(e=>e.event!=='wgb_pause'&&e.event!=='wgb_resume')),[24,25,26,27]);
});

test('A long break ends the sitting, even when the first event after it is from the old campaign',()=>{
  const hour=3600e3, next=(act)=>{
    const storage=new Map(), c=client({storage});
    c.stats.start();c.stats.retire();c.stats.start();c.advance(120e3);c.stats.pause('hidden');
    c.advance(11*hour);act(c);
    const d=client({storage,now:c.now()+5e3});
    d.stats.start();
    return startCounts(d.events)[0][1];
  };
  assert.equal(next(c=>c.stats.pagehide(false)),1);
  assert.equal(next(c=>c.stats.retire()),1);
  assert.equal(next(c=>{c.stats.resume();c.advance(60e3);c.stats.event('fall',1,{side:0})}),2);
});

test('Sittings last 30 minutes, days follow the local calendar and checkpoints save time',()=>{
  const minute=60e3, pair=(from,to)=>{
    const storage=new Map();
    client({storage,now:from}).stats.start();
    const c=client({storage,now:to});
    c.stats.start();
    return startCounts(c.events)[0].slice(1,4);
  };
  const noon=new Date(2027,0,1,12).getTime();
  assert.deepEqual(pair(noon,noon+29*minute),[2,1,false]);
  assert.deepEqual(pair(noon,noon+31*minute),[1,1,false]);
  assert.deepEqual(pair(noon,new Date(2027,1,1,12).getTime()),[1,2,true]);
  // 11 PM and 1 AM in Chicago are two days there and one day in UTC.
  const zone=process.env.TZ;
  try{
    process.env.TZ='America/Chicago';
    assert.deepEqual(pair(Date.UTC(2027,0,2,5),Date.UTC(2027,0,2,7)),[1,2,true]);
  }finally{if(zone===undefined)delete process.env.TZ;else process.env.TZ=zone}
  // A browser that closes without warning keeps the time up to its last checkpoint.
  const storage=new Map(), c=client({storage});
  c.stats.start();
  for(const t of [15,30]){c.advance(15e3);c.stats.progress(1,t)}
  c.advance(10e3);
  assert.equal(storage.get('totals').ms,30e3);
});

test('Two open tabs add to the same totals without losing time',()=>{
  const storage=new Map(), a=client({storage}), b=client({storage});
  a.stats.start();b.stats.start();
  a.advance(120e3);b.advance(60e3);
  b.stats.retire();a.stats.retire();
  assert.equal(b.events.at(-1).properties.player_minutes,1);
  assert.equal(a.events.at(-1).properties.player_minutes,3);
  assert.deepEqual(startCounts(b.events).map(c=>c[0]),[2]);
});

test('Without working storage a campaign is sent without totals, and damaged totals start over',()=>{
  const blocked=client({writable:false});
  blocked.stats.start();blocked.stats.retire();
  assert.deepEqual(names(blocked.events),['pageview','start','retire']);
  for(const k of ['run_n','session_run','play_days','new_day','player_minutes','player_minutes_from'])
    assert.equal(blocked.events[1].properties[k],undefined);
  for(const bad of ['text',7,{runs:-3,ms:'x',sitting:NaN,days:null,day:9,seen:'y'}]){
    const c=client({storage:new Map([['totals',bad]])});
    c.stats.start();
    assert.deepEqual(startCounts(c.events),[[1,1,1,true,0]]);
  }
});

test('Opt-outs, privacy signals and live checks never touch a player\'s totals',()=>{
  const totals={runs:4,sitting:1,days:2,day:'2027-1-1',ms:9e5,seen:1};
  const denied=new Map([['enabled',false],['totals',{...totals}]]);
  client({storage:denied}).stats.start();
  assert(!denied.has('totals'));
  const later=client();
  later.stats.start();later.elsewhere('enabled',false);later.stats.start();
  assert(!later.storage.has('totals'));
  for(const navigator of [{globalPrivacyControl:true},{doNotTrack:'1'}]){
    const c=client({storage:new Map([['totals',{...totals}],['visitor',{id:'old'}]]),navigator});
    c.stats.start();assert.equal(c.storage.size,0);
  }
  for(const href of [gameURL+'?noanalytics',gameURL+'?seed=8']){
    const c=client({storage:new Map([['totals',{...totals}]]),href});
    c.stats.start();assert.deepEqual(c.storage.get('totals'),totals);
  }
  const storage=new Map([['totals',{...totals}]]);
  const check=client({storage,href:gameURL+'#stats-test'});
  check.stats.start();check.advance(60e3);check.stats.retire();
  assert.deepEqual(storage.get('totals'),totals);
  assert.deepEqual(startCounts(check.events),[[1,1,1,true,0]]);
});

test('Studio panel actions are allowlisted, repeat freely and stay apart from campaigns',()=>{
  const {stats,events,elsewhere}=client();
  for(const action of ['open','tip','open','untrusted',undefined,{},'preview'])stats.studio(action);
  stats.start();stats.studio('share_result');stats.retire();
  const sent=events.filter(e=>e.event==='wgb_studio');
  assert.deepEqual(sent.map(e=>e.properties.action),['open','tip','open','preview','share_result']);
  assert.equal(new Set(events.slice(1).map(e=>e.distinct_id)).size,sent.length+1);
  for(const e of sent)assert.deepEqual(Object.keys(e.properties).sort(),['$geoip_disable','$ip','action','build','is_test']);
  elsewhere('enabled',false);stats.studio('open');
  assert.equal(events.at(-1).event,'wgb_retire');
  const offsite=client({href:'https://example.invalid/'});
  offsite.stats.studio('open');assert.equal(offsite.events.length,0);
});

test('No sharing controls or tracking preference setters are exposed',()=>{
  const {stats}=client();
  assert.equal(stats.setRemember,undefined);assert.equal(stats.setAllowed,undefined);
  const ui=fs.readFileSync(path.resolve(__dirname,'../ui.js'),'utf8');
  assert.doesNotMatch(ui,/shareStats|returnStats|Count return visits|Share play stats/i);
  assert.match(ui,/PostHog/);
});
