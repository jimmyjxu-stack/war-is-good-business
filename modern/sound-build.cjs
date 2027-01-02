// Writes the small MP3 copies of the sound effects that the web build embeds.
// The WAV files stay the source. Needs ffmpeg with libmp3lame.
//   node modern/sound-build.cjs
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const dir=path.join(__dirname,'sfx');
// One is timed to the frame, the other loops. Encoder padding would be heard in both.
const EXACT=new Set(['ciws-burst','swarm']);
for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.wav'))){
  const id=file.slice(0,-4);
  if(EXACT.has(id))continue;
  execFileSync('ffmpeg',['-v','error','-y','-i',path.join(dir,file),'-map_metadata','-1','-fflags','+bitexact',
    '-c:a','libmp3lame','-b:a','64k','-ac','1',path.join(dir,id+'.mp3')]);
}
