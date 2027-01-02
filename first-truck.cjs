// Every way a new player may try to begin must send the first truck, and waiting must cost nothing.
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
const args=['--enable-unsafe-swiftshader'];
const b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}));
const url=pathToFileURL(path.resolve(process.argv[2]||'War-Is-Good-Business.html')).href;
const SIZES=[[390,844,true],[320,568,true],[667,375,true],[844,390,true],[1366,768,false],[1024,640,false]].filter(s=>!process.env.SIZE||process.env.SIZE===s[0]+'x'+s[1]);
try{
for(const [width,height,touch] of SIZES){
  const c=await b.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),p=await c.newPage(),err=[],name=width+'x'+height;
  p.on('pageerror',e=>err.push(e.message));
  // A truck needs four seconds of play, which a slow computer may stretch to a minute.
  const state=()=>p.evaluate(()=>{const g=WG.game.sim;return JSON.stringify({task:document.body.dataset.task,clock:g.clock,letter:!!g.letter,trucks:g.wagons.map(w=>w.state+w.side),sold:g.stats.sold,paused:WG.game.paused})});
  const until=(f,why,arg)=>p.waitForFunction(f,arg,{timeout:60000,polling:50}).catch(async()=>assert.fail(name+': never happened: '+why+' '+await state()));
  const hit=(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  const middle=async s=>{const r=await p.locator(s).first().boundingBox();assert(r,name+': '+s+' is on the screen');return [r.x+r.width/2,r.y+r.height/2]};
  const fresh=async()=>{
    await p.goto(url+'?cover=1&gfx=2');await p.evaluate(()=>localStorage.clear());await p.reload();
    await until(()=>globalThis.WG?.game&&document.querySelector('button[data-a=start]'),'the title');
    await hit(...await middle('button[data-a=start]'));
    await until(()=>WG.game.mode==='play'&&!document.querySelector('#calls').hidden,'both armies ask for lunch');
  };
  const sent=side=>until(side=>WG.game.sim.wagons.some(w=>w.state!=='idle'&&w.side===side),'a truck leaves for side '+side,side);
  const field=()=>p.evaluate(()=>{const r=document.querySelector('#fieldBounds').getBoundingClientRect();return [r.left,r.top,r.width,r.height]});
  await fresh();
  // Both buttons are whole, apart, clear of the task and inside the field.
  const boxes=await p.evaluate(()=>['#calls .east','#calls .west','#task','#fieldBounds'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}));
  const [east,west,task,bound]=boxes,apart=(a,b)=>a[2]<=b[0]||b[2]<=a[0]||a[3]<=b[1]||b[3]<=a[1];
  for(const r of [east,west]){assert(r[0]>=bound[0]&&r[1]>=bound[1]&&r[2]<=bound[2]&&r[3]<=bound[3],name+': button leaves the field '+r);assert(r[3]-r[1]>=44);assert(apart(r,task),name+': button covers the task')}
  assert(apart(east,west),name+': the two buttons overlap');
  // Doing nothing keeps the clock at zero.
  await p.waitForTimeout(2500);
  assert.equal(await p.evaluate(()=>WG.game.sim.clock),0);
  // Moving the map is not an order.
  const [x,y,w,h]=await field();
  if(!touch){await p.mouse.move(x+w*.5,y+h*.6);await p.mouse.down();await p.mouse.move(x+w*.6,y+h*.65,{steps:5});await p.mouse.up();await p.waitForTimeout(300);
    assert.equal(await p.evaluate(()=>WG.game.sim.wagons.some(w=>w.state!=='idle')),false,name+': a drag sent a truck');await p.keyboard.press('h');await p.waitForTimeout(600)}
  // A tap on bare ground counts for the nearer army.
  await hit(x+w*.6,y+h*.62);await sent(1);
  await until(()=>document.querySelector('#calls').hidden&&document.body.dataset.task==='road','the guide steps aside');
  await fresh();await hit(...await middle('#calls .east'));await sent(0);
  await fresh();await hit(...await middle('#sell10'));await sent(1);
  // The lesson goes on: the other army, then the one that is behind, then the goal of the contract.
  await until(()=>document.body.dataset.task==='other0','the second task');
  await hit(...await middle('#sell00'));
  await until(()=>document.body.dataset.task==='behind','the third task');
  await until(()=>document.querySelector('.sell.teach'),'a lit button');
  await hit(...await middle('.sell.teach'));
  await until(()=>document.body.dataset.task==='keep','the goal of the contract');
  if(!touch){await fresh();await p.keyboard.press('1');await sent(0);await fresh();await p.keyboard.press('7');await sent(1)}
  assert.deepEqual(err,[]);
  console.log(name,'first truck always leaves');
  await c.close();
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
