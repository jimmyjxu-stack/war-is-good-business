'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const file of ['engine','traffic','freight','sim','tech','shaders','models','roster','theaters','renderer'])require('../'+file+'.js');
const {World,Models,THEATERS,theater,smooth}=WG,{abs,hypot,sin,cos}=Math;
// Edge scenery is placed at true height, which needs the valley mesh once.
Models.scenery();

test('three looks, each with a name and a note',()=>{
  assert.deepEqual(THEATERS.map(t=>t.id),['river','night','winter']);
  for(const t of THEATERS){
    assert.deepEqual(Object.keys(t),['id','name','note','level','brief',...t.rules?['rules']:[]]);
    assert(t.brief.length<48&&Number.isInteger(t.level));
    assert(t.name.length>3&&t.note.length>10);
    assert.equal(theater(t.id).id,t.id);
  }
  // A campaign that names nothing, or something unknown, stays in the valley.
  for(const id of [undefined,null,'','atlantis','__proto__','constructor'])assert.equal(theater(id),theater('river'));
  assert.equal(new WG.Sim(1).theater,undefined);
  assert.equal(THEATERS[0].level,0);assert.equal(THEATERS[0].rules,undefined,'the first battlefield plays by the plain rules');
});
test('the daily operation visits every battlefield in turn',()=>{
  const days=[...Array(6).keys()].map(i=>WG.dailyTheater(new Date(Date.UTC(2027,1,26+i)).toISOString().slice(0,10)));
  assert.equal(new Set(days.slice(0,3)).size,3);assert.deepEqual(days.slice(0,3),days.slice(3));
  assert.equal(WG.dailyTheater('not a date'),'river');
});

// Copied from the renderer before looks existed (2.0.0-alpha.5).
const sky=[
  [0,[2.22,1.63,1.22],[.40,.48,.59],[.32,.26,.22],[.18,.15,.13]],
  [.25,[2.25,2.10,1.84],[.41,.52,.64],[.34,.29,.24],[.22,.21,.2]],
  [.52,[2.39,2.08,1.69],[.42,.5,.61],[.35,.29,.24],[.21,.19,.16]],
  [.7,[2.69,1.51,.82],[.39,.41,.53],[.35,.25,.19],[.19,.125,.095]],
  [.82,[.61,.77,1.04],[.21,.27,.38],[.13,.14,.17],[.06,.075,.105]],
  [.94,[.57,.70,.97],[.22,.27,.37],[.14,.15,.17],[.06,.07,.095]],
  [1,[2.22,1.63,1.22],[.40,.48,.59],[.32,.26,.22],[.18,.15,.13]],
];
test('the river valley keeps its light and adds nothing to the frame',()=>{
  const look=theater('river');
  assert.deepEqual(look.sky,sky);
  assert.deepEqual(look.glow,[1.8,1,.45]);
  assert.deepEqual(look.lamp,[.12,1.45]);
  for(const key of ['shader','tint','powder','map'])assert.equal(look[key],null,key);
  assert.deepEqual([look.flakes,look.beams,look.wet,look.groves,look.scatter],[0,false,true,true,{}]);
  const r=Object.assign(Object.create(WG.Renderer.prototype),{look,stage:null,parts:{},build(){throw Error('the river needs no extra programs')}});
  for(const id of ['river',undefined,'atlantis'])r.dress(id);
  assert.equal(r.stage,null);
  for(let i=0;i<=200;i++){
    const u=i/200*.9999,e=-.55-.75*cos(u*6.2832),n=.74+.25*sin(u*6.2832-.3),s=r.sky(u);
    assert.deepEqual(s.sun,WG.V.norm([sin(e)*cos(n),sin(n),cos(e)*cos(n)*.75]));
    assert.equal(s.night,smooth(.7,.82,u)*(1-smooth(.94,1,u)));
  }
});

// Resolve the #ifdef blocks the way the compiler does.
function resolve(code,...defined){
  const on=[true];
  return code.split('\n').filter(line=>{
    const m=/^#(ifdef|else|endif)\s*(\w*)/.exec(line.trim());
    if(!m)return on.every(Boolean);
    if(m[1]==='ifdef')on.push(defined.includes(m[2]));
    else if(m[1]==='else')on.push(!on.pop());
    else on.pop();
    return false;
  }).join('\n');
}
test('only the other looks carry extra shader code',()=>{
  const {meshVS,meshFS}=WG.Shaders,extra=/uMap|uGroves|vPart|#ifdef/;
  assert(!extra.test(resolve(meshVS)+resolve(meshFS)));
  for(const id of ['night','winter']){
    const look=theater(id);
    assert(resolve(meshFS,'LOOK',look.shader).includes('texture(uMap'),id);
    assert.notEqual(resolve(meshFS,'LOOK',look.shader),resolve(meshFS,'LOOK'));
    assert.equal(look.sky[0][0],0);assert.equal(look.sky.at(-1)[0],1);
    assert.deepEqual(look.sky[0].slice(1),look.sky.at(-1).slice(1),'dawn must meet dusk');
  }
});

