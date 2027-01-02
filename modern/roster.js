// Decode the Forge roster once into Octant's standard vertex + instance streams.
// All meshes use the same shader, coordinate system and depth pass as the map.
(function(WG){
  'use strict';
  const {sin,cos,atan2,PI,abs,max,min}=Math;
  const halfPi=PI/2, height=WG.World.height, mix=(a,b,t)=>a+(b-a)*t;
  // The last entry is the company's own truck paint. See setPaint.
  const colors=[[1,.0331,.0252],[.0081,.198,1],[1,1,1],[.21,.205,.18],[1,.41,.033],[1,1,1]],PAINT=5;
  WG.setPaint=tint=>{colors[PAINT]=tint||colors[2]};
  const trucks=['truck-logistics','truck-weapons','truck-protection','truck-firepower'];
  const prefixes=['east-','west-'];
  const airSize={ac130:.657,carrier:.59,quad:.419,jet:.52,gunship:.55,medevac:.53,airlift:.39,rover:.66,medic:.89};
  const carrierScale=.61,carrierYaw=side=>side?-2.06:2.06;
  const isDrone=p=>p.drone===true||p.tier===7||p.tier===8;

  // The catalogue depicts several aircraft together. Keep one airframe
  // from each formation, and physically remove all of them from the launcher.
  // The vehicle cannot render a drone unless a flight exists in the simulation.
  function airframe(mesh,verts,indices,from,to,origin){
    const points=verts.slice(from*16,to*16);
    const faces=indices.filter(i=>i>=from&&i<to).map(i=>i-from);
    for(let j=0;j<points.length;j+=16)for(let a=0;a<3;a++){
      points[j+a]-=origin[a];
      points[j+11+a]-=origin[a];
    }
    return mesh(points,128,faces);
  }

  function loadMeshes(bytes,mesh,wrecks){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const n=view.getUint32(0,true),models=Object.create(null);
    const desc=JSON.parse(new TextDecoder().decode(bytes.subarray(4,n+4)));
    let cursor=4+n+(n&1);
    for(const [id,count,indexCount,capacity,joints] of desc){
      const verts=new Float32Array(count*16);
      if(id.endsWith('-ciws')){
        // Spin about the bore, then elevate the entire assembly about
        // the common hinge. The rotor's own pivot is partway up the tube.
        const rotor=joints.find(j=>j[1]===39);
        rotor[3]=WG.ciwsMount.y;
        rotor[4]=WG.ciwsMount.z;
      }
      let j=0;
      for(const [size,bone,px,py,pz] of joints)for(let i=0;i<size;i++){
        verts[j++]=view.getInt16(cursor,true)/2048;
        verts[j++]=view.getInt16(cursor+2,true)/2048;
        verts[j++]=view.getInt16(cursor+4,true)/2048;
        // Decode octahedrally packed normals.
        let x=view.getInt8(cursor+6)/127,y=view.getInt8(cursor+7)/127;
        const z=1-abs(x)-abs(y);
        if(z<0){x+=x>=0?z:-z;y+=y>=0?z:-z;}
        const scale=1/Math.sqrt(x*x+y*y+z*z);
        verts[j++]=x*scale;verts[j++]=y*scale;verts[j++]=z*scale;
        verts[j++]=(bytes[cursor+8]/255)**2;
        verts[j++]=(bytes[cursor+9]/255)**2;
        verts[j++]=(bytes[cursor+10]/255)**2;
        const flags=bytes[cursor+11];
        // Painted cab panels take the company color. Wheels, glass and cargo don't.
        const r=bytes[cursor+8],b=bytes[cursor+10]/(r||1);
        verts[j++]=flags&1||+(bone===30&&r>=84&&b>.5&&b<.74&&trucks.includes(id));
        verts[j++]=bone;verts[j++]=px;verts[j++]=py;verts[j++]=pz;
        verts[j++]=(flags&1) ? .15 : (flags&2) ? .56 : .024;
        verts[j++]=(flags&4) ? .24 : .055;
        cursor+=12;
      }
      const indices=new Uint16Array(bytes.buffer,bytes.byteOffset+cursor,indexCount);
      cursor+=indexCount*2;
      if(id==='swarm-carrier'){
        const first=joints.findIndex(g=>g[1]===45);
        const start=joints.slice(0,first).reduce((n,g)=>n+g[0],0);
        const group=joints[first+1],end=start+joints[first][0]+group[0];
        models.propDrone=airframe(mesh,verts,indices,start,end,group.slice(2));
        const total=joints.reduce((n,g)=>n+((g[1]===45||g[1]===46)?g[0]:0),0);
        const body=indices.filter(i=>i<start||i>=start+total).map(i=>i<start?i:i-total);
        verts.copyWithin(start*16,(start+total)*16);
        models[id]=mesh(verts.subarray(0,(count-total)*16),capacity,body);
        continue;
      }
      if(id==='swarm'){
        const [size,,x,y,z]=joints[0];
        models[id]=airframe(mesh,verts,indices,0,size,[x,y+.17,z]);
        continue;
      }
      if(id==='drone'){
        models[id]=airframe(mesh,verts,indices,0,count,[0,.53,0]);
        continue;
      }
      if(id==='east-tank'||id==='west-tank'){
        for(const site of id==='east-tank'?[0,3]:[1,2])wrecks.push(burnOut(mesh,verts,indices,site));
        // Preserve the original bind transforms for the static wrecks. Split
        // only the live tank's turret and elevating cannon into moving joints.
        for(let i=0;i<verts.length;i+=16){
          if(verts[i+10]===42)verts[i+10]=51;
          else if(verts[i+13]<-.2)verts[i+10]=50;
        }
      }
      models[id]=mesh(verts,capacity,indices);
    }
    if(cursor!==bytes.byteLength)throw Error('Invalid roster buffer length');
    return models;
  }

  // World-space tube openings of the three ground batteries. The simulation
  // releases each shell here, so the trail starts at the visible barrel.
  // The mortar pit, howitzer, mobile rocket rack and drone truck now
  // occupy separate positions around the same destructible supply camp.
  WG.batteryPose=function(tier,side){
    const camp=WG.World.CAMP[side];
    return {x:camp.x+(side?-1:1)*(tier<5?.8:tier<7?6:0),
      z:camp.z-(tier<6?6.5:tier===6?1.5:0)};
  };
  WG.tubePose=function(tier,side,tx,tz){
    const camp=WG.batteryPose(tier,side),yaw=atan2(tx-camp.x,tz-camp.z);
    const reach=tier<5?1.37:tier===5?3.6:-.12;
    return {x:camp.x+reach*sin(yaw),z:camp.z+reach*cos(yaw),
      y:height(camp.x,camp.z)+(tier<5?2.11:tier===5?2.62:2.96),yaw};
  };

  // Pick six real cells in the staggered rack. All values up to the final
  // world transform are measured in the carrier's model-space coordinates.
  WG.dronePort=function(side,index=0){
    const cell=index%6,camp=WG.World.CAMP[side],yaw=carrierYaw(side),pitch=.216;
    const row=cell<3 ? .671 : .296,across=(cell%3-1)*.68+(cell<3?0:.068);
    const ahead=(-2.6178+1.563*cos(pitch)-row*sin(pitch))*carrierScale;
    const up=(2.2338+1.563*sin(pitch)+row*cos(pitch))*carrierScale;
    return {
      x:camp.x+ahead*sin(yaw)+across*carrierScale*cos(yaw),
      y:height(camp.x,camp.z)+up,
      z:camp.z+ahead*cos(yaw)-across*carrierScale*sin(yaw),
      yaw,pitch
    };
  };

  // Tank aiming uses the same suspension and two pivots as the animated
  // model. World heading and elevation are independent of the sloped ground.
  const tankScale=.655,ring=-.291,hingeY=2.244,hingeReach=2.016;
  function chassis(side,x,z){
    const dir=side?-1:1;
    const front=height(x+dir*1.83,z),rear=height(x-dir*1.83,z);
    const pitch=atan2(front-rear,3.66),s=sin(pitch),c=cos(pitch);
    const y=(front+rear+2*height(x,z))*.25;
    // Inverse and forward rotations for a hull facing along the X axis.
    const local=(X,Y,Z)=>[-dir*Z,c*Y-s*dir*X,s*Y+c*dir*X];
    const world=(X,Y,Z)=>[dir*(c*Z-s*Y),s*Z+c*Y,-dir*X];
    return {x,y,z,dir,pitch,local,world};
  }
  WG.tankAim=function(side,ram,tx,ty,tz){
    const b=chassis(side,ram.x,ram.z);
    const [x,y,z]=b.local(tx-b.x,ty-b.y,tz-b.z);
    const az=atan2(x,z-ring*tankScale);
    const range=Math.hypot(x,z-ring*tankScale)-hingeReach*tankScale;
    const el=atan2(y-hingeY*tankScale,max(.01,range));
    const [dx,dy,dz]=b.world(sin(az)*cos(el),sin(el),cos(az)*cos(el));
    return {yaw:atan2(dx,dz),pitch:atan2(dy,Math.hypot(dx,dz))};
  };
  function turret(side,ram,alpha=1,lag=0){
    const b=chassis(side,mix(ram.px??ram.x,ram.x,alpha),ram.z);
    let yaw=ram.yaw??b.dir*halfPi,pitch=ram.pitch??.028;
    if(ram.pyaw!=null){
      const delta=yaw-ram.pyaw;
      yaw=ram.pyaw+alpha*atan2(sin(delta),cos(delta));
    }
    pitch=mix(ram.ppitch??pitch,pitch,alpha);
    const [dx,dy,dz]=b.local(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
    b.az=atan2(dx,dz);
    b.el=atan2(dy,Math.hypot(dx,dz));
    const age=max(0,(ram.fire??ram.hit??9)-lag);
    b.recoil=WG.smooth(0,.057,age)*(1-WG.smooth(.065,.32,age));
    return b;
  }
  WG.tankMuzzle=function(side,ram){
    const b=turret(side,ram);
    const length=(side?4.726:4.419)-b.recoil*.47;
    const reach=hingeReach+length*cos(b.el);
    const [dx,dy,dz]=b.world(sin(b.az)*reach,hingeY+length*sin(b.el),ring+cos(b.az)*reach);
    return {x:b.x+dx*tankScale,y:b.y+dy*tankScale,z:b.z+dz*tankScale};
  };

  // The simulation calls the same path function when it releases a payload.
  // Velocities are analytic so the nose follows the path even when paused.
  WG.airPose=function(kind,side,time){
    const dir=side?-1:1;
    let a,cx,cz,rx,rz,y,bank=0,pitch=0;
    switch(kind){
      case 'jet':
        a=time*.89+side*PI;cx=-5;cz=-3;rx=42;rz=17;
        y=15.9+side*2.9+.9*cos(a);bank=-dir*(.19+.52*abs(sin(a)));pitch=-.067*sin(a);
        break;
      case 'ac130':
        // Both racetracks turn toward the side guns. Opposing aircraft
        // start half an orbit apart and fly at different heights.
        a=time*.57+side*PI;
        return {x:25*sin(a),y:19.2+side*3.4+.42*cos(a),z:-3+16*cos(a),
          yaw:atan2(25*cos(a),-16*sin(a)),bank:-.31-.178*abs(sin(a)),pitch:-.019*sin(a)};
      case 'carrier':
        a=time*.48+side*PI;cx=-12;cz=-5;rx=20;rz=12;
        y=13.55+side*1.37+.28*cos(2*a);bank=-dir*(.085+.149*abs(sin(a)));pitch=-.079;
        break;
      case 'quad':
        a=time*.72+side*1.5;cx=-5;cz=-3;rx=23;rz=10;
        y=9.7+side*1.52+.58*cos(2*a);bank=-dir*(.09+.355*abs(sin(a)));pitch=-.171+.084*sin(2*a);
        break;
      case 'gunship':
        a=time*.43+side*1.98;cx=-20;cz=-4;rx=14;rz=13;
        y=8.33+.39*sin(a*2.3);bank=-.15*dir;pitch=-.085+.045*cos(a*2.);
        break;
      case 'airlift':
      case 'medevac':
        a=time*.42+side;cx=-28;cz=-13;rx=12;rz=5;
        y=11.77+.32*sin(a);bank=-dir*(.065+.09*abs(sin(a)));pitch=-.058;
        break;
      case 'rover':
      case 'medic':{
        // Two separate circuits in the safe strip between combat and the road.
        // Keep the outer loop short of the truck unloading area.
        const medic=kind==='medic';
        a=time*.55+side;
        rx=medic?6.7:5.8;
        const x=-dir*((medic?24.4:18.3)+rx*cos(a)),z=(medic?15:18.3)+.75*sin(a);
        return {x,y:height(x,z),z,yaw:atan2(dir*rx*sin(a),.75*cos(a)),pitch,bank};
      }
      default:return null;
    }
    return {x:dir*(cx+rx*sin(a)),y,z:cz+rz*cos(a),yaw:atan2(dir*rx*cos(a),-rz*sin(a)),pitch,bank};
  };

  // Apply the exact local pitch, bank, scale and heading used in the
  // roster vertex shader to the barrel lip or the belly release point.
  WG.airMuzzle=function({kind,x,y,z,pitch=0,bank=0,yaw=0},pod=0){
    let [dx,dy,dz]=kind==='ac130'?[2.64,-.48,1.35]:
      kind==='quad'?(pod?[1.58*pod,-.074,3.969]:[0,-.788,5.62]):[0,-1.12,-.42];
    [dy,dz]=[dy*cos(pitch)+dz*sin(pitch),dz*cos(pitch)-dy*sin(pitch)];
    [dx,dy]=[dx*cos(bank)-dy*sin(bank),dy*cos(bank)+dx*sin(bank)];
    const k=airSize[kind];
    return {x:x+k*(dx*cos(yaw)+dz*sin(yaw)),y:y+k*dy,z:z+k*(dz*cos(yaw)-dx*sin(yaw)),yaw};
  };

  // Use the same trajectory for the mesh, smoke trail and impact. Sample
  // the flight path at the instant of the hit, even if the air wing's clock
  // stops or another aircraft takes its place while this one is falling.
  WG.crashPose=function(w,age=w.age,hitDelay=0){
    const duration=max(.001,w.duration??1.1);
    // A lethal SAM reserves the kill on launch. Keep the plane coasting
    // until contact, preserving its horizontal path and crash deadline.
    const along=max(0,min(1,age/duration)),t=along*duration;
    const fall=max(.001,duration-hitDelay),u=max(0,(t-hitDelay)/fall),u2=u*u;
    const flight=w.flight??0, jet=w.kind==='jet'||w.kind==='ac130'||w.kind==='carrier';
    const a=WG.airPose(w.kind,w.side,flight-.01),b=WG.airPose(w.kind,w.side,flight+.01);
    const speed=50*Math.hypot(b.x-a.x,b.z-a.z),climb=50*(b.y-a.y);
    const variation=.5+.5*sin(7.43*(w.uid??0)+w.side*2.9);
    const roll=w.bank||0,tilt=w.pitch||0;
    const sign=jet&&abs(roll)>.1?Math.sign(roll):variation>.5?1:-1;
    // Drag reduces forward speed. A lost wing produces a curving dive,
    // while a helicopter spins independently of its residual forward drift.
    const s=sin(w.yaw),c=cos(w.yaw),drag=jet?.28:.41;
    const range=speed*duration,slip=-sign*(jet?.08*range:.68+.44*variation);
    const run=range*along*(1-drag*along);
    const x=w.x+s*run+c*slip*along*along,z=w.z+c*run-s*slip*along*along;
    const groundY=height(w.x+s*range*(1-drag)+c*slip,w.z+c*range*(1-drag)-s*slip);
    const y=mix(w.y,groundY,u2*(.65+.35*u))+climb*t*(1-along);
    const spin=u*(.37+.63*u);
    if(jet){
      const yaw=w.yaw+atan2(2*slip*along,range*(1-2*drag*along));
      const dive=atan2((w.y-groundY)*u*(1.3+1.05*u),speed*fall*(1-2*drag*along));
      return {x,y,z,yaw,pitch:tilt*(1-u)-dive,bank:roll+sign*(3.9+1.68*variation)*spin};
    }
    return {x,y,z,yaw:w.yaw+sign*(3.7+2.1*variation)*spin,
      pitch:tilt-.68*u2+.16*sin(u*8)*u,bank:roll+sign*(1.26+.46*variation)*u+.11*sin(13*u)*u};
  };

  // Positive depth in the camera frustum, negative outside. The guard band
  // retains silhouettes and nearby shadows past all four edges of the screen.
  function visibleDepth(cam,x,y,z,r){
    const m=cam?.vp;
    if(!m)return cam?.dist||104;
    const d=m[3]*x+m[7]*y+m[11]*z+m[15];
    if(d< -r||abs(m[0]*x+m[4]*y+m[8]*z+m[12])>d+4*r||
       abs(m[1]*x+m[5]*y+m[9]*z+m[13])>d+4*r)return -1;
    return max(.01,d);
  }
  function unit(model,side,x,y,z,yaw,scale,phase=0,motion=0,kick=0,param=0,pitch=0,bank=0,flash=0,fall=0){
    const c=colors[side];
    model.push(x,y,z,yaw,phase,motion,kick,fall,c[0],c[1],c[2],flash,scale,param,pitch,bank);
  }
  // The disposable tube and its shoulder point are shared by both mirrored
  // stances. The mount rotates in the same local frame as the soldier's arms.
  const mount=[.288,1.635,.048],tip=1.03;
  const bodySize=s=>1.087*(s.size??1)*min(1,.3+(s.born??1)*3.2);
  const gait=(s,phase)=>.048*abs(sin(phase))*(s.mv||0);
  function tubeAngle(s,elapsed){
    return (s.atPitch||0)+.045*sin(PI*min(1,elapsed/.23));
  }
  WG.shoulderAim=function(s,tx,ty,tz){
    const dx=tx-s.x,dz=tz-s.z,range=Math.hypot(dx,dz),size=bodySize(s);
    const cross=(s.s?1:-1)*mount[0]*size;
    const y=height(s.x,s.z)+gait(s,s.ph||0)+size*mount[1];
    const run=Math.sqrt(Math.max(.01,range*range-cross*cross))-mount[2]*size;
    return {yaw:atan2(dx,dz)-Math.asin(cross/Math.max(1,range)),pitch:atan2(ty-y,run)};
  };
  WG.atMuzzle=function(s){
    const pitch=tubeAngle(s,s.atFlash??99);
    const size=bodySize(s),localX=(s.s?1:-1)*mount[0],localZ=mount[2]+tip*cos(pitch);
    const a=s.yaw??(s.s?-halfPi:halfPi);
    return {x:s.x+size*(cos(a)*localX+sin(a)*localZ),
      y:height(s.x,s.z)+(s.y||0)+gait(s,s.ph||0)+size*(mount[1]+tip*sin(pitch)),
      z:s.z+size*(cos(a)*localZ-sin(a)*localX)};
  };
  // New weapon sockets use the same local +Z and Y-up convention as the
  // roster. The muzzle is sampled at trigger time, before recoil starts.
  WG.rifleMuzzle=function(s){
    const suit=s.exo>=7,side=s.s?1:-1,a=s.yaw??-side*halfPi;
    const size=bodySize(s),right=side*(suit?.056:.064);
    const forward=.56+((suit?1.02:.958)-.56)*1.14;
    return {x:s.x+size*(cos(a)*right+sin(a)*forward),
      y:height(s.x,s.z)+(s.y||0)+gait(s,s.ph||0)+size*(suit?1.213:1.231),
      z:s.z+size*(cos(a)*forward-sin(a)*right)};
  };
  WG.mechScale=tier=>tier>=16?1.18:tier>=14?1.075:tier===13?.811:tier===11?.996:1.03;
  WG.mechReach=tier=>tier===16?2.15:tier===14?2.97:tier===13?1.62:tier===11?1.457:1.46;
  WG.mechPivot=tier=>WG.mechScale(tier)*(tier===11?1.231:tier===12?1.54:tier===13?2.253:tier===16?1.47:1.86);
  WG.mechTop=tier=>WG.mechScale(tier)*(tier===11?2.169:tier===12?1.954:tier===16?2.79:3.9);
  WG.escortBore=.255;
  WG.siegePod={x:-.976,y:3.46,z:.769};
  const stride=tier=>tier===12?1.36:2.16;
  const recoil=(age,tier)=>(tier===16?.111:.081)*WG.smooth(0,.024,age)*(1-WG.smooth(.025,.1,age));
  const rise=(phase,mv,tier)=>(tier===11||tier===16?0:tier===12?.048:.082)*mv*sin(phase*2*PI)**2;
  WG.mechRocketMuzzle=function(m){
    const a=m.yaw,size=WG.mechScale(m.tier),pod=WG.siegePod;
    const bob=rise((m.walk||0)/(size*stride(m.tier)),m.mv||0,m.tier);
    return {x:m.x+size*(cos(a)*pod.x+sin(a)*pod.z),
      y:height(m.x,m.z)+size*(bob+pod.y),
      z:m.z+size*(cos(a)*pod.z-sin(a)*pod.x)};
  };
  WG.mechMuzzle=function(m,barrel=0){
    const a=m.yaw,p=m.pitch||0,size=WG.mechScale(m.tier);
    const cross=barrel*WG.escortBore;
    const reach=WG.mechReach(m.tier)-recoil(m.atk??99,m.tier);
    const bob=rise((m.walk||0)/(size*stride(m.tier)),m.mv||0,m.tier);
    return {x:m.x+size*(reach*cos(p)*sin(a)+cross*cos(a)),
      y:height(m.x,m.z)+WG.mechPivot(m.tier)+size*(bob+reach*sin(p)),
      z:m.z+size*(reach*cos(p)*cos(a)-cross*sin(a))};
  };
  // Solve the two equal-length links per leg once per frame. On the
  // ground stroke the foot travels back exactly as far as the hull moves.
  WG.mechPose=function(m,alpha=1,offline=false){
    const x=mix(m.px??m.x,m.x,alpha),z=mix(m.pz??m.z,m.z,alpha),y=height(x,z);
    const yaw=m.yaw,size=WG.mechScale(m.tier),mv=m.mv||0,lag=WG.TUNE.STEP*(1-alpha);
    const kick=-recoil(max(0,(m.atk??99)-lag),m.tier),flash=offline?-.86:max(0,.54-(m.hurt??99)*3);
    if(m.tier===16){
      // The hull follows the tank lane independently of turret traverse.
      // Three panel lamps on the radar housing show the remaining bursts.
      const dir=m.s?-1:1,body=dir*halfPi,spin=dir*x/(.314*size);
      return [x,y,z,body,spin,yaw-body,0,kick,...colors[m.s],flash,size,m.ammo??3,0,m.pitch||0];
    }
    if(m.tier===11){
      // The chassis is lane-aligned. Signed travel also rolls the wheels
      // backward on a recall. Sample the grade at front and rear axles.
      const dir=m.s?-1:1,body=dir*halfPi;
      const spin=dir*x/(.334*size),tilt=dir*(height(x,z-.693*size)-height(x,z+.693*size))/(2*size);
      const axle=d=>(height(x+dir*d*.711*size,z)-y)/size;
      return [x,y,z,body,spin,yaw-body,tilt,kick,...colors[m.s],flash,size,axle(1),axle(-1),m.pitch||0];
    }
    const dog=m.tier===12,stroke=stride(m.tier);
    const width=dog?.403:m.tier===13?.323:.46,offset=dog?.688:0;
    const cycle=((m.walk||0)-Math.hypot(m.x-x,m.z-z))/(size*stroke);
    const bob=rise(cycle,mv,m.tier),a=sin(yaw),b=cos(yaw);
    const soil=(d,z0)=>height(x+size*(z0*a+d*width*b),z+size*(z0*b-d*width*a));
    function leg(d){
      const f=cycle+(d>0?.5:0),u=f-Math.floor(f),swing=u>.5;
      const dz=mv*stroke*(swing?.5*WG.smooth(.5,1,u)-.25:.25-u);
      const lift=swing?(dog?.219:.362)*mv*sin(2*PI*(u-.5))**2:0;
      // Diagonal trot pairs share one solution on the average local grade.
      const ground=offset?(soil(d,dz+offset)+soil(-d,dz-offset))*.5:soil(d,dz);
      const drop=(dog?.906:1.32)+bob-lift-(ground-y)/size;
      const theta=atan2(dz+(offset?0:.09),drop),bend=Math.acos(min(1,Math.hypot(dz+(offset?0:.09),drop)/(dog?1.124:1.68)));
      return [theta+bend,theta-bend];
    }
    const [l0,l1]=leg(-1),[r0,r1]=leg(1);
    return [x,y,z,yaw,l0,r0,bob,kick,...colors[m.s],flash,size,l1,r1,m.pitch||0];
  };
  function shoulderTube(mesh,detail){
    const verts=[],indices=[],facets=detail?12:6;
    const olive=[.19,.21,.088],dark=[.019,.021,.018],foam=[.046,.044,.035],
      alloy=[.111,.124,.125],edge=[.31,.312,.252],bore=[.003,.003,.003],
      amber=[1,.49,.018],glass=[.014,.352,.505],team=[.99,.99,.99];
    let socket=52;
    function vertex(p,n,c){
      verts.push(...p,...n,...c,c===team?1:0,socket,...mount,c===glass?.57:c===team?.13:.014,c===alloy?.48:.13);
    }
    // A turned profile includes the internal walls, lips and recessed bores.
    function lathe(rows,cy=0,count=facets){
      if(!cy)for(const row of rows){row[1]*=.82;if(row[0]<0)row[0]*=.787}
      for(let i=1;i<rows.length;i++){
        const [za,ra]=rows[i-1],[zb,rb,col]=rows[i];
        const d=Math.hypot(zb-za,rb-ra),side=(zb-za)/d,nz=(ra-rb)/d;
        const base=verts.length/16;
        for(let j=0;j<count;j++){
          const a=(j+.5)*PI*2/count,x=cos(a),y=sin(a),n=[side*x,side*y,nz];
          vertex([x*ra,cy+y*ra,za],n,col);
          vertex([x*rb,cy+y*rb,zb],n,col);
          const k=base+j*2,l=base+(j+1)%count*2;
          if(ra)indices.push(k,l,k+1);
          if(rb)indices.push(k+1,l,l+1);
        }
      }
    }
    function block(x,y,z,w,h,d,c){
      const lengths=[w*.5,h*.5,d*.5];
      for(let i=0;i<3;i++)for(const side of [-1,1]){
        const n=[0,0,0],k=verts.length/16;n[i]=side;
        for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          const p=[x,y,z],a=(i+1)%3,b=(i+2)%3;
          p[i]+=lengths[i]*side;p[a]+=u*lengths[a];p[b]+=v*lengths[b]*side;
          vertex(p,n,c);
        }
        indices.push(k,k+1,k+2,k,k+2,k+3);
      }
    }
    lathe([[-.63,0],[-.63,.091,bore],[-.83,.101,dark],[-.83,.149,foam],
      [-.718,.15,dark],[-.655,.108,alloy],[-.58,.108,olive],[-.529,.108,amber],
      [-.391,.108,olive],[-.231,.108,team],[.686,.108,olive],
      [.724,.108,amber],[.886,.108,olive],[.908,.153,alloy],
      [tip,.153,dark],[tip,.091,edge],[.846,.091,dark],[.846,0,bore]]);
    // Raised trigger housing, forward cradle and optical sight.
    block(0,-.112,.29,.128,.104,.202,foam);
    block(0,-.213,.272,.063,.15,.078,dark);
    block(0,-.128,.49,.164,.058,.209,alloy);
    // Offset the sight inboard towards the eye. Joint 53 mirrors the
    // bracket across the tube without reflecting the mesh winding.
    socket=53;
    block(0,.048,.348,.156,.052,.109,alloy);
    socket=54;
    if(detail){
      lathe([[.275,0],[.275,.046,glass],[.309,.047,dark],[.327,.038,alloy],
        [.421,.038,dark],[.447,.051,alloy],[.487,.051,dark],[.487,.039,edge],[.487,0,glass]],.079,8);
      block(0,.131,.37,.037,.034,.047,alloy);
      socket=52;
      for(const z of [-.752,-.37,-.138,.19,.42,.833,.956]){
        const r=z<-.7||z>.9?.151:.109;
        lathe([[z-.021,r-.002],[z-.016,r+.011,alloy],[z+.016,r+.011,dark],[z+.021,r-.002,alloy]]);
      }
      block(0,-.092,.017,.144,.055,.209,foam);
      block(0,-.182,.372,.037,.084,.016,dark);
      block(0,-.225,.342,.038,.014,.078,dark);
      for(const s of [-1,1]){
        block(s*.088,0,.067,.009,.053,.14,edge);
        block(s*.094,0,.067,.006,.027,.112,foam);
        for(let i=0;i<4;i++)block(s*.086,.008,.467+.047*i,.012,.032,.024,dark);
      }
    }else block(0,.079,.37,.094,.081,.212,alloy);
    return mesh(Float32Array.from(verts),768,Uint16Array.from(indices));
  }
  function strikeDrone(models,p,alpha,lag,cam){
    if(p.done||p.t>=p.T)return;
    const px=p.px??p.x0??p.x,py=p.py??p.y0??p.y,pz=p.pz??p.z0??p.z;
    const x=mix(px,p.x,alpha),y=mix(py,p.y,alpha),z=mix(pz,p.z,alpha);
    if(visibleDepth(cam,x,y,z,3)<0)return;
    const dx=p.x-px,dz=p.z-pz,run=Math.hypot(dx,dz);
    const yaw=p.yaw??(run>.0001?atan2(dx,dz):carrierYaw(p.s));
    const pitch=p.pitch??(run>.0001?atan2(p.y-py,run):.216);
    const age=max(0,(p.t||0)-lag),progress=min(1,age/(p.directTime||p.T||1));
    const launch=WG.smooth(0,.123,age);
    // Bank into the turn off the launch rail, then level the wings on
    // terminal approach. Pitch and yaw follow the simulation's actual tangent.
    const turn=sin(yaw-carrierYaw(p.s));
    const wing=((p.port??p.uid??0)%3)-1;
    let bank=-max(-.63,min(.63,turn*.83+wing*.22))*sin(PI*progress);
    if(p.orbitSign&&(p.loitering||p.approach)){
      // Roll ahead of the circling turn, hold the inside wing down, then
      // unbank on exit. The guidance system changes T on both transitions.
      const enter=WG.smooth(0,.22,age-p.orbitStart);
      const exit=p.approach?WG.smooth(0,.33,age-p.approach.start):0;
      const orbit=-p.orbitSign*(.53+1.02/(p.radius||4));
      bank=mix(bank,orbit,enter*(1-exit));
    }
    const quad=p.slot===1&&p.tier===8||p.tier===15||p.tier===12;
    const prop=p.tier===7||p.tier===11;
    const model=prop?models.propDrone:quad?models.drone:models.swarm;
    const size=prop?1.03:quad ? .84 : 1.39;
    unit(model,p.s,x,y,z,yaw,size*(.36+.64*launch),age,launch,0,-4,pitch,bank);
  }
  function ground(model,side,x,z,yaw,scale,r,phase,param,kick=0,flash=0){
    const dx=sin(yaw)*r,dz=cos(yaw)*r;
    const front=height(x+dx,z+dz),rear=height(x-dx,z-dz);
    const y=(front+rear+height(x,z)*2)*.25;
    unit(model,side,x,y,z,yaw,scale,phase,0,kick,param,atan2(front-rear,2*r),0,flash);
  }

  // The battlefield debris is baked once from the same indexed tanks as the
  // active breachers. All transforms, damage and weathering affect copies.
  function burnOut(mesh,source,indices,id){
    const [X,Z,yaw,size,list,tilt,sink]=WG.wreckSites[id];
    const random=WG.rng(3971+id*911),noise=WG.noise;
    const steel=[.119,.104,.083],ash=[.021,.019,.018],iron=[.052,.041,.034],
          rust=[.202,.059,.019],oxide=[.104,.031,.012],char=[.007,.006,.006];
    const limit=n=>min(1,max(0,n));
    const colorMix=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
    const mul=(v,k)=>[v[0]*k,v[1]*k,v[2]*k];
    const off=(p,a)=>[p[0]+a[0],p[1]+a[1],p[2]+a[2]];
    const floor=(x,z)=>height(X+x,Z+z);
    const offset=(x,y,z)=>[x,floor(x,z)+y,z];
    function rotation(a,b=0,c=0){
      const A=cos(a),B=sin(a),C=cos(b),D=sin(b),E=cos(c),F=sin(c);
      return (x,y,z)=>{
        const u=x*E-y*F,v=x*F+y*E,w=z*C-v*D;
        return [u*A+w*B,v*C+z*D,w*A-u*B];
      };
    }
    const flat=rotation(yaw),sx=sin(yaw),cz=cos(yaw);
    const rise=tilt+atan2(floor(2*sx,2*cz)-floor(-2*sx,-2*cz),4);
    const roll=list+atan2(floor(cz,-sx)-floor(-cz,sx),2);
    const hull=rotation(yaw,rise,roll),origin=offset(0,-sink,0);
    const body=(x,y,z)=>off(origin,mul(hull(x,y,z),size));
    // One turret has landed on the sand, another lies across its engine deck.
    // On the other two wrecks the race has split and lifted on one side.
    const eject=id===1;
    const [a,b,c,dx,dy,dz]=[
      [.49,.044,.27,.09,1.99,-.53],
      [.11,.012,-.323,3.79,.16,-.68],
      [-1.37,-.12,-.48,.32,2.19,-2.38],
      [-.68,.034,-.23,-.18,1.89,-.23]
    ][id];
    const center=eject?flat(dx*size,0,dz*size):body(dx,dy,dz);
    if(eject)center[1]=floor(center[0],center[2])+dy*size;
    const head=rotation(yaw+a,b+(eject?0:rise),c+(eject?0:roll));
    const tower=(x,y,z)=>off(center,mul(head(x,y-1.723,z+.291),size));
    const dip=rotation(0,[-.29,-.145,-.08,-.33][id]);
    const gunSeat=tower(0,2.244,1.725);
    const detached=id===2;
    const loose=flat(2.56*size,0,-2.48*size);
    const looseBase=offset(loose[0],.107,loose[2]);
    const looseTurn=rotation(yaw+.37,-.032,.4);
    const plowTurn=rotation(yaw+(id%2 ? .153 : -.123),rise+.04,roll-.115);
    const plowBase=body(0,.718,3.01);
    const vertices=new Float32Array(source.length+16*6500);
    const idx=Array.from(indices);
    let at=0;
    function vertex(p,n,rgb,metal=.22,bone=30){
      const i=at/16;
      vertices[at++]=p[0];vertices[at++]=p[1];vertices[at++]=p[2];
      vertices[at++]=n[0];vertices[at++]=n[1];vertices[at++]=n[2];
      vertices[at++]=rgb[0];vertices[at++]=rgb[1];vertices[at++]=rgb[2];
      vertices[at++]=0;vertices[at++]=bone;at+=4;vertices[at++]=metal;
      return i;
    }
    // Keep the original panel shading under mottled oxidation and a soot
    // gradient radiating from a different point of impact on each chassis.
    const hit=[[-.83,-2.37],[.84,.03],[.28,.92],[-1.19,1.58]][id];
    for(let j=0;j<source.length;j+=16){
      const x=source[j],y=source[j+1],z=source[j+2];
      const nx=source[j+3],ny=source[j+4],nz=source[j+5];
      const joint=source[j+13];
      const zone=(x-hit[0])**2+(z-hit[1])**2;
      const grain=noise(x*8+z*3.4+id,y*7-z*11);
      const stain=noise(x*1.16+y*.51+id*7,z*1.36+y*.69);
      const blast=limit(1.08-zone*.14+stain*.38-grain*.29);
      const kink=limit(1-zone*.42)*limit((y-.48)*1.1);
      let p,n;
      if(source[j+10]===42){
        if(detached){
          p=off(looseBase,mul(looseTurn(x,y-2.244,z-1.725),size));
          n=looseTurn(nx,ny,nz);
        }else{
          p=off(gunSeat,mul(head(...dip(x,y-2.244,z-1.725)),size));
          n=head(...dip(nx,ny,nz));
        }
      }else if(joint<-.2){
        p=tower(x,y-max(0,y-3.04)*.79,z);
        n=head(nx,ny,nz);
      }else if(joint>2.9){
        p=off(plowBase,mul(plowTurn(x,y-.773+.135*x*x,z-3.01-.14*x*x),size));
        n=plowTurn(nx,ny,nz);
      }else{
        p=body(x*(1-.163*kink),y-.33*kink,z-.24*kink);
        n=hull(nx,ny,nz);
      }
      const luma=source[j+6]*.34+source[j+7]*.55+source[j+8]*.11;
      const stripe=source[j+9]>.5;
      const surface=stripe?(id===0||id===3?[.19,.046,.018]:[.06,.083,.091]):
        [.024+luma*.40,.02+luma*.32,.017+luma*.25];
      const rustPatch=limit((stain*.71+grain*.29-.32)*2.4);
      const corroded=colorMix(surface,colorMix(oxide,rust,grain),rustPatch*(y<.74 ? .46 : .83));
      const heat=limit(blast*.92+grain*.29+(y<.61 ? .27 : 0));
      const tint=colorMix(corroded,ash,heat);
      const tone=(.49+.54*grain+.2*stain)*(y<.65 ? .62 : 1);
      vertex(p,n,mul(tint,tone),.16+.22*grain);
    }
    // A few small, flat-shaded pieces restore the interior details exposed
    // when the joints have torn apart. Keep their geometry in the same draw.
    function face(tint,A,B,C,D){
      const norm=WG.V.norm(WG.V.cross(WG.V.sub(B,A),WG.V.sub(C,A)));
      const a=vertex(A,norm,tint),b=vertex(B,norm,tint),c=vertex(C,norm,tint);
      idx.push(a,b,c);
      if(D)idx.push(a,c,vertex(D,norm,tint));
    }
    function plate(center,rotate,w,h,d,tint){
      const point=(x,y,z)=>off(center,rotate(x*w*.5,y*h*.5,z*d*.5));
      const a=point(-1,1,-1),b=point(-1,1,1),c=point(1,1,1),e=point(1,1,-1);
      const f=point(-1,-1,-1),g=point(-1,-1,1),j=point(1,-1,1),k=point(1,-1,-1);
      face(tint,a,b,c,e);face(iron,a,e,k,f);face(iron,b,g,j,c);
      face(ash,a,f,g,b);face(ash,e,c,j,k);face(char,k,j,g,f);
    }
    const ring=(u,y,r)=>body(r*sin(u),y,-.291+r*cos(u));
    for(let j=0;j<24;j++){
      const u=j*PI/12,v=(j+1)*PI/12;
      const lift=1.887+random()*.047;
      const color=j%3===0?oxide:iron;
      face(color,ring(u,1.696,1.343),ring(v,1.696,1.343),ring(v,lift,1.326),ring(u,lift,1.326));
      face(j%2===0?steel:color,ring(u,lift,1.326),ring(v,lift,1.326),ring(v,lift,1.12),ring(u,lift,1.12));
      face(ash,ring(u,lift,1.12),ring(v,lift,1.12),ring(v,1.739,1.08),ring(u,1.739,1.08));
      face(char,ring(u,1.739,1.08),ring(v,1.739,1.08),body(0,1.733,-.291));
      if(j%2===0)plate(ring(u,1.942,1.23),rotation(yaw+u,rise,roll),.057,.066,.062,steel);
    }
    // Jagged impact lips on the glacis, and remnants of the mechanism
    // exposed inside the two empty turret races.
    const damage=WG.rng(1892+id);
    if(eject||detached){
      for(let j=0;j<7;j++){
        const u=j*.86+1.2;
        plate(ring(u,1.81,.9),rotation(yaw+u,rise+.47*damage(),roll-.43),
          .1,.11,.245+damage()*.21,j%3===0?oxide:iron);
      }
      plate(body(-.19,1.817,-.375),rotation(yaw+.71,rise+.11,roll-.09),.089,.12,.82,ash);
    }
    const breach=(x,z,r)=>{
      const contour=[];
      for(let j=0;j<13;j++){
        const u=j*PI*2/13,scale=r*(.72+.46*damage());
        const point=(k,h)=>body(x+k*scale*sin(u),1.711+h,z+k*scale*cos(u));
        contour.push([point(.57,.008),point(.73,.022+r*.35*damage()),point(1.25,.002)]);
      }
      for(let j=0;j<13;j++){
        const p=contour[j],q=contour[(j+1)%13];
        face(char,p[0],q[0],body(x,1.719,z));
        face(ash,p[0],p[1],q[1],q[0]);
        face(j%3?iron:oxide,p[1],p[2],q[2],q[1]);
      }
    };
    const scar=[-.68,-.45,.91,.55][id];
    breach(scar,2.19,.38);
    breach(scar*.37,2.68,.112);
    // A spilled run of interlocking tread shoes on one side, plus loose
    // fragments of skirt, shrapnel and sand-darkened chips.
    const side=[-1,-1,1,-1][id];
    for(let j=0;j<11;j++){
      const a=.08*j+.11*id;
      const [x,,z]=flat(side*(1.14+.57*sin(a)),0,-1.45+j*.168);
      const turn=rotation(yaw+side*.31*cos(a),.031*sin(j),.2*sin(a*3.6));
      const y=floor(x,z)+.042+max(0,.14-.034*j);
      plate([x,y,z],turn,.396,.061,.15,j%3===0?oxide:iron);
      plate([x,y+.039,z],turn,.297,.034,.083,ash);
    }
    for(let j=0;j<28;j++){
      const u=random()*2*PI,d=1+random()*.61;
      const [x,,along]=flat(1.36*sin(u)*d,0,2.18*cos(u)*d);
      const z=id===2?min(2.43,along):along; // Keep chips clear of the medic lane.
      const k=j<5 ? .19+random()*.37 : .036+random()*.143;
      plate(offset(x,.036,z),rotation(u,.27*random(),random()*.78-.32),k,.03+k*.06,k*random()+.019,[rust,ash,iron,oxide][j%4]);
    }
    // Reuse the terrain material on a fine patch matching the ground's exact
    // triangle split. Only albedo changes, fading into the same painted sand.
    const steps=38;
    let previous;
    for(let j=0;j<=steps;j++){
      const row=[];
      for(let k=0;k<=steps;k++){
        const wx=Math.floor(X)-4.25+k*.25,wz=Math.floor(Z)-4.25+j*.25;
        const x=wx-X,z=wz-Z,i=Math.floor(wx),v=Math.floor(wz),u=wx-i,w=wz-v;
        const h=height(i,v),far=height(i+1,v+1);
        const mx=u>w?height(i+1,v)-h:far-height(i,v+1);
        const mz=u>w?far-height(i+1,v):height(i,v+1)-h;
        const probe=flat(x,0,-z);
        const r2=(probe[0]/2.44)**2+(probe[2]/3.58)**2;
        const tossed=((x-center[0])/1.91)**2+((z-center[2])/2.08)**2;
        const r=Math.sqrt(eject?min(r2,tossed):r2);
        const breakup=noise(wx*2.4,wz*2.4)*.19+noise(wx*6,wz*6)*.098;
        const f=WG.smooth(.42,1.025,r+.13-breakup);
        const rgb=colorMix([.041,.048,.061],[1,1,1],f);
        const lift=f===1?-.006:.012;
        const pos=[x,h+u*mx+w*mz+lift,z];
        const n=WG.V.norm([-mx,1,-mz]);
        row.push(vertex(pos,n,rgb,0,13));
        if(j&&k&&vertices[row[k]*16+6]+vertices[row[k-1]*16+6]+
           vertices[previous[k]*16+6]+vertices[previous[k-1]*16+6]<4){
          idx.push(previous[k-1],row[k-1],row[k],previous[k-1],row[k],previous[k]);
        }
      }
      previous=row;
    }
    const model=mesh(vertices.subarray(0,at),1,Uint16Array.from(idx));
    unit(model,2,X,0,Z,0,1);
    model.upload();
    return {model,X,Z};
  }

  WG.Roster=class Roster{
    constructor(mesh){
      this.wrecks=[];
      this.mesh=mesh;
      const models=this.models=loadMeshes(globalThis.rosterBytes,mesh,this.wrecks);
      models.atTube=shoulderTube(mesh,true);
      models.atTubeFar=shoulderTube(mesh,false);
      this.meshes=Object.values(models);
      this.active=[];
      this.infantry=prefixes.map(prefix=>['rifle','powered','suit'].map(id=>
        ['-far','-mid',''].map(level=>models[prefix+id+level])));
      this.spin=[0,0];
      this.radar=[0,0];
      this.hitDelay=new WeakMap();
      this.aim=[Array(8).fill(2.06),Array(8).fill(-2.06)];
      this.byFocus=[];
    }
    aircraft(kind){
      if(!this.models[kind]){
        const body=this.mesh(WG.Models.supportAircraft(kind),8);
        this.models[kind]=body;
        this.meshes.push(body);
      }
      return this.models[kind];
    }
    fill(sim,time,dt,alpha=1,cam){
      const models=this.models;
      for(const w of this.wrecks)w.visible=visibleDepth(cam,w.X,1,w.Z,5)>0;
      for(const m of this.active)m.clear();
      this.active.length=0;
      let closeCount=0,midCount=0;
      const lag=WG.TUNE.STEP*(1-alpha);
      const strategic=(cam?.dist||104)>69;
      // Rift War has its own soldiers and no burnt-out tanks on the lane.
      if(sim.duel)for(const w of this.wrecks)w.visible=false;
      let soldiers=sim.duel?[]:sim.men;
      // Spend the close-up budget on the camera's focal area. Preserve the
      // simulation order, which would otherwise favor the first faction.
      if(!strategic&&soldiers.length>28){
        const cx=cam.x||0,cz=cam.z||0;
        const priority=s=>(s.x-cx)**2+(s.z-cz)**2+(s.dead?160:0);
        const list=this.byFocus;
        list.length=soldiers.length;
        for(let i=0;i<list.length;i++)list[i]=soldiers[i];
        soldiers=list.sort((a,b)=>priority(a)-priority(b));
      }
      for(const s of soldiers){
        const x=mix(s.px,s.x,alpha),z=mix(s.pz,s.z,alpha),y=height(x,z)+s.y;
        const d=visibleDepth(cam,x,y+1,z,2.1);
        if(d<0)continue;
        const corpse=s.dead>0,side=s.s;
        const gear=s.exo>=7?2:s.exo>=2?1:0;
        const lod=strategic||d>61||corpse&&d>28?0:d<25&&closeCount++<28?2:midCount++<145?1:0;
        let yaw=s.yaw,fall=0,bob=0,flash=0,kick=0;
        // Follow the interpolated position between 20 Hz simulation ticks.
        const phase=s.ph-lag*s.spd*s.mv*(sim.k[side].rout>0?12.6:9);
        if(corpse){
          yaw+=(((s.lane*7.3+s.spd*31+90)%1)-.5)*2.6*min(1,s.dead*4);
          const elapsed=max(0,s.dead-lag);
          fall=s.y>0?(elapsed*s.spin+4*PI)%(2*PI):min(1.51,elapsed*5);
          bob=.14-max(0,s.dead-5)*.52;
          flash=-min(.83,s.dead);
        }else{
          bob=gait(s,phase);
          if(sim.phase==='over'&&sim.winner===side)bob+=.42*abs(sin(time*4+s.lane*.7));
          flash=max(0,.43-s.hurt*4);
          fall=max(0,.18-s.hurt*.86);
          const elapsed=max(0,s.atk-lag);
          if(elapsed<.26)kick=(1-elapsed/.26)*(.58+.42*cos(78*elapsed));
        }
        const scale=bodySize(s),age=max(0,(s.atFlash??99)-lag);
        // The simulation stops advancing the timer once the empty tube is
        // discarded. Use the tick value for visibility, interpolated for kick.
        const aimed=s.atAim||(s.atFlash??99)<.34,stance=side?-8:-9;
        if(s.atAmmo>0||aimed){
          if(aimed)kick=tubeAngle(s,age);
          unit(lod?models.atTube:models.atTubeFar,side,x,y+bob,z,yaw,scale,gear,aimed?0:1,kick,stance,0,0,flash,fall);
        }
        const elevation=!corpse&&!aimed&&s.coverTime>0?(s.coverPitch||0)*min(1,s.coverTime*8):0;
        unit(this.infantry[side][gear][lod],side,x,y+bob,z,yaw,scale,phase,corpse?0:s.mv,kick,aimed?stance:s.weapon>=11&&sim.offline(side)?1:s.weapon,elevation,0,flash,fall);
      }
      for(const w of sim.wagons){
        const pose=WG.truckPose(w,alpha);
        if(!pose.visible)continue;
        const {x,z,yaw,distance}=pose;
        if(visibleDepth(cam,x,1.2,z,4)<0)continue;
        const scale=WG.TRAFFIC?.scale??.61;
        const slot=w.good>=0?w.good:0,press=w.good<0&&w.state==='out';
        const loaded=Number(w.state!=='back'&&!press);
        ground(models[trucks[slot]],PAINT,x,z,yaw,scale,1.54,distance/(scale*.65),loaded);
        if(w.held||press){
          const s=sin(yaw),c=cos(yaw),guard=this.infantry[0][0][strategic?0:1];
          if(w.held)for(let i=0;i<4;i++){
            const along=i<2?3.03:-.38,across=(i%2?1:-1)*(i<2?.61:1.43);
            const gx=x+s*along+c*across,gz=z+c*along-s*across;
            unit(guard,3,gx,height(gx,gz),gz,atan2(x-gx,z-gz),1.08);
          }
          if(press)unit(guard,4,x-s*.74,height(x,z)+1.49*scale,z-c*.74,yaw,1.06);
        }
      }
      WG.Freight?.fill(models,sim.time-lag,cam,unit,visibleDepth);
      for(const p of sim.shots)if(isDrone(p))strikeDrone(models,p,alpha,lag,cam);
      for(const w of sim.hulks||[]){
        if(visibleDepth(cam,w.x,1,w.z,5)<0)continue;
        const age=max(0,w.age-lag),drop=WG.smooth(0,.62,age),clear=WG.smooth(w.duration-1,w.duration,age);
        const d=w.side?-1:1,b=chassis(w.side,w.x,w.z);
        const yaw=(w.yaw??d*halfPi)-d*halfPi+.45*d*drop;
        unit(models[prefixes[w.side]+'tank'],w.side,w.x,b.y-.32*drop-2.3*clear,w.z,
          d*halfPi,tankScale,w.ph||0,-.17*drop,drop*.5,yaw,b.pitch,0,-1.34);
      }
      if(sim.wreckage)for(const w of sim.wreckage){
        if(!airSize[w.kind]||w.age>=w.duration)continue;
        const elapsed=max(0,w.age-lag),delay=this.hitDelay.get(w)||0;
        const u=max(0,elapsed-delay)/(w.duration-delay);
        const {x,y,z,yaw,pitch,bank}=WG.crashPose(w,elapsed,delay);
        if(visibleDepth(cam,x,y,z,7)<0)continue;
        // The airframe rolls about its longitudinal axis before pitching.
        // Wind down the rotor phase continuously and darken the damaged skin.
        const phase=(w.flight??0)+elapsed-.4*u*max(0,elapsed-delay);
        const damage=elapsed<delay?0:.37*max(0,1-12*u)-.82*u;
        unit(this.aircraft(w.kind),w.side,x,y,z,yaw,airSize[w.kind],phase,1,0,-4,pitch,bank,damage);
      }
      for(const k of sim.k){
        const side=k.i,prefix=prefixes[side],r=k.ram,g=k.ciws;
        const t=sim.disabled(side,2)?k.flight:max(0,k.flight-lag);
        if(r&&visibleDepth(cam,r.x,1.3,r.z,5)>0){
          const b=turret(side,r,alpha,lag);
          unit(models[prefix+'tank'],side,b.x,b.y,b.z,b.dir*halfPi,tankScale,
            r.ph,b.el,b.recoil,b.az,b.pitch,0,b.recoil*.12);
        }
        if(g&&k.gate>0&&k.hardware?.ciws&&!k.hardware.ciws.dead){
          const burst=WG.ciwsRecoil(g),mount=WG.ciwsMount;
          if(!sim.offline(side)){
            this.radar[side]+=dt*(1.2+.15*g.level);
            this.spin[side]+=dt*burst*67;
          }
          if(visibleDepth(cam,g.x,g.y+1.3,g.z,4)>0)
            unit(models[prefix+'ciws'],side,g.x,g.y,g.z,g.yaw,mount.scale,
              this.spin[side],this.radar[side],mount.kick*burst,g.pitch);
        }
        if(!k.hardware?.launcher.dead){
          const visible=new Map();
          const site=tier=>tier<=4?4:tier<=6?tier:7;
          for(const lot of k.supply?.powder||[])if(!WG.flights?.[lot.tier])visible.set(site(lot.tier),null);
          if(k.droneFlash<.35||k.droneQueue>0)visible.set(7,null);
          for(const p of sim.shots)if(p.s===side&&p.kind===0&&p.t<.45&&p.tier!==12&&!p.missile)
            visible.set(site(p.tier),p);
          if(sim.day>=7)visible.set(7,null);
          if(!visible.size)visible.set(site(k.fireTier||sim.day),null);
          for(const [tier,target] of visible){
            const camp=WG.batteryPose(tier,side);
            if(visibleDepth(cam,camp.x,1.6,camp.z,6)<=0)continue;
            if(target&&tier<7)this.aim[side][tier]=WG.tubePose(tier,side,target.x1,target.z1).yaw;
            const system=tier<5?'mortar':tier===5?'howitzer':tier===6?'himars':'swarm-carrier';
            const scale=tier<5?1.12:tier===5?.75:carrierScale;
            const yaw=tier>=7?carrierYaw(side):this.aim[side][tier];
            const recoil=tier<7&&target?max(0,1-target.t*3.4):0;
            unit(models[system],side,camp.x,height(camp.x,camp.z),camp.z,yaw,scale,0,tier<5?.37:.1,recoil);
          }
        }
        for(const key in k.air){
          if(k.air[key]<=0||key==='drone'||key==='swarm')continue;
          const kind=key==='evac'?k.airTier.evac>=7?'airlift':'medevac':
            key==='heli'?'gunship':key;
          const pose=WG.airPose(kind,side,WG.airTime(k,kind,lag));
          if(!pose)continue;
          const {x,y,z,yaw,pitch,bank}=pose;
          if(kind==='rover'||kind==='medic'){
            ground(models[kind],side,x,z,yaw,airSize[kind],1,kind==='rover'?t*9:t,0);
          }else{
            const b=k.hardware?.[key];
            unit(this.aircraft(kind),side,x,y,z,yaw,airSize[kind],max(0,k.flight+(k.coast||0)-lag),
              0,0,kind==='quad'&&b?.cloaked?-5:0,pitch,bank,b?.hit||0);
          }
        }
      }
      for(const model of this.meshes)if(model.count){
        model.upload();
        this.active.push(model);
      }
    }
    draw(){for(const m of this.active)m.draw();for(const w of this.wrecks)if(w.visible)w.model.draw();}
    free(){for(const m of this.meshes)m.free();for(const w of this.wrecks)w.model.free();}
  };
})(globalThis.WG);
