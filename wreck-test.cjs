const fs=require('fs'),assert=require('node:assert/strict');
for(const m of ['engine','sim','tech','traffic','roster'])require('./modern/'+m+'.js');
globalThis.rosterBytes=fs.readFileSync(__dirname+'/modern/roster.bin');
let traffic=[];
for(let side=0;side<2;side++)for(let d=0;d<WG.TRAFFIC.routeLength;d+=.1){
 const p=WG.truckPose({state:'out',side,trip:{before:d,at:d,started:true,side}},1);
 traffic.push({x:p.x,z:p.z,r:2.45});
}
for(let kind of ['medic','rover'])for(let side=0;side<2;side++)for(let t=0;t<12;t+=.02){
  const p=WG.airPose(kind,side,t);
  traffic.push({x:p.x,z:p.z,r:1.43});
}
console.time('constructor');
let roster=new WG.Roster((verts,n,index)=>({verts,n,index,push(){},upload(){}}));
console.timeEnd('constructor');
assert.equal(roster.wrecks.length,4);
for(let w of roster.wrecks){
 let p=w.model.verts,indices=w.model.index;
 assert(p.every(Number.isFinite));assert(indices.every(i=>i<p.length/16));
 let ymin=Infinity,ymax=-Infinity,r2=0;
 let nearest=Infinity,massive=Infinity;
 const bodies=traffic.filter(t=>Math.hypot(t.x-w.X,t.z-w.Z)<9);
 for(let j=0;j<p.length;j+=16){
   const x=w.X+p[j],z=w.Z+p[j+2],y=p[j+1]-WG.World.height(x,z);
   assert(Math.abs(Math.hypot(p[j+3],p[j+4],p[j+5])-1)<1e-5)
   if(p[j+10]===13)continue;
   ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);r2=Math.max(r2,Math.hypot(p[j],p[j+2]));
   if(y>-.01)for(let t of bodies){
    const d=Math.hypot(t.x-x,t.z-z)-t.r;
    if(d<nearest&&d<.05)console.log("close",j/16,x,y,z,t);nearest=Math.min(d,nearest);if(y>.19)massive=Math.min(massive,d)
   }
 }
 assert(nearest>0,'wreck overlaps the vehicle route');
 console.log(w.X,w.Z,'radius',r2.toFixed(3),'Y min',ymin.toFixed(3),'Y max',ymax.toFixed(3),'nearest swept traffic gap',nearest.toFixed(3),'hull gap',massive.toFixed(3));
}
