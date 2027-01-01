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
      [10,'Autonomous Reinforcements','Auto reserves','autonomous',43,94,18,1,'Rapid mobilization','Deliver 18 reserves, accelerate deployment and restore 48 HP.'],
      [11,'Decon Rovers','Decon rovers','decon',46,99,19,1,'Treat radiation','Send 19 reserves, restore 50 HP and shield your buyer’s troops from fallout for 8s.'],
      [13,'Repair Swarm','Repair swarm','repair',53,114,20,1,'Repair machines','Restore 55 HP to infantry and 90 HP to each mech. Bring 20 reserves and 8s of fallout protection.'],
      [15,'Mobile Foundry','Mobile foundry','foundry',61,131,22,1,'Rebuild armor','Restore 65 HP to troops and 150 HP to each mech. Bring 22 reserves and 12s of fallout protection.']
    ],[
      [1,'Automatic Rifles','Auto rifles','rifle',32,64,15,0,'Equip infantry','Equip 15 infantry with automatic rifles for better range and damage.'],
      [3,'Machine Guns','Machine guns','machine',36,73,16,0,'Faster volleys','Support 16 troops with rapid sustained fire.'],
      [4,'Armor-Piercing Rounds','AP rounds','ap',39,81,16,0,'Counter exosuits','Arm 16 infantry. Armor-piercing fire deals extra damage to exoskeletons.'],
      [5,'Advanced Rifles','Advanced rifles','advanced',43,91,17,0,'Longer range','Give 17 soldiers longer range and better armor penetration.'],
      [6,'Smart Optics','Smart optics','optics',47,101,18,1,'Track targets','Improve accuracy and extend the range of 18 infantry.'],
      [7,'Smart Ammunition','Smart ammo','smart',50,108,18,1,'Defeat armor','Upgrade 18 infantry with guided rounds that counter powered armor.'],
      [8,'Combat Drones','Combat drones','drone',54,117,19,1,'Drone strikes','Equip 19 infantry and launch three one-way attack drones.'],
      [9,'Drone Swarms','Drone swarms','swarm',58,126,20,1,'Swarm strikes','Arm 20 infantry and send four one-way drones against enemy formations.'],
      [10,'Autonomous Weapons','Auto weapons','autogun',63,137,21,1,'Automated strikes','Arm 21 infantry and launch five autonomous drones. Each dives into one target.'],
      [11,'Laser Rifles','Laser rifles','laser',68,148,21,1,'Burn through armor','Arm 21 troops with precision beams that pierce armor and hit mechs hard. Replaces drone racks.'],
      [13,'Arc Rifles','Arc rifles','arc',77,166,22,1,'Chain lightning','Equip 22 troops. Each hit arcs to a nearby enemy.'],
      [14,'Rail Rifles','Rail rifles','rail',83,179,23,1,'Penetrate armor','Equip 23 troops with slower, high-impact rail rifles. Slugs punch through to a second target.'],
      [16,'Heavy Railguns','Heavy railguns','railHeavy',95,205,24,1,'Break columns','Arm 24 troops. Each rail slug can pierce two additional enemies in a straight line.']
    ],[
      [2,'Passive Exoskeletons','Passive exos','exo',36,72,15,0,'Boost HP + speed','Protect 15 troops with mechanical braces that improve health and mobility.'],
      [4,'Powered Exoskeletons','Powered exos','powered',42,87,16,1,'Powered armor','Raise health and speed for 16 troops. Powered suits create electronic dependency.'],
      [5,'Armored Exoskeletons','Armored exos','armored',46,96,16,1,'Resist volleys','Equip 16 troops with stronger protection and assisted movement.'],
      [6,'Combat Exoskeletons','Combat exos','combat',49,104,17,1,'Assault armor','Give 17 troops improved health and faster movement.'],
      [7,'Heavy Exoskeletons','Heavy exos','heavy',54,114,18,1,'Hold the line','Give 18 troops twice their base health and improve mobility.'],
      [8,'Adaptive Exoskeletons','Adaptive exos','adaptive',58,123,19,1,'Adaptive armor','Protect 19 troops with adaptive armor and improved movement.'],
      [9,'Advanced Combat Suits','Combat suits','suits',63,134,20,1,'Advanced armor','Protect 20 troops and increase movement speed.'],
      [10,'Next-Gen Exoskeletons','Next-gen exos','nextgen',68,148,21,1,'Elite protection','Grant 21 troops stronger protection and faster assisted movement.'],
      [11,'Sentry Rover','Sentry rover','sentry',73,158,21,1,'Guard HQ','A wheeled turret holds the approach to HQ while 21 troops get exosuits. Two mechs per side, three from day 13, four from day 15.'],
      [12,'Gun Dog','Gun dog','walker',79,170,21,1,'Escort infantry','A four-legged gunner follows the lead squad and covers it with bursts. Includes 21 sealed suits. Two mechs per side, three from day 13, four from day 15.'],
      [13,'Robot Gunner','Robot gunner','gunner',85,183,21,1,'Hold the line','Deploy a humanoid robot with a heavy machine gun and 21 sealed suits. At the mech limit, refit one instead.'],
      [14,'Siege Exosuit','Siege exosuit','titan',91,196,22,1,'Hunt armor','A rotary cannon cuts down troops in bursts. Shoulder rockets punch through tanks. Includes 22 sealed suits. At the mech limit, refit one instead.'],
      [16,'Tracked Escort','Tracked escort','escort',105,226,23,1,'Stop drones','Twin guns shoot down three attack drones near your tanks, then reload for three seconds. Between drones they rake mechs, tanks and troops. Includes 23 sealed suits. At the mech limit, refit one instead.']
    ],[
      [3,'Mortars','Mortars','mortar',62,122,6,0,'Indirect fire','Fire six fragmentation rounds. Incoming tanks take priority.'],
      [4,'Heavy Mortars','Heavy mortars','heavyM',67,135,6,0,'Wider blasts','Deliver six heavy rounds with increased area damage.'],
      [5,'Howitzers','Howitzers','howitzer',73,149,7,0,'Heavy barrage','Sustain a barrage of seven shells against packed squads and ground defenses.'],
      [6,'M142 HIMARS','M142 HIMARS','himars',79,165,7,1,'Rocket barrage','Sweep the front with seven rapid rockets. Iron Dome or level 3 CIWS can intercept them.'],
      [7,'Drone Swarm','Drone swarm','swarm-carrier',86,183,8,1,'Coordinated strikes','Launch eight one-way drones in pairs. Base lasers, level 4 CIWS and tracked escorts can shoot them down.'],
      [8,'Advanced Drone Swarm','Advanced swarm','swarmAdvanced',92,197,9,1,'Saturate defenses','Launch nine drones in groups of three. Each can circle to find a target before its one-way dive.'],
      [9,'Attack Helicopters','Attack helis','heli',99,214,9,1,'Anti-tank flight','Fire nine heavy anti-tank missiles over a 14s sortie. Shootdowns destroy unused missiles.'],
      [10,'Advanced Air Support','Air support','support',108,237,10,1,'Air superiority','Launch a 16s jet sortie carrying ten wide-blast missiles. Air defenses can still bring it down.'],
      [11,'Hunter Drones','Hunter drones','hunter',116,251,5,1,'Armor hunters','Five fixed-wing drones hunt tanks and mechs. Each commits to a single high-damage dive.'],
      [12,'Drone Carrier','Drone carrier','carrier',124,267,6,1,'Airborne launch','Drop three pairs of drones over the front. Destroying the carrier cancels its remaining launches.'],
      [13,'Saturation Swarm','Saturation','saturation',133,286,15,1,'Overwhelm defenses','Launch fifteen drones in rapid groups of five against separate clusters of infantry.'],
      [14,'Cloaked Quad Gunship','Cloaked quad','quad',142,305,10,1,'Cloaked first pass','Attack dense squads with rockets and cannon fire. The cloak drops on the turn. CIWS can hit the exposed aircraft.'],
      [15,'Rolling Swarm','Rolling swarm','rolling',151,326,18,1,'Repeated waves','Send eighteen quadcopters in six waves. Staggered flights seek reinforcements and dive once.'],
      [16,'AC-130 Gunship','AC-130','ac130',162,348,12,1,'Sweep the front','Circle above CIWS and sweep infantry groups. Flares can divert Patriot missiles until the gunship runs out of decoys.']
    ]
  ];
  const slots=schedule.map((rows,slot)=>rows.map(([day,name,label,art,cost,sell,n,electronic,blurb,detail])=>
    Object.freeze({...game.GOODS[slot],slot,day,name,label,art,cost,sell,n,electronic:!!electronic,blurb,detail:detail+(slot===1&&day>=4?' Includes two single-use anti-tank launchers.':'')})));
  game.hardware=slots.flat();
  game.lastTechDay=Math.max(...game.hardware.map(item=>item.day));
  const catalog=Array.from({length:game.lastTechDay+1},(_,d)=>slots.map(rows=>rows.filter(row=>row.day<=d).pop()||rows[0]));
  const seconds=[0,5,8,10,15];
  const flights=game.flights=Object.freeze({9:'heli',10:'jet',12:'carrier',14:'quad',16:'ac130'});
  const health=[0,0,.56,.56,.7,.8,.9,1,1.1,1.21,1.34,1.34,1.46,1.46,1.62,1.62,1.78];
  const recovery=[0,0,0,10,10,18,24,24,28,40,48,50,50,55,55,65,65];
  const gunPower=[1,1.55,1.55,1.65,1.65,1.72,1.81,1.85,1.9,1.95,2.04,2.32,2.32,2.42,2.65,2.65,2.86];
  // Installation includes the first magazine. Automatic reloads can only
  // move ammunition out of the finite stock delivered to this HQ.
  const defenseSpecs={
    dome:{ammo:2,reload:6,interval:.65,range:58},
    laser:{ammo:3,reload:4,interval:.35,range:54},
    patriot:{ammo:3,reload:8,interval:1.65}
  };
  function loadMagazine(rack){
    const rounds=Math.min(rack.max-rack.ammo,rack.reserve);
    rack.ammo+=rounds;
    rack.reserve-=rounds;
    rack.reload=0;
  }
  const airPriority=['ac130','quad','carrier','jet','heli'];
  game.defenseReload=(kind,level=1)=>defenseSpecs[kind].reload*(1+1/Math.max(1,level))/2;
  // Tier five adds simultaneous engagements, while keeping the six-round magazine.
  const ciwsMagazine=level=>Math.min(6,level+2);
  const ciwsLevel=d=>1+(d>=4)+(d>=6)+(d>=7)+(d>=9);
  Object.assign(game.Sim.prototype,{
    item(slot,day=this.day){
      return catalog[Math.min(game.lastTechDay,Math.max(1,Math.floor(day)))][slot];},
    volley(unit,target,weapon){
      const side=unit.s,armor=target===this.k[1-side].ram;
      if(weapon<11){
        this.emit('volley',{side,x:unit.x,z:unit.z,tx:target.x,tz:target.z,armor,weapon});
        return;
      }
      const muzzle=game.rifleMuzzle?.(unit)||{x:unit.x,y:V.height(unit.x,unit.z)+1.35,z:unit.z};
      this.beam(side,muzzle,target,weapon,'rifle');
      if(weapon===13)this.arc(side,target,weapon,7,1);
      if(weapon>=14)this.penetrate(side,unit,target,weapon,weapon===16?18:13);
    },
    initSystems(team){
      const dir=team.i?1:-1;
      Object.assign(team,{freeze:0,dependency:0,device:null,brickTier:0,penalty:0,decon:0,
        air:{drone:0,evac:0,heli:0,jet:0,carrier:0,quad:0,ac130:0,swarm:0,medic:0,rover:0},
        airTier:{drone:0,evac:0,heli:0,jet:0,carrier:0,quad:0,ac130:0,swarm:0,medic:0,rover:0},
        hardware:{},defense:{},kits:{},towers:{},batteries:{},atKits:[],atDelay:0,cover:.5,strikeCount:0,nextFocus:0,flight:0,coast:0,rapid:0,fireTier:0,burst:0,
        droneQueue:0,droneFire:0,droneFlash:99,dronePort:0,
        supply:{blades:[],shields:[],powder:[],droneQueue:[]},
        ciws:{level:0,max:0,ammo:0,capacity:0,reserve:0,fire:9,reload:0,
          x:dir*(V.CASTLE_X-5.23),y:V.height(dir*V.CASTLE_X,0)+6.88,z:7.45,
          yaw:-dir*Math.PI/2,pitch:.2}
      });
      this.emplace(team,'launcher');
    },
    fitDefense(team,kind){
      const system=game.DEFENSES.find(d=>d.id===kind);
      if(!system||this.defenseAmmo(team.i,kind).capacity)return;
      const {capacity}=system;
      team.base[kind]=1;
      if(system.tower){
        const site=system.tower,dir=team.i?-1:1;
        team.towers[kind]={kind,spec:site,x:-dir*site.x,z:site.z,hp:site.hp,max:site.hp,t:site.every*.5,hurt:9,built:0};
      }
      if(system.kit){team.kits[kind]={ammo:capacity,reserve:0,capacity};return}
      if(kind==='ciws'){
        const level=ciwsLevel(this.day),max=ciwsMagazine(level);
        Object.assign(team.ciws,{level,max,capacity,ammo:max,reserve:capacity-max});
        this.emplace(team,'ciws');
      }else{
        const {ammo,interval}=defenseSpecs[kind];
        team.defense[kind]={ammo,max:ammo,capacity,reserve:capacity-ammo,reload:0,
          fire:kind==='patriot'?0:interval,lock:null};
      }
    },
    restockDefense(team,kind,quantity){
      if(team.kits[kind]){team.kits[kind].ammo+=quantity;return}
      const gun=kind==='ciws',rack=gun?team.ciws:team.defense[kind];
      rack.reserve+=quantity;
      // No free reset of a partial reload, targeting lock or magazine.
      if(!rack.ammo&&!rack.reload)rack.reload=gun?6.5-rack.level*.45:game.defenseReload(kind);
    },
    advanceSystems(){
      this.usedBrick=false;
      for(const team of this.k){
        team.penalty=0;
        const gun=team.ciws, level=ciwsLevel(this.day);
        if(team.base.ciws&&level!==gun.level){
          // Better tracking and a larger magazine do not create ammunition.
          Object.assign(gun,{level,max:ciwsMagazine(level)});
          this.emit('ciwsUpgrade',{side:team.i,level});
        }
      }
    },
    // Lots retain the tier that was loaded at the depot, even across a day change.
    stock(team,item,n){
      if(!n)return;
      team[item.id]+=n;
      if(item.id==='powder'){
        const role=flights[item.day];
        if(role)this.deploy(team,role,item.day,role==='heli'?14:16);
        team.batteries[item.day]??={cooldown:0,burst:0};
      }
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
      const hp={jet:128,gunship:118,carrier:142,quad:172,ac130:240,airlift:68,medevac:60,rover:62,medic:50}[kind];
      if(!old||old.dead||old.kind!==kind||team.air[key]<=0){
        if(old)old.dead=true;
        const pose=game.airPose?.(kind,team.i,game.airTime(team,kind));
        if(pose&&hp){
          const b=this.install(team,key,kind,hp,pose,!['medic','rover'].includes(key));
          if(kind==='quad')Object.assign(b,{cloak:4.4,cloaked:!this.offline(team.i),passes:0});
          if(kind==='ac130')b.flares=2;
        }
      }
      team.airTier[key]=tier;
      if(team.hardware[key])team.hardware[key].tier=tier;
      team.air[key]=Math.max(seconds,team.air[key]||0);
    },
    hasLauncher(team){return !team.hardware.launcher.dead},
    canLaunch(team,tier=team.supply.powder[0]?.tier||3){
      const key=flights[tier];
      if(this.disabled(team.i,2))return false;
      if(key)return team.air[key]>0&&!team.hardware[key]?.dead&&!this.offline(team.i);
      return this.hasLauncher(team)&&(!this.droneRound(3,tier)||!this.offline(team.i));
    },
    retire(team,body){
      body.dead=true;
      team.air[body.key]=0;
      if(flights[body.tier]===body.key){
        // A flight carries its own payload. Missiles already in flight are
        // independent, but remaining stores cannot summon another aircraft.
        const q=team.supply.powder;
        for(let i=q.length-1;i>=0;i--){
          if(flights[q[i].tier]===body.key){
            delete team.batteries[q[i].tier];
            team.powder=Math.max(0,team.powder-q[i].n);q.splice(i,1);
          }
        }
      }
      if(['evac','medic','rover'].includes(body.key)&&!team.air.evac&&!team.air.medic&&!team.air.rover)team.rapid=0;
    },
    hardwareStep(team,dt){
      for(const b of Object.values(team.hardware)){
        if(b.dead){
          if(b.rebuild>0&&!this.disabled(team.i,2)&&(b.rebuild-=dt)<=1e-7){
            this.emplace(team,b.key);
            if(b.key==='ciws')team.ciws.fire=0;
          }
          continue;
        }
        b.hit=Math.max(0,b.hit-dt);
        if(b.key==='launcher'||b.key==='ciws')continue;
        if(team.air[b.key]<=0){this.retire(team,b);continue}
        Object.assign(b,game.airPose(b.kind,team.i,game.airTime(team,b.kind)));
        if(!b.air)b.y+=.82;
        // An active combat sortie is observable before its first attack.
        else if(airPriority.includes(b.key)&&!this.disabled(team.i,2))this.k[1-team.i].threats.patriot=true;
        if(b.kind==='quad'){
          b.cloak=this.offline(team.i)?0:Math.max(0,b.cloak-dt);
          b.cloaked=b.cloak>1e-6;
        }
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
        if(w.state==='out'){
          // An insured load still pays in full. The cargo is gone either way.
          if(this.mods.insured){const gain=w.price-w.cost;this.purse+=w.price;this.profit+=gain;this.today.profit+=gain}
          else{this.profit-=w.cost;this.today.profit-=w.cost}
        }
        Object.assign(w,{trip:null,parking:null,t:0,pt:0,state:'repair',repair:this.mods.truck});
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
      for(const m of this.mechs)if(!m.dead&&m.s===team.i){
        const d=Math.hypot(m.x-x,m.z-z);
        if(d<radius+1)this.hitMech(m,power*Math.min(1,1.25-d/(radius+1)));
      }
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
        if(b.cloaked||b.kind==='ac130')continue;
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
    // Only lock threatening combat aircraft. A departing, destroyed or
    // newly hidden aircraft must never donate its lock to a replacement.
    patriotTarget(team){
      const enemy=this.k[1-team.i];
      for(const key of airPriority){
        const b=enemy.hardware[key];
        if(b?.air&&!b.dead&&!b.cloaked&&enemy.air[key]>0)return b;
      }
      return null;
    },
    batteryStep(team,kind,dt){
      const rack=team.defense[kind],spec=defenseSpecs[kind],side=team.i;
      if(rack.reload>0){
        rack.reload=Math.max(0,rack.reload-dt);
        if(rack.reload>1e-7)return;
        loadMagazine(rack);
      }
      if(!rack.ammo)return;
      const aa=kind==='patriot';
      let target;
      if(aa){
        target=this.patriotTarget(team);
        const uid=target?.uid??null;
        if(rack.lock!==uid){rack.lock=uid;rack.fire=0}
        if(!target)return;
      }
      rack.fire=Math.min(spec.interval,rack.fire+dt);
      if(rack.fire+1e-7<spec.interval)return;
      const origin=game.baseEmitter(side,kind);
      if(!aa){
        // Dome engages descending ordnance. Lasers can acquire diving and
        // loitering drones. Resolve the most urgent contact first.
        const laser=kind==='laser';
        let best=Infinity;
        for(const p of this.shots){
          if(p.done||p.s===side||p.kind!==0||!!p.drone!==laser)continue;
          if(!laser&&p.t<p.T*.47)continue;
          if(Math.hypot(p.x-origin.x,p.y-origin.y,p.z-origin.z)>spec.range)continue;
          const time=p.searching?p.fuel:p.T-p.t;
          if(time<best){target=p;best=time}
        }
        if(!target)return;
      }
      rack.fire=0;
      if(--rack.ammo===0&&rack.reserve)rack.reload=game.defenseReload(kind,team.base[kind]);
      if(aa){
        const b=target,divert=b.flares>0;
        this.emit(divert?'flare':'sam',{side:b.side,defense:kind,x:b.x,y:b.y,z:b.z,yaw:b.yaw,
          tx:origin.x,ty:origin.y,tz:origin.z,uid:b.uid,flight:.46});
        if(divert)b.flares--;
        else this.damageHardware(b,b.kind==='ac130'?b.max:96);
      }else{
        const flight=kind==='dome'?.36:0;
        let point=target,shell;
        if(flight&&Number.isFinite(target.h)){
          // Advance a visual copy through the same ballistic or guided path.
          // Preserve the live projectile and resolve it only once below.
          const half=Math.max(0,Math.min(flight,target.T*.995-target.t))*.5;
          point={...target};
          this.moveShot(point,half);
          const mid=point.y;
          this.moveShot(point,half);
          shell={x:target.x,y:target.y,z:target.z,arc:mid-(target.y+point.y)*.5};
        }
        target.done=true;this.stats.intercepts++;
        this.emit('intercept',{...target.meta,side,defense:kind,level:team.base[kind],
          tier:target.tier,...origin,tx:point.x,ty:point.y,tz:point.z,flight,shell});
      }
    },
    engageAircraft(team){
      const g=team.ciws;
      if(g.level<3)return;
      const enemy=this.k[1-team.i];
      let target,nearest=Infinity;
      for(const b of Object.values(enemy.hardware)){
        if(b.dead||!b.air||b.cloaked||b.kind==='ac130')continue;
        const d=Math.hypot(b.x-g.x,b.y-g.y,b.z-g.z);
        // Combat aircraft can fire from just outside the tracking envelope.
        // Intercepting their missiles still draws from the same magazine.
        const combat=b.kind==='jet'||b.kind==='gunship';
        const score=d-(combat?20:0);
        if(d<(combat?37:43)+g.level*3.8&&score<nearest){nearest=score;target=b}
      }
      if(!target)return;
      const origin=this.fireGun(g,target);
      this.emit('flak',{side:team.i,...origin,tx:target.x,ty:target.y,tz:target.z,aa:true});
      this.damageHardware(target,24+g.level*2);
    },
    // Once committed, keep a visual copy of the mortar on its actual arc
    // until the first tracer reaches it. The live round resolves only once.
    gunSolution(g,p,delay=0){
      const flight=Math.min(.205,.08+.003*Math.hypot(p.x-g.x,p.y-g.y,p.z-g.z));
      if(p.tier>5||p.drone||p.missile||p.rocket||!Number.isFinite(p.h))return {point:p,flight};
      const f=Math.min(.995,(p.t+delay+flight)/p.T);
      const point={x:p.x0+(p.x1-p.x0)*f,z:p.z0+(p.z1-p.z0)*f,y:p.y0+(p.y1-p.y0)*f+4*p.h*f*(1-f)};
      // Height above the chord at the midpoint, used by the renderer.
      return {point,flight,shell:{x:p.x,y:p.y,z:p.z,arc:p.h*(f-p.t/p.T)**2}};
    },
    fireGun(g,p,delay=0){
      const aim=game.ciwsAim(g,p);
      if(delay)g.followUp={...aim,delay};
      else {Object.assign(g,aim);g.followUp=null}
      g.fire=0;g.ammo--;
      if(!g.ammo&&g.reserve)g.reload=6.5-g.level*.45;
      return game.ciwsMuzzle(delay?{...g,...aim}:g);
    },
    receiveTech(side,item){
      const team=this.k[side];
      if(item.electronic){
        team.device=item.name;
        team.dependency=Math.min(100,team.dependency+25);
      }
      if(item.slot===1&&item.day>=4)this.issueLaunchers(team,item.day);
      if(item.slot===1&&item.day>=8&&item.day<=10)this.stock(team,{id:'droneQueue',day:item.day},item.day-5);
      if(item.slot===2&&item.day>=11)this.deliverMech(side,item.day);
      if(item.slot===0){
        if(item.day>=11)team.decon=Math.max(team.decon,item.day>=15?12:8);
        if(item.day>=13)for(const m of this.mechs)if(m.s===side&&!m.dead)
          m.hp=Math.min(m.max,m.hp+(item.day>=15?150:90));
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
      if(enemy?.kind==='mech')return gunPower[tier]*(tier>=14?1.75:tier>=11?1.35:tier>=4?.76:.44);
      return gunPower[tier]*ap;
    },
    offline(side){return this.phase==='war'&&(this.emp>0||this.k[side].freeze>0);},
    disabled(side,tier){
      return this.phase==='war'&&(this.emp>0&&tier<=2||this.k[side].freeze>0&&this.k[side].brickTier>=tier);
    },
    brickInfo(side){
      const tier=Math.floor(this.k[side].dependency/25);
      return {tier,seconds:seconds[tier]};
    },
    brickReason(side){
      if(this.phase!=='war'||![0,1].includes(side))return 'Unavailable';
      if(this.usedBrick)return 'One shutdown per day';
      if(this.emp>0)return 'EMP in progress';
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
      if(this.phase!=='war'||team.gate<=0||this.offline(side)){
        g.followUp=null;return;
      }
      for(const kind in team.defense)this.batteryStep(team,kind,dt);
      if(!team.base.ciws||team.hardware.ciws.dead){g.followUp=null;return}
      g.fire+=dt;
      if(g.followUp&&g.fire>=g.followUp.delay){
        g.yaw=g.followUp.yaw;g.pitch=g.followUp.pitch;g.followUp=null;
      }
      if(g.reload>0){
        g.reload=Math.max(0,g.reload-dt);
        if(g.reload<=1e-6)loadMagazine(g);
      }
      // Radar can follow an incoming mortar before the trigger opens and
      // during reload. Range, height, magazine and tier still gate firing.
      const armed=!g.reload&&g.ammo>0&&g.fire>=1.51-.21*g.level;
      if(!armed&&g.fire<.34)return;
      const range=39+g.level*2.8;
      let first=null,second=null,watch=null;
      for(const p of this.shots){
        if(p.done||p.s===side||p.kind!==0||g.level<(p.tier>=7?4:p.tier===6?3:1))continue;
        const distance=Math.hypot(p.x-g.x,p.y-g.y,p.z-g.z);
        if(armed&&(p.drone||p.t>=p.T*.47)&&distance<range&&p.y>g.y*.68){
          if(!first||p.T-p.t<first.T-first.t){second=first;first=p}
          else if(!second||p.T-p.t<second.T-second.t)second=p;
        }else if(!p.drone&&p.tier<=5&&p.t>0&&distance<range+36&&
          (!watch||p.T-p.t<watch.T-watch.t))watch=p;
      }
      if(!first){
        if(armed){
          this.engageAircraft(team);
          if(g.fire===0)return;
        }
        if(!watch)return;
        const aim=game.ciwsAim(g,this.gunSolution(g,watch).point);
        const turn=aim.yaw-g.yaw;
        g.yaw+=game.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-dt*4,dt*4);
        g.pitch+=game.clamp(aim.pitch-g.pitch,-dt*2.6,dt*2.6);
        return;
      }
      const pair=g.level===5&&second&&g.ammo>1;
      for(const p of pair?[first,second]:[first]){
        const fireDelay=p===first?0:.12;
        const {point,flight,shell}=this.gunSolution(g,p,fireDelay);
        p.done=true;this.stats.intercepts++;
        this.emit('intercept',{...p.meta,side,level:g.level,tier:p.tier,...this.fireGun(g,point,fireDelay),
          tx:point.x,ty:point.y,tz:point.z,flight,shell,fireDelay,paired:!!pair});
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
        if(hit)this.batter(defender,damage,'shaped');
      }
    }
  });
})(globalThis.WG);

