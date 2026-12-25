const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),assert=require('node:assert/strict');
require('fs').mkdirSync('verify',{recursive:true});
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:1408,height:786}}),err=[],id=process.env.ID||'depot';
p.on('pageerror',e=>{console.log(e.stack?.slice(0,400));err.push(e.message)});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
const shot=async n=>p.screenshot({path:'verify/'+id+n+'.jpg',quality:97}),
 press=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t), ev=f=>p.evaluate(f);
await p.goto(pathToFileURL(path.resolve(process.argv[2]||'War-Is-Good-Business.html')).href+'?seed=1&gfx=1');
await wait(500);await press('Enter');await wait(680);
await ev(()=>{let {sim:s,process:c}=WG.game;s.day=4;s.purse=3264;s.today={sold:9,dead:156,profit:1739};s.tomorrow=WG.CONDITIONS.find(c=>c.name==='Flooding');Object.assign(s.upg,{axle:2,bulk:1,tongue:2,bonds:1,crate:1,mason:1});s.dawn();s.offers=['bulk','bonds','tongue'].map(id=>({id}));for(let e of s.drain())c(e)});
const layout=async()=>ev(()=>{let pane=document.getElementById('screen'),box=document.querySelector('.shop');return [innerWidth,innerHeight,box?.offsetWidth,box?.offsetHeight,pane.scrollWidth>innerWidth||pane.scrollHeight>innerHeight,[...document.querySelectorAll('.offer img')].map(i=>i.naturalWidth)]});
await wait(540);console.log(await layout());await shot('4');
await p.locator('.inventory span').nth(3).hover();await wait(70);await shot('tooltip');await p.mouse.move(1,1);
await press('2');await wait(300);assert(await ev(()=>WG.game.sim.offers[1].sold));await shot('paid');
for(const [width,height] of [[1280,720],[1024,644],[820,1024],[390,844],[375,667],[320,568]]){
 await p.setViewportSize({width,height});await wait(180);console.log(await layout());if([1280,390,320].includes(width))await shot(String(width))
}
await p.setViewportSize({width:1408,height:786});
await ev(()=>{let s=WG.game.sim;s.day=3;s.purse=170;s.offers=['wagon','axle','orders'].map(id=>({id}));WG.UI.dawn(s)});
await wait(470);await shot('items');await press('1');await wait(150);console.log(await p.locator('#denial').textContent());assert(await ev(()=>!WG.game.sim.offers[0].sold));
await ev(()=>{let s=WG.game.sim;s.day=6;s.purse=1103;s.offers=['mason','crate','wagon'].map(id=>({id}));WG.UI.dawn(s)});
await wait(430);await shot('items2');await p.locator('.offer').first().click();await wait(180);assert(await ev(()=>WG.game.sim.offers[0].sold));await press('Enter');await wait(390);assert(await ev(()=>WG.game.sim.day===7));assert.deepEqual(err,[]);
console.log('All illustrated upgrades, reserve, purchases and continue passed');
}finally{await b.close()}
})()
