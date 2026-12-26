'use strict';
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const assert = require('node:assert/strict'), test = require('node:test');
const script = fs.readFileSync(path.resolve(__dirname,'../analytics.js'),'utf8');
const gameURL = 'https://jimmyjxu-stack.github.io/war-is-good-business/';
const token = 'phc_mockAnalyticsGameOnlyFakeKey';

function client({href=gameURL,navigator={},touch=false,storage=new Map(),configured=true,
  offline=false,region='us',status=200,result='ok',hidden=false,writable=true}={}) {
  const events=[], listeners={}, controls={shareStats:{},returnStats:{}};
  let now=1700000000000;
  const mock={
    location:new URL(href), navigator, crypto, performance:{now:()=>now}, Date:class extends Date{static now(){return now}},
    WG:{TUNE:{DAY:45},UPGRADES:[{id:'axle'},{id:'orders'}],DEFENSES:[{id:'dome'}]},
    matchMedia:()=>({matches:touch}), AbortController, URLSearchParams, setTimeout, clearTimeout,
    document:{hidden,getElementById:id=>controls[id]},addEventListener:(name,fn)=>listeners[name]=fn,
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
  return {stats:mock.WG.stats,storage,events,controls,advance:ms=>now+=ms,
    visible(){mock.document.hidden=false;listeners.visibilitychange()},
    elsewhere(k,v){storage.set(k,v);listeners.storage({key:'wgb.posthog.'+k})}};
}
const names = events => events.map(e=>e.event.slice(4));

test('Default visible load and campaigns have separate IDs and write no tracking ID or preference',()=>{
  const {stats,events,storage,visible}=client({hidden:true,href:gameURL+'index.html?utm_source=untrusted',touch:true});
  assert(stats.allowed && !stats.remember);
  assert.equal(events.length,0);
  visible();visible();
  stats.start();stats.event('dispatch',1);stats.retire();stats.start();
  assert.deepEqual(names(events),['pageview','start','dispatch','retire','start']);
  assert.equal(storage.size,0);
  assert.notEqual(events[0].distinct_id,events[1].distinct_id);
  assert.notEqual(events[1].distinct_id,events[4].distinct_id);
  assert.equal(events[1].distinct_id,events[2].distinct_id);
  assert.equal(events[1].properties.run_id,events[1].distinct_id);
  assert.equal(events[1].properties.linked,false);
  assert.equal(events[1].properties.device,'touch');
  assert.deepEqual(Object.keys(events[0].properties).sort(),['$geoip_disable','$ip','build','is_test']);
  assert.deepEqual(Object.keys(events[1].properties).sort(),['$geoip_disable','$ip','active_seconds','build','day','device','game_seconds','is_test','linked','run_id']);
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
    stats.setAllowed(true);stats.setRemember(true);stats.start();stats.event('sale',1);
    assert.equal(events.length,0);assert(!storage.has('visitor'));
  }
});

test('An explicit opt-out survives reload and an old opt-in never silently links runs',()=>{
  const storage=new Map([['enabled',false]]);
  const {stats,events}=client({storage});
  stats.setRemember(true);stats.start();
  assert(!stats.allowed && !stats.remember);
  assert.equal(events.length,0);
  stats.setAllowed(true);stats.start();stats.setAllowed(false);stats.event('sale',1);
  stats.setAllowed(true);stats.setAllowed(false);
  assert.deepEqual(names(events),['pageview','start']);
  assert.equal(client({storage}).events.length,0);
  const old=new Map([['enabled',true],['visitor',{id:crypto.randomUUID(),until:1700000010000}]]);
  const migrated=client({storage:old});
  migrated.stats.start();migrated.stats.start();
  assert(!migrated.stats.remember && !old.has('visitor'));
  assert.notEqual(migrated.events[1].distinct_id,migrated.events[2].distinct_id);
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

test('Return IDs require a separate opt-in, rotate, and clear when either preference is revoked',()=>{
  const {stats,events,advance,storage,elsewhere,controls}=client();
  stats.setRemember(true);stats.start();stats.event('fall',1);stats.start();stats.retire();
  assert.equal(events[1].distinct_id,events[3].distinct_id);
  assert.equal(events[1].properties.linked,true);
  assert.notEqual(events[1].properties.run_id,events[3].properties.run_id);
  const next=client({storage});next.stats.start();
  assert.equal(next.events[1].distinct_id,events[1].distinct_id);
  assert.notEqual(next.events[0].distinct_id,next.events[1].distinct_id);
  advance(30*86400000);stats.start();
  assert.notEqual(events[5].distinct_id,events[1].distinct_id);
  stats.setRemember(false);stats.event('sale',1);
  assert(!storage.has('visitor'));assert.equal(events.length,6);
  stats.start();assert.equal(events[6].properties.linked,false);
  stats.setRemember(true);stats.start();stats.setAllowed(false);
  assert(!storage.has('visitor'));assert(!stats.remember);
  stats.setAllowed(true);stats.start();assert.equal(events.at(-1).properties.linked,false);
  elsewhere('enabled',false);stats.event('sale',1);stats.start();
  assert.equal(events.length,9);assert(!controls.shareStats.checked);assert(controls.returnStats.disabled);
  const blocked=client({writable:false});
  blocked.stats.setRemember(true);blocked.stats.start();
  assert.equal(blocked.events[1].properties.linked,false);
});

test('Revoking return tracking in another tab stops a linked run without losing basic stats',()=>{
  const {stats,events,elsewhere,controls}=client();
  stats.setRemember(true);stats.start();
  elsewhere('remember',false);stats.event('sale',1);
  assert.equal(events.length,2);assert(!controls.returnStats.checked);assert(stats.allowed);
  stats.start();assert.equal(events.at(-1).properties.linked,false);
});

test('Retries keep the same deduplication key and stop on opt-out or permanent failure',async()=>{
  const offline=client({offline:true});
  const declined=client({region:'eu',result:'drop'});
  const blocked=client({status:401});
  const retry=client({result:'retry'});
  const revoked=client({offline:true});
  revoked.stats.setAllowed(false);
  await new Promise(resolve=>setTimeout(resolve,850));
  const {events}=offline;
  assert.equal(events.length,2);assert.deepEqual(events[0].wire,events[1].wire);
  assert.equal(events[0].opts.headers['PostHog-Request-Id'],events[1].opts.headers['PostHog-Request-Id']);
  assert.equal(events[1].opts.headers['PostHog-Attempt'],'2');
  assert.equal(declined.events[0].url,'https://eu.i.posthog.com/i/v1/analytics/events');
  assert.equal(declined.events.length,1);assert.equal(blocked.events.length,1);
  assert.equal(retry.events.length,2);assert.equal(revoked.events.length,1);
});

test('Withdrawing return counting cancels even a pending retry for a finished linked run',async()=>{
  const {stats,events}=client({offline:true});
  stats.setRemember(true);stats.start();stats.retire();
  stats.setRemember(false);stats.start();
  await new Promise(resolve=>setTimeout(resolve,850));
  assert.equal(events.filter(e=>e.properties.linked).length,2);
  assert.equal(events.filter(e=>e.properties.linked===false).length,2);
  assert.equal(events.filter(e=>e.event==='wgb_pageview').length,2);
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

test('Opting out also stops all lifecycle and progress events',()=>{
  const {stats,events}=client();
  stats.start();stats.setAllowed(false);stats.progress(1,15);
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