// Linked weapons fire from a real unit. Only the primary beam can branch.
((game)=>{
  'use strict';
  const {World:V,clamp}=game;
  const specs={
    11:{hp:255,reach:14,interval:1,speed:4,damage:17,antiTank:35},
    12:{hp:245,reach:10,interval:.82,speed:4.7,damage:18,antiTank:14},
    13:{hp:330,reach:13,interval:.78,speed:3.5,damage:23,antiTank:25},
    14:{hp:435,reach:16,interval:1.16,speed:2.85,damage:21},
    16:{hp:575,reach:20,interval:.18,speed:3.65,magazine:3,reload:3,ground:15,volley:.62,damage:15,antiTank:26}
  };
  function height(u){
    if(u.key)return u.y;
    const offset=u.kind==='mech'?(game.mechPivot?.(u.tier)??2):u.size?1.25*u.size:1.36;
    return V.height(u.x,u.z)+offset;
  }
  Object.assign(game.Sim.prototype,{
    beam(side,origin,target,tier,source,mech){
      const kind=tier===16||tier===14&&['rifle','penetration'].includes(source)?'rail':tier===13?'arc':'laser';
      this.emit('beam',{uid:++this.shotNumber,side,tier,kind,source,mech,
        heavy:source==='mech'||source==='support',armor:this.k[1-side].ram===target,
        x:origin.x,y:origin.y,z:origin.z,tx:target.x,ty:height(target),tz:target.z});
    },
    penetrate(side,origin,primary,tier,damage){
      // The first impact defines the line. Only continue forward, without
      // turning or hitting the original unit twice. Wrecks stop the slug.
      const dx=primary.x-origin.x,dz=primary.z-origin.z,len=Math.hypot(dx,dz);
      if(len<.01)return;
      const hits=[];
      const consider=u=>{
        if(!u||u.s===side||u.dead||u===primary)return;
        const x=u.x-primary.x,z=u.z-primary.z;
        const distance=(x*dx+z*dz)/len;
        if(distance<.1||distance>7||Math.abs(x*dz-z*dx)/len>(u.size?.78:1.38))return;
        if(!game.wreckBlocks(primary.x,primary.z,u.x,u.z,this.obstacles))hits.push({distance,u});
      };
      for(const u of this.men)consider(u);
      for(const m of this.mechs)consider(m);
      const enemy=this.k[1-side];
      consider(enemy.ram);
      let from=primary;
      for(const {u} of hits.sort((a,b)=>a.distance-b.distance).slice(0,tier===16?2:1)){
        this.beam(side,{x:from.x,y:height(from),z:from.z},u,tier,'penetration');
        if(u===enemy.ram)this.batter(enemy,damage);
        else this.hurt(u,damage,0,0,0);
        from=u;
      }
    },
    arc(side,primary,tier,damage,count){
      const used=[primary];
      for(let i=0;i<count;i++){
        const from=used[i];
        let nearest=3.75**2,next=null;
        for(const u of this.men){
          if(u.s===side||u.dead||used.includes(u))continue;
          const dist=(u.x-from.x)**2+(u.z-from.z)**2;
          if(dist<nearest&&!game.wreckBlocks(from.x,from.z,u.x,u.z,this.obstacles)){
            nearest=dist;next=u;
          }
        }
        if(!next)break;
        used.push(next);
        this.beam(side,{x:from.x,y:height(from),z:from.z},next,tier,'chain');
        this.hurt(next,damage,0,0,0);
      }
    },
    gunRun(team,target,tier){
      const body=team.hardware[game.flights[tier]],heavy=tier===16,enemy=this.k[1-team.i];
      const origin=game.airMuzzle(body);
      enemy.threats.patriot=true;
      this.emit('burst',{uid:++this.shotNumber,side:team.i,air:true,tier,...origin,
        tx:target.x,ty:height(target),tz:target.z});
      const radius=heavy?6.1:4.9;
      this.emit('boom',{side:team.i,tier,x:target.x,y:height(target),z:target.z});
      this.blastHardware(enemy,target.x,height(target),target.z,radius,heavy?126:94);
      if(enemy.ram&&Math.hypot(enemy.ram.x-target.x,enemy.ram.z-target.z)<4)this.batter(enemy,heavy?230:147);
      for(const u of this.men){
        if(u.dead||u.s===team.i)continue;
        const dx=u.x-target.x,dz=u.z-target.z,d=Math.hypot(dx,dz);
        if(d<radius)this.hurt(u,(heavy?173:120)*(1-.58*d/radius),dx/(d||1),dz/(d||1),4);
      }
    },
    // Late in the war each side fields more machines and fewer riflemen.
    mechLimit(){return this.day>=15?4:this.day>=13?3:2},
    deliverMech(side,tier){
      const active=this.mechs.filter(m=>m.s===side&&!m.dead);
      if(active.length>=this.mechLimit()){
        // Keep the most advanced hulls and repair the weaker one in place.
        const m=active.sort((a,b)=>a.tier-b.tier||a.hp-b.hp)[0];
        if(tier===16&&m.tier!==16){m.ammo=specs[16].magazine;m.reload=0}
        m.tier=Math.max(tier,m.tier);
        m.max=m.hp=specs[m.tier].hp;
        m.burst=0;
        this.emit('refit',{side,tier:m.tier,x:m.x,z:m.z});
        return m;
      }
      const dir=side?-1:1,x=dir*(2-V.GATE_X),z=[-5,3,-9,7].find(lane=>!active.some(a=>Math.abs(a.z-lane)<2))??-5;
      const hp=specs[tier].hp;
      const m={uid:++this.bodyNumber,kind:'mech',s:side,tier,x,z,px:x,pz:z,hp,max:hp,
        burst:0,
        yaw:dir*Math.PI/2,pitch:0,dead:false,walk:0,mv:0,atk:9,hurt:9,born:0,cd:.4};
      if(tier===16){m.ammo=specs[tier].magazine;m.reload=0}
      this.mechs.push(m);
      return m;
    },
    hitMech(m,damage){
      if(m.dead)return;
      m.hp=Math.max(0,m.hp-damage);m.hurt=0;
      if(m.hp>0)return;
      m.dead=true;
      this.stats.hardwareLost++;
      this.emit('unitdown',{side:m.s,uid:m.uid,x:m.x,y:height(m),z:m.z,kind:'mech'});
    },
    mechStep(dt){
      if(this.phase!=='war'||!this.mechs.length)return;
      for(const m of this.mechs){
        if(m.dead)continue;
        m.px=m.x;m.pz=m.z;m.hurt+=dt;m.atk+=dt;m.born+=dt;
        if(this.offline(m.s)){m.mv=0;continue}
        m.cd-=dt;
        const stats=specs[m.tier],dir=m.s?-1:1,team=this.k[m.s],enemy=this.k[1-m.s];
        let target=null,best=Infinity;
        const consider=(u,bonus)=>{
          if(!u||u.dead||u.s===m.s)return;
          const d=Math.hypot(u.x-m.x,u.z-m.z);
          if(d>stats.reach||d-bonus>=best||game.wreckBlocks(m.x,m.z,u.x,u.z,this.obstacles))return;
          target=u;best=d-bonus;
        };
        const escort=m.tier===16;
        let air=false;
        if(escort){
          if(m.reload>0){
            m.reload=Math.max(0,m.reload-dt);
            if(m.reload<=1e-6){m.reload=0;m.ammo=stats.magazine}
          }
          // Track the most urgent live drone in the local airspace. A
          // different escort or the HQ battery can already have killed it.
          if(!team.rout)for(const p of this.shots){
            if(!p.drone||p.s===m.s||p.done)continue;
            const d=Math.hypot(p.x-m.x,p.y-height(m),p.z-m.z);
            const urgency=d-(p.diving?stats.reach:0);
            if(d<=stats.reach&&urgency<best){target=p;best=urgency}
          }
          air=!!target;
          // With a clear sky the twin guns work the ground. Drones keep
          // their own three-round magazine and always take priority.
          if(!air&&!team.rout){
            const near=u=>{
              if(!u||u.dead||u.s===m.s)return;
              const d=Math.hypot(u.x-m.x,u.z-m.z);
              if(d>stats.ground||d>=best||game.wreckBlocks(m.x,m.z,u.x,u.z,this.obstacles))return;
              target=u;best=d;
            };
            for(const other of this.mechs)near(other);
            if(!target)near(enemy.ram);
            if(!target)for(const u of this.men)near(u);
          }
        }else if(!team.rout){
          consider(enemy.ram,m.tier>=14?13:4);
          // Machines seek each other out before they turn on infantry.
          for(const other of this.mechs)consider(other,m.tier>=14?10:6);
          for(const u of this.men)consider(u,0);
        }
        // Walkers escort the assault. Only infantry and tanks can breach a gate.
        const facing=target?Math.atan2(target.x-m.x,target.z-m.z):(team.rout?-dir:dir)*Math.PI/2;
        const turn=Math.atan2(Math.sin(facing-m.yaw),Math.cos(facing-m.yaw));
        const slew=dt*(escort?11:4.5);
        m.yaw+=clamp(turn,-slew,slew);
        let pitch=escort?.19:0;
        if(target){
          const pivot=V.height(m.x,m.z)+(game.mechPivot?.(m.tier)??2.3);
          pitch=Math.atan2((air?target.y:height(target))-pivot,Math.hypot(target.x-m.x,target.z-m.z));
        }
        const elevation=dt*(escort?8:3);
        m.pitch+=clamp(pitch-m.pitch,-elevation,elevation);
        if(target&&Math.abs(turn)<.14&&Math.abs(pitch-m.pitch)<.06&&m.cd<=0&&(!air||m.ammo)){
          m.atk=0;m.cd=escort&&!air?stats.volley:stats.interval;
          const muzzle=barrel=>game.mechMuzzle?.(m,barrel)||{x:m.x,y:height(m),z:m.z};
          if(air){
            target.done=true;this.stats.intercepts++;
            if(!--m.ammo)m.reload=stats.reload;
            const end={side:m.s,tx:target.x,ty:target.y,tz:target.z};
            this.emit('intercept',{...target.meta,escort:true,...muzzle(-1),...end});
            this.emit('burst',{uid:++this.shotNumber,mech:m,tier:m.tier,...muzzle(1),...end});
          }else if(m.tier===14&&target===enemy.ram){
            // Commit one physical rocket. The existing hull sweep resolves
            // travel, facing, damage and misses independently of the suit.
            const {x,y,z}=game.mechRocketMuzzle?.(m)||muzzle();
            const tx=target.x,ty=height(target),tz=target.z,range=Math.hypot(tx-x,tz-z);
            const launch={uid:++this.shotNumber,side:m.s,x,y,z,tx,ty,tz,duration:Math.max(.12,range/32)};
            m.burst=0;
            this.atRounds.push({...launch,px:x,py:y,pz:z,x0:x,y0:y,z0:z,t:0,
              yaw:Math.atan2(tx-x,tz-z),pitch:Math.atan2(ty-y,range),tier:m.tier});
            this.emit('atshot',launch);
          }else{
            m.burst=(m.burst+1)%(m.tier===14?6:3);
            if(m.burst)m.cd=.1;
            this.emit('burst',{uid:++this.shotNumber,side:m.s,mech:m,tier:m.tier,...muzzle(),
              tx:target.x,ty:height(target),tz:target.z});
            if(target===enemy.ram)this.batter(enemy,stats.antiTank);
            else this.hurt(target,stats.damage,0,0,0);
          }
        }
        if(escort||(!target&&Math.abs(turn)<.3)){
          // The rover covers the approach to its own gate. A dog waits for
          // its infantry escort to catch up before it crosses open ground.
          let stop=V.GATE_X-5;
          if(m.tier===11)stop=13-V.GATE_X;
          if(escort&&team.ram)stop=dir*team.ram.x-1.8;
          else if(m.tier===12||escort){
            stop=4-V.GATE_X;
            for(const u of this.men)if(u.s===m.s&&!u.dead)stop=Math.max(stop,dir*u.x+1.5);
            stop=Math.min(stop,V.GATE_X-5);
          }
          const travel=team.rout?-stats.speed*dt:clamp(stop-dir*m.x,escort?-stats.speed*dt:0,stats.speed*dt);
          m.x=dir*clamp(dir*m.x+travel,2-V.GATE_X,V.GATE_X-5);
          game.routeWreck(m,m.x,m.z,dt,this.obstacles);
        }
        const distance=Math.hypot(m.x-m.px,m.z-m.pz);
        m.walk+=distance;
        m.mv+=((distance>.005?1:0)-m.mv)*Math.min(1,dt*10);
      }
      this.mechs=this.mechs.filter(m=>!m.dead);
    }
  });
})(globalThis.WG);

