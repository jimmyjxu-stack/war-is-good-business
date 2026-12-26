// Factory traffic follows the campaign clock. It never enters the dispatch
// queue, links to a buyer or modifies the stock on an outgoing truck.
(function(WG){
  'use strict';
  const {sin,cos,PI,atan2,min,max}=Math;
  const {World:{SERVICE_X},TRAFFIC:{scale},smooth}=WG;
  const wheel=.65*scale, rear=1.955*scale, front=2.31*scale;
  const lane=1.42, roadTurn=2.5, bayTurn=2.45, apronZ=51.3;
  const bendZ=apronZ+roadTurn, parkedZ=49.7-rear;
  const roadArc=roadTurn*PI/2, bayArc=bayTurn*PI/2;
  const backUp=apronZ-bayTurn-parkedZ, toBay=bayArc+backUp;
  const speed=3.8, ramp=1.1, exitShift=.53;

  // Reserve the entire apron until the previous rear axle has cleared
  // its turn. The two trucks pass each other on the canyon road.
  const stops=[];
  let period=0;
  for(const bay of [-1,0,1]){
    const x=bay*4.45;
    const arrival=roadArc+x+bayTurn-(SERVICE_X+lane+roadTurn);
    const park=arrival/speed+ramp/2, reverse=park+.18, dock=reverse+2.22;
    const depart=dock+2.55;
    const exit=toBay+x-bayTurn-(SERVICE_X-lane+exitShift+roadTurn)+roadArc;
    const clear=depart+exit/speed+ramp/2;
    stops.push({bay,x,start:.95+period,arrival,park,reverse,dock,depart,exit,clear});
    period+=clear+2.1;
  }
  function elapsed(time,s){
    const t=time-s.start;
    // Centre the repeat gap beyond the fully fogged section of the road.
    return t-period*Math.floor((t+12)/period);
  }
  const opening=(s,t)=>smooth(s.reverse,s.dock-.45,t)*(1-smooth(s.depart-.18,s.depart+1.1,t));
  function door(time,bay){
    const s=stops[bay+1];
    return opening(s,elapsed(time,s));
  }

  // Position the tandem axle first, then derive the cab pose. This keeps
  // the tail inside the bay while the nose swings out when backing in.
  function roadTurnPose(inbound,d){
    const a=min(PI/2,d/roadTurn),dir=inbound?1:-1;
    return {x:SERVICE_X+dir*lane+(inbound?0:exitShift)+roadTurn*(1-cos(a))+max(0,d-roadArc),
      z:bendZ-roadTurn*sin(a),yaw:(inbound?PI:0)-a};
  }
  function bayPose(inbound,s,d){
    const a=min(PI/2,d/bayTurn),dir=inbound?1:-1;
    return {x:s.x+dir*bayTurn*(1-sin(a)),yaw:dir*(PI/2-a),
      z:apronZ-bayTurn*(1-cos(a))-max(0,d-bayArc)};
  }
  function highway(inbound,t){
    const u=min(t,3),d=speed*t+1.9*u*(t-u*.5),z=bendZ+d;
    const f=min(1,d/(79-bendZ));
    // Leave room for the cab swinging past the first roadside bollard.
    const g=inbound?1:min(1,d/12);
    const slope=36*f*(1-f)/(79-bendZ)-exitShift*g*(1-g)*.5;
    const offset=(inbound?lane:-lane)+exitShift*(1-smooth(0,1,g));
    return {x:SERVICE_X+6*smooth(0,1,f)+offset,z,
      yaw:(inbound?PI:0)+Math.atan(slope),d};
  }
  const run=t=>speed*(t<ramp ? .5*t*t/ramp : t-ramp*.5);
  const grade=z=>.218-4.38*max(0,min(1,(z-53)/24));
  function pose(time,s){
    const t=elapsed(time,s);
    if(t< -9.2||t>s.clear+9.2)return null;
    let p,distance;
    if(t<0){
      p=highway(true,-t);distance=-p.d;
    }else if(t<s.park){
      distance=s.arrival-run(s.park-t);
      p=roadTurnPose(true,distance);
    }else if(t<s.depart){
      const d=toBay*smooth(s.reverse,s.dock,t);
      p=bayPose(true,s,d);distance=s.arrival-d;
    }else{
      const d=run(t-s.depart);
      distance=s.arrival-toBay+d;
      if(t>=s.clear){
        p=highway(false,t-s.clear);distance=s.arrival-toBay+s.exit+p.d;
      }else p=d<toBay?bayPose(false,s,toBay-d):roadTurnPose(false,s.exit-d);
    }

    // Match the two grades on either side of the pass, even when the
    // tractor is on level concrete and the rear wheels are still downhill.
    const dx=sin(p.yaw),dz=cos(p.yaw);
    const pad=smooth(SERVICE_X+2.5,SERVICE_X+4,p.x)*(1-smooth(52,54,p.z));
    const y0=grade(p.z),y1=grade(p.z+(rear+front)*dz);
    const pitch=(1-pad)*atan2(y1-y0,rear+front);
    const y=(y0+(y1-y0)*rear/(rear+front))*(1-pad)+pad*.26;
    const transfer=smooth(s.dock+.24,s.depart-.47,t);
    return {x:p.x+rear*dx,y,z:p.z+rear*dz,yaw:p.yaw,pitch,distance,
      bay:s.bay,door:opening(s,t),transfer,loaded:transfer<1,docked:t>=s.dock&&t<s.depart};
  }
  function poses(time){
    const trucks=[];
    for(const s of stops){
      const p=pose(time,s);
      if(p)trucks.push(p);
    }
    return trucks;
  }
  function fill(models,time,cam,unit,visibleDepth){
    if(!Number.isFinite(time))return;
    for(const p of poses(time)){
      if(visibleDepth(cam,p.x,p.y+1,p.z,4)<0)continue;
      unit(models['truck-weapons'],2,p.x,p.y,p.z,p.yaw,scale,p.distance/wheel,
        p.transfer*4.35/scale,0,+p.loaded,p.pitch);
    }
  }
  WG.Freight={poses,door,fill,period};
})(globalThis.WG);
