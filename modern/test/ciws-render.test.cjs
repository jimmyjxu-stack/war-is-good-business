'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
for(const file of ['engine','sim','tech','traffic','roster','models'])require('../'+file+'.js');
globalThis.rosterBytes=fs.readFileSync(__dirname+'/../roster.bin');
const mesh=v=>({v,count:0,clear(){this.count=0},push(...data){this.data=data;this.count++},upload(){}});
const rotate=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

// Find the center of the physical barrel cluster at its forwardmost face.
// Use the packed joint and the actual instance pose, independent of ciwsAim.
function barrelTip({v,data}){
  const [X,Y,Z,yaw,spin,,recoil,,,,,,scale,pitch]=data;
  let end=-Infinity;
  const vertices=[];
  for(let i=0;i<v.length;i+=16){
    if(v[i+10]!==39)continue;
    const hy=v[i+12],hz=v[i+13];
    let [y,z]=rotate(v[i+1]-hy,v[i+2]-hz,.281),x=v[i];
    end=Math.max(end,z);
    const depth=z;
    [x,y]=rotate(x,y,spin);
    [y,z]=rotate(y,z-recoil,-pitch);
    [x,z]=rotate(x,z+hz,-yaw);
    vertices.push({depth,x:X+x*scale,y:Y+(y+hy)*scale,z:Z+z*scale});
  }
  const lip=vertices.filter(p=>end-p.depth<.001);
  assert(lip.length>10);
  const avg=k=>lip.reduce((a,b)=>a+b[k],0)/lip.length;
  return {x:avg('x'),y:avg('y'),z:avg('z')};
}

test('CIWS tracer origin stays centered on both rotating muzzles during recoil',()=>{
  const r=new WG.Roster(mesh),s=new WG.Sim(86);
  s.phase='war';
  for(const k of s.k)s.fitDefense(k,'ciws');
  for(const {i,ciws:g} of s.k){
    const gun=r.models[i?'west-ciws':'east-ciws'];
    for(const dist of [15,45,110])for(const [dx,dy,dz] of [[35,6,-8],[5,16,1],[12,-3,-6]]){
      const target={x:g.x+(i?-dx:dx),y:g.y+dy,z:g.z+dz};
      Object.assign(g,WG.ciwsAim(g,target));
      for(const fire of [0,.05,.21,.6]){
        g.fire=fire;
        r.fill(s,s.time,.016,1,{dist});
        assert.equal(gun.count,1);
        const origin=WG.ciwsMuzzle(g),range=distance(target,origin);
        assert(distance(barrelTip(gun),origin)<.001,'barrel cluster and muzzle differ');
        const yaw=gun.data[3],pitch=gun.data[13];
        assert(distance(target,{
          x:origin.x+range*Math.sin(yaw)*Math.cos(pitch),
          y:origin.y+range*Math.sin(pitch),
          z:origin.z+range*Math.cos(yaw)*Math.cos(pitch)
        })<1e-6,'bore not pointed at target');
      }
    }
  }
});
