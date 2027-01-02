'use strict';
// The public model pack: what it holds, its limits, its rights file, and how a private pack replaces a model.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(dir,f));
const bytes=read('pack.bin');
globalThis.packBytes=new Uint8Array(bytes);
for(const file of ['engine','borrowed','traffic','freight','sim','tech','shaders','models'])require('../'+file+'.js');
const TOWERS=['barracks','hive','bay'],TREES=['pine-a','pine-b','pine-c'];
const PROPS=['rock-snow','floodlight','sandbags','wire','container','crates','generator','watertower','fuel-truck'];
const KEYS=[...TOWERS,...TREES,...PROPS];
const headerOf=b=>b.subarray(4,4+b.readUInt32LE(0)).toString('utf8');
const header=JSON.parse(headerOf(bytes));
const bounds=v=>{
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(let i=0;i<v.length;i+=16)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],v[i+a]);hi[a]=Math.max(hi[a],v[i+a])}
  return {lo,hi};
};
const plot=id=>WG.DEFENSES.find(d=>d.id===id).tower;

test('every public model loads with finite corners, unit normals and its recorded bounds',()=>{
  assert.deepEqual(header.models.map(m=>m.key).sort(),[...KEYS].sort());
  assert.deepEqual(WG.Borrowed.keys().sort(),[...KEYS].sort());
  for(const {key,min,max} of header.models){
    assert.equal(WG.Borrowed.from(key),'public');
    const v=WG.Borrowed.mesh(key);
    assert(v.length&&v.length%48===0&&v.every(Number.isFinite),key);
    for(let i=0;i<v.length;i+=16){
      assert(Math.abs(Math.hypot(v[i+3],v[i+4],v[i+5])-1)<1e-4,key+' normal');
      for(let a=6;a<10;a++)assert(v[i+a]>=0&&v[i+a]<=1,key+' color');
      assert.equal(v[i+10],0,key+' stays on the fixed joint');
    }
    const {lo,hi}=bounds(v);
    for(let a=0;a<3;a++)assert(Math.abs(lo[a]-min[a])<.011&&Math.abs(hi[a]-max[a])<.011,key+' bounds');
  }
  assert.equal(WG.Borrowed.mesh('nothing'),null);
});
test('faces wind the way their normals point, because the game culls back faces',()=>{
  for(const key of KEYS){
    const v=WG.Borrowed.mesh(key);let good=0,all=0;
    for(let i=0;i<v.length;i+=48){
      const a=[0,1,2].map(k=>v[i+16+k]-v[i+k]),b=[0,1,2].map(k=>v[i+32+k]-v[i+k]);
      const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],area=Math.hypot(...c);
      const n=[0,1,2].map(k=>v[i+3+k]+v[i+19+k]+v[i+35+k]);
      all+=area;if(c[0]*n[0]+c[1]*n[1]+c[2]*n[2]>0)good+=area;
    }
    assert(good/all>.985,key+' '+good/all);
  }
});
test('painted marks face away from the surface they sit on',()=>{
  const cream=[0xf2,0xe8,0xcb].map(v=>v/255);
  for(const key of ['barracks','bay','container']){
    const v=WG.Borrowed.mesh(key),tris=[];
    for(let i=0;i<v.length;i+=48)tris.push([0,16,32].map(o=>[v[i+o],v[i+o+1],v[i+o+2]]));
    let marks=0;
    for(let i=0;i<v.length;i+=48){
      const c=[6,7,8].map(a=>v[i+a]**(1/2.2));
      if(c[0]<.68||Math.abs(c[1]/c[0]-cream[1]/cream[0])>.008||Math.abs(c[2]/c[0]-cream[2]/cream[0])>.008)continue;
      const t=tris[i/48],n=[3,4,5].map(a=>v[i+a]),from=[0,1,2].map(a=>(t[0][a]+t[1][a]+t[2][a])/3-n[a]*.002);
      marks++;
      // The nearest surface behind the mark is its wall, less than .15 away.
      assert(tris.some(([p,q,r])=>{
        const a=q.map((x,k)=>x-p[k]),b=r.map((x,k)=>x-p[k]),s=from.map((x,k)=>x-p[k]),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2];
        const d=n.map(x=>-x),h=cross(d,b),det=dot(a,h),u=dot(s,h)/det,g=cross(s,a),w=dot(d,g)/det,far=dot(b,g)/det;
        return Math.abs(det)>1e-9&&u>=0&&w>=0&&u+w<=1&&far>=0&&far<.15;
      }),key+' mark at '+from.map(x=>x.toFixed(2)));
    }
    assert(marks>=2,key+' has '+marks+' marks');
  }
});
test('the pack and every model stay inside their limits',()=>{
  assert(bytes.length<450000,bytes.length+' bytes');
  for(const {key,parts} of header.models){
    const triangles=parts.reduce((sum,p)=>sum+p[1],0)/3;
    assert(triangles<=(TOWERS.includes(key)?2500:900),key+' has '+triangles+' triangles');
  }
});
test('props stand on the ground and have a believable size',()=>{
  const size={floodlight:[6,7],sandbags:[.6,1],wire:[1,1.5],container:[2.4,2.8],crates:[1.5,2.2],generator:[1.8,2.4],watertower:[5.5,7],'fuel-truck':[2.8,3.6],'rock-snow':[1,2],'pine-a':[8,11],'pine-b':[8,11],'pine-c':[8,11]};
  for(const [key,[low,high]] of Object.entries(size)){
    const {lo,hi}=bounds(WG.Borrowed.mesh(key));
    assert(lo[1]<=.05&&lo[1]>=-.35,key+' base '+lo[1]);
    assert(hi[1]>=low&&hi[1]<=high,key+' height '+hi[1]);
    assert(Math.abs(lo[0]+hi[0])<1.2&&Math.abs(lo[2]+hi[2])<1.2,key+' is centered');
  }
});
test('each tower fits both of its plots, shows its owner, and hides its foundation',()=>{
  for(const id of TOWERS){
    const v=WG.Models.tower(id),{lo,hi}=bounds(v),{x,z}=plot(id);
    assert(v.every(Number.isFinite));
    assert(hi[1]>4&&hi[1]<10&&hi[0]-lo[0]<7&&hi[2]-lo[2]<7.5,id+' size');
    let paint=0;for(let i=9;i<v.length;i+=16)if(v[i]===1)paint++;
    assert(paint/3>=40,id+' team paint '+paint/3);
    for(const side of [-1,1]){
      const ground=WG.World.height(side*x,z);
      // The walls start at .5 or lower. Sample the slab: the ground stays between its foot and that line.
      for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
        const h=WG.World.height(side*x+a*1.25,z+b*1.25)-ground;
        assert(h>lo[1]&&h<.5,id+' ground '+h.toFixed(2)+' at '+a+','+b+' on side '+side);
      }
    }
  }
});
test('the public towers and props hold nothing from the private pack',()=>{
  const text=headerOf(bytes),whole=bytes.toString('latin1');
  assert.doesNotMatch(whole,/rookford|frontline|borrowed|hovercraft|landing-craft|air-cushion/i);
  assert.doesNotMatch(text,/tower-|bunker|ugv|xu design|havana|sierra/i);
  assert.deepEqual(Object.keys(header.models[0]).sort(),['key','max','min','parts']);
  assert.equal(header.models.some(m=>m.from||m.name),false);
});
test('the rights file covers every model, source and revision',()=>{
  const credits=read('PACK-CREDITS.md').toString(),build=read('pack-build.mjs').toString();
  for(const key of KEYS)assert(credits.includes('| `'+key+'` |'),key);
  for(const revision of Object.values(header.packs)){assert(credits.includes(revision));assert(build.includes(revision))}
  for(const [,file] of credits.matchAll(/\]\((licenses\/[^)]+)\)/g))assert(read(file).length>100,file);
  assert.match(read('licenses/CC0-1.0.txt').toString(),/CC0 1\.0 Universal/);
});
test('base dressing keeps clear of the road, the plots, the batteries, the helipad, the HQ and the fight lane',()=>{
  const {DRESSING}=WG.Models,{CASTLE_X,roadDist}=WG.World;
  for(const [key,X,z,turn] of DRESSING){
    assert(KEYS.includes(key),key);
    const {lo,hi}=bounds(WG.Borrowed.mesh(key)),c=Math.cos(turn),s=Math.sin(turn);
    for(let a=0;a<=4;a++)for(let b=0;b<=4;b++){
      const A=lo[0]+(hi[0]-lo[0])*a/4,B=lo[2]+(hi[2]-lo[2])*b/4,x=X+A*c+B*s,w=z-A*s+B*c,at=key+' at '+x.toFixed(1)+','+w.toFixed(1);
      for(const side of [-1,1])assert(roadDist(side*x,w)>3.2,at+' on the road');
      for(const id of TOWERS){const p=plot(id);assert(Math.hypot(x-p.x,w-p.z)>3.6,at+' on the plot of '+id)}
      assert(!(x<44&&w>-21&&w<15),at+' in the fight lane');
      assert(!(x>30&&x<39&&w>10&&w<16),at+' on a battery stand');
      assert(Math.hypot(x-52,w+15)>5.5,at+' on the helipad');
      assert(!(Math.abs(x-CASTLE_X)<7&&Math.abs(w)<10),at+' inside the HQ');
    }
  }
  const all=WG.Models.dressing();
  assert(all.every(Number.isFinite));
  // One mesh in world space, with both colors baked in, so the shader adds no team paint.
  let east=0,west=0;
  for(let i=0;i<all.length;i+=16){assert.equal(all[i+9],0);if(all[i]<0)east++;else west++}
  assert.equal(east,west);
  assert(all.length/48<20000,all.length/48+' triangles');
});

