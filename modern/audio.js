// Tactical mix. The controller forwards each simulation event, then plays its UI cues.
// Unit IDs refer to mono WAVs in the embedded asset bank.
((WG) => {
  'use strict';
  const factions = ['east','west'];
  const trucks = ['truck-logistics','truck-weapons','truck-protection','truck-firepower'];
  const support = {6:'medevac',7:'airlift',8:'rover',9:'medic',10:'rover'};
  const clamp = (v,lo=0,hi=1) => Math.min(hi,Math.max(lo,v));
  const random = (lo,hi) => lo + (hi-lo)*Math.random();
  const buffers = new Map(), cooldowns = new Map(), voices = new Set();
  let ctx, master, world, ui, noise, rotor, air = [], warming = null;
  let muted = false, initialized = false, paused = true, lastSim, lastUpdate = -10;
  let intensity = 0, tension = 0, uiUntil = 0;
  // Output trim on each side of the peak protector. Small-arms fire has to
  // carry on a phone speaker, and the guard below still rounds the peaks.
  const LEVEL = 1, OUTPUT = .82;
  const apple = typeof navigator!=='undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent||'') ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1));
  let carrier = null;
  const canPlay = () => ctx && !muted && !document.hidden && ctx.state!=='closed';
  const running = () => !paused && WG.game?.mode!=='title';
  const now = () => ctx.currentTime;
  function ready(key, seconds) {
    if (now() < (cooldowns.get(key) || 0)) return false;
    cooldowns.set(key, now()+seconds);
    return true;
  }

  function channel(parent,level=1) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(parent);
    return node;
  }
  function stereo(parent,pan,end=pan,t=0,seconds=0) {
    if (!ctx.createStereoPanner) return parent;
    const node = ctx.createStereoPanner();
    node.pan.value = clamp(pan,-1,1);
    if (seconds>0 && end!==pan) {
      node.pan.setValueAtTime(node.pan.value,t);
      node.pan.linearRampToValueAtTime(clamp(end,-1,1),t+seconds);
    }
    node.connect(parent);
    return node;
  }
  function filter(type,hz,q=.7) {
    const node=ctx.createBiquadFilter();
    node.type=type;node.frequency.value=hz;node.Q.value=q;
    return node;
  }
  function trim(node,value,smoothing=.04) {
    node.gain.setTargetAtTime(value,now(),smoothing);
  }
  // AudioContext creation and resumption are restricted to a player gesture.
  function init() {
    initialized=true;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if (!Audio || muted || document.hidden) return;
    try {
      if (!ctx) {
        ctx=new Audio({latencyHint:'interactive'});
        const protector=ctx.createDynamicsCompressor();
        protector.threshold.value=-10;
        protector.knee.value=5;
        protector.ratio.value=12;
        protector.attack.value=.003;
        protector.release.value=.16;
        // Leave normal signals untouched. A simultaneous volley and crash
        // can outrun compressor attack, so round only the highest peaks.
        if(ctx.createWaveShaper){
          const guard=ctx.createWaveShaper(), curve=new Float32Array(1025);
          for(let i=0;i<curve.length;i++){
            const x=i/256-2, a=Math.abs(x);
            curve[i]=a<=.7?x:Math.sign(x)*(.7+.24*Math.tanh((a-.7)/.24));
          }
          guard.curve=curve;
          guard.connect(ctx.destination);
          protector.connect(channel(guard,OUTPUT));
        }else protector.connect(channel(ctx.destination,OUTPUT));
        master=channel(protector,LEVEL);
        const rumbleCut=filter('highpass',37);
        rumbleCut.connect(master);
        world=channel(rumbleCut,0);
        ui=channel(master);
        noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*4.8),ctx.sampleRate);
        const pcm=noise.getChannelData(0);
        for(let i=0;i<pcm.length;i++)pcm[i]=random(-1,1);
        document.addEventListener('visibilitychange',sync);
        paused=WG.game?.mode==='title'||!!WG.game?.paused;
        sync();
      }
      if (ctx.state!=='running') ctx.resume().then(sync).catch(()=>{});
      route(true);
      prepare();
    } catch { /* Audio may be unavailable in an embedded or restricted view. */ }
  }
  // One second of 16-bit silence at the mix rate, so iOS keeps its output format.
  function silence(rate) {
    const n=Math.round(rate), wav=new DataView(new ArrayBuffer(44+n*2));
    const text=(at,word)=>{for(let i=0;i<word.length;i++)wav.setUint8(at+i,word.charCodeAt(i));};
    text(0,'RIFF');wav.setUint32(4,36+n*2,true);text(8,'WAVEfmt ');
    wav.setUint32(16,16,true);wav.setUint16(20,1,true);wav.setUint16(22,1,true);
    wav.setUint32(24,n,true);wav.setUint32(28,n*2,true);wav.setUint16(32,2,true);wav.setUint16(34,16,true);
    text(36,'data');wav.setUint32(40,n*2,true);
    return URL.createObjectURL(new Blob([wav.buffer],{type:'audio/wav'}));
  }
  // iPhones and iPads play Web Audio on the ringer channel, so the silent
  // switch mutes the whole game. Ask for the media channel where the page may,
  // and otherwise hold it open with a silent media element. An embedded frame
  // (itch.io, a shared preview) cannot set the session type itself.
  function route(on) {
    try {
      const session=navigator.audioSession;
      if (on && session && session.type!=='playback') session.type='playback';
    } catch { /* Not offered here. */ }
    if (!apple || !ctx) return;
    try {
      if (on) {
        if (!carrier) {
          carrier=document.createElement('audio');
          carrier.loop=true;carrier.preload='auto';
          carrier.setAttribute('playsinline','');
          carrier.setAttribute('x-webkit-airplay','deny');
          carrier.disableRemotePlayback=true;
          carrier.src=silence(ctx.sampleRate);
        }
        if (carrier.paused) carrier.play()?.catch(()=>{});
      } else if (carrier && !carrier.paused) carrier.pause();
    } catch { /* The game stays playable without it. */ }
  }
  // A call, an alarm or a trip to another app can leave the context suspended
  // or interrupted. Any later tap or key press brings the sound back.
  function wake() {
    if (!initialized || muted || document.hidden) return;
    if (!ctx) return init();
    if (ctx.state!=='running' && ctx.state!=='closed') ctx.resume().then(sync).catch(()=>{});
    route(true);
  }
  for (const type of ['pointerup','touchend','click','keydown']) document.addEventListener(type,wake,true);

  // Decode outside the frame loop. Warm in pairs and reuse one buffer per asset.
  function load(id) {
    if (buffers.has(id)) return buffers.get(id);
    const url=window.unitSounds?.[id];
    if (!url) return Promise.resolve(null);
    const request=Promise.resolve().then(()=>{
      const raw=atob(url.slice(url.indexOf(',')+1));
      const bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      return ctx.decodeAudioData(bytes.buffer);
    }).catch(()=>null);
    buffers.set(id,request);
    return request;
  }
  function prepare() {
    if (!ctx || !window.unitSounds) return;
    if(warming) return warming;
    warming=(async()=>{
      const ids=Array.from(new Set(['ciws-burst',...trucks,'east-rifle','west-rifle',...Object.keys(window.unitSounds)]));
      for(let i=0;i<ids.length;i+=2) {
        await Promise.all(ids.slice(i,i+2).map(load));
      }
    })();
    return warming;
  }

  // Wind on both sides, distant activity below it, rain above it. No music.
  function weather(active) {
    if (active && !air.length) {
      for(const [hz,pan,q] of [[380,-.68,.83],[635,.67,.99],[116,0,.7],[3440,-.22,.58]]) {
        const gain=channel(stereo(world,pan),0);
        const src=ctx.createBufferSource(), eq=filter('bandpass',hz,q);
        src.buffer=noise;src.loop=true;src.playbackRate.value=random(.83,1.17);
        src.connect(eq).connect(gain);
        src.start(now(),random(0,4));
        air.push({gain,src});
      }
      lastUpdate=-10;
    } else if (!active && air.length) {
      for (const a of air) {
        trim(a.gain,0,.027);
        a.src.stop(now()+.16);
      }
      air=[];
    }
  }
  function stopVoice(v) {
    if (!voices.delete(v)) return;
    const t=now(), level=v.gain.gain.value;
    v.gain.gain.cancelScheduledValues(t);
    v.gain.gain.setValueAtTime(level,t);
    v.gain.gain.linearRampToValueAtTime(0,t+.033);
    if(v.src) v.src.stop(t+.037);
  }
  function sync() {
    if (!ctx || !master) return;
    const enabled=canPlay(), active=enabled&&running();
    if(!enabled) route(false);
    else {
      if(ctx.state!=='running') ctx.resume().then(sync).catch(()=>{});
      if(carrier?.paused) route(true);
    }
    trim(master,enabled?LEVEL:0,.012);
    trim(world,active?1:0,.026);
    if(!active) {
      for (const v of voices) stopVoice(v);
      cooldowns.clear();
    }
    weather(active);
  }
  function setMuted(value) {
    muted=!!value;
    if(!muted && initialized) init();
    sync();
  }
  function focus(seconds) {
    // Leave room for a radio message or warning above the battle.
    uiUntil=Math.max(uiUntil,now()+seconds);
    if (running()) trim(world,.44,.022);
  }
  function update(dt,state={}) {
    if (!ctx) return;
    const sim=WG.game?.sim;
    const stopped=!!(state.paused||state.over||WG.game?.mode==='title'||WG.game?.mode==='over');
    if (sim!==lastSim) {
      lastSim=sim;
      for (const v of voices) stopVoice(v);
      cooldowns.clear();
      lastUpdate=-10;
    }
    if(stopped!==paused){paused=stopped;sync();}
    if(!canPlay() || !running() || now()-lastUpdate<.085) return;
    lastUpdate=now();
    intensity=clamp(state.intensity||0);
    tension=clamp(state.tension||0);
    const t=now(), rain=clamp(state.rain||0), dusk=clamp(state.day||0);
    const levels=[
      .062+.017*Math.sin(.51*t)+.018*rain,
      .037+.012*Math.sin(.74*t+.58)+.01*dusk,
      .042*intensity+.034*tension,.034*rain
    ];
    for(let i=0;i<air.length;i++) trim(air[i].gain,levels[i],.29);
    // Follow visible units, projectiles and wreckage through camera turns.
    // Reuse this low-rate mix tick and let Web Audio smooth the motion.
    let audiblePatrols=0;
    for(const voice of voices)if(voice.track) {
      const {source,pan,eq}=voice.track;
      if(voice.body?.dead||source.done||(voice.unit==='tank'&&sim?.k?.[voice.side]?.ram!==source)) {
        stopVoice(voice);continue;
      }
      const loc=locate(voice.wreck?(WG.crashPose?.(source)||source):source);
      if(voice.orbit) {
        if(!searching(source)||sim.disabled?.(voice.side,voice.electronic)){
          stopVoice(voice);continue;
        }
        audiblePatrols|=1<<voice.side;
        voice.src.playbackRate.setTargetAtTime(.92+.071*Math.sin(t*3.1+source.uid),t,.15);
      }
      if(pan)pan.setTargetAtTime(loc.pan,t,.036);
      eq.frequency.setTargetAtTime(Math.min(loc.hz,ctx.sampleRate*.45),t,.046);
    }
    // One quiet motor per side, even when many drones circle at once.
    if(audiblePatrols!==3 && sim?.shots)for(const p of sim.shots) {
      const side=p.side??p.s, electronic=p.slot===1?1:2;
      if((audiblePatrols & (1<<side))||!searching(p)||sim.disabled?.(side,electronic))continue;
      audiblePatrols|=1<<side;
      sample('swarm',p,.138,{key:'orbit:'+side,gap:.38,priority:1,electronic,
        orbit:true,travel:1,cut:110,length:9,hold:.95});
    }
    trim(world,t<uiUntil?.44:1,t<uiUntil?.022:.16);
  }

  function searching(p) {
    return p.drone&&!p.done&&!p.diving&&(p.loitering||p.searching);
  }
  // Crossfade the steady section of the swarm recording once. No motor
  // restart, rewind click or repeated launch transient during a long search.
  function motorLoop(buffer) {
    if(rotor)return rotor;
    const hz=buffer.sampleRate, length=Math.round(hz*1.09);
    const offset=Math.round(hz*.673), fade=Math.round(hz*.187);
    if(buffer.length<offset+length+fade)return buffer;
    rotor=ctx.createBuffer(1,length,hz);
    const raw=buffer.getChannelData(0), out=rotor.getChannelData(0);
    out.set(raw.subarray(offset,offset+length));
    for(let i=0;i<fade;i++){
      const w=.5-.5*Math.cos(Math.PI*i/fade);
      out[i]=raw[offset+length+i]*(1-w)+out[i]*w;
    }
    return rotor;
  }

  // Camera-relative balance. Distant sounds are quieter and lose high frequencies.
  function locate(e) {
    const cam=WG.game?.R?.cam;
    const dx=(e.x ?? (e.side?35:-35))-(cam?.x||0);
    const dz=(e.z ?? 7)-(cam?.z||0);
    const angle=cam?.yaw||0, distance=clamp(cam?.dist||112,24,155);
    const horizontal=dx*Math.cos(angle)-dz*Math.sin(angle);
    const pan=clamp(horizontal/(distance*.5+10),-.84,.84);
    const near=1/(1+Math.hypot(dx,dz)/(.62*distance+19));
    return {pan,volume:.46+.65*near,hz:2300+9500*near};
  }

  // Samples have independent limits for infantry, armor, logistics and flybys.
  // Reserve a voice at request time so a burst cannot get queued behind decoding.
  function sample(id,e,level,opts={}) {
    if (!canPlay() || !running() || !id || !window.unitSounds?.[id]) return;
    const {key=id,gap=1.1,priority=1,delay=0,offset=0,electronic=0,unit}=opts;
    const side=e.side??e.s, sim=WG.game?.sim, team=sim?.k?.[side];
    const body=unit==='tank'?team?.ram:unit&&team?.hardware?.[unit];
    if(body?.dead)return;
    if(!ready('unit:'+key,gap)) return;
    if(voices.size>=7) {
      const quiet=Array.from(voices).find(v=>v.priority<priority);
      if(!quiet) return;
      stopVoice(quiet);
    }
    const loc=locate(body||e);
    const v={gain:ctx.createGain(),side,priority,electronic,requested:now(),unit,body,
      uid:opts.travel?e.uid:undefined,at:e.type==='atshot',orbit:opts.orbit,wreck:opts.wreck};
    voices.add(v);
    load(id).then(buffer=>{
      if (!buffer || !canPlay() || !running() || !voices.has(v) || now()-v.requested>.42) {
        voices.delete(v);return;
      }
      const t=now()+delay;
      const src=v.src=ctx.createBufferSource();
      src.buffer=opts.orbit?motorLoop(buffer):buffer;
      src.loop=!!opts.orbit;
      const rate=(opts.rate||1)*random(.944,1.054), endRate=rate*(opts.glide||1);
      const length=opts.orbit?opts.length:
        Math.min(opts.length||Infinity,(buffer.duration-offset)/Math.max(rate,endRate));
      if(length<.025){voices.delete(v);return;}
      src.playbackRate.setValueAtTime(rate,t);
      if(endRate!==rate)src.playbackRate.exponentialRampToValueAtTime(endRate,t+length);
      const rounds=v.at?sim?.atRounds:sim?.shots;
      const tracked=body||opts.wreck||(opts.orbit?e:opts.travel&&e.uid!=null&&rounds?.find(p=>p.uid===e.uid));
      const target=opts.travel&&e.tx!=null?locate({x:e.tx,z:e.tz}):loc;
      const end=tracked?loc.pan:loc.pan+(target.pan-loc.pan)*(opts.travel||0);
      const start=opts.departure?loc.pan*.18:loc.pan;
      const pan=stereo(world,start,end,t,length*.9);
      const volume=level*(opts.dive?target:loc).volume;
      const eq=filter('lowpass',Math.min(loc.hz,ctx.sampleRate*.45));
      if(tracked)v.track={source:tracked,pan:pan.pan,eq};
      v.gain.gain.setValueAtTime(0,t);
      v.gain.gain.linearRampToValueAtTime(volume,t+(opts.dive?length*.61:opts.orbit?.243:.006));
      v.gain.gain.linearRampToValueAtTime(volume,t+length*(opts.hold??(opts.dive?.94:.68)));
      v.gain.gain.linearRampToValueAtTime(0,t+length);
      const source=opts.cut?src.connect(filter('highpass',opts.cut)):src;
      source.connect(eq).connect(v.gain).connect(pan);
      src.onended=()=>voices.delete(v);
      src.start(t,offset);src.stop(t+length);
    });
  }

  // Hand the motor off to the dive, then cut it at the actual collision.
  // A CIWS hit terminates this one sound even when the burst has several drones.
  function stopFlight(e) {
    if(e.uid!=null)for(const v of voices)if(v.uid===e.uid&&v.at===(e.type==='athit'))stopVoice(v);
  }
  function payload(e) {
    if(e.drone||e.tier===7||e.tier===8)return 'drone';
    if(e.rocket||e.tier===6)return 'rocket';
    if(e.missile||e.tier>=9)return 'missile';
    return 'shell';
  }
  function launch(e) {
    if(!running())return;
    const kind=payload(e);
    if(kind==='drone'){
      // Skip the carrier's percussive intro. The rack motors and propellers
      // accelerate away from the launch point without a gun report.
      const rack=e.slot!==1;
      sample(rack?'swarm-carrier':'drone',e,rack?.274:.231,{
        key:'launch-'+kind,gap:.43,priority:2,electronic:rack?2:1,
        offset:rack?.91:.18,length:.83,rate:.89,glide:1.31,cut:204,travel:.38
      });
    }else if(kind==='missile'){
      if(!ready('pylon',.383))return;
      // Release pin, ignition, then a turbine rush moving with the missile.
      const loc=locate(e), {hiss,pulse}=fx(world,loc.pan,loc.volume);
      hiss(0,.055,4130,.251,.001);
      pulse(.003,.102,481,171,.082,.002,'triangle');
      hiss(.024,.372,780,.251,.046,'bandpass',3620);
      sample('jet',e,.234,{key:'air-exhaust',gap:.37,priority:2,electronic:2,
        offset:.957,length:Math.min(.821,e.duration||.821),rate:1.52,glide:.59,cut:241,travel:.71});
    }else if(kind==='rocket'){
      sample('himars',e,.308,{gap:.718,priority:2,electronic:2,
        length:Math.min(1.21,e.duration||1.21),rate:.967,glide:.765,travel:.55});
    }else{
      sample(e.tier===5?'howitzer':'mortar',e,.308,
        {key:'artillery',gap:.673,priority:2,length:1.013});
      const loc=locate(e);
      play('shot',{pan:loc.pan,gain:.8*loc.volume});
    }
  }
  // One rotary burst per firing solution. Both batteries can answer a volley
  // together. Start deeper into the sample for each half of a split volley.
  function ciwsBurst(e,sim) {
    if(!running()||sim.offline?.(e.side))return;
    const delay=e.fireDelay||0;
    sample('ciws-burst',e,delay?.253:.342,{
      key:'ciws:'+e.side+(delay?':follow':''),gap:.055,priority:4,unit:'ciws',electronic:1,
      delay,offset:(e.paired||delay) ? .06 : 0,rate:e.side?1.04:.97,hold:.62
    });
  }
  function impact(e) {
    stopFlight(e);
    const kind=payload(e);
    if(!running()||!ready('impact',kind==='drone'?.145:.242))return;
    const loc=locate(e);
    const {hiss,pulse,blast}=fx(world,loc.pan,loc.volume);
    if(kind==='drone'){
      // A small, sharp detonation, shorter than a shell or rocket impact.
      hiss(0,.156,2430,.327,.002);
      pulse(0,.332,159,49,.178,.005);
      hiss(.019,.481,527,.726,.026,'lowpass');
    }else if(kind==='rocket'){
      // Heavy, staggered ground shock with a rolling tail.
      hiss(0,.381,1740,.473,.006,'lowpass');
      pulse(0,.976,89,32,.249,.011);
      hiss(.048,1.282,497,.916,.043,'lowpass',143);
      pulse(.139,.636,73,35,.164,.01);
    }else if(kind==='missile'){
      // Sharp fragmentation crack and a delayed, tighter pressure wave.
      pulse(0,.111,887,137,.097,.002,'triangle');
      hiss(.001,.215,4110,.354,.001,'bandpass',737);
      pulse(.029,.519,146,48,.236,.006);
      hiss(.041,.738,1420,.658,.019,'lowpass',179);
      hiss(.145,.195,3050,.158,.002);
    }else blast(0,.699);
  }
  function unitDown(e) {
    // Engine voices belong to a specific side and role. A missile already
    // in flight continues to sound even if its launching aircraft is lost.
    const role={gunship:'heli',airlift:'evac',medevac:'evac'}[e.kind]||e.kind;
    for(const v of voices)if(v.unit&&v.unit===role&&v.side===e.side&&
      (!v.body||e.uid==null||v.body.uid===e.uid))stopVoice(v);
    if(!running()||!ready(e.air?'air-loss':'ground-loss',e.air?.637:.4))return;
    const loc=locate(e), {hiss,pulse,clack}=fx(world,loc.pan,loc.volume);
    if(e.air) {
      // A tearing airframe, a turbine or rotor spinning down and debris.
      const jet=role==='jet', id=jet?'jet':role==='heli'||role==='quad'?'gunship':role==='ac130'||role==='carrier'?'airlift':
        e.kind==='airlift'?'airlift':'medevac';
      const wreck=WG.game?.sim?.wreckage?.find(w=>w.uid===e.uid);
      sample(id,e,.249,{key:'engine-loss',gap:.604,priority:3,rate:1.15,wreck,
        offset:jet?1.215:.813,glide:jet?.22:.34,length:wreck?.duration||1.1,hold:.57});
      hiss(0,.233,3690,.356,.003,'bandpass',627);
      pulse(.014,.27,313,101,.118,.004);
      hiss(.028,.871,1630,.461,.028,'bandpass',381);
      pulse(.043,1.138,jet?1360:604,64,.071,.076,'triangle');
      hiss(.294,.418,2320,.183,.007);
      hiss(.472,.682,587,.436,.033,'lowpass');
    } else {
      // A smaller chassis buckles and the electric drive winds down.
      pulse(0,.275,195,61,.149,.003);
      hiss(.005,.357,1390,.424,.007,'lowpass');
      clack(.059,.712);
      pulse(.075,.586,role==='medic'?867:442,48,.089,.031,'triangle');
      hiss(.201,.193,3430,.118,.009);
    }
  }
  function crash(e) {
    for(const v of voices)if(v.wreck&&v.wreck.uid===e.uid)stopVoice(v);
    if(!running()||!ready('crash',.273))return;
    // The heavy impact belongs only to the point where debris hits the ground.
    const loc=locate(e), {hiss,pulse,clack}=fx(world,loc.pan,loc.volume);
    pulse(0,.914,93,36,.236,.008);
    hiss(.002,.271,1580,.451,.005,'lowpass');
    hiss(.024,1.347,486,.928,.067,'lowpass',138);
    clack(.194,.527);
    hiss(.279,.427,2320,.138,.02);
  }
  function tankShot(e) {
    if(!running()||!ready('cannon:'+e.side,.49))return;
    const loc=locate(e);
    // Keep the report at the muzzle. The breech cycles after recoil while
    // the simulation independently decides whether and where a round hits.
    sample('west-tank',e,.318,{key:'tank-gun:'+e.side,gap:.49,priority:3,
      offset:.029,length:.458,hold:.14,rate:e.side?1.035:.903});
    const {pulse,hiss,clack}=fx(world,loc.pan,loc.volume);
    hiss(0,.129,2030,.374,.001);
    pulse(.002,.386,129,41,.244,.004);
    clack(.325,.317);
  }
  function tankHit(e) {
    // The simulation emits a separate ramhit for the same round at HQ.
    if(e.hq||!running()||!ready('tank-impact',.105))return;
    if(e.armor)return armorStrike(e,1.04);
    const loc=locate(e), {pulse,hiss}=fx(world,loc.pan,loc.volume);
    hiss(0,.108,3230,.259,.002);
    pulse(.003,.284,172,52,.142,.003);
    hiss(.013,.443,762,.573,.017,'lowpass');
  }
  function infantryRocket(e) {
    if(!running()||!ready('tube:'+e.side,.381))return;
    // Short tube pop at the shoulder, then a much lighter moving exhaust
    // than a truck-launched rocket. Never anticipate a hit at launch.
    const loc=locate(e), {pulse,hiss}=fx(world,loc.pan,loc.volume);
    pulse(0,.169,211,72,.143,.003);
    hiss(.001,.181,1480,.367,.003,'lowpass',569);
    hiss(.017,.232,3570,.238,.012,'bandpass',781);
    sample('himars',e,.198,{key:'at:'+e.side,gap:.36,priority:2,
      offset:.473,length:clamp(e.duration||.39,.086,.84),cut:284,
      rate:1.42,glide:.688,hold:.53,travel:1});
  }
  function armorStrike(e,weight=1) {
    const loc=locate(e), {pulse,hiss}=fx(world,loc.pan,loc.volume*weight);
    if(e.hit===false){
      // Soft dirt impact. No steel ring or kill cue for a missed shot.
      hiss(0,.238,927,.389,.008,'lowpass',316);
      pulse(.012,.214,117,53,.085,.005);
      return;
    }
    hiss(0,.141,3080,.272,.002);
    pulse(.002,.168,1187,735,.076,.001,'triangle');
    pulse(.008,.453,127,41,.178,.005);
    hiss(.013,.555,879,.633,.015,'lowpass',268);
  }
  function overrun(e) {
    if(!running()||!ready('track-clatter',.341))return;
    const loc=locate(e), {clack,pulse}=fx(world,loc.pan,loc.volume);
    sample('east-tank',e,.141,{key:'tread',gap:.32,priority:1,
      offset:random(1.22,2.14),rate:1.17,length:.24,unit:'tank'});
    clack(0,.387);
    pulse(.034,.193,123,44,.111,.008);
    clack(.097,.246);
  }
  function tankDown(e) {
    for(const v of voices)if(v.unit==='tank'&&v.side===e.side)stopVoice(v);
    if(!running()||!ready('tank-loss:'+e.side,.492))return;
    // A chassis coming apart follows the projectile's own detonation.
    const loc=locate(e), {hiss,pulse,clack}=fx(world,loc.pan,loc.volume);
    hiss(.046,.642,1080,.481,.024,'lowpass',213);
    pulse(.065,.694,91,33,.191,.012);
    clack(.151,.604);
    hiss(.206,.553,2110,.173,.036);
  }

  // Short non-musical mechanical and radio transients complement the unit recordings.
  function fx(parent,pan,weight=1) {
    const bus=stereo(parent,pan), base=now();
    function sound(node,tail,delay,length,amp,attack) {
      const t=base+delay, env=channel(bus,0);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(Math.max(.00001,amp*weight),t+attack);
      env.gain.exponentialRampToValueAtTime(.00001,t+length);
      tail.connect(env);
      if(node.buffer) node.start(t,random(0,2));
      else node.start(t);
      node.stop(t+length);
    }
    function hiss(at,len,hz,amp,attack=.003,type='bandpass',endHz=hz) {
      const src=ctx.createBufferSource(),eq=filter(type,hz);
      if(endHz!==hz) {
        eq.frequency.setValueAtTime(hz,base+at);
        eq.frequency.exponentialRampToValueAtTime(endHz,base+at+len);
      }
      src.buffer=noise;src.connect(eq);
      sound(src,eq,at,len,amp,attack);
    }
    function pulse(at,len,from,to,amp,attack=.002,wave='sine') {
      const osc=ctx.createOscillator();
      osc.type=wave;
      osc.frequency.setValueAtTime(from,base+at);
      osc.frequency.exponentialRampToValueAtTime(to,base+at+len);
      sound(osc,osc,at,len,amp,attack);
    }
    function clack(at,strength=1) {
      hiss(at,.053,3950,.305*strength,.001);
      pulse(at,.077,438,121,.135*strength,.001);
      hiss(at+.027,.069,1340,.207*strength,.001);
    }
    function radio(at,hz,len) {
      hiss(at,len*.61,2590,.137);
      pulse(at+.014,len,hz,hz*.984,.081,.007);
      hiss(at+len*.59,.093,1920,.117);
    }
    function blast(at,power=1) {
      pulse(at,.862,random(79,128),33,.32*power,.014);
      hiss(at,.51,1060,.51*power,.006,'lowpass');
      hiss(at+.034,1.36,290,1.138*power,.068,'lowpass');
    }
    return {hiss,pulse,clack,radio,blast};
  }

  const army=new Set(['hit','boom','shot','ram','drums']);
  const limits={hit:.293,boom:.249,shot:.396,ram:.48,alarm:2.4,letter:.9,coin:.149,
    arrive:.174,buy:.11,deny:.23,cheer:1.85,dispatch:.088,unlock:1.43};
  function play(name,opts={}) {
    // The controller stops advancing frames as soon as the pause panel opens.
    if(name==='click' && WG.game?.mode==='play' && WG.game.sim?.phase==='war' && paused!==WG.game.paused) {
      paused=!!WG.game.paused;
      sync();
    }
    if(!canPlay()) return;
    const field=army.has(name);
    if((field&&!running())||!ready('fx:'+name,limits[name]||.066))return;
    const {clack,radio,hiss,pulse,blast}=fx(field?world:ui,opts.pan||0,clamp(opts.gain??1,0,1.3));
    switch(name){
      case 'click': case 'select': clack(0);break;
      case 'horn': case 'start':
        focus(.46);hiss(0,.45,2450,.155,.031);radio(.044,988,.286);clack(.18,.93);break;
      case 'dispatch':
        clack(0,.97);hiss(.024,.274,1320,.145,.025);pulse(.037,.372,71,144,.068,.053,'triangle');break;
      case 'arrive': radio(0,1332,.182);break;
      case 'coin': case 'delivery':
        clack(.042,.75);pulse(.018,.144,2500,2350,.039,.003);break;
      case 'letter':
        focus(.57);radio(0,1550,.213);radio(.17,1550,.285);break;
      case 'alarm':
        focus(.874);
        for(const at of [0,.281])pulse(at,.428,668,781,.147,.034,'triangle');
        break;
      case 'deny':
        clack(0,.47);pulse(0,.26,203,142,.183,.012,'triangle');break;
      case 'retreat':
        focus(.653);radio(0,1139,.168);hiss(.115,.547,3550,.176,.036);
        pulse(.139,.52,970,342,.076,.018,'triangle');break;
      case 'buy': case 'upgrade':
        for(const t of [0,.06,.108,.149])clack(t,.775);
        pulse(.182,.231,224,118,.159);radio(.224,1208,.138);break;
      case 'dawn':
        clack(0);hiss(.034,.627,870,.236,.073);radio(.218,849,.328);break;
      case 'fall':
        blast(0,1.06);blast(.357,.54);pulse(.149,1.72,136,37,.213,.084,'triangle');break;
      case 'brick':
        focus(.998);clack(0);
        for(const at of [.019,.074,.142])hiss(at,.072,2160,.257,.002);
        pulse(.127,.757,1630,47,.113,.019,'triangle');
        pulse(.244,.615,242,57,.14,.017);break;
      case 'restored': case 'unlock':
        clack(0,.648);pulse(.02,.164,313,991,.091,.026,'triangle');radio(.171,1162,.156);break;
      case 'hit': hiss(0,.105,3030,.087);pulse(0,.114,758,172,.048);break;
      case 'ram': blast(0,.654);clack(.011,.415);break;
      case 'shot': pulse(0,.274,142,58,.112);hiss(0,.117,1810,.112);break;
      case 'boom': blast(0,.795);break;
      case 'drums': pulse(0,.679,117,53,.166,.009);clack(.034,.652);break;
      case 'cheer': radio(0,763,.174);hiss(.097,.536,1681,.087);break;
    }
  }

  function event(e,sim=WG.game?.sim) {
    if(!canPlay()||!e||!sim||WG.game?.mode==='title')return;
    if(sim.duel&&WG.riftSound(e,sim,kit))return;
    const {side,type}=e, good=e.load?.slot??e.good, faction=factions[side];
    const tier=e.load?.day??e.tier??sim.day;
    const disabled=level=>sim.disabled?.(side,level);
    switch(type) {
      case 'dispatch':
        sample(trucks[good],e,.4,{key:'departure',gap:.33,priority:3,length:1.96,departure:true});
        break;
      case 'sale': {
        if(good===0&&tier>=6){
          if(disabled(1))break;
          sample(support[tier]||'rover',e,.302,{gap:3.21,priority:3,electronic:1,
            unit:tier<=7?'evac':support[tier]||'rover'});
        }
        if(good===1&&tier>=8&&tier<=10&&!disabled(1)){
          sample(tier===8?'drone':'swarm',e,.175,{gap:3.04,length:1.58,priority:1,electronic:1});
        }
        if(good===2&&tier>=2&&!disabled(1)){
          sample(faction+(tier>=7?'-suit':'-powered'),e,.22,{gap:2.387,length:2.06,priority:2,electronic:1});
        }
        if(good===3&&!disabled(2)){
          const role=WG.flights[tier];
          if(role){
            const id=role==='jet'?'jet':role==='carrier'||role==='ac130'?'airlift':'gunship';
            sample(id,e,.341,{gap:3.891,priority:3,electronic:2,unit:role,rate:role==='quad'?1.23:role==='ac130'?.77:1});
          }
        }
        break;
      }
      case 'operation': {
        for(const v of voices)if(v.unit||v.wreck||v.projectile)stopVoice(v);
        if(e.kind==='emp')play('brick');
        else{
          const {blast,pulse,hiss}=fx(ui,0,.85);
          focus(.9);blast(0,1.1);pulse(.03,2.2,136,29,.25,.018);hiss(.19,1.87,960,.26,.21,'lowpass');
        }
        break;
      }
      case 'beam': {
        if(!running()||['chain','sweep','penetration'].includes(e.source)||!ready('beam:'+e.source,e.heavy?.21:.13))break;
        const loc=locate(e),{pulse,hiss}=fx(world,loc.pan,loc.volume*(e.heavy?.86:.42));
        if(e.kind==='rail'){
          hiss(0,.09,3710,.25);pulse(0,.215,515,45,.18,.003,'triangle');
          pulse(.025,.46,128,43,.14);
        }else{
          pulse(0,.16,e.kind==='arc'?1560:1080,231,.1,.006,'triangle');
          hiss(.01,.074,2650,.105);
        }
        break;
      }
      case 'flare':
      case 'sam': {
        const loc=locate(e),{hiss,pulse}=fx(world,loc.pan,loc.volume);
        hiss(0,.52,3400,.3,.012,'bandpass',380);
        pulse(0,.29,690,110,.12,.005,'triangle');
        break;
      }
      case 'burst':
        if(e.air){
          sample(faction+'-ciws',e,.28,{key:'gunRun'+side,gap:.32,priority:2,length:.49,rate:e.tier===16?.7:1.15});break;
        }
        sample(faction+'-rifle',e,.21,{gap:.51,priority:1,length:.47,electronic:1});break;
      case 'volley': {
        if(now()<(cooldowns.get('unit:'+faction+'-rifle')||0))break;
        const interval=(.935-.27*intensity-.103*tension)*random(.84,1.312);
        if(!ready('fire-line',.198))break;
        const offset=side===1&&Math.random()>.5?1.273:0;
        sample(faction+'-rifle',e,.127+.057*tension,{gap:interval,priority:0,length:.695,offset});
        break;
      }
      case 'shot':launch(e);break;
      case 'unitdown':unitDown(e);break;
      case 'crash':crash(e);break;
      case 'flak':
        if(e.aa)ciwsBurst(e,sim);
        else sample(faction+'-rifle',e,.166,
          {key:'cover:'+side,gap:.576,priority:2,length:.438});
        break;
      case 'droneLost':
        stopFlight(e);
        sample('drone',e,.123,{key:'rotor-stop',gap:.79,priority:1,
          offset:1.31,length:.453,rate:.915,glide:.31,cut:126});
        break;
      case 'dive':
        if(payload(e)!=='drone')break;
        stopFlight(e);
        sample('drone',e,.309,{key:'dive',gap:.293,priority:3,electronic:e.slot===1?1:2,
          offset:.72,length:clamp(e.remaining||.54,.07,.84),rate:.956,glide:1.55,travel:1,dive:true});
        break;
      case 'boom':impact(e);break;
      case 'intercept': {
        stopFlight(e);
        if(!running())break;
        if(!e.defense&&!e.escort)ciwsBurst(e,sim);
        // Muzzle report and airburst are separate spatial cues. Follow the
        // tracer flight time and let each target of a split volley resolve.
        if(!ready('airburst:'+side+(e.fireDelay?':follow':''),.17))break;
        const drone=payload(e)==='drone', at=(e.fireDelay||0)+(e.flight??(drone?.078:.14));
        const loc=locate({x:e.tx,z:e.tz});
        if(drone){
          const {hiss,pulse}=fx(world,loc.pan,loc.volume);
          hiss(at,.182,3340,.214);pulse(at+.003,.174,545,96,.116);
        }else fx(world,loc.pan,.358).blast(at,.83);
        break;
      }
      case 'ram':
        // The tracks sample belongs to deployment, the main gun to actual fire.
        sample('east-tank',e,.316,{key:'tracks:'+side,gap:3.1,priority:3,
          rate:side?.879:1.023,electronic:2,unit:'tank'});break;
      case 'towerdown':{
        if(!running())break;
        const loc=locate(e);
        fx(world,loc.pan,loc.volume).blast(0,.9);
        break;
      }
      case 'aps': case 'era': {
        if(!running()||!ready('kit:'+e.type,.12))break;
        const loc=locate(e),{hiss,pulse}=fx(world,loc.pan,loc.volume);
        if(e.type==='aps'){hiss(0,.17,3100,.24);pulse(.003,.16,560,95,.13);}
        else{pulse(0,.21,190,58,.24);hiss(.004,.13,1700,.17);}
        break;
      }
      case 'ramdown':tankDown(e);break;
      case 'ramhit': {
        const loc=locate(e);
        play('ram',{pan:loc.pan,gain:loc.volume});break;
      }
      case 'tankshot':tankShot(e);break;
      case 'tankhit':tankHit(e);break;
      case 'atshot':infantryRocket(e);break;
      case 'athit':
        stopFlight(e);
        if(running()&&ready('at-impact',.131))armorStrike(e,.917);
        break;
      case 'overrun':overrun(e);break;
      case 'brick':
        for(const v of voices)if(v.side===side&&v.electronic>0&&v.electronic<=e.tier)stopVoice(v);
        play('brick',{pan:locate(e).pan});break;
      case 'restored':play('restored',{pan:locate(e).pan});break;
      case 'ciwsUpgrade': case 'unlock':play('unlock',{gain:.79});break;
    }
  }

  // The mixer, for sounds kept in another file. See rift-audio.js.
  const kit={sample,locate,ready,running,fx:(field,pan,weight)=>fx(field?world:ui,pan,weight)};

  WG.Audio={init,prepare,setMuted,play,update,event};
})(globalThis.WG=globalThis.WG||{});
