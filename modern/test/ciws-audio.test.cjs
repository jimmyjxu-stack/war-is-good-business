'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

// Exercise the actual mixer against a clocked Web Audio stub. Only the
// rotary gun WAV is in this bank, so weather and noise cannot fake a shot.
async function setup(){
  const read=file=>fs.readFileSync(path.join(__dirname,'..',file));
  const wav=read('sfx/ciws-burst.wav'),duration=(wav.length-44)/wav.readUInt32LE(28);
  assert(wav.toString('ascii',0,4)==='RIFF'&&duration>.3&&duration<.65);
  const data='data:audio/wav;base64,'+wav.toString('base64'),played=[];
  const param=()=>({setValueAtTime(v){this.value=v},linearRampToValueAtTime(){},
    exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}});
  const node=()=>({gain:param(),pan:param(),frequency:param(),Q:{},playbackRate:param(),
    connect(n){this.out=n;return n},
    start(t,offset){if(this.buffer?.gun)played.push(Object.assign(this,{t,offset}))},
    stop(t){this.stopped=t}
  });
  const ctx={state:'running',sampleRate:24000,currentTime:1,createGain:node,
    createDynamicsCompressor:()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}),
    createStereoPanner:node,createBiquadFilter:node,createOscillator:node,createBufferSource:node,
    createBuffer:()=>({getChannelData:()=>new Float32Array(8)}),
    decodeAudioData:async()=>({gun:true,duration})};
  const sim={k:[-40,40].map((x,side)=>({hardware:{ciws:{x,z:7,uid:side+1}}}))};
  const game={mode:'play',sim,R:{cam:{dist:110}}},WG={game};
  const window={AudioContext:function(){return ctx},unitSounds:{'ciws-burst':data}};
  vm.runInNewContext(read('audio.js').toString(),{WG,window,document:{addEventListener(){}},atob});
  const mix=WG.Audio;mix.init();await mix.prepare();mix.update(0);
  const fire=(side,flags={})=>mix.event({type:'intercept',side,tier:3,tx:0,tz:0,...flags});
  return {mix,ctx,sim,played,fire};
}

test('CIWS reports are spatial and independent of other defenses and the opposite HQ',async()=>{
  const {fire,played,ctx}=await setup();
  fire(0,{defense:'laser'});fire(0,{defense:'dome'});fire(1,{escort:true});
  fire(1,{type:'flak',aa:false});
  await Promise.resolve();
  assert.equal(played.length,0);
  fire(0);fire(1);fire(0,{fireDelay:.12});fire(0);
  await Promise.resolve();
  assert.equal(played.length,3);
  const [left,right,follow]=played;
  assert(left.out.out.out.pan.value<0&&right.out.out.out.pan.value>0);
  assert.equal(follow.t,left.t+.12);
  assert(follow.offset>left.offset);
  ctx.currentTime+=.46;
  fire(1,{type:'flak',aa:true});fire(0);
  await Promise.resolve();
  assert.equal(played.length,5,'the next legal volley is audible');
});

test('shutdown, loss, pause, EMP and mute cancel a queued CIWS follow-up',async()=>{
  const {fire,mix,ctx,played,sim}=await setup();
  for(const stop of [
    ()=>mix.event({type:'brick',side:1,tier:1}),
    ()=>mix.event({type:'unitdown',kind:'ciws',side:1,uid:2}),
    ()=>mix.event({type:'operation',kind:'emp'}),
    ()=>mix.update(0,{paused:true}),
    ()=>mix.setMuted(true)
  ]){
    ctx.currentTime+=1;
    mix.update(0);
    const count=played.length;
    fire(1,{fireDelay:.12});await Promise.resolve();
    assert.equal(played.length,count+1);
    stop();
    const voice=played.at(-1);
    assert(voice.stopped<voice.t,'delayed gun must stop before it starts');
  }
  ctx.currentTime+=1;
  fire(0);await Promise.resolve();
  mix.setMuted(false);sim.k[0].hardware.ciws.dead=true;
  fire(0);await Promise.resolve();
  assert.equal(played.length,5,'muted and destroyed guns stay silent');
});
