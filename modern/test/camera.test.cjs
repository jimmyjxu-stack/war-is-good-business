'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const file of ['engine','sim','tech','traffic','roster','models','renderer'])require('../'+file+'.js');
const {World}=WG;

// A camera without a canvas: only the parts of the renderer that place the view.
function rig(cam={},w=390,h=420){
  const r=Object.create(WG.Renderer.prototype);
  Object.assign(r,{w,h,framing:[0,0],time:0,shake:0,cam:{x:0,z:10,dist:113,yaw:0,low:0,tx:0,tz:10,tdist:113,tyaw:0,tlow:0,held:false,...cam}});
  return r;
}
const under=(r,x,y)=>{const m=r.cam;return Octant.groundAt(r.pose(m.tx,m.tz,m.tdist,m.tyaw,m.tlow).inv,x,y,.5)};
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

test('a drag, a pinch and a twist keep the ground under the fingers',()=>{
  for(const [name,cam,from,to,zoom,turn] of [
    ['drag',{tdist:40},[.5,.5],[.6,.7],1,0],
    ['drag after a half turn',{tdist:40,tyaw:3},[.4,.5],[.6,.6],1,0],
    ['zoom in beside the middle',{tdist:100},[.7,.4],[.7,.4],.5,0],
    ['zoom out',{tdist:30,tyaw:1},[.3,.6],[.3,.6],1.8,0],
    ['twist',{tdist:60},[.6,.5],[.6,.5],1,1.2]
  ]){
    const r=rig({...cam,held:true}),spot=under(r,...from);
    for(let i=1;i<=10;i++){
      const at=k=>from.map((v,j)=>v+(to[j]-v)*k/10);
      r.steer(at(i-1),at(i),zoom**.1,turn/10);
    }
    assert(gap(under(r,...to),spot)<1.2,name+' slips by '+gap(under(r,...to),spot).toFixed(2)+' m');
  }
});
test('the view can turn all the way around',()=>{
  const r=rig({tdist:60,held:true});
  for(let i=0;i<80;i++)r.steer([.5,.5],[.5,.5],1,.1);
  assert(Math.abs(r.cam.tyaw-8)<1e-9);
  for(let i=0;i<200;i++)r.camera(.05);
  assert(Math.abs(r.cam.yaw-8)<.01);
});
test('the edges give way under a finger and spring back after it',()=>{
  const r=rig({tdist:60,held:true});
  for(let i=0;i<40;i++)r.steer([.8,.5],[.2,.5]);
  const edge=r.reach(60).tx[1];
  assert(r.cam.tx>edge&&r.cam.tx<=edge+9.001);
  // Turning back answers at once, however long the finger pushed against the edge.
  const before=r.cam.tx;r.steer([.4,.5],[.5,.5]);assert(before-r.cam.tx>1);
  for(let i=0;i<40;i++)r.steer([.8,.5],[.2,.5]);
  r.cam.held=false;r.camera(.05);assert.equal(r.cam.tx,edge);
  for(const dist of [15,75,110,145]){const u=r.reach(dist);assert(u.tx[0]<0&&u.tx[1]>0&&u.tz[0]<9&&u.tz[1]>9)}
});
test('the camera never looks out from inside a cliff',()=>{
  const r=rig();
  for(let yaw=0;yaw<6.3;yaw+=.35)for(const [x,z] of [[-52,-28],[52,-28],[52,51],[-52,51],[0,10]])for(const dist of [15,40,113]){
    const N=r.pose(x,z,dist,yaw,0);
    assert(N.eye[1]>=World.height(N.eye[0],N.eye[2])+3.99);
    assert([...N.vp,...N.inv].every(Number.isFinite));
    assert(N.pitch>.2&&N.pitch<1.56,'pitch '+N.pitch);
  }
});

