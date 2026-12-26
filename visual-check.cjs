// Offline visual regressions for the depot, the day-one cards and the defense orders.
// Usage: node visual-check.cjs [path/to/standalone.html]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const file=pathToFileURL(path.resolve(process.argv[2]||'docs/index.html')).href;
const out='verify/visual';
fs.mkdirSync(out,{recursive:true});

// Check the actual four HUD slots as their stock changes. Locked previews and
// repeated days count once, but two separate unlocks may not reuse an image.
async function cargo(days){
  const {sim:s,best}=WG.game;
  const pictures=new Map(),sources=new Set();
  const original=s.day;
  const paint=d=>{s.day=d;WG.UI.t=0;WG.UI.update(s,0,best)};
  try {
    for(let d=1;d<=days;d++){
      paint(d);
      const images=[...document.querySelectorAll('.cargo img')];
      if(images.length!==4)throw Error('Expected four cargo slots');
      await Promise.all(images.map(i=>i.decode()));
      images.forEach((img,slot)=>{
        const item=s.item(slot),id=slot+'-'+item.day;
        const imgLeft=img.getBoundingClientRect().left;
        for(const el of img.parentElement.querySelectorAll('h3,.cost')){
          const overlap=el.getBoundingClientRect().right-imgLeft;
          if(overlap>.5)throw Error(innerWidth+'px '+el.textContent+' overlaps '+item.name+' by '+overlap);
        }
        if(!img.naturalWidth||!img.clientWidth||!img.clientHeight||img.src!==window.art[item.art])throw Error('Missing '+item.name);
        if(pictures.has(id)&&pictures.get(id)!==img.src)throw Error('Unstable artwork for '+item.name);
        if(!pictures.has(id)&&sources.has(img.src))throw Error('Duplicate artwork for '+item.name);
        pictures.set(id,img.src);sources.add(img.src);
      });
    }
  }finally{paint(original)}
  await Promise.all([...document.querySelectorAll('.cargo img')].map(i=>i.decode()));
  return sources.size;
}

