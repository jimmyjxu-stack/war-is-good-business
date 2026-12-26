'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
require('../engine.js');
require('../models.js');

const v=WG.Models.scenery();
// Sample the rendered mesh, since the painted height map stops at the valley edges.
function top(x,z,material){
  let y=-Infinity;
  for(let i=0;i<v.length;i+=48){
    if(v[i+10]!==material)continue;
    const dx=x-v[i], dz=z-v[i+2];
    const ax=v[i+16]-v[i], az=v[i+18]-v[i+2], bx=v[i+32]-v[i], bz=v[i+34]-v[i+2];
    const det=ax*bz-az*bx;
    if(Math.abs(det)<1e-8)continue;
    const a=(dx*bz-dz*bx)/det, b=(ax*dz-az*dx)/det;
    if(a>=0&&b>=0&&a+b<=1)y=Math.max(y,v[i+1]+a*(v[i+17]-v[i+1])+b*(v[i+33]-v[i+1]));
  }
  return y;
}

test('the river crosses both map edges and ends under rock with intact banks',()=>{
  const {HX,WATER_Y,riverZ}=WG.World;
  for(const side of [-1,1]){
    let tip=0;
    for(let i=0;i<v.length;i+=16)if(v[i+10]===10)tip=Math.max(tip,side*v[i]);
    assert(tip>HX+5);
    for(const offset of [-.5, .5, 3.5]){
      const x=side*(HX+offset), z=riverZ(x);
      assert.equal(top(x,z,10),WATER_Y);
      const floor=top(x,z,13);
      assert(Number.isFinite(floor)&&floor<WATER_Y&&top(x,z,18)<WATER_Y);
      for(const bank of [-1,1])assert(top(x,z+bank*4,13)>WATER_Y);
    }
    for(const dz of [-2,0,2])assert(top(side*tip,riverZ(side*tip)+dz,18)>WATER_Y);
  }
});

test('factory is behind all seven bays and both service lanes clear the canyon',()=>{
  const {SERVICE_X,HZ}=WG.World;
  for(let slot=-3;slot<=3;slot++){
    const x=slot*3.1;
    assert(top(x,32.5,0)<.4,'parking bay obstructed');
    assert(top(x,41,0)>3,'factory roof missing');
  }
  for(const offset of [-1.42,1.42]){
    // The asphalt is terrain paint at the junction and a road mesh past HZ.
    for(const z of [26,29,35,HZ-.1]){
      const [r,g,b]=WG.Models.colAt(SERVICE_X+offset,z);
      assert(Math.max(r,g,b)<.22,'unpainted junction');
    }
    for(const z of [HZ+.1,43,50,54,58,64,69,75,81,120,210]){
      const x=SERVICE_X+6*WG.smooth(53,79,z)+offset;
      const road=top(x,z,0),soil=top(x,z,13);
      assert(road>soil && road-soil<.09,'missing or buried road at '+z);
      assert(top(x,z,18)<road,'lane intersects cliff at '+z);
    }
  }
});
