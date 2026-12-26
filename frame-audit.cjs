// node frame-audit.cjs baseline.html candidate.html [graphics tier: 0|1|2] [sample frames]
// Set HQ_MODE=geometry to draw all HQ attachments in the candidate without
// changing the combat simulation. HQ_MODE=live also enables their weapons.
// A staged rendering comparison. Real rAF intervals include browser scheduling
// and GPU backpressure. Submission time is CPU wall time, not GPU time.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const [baseline,candidate,tier='2',frames='20'] = process.argv.slice(2);
const mode=process.env.HQ_MODE||'stock';
assert(['stock','geometry','live'].includes(mode));
const viewport = {width:1024,height:640}, seed = 86, warmup = 4;
const folder = 'verify/frames';
function stats(values) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a,b)=>a-b), n=sorted.length;
  return {
    n, median:(sorted[(n-1)>>1]+sorted[n>>1])/2, p95:sorted[Math.ceil(n*.95)-1],
    mean:values.reduce((a,b)=>a+b)/n
  };
}
async function sample(browser,file,label) {
  const page = await browser.newPage({offline:true,viewport,deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error'||e.text().includes('INVALID_'))errors.push(e.text().slice(0,180))});
  try {
    await page.addInitScript(seed=>{
      let state=seed;
      Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    },seed);
    await page.goto(pathToFileURL(path.resolve(file)).href+'?seed='+seed+'&gfx='+tier);
    await page.waitForFunction(()=>window.WG?.UI?.settled());
    console.log(label+' loaded');
    const sample=await page.evaluate(async ({tier,frames,warmup,seed,equipment})=>{
      await document.fonts.ready;
      const {game,UI,TUNE} = WG;
      game.start();
      // Hold the realtime controller while driving the regular simulation,
      // effects, renderer and HUD exactly one fixed step per presented frame.
      game.paused=true;
      WG.Audio?.setMuted(true);
      const {sim:s,R}=game, {gl,timer}=R.G;
      const debug=gl.getExtension('WEBGL_debug_renderer_info');
      const renderer=gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
      Math.random=WG.rng(seed);
      s.day=14;s.purse=132500;s.profit=116440;s.clock=14;
      s.cond=null;s.letter=null;s.eventT=s.letterT=s.wantT=90;
      s.advanceSystems();
      // Before 1.5 a stock installation was always present. Equip both
      // bases in the comparison so the two battles have the same defenses.
      if(equipment!=='live')for(const k of s.k)if(!k.hardware.ciws)s.fitDefense(k,'ciws');
      Object.assign(R.cam,{z:11,tz:11,dist:113,tdist:113});
      R.dayU=.34;
      if(equipment!=='stock'){
        if(!WG.DEFENSES||!R.fitBase)throw Error('Candidate has no defense attachments');
        if(equipment==='geometry'){
          const original=R.fitBase.bind(R), upgrades={ciws:1,dome:1,laser:1,patriot:1};
          R.fitBase=side=>original(side,upgrades);
        }else for(const k of s.k)for(const d of WG.DEFENSES){
          k.base[d.id]=1;s.fitDefense(k,d.id);
        }
      }
      for(const k of s.k) {
        const dir=k.i?-1:1;
        k.flight=k.i?3.4:4.5;
        for(const tier of [12,14])s.deliverMech(k.i,tier);
        for(let i=0;i<8;i++)s.squad(k.i,12+(i%4)*5,-13+(i*7)%24);
        for(const u of s.men.filter(u=>u.s===k.i)) {
          u.x=u.px=(u.x+dir*13)*.72;
          s.equip(u,1,11);s.equip(u,2,14);
        }
        for(const t of [13,14])s.stock(k,s.item(3,t),s.item(3,t).n);
      }
      for(const side of [0,1,0])s.send(side,side?1:0);
      const interval=[], submit=[],gpu=[],draws=[],triangles=[], sequence=[];
      let last;
      const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      for(let frame=-warmup;frame<=frames;frame++){
        const now=await raf();
        if(frame>0)interval.push(now-last);
        last=now;
        timer?.poll((_,time)=>gpu.push(time));
        if(frame===frames)break;
        if(game.lost||R.tier!==tier||s.phase!=='war'||document.hidden)throw Error('Invalid test state');
        s.step(TUNE.STEP);
        for(const e of s.drain())game.process(e);
        UI.update(s,TUNE.STEP,game.best);
        if(frame>=0)timer?.begin('frame');
        const start=performance.now();
        R.frame(s,1,TUNE.STEP);
        const elapsed=performance.now()-start;
        if(frame>=0)timer?.end('frame');
        UI.damage(s,R,1);
        if(frame>=0) {
          submit.push(elapsed);draws.push(R.G.draws);triangles.push(R.G.tris);
          sequence.push([s.k[0].alive,s.k[1].alive,s.mechs.length,s.shots.length,s.stats.intercepts]);
        }
      }
      if(equipment!=='stock'&&R.m.castle.some(h=>h.upgradeKey!==15))throw Error('Missing HQ equipment');
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');
      return {renderer,quality:R.q.name,size:[R.w,R.h],interval,submit,gpu,draws,triangles,sequence};
    },{tier:+tier,frames:+frames,warmup,seed,equipment:label==='candidate'?mode:'stock'});
    await page.screenshot({path:path.join(folder,label+'.png')});
    assert.deepEqual(errors,[]);
    const frameMs=stats(sample.interval);
    frameMs.max=+Math.max(...sample.interval).toFixed(2);
    frameMs.over50=sample.interval.filter(v=>v>50).length;
    const report={label,file,renderer:sample.renderer,quality:sample.quality,size:sample.size,frameMs,
      fps:1000/frameMs.mean,medianFps:1000/frameMs.median,submitMs:stats(sample.submit),
      gpuMs:stats(sample.gpu),draws:stats(sample.draws),triangles:stats(sample.triangles),
      start:sample.sequence[0],end:sample.sequence.at(-1)};
    console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(2):v,2));
    return {report,sequence:sample.sequence};
  } finally { await page.close(); }
}
(async()=>{
  assert(baseline&&candidate,'Usage: node frame-audit.cjs baseline.html candidate.html [tier] [frames]');
  assert(['0','1','2'].includes(tier)&&Number.isInteger(+frames)&&+frames>=20);
  fs.mkdirSync(folder,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    console.log({chrome:browser.version(),mode,viewport,seed,warmup,frames:+frames,tier:+tier});
    const a=await sample(browser,baseline,'baseline'), b=await sample(browser,candidate,'candidate');
    for(const k of ['quality','size','renderer'])assert.deepEqual(a.report[k],b.report[k],k+' changed');
    const pct=(before,after)=>+(100*(after/before-1)).toFixed(1);
    console.log({matchedBattle:JSON.stringify(a.sequence)===JSON.stringify(b.sequence),
      fpsDeltaPct:pct(a.report.fps,b.report.fps),medianMsDeltaPct:pct(a.report.frameMs.median,b.report.frameMs.median),
      p95MsDeltaPct:pct(a.report.frameMs.p95,b.report.frameMs.p95)});
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
