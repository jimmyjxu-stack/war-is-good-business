'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

// The mixer against a Web Audio stub on a pretend iPhone and a pretend desktop.
function setup(userAgent,{session=true}={}){
  const param=()=>({value:0,setValueAtTime(v){this.value=v},linearRampToValueAtTime(){},
    exponentialRampToValueAtTime(){},setTargetAtTime(v){this.value=v},cancelScheduledValues(){}});
  const node=()=>({gain:param(),pan:param(),frequency:param(),Q:{},playbackRate:param(),
    connect(n){this.out=n;return n},start(){},stop(){}});
  const gains=[];
  const ctx={state:'suspended',sampleRate:48000,currentTime:1,destination:{name:'out'},resumed:0,
    createGain(){const g=node();gains.push(g);return g},
    createDynamicsCompressor:()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}),
    createWaveShaper:node,createStereoPanner:node,createBiquadFilter:node,createOscillator:node,createBufferSource:node,
    createBuffer:()=>({getChannelData:()=>new Float32Array(8)}),
    decodeAudioData:async()=>null,
    resume(){this.resumed++;this.state='running';return Promise.resolve()}};
  const listeners={},media=[];
  const document={hidden:false,
    addEventListener(type,fn){(listeners[type]||(listeners[type]=[])).push(fn)},
    createElement(tag){
      const el={tag,paused:true,plays:0,attrs:{},setAttribute(k,v){this.attrs[k]=v},
        play(){this.plays++;this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
      media.push(el);return el;
    }};
  const blobs=[];
  const navigator={userAgent,platform:'',maxTouchPoints:5};
  if(session)navigator.audioSession={type:'auto'};
  const game={mode:'play',sim:{k:[]},R:{cam:{dist:110}}},WG={game};
  const window={AudioContext:function(){return ctx},unitSounds:{}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','audio.js')).toString(),
    {WG,window,document,navigator,atob,DataView,ArrayBuffer,Math,
      Blob:function(parts,opts){blobs.push({parts,opts})},URL:{createObjectURL:()=>'blob:silence'}});
  const fire=type=>{for(const fn of listeners[type]||[])fn({type})};
  return {mix:WG.Audio,ctx,gains,media,blobs,navigator,document,fire,listeners};
}
const iphone='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15';
const desktop='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140';

test('an iPhone moves the mix to the media channel on the first button press',()=>{
  const {mix,ctx,media,blobs,navigator}=setup(iphone);
  assert.equal(media.length,0,'nothing plays before a gesture');
  mix.init();
  assert.equal(navigator.audioSession.type,'playback');
  assert.equal(ctx.resumed,1);
  assert.equal(media.length,1);
  const [carrier]=media;
  assert.equal(carrier.tag,'audio');
  assert(carrier.loop&&carrier.plays===1&&!carrier.paused);
  assert.equal(carrier.src,'blob:silence');
  // A valid one-second, 16-bit mono WAV at the mix rate.
  const wav=Buffer.from(blobs[0].parts[0]);
  assert.equal(blobs[0].opts.type,'audio/wav');
  assert.equal(wav.toString('ascii',0,4)+wav.toString('ascii',8,16)+wav.toString('ascii',36,40),'RIFFWAVEfmt data');
  assert.equal(wav.readUInt32LE(24),48000);
  assert.equal(wav.readUInt16LE(22),1);
  assert.equal(wav.readUInt16LE(34),16);
  assert.equal(wav.length,44+96000);
  assert.equal(wav.readUInt32LE(4),wav.length-8);
  assert(wav.subarray(44).every(v=>v===0));
});

test('a frame that cannot set the session type still opens the media channel',()=>{
  const {mix,media}=setup(iphone,{session:false});
  mix.init();
  assert.equal(media.length,1);
  assert.equal(media[0].plays,1);
});

test('mute and a hidden page release the media channel, the next tap restores it',()=>{
  const {mix,ctx,media,document,fire}=setup(iphone);
  mix.init();
  const [carrier]=media;
  mix.setMuted(true);
  assert(carrier.paused);
  fire('touchend');
  assert(carrier.paused,'a tap must not unmute');
  mix.setMuted(false);
  assert(!carrier.paused);
  document.hidden=true;fire('visibilitychange');
  assert(carrier.paused);
  document.hidden=false;
  ctx.state='interrupted';
  const before=ctx.resumed;
  fire('pointerup');
  assert.equal(ctx.resumed,before+1,'a tap resumes an interrupted context');
  assert(!carrier.paused);
  assert.equal(media.length,1,'one carrier for the whole session');
});

test('taps do nothing before the player starts the game, and desktops get no carrier',()=>{
  const phone=setup(iphone);
  for(const type of ['pointerup','touchend','click','keydown'])assert.equal(phone.listeners[type].length,1);
  phone.fire('click');
  assert.equal(phone.ctx.resumed,0);
  assert.equal(phone.media.length,0);
  const pc=setup(desktop);
  pc.mix.init();
  assert.equal(pc.ctx.resumed,1);
  assert.equal(pc.media.length,0);
  assert.equal(pc.navigator.audioSession.type,'playback');
});

test('the output stage is louder than 1.6.5 and still passes through the peak guard',()=>{
  const {mix,gains,ctx}=setup(desktop);
  mix.init();
  const post=gains.find(g=>g.out&&g.out.out===ctx.destination);
  assert(post,'the trim feeds the guard, which feeds the output');
  assert(post.gain.value>.5&&post.gain.value<=1);
  const master=gains.find(g=>g.out&&g.out.threshold);
  assert.equal(master.gain.value,1);
});