const keys=['pine-a','pine-b','pine-c','rock-snow','floodlight'];
test('edge scenery leaves the road, both bases and the fight lane clear',()=>{
  const works=[...Object.values(Models.WORKS),Models.STALL],robots=[];
  for(const kind of ['rover','medic'])for(const side of [0,1])for(let t=0;t<60;t+=.25){
    const p=WG.airPose(kind,side,t);if(p)robots.push(p);
  }
  const towers=WG.DEFENSES.filter(d=>d.tower).map(d=>d.tower);
  assert.equal(towers.length,3);
  for(const {id} of THEATERS)for(const [key,list] of Object.entries(theater(id).scatter)){
    assert(keys.includes(key),key);
    for(const [x,z,h,yaw] of list){
      const at=id+' '+key+' '+[x,z],X=abs(x),mast=key==='floodlight',r=mast?.5:key==='rock-snow'?h:h*.22;
      assert([x,z,h,yaw].every(Number.isFinite)&&h>.5&&h<9&&X<70&&z>-45&&z<56,at);
      assert(Number.isFinite(Models.bed(x,z)[1]),at);
      assert(World.roadDist(x,z)>3.2+r,at+' is on the road');
      assert(hypot(X-30.7,z-20.8)>5.1+r,at+' is in a turning circle');
      assert(z<24||abs(x-World.SERVICE_X-6*smooth(53,79,z))>3+r,at+' is on the service road');
      assert(X>12+r||z<23.4||z>53,at+' is in the yard');
      assert(abs(X-World.CASTLE_X)>7.2+r||abs(z)>8.8+r,at+' is in an HQ');
      assert(hypot(X-37,z-17)>5+r&&hypot(X-52,z+15)>5.5+r,at+' is in a camp or on a pad');
      assert(X>World.GATE_X+r||z<World.ZMIN-2-r*.5||z>World.ZMAX+2+r,at+' is in the fight lane');
      assert(abs(z-World.riverZ(x))>3.2||X>62,at+' is in the river');
      for(const t of towers)assert(hypot(X-t.x,z-t.z)>2.4+r,at+' is on a tower site');
      for(const w of works)assert(hypot(x-w.x,z-w.z)>1.8+r,at+' is in a workshop');
      if(mast)for(const p of robots)assert(hypot(p.x-x,p.z-z)>1,at+' blocks a robot');
      // The overview camera looks down at 49 degrees, so a crown hides the
      // ground north of it. Masts are a hand wide and stand on the far verge.
      if(!mast)for(let s=0;s<h*.88;s+=.4){
        const Z=z-s;
        assert(World.roadDist(x,Z)>2.9,at+' hides the road');
        assert(abs(X-World.CASTLE_X)>7.1||abs(Z)>8.7,at+' hides an HQ');
        assert(X>World.GATE_X||Z>World.ZMAX||Z<World.ZMIN,at+' hides the fighting');
      }
    }
  }
});

test('ground maps follow the real road and lamps',()=>{
  const read=(id,x,z)=>{
    const {width,height}=theater(id).map,i=Math.floor((x/World.HX*.5+.5)*width),j=Math.floor((z/World.HZ*.5+.5)*height);
    return maps[id].subarray((j*width+i)*4,(j*width+i)*4+4);
  };
  const maps={};
  for(const id of ['night','winter']){const {width,height,draw}=theater(id).map;maps[id]=draw(width,height);assert.equal(maps[id].length,width*height*4)}
  for(const side of [0,1]){
    const dir=side?1:-1;
    for(const t of [.3,.5,.7]){
      const p=World.road(side,t);
      assert(read('winter',p.x,p.z)[2]>240,'snow on the road');
      assert(read('night',p.x,p.z)[0]>60,'dark road');
    }
    assert(read('night',dir*World.GATE_X,0)[0]>120,'dark gate');
    assert(read('winter',dir*20,.29)[1]>150,'no tank tracks');
    for(const z of [-14,8])assert(read('winter',dir*20,z)[2]<10&&read('night',dir*20,z)[0]<25,'the open field stays plain');
  }
});
