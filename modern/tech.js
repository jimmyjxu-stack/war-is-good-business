// Cargo definitions are immutable. The truck keeps the original specification and bid overnight.
((game)=>{
  "use strict";
  const {TUNE:T,World:V}=game;
  const schedule=[
    [
      [1,'Rations','Rations','rations',20,40,8,0,'Recruit reserves','Add eight troops to the reserve queue.'],
      [3,'Medical Supplies','Med supplies','med',23,47,8,0,'Heal + reinforce','Restore 10 HP to wounded troops and reinforce the line.'],
      [5,'Field Hospitals','Field hospital','hospital',27,56,10,0,'Treat the wounded','Restore 18 HP to wounded troops and send ten reserves.'],
      [6,'Medical Evacuation','Medevac','evac',31,66,11,1,'Evacuate wounded','Air ambulances restore 24 HP and bring 11 reserves.'],
      [7,'Airlift Reinforcements','Airlift','airlift',34,72,14,1,'Fast deployment','Deliver 14 reserves by air, speed up deployment and restore 24 HP.'],
      [8,'Automated Logistics','Auto supply','logistics',37,79,15,1,'Resupply faster','Send 15 reserves, speed up deployment and restore 28 HP.'],
      [9,'Robotic Medics','Robotic medics','robot',40,85,16,1,'Rescue casualties','Restore 40 HP to wounded troops and deliver 16 reserves.'],
      [10,'Autonomous Reinforcements','Auto reserves','autonomous',43,94,18,1,'Rapid mobilization','Deliver 18 reserves, accelerate deployment and restore 48 HP.']
    ],[
      [1,'Automatic Rifles','Auto rifles','rifle',32,64,15,0,'Equip infantry','Equip 15 infantry with automatic rifles for better range and damage.'],
      [3,'Machine Guns','Machine guns','machine',36,73,16,0,'Faster volleys','Support 16 troops with rapid sustained fire.'],
      [4,'Armor-Piercing Rounds','AP rounds','ap',39,81,16,0,'Counter exosuits','Arm 16 infantry. Armor-piercing fire deals extra damage to exoskeletons.'],
      [5,'Advanced Rifles','Advanced rifles','advanced',43,91,17,0,'Longer range','Give 17 soldiers longer range and better armor penetration.'],
      [6,'Smart Optics','Smart optics','optics',47,101,18,1,'Track targets','Improve accuracy and extend the range of 18 infantry.'],
      [7,'Smart Ammunition','Smart ammo','smart',50,108,18,1,'Defeat armor','Upgrade 18 infantry with guided rounds that counter powered armor.'],
      [8,'Combat Drones','Combat drones','drone',54,117,19,1,'Drone strikes','Equip 19 infantry and launch three one-way attack drones.'],
      [9,'Drone Swarms','Drone swarms','swarm',58,126,20,1,'Swarm strikes','Arm 20 infantry and send four one-way drones against enemy formations.'],
      [10,'Autonomous Weapons','Auto weapons','autogun',63,137,21,1,'Automated strikes','Arm 21 infantry and launch five autonomous drones. Each dives into one target.']
    ],[
      [2,'Passive Exoskeletons','Passive exos','exo',36,72,15,0,'Boost HP + speed','Protect 15 troops with mechanical braces that improve health and mobility.'],
      [4,'Powered Exoskeletons','Powered exos','powered',42,87,16,1,'Powered armor','Raise health and speed for 16 troops. Powered suits create electronic dependency.'],
      [5,'Armored Exoskeletons','Armored exos','armored',46,96,16,1,'Resist volleys','Equip 16 troops with stronger protection and assisted movement.'],
      [6,'Combat Exoskeletons','Combat exos','combat',49,104,17,1,'Assault armor','Give 17 troops improved health and faster movement.'],
      [7,'Heavy Exoskeletons','Heavy exos','heavy',54,114,18,1,'Hold the line','Give 18 troops twice their base health and improve mobility.'],
      [8,'Adaptive Exoskeletons','Adaptive exos','adaptive',58,123,19,1,'Adaptive armor','Protect 19 troops with adaptive armor and improved movement.'],
      [9,'Advanced Combat Suits','Combat suits','suits',63,134,20,1,'Advanced armor','Protect 20 troops and increase movement speed.'],
      [10,'Next-Gen Exoskeletons','Next-gen exos','nextgen',68,148,21,1,'Elite protection','Grant 21 troops the strongest protection and fastest assisted movement.']
    ],[
      [3,'Mortars','Mortars','mortar',62,122,6,0,'Indirect fire','Fire six fragmentation rounds. Incoming tanks take priority.'],
      [4,'Heavy Mortars','Heavy mortars','heavyM',67,135,6,0,'Wider blasts','Deliver six heavy rounds with increased area damage.'],
      [5,'Howitzers','Howitzers','howitzer',73,149,7,0,'Heavy barrage','Fire seven high-impact shells against armor and clusters of troops.'],
      [6,'M142 HIMARS','M142 HIMARS','himars',79,165,7,1,'Rocket barrage','Launch seven rapid rockets. Only level 3 or better CIWS can stop them.'],
      [7,'Drone Swarm','Drone swarm','swarm',86,183,8,1,'Coordinated strikes','Launch eight one-way drones in pairs. Only level 4 or better CIWS can intercept them.'],
      [8,'Advanced Drone Swarm','Advanced swarm','swarmAdvanced',92,197,9,1,'Saturate defenses','Launch nine drones in groups of three. Each can circle to find a target before its one-way dive.'],
      [9,'Attack Helicopters','Attack helis','heli',99,214,9,1,'Anti-tank flight','Attack armor for up to 14 seconds. A downed helicopter loses its remaining missiles.'],
      [10,'Advanced Air Support','Air support','support',108,237,10,1,'Air superiority','Launch a 16-second jet sortie. Air defenses can bring it down before all ten strikes.']
    ]
  ];
  const slots=schedule.map((rows,slot)=>rows.map(([day,name,label,art,cost,sell,n,electronic,blurb,detail])=>
    Object.freeze({...game.GOODS[slot],slot,day,name,label,art,cost,sell,n,electronic:!!electronic,blurb,detail:detail+(slot===1&&day>=4?' Includes two single-use anti-tank launchers.':'')})));
  const catalog=Array.from({length:11},(_,d)=>slots.map(rows=>rows.filter(row=>row.day<=d).pop()||rows[0]));
  game.hardware=slots.flat();
  const seconds=[0,5,8,10,15];
  const health=[0,0,.56,.56,.7,.8,.9,1,1.1,1.21,1.34];
  const recovery=[0,0,0,10,10,18,24,24,28,40,48];
  const gunPower=[1,1.55,1.55,1.65,1.65,1.72,1.81,1.85,1.9,1.95,2.04];
  const ciwsLevel=d=>1+(d>=4)+(d>=6)+(d>=7)+(d>=9);
  Object.assign(game.Sim.prototype,{
    item(slot,day=this.day){return catalog[Math.min(10,Math.max(1,Math.floor(day)))][slot];},
    initSystems(team){
      const dir=team.i?1:-1;
      Object.assign(team,{freeze:0,dependency:0,device:null,brickTier:0,penalty:0,
        air:{drone:0,evac:0,heli:0,jet:0,swarm:0,medic:0,rover:0},
        airTier:{drone:0,evac:0,heli:0,jet:0,swarm:0,medic:0,rover:0},
        hardware:{},atKits:[],atDelay:0,cover:.5,strikeCount:0,nextFocus:0,flight:0,coast:0,rapid:0,fireTier:0,burst:0,
        droneQueue:0,droneFire:0,droneFlash:99,dronePort:0,
        supply:{blades:[],shields:[],powder:[],droneQueue:[]},
        ciws:{level:1,max:2,ammo:2,fire:9,reload:0,
          x:dir*(V.CASTLE_X-5.23),y:V.height(dir*V.CASTLE_X,0)+6.88,z:7.45,
          yaw:-dir*Math.PI/2,pitch:.2}
      });
      this.emplace(team,'launcher');
      this.emplace(team,'ciws');
    },
    advanceSystems(){
      this.usedBrick=false;
      for(const team of this.k){
        team.penalty=0;
        const gun=team.ciws, level=ciwsLevel(this.day);
        if(level!==gun.level){
          Object.assign(gun,{level,max:level+1,ammo:level+1,reload:0});
          this.emit('ciwsUpgrade',{side:team.i,level});
        }
      }
    },
    // Lots retain the tier that was loaded at the depot, even across a day change.
    stock(team,item,n){
      if(!n)return;
      team[item.id]+=n;
      if(item.id==='powder'&&item.day>=9)
        this.deploy(team,item.day===9?'heli':'jet',item.day,item.day===9?14:16);
      const queue=team.supply[item.id], lot=queue.find(q=>q.tier===item.day);
      if(lot)lot.n+=n;
      else{
        // Issue new equipment immediately rather than burying a new tier
        // behind the previous day's stockpile. Older rounds remain usable.
        queue.push({tier:item.day,n});
        queue.sort((a,b)=>b.tier-a.tier);
      }
    },
    withdraw(team,id){
      const queue=team.supply[id], lot=queue[0];
      team[id]--;
      if(!lot)return id==='powder'?3:id==='shields'?2:1;
      if(--lot.n===0)queue.shift();
      return lot.tier;
    },
    equip(unit,slot,tier){
      if(slot===1){unit.armed=1;unit.weapon=tier;}
      else{
        unit.hp+=T.HP*(health[tier]-health[unit.exo||0]);
        unit.shield=1;unit.exo=tier;
      }
    },
    // The simulation owns the same moving airframes and ground vehicles that
    // the renderer draws. A replacement gets a fresh identity and health pool.
    install(team,key,kind,hp,pose,air=false){
      const body={...pose,key,kind,air,uid:++this.bodyNumber,side:team.i,hp,max:hp,dead:false,hit:0};
      team.hardware[key]=body;
      return body;
    },
    emplace(team,key){
      const gun=key==='ciws',p=gun?team.ciws:V.CAMP[team.i];
      return this.install(team,key,key,gun?96:84,{x:p.x,z:p.z,y:gun?p.y+1.55:V.height(p.x,p.z)+1.18});
    },
    deploy(team,key,tier,seconds){
      const kind=key==='heli'?'gunship':key==='evac'?(tier>=7?'airlift':'medevac'):key;
      const old=team.hardware[key];
      if(!old||old.dead||old.kind!==kind||team.air[key]<=0){
        if(old)old.dead=true;
        const hp={jet:78,gunship:90,airlift:68,medevac:60,rover:62,medic:50}[kind];
        const pose=game.airPose?.(kind,team.i,game.airTime(team,kind));
        if(pose&&hp)this.install(team,key,kind,hp,pose,!['medic','rover'].includes(key));
      }
      team.airTier[key]=tier;
      team.air[key]=Math.max(seconds,team.air[key]);
    },
    hasLauncher(team){return !team.hardware.launcher.dead},
    canLaunch(team){
      const tier=team.supply.powder[0]?.tier||3;
      if(tier<9)return this.hasLauncher(team);
      return team.air[tier===9?'heli':'jet']>0&&!this.offline(team.i);
    },
    retire(team,body){
      body.dead=true;
      team.air[body.key]=0;
      const tier=body.key==='jet'?10:body.key==='heli'?9:0;
      if(tier){
        // A flight carries its own payload. Missiles already in flight are
        // independent, but remaining stores cannot summon another aircraft.
        const q=team.supply.powder,i=q.findIndex(lot=>lot.tier===tier);
        if(i>=0){team.powder=Math.max(0,team.powder-q[i].n);q.splice(i,1)}
      }
      if(['evac','medic','rover'].includes(body.key)&&!team.air.evac&&!team.air.medic&&!team.air.rover)team.rapid=0;
    },
    hardwareStep(team,dt){
      for(const b of Object.values(team.hardware)){
        if(b.dead){
          if(b.rebuild>0&&!this.disabled(team.i,2)&&(b.rebuild-=dt)<=1e-7){
            this.emplace(team,b.key);
            if(b.key==='ciws')Object.assign(team.ciws,{ammo:team.ciws.max,reload:0,fire:0});
          }
          continue;
        }
        b.hit=Math.max(0,b.hit-dt);
        if(b.key==='launcher'||b.key==='ciws')continue;
        if(team.air[b.key]<=0){this.retire(team,b);continue}
        Object.assign(b,game.airPose(b.kind,team.i,game.airTime(team,b.kind)));
        if(!b.air)b.y+=.82;
      }
    },
    groundTargets(team){
      return Object.values(team.hardware).filter(b=>!b.dead&&!b.air);
    },
    // Only trucks on an active battlefield route can be caught in crossfire.
    exposedTrucks(team){
      const out=[];
      for(const w of this.wagons){
        if(w.side!==team.i||w.held||w.good<0||!w.trip?.started||w.t<.44)continue;
        const {x,z}=game.truckPose(w);
        out.push({x,z,y:V.height(x,z)+1.08,w,kind:'truck',side:w.side});
      }
      return out;
    },
    damageHardware(b,n){
      if(!b||b.dead||n<=0)return;
      const team=this.k[b.side],w=b.w;
      if(w){
        if(w.state==='repair'||w.held)return;
        w.hp=(w.hp??45)-n;
        if(w.hp>0)return;
        if(w.state==='out'){this.profit-=w.cost;this.today.profit-=w.cost}
        Object.assign(w,{trip:null,parking:null,t:0,pt:0,state:'repair',repair:5});
        b.uid=++this.bodyNumber;
      }else{
        b.hp=Math.max(0,b.hp-n);b.hit=.32;
        if(b.hp>0)return;
        if(b.key==='launcher'||b.key==='ciws')b.rebuild=b.key==='ciws'?12:9;
        else this.retire(team,b);
      }
      b.dead=true;
      if(b.air){
        this.stats.airLosses++;
        this.wreckage.push({...b,age:0,duration:1.1,flight:game.airTime(team,b.kind)});
      }
      this.stats.hardwareLost++;
      this.emit('unitdown',{side:b.side,kind:b.kind,x:b.x,y:b.y,z:b.z,uid:b.uid,air:!!b.air,rebuild:b.rebuild||0});
    },
    wreckStep(dt){
      for(let i=this.hulks.length-1;i>=0;i--){
        const h=this.hulks[i];h.age+=dt;
        if(h.age+1e-7<h.duration)continue;
        this.hulks.splice(i,1);
        this.obstacles=this.hulks.length?game.solidWrecks.concat(this.hulks):game.solidWrecks;
      }
      for(let i=this.wreckage.length-1;i>=0;i--){
        const w=this.wreckage[i];w.age+=dt;
        if(w.age<w.duration)continue;
        this.wreckage.splice(i,1);
        const p=game.crashPose?.(w,w.duration)||w;
        this.emit('crash',{side:w.side,kind:w.kind,x:p.x,y:V.height(p.x,p.z),z:p.z,uid:w.uid});
      }
    },
    blastHardware(team,x,y,z,radius,power){
      const targets=this.groundTargets(team);
      if(z>10)targets.push(...this.exposedTrucks(team));
      for(const b of targets){
        const d=Math.hypot(x-b.x,z-b.z,(b.y-y)*.75);
        if(d<radius+1)this.damageHardware(b,power*Math.min(1,1.25-d/(radius+1)));
      }
    },
    // An occasional counter-battery strike trades crowd damage for suppressing
    // support. No global targeting roll is added to the seeded economy.
    supportTarget(team,tier,hasTroops){
      if(tier<5||this.droneRound(3,tier))return null;
      if(hasTroops&&++team.strikeCount%4!==0)return null;
      const enemy=this.k[1-team.i],ground=this.groundTargets(enemy);
      if(!ground.length)return null;
      const preferred=['launcher','ciws','rover','medic'].map(k=>enemy.hardware[k]).filter(b=>b&&!b.dead);
      if(!team.focus?.dead&&preferred.includes(team.focus))return team.focus;
      team.focus=preferred[(team.nextFocus++)%preferred.length];
      return team.focus;
    },
    // A squad commits a short burst to exposed hardware. Only one squad per
    // side may do this at once, even when the infantry cap is reached.
    cover(team,dt){
      if(this.phase!=='war'||team.rout>0||this.disabled(team.i,4)||(team.cover-=dt)>0)return;
      team.cover=.25;
      const enemy=this.k[1-team.i],objects=Object.values(enemy.hardware).filter(b=>!b.dead);
      if(this.day>=3)objects.push(...this.exposedTrucks(enemy));
      let best=-Infinity,target,shooter;
      for(const b of objects){
        const range=b.air?24:b.w?11:14;
        if(b.w&&this.day<3)continue;
        for(const s of this.men){
          if(s.dead||s.s!==team.i||s.born<.3||s.atAim||s.coverTime>0||s.atk<.29||Math.abs(s.x-b.x)>range)continue;
          if(!b.air&&game.wreckBlocks(s.x,s.z,b.x,b.z,this.obstacles))continue;
          if(b.air&&(!s.armed||s.weapon<3||this.offline(s.s)))continue;
          const dist=Math.hypot(s.x-b.x,s.z-b.z,b.y-V.height(s.x,s.z)-1.3);
          if(dist>range)continue;
          const priority=(b.air?40:b.w?-8:0)-dist+Math.min(5,s.weapon||0);
          if(priority>best){best=priority;target=b;shooter=s}
        }
      }
      if(!target)return;
      team.cover=1.16;
      const s=shooter,b=target;
      s.coverTime=.31;s.yaw=Math.atan2(b.x-s.x,b.z-s.z);s.atk=0;s.cd=Math.max(.55,s.cd);
      s.coverPitch=game.clamp(Math.atan2(b.y-V.height(s.x,s.z)-1.34,Math.hypot(b.x-s.x,b.z-s.z)),-.2,1.19);
      this.emit('flak',{side:team.i,x:s.x,y:V.height(s.x,s.z)+1.25,z:s.z,tx:b.x,ty:b.y,tz:b.z,aa:false});
      this.damageHardware(b,s.armed?16+Math.min(8,s.weapon):12);
    },
    engageAircraft(team){
      const g=team.ciws;
      if(g.level<3)return;
      const enemy=this.k[1-team.i];
      let target,nearest=Infinity;
      for(const b of Object.values(enemy.hardware)){
        if(b.dead||!b.air)continue;
        const d=Math.hypot(b.x-g.x,b.y-g.y,b.z-g.z);
        const score=d-(['jet','gunship'].includes(b.kind)?20:0);
        if(d<43+g.level*3.8&&score<nearest){nearest=score;target=b}
      }
      if(!target)return;
      const origin=this.fireGun(g,target);
      this.emit('flak',{side:team.i,...origin,tx:target.x,ty:target.y,tz:target.z,aa:true});
      this.damageHardware(target,24+g.level*2);
    },
    fireGun(g,p){
      const dx=p.x-g.x,dy=p.y-g.y-1.789,dz=p.z-g.z;
      g.yaw=Math.atan2(dx,dz);
      g.pitch=Math.atan2(dy,Math.max(.01,Math.hypot(dx,dz)-.314));
      const muzzle=.314+2.519*Math.cos(g.pitch);
      g.fire=0;g.ammo--;
      if(!g.ammo)g.reload=6.5-g.level*.45;
      return {x:g.x+muzzle*Math.sin(g.yaw),y:g.y+1.789+2.519*Math.sin(g.pitch),z:g.z+muzzle*Math.cos(g.yaw)};
    },
    receiveTech(side,item){
      const team=this.k[side];
      if(item.electronic){
        team.device=item.name;
        team.dependency=Math.min(100,team.dependency+25);
      }
      if(item.slot===1&&item.day>=4)this.issueLaunchers(team,item.day);
      if(item.slot===1&&item.day>=8)this.stock(team,{id:'droneQueue',day:item.day},item.day-5);
      if(item.slot===0){
        if(item.day>=6)this.deploy(team,item.day<8?'evac':item.day===9?'medic':'rover',item.day,8);
        if(item.day>=7)team.rapid=8;
        if(item.day>=3)for(const unit of this.men)if(unit.s===side&&!unit.dead){
          const cap=T.HP*(1+health[unit.exo||0]);
          unit.hp=Math.min(unit.hp+recovery[item.day],cap);
        }
      }
    },
    weaponPower(unit,enemy){
      const electronic=this.disabled(unit.s,1);
      const tier=electronic&&unit.weapon>=6?1:unit.weapon;
      const ap=enemy?.shield&&tier>=4?(tier>=7?1.39:1.32):1;
      return gunPower[tier]*ap;
    },
    offline(side){return this.phase==='war'&&this.k[side].freeze>0;},
    disabled(side,tier){return this.k[side].brickTier>=tier&&this.offline(side);},
    brickInfo(side){
      const tier=Math.floor(this.k[side].dependency/25);
      return {tier,seconds:seconds[tier]};
    },
    brickReason(side){
      if(this.phase!=='war'||![0,1].includes(side))return 'Unavailable';
      if(this.usedBrick)return 'One shutdown per day';
      if(this.k.some(k=>k.freeze>0))return 'Shutdown in progress';
      if(this.k[side].dependency<25)return 'Deliver electronic cargo to '+game.SIDES[side].name+' first';
      return '';
    },
    brick(side){
      const reason=this.brickReason(side);
      if(reason){this.emit('deny',{text:reason,side});return false;}
      const target=this.k[side],{tier,seconds}=this.brickInfo(side);
      this.usedBrick=true;this.stats.bricks++;
      const dependency=target.dependency;
      target.freeze=seconds;target.brickTier=tier;target.penalty=.25;
      target.dependency=Math.max(0,dependency-50);
      this.emit('brick',{side,tier,seconds,dependency,device:target.device,penalty:target.penalty});
      if(!target.dependency)target.device=null;
      return true;
    },
    // A battery acquires descending, hostile projectiles in its actual coverage arc.
    // A spent magazine requires a full reload. Tier five can service two threats per burst.
    defend(team,dt){
      const {ciws:g,i:side}=team;
      if(this.phase!=='war'||team.gate<=0||team.hardware.ciws.dead||this.offline(side))return;
      g.fire+=dt;
      if(g.reload>0){
        g.reload=Math.max(0,g.reload-dt);
        if(g.reload>1e-6)return;
        g.reload=0;g.ammo=g.max;
      }
      if(!g.ammo||g.fire<1.51-.21*g.level)return;
      const range=39+g.level*2.8;
      const threats=this.shots.filter(p=>!p.done&&p.s!==side&&p.kind===0&&(p.drone||p.t>=p.T*.47)&&
        g.level>=(p.tier>=7?4:p.tier===6?3:1)&&
        Math.hypot(p.x-g.x,p.y-g.y,p.z-g.z)<range&&p.y>g.y*.68);
      if(!threats.length){this.engageAircraft(team);return}
      threats.sort((a,b)=>(a.T-a.t)-(b.T-b.t));
      for(const p of threats.slice(0,g.level===5?2:1)){
        if(!g.ammo)break;
        p.done=true;this.stats.intercepts++;
        this.emit('intercept',{...p.meta,side,level:g.level,tier:p.tier,...this.fireGun(g,p),
          tx:p.x,ty:p.y,tz:p.z});
      }
    }
  });
})(globalThis.WG);


