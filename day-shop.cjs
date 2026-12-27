// Recreate the day-four reference and inspect every perk, a denied purchase
// and the one-per-wave limit through real desktop controls.
'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
require('node:fs').mkdirSync('verify',{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1408,height:786},offline:true}),errors=[],id=process.env.ID||'depot';
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
  p.setDefaultTimeout(12000);
  const shot=n=>p.screenshot({path:'verify/'+id+n+'.jpg',quality:97});
  const seen=new Set();
  const inspect=async()=>{
   await p.waitForFunction(()=>WG.UI.settled()&&document.querySelectorAll('.offer').length===3&&[...document.querySelectorAll('.offer img')].every(i=>i.naturalWidth));
   const cards=await p.evaluate(()=>{
    const s=WG.game.sim;
    return [...document.querySelectorAll('.offer')].map(button=>{
     const id=button.dataset.buy,perk=WG.UPGRADES.find(u=>u.id===id);
     return {id,art:button.querySelector('img').src===window.art[perk.art||'upgrade-'+id],
       icon:button.querySelector('.cardname svg')?.innerHTML,
       label:button.querySelector('h3').textContent===perk.name&&button.querySelector('p').textContent===perk.text,
       price:button.querySelector('strong').title===WG.fmtExact(s.upCost(id))};
    });
   });
   assert(cards.every(c=>c.art&&c.icon&&c.label&&c.price));
   assert.equal(new Set(cards.map(c=>c.icon)).size,3);
   for(const c of cards)seen.add(c.id);
  };
  const layout=async()=>{
   const overflow=await p.evaluate(()=>[...document.querySelectorAll('#screen,.shop,.offer,.baseMarket,.outlook')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.id));
   assert.deepEqual(overflow,[],'Clipped shop at '+p.viewportSize().width);
  };
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'docs/index.html')).href+'?seed=1&gfx=1');
  await p.waitForFunction(()=>WG.UI.settled());
  await p.keyboard.press('Enter');
  await p.evaluate(()=>{
   const {sim:s,process:handle}=WG.game;
   s.day=4;s.purse=3264;s.today={sold:9,dead:156,profit:1739};
   s.tomorrow=WG.CONDITIONS.find(c=>c.name==='Flooding');
   Object.assign(s.upg,{axle:2,bulk:1,tongue:2,bonds:1,crate:1,mason:1});
   s.dawn();s.offers=['bulk','bonds','tongue'].map(id=>({id}));
   for(const e of s.drain())handle(e);
  });
  await inspect();await layout();await shot('4');
  assert.equal(await p.locator('.wallet b').textContent(),'$32.6B');
  assert.equal(await p.locator('.contract').count(),0);
  assert.equal(await p.locator('.awaiting').count(),1);
  await p.locator('.intel summary').click();
  assert.match(await p.locator('.intel>div').innerText(),/Credit Line × 1/);
  await shot('tooltip');
  await p.locator('.intel li').first().click();
  assert(await p.locator('.intel[open]').count(),'Reading the inventory keeps it open');
  await p.keyboard.press('Escape');
  assert(await p.locator('.intel:not([open]) summary:focus').count());
  await p.locator('.intel summary').click();
  await p.locator('.shopHeading').click();
  assert.equal(await p.locator('.intel[open]').count(),0);
  // A full inventory becomes a keyboard-scrollable list on short screens.
  await p.setViewportSize({width:320,height:568});
  await p.locator('.intel summary').focus();
  await p.keyboard.press('Enter');
  await p.keyboard.press('Tab');
  assert(await p.locator('.intel ul:focus').count(),'Tab reaches the scrolling inventory');
  await p.keyboard.press('Enter');
  assert(await p.locator('.intel:not([open]) summary:focus').count());
  assert.deepEqual(await p.evaluate(()=>[WG.game.sim.day,WG.game.sim.purse]),[4,3264]);
  await p.keyboard.press('Enter');
  await p.keyboard.press('2');
  assert(await p.locator('[data-buy=bonds]:focus').count());
  assert.equal(await p.evaluate(()=>WG.game.sim.purse),3264);
  await p.setViewportSize({width:1408,height:786});
  const price=await p.evaluate(()=>WG.game.sim.upCost('bonds'));
  await p.keyboard.press('2');
  assert.equal(await p.locator('.offer.owned').getAttribute('data-buy'),'bonds');
  assert.equal(await p.locator('.offer:disabled').count(),3);
  await p.keyboard.press('1');
  assert.deepEqual(await p.evaluate(()=>{
   const s=WG.game.sim;
   return [s.purse,s.upg.bonds,s.upg.bulk,s.offers.filter(o=>o.sold).length];
  }),[3264-price,2,1,1]);
  await shot('paid');
  for(const [width,height] of [[1280,720],[1024,644],[820,1024],[390,844],[375,667],[320,568]]){
   await p.setViewportSize({width,height});await layout();
   if([1280,390,320].includes(width))await shot(String(width));
  }
  await p.setViewportSize({width:1408,height:786});
  await p.keyboard.press('Enter');
  await p.waitForFunction(()=>WG.game.sim.day===5&&WG.game.sim.phase==='war');
  assert.equal(await p.evaluate(()=>WG.game.sim.upg.bonds),2);
  const fixture=async(ids,cash)=>{
   await p.evaluate(([ids,cash])=>{
    const s=WG.game.sim;s.purse=cash;
    if(s.phase==='war'){s.dawn();s.drain()}
    s.offers=ids.map(id=>({id}));
    WG.UI.dawn(s);
   },[ids,cash]);
   await inspect();await layout();
  };
  await fixture(['wagon','axle','orders'],170);
  await shot('items');await p.keyboard.press('1');
  await p.waitForFunction(()=>document.querySelector('#denial').textContent.includes('truck'));
  assert.equal(await p.evaluate(()=>WG.game.sim.purse),170);
  assert.equal(await p.locator('.offer.owned').count(),0);
  await fixture(['crate','service','engineers'],1103);
  await shot('perks');
  await fixture(['mason','plating','wagon'],1103);
  await shot('items2');
  assert.equal(seen.size,await p.evaluate(()=>WG.UPGRADES.length));
  await p.locator('[data-buy=plating]').click();
  assert.equal(await p.locator('.offer.owned').getAttribute('data-buy'),'plating');
  await p.keyboard.press('Enter');
  await p.waitForFunction(()=>WG.game.sim.day===6&&WG.game.sim.phase==='war');
  await p.keyboard.press('1');
  assert.equal(await p.evaluate(()=>WG.game.sim.wagons[0].hp),75);
  assert.deepEqual(errors,[]);
  console.log(seen.size+' illustrated perks, budget reserve, one purchase, day change and armored truck passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
