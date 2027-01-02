const fs=require('fs'),path=require('path'),read=f=>fs.readFileSync(path.join(__dirname,f)),str=f=>read(f).toString(),data=(f,t)=>'data:'+t+';base64,'+read(f).toString('base64');
const art={},sounds={};
// A store build (WGB_STORE=itch) leaves out the studio's support link and the words that ask for a tip. The store page takes payments.
const store=code=>process.env.WGB_STORE?code.replace(/<!--(xu-support|tip-copy):start-->[\s\S]*?<!--\1:end-->/g,''):code;
const stats=JSON.parse(str('stats-config.json'));
if(stats && (!['us','eu'].includes(stats.region) || typeof stats.token !== 'string' ||
    !/^phc_[a-zA-Z0-9_-]{16,150}$/.test(stats.token)))
 throw Error('Use the US or EU region and a public PostHog project token (phc_) only');
const publicStats=stats && {region:stats.region,token:stats.token,build:require('../package.json').version};
// Bundle exactly the art in the current catalog and fail the build on a missing tier.
for(const file of ['brand','engine','sim','tech'])require('./'+file+'.js');
const catalog=[...WG.hardware.map(item=>item.art), ...WG.DEFENSES.map(d=>'defense-'+d.id), ...WG.UPGRADES.map(u=>'upgrade-'+u.id)];
for(const f of fs.readdirSync(__dirname+'/assets'))if(/^(theater|general|cast|rift)-[a-z]+\.webp$/.test(f))catalog.push(f.slice(0,-5));
for(const key of new Set(catalog))art[key]=data('assets/'+key+'.webp','image/webp');
// Embed the small MP3 copy of a sound when there is one. See sound-build.cjs.
for(const f of fs.readdirSync(__dirname+'/sfx').filter(f=>f.endsWith('.wav'))){
 const id=f.slice(0,-4),small=fs.existsSync(__dirname+'/sfx/'+id+'.mp3');
 sounds[id]=small?data('sfx/'+id+'.mp3','audio/mpeg'):data('sfx/'+f,'audio/wav');
}
const fonts=[['Shopfront',400,'shopfront'],['Fredoka','500 700','fredoka']].map(([name,w,f])=>'@font-face{font-family:'+name+';font-weight:'+w+';src:url('+data('fonts/'+f+'.woff2','font/woff2')+') format("woff2")}').join('\n');
// The public model pack, and an optional private one that is not in the repository. See borrowed.js.
const pack=(name,file)=>fs.existsSync(path.join(__dirname,file))?'window.'+name+'=Uint8Array.from(atob("'+read(file).toString('base64')+'"),c=>c.charCodeAt(0));\n':'';
const shared=pack('packBytes','pack.bin')+pack('borrowedBytes','borrowed.bin');
const mark=str('mark.svg'),logo=str('logo.svg').trim(),plain=t=>t.replace(/&/g,'&amp;').replace(/"/g,'&quot;'),code=shared+'window.art='+JSON.stringify(art)+';window.emblem='+JSON.stringify(mark)+';window.logo='+JSON.stringify(logo)+';window.unitSounds='+JSON.stringify(sounds)+';window.rosterBytes=Uint8Array.from(atob("'+read('roster.bin').toString('base64')+'"),c=>c.charCodeAt(0));\n'+
['brand','engine','borrowed','traffic','freight','sim','tech','rift-text','rift','rift-battle','meta','company','medals','campaign','deals','intro','shaders','models','rift-art','rift-troops','rift-beasts','rift-machines','rift-turrets','rift-base','satellite','roster','theaters','renderer','rift-view','rift-audio','audio','icons','chart','analytics','story','ui','rift-ui','rift-game','studio','controller'].map(f=>store(str(f+'.js')).replace('/*ROSTER*/',()=>str('roster.glsl')).replace('/*PLAY_STATS*/null',()=>JSON.stringify(publicStats))).join('\n;\n');
const credits='Based on War Is Good Business by ltogniolli, adapted from the supplied HTML and Octant engine.\nTitle picture made with models by Kay Lousberg (KayKit) and Kenney, both CC0.\n'+['shopfront','fredoka'].map(f=>str('fonts/'+f+'-OFL.txt')).join('\n');
const pictures={TITLE_WIDE:'title-wide',TITLE_TALL:'title-tall'};
const styles=(['style','rift','skin'].map(f=>str(f+'.css')).join('\n')).replace(/url\((TITLE_\w+)\)/g,(_,key)=>'var(--'+key.toLowerCase().replace('_','-')+')');
const scenes=':root{'+Object.entries(pictures).map(([key,file])=>'--'+file+':url('+data('assets/'+file+'.webp','image/webp')+')').join(';')+'}\n';
const html=str('index.html').replaceAll('GAME_NAME',()=>plain(WG.BRAND.name)).replaceAll('GAME_TAGLINE',()=>plain(WG.BRAND.tagline)).replaceAll('GAME_ABOUT',()=>plain(WG.BRAND.about)).replace('GAME_LOGO',()=>logo)
 .replace('</body>',()=>'<script type="text/plain" id="credits">'+credits+'</script>\n</body>').replace('FAVICON',Buffer.from(mark).toString('base64')).replace('/*STYLES*/',()=>fonts+scenes+styles).replace('/*BUNDLE*/',()=>code.replaceAll('</script','<\\/script'));
const out=path.resolve(process.argv[2]||'War-Is-Good-Business.html');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,html);
console.log('Built',html.length,'bytes,',Object.keys(sounds).length,'sounds');
