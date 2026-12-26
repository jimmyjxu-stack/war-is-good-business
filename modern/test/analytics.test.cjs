'use strict';
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const assert=require('node:assert/strict'), test=require('node:test');
const script=fs.readFileSync(path.resolve(__dirname,'../analytics.js'),'utf8');
const gameURL='https://jimmyjxu-stack.github.io/war-is-good-business/';

function client({href=gameURL,navigator={},touch=false,enabled=false,configured=true,offline=false,region="us",status=200,result="ok"}={}) {
  const storage=new Map([['enabled',enabled]]), events=[], listeners={};
  let now=1700000000000;
  const mock={
    location:new URL(href), navigator, crypto, Date:class extends Date{static now(){return now}}, WG:{},
    matchMedia:()=>({matches:touch}), AbortController, URLSearchParams, setTimeout, clearTimeout,
    document:{getElementById:()=>null}, addEventListener:(name,fn)=>listeners[name]=fn,
    Octant:{store:()=>({
      get:(k,otherwise)=>storage.get(k)??otherwise,
      set:(k,v)=>storage.set(k,v), remove:k=>storage.delete(k)
    })},
    async fetch(url,opts){
      const wire=JSON.parse(opts.body);
      const e=wire.batch[0];
      const {run_id,build,device,day}=e.properties;
      events.push({url,opts,wire,row:{run_id,build,device,day,kind:e.event.slice(4),player_id:e.distinct_id}});
      if (offline) throw Error('Connection unavailable');
      return {status,ok:status===200,headers:new Headers(),json:async()=>({results:{[e.uuid]:{result}}})};
    }
  };
  const conf=configured?{region,token:'phc_mockAnalyticsGameOnlyFakeKey',build:'0.0.0'}:null;
  vm.runInNewContext(script.replace('/*PLAY_STATS*/null', JSON.stringify(conf)),mock);
  return {stats:mock.WG.stats,storage,events,advance:ms=>now+=ms,
    optOutElsewhere(){storage.set('enabled',false);listeners.storage({key:'wgb.posthog.enabled'});}};
}

test('The title, declined sharing, private signals and test or offline builds never report',()=>{
  const normal=client();
  normal.stats.start(); normal.stats.event('dispatch',1);
  assert.equal(normal.events.length,0);
  normal.stats.setAllowed(true);
  assert.equal(normal.events.length,0);
  for(const variant of [{configured:false},{href:'file:///game.html'},{href:'https://example.invalid/'},
    {href:gameURL+'?noanalytics'},{href:gameURL+'?seed=8'},{href:gameURL+'?war=trial'},
    {navigator:{globalPrivacyControl:true}},{navigator:{webdriver:true}},{navigator:{doNotTrack:'1'}}]){
    const {stats,events,storage}=client({...variant,enabled:true});
    assert(!stats.available);
    stats.start(); stats.event('sale',1);
    assert.equal(events.length,0);assert(!storage.has('visitor'));
  }
});

test('A consenting campaign sends only first milestones, each day transition and one ending',()=>{
  const {stats,events}=client({href:gameURL+'?utm_source=untrusted',touch:true});
  stats.setAllowed(true);stats.start();
  for(const kind of ['day','deny','news','dispatch','dispatch','sale','sale','retreat','brick','reduced','dawn','buy','buy'])
    stats.event(kind,1);
  for(const kind of ['day','day','dispatch','sale','dawn','broke','fall','home'])stats.event(kind,2);
  assert.deepEqual(events.map(x=>x.row.kind),['start','dispatch','delivery','recall','shutdown','reduced','dawn','upgrade','day','dawn','broke']);
  for(const {url,opts,row,wire} of events){
    assert.equal(url,'https://us.i.posthog.com/i/v1/analytics/events');
    assert.equal(opts.headers.Authorization,'Bearer phc_mockAnalyticsGameOnlyFakeKey');
    assert.equal(opts.headers['PostHog-Attempt'],'1');
    assert.equal(opts.headers['PostHog-Sdk-Info'],'wgb/0.0.0');
    assert.equal(wire.batch.length,1);
    const e=wire.batch[0];
    assert.deepEqual(Object.keys(e).sort(),['distinct_id','event','options','properties','timestamp','uuid']);
    assert.equal(e.event,'wgb_'+row.kind);
    assert.equal(wire.created_at,e.timestamp);
    assert.equal(e.options.process_person_profile,false);
    assert.deepEqual(Object.keys(e.properties).sort(),['$geoip_disable','$ip','build','day','device','run_id']);
    assert.equal(e.properties.$ip,null);assert.equal(e.properties.$geoip_disable,true);
    assert(!opts.body.includes('untrusted'));
    assert.notEqual(e.uuid,opts.headers['PostHog-Request-Id']);
    assert.equal(opts.method,'POST');assert.equal(opts.referrerPolicy,'no-referrer');assert.equal(opts.credentials,'omit');
    assert.deepEqual(Object.keys(row).sort(),['build','day','device','kind','player_id','run_id']);
    assert.equal(row.device,'touch');
    assert.equal(row.run_id,events[0].row.run_id);assert.equal(row.player_id,events[0].row.player_id);
  }
});

test('Retries get separate campaign IDs and the local browser ID rotates or clears',()=>{
  const {stats,events,advance,storage,optOutElsewhere}=client({enabled:true});
  stats.start();stats.event('fall',1);stats.start();stats.event('home',1);
  assert.equal(events[0].row.player_id,events[2].row.player_id);
  assert.notEqual(events[0].row.run_id,events[2].row.run_id);
  advance(30*86400000);stats.start();
  assert.notEqual(events[4].row.player_id,events[0].row.player_id);
  stats.setAllowed(false);assert(!storage.has('visitor'));
  stats.start();assert.equal(events.length,5);
  stats.setAllowed(true);stats.start();
  assert.notEqual(events[5].row.player_id,events[4].row.player_id);
  optOutElsewhere();stats.event('sale',1);stats.start();assert.equal(events.length,6);
});

test('A transient failure retries a milestone only once with the same deduplication key',async()=>{
  const {stats,events}=client({enabled:true,offline:true});
  stats.start();await new Promise(resolve=>setTimeout(resolve,850));
  assert.equal(events.length,2);assert.deepEqual(events[0].wire,events[1].wire);
  assert.equal(events[0].opts.headers['PostHog-Request-Id'],events[1].opts.headers['PostHog-Request-Id']);
  assert.equal(events[1].opts.headers['PostHog-Attempt'],'2');
});

test('The EU region stays in the EU and a declined event is never retried',async()=>{
  const declined=client({enabled:true,region:'eu',result:'drop'});
  const blocked=client({enabled:true,status:401});
  const retry=client({enabled:true,result:'retry'});
  const revoked=client({enabled:true,offline:true});
  for(const c of [declined,blocked,retry,revoked])c.stats.start();
  revoked.stats.setAllowed(false);
  await new Promise(resolve=>setTimeout(resolve,850));
  assert.equal(declined.events[0].url,'https://eu.i.posthog.com/i/v1/analytics/events');
  assert.equal(declined.events.length,1);assert.equal(blocked.events.length,1);
  assert.equal(retry.events.length,2);assert.equal(revoked.events.length,1);
});
