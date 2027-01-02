// Exercise the same four cards before and after the day-16 upgrade.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'), fs=require('node:fs'),{pathToFileURL}=require('node:url');
const output='verify/support-depot';
fs.mkdirSync(output,{recursive:true});
const game=pathToFileURL(path.resolve(process.argv[2]||'docs/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const [width,height,touch] of [[1366,768,false],[390,844,true],[320,568,true],[844,390,true]]){
   const p=await browser.newPage({viewport:{width,height},offline:true,isMobile:touch,hasTouch:touch});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))});
   p.setDefaultTimeout(12000);
   const click=selector=>touch?p.locator(selector).tap():p.locator(selector).click();
   const snap=label=>p.screenshot({path:output+'/'+width+'-'+label+'.jpg',quality:92});
   await p.goto(game+'?seed=1&gfx=2');
   await p.waitForFunction(()=>WG.UI.settled());
   if(touch)assert.equal(await p.locator('kbd:visible').count(),0);
   await click('[data-a=start]');
   const checkDepot=async()=>{
    assert.equal(await p.locator('#goods > article').count(),4);
    if(touch){
     assert.equal(await p.locator('kbd:visible').count(),0);
     assert.deepEqual(await p.locator('#goods .sell small:visible').allTextContents(),Array(4).fill(['East','West']).flat());
     assert(!/press [a-z0-9]/i.test(await p.locator('#news').innerText()));
    } else {
     assert.deepEqual(await p.locator('#goods .sell kbd:visible').allTextContents(),['1','7','2','8','3','9','4','0']);
    }
    assert.equal(await p.locator('#supportToggle,#support,.supportRow').count(),0);
    assert.equal(await p.locator('#goods .sell:visible').count(),8);
   };
   await checkDepot();
   await p.evaluate(()=>{
    // Hold game time steady while reading prices, sending and comparing receipts.
    const g=WG.game.sim;
    g.step=()=>{};
    g.day=15;g.purse=150000;g.advanceSystems();
    while(g.wagons.length<4)g.wagons.push(g.newWagon(g.wagons.length));
   });
   await p.waitForFunction(()=>document.querySelector('#g3 h3').textContent==='Rolling Swarm');
   const receipts=[];
   const dispatch=async(side,day,keyboard)=>{
    const sel='#sell'+side+'3';
    await p.waitForFunction(()=>document.querySelector('#gold').title===WG.fmtExact(WG.game.sim.purse));
    const quote=await p.evaluate(side=>{
     const g=WG.game.sim,button=document.querySelector('#sell'+side+'3');
     const cost=g.cost(3),price=g.price(side,3);
     return {cost,price,cash:g.purse,
      shown:document.querySelector('#g3 .cost').textContent.includes(WG.fmt(cost))
        &&button.querySelector('b').textContent===WG.fmt(price-cost,true)
        &&(WG.touch?button.querySelector('small').textContent===(side?'West':'East'):button.querySelector('small').textContent.includes(WG.fmt(price)))
        &&button.dataset.tip.includes(WG.fmtExact(price))};
    },side);
    assert(quote.shown,'Incorrect displayed quote on day '+day+' for side '+side);
    if(keyboard)await p.keyboard.press(side?'0':'4');else await click(sel);
    receipts.push([side,3,day,quote.cost,quote.price]);
    const result=await p.evaluate(()=>{
     const g=WG.game.sim;
     return {cash:g.purse,loads:g.wagons.filter(w=>w.state==='out').map(w=>[w.side,w.good,w.load.day,w.cost,w.price])};
    });
    assert.equal(result.cash,quote.cash-quote.cost);
    assert.deepEqual(result.loads,receipts,'Every truck must keep its original load and bid');
   };
   await dispatch(0,15,!touch);
   await dispatch(1,15,!touch);
   await p.evaluate(()=>{
    const g=WG.game.sim;
    g.dawn();g.tomorrow=null;
    for(const e of g.drain())WG.game.process(e);
   });
   await p.waitForFunction(()=>WG.UI.settled());
   assert(await p.locator('#screen').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   assert.equal(await p.locator('#loadDefault,.defaultLoad').count(),0);
   if(touch)assert.equal(await p.locator('kbd:visible').count(),0);
   await snap('shop');
   await click('[data-a=next]');
   await p.waitForFunction(()=>WG.game.sim.day===16&&document.querySelector('#g3 h3').textContent==='AC-130 Gunship');
   await p.keyboard.press('b');
   await checkDepot();
   await p.evaluate(()=>document.fonts.ready);
   const overflow=await p.evaluate(()=>[...document.querySelectorAll('#goods,.depotTop,#goods .sell')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.className));
   assert.deepEqual(overflow,[],'Clipped depot controls at '+width);
   assert(await p.locator('#g3 img').evaluate(i=>i.naturalWidth>0&&i.src===window.art.ac130));
   await snap('primary');
   await dispatch(0,16,false);
   await dispatch(1,16,false);
   await p.waitForFunction(()=>document.querySelectorAll('#goods .sell.off,#goods .sell.busy').length===8);
   const cash=await p.evaluate(()=>WG.game.sim.purse);
   await click('#sell03');
   assert.equal(await p.evaluate(()=>WG.game.sim.purse),cash,'A full fleet must block another charge');
   // Stage a high-altitude flight to check the live HUD, not just its card.
   await p.evaluate(()=>{
    const s=WG.game.sim;
    s.stock(s.k[0],s.item(3),s.item(3).n);
    WG.UI.t=0;
   });
   await p.waitForFunction(()=>WG.game.sim.k[0].hardware.ac130&&document.querySelector('#mood1').textContent==='Air raid');
   assert.doesNotMatch(await p.locator('#hud').innerText(),/\b(?:flares?\s*[:×]?\s*\d+|\d+\s*flares?)\b/i);
   if(touch)assert.equal(await p.locator('kbd:visible').count(),0);
   assert.deepEqual(errors,[]);
   console.log(width+'×'+height+' '+(touch?'touch':'pointer')+' · four cards, 4 / 0, automatic upgrade, both quotes and full fleet passed');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
