'use strict';
// The studio panel: one support link, a spoiler-free result to share and a store build without payment links.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),vm=require('node:vm'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const source=read('studio.js'),root=path.resolve(__dirname,'../..');

function load({code=source,touch=false,share,clipboard,plain=false}={}){
  const counted=[],waits=[];
  const mock={navigator:{share,clipboard:clipboard&&{writeText:clipboard}},
    setTimeout:fn=>{waits.push(fn)},window:{emblem:''},icon:()=>'',
    document:{querySelector:()=>null,body:{append(){}},execCommand:()=>plain,
      createElement:()=>({style:{},select(){},remove(){}})},
    WG:{BRAND:{name:'Arms & Charms',tagline:'One shop. Sell to both.'},touch,fmt:n=>'$'+n,rank:()=>({name:'Arms Dealer'}),stats:{studio:a=>counted.push(a)}}};
  vm.runInNewContext(code,mock);
  return {studio:mock.WG.studio,counted,waits,WG:mock.WG};
}
const button=()=>{const label={textContent:'Share result'};return {dataset:{},style:{},label,querySelector:()=>label}};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const war=(days,lead)=>Array.from({length:days*45},(_,i)=>{const day=1+Math.floor(i/45);return {day,lead:lead(day,i%45)}});

test('a result shows who led at the end of each day, never earlier in it',()=>{
  const {studio}=load();
  // East leads all morning on day 2, then West takes the front by dusk.
  const history=war(4,(day,second)=>[.5,second<40?.9:-.4,.02,-.9][day-1]);
  assert.equal(studio.front(history),'🟥🟦⬜🟦');
  assert.equal(studio.front([]),'');
  const long=studio.front(war(25,()=>.5));
  assert.equal(long,'… '+'🟥'.repeat(20));
});
test('the shared text names the daily operation or the scenario and handles a one-day war',()=>{
  const {studio}=load();
  const g={day:1,profit:5,cause:{name:'Bunker Race'},history:war(1,()=>-.5)};
  assert.equal(studio.result(g,'2027-01-01'),'Arms & Charms · Daily operation 2027-01-01\n1 day · $5 profit · Arms Dealer\n🟦');
  assert.equal(studio.result({...g,day:3,history:[]},undefined),'Arms & Charms · Bunker Race\n3 days · $5 profit · Arms Dealer');
});
test('sharing copies on desktop, opens the share sheet on touch and counts only what went out',async()=>{
  const sent=[];
  const desktop=load({share:async d=>sent.push(['sheet',d.text]),clipboard:async t=>sent.push(['copy',t])});
  const b=button(),done=desktop.studio.share(b,'Result','share_result');
  await settle();
  assert.equal(b.label.textContent,'Copied');
  // A second press while the note shows does nothing.
  await desktop.studio.share(b,'Result','share_result');
  desktop.waits.forEach(fn=>fn());await done;
  assert.equal(b.label.textContent,'Share result');
  assert.deepEqual(sent,[['copy','Result\nhttps://jimmyjxu-stack.github.io/war-is-good-business/']]);
  assert.deepEqual(desktop.counted,['share_result']);
  const phone=load({touch:true,share:async d=>sent.push(['sheet',d.text])});
  await phone.studio.share(button(),'Result','share_game');
  assert.equal(sent[1][0],'sheet');assert.deepEqual(phone.counted,['share_game']);
  const cancel=load({touch:true,share:async()=>{throw Object.assign(Error(),{name:'AbortError'})},clipboard:async()=>assert.fail('Copied after a cancel')});
  await cancel.studio.share(button(),'Result','share_result');
  assert.deepEqual(cancel.counted,[]);
});
test('a blocked clipboard falls back to a plain copy, then says so',async()=>{
  const blocked=async()=>{throw Error('blocked')};
  for(const [plain,note,counted] of [[true,'Copied',['share_result']],[false,'Could not copy',[]]]){
    const game=load({clipboard:blocked,plain}),b=button(),done=game.studio.share(b,'Result','share_result');
    await settle();await settle();
    assert.equal(b.label.textContent,note);
    game.waits.forEach(fn=>fn());await done;
    assert.deepEqual(game.counted,counted);
  }
});
test('sharing works in a build without stats',async()=>{
  const game=load({clipboard:async()=>{}}),b=button();
  delete game.WG.stats;
  const done=game.studio.share(b,'Result','share_result');
  await settle();game.waits.forEach(fn=>fn());await done;
  assert.equal(b.label.textContent,'Share result');
});
test('the tip link appears once in the game and never in a store build',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'wgb-studio-'));
  try{
    const build=(name,env)=>{const out=path.join(dir,name);execFileSync(process.execPath,[path.join(root,'modern/build.cjs'),out],{env:{...process.env,...env},stdio:'ignore'});return fs.readFileSync(out,'utf8')};
    const links=html=>html.match(/https:\/\/(?:www\.)?(?:ko-fi|patreon|buymeacoffee|paypal)\.[^"'\s]*/g)||[];
    assert.deepEqual(links(build('site.html',{WGB_STORE:''})),['https://ko-fi.com/xudesignstudio']);
    const itch=build('itch.html',{WGB_STORE:'itch'});
    assert.deepEqual(links(itch),[]);
    assert(!/ko-fi|a tip on|support the studio/i.test(itch));
  }finally{fs.rmSync(dir,{recursive:true})}
  // With the link stripped, the title button stops promising a way to pay.
  assert.equal(load().studio.title,'Support');
  const store=source.replace(/<!--(xu-support|tip-copy):start-->[\s\S]*?<!--\1:end-->/g,'');
  assert.equal(load({code:store}).studio.title,'Studio');
  // The results screen offers sharing, not payment.
  const ui=read('ui.js'),over=ui.slice(ui.indexOf('  over(g,best'));
  assert(over.includes("button('share'"));
  assert(!/button\('studio'|data-a="studio"|ko-?fi|\btips?\b(?! ?=|\)|;)|donat|support the studio/i.test(over));
});
