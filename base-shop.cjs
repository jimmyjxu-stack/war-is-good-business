// Stage the end of day 15. Exercise the real shop, controls and HQ changes.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const output='verify/base';
fs.mkdirSync(output,{recursive:true});
const game=pathToFileURL(path.resolve(process.argv[2]||'docs/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const [width,height,touch] of [[1440,900,false],[1118,786,false],[390,844,true],[320,568,true],[844,390,true]]){
   const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))errors.push(m.text().slice(0,200))});
   p.setDefaultTimeout(22000);
   const act=(selector,key)=>touch?p.locator(selector).tap():key?p.keyboard.press(key):p.locator(selector).click();
   const snap=label=>p.screenshot({path:output+'/'+width+'-'+label+'.jpg',quality:96,animations:"disabled"});
   const state=()=>p.evaluate(()=>{
    const s=WG.game.sim;
    return {cash:s.purse,profit:s.profit,today:s.today.profit,sold:s.stats.sold,
      levels:s.k.map(k=>[k.base.ciws,k.base.dome,k.base.laser,k.base.patriot]),
      service:s.upg.service};
   });
   const layout=async()=>{
    const overflow=await p.evaluate(()=>[...document.querySelectorAll('#screen,.shop,.baseMarket,.systems,.systems button,.refillAll,.contract,.receipt,.buyers,.offer,.outlook')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.className));
    assert.deepEqual(overflow,[],'Clipped shop at '+width);
    if(touch)assert.equal(await p.locator('kbd:visible').count(),0);
    assert.equal(await p.locator('.wallet b').getAttribute('title'),await p.evaluate(()=>WG.fmtExact(WG.game.sim.purse)));
   };
   const stage=async(dry=false)=>{
    await p.evaluate(dry=>{
     const {sim:s,process:handle}=WG.game;
     if(dry){
      Object.assign(s.k[0].defense.patriot,{ammo:0,reserve:0});
      Object.assign(s.k[1].defense.patriot,{ammo:0,reserve:0});
      s.k[1].defense.laser.reserve-=1;
     }
     s.dawn();s.tomorrow=null;
     if(s.day===15){
      s.offers=['crate','service','engineers'].map(id=>({id}));
      s.upg.orders=4;s.orders=2;
     }
     for(const e of s.drain())handle(e);
    },dry);
    await p.waitForFunction(()=>WG.UI.settled()&&document.querySelectorAll('.offer').length===3&&[...document.querySelectorAll('.offer img')].every(i=>i.naturalWidth));
    await layout();
    assert.equal(await p.locator('.receipt').count(),0);
    assert.equal(await p.locator('.systems [aria-pressed=true]').count(),1);
    assert.equal(await p.locator('.contract:enabled').count(),2);
    assert.equal(await p.locator('.offer:enabled').count(),3);
   };
   const cycle=async(direction,expected)=>{
    await act('[data-system="'+expected+'"]',direction>0?'ArrowRight':'ArrowLeft');
    assert.equal(await p.locator('.contract[data-base="'+expected+'"]').count(),2);
    assert.equal(await p.locator('.system h3').textContent(),await p.evaluate(id=>WG.DEFENSES.find(d=>d.id===id).name,expected));
    await layout();
   };
   const sell=async(side,kind,key)=>{
    const before=await state(),selector='[data-side="'+side+'"][data-base="'+kind+'"]';
    const {gain,amount,capacity,restock}=await p.evaluate(([side,kind])=>{
     const q=WG.game.sim.baseQuote(side,kind);
     return {...q,amount:WG.fmt(q.gain,true)};
    },[side,kind]);
    assert.equal(await p.locator(selector+' b').textContent(),amount);
    await act(selector,key);
    const expected={...before,cash:before.cash+gain,profit:before.profit+gain,today:before.today+gain};
    if(!restock)expected.levels[side][['ciws','dome','laser','patriot'].indexOf(kind)]++;
    assert.deepEqual(await state(),expected);
    const receipt=p.locator(selector+'.receipt');
    assert.equal(await receipt.locator('b').textContent(),amount);
    assert.equal(await receipt.isDisabled(),true);
    assert.equal(await receipt.locator('.complete').textContent(),restock?'Refilled':'Installed');
    assert.equal(await receipt.locator('small:last-child').textContent(),capacity+'/'+capacity+' '+(kind==='patriot'?'missiles':'cells'));
    assert.equal(await p.locator('.contract').count(),2);
    assert.equal(await p.locator('[data-system="'+kind+'"][aria-pressed=true]').count(),1);
    await p.keyboard.press(side?'w':'q');
    assert.deepEqual(await state(),expected,'Same order should be refused');
    await layout();
   };
   const next=async day=>{
    await act('[data-a=next]',day===18?'Enter':null);
    await p.waitForFunction(d=>WG.game.sim.day===d&&WG.game.sim.phase==='war',day);
    assert.equal(await p.evaluate(()=>WG.game.sim.baseSale),null);
    assert.equal(await p.evaluate(()=>WG.game.sim.baseSales.length),0);
    assert.equal(await p.locator('#goods article:visible').count(),4);
   };

   await p.goto(game+'?seed=86&gfx=1');
   await p.waitForFunction(()=>WG.UI.settled());
   await act('[data-a=start]','Enter');
   await p.evaluate(()=>{
    const s=WG.game.sim;
    s.eventT=s.letterT=s.wantT=90;
    s.day=15;s.advanceSystems();s.lead=.61;
    for(const k of s.k)for(const d of WG.DEFENSES)k.threats[d.id]=true;
    s.k[1].gate-=39;s.purse=126410;s.profit=111360;
    s.today={sold:14,dead:156,profit:2659};
   });
   await stage();await snap('shop');
   assert.match(await p.locator('.system small').innerText(),/0\/8 filled/i);
   const before=await state();
   await cycle(1,'ciws');await cycle(1,'dome');await cycle(1,'laser');await cycle(1,'patriot');
   assert.deepEqual(await state(),before);
   await sell(0,'patriot','q');
   const paid=await state(),price=await p.evaluate(()=>WG.game.sim.upCost('service'));
   await act('[data-buy=service]','2');
   assert.deepEqual(await state(),{...paid,cash:paid.cash-price,service:1});
   assert.equal(await p.locator('.offer:disabled').count(),3);
   assert.equal(await p.locator('.passed').count(),2);
   assert.equal(await p.locator('.receipt').count(),1);
   await layout();await snap('sold');
   await act('.intel summary');
   assert.match(await p.locator('.intel>div').innerText(),/Service Contracts × 1/);
   assert.match(await p.locator('.intel>div').innerText(),/Patriot 18\/18/);
   assert.match(await p.locator('.intel>div').innerText(),/Fake Recall × 2/);
   await act('.intel summary');
   await sell(1,'patriot','w');
   assert.match(await p.locator('[data-system=patriot]').innerText(),/Full/);
   assert.equal(await p.locator('.receipt').count(),2);
   await cycle(-1,'laser');
   await sell(1,'laser');
   assert.match(await p.locator('.system small').innerText(),/3\/8 filled/i);
   assert.equal(await p.evaluate(()=>WG.game.sim.baseSales.length),3);
   const firstWave=await state();
   await next(16);
   await p.waitForFunction(()=>WG.game.R.m.castle[0].upgradeKey===8);
   assert.equal((await state()).service,1);
   assert.deepEqual((await state()).levels,firstWave.levels);
   await p.waitForFunction(()=>WG.game.R.m.castle[1].upgradeKey===12);
   await stage(true);
   assert.match(await p.locator('.contract[data-side="0"]').innerText(),/Refill · 18 missiles/i);
   assert.match(await p.locator('[data-system=laser]').innerText(),/Install \+ refill/);
   assert.match(await p.locator('[data-system=patriot]').innerText(),/2 refills/);
   await snap('refill');
   await sell(0,'patriot','q');
   assert.deepEqual(await p.evaluate(()=>WG.game.sim.defenseAmmo(0,'patriot')),{ammo:18,capacity:18});
   await cycle(-1,'laser');
   assert.match(await p.locator('.contract[data-side="1"]').innerText(),/Refill · 1 cell\b/);
   const batch=await p.evaluate(()=>WG.game.sim.refillQuote());
   assert.equal(batch.count,2);
   const preBatch=await state();
   const balance=amount=>p.evaluate(cash=>{const s=WG.game.sim;s.purse=cash;WG.UI.dawn(s);WG.UI.shownAt=0},amount);
   await balance(batch.cost-1);
   assert.equal(await p.locator('.refillAll').isDisabled(),true);
   assert.match(await p.locator('.refillAll').innerText(),/Need/);
   await p.keyboard.press('a');
   assert.equal(await p.evaluate(()=>WG.game.sim.refillQuote().count),2);
   assert.equal(await p.evaluate(()=>WG.game.sim.baseSales.length),1);
   await layout();
   await balance(preBatch.cash);
   await act('.refillAll','a');
   const stocked=await state();
   assert.deepEqual(stocked,{...preBatch,cash:preBatch.cash+batch.gain,profit:preBatch.profit+batch.gain,today:preBatch.today+batch.gain});
   assert.equal(await p.evaluate(()=>WG.game.sim.refillQuote().count),0);
   assert.equal(await p.evaluate(()=>WG.game.sim.baseSales.length),3);
   assert.equal(await p.locator('.refillAll').isDisabled(),true);
   await p.keyboard.press('a');
   assert.deepEqual(await state(),stocked,'Refill all must never install or resell');
   assert.equal(await p.locator('[data-base="laser"][data-side="0"]').isEnabled(),true);
   await layout();await snap('stocked');
   await sell(0,'laser','q');
   await cycle(1,'patriot');
   assert.equal(await p.locator('.receipt').count(),2);
   const second=await state();
   await next(17);
   await p.waitForFunction(()=>WG.game.R.m.castle[0].upgradeKey===12);
   assert.deepEqual((await state()).levels,second.levels);
   assert.equal((await state()).cash,second.cash,'Skipped perk must cost nothing');
   await stage();
   await act('[data-system="patriot"]');
   assert.match(await p.locator('.contract[data-side="0"]').innerText(),/Ammo full/i);
   assert.equal(await p.locator('.contract:enabled').count(),0);
   const skipped=await state();
   await next(18);
   assert.deepEqual(await state(),{...skipped,today:0},'Skipped contract and perk must not change finances or upgrades');
   assert.deepEqual(errors,[]);
   console.log(width+'×'+height+' '+(touch?'touch':'desktop')+' · selection, both HQs, mixed sales, blocked and bulk refills, inventory, perk, skips and HQs passed');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