// Reserve a single order during the frozen report. Only advancing the day
// spends the quote. Trucks, escrowed deals and HQ damage always persist.
((game)=>{
  'use strict';
  const orders={
    nuke:{name:'Nuclear reset',fraction:.10,minimum:140,cooldown:3},
    emp:{name:'EMP',fraction:.05,minimum:70,cooldown:2}
  };
  Object.assign(game.Sim.prototype,{
    operationQuote(kind){
      const order=Object.hasOwn(orders,kind)&&orders[kind];
      if(!order)return null;
      const cost=Math.max(order.minimum,Math.round((this.phase==='dawn'?this.operationBudget:this.purse)*order.fraction));
      const reason=this.phase!=='dawn'?'Available between days':
        this.day<this.operationReady?'Ready after day '+this.operationReady:
        this.purse-cost<this.breadMin()+4?'Keep enough cash to load a truck':'';
      return {kind,cost,reason,name:order.name};
    },
    selectOperation(kind){
      if(this.phase!=='dawn')return false;
      if(this.operation?.kind===kind){this.operation=null;return true}
      const quote=this.operationQuote(kind);
      if(!quote||quote.reason){
        this.emit('deny',{text:quote?.reason||'Unknown order'});return false;
      }
      this.operation=quote;
      return true;
    },
    executeOperation(){
      const order=this.operation;
      if(!order)return;
      this.operation=null;
      const {kind,cost}=order,reset=kind==='nuke';
      this.purse-=cost;
      this.operationReady=this.day-1+orders[kind].cooldown;
      this.fallout=reset?15:0;
      this.emp=reset?0:8;
      this.stats.hardwareLost+=this.mechs.filter(m=>!m.dead).length;
      for(const m of this.mechs)m.dead=true;
      this.mechs.length=0;
      if(reset){
        const casualties=this.k[0].alive+this.k[1].alive;
        this.stats.dead+=casualties;this.today.dead+=casualties;
        this.men.length=this.shots.length=this.atRounds.length=this.tankRounds.length=0;
        this.hulks.length=this.wreckage.length=0;
        this.obstacles=game.solidWrecks;
        this.front=this.lead=0;
        this.frontLine.fill(0);
        this.warned.fill(false);
        // Throw away references to the old wave in the targeting grids.
        this.cells=this.strips=null;
      }else{
        // EMP fries active guidance, not inert shells or unguided AT rounds.
        this.shots=this.shots.filter(p=>!p.drone&&!p.missile);
      }
      for(const k of this.k){
        if(k.ram){k.ram.dead=true;this.stats.hardwareLost++;k.ram=null}
        k.ramT=Math.max(k.ramT,reset?12:8);
        for(const [id,b] of Object.entries(k.hardware)){
          if(id==='ciws'||id==='launcher')continue;
          if(!b.dead){this.stats.hardwareLost++;this.retire(k,b)}
          delete k.hardware[id];
        }
        for(const key in k.air)k.air[key]=k.airTier[key]=0;
        if(reset)k.batteries={};
        k.focus=null;k.rapid=k.droneQueue=k.droneFire=k.fire=k.burst=0;
        k.supply.droneQueue.length=0;
        if(!reset)continue;
        // Both sides start mobilizing again, with no pre-strike stock.
        for(const q of Object.values(k.supply))q.length=0;
        k.atKits.length=0;
        Object.assign(k,{alive:0,queue:24,acc:0,shields:0,blades:0,powder:0,
          atDelay:0,rally:0,plague:0,rout:0,decon:0,freeze:0,brickTier:0});
      }
      this.emit('operation',{kind,cost});
    },
    hazardStep(dt){
      if(this.emp>0)this.emp=this.emp<=dt+1e-7?0:this.emp-dt;
      if(this.fallout>0){
        const seconds=Math.min(dt,this.fallout);
        for(const u of this.men){
          if(u.dead||this.k[u.s].decon>0)continue;
          // One HP pulse per second avoids a continuous damage flash.
          u.exposure=(u.exposure||0)+seconds;
          if(u.exposure>=1-1e-7){
            u.exposure-=1;
            this.hurt(u,u.exo>=12&&!this.offline(u.s)?1:4,0,0,0);
          }
        }
        this.fallout=this.fallout<=dt+1e-7?0:this.fallout-dt;
      }
      for(const k of this.k)if(k.decon>0)k.decon=k.decon<=dt+1e-7?0:k.decon-dt;
    }
  });
})(globalThis.WG);