// Battlefield geometry is shared with the rendered wrecks. The edge of the
// hull blocks low direct fire, while the raised gun tube is not a solid wall.
((U)=>{
  'use strict';
  const {World:W,clamp}=U, hull=U.TANK_HULL;
  const obstacles=U.wreckSites.map(([x,z,angle,size])=>({
    x,z,s:Math.sin(angle),c:Math.cos(angle),
    length:hull.halfLength*size/.655,width:hull.halfWidth*size/.655
  }));
  function intersection(x,z,dx,dz,length,width){
    let lo=0,hi=1;
    if(Math.abs(dx)<1e-7){if(Math.abs(x)>length)return Infinity}
    else{
      const a=(-length-x)/dx,b=(length-x)/dx;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(Math.abs(dz)<1e-7){if(Math.abs(z)>width)return Infinity}
    else{
      const a=(-width-z)/dz,b=(width-z)/dz;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    return lo<=hi?lo:Infinity;
  }
  function blocked(x,z,tx,tz,sites=obstacles){
    if(sites===obstacles&&z>-9&&z<5&&tz>-9&&tz<5)return false;
    for(const o of sites){
      if(Math.abs(o.x-(tx+x)*.5)>3+.5*Math.abs(tx-x)||Math.abs(o.z-(tz+z)*.5)>3+.5*Math.abs(tz-z))continue;
      const a=x-o.x,b=z-o.z,dx=tx-x,dz=tz-z;
      if(intersection(a*o.s+b*o.c,a*o.c-b*o.s,dx*o.s+dz*o.c,dx*o.c-dz*o.s,o.length,o.width)<Infinity)return true;
    }
    return false;
  }
  // Steer early and resolve residual overlap in hull-local coordinates. Once
  // a soldier chooses a side, hold that choice until clear of the obstacle.
  function route(unit,x,z,dt,sites=obstacles){
    if(sites===obstacles&&z>-10&&z<4){unit.skirt=null;return}
    let nearby=false;
    for(const o of sites){
      if(Math.abs(x-o.x)>5||Math.abs(z-o.z)>5)continue;
      const dx=x-o.x,dz=z-o.z,L=o.length+.42,B=o.width+.42;
      const a=dx*o.s+dz*o.c,b=dx*o.c-dz*o.s;
      const bound=Math.abs(o.c)*L+Math.abs(o.s)*B;
      if(Math.abs(dz)<bound+.4&&Math.abs(dx)<3.8){
        nearby=true;
        if(unit.skirt!==o){
          unit.skirt=o;
          unit.pass=o.z-bound<W.ZMIN-1?1:o.z+bound>W.ZMAX+1?-1:dz<0?-1:1;
        }
        const ahead=(x-unit.px)*dx<0;
        if(ahead||Math.abs(dx)<2.3)unit.z+=unit.pass*dt*3.65;
      }
      let A=a+(unit.z-z)*o.c,C=b-(unit.z-z)*o.s;
      if(Math.abs(A)<L&&Math.abs(C)<B){
        if(L-Math.abs(A)<B-Math.abs(C))A=A<0?-L:L;
        else C=C<0?-B:B;
        unit.x=o.x+A*o.s+C*o.c;
        unit.z=o.z+A*o.c-C*o.s;
      }
      unit.z=clamp(unit.z,W.ZMIN-2,W.ZMAX+2);
    }
    if(!nearby)unit.skirt=null;
  }
  U.solidWrecks=obstacles;
  U.wreckBlocks=blocked;
  U.routeWreck=route;
  const approach=(v,goal,amount)=>v+clamp(Math.atan2(Math.sin(goal-v),Math.cos(goal-v)),-amount,amount);
  Object.assign(U.Sim.prototype,{
    issueLaunchers(team,tier){
      // Each eligible delivery contains two single-use kits. Match the lot
      // to the soldiers, even if the truck arrived on a later day.
      team.atKits.push(tier,tier);
      const tank=this.k[1-team.i].ram;
      const rank=u=>(u.armed?0:25)+Math.abs(u.z+1)*.9+Math.abs(u.x-(tank?.x??this.front))*.35;
      const squad=this.men.filter(u=>u.s===team.i&&!u.dead&&!u.atAmmo&&u.atFlash>=.34);
      squad.sort((a,b)=>rank(a)-rank(b));
      for(const u of squad){
        if(!team.atKits.length)break;
        this.equipLauncher(team,u);
      }
    },
    equipLauncher(team,u){
      if(team.atKits.length&&!u.atAmmo){
        u.atTier=team.atKits.shift();u.atAmmo=1;
        u.atAim=false;u.atLock=0;u.atPitch=0;u.atFlash=99;
      }
    },
    antiArmor(u,dt){
      const k=this.k[u.s],target=this.k[1-u.s].ram;
      u.atFlash=Math.min(99,u.atFlash+dt);
      if(u.atFlash<.34)return true;
      u.atAim=false;
      if(!u.atAmmo||!target||target.dead||this.phase!=='war'||k.rout||this.disabled(u.s,3)||u.born<.48||u.coverTime>0){
        u.atLock=0;return false;
      }
      const dx=target.x-u.x,dz=target.z-u.z,d=Math.hypot(dx,dz);
      if(d<4.5||d>20||blocked(u.x,u.z,target.x,target.z,this.obstacles)){
        u.atLock=0;return false;
      }
      // Lead the moving hull once. In flight the rocket does not steer.
      const speed=26,lead=clamp((target.x-target.px)/dt,-3,3)*Math.max(0,d-1)/speed;
      const tx=target.x+lead,tz=target.z,ty=W.height(tx,tz)+1.14;
      const aim=U.shoulderAim?.(u,tx,ty,tz);
      const yaw=aim?.yaw??Math.atan2(tx-u.x,tz-u.z);
      u.yaw=approach(u.yaw,yaw,dt*5.25);
      u.atPitch=aim?.pitch??Math.atan2(ty-W.height(u.x,u.z)-1.75*u.size,d);
      u.atAim=true;u.atLock+=dt;
      if(u.atLock<.47||k.atDelay>0||u.cd>.23||Math.cos(u.yaw-yaw)<.998)return true;
      u.yaw=yaw;
      const start=U.atMuzzle?.(u)||{x:u.x+Math.sin(yaw),y:W.height(u.x,u.z)+1.7,z:u.z+Math.cos(yaw)};
      const x=start.x,y=start.y,z=start.z,range=Math.hypot(tx-x,tz-z);
      const duration=Math.max(.12,range/speed),uid=++this.shotNumber;
      u.atAmmo=0;u.atFlash=0;u.atLock=0;u.atk=0;u.cd=.98;k.atDelay=.58;
      const launch={uid,side:u.s,x,y,z,tx,ty,tz,duration};
      this.atRounds.push({...launch,px:x,py:y,pz:z,x0:x,y0:y,z0:z,t:0,
        yaw:Math.atan2(tx-x,tz-z),pitch:Math.atan2(ty-y,range),tier:u.atTier});
      this.emit('atshot',launch);
      return true;
    },
    moveAT(dt){
      if(this.phase!=='war'){this.atRounds.length=0;return}
      for(let i=this.atRounds.length-1;i>=0;i--){
        const p=this.atRounds[i],defender=this.k[1-p.side],r=defender.ram;
        p.px=p.x;p.py=p.y;p.pz=p.z;p.t=Math.min(p.duration,p.t+dt);
        const f=p.t/p.duration;
        p.x=p.x0+(p.tx-p.x0)*f;p.z=p.z0+(p.tz-p.z0)*f;
        p.y=p.y0+(p.ty-p.y0)*f+.38*f*(1-f);
        const dx=p.x-p.px,dz=p.z-p.pz,dy=p.y-p.py;
        p.pitch=Math.atan2(dy,Math.hypot(dx,dz));
        // Sweep the shot relative to the moving hull, including short shots
        // which cross the entire leading edge in the last simulation tick.
        const contact=r?intersection(p.px-r.px,p.pz-r.z,dx-(r.x-r.px),dz,hull.halfLength,hull.halfWidth):Infinity;
        const hit=Number.isFinite(contact);
        if(!hit&&f<1)continue;
        const x=hit?p.px+dx*contact:p.x,z=hit?p.pz+dz*contact:p.z;
        const y=hit?p.py+dy*contact:W.height(x,z);
        const localX=hit?(x-(r.px+(r.x-r.px)*contact))*(r.s?-1:1):0;
        const face=!hit?'miss':localX>=hull.halfLength-.01?'front':localX<=-hull.halfLength+.01?'rear':'side';
        const damage=(78+Math.max(0,p.tier-4)*16)*(face==='front'?.84:face==='rear'?1.26:1);
        this.emit('athit',{side:p.side,uid:p.uid,x,y,z,hit,face,lethal:hit&&damage>=r.hp});
        this.atRounds.splice(i,1);
        if(hit)this.batter(defender,damage);
      }
    }
  });
})(globalThis.WG);
