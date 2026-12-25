/* Run with node roster-build.cjs after exporting the approved Forge GLBs. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const root=path.resolve(__dirname,'../forge'),load=createRequire(path.join(root,'package.json'));
const T=load('three'),{GLTFLoader}=load('three/addons/loaders/GLTFLoader.js');
const {MeshoptSimplifier:opt}=load('meshoptimizer');
const catalog=load('./catalog.json'),loader=new GLTFLoader();
const xyz=v=>[-v.z,v.y,v.x]; // Forge models face +X. Octant faces +Z.
const v3=()=>new T.Vector3();
function bone(id,name,person){
  if(person) {
    if(/^leg/.test(name))return 31;
    if(/^(shin|shoe)/.test(name))return 32;
    if(name==='rifle')return 34;
    if(name==='head'||name==='torso')return 33;
    if(/arm/.test(name))return 35;
    return 30;
  }
  if(name.startsWith('wheel_')&&id!=='airlift')return 36;
  if(name==='payload')return 37;
  if(id.endsWith('-ciws'))return {barrel:38,rotor_barrels:39,radar:40,turret:30}[name]||41;
  if(name==='recoil'||name==='barrel')return 42;
  if(name==='rotor_tail')return 43;
  if(name.startsWith('rotor_'))return 44;
  if(id==='swarm-carrier'&&name.startsWith('propeller_'))return 45;
  if(id==='swarm-carrier'&&name.startsWith('drone_'))return 46;
  if(id==='swarm')return 47;
  if(name==='gimbal'||name==='chin_turret')return 48;
  if(name==='armLeft'||name==='armRight')return 49;
  return 30;
}
// Weld positions inside a single rigid joint, keeping the anatomical joints
// independent. Decimation runs only at build time, never on entering a battle.
function decimate(geo,name,detail){
  const pos=geo.attributes.position,idx=geo.index.array;
  if(!detail)return idx;
  const goal=detail*(name==='rifle'?72:name==='torso'?118:name==='head'?90:35);
  const verts=[],first=[],map=new Map(),index=new Uint32Array(idx.length);
  for(let j=0;j<idx.length;j++){
    const i=idx[j],x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const key=Math.round(x*400)*16777216+Math.round(y*400)*4096+Math.round(z*400);
    let k=map.get(key);
    if(k===undefined){
      k=first.length;
      first.push(i);map.set(key,k);verts.push(x,y,z);
    }
    index[j]=k;
  }
  const [out]=opt.simplify(index,Float32Array.from(verts),3,Math.min(goal*3,index.length),.22,['Prune']);
  if(!out.length)throw Error('Empty joint '+name);
  return out.map(i=>first[i]);
}
function pack(scene,id,person,detail){
  const joints=[],indices=[],vertices=[];
  let count=0,marks=0;
  scene.traverse(m=>{
    if(!m.isMesh)return;
    const name=m.parent.name,geo=m.geometry,{position,normal,color}=geo.attributes;
    const joint=bone(id,name,person),tinted=!id.startsWith('truck-');
    const bind=name.startsWith('shoe')?scene.getObjectByName('shin'+name.slice(-1)):m;
    const pivot=xyz(bind.getWorldPosition(v3())).map(i=>Math.round(i*10000)/10000);
    const idx=decimate(geo,name,detail),used=new Map();
    const points=Buffer.alloc(position.count*12);
    const p=v3(),n=v3(),start=count;
    for(const i of idx) {
      if(used.has(i)){indices.push(used.get(i));continue;}
      const k=used.size*12;
      used.set(i,count);indices.push(count++);
      p.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
      n.fromBufferAttribute(normal,i).transformDirection(m.matrixWorld);
      points.writeInt16LE(Math.round(-p.z*2048),k);
      points.writeInt16LE(Math.round( p.y*2048),k+2);
      points.writeInt16LE(Math.round( p.x*2048),k+4);
      const d=1/(Math.abs(n.x)+Math.abs(n.y)+Math.abs(n.z)||1);
      const x=-n.z*d,y=n.y*d;
      points.writeInt8(Math.round((n.x>=0?x:(1-Math.abs(y))*(x<0?-1:1))*127),k+6);
      points.writeInt8(Math.round((n.x>=0?y:(1-Math.abs(x))*(y<0?-1:1))*127),k+7);
      let r=color.getX(i),g=color.getY(i),b=color.getZ(i);
      const red=r>.1&&r>g*4&&r>b*5,blue=b>.08&&b>r*3.5&&b>g*2;
      const helmet=name==='head'&&p.y>1.716, sleeve=/^arm[LR]$/.test(name)&&p.y>1.29&&p.y<1.52;
      const panel=tinted&&(red||blue||helmet||sleeve);
      const lamp=!panel&&r>.84&&g>.37&&b>.12;
      if(panel){
        marks++;
        r=g=b=helmet||sleeve?Math.min(1,.65+Math.max(r,g,b)*1.45):.98;
      }else if(!lamp){
        const boost=person?1.3:1.17;
        r*=boost;g*=boost;b*=boost;
      }
      points[k+8]=Math.round(255*Math.sqrt(Math.min(1,r)));
      points[k+9]=Math.round(255*Math.sqrt(Math.min(1,g)));
      points[k+10]=Math.round(255*Math.sqrt(Math.min(1,b)));
      points[k+11]=(panel?1:0)|(lamp?2:0)|((!person||joint===34)&&!panel?4:0);
    }
    vertices.push(points.subarray(0,used.size*12));
    joints.push([count-start,joint,...pivot]);
  });
  if(count>=65536)throw Error('Index overflow in '+id);
  const key=id+(detail===1?'-far':detail?'-mid':'');
  console.log(key,count,indices.length/3,marks);
  return {desc:[key,count,indices.length,person?768:16,joints],data:Buffer.concat([...vertices,Buffer.from(Uint16Array.from(indices).buffer)])};
}
(async()=>{
  await opt.ready;
  const out=[];
  for(const [id] of catalog){
    const file=fs.readFileSync(path.join(root,'lod',id+'.glb'));
    const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
    scene.updateMatrixWorld(true);
    const person=/-(rifle|powered|suit)$/.test(id);
    for(const detail of person?[0,3,1]:[0])out.push(pack(scene,id,person,detail));
  }
  const desc=Buffer.from(JSON.stringify(out.map(m=>m.desc))),len=Buffer.alloc(4);
  len.writeUInt32LE(desc.length);
  const binary=Buffer.concat([len,desc,Buffer.alloc(desc.length%2),...out.map(m=>m.data)]);
  fs.writeFileSync(path.join(__dirname,'roster.bin'),binary);
  console.log('Packed',out.length,'draw meshes into',binary.length,'bytes');
})().catch(e=>{console.error(e);process.exitCode=1;});
