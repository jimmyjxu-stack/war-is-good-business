const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
fs.mkdirSync('verify',{recursive:true});
(async()=>{
// Chromium drops most animated scrolls when frames are slow, so scroll keys jump here.
const args=['--enable-unsafe-swiftshader','--disable-smooth-scrolling'];
// Use the installed Chrome, or Playwright's own Chromium where there is none.
const b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}));
try{
const p=await b.newPage({viewport:{width:1366,height:768}}),err=[],id=process.env.ID||'full';
p.on('pageerror',e=>{console.log(e.stack?.slice(0,600));err.push(e.message)});p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,260))});
const shot=async n=>p.screenshot({path:'verify/'+id+n+'.jpg',quality:92}),
 press=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t), ev=f=>p.evaluate(f), 
 doSim=f=>p.evaluate('(()=>{const {sim:s,process:c,R:r}=WG.game;'+f+';for(const e of s.drain())c(e);WG.UI.t=0})()');
// A slow computer may need several frames to react, so wait for a state instead of a fixed time.
const until=(f,why)=>p.waitForFunction(f,null,{timeout:15000,polling:50}).catch(()=>assert.fail('Never happened: '+(why||f)));
// Defense and tower orders come before Inventory once an HQ can buy one.
const tabTo=async(selector,why)=>{for(let i=0;i<9;i++){await press('Tab');if(await p.evaluate(s=>document.activeElement.matches(s),selector))return}assert.fail('Tab never reached '+(why||selector))};
const gameURL=pathToFileURL(path.resolve(process.argv[2]||'War-Is-Good-Business.html')).href;
// Check the actual startup preset without pinning it via the capture URL.
const touch=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
await touch.goto(gameURL);
assert.equal(await touch.evaluate(()=>WG.game.R.q.name),'High');
await touch.locator('[data-a=gfx]').tap();
await touch.reload();
assert.equal(await touch.evaluate(()=>WG.game.R.q.name),'Medium');
await touch.close();
await p.goto(gameURL+'?seed=1');
assert.equal(await ev(()=>WG.game.R.q.name),'High');
await wait(650);await press('/');await wait(155);await shot('manual');await until(()=>manual.open);await press('Escape');await wait(100);await press('Enter');
await wait(600);await until(()=>WG.game.mode==='play');
for(let k of ['1','7'])await press(k);
await wait(130);assert.equal(await ev(()=>WG.game.sim.wagons.filter(x=>x.state!=='idle').length),2);
await press('f');await press('z');await wait(175);
assert.equal(await ev(()=>WG.game.sim.orders),0);await until(()=>!(WG.game.sim.usedBrick));
await p.keyboard.down('a');await p.keyboard.down('q');await wait(220);await p.keyboard.up('q');await p.keyboard.up('a');
await until(()=>WG.game.R.cam.tx<0&&WG.game.R.cam.tyaw>0);
await press('Space');assert.equal(await ev(()=>WG.game.R.cam.tdist),48);
await press('h');assert.equal(await ev(()=>WG.game.R.cam.tdist),113);
await p.mouse.move(440,366);await p.mouse.wheel(0,-70);await wait(150);await until(()=>WG.game.R.cam.tdist<113);
await press('h');await press('g');await press('m');
const camera=()=>ev(()=>{const c=WG.game.R.cam;return [c.tx,c.tz,c.tyaw,c.tdist]});
await p.mouse.move(415,309);await p.mouse.down();
await until(()=>document.querySelector('#c').classList.contains('drag'));
await press('p');await wait(310);
const pausedCamera=await camera();
await p.mouse.move(525,381);await p.mouse.up();
assert.deepEqual(await camera(),pausedCamera,'Pausing cancels a captured map drag');
let clock=await ev(()=>WG.game.sim.clock);await shot('pause');await wait(215);
await until(()=>WG.game.paused);assert.equal(await ev(()=>WG.game.sim.clock),clock);
await press('Tab');
await until(()=>document.activeElement.matches('.pause [data-a=pause]'),'Tab reaches the visible Resume button');
await press('Enter');await until(()=>!(WG.game.paused));
await press('p');await press('Escape');await press('m');await press('g');await wait(100);await press('g');await wait(110);assert.equal(await ev(()=>WG.game.R.tier),0);
await press('/');await wait(90);await until(()=>WG.game.paused);await press('Escape');await wait(170);await until(()=>!(WG.game.paused));
await doSim('s.purse+=800;s.post()');await wait(250);await shot('radio');
await press('5');await wait(155);await until(()=>!(WG.game.sim.letter));
await doSim('s.post()');await wait(190);await press('6');await wait(155);await until(()=>!(WG.game.sim.letter));
// Day end can interrupt a player who was using the keyboard on the battlefield.
await p.locator('#bMute').focus();
await doSim('s.dawn()');await wait(435);await shot('shop');await until(()=>WG.game.sim.phase==='dawn');
await until(()=>!(!!document.activeElement.closest('#hud')));
await tabTo('.intel summary','Inventory before the first perk');
await press('Enter');await until(()=>document.querySelector('.intel').open);
await press('Enter');await until(()=>!(document.querySelector('.intel').open));
await press('Enter');
await press('Tab');
await until(()=>document.activeElement===document.querySelector('.offer'),'Tab reaches the first offer');
await until(()=>!(document.querySelector('.intel').open),'Inventory must not cover the focused offer');
await press('Shift+Tab');await press('Enter');
const beforePreview=await ev(()=>WG.game.sim.purse);
await press('1');
await until(()=>!document.querySelector('.intel').open&&document.activeElement===document.querySelector('.offer'));
assert.equal(await ev(()=>WG.game.sim.purse),beforePreview,'Reveal the shortcut target before charging for it');
const beforeShopKeys=await camera();
await p.keyboard.down('ArrowLeft');await p.keyboard.down('q');await wait(250);
await p.keyboard.up('q');await p.keyboard.up('ArrowLeft');
assert.deepEqual(await camera(),beforeShopKeys,'Shop keys must not move the battlefield');
await press('1');await wait(155);await until(()=>WG.game.sim.offers[0].sold);await press('Enter');await wait(170);await until(()=>WG.game.sim.day===2);
await p.locator('#bPause').focus();await until(()=>document.activeElement.id==='bPause');
await doSim('s.k[0].dependency=100');await press('z');await wait(190);await until(()=>WG.game.sim.k[0].freeze>13);await shot('brick');
await doSim('s.k[0].freeze=0;s.dawn()');await wait(355);await press('Enter');await wait(160);
await doSim('s.k[1].dependency=50');await press('x');await wait(220);await until(()=>WG.game.sim.k[1].freeze>6);
await doSim('for(let i=0;i<260;i++){s.step(.05);s.drain()} s.fall(0)');await p.waitForFunction(()=>WG.game.mode==='over',null,{timeout:90000});await wait(475);await shot('end');
if(await p.locator('#chart svg').count())await p.locator('#chart svg').hover();await wait(120);
await press('Tab');await until(()=>document.activeElement.matches('.report button'),'Tab reaches the report');
await press('r');await wait(540);await until(()=>WG.game.mode==='play'&&WG.game.sim.day===1);
await p.locator('#bPause').click();await wait(300);await p.locator('#retire').click();await p.locator('#retire').click();await wait(180);await until(()=>WG.game.mode==='title');
await p.locator('button[data-a=start]').click();await wait(330);await until(()=>WG.game.mode==='play');
await p.setViewportSize({width:390,height:844});await wait(300);
await p.locator('#badge').click();await wait(180);await shot('mmanual');await p.locator('#exitHelp').click();await wait(170);
await doSim('s.post()');await wait(310);await shot('mcall');await press('6');await doSim('s.purse+=900;s.dawn()');await wait(380);await shot('mshop');
await p.setViewportSize({width:320,height:365});
await press('ArrowDown');
await until(()=>document.querySelector('#screen').scrollTop>0,'Arrow keys scroll the shop');
await tabTo('.intel summary');
await press('Tab');await press('Enter');
await until(()=>WG.game.sim.offers[0].sold);
await press('Enter');await until(()=>WG.game.sim.day===2);
assert.deepEqual(err,[]);console.log('Campaign interface and keyboard controls passed');
}finally{await b.close()}
})()
