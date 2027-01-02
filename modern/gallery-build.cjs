// Builds the model library page: node modern/gallery-build.cjs [out.html]
'use strict';
const fs=require('fs'),path=require('path'),read=f=>fs.readFileSync(path.join(__dirname,f)),str=f=>read(f).toString();
const data=(f,t)=>'data:'+t+';base64,'+read(f).toString('base64');
const fonts=[['Anton',400,'anton'],['Plex',500,'mono500'],['Barlow',600,'barlow600'],['Barlow',700,'barlow700']]
  .map(([name,w,f])=>'@font-face{font-family:'+name+';font-weight:'+w+';src:url('+data('fonts/'+f+'.woff2','font/woff2')+') format("woff2")}').join('\n');
// The same modules, in the same order, that the game loads before its renderer.
const pack=(name,file)=>fs.existsSync(path.join(__dirname,file))?'window.'+name+'=Uint8Array.from(atob("'+read(file).toString('base64')+'"),c=>c.charCodeAt(0));\n':'';
const shared=pack('packBytes','pack.bin')+pack('borrowedBytes','borrowed.bin');
const code=shared+'window.rosterBytes=Uint8Array.from(atob("'+read('roster.bin').toString('base64')+'"),c=>c.charCodeAt(0));\n'+
  ['engine','borrowed','traffic','freight','sim','tech','shaders','models','satellite','roster','gallery']
    .map(f=>str(f+'.js').replace('/*ROSTER*/',()=>str('roster.glsl'))).join('\n;\n');
const credits='Models from War Is Good Business, based on the game by ltogniolli and the Octant engine.\n'+
  ['anton','barlowcondensed','ibmplexmono'].map(f=>str('fonts/'+f+'-OFL.txt')).join('\n');
const html=str('gallery.html').replace('/*STYLES*/',()=>fonts+'\n'+str('gallery.css'))
  .replace('<!--SCRIPTS-->',()=>'<script type="text/plain" id="credits">'+credits+'</script>\n<script>'+code+'</script>');
const out=process.argv[2]||path.join(__dirname,'..','dist','models','index.html');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,html);
console.log('Built',html.length,'bytes');
