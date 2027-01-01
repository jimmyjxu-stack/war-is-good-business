// A depot queue feeds each mirrored one-way circuit. The physical coordinate
// increases continuously through the unloading turn, even when wagon.t starts
// counting back down. This also keeps wheels rolling forward on the way home.
(function(WG){
  'use strict';
  const ROAD_START = .055, ROAD_END = .785, LANE = 1.55, GAP = 5.65;
  const SAMPLES = 128, HALF_TURN = LANE * Math.PI / 2;
  // Each road is sampled once, then addressed by distance rather than by
  // Bézier parameter. A shared distance makes headway independent of upgrades.
  function circuit(side){
    const sign = side ? 1 : -1, points = [];
    let length = 0;
    for(let i=0;i<=SAMPLES;i++){
      const u = ROAD_START + (ROAD_END-ROAD_START)*i/SAMPLES;
      const p = WG.World.road(side,u);
      const a = WG.World.road(side,u-.0001), b = WG.World.road(side,u+.0001);
      if(i) length += Math.hypot(p.x-points[i-1].x,p.z-points[i-1].z);
      points.push({ x:p.x,z:p.z, yaw: Math.atan2(b.x-a.x,b.z-a.z), length });
    }
    const half = length + HALF_TURN, total = half*2;
    function at(distance){
      const back = distance>half, d = Math.min(distance,total-distance);
      if(d>=length){
        const p = points[SAMPLES], angle = (distance-length)/LANE;
        const yaw = p.yaw+sign*angle;
        return {x:p.x-sign*LANE*Math.cos(yaw), z:p.z+sign*LANE*Math.sin(yaw),yaw};
      }
      let lo=0, hi=SAMPLES;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(points[mid].length<d) lo=mid;
        else hi=mid;
      }
      const a=points[lo], b=points[hi], f=(d-a.length)/(b.length-a.length);
      const yaw=a.yaw+(b.yaw-a.yaw)*f+(back?sign*Math.PI:0);
      return {x:a.x+(b.x-a.x)*f-sign*LANE*Math.cos(yaw),
              z:a.z+(b.z-a.z)*f+sign*LANE*Math.sin(yaw),yaw};
    }
    return {half,total,at};
  }
  const roads=[circuit(0),circuit(1)];
  // The four truck models share the same bounds, including both mirrors and
  // the bumpers. These dimensions are in model space, with the cab at +X.
  WG.TRAFFIC=Object.freeze({
    scale:.61,front:3.712,rear:-3.621,halfWidth:1.533,
    lane:LANE,gap:GAP,routeLength:roads[0].total
  });
  function parked(s){
    return {
      x:3.1*Math.ceil(s.i/2)*(s.i%2?-1:1),z:32.5,yaw:Math.PI,
      visible:s.i<7,parked:true,queued:s.state!=='idle',moving:false,distance:0
    };
  }
  // The depot operates two one-way aprons. Leave the bay nose first, then
  // turn onto the dispatch lane. On return, pull past the assigned bay before
  // reversing through a quarter circle and straight back between its lines.
  const OUT=8.5, IN=roads[0].total-12, R=1.82, Q=R*Math.PI/2;
  const paths=new Map();
  function apron(s,back){
    const id=s.i*4+s.side*2+Number(back);
    if(paths.has(id))return paths.get(id);
    const sign=s.side?1:-1,bay=parked(s).x*sign;
    const gate=roads[s.side].at(back?IN:OUT);
    const gx=sign*gate.x,gz=gate.z;
    const z=back?24.61:27.7,ax=bay+(back?-R:R),az=z+R;
    const dx=gx-ax,dz=gz-z,straight=32.5-az;
    const tilt=Math.cos(gate.yaw)/Math.sin(gate.yaw)*sign;
    const length=straight+Q+dx;
    function pose(d){
      // Parameterize both paths from the parking slot toward the road.
      if(back)d=length-d;
      let x=bay,yaw=Math.PI,Z=32.5-d;
      if(d>straight && d<straight+Q){
        const a=(d-straight)/R;
        x=bay+(back?-R:R)*(1-Math.cos(a));
        Z=az-R*Math.sin(a);
        yaw=Math.PI+(back?1:-1)*a;
      }else if(d>=straight+Q){
        const u=(d-straight-Q)/dx;
        x=ax+dx*u;
        Z=z+(3-2*u)*u*u*dz+dx*tilt*u*u*(u-1);
        const slope=(6*u-6*u*u)*dz/dx+tilt*(3*u*u-2*u);
        yaw=Math.atan2(1,slope)+(back?Math.PI:0);
      }
      return {x:x*sign,z:Z,yaw:yaw*sign};
    }
    const result={id,pose,length,back,side:s.side,dx,releases:[]};
    paths.set(id,result);
    return result;
  }
  // Reserve the swept volume of a maneuver. Compare complete rectangles
  // including the rear swing, not just the front axle. A path can be granted
  // even if another truck has not finished, once their remaining sweeps are
  // disjoint. Cache the last conflict for each pair of maneuvers.
  function samples(path){
    if(path.boxes)return path.boxes;
    const count=Math.ceil(path.length/.08), boxes=[];
    for(let i=0;i<=count;i++){
      const d=path.length*i/count,p=path.pose(d);
      boxes.push({x:p.x,z:p.z,u:Math.sin(p.yaw),v:Math.cos(p.yaw),d});
    }
    return path.boxes=boxes;
  }
  function release(a,b){
    if(a.releases[b.id]!==undefined)return a.releases[b.id];
    const as=samples(a),bs=samples(b);
    for(let i=as.length-1;i>=0;i--){
      const A=as[i];
      for(const B of bs){
        const x=B.x-A.x,z=B.z-A.z;
        if(x*x+z*z>35)continue;
        const c=Math.abs(A.u*B.u+A.v*B.v),q=Math.abs(A.u*B.v-A.v*B.u);
        const L=2.28*(1+c)+.94*q+.59,W=.94*(1+c)+2.28*q+.59;
        if(Math.abs(x*A.u+z*A.v)<L&&Math.abs(x*A.v-z*A.u)<W&&
           Math.abs(x*B.u+z*B.v)<L&&Math.abs(x*B.v-z*B.u)<W)
          return a.releases[b.id]=A.d+.08;
      }
    }
    return a.releases[b.id]=-1;
  }
  function progress(path,at){
    return path.length*(path.back?(at-IN)/12:at/OUT);
  }
  // Once a cab finishes its turn, use true lane headway even inside
  // the yard. A following truck can join the back of a stopped convoy.
  function station(t){
    if(!t.path||t.path.back)return t.at;
    return OUT-t.path.length+progress(t.path,t.at);
  }
  WG.truckPose=(s,alpha=1)=>{
    if(s.state==='repair')return {...parked(s),visible:false};
    const t=s.trip||s.parking;
    if(!t||!t.started||t.side!==s.side||!t.apron&&s.state==='idle')return parked(s);
    const d=t.before+(t.at-t.before)*Math.min(1,Math.max(0,alpha));
    let p,distance=d;
    if(t.apron&&d<OUT){
      const path=apron(s,false);
      p=path.pose(progress(path,d));
      distance=progress(path,d)-path.length+OUT;
    }else if(t.apron&&d>=IN){
      const path=apron(s,true),u=progress(path,d);
      p=path.pose(u);
      distance=IN+Math.min(u,2*path.dx-u);
    }else p=roads[s.side].at(d);
    return {...p,distance,visible:true,parked:s.state==='idle',queued:false,moving:t.at>t.before+1e-6&&!s.held};
  };
  // Seconds until the next truck is back in its bay, for the depot display.
  WG.nextTruck=sim=>{
    let best=Infinity;
    for(const s of sim.wagons){
      if(s.state==='idle')return 0;
      if(s.state==='repair'){best=Math.min(best,s.repair);continue}
      if(s.held)continue;
      const {half,total}=roads[s.side],at=s.trip?.at??s.t*half;
      const rate=(s.good<0?1.625/24:sim.fleetSpeed||.15)*half;
      best=Math.min(best,Math.max(0,half-at)/rate+(total-Math.max(at,half))/(rate*1.6));
    }
    return Math.max(1,Math.ceil(best));
  };
  WG.moveTraffic=(sim,dt,outSpeed,slowSpeed)=>{
    sim.fleetSpeed=outSpeed;
    const lines=[[],[]],active=[],waiting=[];
    for(const s of sim.wagons){
      s.pt=s.t;s.parking=null;
      if(s.state==='repair'){
        s.repair-=dt;
        if(s.repair<=1e-7){s.state='idle';s.repair=0;s.hp=45;sim.emit('home',{})}
        continue;
      }
      if(s.state==='idle'){s.trip=null;continue}
      if(!s.trip||s.trip.side!==s.side){
        const at=(s.state==='back'?2-s.t:s.t)*roads[s.side].half;
        sim.departureNumber=(sim.departureNumber||0)+1;
        s.trip={side:s.side,at,before:at,started:at>0,order:sim.departureNumber,apron:true};
      }
      const t=s.trip;
      if(t.path)active.push(t);
      else if(!t.started||t.at>=IN-1e-7)waiting.push(s);
      lines[s.side].push(s);
    }
    waiting.sort((a,b)=>a.trip.order-b.trip.order);
    const blocked=[false,false];
    for(const s of waiting){
      const t=s.trip,back=t.started,side=s.side;
      const path=apron(s,back);
      if(!back){
        if(blocked[side])continue;
        blocked[side]=true;
        if(lines[side].some(w=>{
          const a=w.trip;
          if(!a.started)return false;
          return a.path&&!a.path.back&&station(a)<OUT-a.path.dx || station(a)<OUT-path.dx+GAP;
        }))continue;
      }
      if(s.held||active.some(a=>{
        if(!back&&!a.path.back&&a.side===side)return false;
        return progress(a.path,a.at)<=release(a.path,path);
      }))continue;
      t.started=true;t.path=path;active.push(t);
    }
    for(let side=0;side<2;side++){
      const {half,total}=roads[side],line=lines[side];
      line.sort((a,b)=>a.trip.order-b.trip.order);
      let leader=Infinity;
      for(const s of line){
        const t=s.trip;
        t.before=t.at;
        if(!t.started)continue;
        const rate=(s.good<0?slowSpeed:outSpeed)*half;
        if(!s.held){
          let next=t.at+rate*dt*(s.state==='back'?1.6:1);
          if(s.state==='out'&&next>half)next=half+1.6*(next-half);
          const limit=t.path?.back?total:IN;
          if(t.path?.back&&t.carry){next+=t.carry;t.carry=0}
          if(t.at<IN&&next>IN&&leader-GAP>=IN)t.carry=next-IN;
          let bound=leader-GAP;
          if(t.path&&!t.path.back&&bound<OUT)bound=OUT*(1+(bound-OUT)/t.path.length);
          t.at=Math.max(t.at,Math.min(bound,next,limit));
        }
        if(t.path&&!t.path.back&&t.at>=OUT)t.path=null;
        leader=station(t);
        s.t=Math.min(t.at,total-t.at)/half;
        if(s.state==='out'&&t.at>=half){
          s.state='back';
          if(s.good>=0){
            sim.deliver(s);
            if(sim.job&&sim.job.side===side)sim.count();
          }
        }
        if(t.at>=total-1e-8){
          s.state='idle';s.pt=s.t=0;s.parking=t;s.trip=null;
          sim.emit('home',{});
        }
      }
    }
  };
})(globalThis.WG);