async function check(browser,width,height,touch=false){
  const p=await browser.newPage({viewport:{width,height},offline:true,isMobile:touch,hasTouch:touch});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))errors.push(m.text().slice(0,160))});
  p.setDefaultTimeout(12000);
  const shot=name=>p.screenshot({path:out+'/'+width+'-'+name+'.jpg',quality:96,animations:"disabled"});
  const act=selector=>touch?p.locator(selector).tap():p.locator(selector).click();
  const layout=async selector=>{
    const overflow=await p.locator(selector).evaluateAll(nodes=>nodes.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.className));
    assert.deepEqual(overflow,[],'Horizontal overflow at '+width);
    if(touch)assert.equal(await p.locator('kbd:visible').count(),0);
  };
  const closeDay=async(day,offers)=>{
    await p.evaluate(({day,offers})=>{
      const s=WG.game.sim;
      s.day=day;s.advanceSystems();s.dawn();s.tomorrow=null;
      s.offers=offers.map(id=>({id}));
      for(const e of s.drain())WG.game.process(e);
    },{day,offers});
    await p.waitForFunction(()=>WG.UI.settled()&&document.querySelectorAll('.offer').length===3);
  };
  const pictures=new Map();
  const cards=async()=>{
    const entries=await p.locator('.offer .art img').evaluateAll(async imgs=>{
      await Promise.all(imgs.map(i=>i.decode()));
      return imgs.map(i=>{
        const id=i.closest('.offer').dataset.buy,frame=i.closest('.art').getBoundingClientRect(),r=i.getBoundingClientRect();
        if(!i.naturalWidth||!r.width||!r.height||getComputedStyle(i).objectFit!=='contain'||
           r.left<frame.left-1||r.right>frame.right+1||r.top<frame.top-1||r.bottom>frame.bottom+1)
          throw Error('Missing or clipped perk artwork for '+id);
        return [id,Object.keys(window.art).find(k=>window.art[k]===i.src)];
      });
    });
    assert.equal(entries.length,3);
    for(const [id,key] of entries){assert.equal(key,'upgrade-'+id);pictures.set(id,key)}
    await layout('#screen,.shop,.shopHeading,.offer,.cardname,.outlook');
  };
  const defense=async id=>{
    const image=p.locator('.system img.defenseArt');
    const key=await image.evaluate(async i=>{
      await i.decode();
      if(!i.naturalWidth||!i.clientWidth||!i.clientHeight)throw Error('Missing defense artwork');
      return Object.keys(window.art).find(k=>window.art[k]===i.src);
    });
    assert.equal(key,'defense-'+id);
    assert.equal(await p.locator('.system h3').textContent(),await p.evaluate(id=>WG.DEFENSES.find(d=>d.id===id).name,id));
    await layout('#screen,.shop,.baseMarket,.system,.buyers,.contract,.receipt');
    return key;
  };

  await p.goto(file+'?seed=86&gfx=0');
  await p.waitForFunction(()=>WG.UI.settled());
  await act('[data-a=start]');
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForFunction(()=>document.querySelectorAll('#trucks .ready').length===3);
  assert.equal(await p.evaluate(cargo,16),51);
  await layout('#market,#goods,.depotTop,.cargo,.sell,#forge');
  assert.equal(await p.locator('#trucks svg:visible').count(),3);
  if(!touch){
    const flags=await p.locator('#track .flag svg:visible').evaluateAll(nodes=>nodes.map(i=>i.innerHTML));
    assert.equal(new Set(flags).size,2,'Each army needs a distinct flag');
    assert.equal(await p.locator('#forge svg:visible').count(),1);
  }
  await shot('hud');
  await closeDay(1,['wagon','bulk','mason']);
  await cards();
  assert.equal(await p.locator('.shopHeading .emblem svg:visible').count(),1);
  assert.equal(await p.locator('.contract').count(),0);
  assert.equal(await p.locator('.awaiting').count(),1);
  await shot('shop');
  if(!touch){
    await p.locator('.offer.buyable').first().hover();
    await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.target.closest('.offer')).map(a=>a.finished)));
    await cards();
    await p.mouse.move(1,1);
  }
  await act('[data-a=next]');
  await p.waitForFunction(()=>WG.game.sim.phase==='war');
  await p.evaluate(()=>{
    const s=WG.game.sim;
    s.purse=126410;
    for(const k of s.k)for(const d of WG.DEFENSES)k.threats[d.id]=true;
  });
  await closeDay(15,['plating','service','engineers']);
  const systems=new Map();
  const hands=[['axle','bonds','tongue'],['orders','crate','wagon']];
  for(const id of ['patriot','ciws','dome','laser']){
    await act('[data-system="'+id+'"]');
    assert.equal(await p.locator('[data-base="'+id+'"]').count(),2);
    systems.set(id,await defense(id));
    await cards();
    if(width===1118||width===390)await shot(id);
    if(hands.length)await p.evaluate(ids=>{
      const s=WG.game.sim;
      s.offers=ids.map(id=>({id}));
      WG.UI.dawn(s);
    },hands.shift());
  }
  assert.equal(systems.get('ciws'),'defense-ciws');
  assert.equal(new Set(systems.values()).size,4);
  assert.equal(new Set(pictures.values()).size,11);
  await act('[data-base="laser"][data-side="1"]');
  await p.locator('.receipt').waitFor();
  assert.equal(await defense('laser'),systems.get('laser'));
  assert.equal(await p.locator('.contract:enabled').count(),1);
  await act('[data-base="laser"][data-side="0"]');
  assert.equal(await p.locator('.receipt').count(),2);
  await act('[data-system="ciws"]');
  assert.equal(await p.locator('.contract:enabled').count(),2);
  await act('[data-system="laser"]');
  assert.equal(await p.locator('.receipt').count(),2);
  await shot('installed');
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(width+'×'+height+' · '+(touch?'touch':'desktop')+' · HUD, 11 perks, four defense pictures and receipt passed');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
  try{
    for(const size of [[1118,786],[1408,786],[390,844,true],[320,568,true],[844,390,true]])await check(browser,...size);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