// A canvas that only remembers its listeners.
function glass(P){
  const on={},page={};let now=0;
  const node={classList:{add(){},remove(){}},addEventListener:(k,f)=>(on[k]||=[]).push(f),setPointerCapture(){throw new Error('gone')},hasPointerCapture:()=>false,
    ownerDocument:{addEventListener:(k,f)=>(page[k]||=[]).push(f)}};
  Octant.gestures(node,P);
  const fire=(type,id,x,y,more={})=>{now+=more.after??16;const e={type,pointerId:id,pointerType:'touch',isPrimary:id===1,button:0,clientX:x,clientY:y,timeStamp:now,preventDefault(){e.stopped=true},target:node,...more};for(const f of on[type]||[])f(e);return e};
  return {fire,page:(type,e={})=>{for(const f of page[type]||[])f({type,timeStamp:now,preventDefault(){e.stopped=true},...e})},node};
}
const log=()=>{const n=[];return [n,{hold:v=>n.push(['hold',v]),move:(a,b)=>n.push(['move',b.x-a.x,b.y-a.y]),pinch:e=>n.push(['pinch',e]),tap:e=>n.push(['tap',e.x,e.y]),flick:(x,y)=>n.push(['flick',x,y])}]};
const names=n=>n.map(e=>e[0]).join();

test('a finger whose end never arrived does not turn the next touch into a pinch',()=>{
  const [n,P]=log(),g=glass(P);
  g.fire('pointerdown',1,100,100);g.fire('pointermove',1,140,100);
  // The phone took the touch away without an end. The next touch is a first finger again.
  g.fire('pointerdown',1,200,200);g.fire('pointermove',1,230,200);
  assert(!names(n).includes('pinch'));
  assert.deepEqual(n.at(-1),['move',30,0]);
  g.page('visibilitychange');assert.deepEqual(n.at(-1),['hold',false]);
});
test('a short touch in place is a tap, and a drag or a pinch is not',()=>{
  const [n,P]=log(),g=glass(P);
  g.fire('pointerdown',1,100,100);g.fire('pointermove',1,103,101);g.fire('pointerup',1,103,101);
  assert.equal(n.filter(e=>e[0]==='tap').length,1);
  g.fire('pointerdown',1,100,100);g.fire('pointermove',1,160,100);g.fire('pointerup',1,160,100);
  g.fire('pointerdown',1,100,100);g.fire('pointerdown',2,200,100,{isPrimary:false});g.fire('pointerup',2,200,100,{isPrimary:false});g.fire('pointerup',1,100,100);
  g.fire('pointerdown',1,100,100);g.fire('pointerup',1,100,100,{after:1200});
  assert.equal(n.filter(e=>e[0]==='tap').length,1);
});
test('a crooked pinch zooms without turning, and a clear twist turns without a jump',()=>{
  const [n,P]=log(),g=glass(P);
  g.fire('pointerdown',1,100,200);g.fire('pointerdown',2,200,200,{isPrimary:false});
  for(let i=1;i<=10;i++)g.fire('pointermove',2,200+i*8,200+i,{isPrimary:false});
  const pinches=()=>n.filter(e=>e[0]==='pinch').map(e=>e[1]);
  assert(pinches().every(e=>e.twist===0)&&pinches().every(e=>e.zoom<1));
  for(let i=1;i<=20;i++)g.fire('pointermove',2,280-i*2,210+i*6,{isPrimary:false});
  const turns=pinches().map(e=>e.twist).filter(Boolean);
  assert(turns.length>10&&turns.every(t=>t>0&&t<.08),turns.join());
});
test('Safari may not zoom the page instead of the map',()=>{
  const [n,P]=log(),g=glass(P);
  for(const type of ['gesturestart','gesturechange','gestureend']){const e={target:g.node,scale:1.5,rotation:0,clientX:50,clientY:50};g.page(type,e);assert(e.stopped,type)}
  assert(Math.abs(n.at(-1)[1].zoom-1/1.5)<1e-9);
});
