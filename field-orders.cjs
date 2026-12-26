// Staged scenarios, with real campaign controls and browser rendering.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const folder='verify/v13';
require('node:fs').mkdirSync(folder,{recursive:true});
const file=process.argv[2]||'docs/index.html';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const [width,height,touch] of [[1366,768,false],[390,844,true],[320,568,true]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
   p.setDefaultTimeout(14000);
   const act=async(selector,key)=>touch?p.locator(selector).tap():p.keyboard.press(key);
   const snap=async name=>p.screenshot({path:folder+'/'+width+name+'.jpg',quality:92});
   await p.goto(pathToFileURL(path.resolve(file)).href+'?seed=1&gfx=1');
   await p.waitForFunction(()=>WG.UI.settled());
   await p.waitForTimeout(480);
   await snap('title');
   await act('[data-a=start]','Enter');
   await p.waitForFunction(()=>WG.game.mode==='play');
   await p.evaluate(()=>{
    const {sim:s,process:handle}=WG.game;
    s.day=15;s.advanceSystems();s.purse=123456;s.profit=112899;
    for(const k of s.k){
     s.deliverMech(k.i,12);s.deliverMech(k.i,14);
     k.dependency=100;
    }
    s.dawn();s.tomorrow=null;
    for(const e of s.drain())handle(e);
   });
   await p.waitForFunction(()=>WG.UI.settled());
   const pane=p.locator('#screen');
   assert(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   assert.equal(await p.locator('.wallet b').textContent(),'$1.2T');
   await act('[data-order=emp]','e');
   assert.equal(await p.locator('[data-order=emp]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.evaluate(()=>WG.game.sim.purse),123456);
   await act('[data-order=nuke]','n');
   assert.equal(await p.locator('[data-order=nuke]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('[data-order=emp]').getAttribute('aria-pressed'),'false');
   await snap('order');
   await act('[data-order=nuke]','n');
   assert.equal(await p.evaluate(()=>WG.game.sim.operation),null);
   const order=touch?'nuke':'emp';
   await act('[data-order='+order+']',order[0]);
   const expected=await p.evaluate(()=>WG.game.sim.purse-WG.game.sim.operation.cost);
   await act('[data-a=next]','Enter');
   await p.waitForFunction(()=>WG.game.sim.day===16&&!document.getElementById('hazard').hidden);
   assert.equal(await p.evaluate(()=>WG.game.sim.purse),expected);
   assert.equal(await p.evaluate(()=>WG.game.sim.mechs.length),0);
   assert((await p.locator('#hazard').textContent()).includes(touch?'Fallout':'EMP'));
   await p.waitForTimeout(410);
   await snap('strike');
   await p.evaluate(()=>{
    const {sim:s,process:handle}=WG.game;
    for(let i=0;i<160;i++){s.step(.05);s.drain()}
    s.eventT=s.letterT=90;s.letter=null;
    s.deliverMech(0,11);s.deliverMech(0,16);s.k[0].dependency=75;
    WG.UI.t=0;
   });
   await act('#z0','z');
   await p.waitForFunction(()=>!document.getElementById('failure').hidden&&document.querySelector('.stalled'));
   await snap('outage');
   assert.match(await p.locator('#failure').textContent(),/Movement locked/);
   assert.equal(await p.locator('.stalled.west').count(),0);
   assert(await p.locator('.stalled.east').count()>=2);
   await p.evaluate(()=>{
    const {sim:s,process:handle}=WG.game;
    for(let i=0;i<201;i++){s.step(.05);s.drain()}
    WG.UI.t=0;
   });
   await p.waitForFunction(()=>document.getElementById('failure').hidden&&!document.querySelector('.stalled'));
   assert.equal(await p.evaluate(()=>WG.game.sim.k[0].penalty),.25);
   await snap('restored');
   assert.deepEqual(errors,[]);
   console.log(width,'cover, reserve, switch, cancel, confirm, '+order+', bricking and recovery passed');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