// A small pack in the older layout: 32-bit indices, no part materials and the old tower names.
function small(keys){
  const point=Buffer.alloc(36),chunks=[];
  [[0,0],[1,0],[0,1]].forEach(([x,y],i)=>{point.writeInt16LE(x*1024,i*12);point.writeInt16LE(y*1024,i*12+2);point.writeInt8(127,i*12+8);point.fill(128,i*12+9,i*12+12)});
  for(let i=0;i<keys.length;i++)chunks.push(point,Buffer.from(Uint32Array.of(0,1,2).buffer));
  const head=Buffer.from(JSON.stringify({models:keys.map(key=>({key,parts:[[3,3]]}))})),size=Buffer.alloc(4);
  size.writeUInt32LE(head.length);
  return Buffer.concat([size,head,Buffer.alloc((4-head.length%4)%4),...chunks]);
}
const loaded=(packBytes,borrowedBytes)=>{
  const warnings=[],box={TextDecoder,packBytes,borrowedBytes,console:{warn:text=>warnings.push(text)}};
  vm.runInNewContext(read('borrowed.js').toString(),box);
  return {pack:box.WG.Borrowed,warnings};
};
test('a private pack replaces matching models and adds its own, and the rest stay public',()=>{
  const {pack,warnings}=loaded(bytes,small(['tower-barracks','pine-a','extra']));
  assert.deepEqual(warnings,[]);
  for(const key of ['barracks','pine-a','extra']){assert.equal(pack.from(key),'private');assert.equal(pack.mesh(key,1).length,48)}
  assert.equal(pack.has('tower-barracks'),false);
  // Its models keep the old defaults: team as asked, and the plain material.
  const v=pack.mesh('barracks',1);
  assert.equal(v[9],1);assert(Math.abs(v[14]-.012)<1e-6&&Math.abs(v[15]-.22)<1e-6);
  for(const key of KEYS.filter(k=>k!=='barracks'&&k!=='pine-a')){assert.equal(pack.from(key),'public');assert(pack.mesh(key).length>48)}
});
test('a missing or damaged pack never breaks the other one',()=>{
  assert.equal(loaded(undefined,undefined).pack.keys().length,0);
  const spoiled=loaded(bytes,small(['tower-barracks']).subarray(0,-4));
  assert.equal(spoiled.warnings.length,1);
  assert.equal(spoiled.pack.from('barracks'),'public');assert.equal(spoiled.pack.keys().length,KEYS.length);
  const other=loaded(bytes.subarray(0,5000),small(['tower-hive']));
  assert.equal(other.warnings.length,1);assert.equal([...other.pack.keys()].join(),'hive');
});
test('a build embeds the public pack, and git treats packs as binary files',()=>{
  for(const file of ['build.cjs','gallery-build.cjs'])assert.match(read(file).toString(),/pack\('packBytes','pack\.bin'\)\+pack\('borrowedBytes','borrowed\.bin'\)/);
  assert.match(read('../.gitattributes').toString(),/^\*\.bin binary$/m);
  assert.match(read('../.gitignore').toString(),/^modern\/borrowed\.bin$/m);
});
