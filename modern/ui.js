((U)=>{
 const el=id=>document.getElementById(id),all=s=>document.querySelectorAll(s),
 text=(id,v)=>{let e=typeof id==='string'?el(id):id;if(e.textContent!==String(v))e.textContent=v},
 html=(id,v)=>{if(el(id).dataset.v!==v){el(id).innerHTML=v;el(id).dataset.v=v}},
 cash=U.fmt,sign=n=>U.fmt(n,true),
 pad=n=>String(n).padStart(2,'0'),side=s=>U.SIDES[s].name,team=['east','west'],keys=['1234','7890'],
 categories=['Logistics','Weapons','Protection','Firepower'],
 artwork={med:'med',hospital:'tent',airlift:'airlift',logistics:'rover',robot:'medbot',autonomous:'rover',rifle:'ammo',machine:'ammo',ap:'ammo',advanced:'ammo',optics:'radio',smart:'ammo',swarm:'swarm',autogun:'drone',exo:'exo',powered:'exo',armored:'exo',combat:'exo',heavy:'exo',adaptive:'exo',suits:'west-suit',nextgen:'east-suit',heavyM:'mortar',rocket:'himars',swarmAdvanced:'swarm-carrier',heli:'heli',support:'jet'},
 art=item=>window.art[(item.slot===3&&item.art==='swarm')?'swarm-carrier':artwork[item.art]||item.art]||window.art.ammo,
 emblem='<span class="emblem">'+window.emblem+'</span>',kbd=t=>'<kbd>'+t+'</kbd>',
 upgrades={wagon:'depotTruck',axle:'motor',bulk:'pallet',tongue:'accord',bonds:'vault',crate:'rack',mason:'bunker',orders:'handset'},
 small=(l,n,t='')=>'<div><small>'+l+'</small><b class="'+t+'">'+n+'</b></div>',
 top=(l)=>'<div class="eyebrow">'+emblem+l+'</div>',
 button=(action,txt,key,cls='primary')=>'<button class="'+cls+'" data-a="'+action+'"><span>'+txt+'</span>'+(key?kbd(key):icon('arrow'))+'</button>',
 trend=n=>n>=0?'pos':'neg',
 shortcut=(key,words)=>'<div>'+kbd(key)+'<span>'+words+'</span></div>',
 change=(g)=>{const list=[];for(let i=0;i<4;i++){let h=g.item(i,g.day+1);if(g.stocked(i)===g.day+1||h.day===g.day+1)list.push(h.name)}return list},
 manual=el('manual');
 let was=false,hover=null;
 function hideHint(){hover=null;el('hint').hidden=true}
 function help(){
  if(manual.open)return manual.close();
  const game=U.game,g=game.sim;
  was=game.mode==='play'&&!game.paused&&g.phase==='war';if(was)UI.act.pause();
  manual.innerHTML='<button id="exitHelp" class="x" aria-label="Close manual">'+icon('close')+'</button>'+top('Modern warfare')+
  '<h2>Field manual</h2><p>Sell to both armies for as many days as possible. Each day lasts 45 seconds. Prices use millions (M), billions (B) and trillions (T). The leader pays more. Supply its opponent before either headquarters falls. Your score is total profit.</p>'+
  '<div class="manualgrid"><div><h3>Dispatch</h3><p>Pay the cargo cost up front. Each button shows your profit on delivery and the buyer’s bid. A gold border marks a premium order. Repeated sales lower demand. Returning trucks become available when parked. A truck lost to crossfire takes five seconds to replace. Undelivered cargo is lost.</p>'+
  '<h3>Control the front</h3><p>Send logistics to recruit, weapons for damage, exoskeletons for protection and firepower to stop tanks. Tanks fight enemy armor, overrun troops in their path and fire on the HQ. From day 4, each weapons delivery includes two single-use anti-tank launchers. Crews need a clear shot. Wrecks block direct fire. A destroyed launcher takes 9 seconds to rebuild. A destroyed CIWS battery takes 12.</p>'+
  '<h3>Air defense</h3><p>CIWS intercepts shells, rockets and drones. From level 3 it also fires on aircraft. Troops with machine guns or better can help. Shooting down a flight cancels its unused missiles. Drones can circle to find a target, then dive once. They can be shot down even while searching.</p>'+
  '<h3>Intervene</h3><p>Fake recalls send the leader back. Each electronic shipment adds 25% dependency. You can brick one side each day. It loses 50 points of dependency and cuts bids by 25% for the rest of the day.</p>'+
  '<p>25% disables electronics and CIWS for 5s. At 50%, ground vehicles and heavy fire stop for 8s. Planes keep flying without firing. At 75%, troops stop moving for 10s. At 100%, combat and recruitment also stop for 15s.</p></div>'+
  '<div class="shortcuts"><h3>Controls</h3>'+[
  ['1 2 3 4','Sell to Eastern Coalition'],['7 8 9 0','Sell to Western Alliance'],['5 6','Answer radio calls'],['F','Fake recall'],['Z X','Brick East / West'],['H','Map overview'],['V','Hide or show the depot'],['Space','Focus on front'],['WASD / ↑↓←→','Pan map'],['Q E','Rotate view'],['P / Esc','Pause or resume'],['G / M','Graphics / sound'],['1 2 3','Buy daily upgrades'],['Enter','Start or advance day'],['R','Restart after loss'],['?','Field manual']].map(r=>shortcut(...r)).join('')+
  '<p>Drag to pan. Zoom with the wheel or pinch. Right-drag or twist with two fingers to rotate.</p></div></div>'+
  '<h3>Supply progression</h3><div class="tableScroll"><table><tr><th>Day</th>'+categories.map(t=>'<th>'+t+'</th>').join('')+'</tr>'+
  Array.from({length:10},(_,k)=>'<tr class="'+(g.day===k+1?'today':'')+'"><td>'+(k+1)+'</td>'+categories.map((c,i)=>'<td>'+(g.stocked(i)>k+1?'—':g.item(i,k+1).name)+'</td>').join('')+'</tr>').join('')+
  '</table></div>'+
  (U.stats.available?'<h3>Optional play stats</h3><p>Turn on Share play stats on the title screen to help tune difficulty. The game sends campaign starts, milestones, endings, game version and touch or desktop controls to PostHog. A random browser ID lasts 30 days. A separate random ID groups each campaign. Session replay is off. PostHog retention settings govern stored events. Turn sharing off on the title screen to stop sending stats and clear the browser ID.</p>':'')+
  '<button class="secondary" id="manualDone" style="margin-top:20px">Close manual</button>';
  el('manualDone').onclick=()=>manual.close();
  el('exitHelp').onclick=()=>manual.close();manual.showModal();manual.scrollTop=0;
 }
 manual.onclose=()=>{if(was&&U.game.paused)UI.act.pause();was=false};
 const UI=U.UI={
  ticker:new U.Ticker(o=>{el('newsArea').className=o?'show '+o.kind:'';if(o)text('news',o.text)}),
  news(...a){this.ticker.say(...a)},help,
  fullscreen(){try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{})}catch{}},
  settings(muted,gfx,paused){
   for(const e of all('#bMute,[data-a="mute"]')){e.innerHTML=icon(muted?'mute':'sound');e.title=(muted?'Enable':'Mute')+' sound (M)';e.ariaLabel=e.title}
   for(const e of all('#bGfx,[data-a="gfx"]')){e.innerHTML=icon('speed')+'<span>'+gfx+'</span>';e.title='Graphics · '+gfx+' (G)';e.ariaLabel=e.title}
   el('bPause').innerHTML=icon(paused?'play':'pause');
   this.prefs=[muted,gfx,paused]
  },
  toggleDepot(){
   hideHint();
   const hidden=document.body.classList.toggle('scout');
   el('depotToggle').ariaExpanded=String(!hidden);
   U.game.R.resize();
  },
  init(){
   el('badge').innerHTML=emblem;
   this.btn=[[],[]];
   el('depotToggle').onclick=()=>this.toggleDepot();
   for(const [id,k] of [['closer',.71],['farther',1.41]])el(id).onclick=()=>{
    const cam=U.game.R.cam;cam.tdist=U.clamp(cam.tdist*k,15,145);
   };
   el('goods').innerHTML=categories.map((cat,i)=>'<article id="g'+i+'"><div class="cargo"><small>'+cat+'</small><h3></h3><span class="cost"></span><img alt=""></div><div class="split">'+[0,1].map(d=>'<button class="sell '+team[d]+'" id="sell'+d+i+'">'+kbd(keys[d][i])+'<span><b></b><small></small></span><i></i></button>').join('')+'</div></article>').join('');
   for(let d=0;d<2;d++){
    for(let i=0;i<4;i++){
     let b=this.btn[d][i]=el('sell'+d+i);b.onclick=()=>this.act.send(d,i)
    }
    el('z'+d).onclick=()=>this.act.brick(d);
   }
   for(const [id,action] of Object.entries({bPause:'pause',bMute:'mute',bGfx:'gfx',homeView:'overview',frontView:'focus',badge:'help',learn:'help',forge:'forge'}))el(id).onclick=()=>this.act[action]();
   el('la').onclick=()=>this.act.answer(0);el('lb').onclick=()=>this.act.answer(1);
   document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;hover=e.target.closest('[data-tip]');if(hover)this.showHint();else hideHint()});
   document.addEventListener('pointerdown',e=>{
    hideHint();
    if(e.pointerType==='mouse')return;
    const tile=e.target.closest('.cargo');
    if(tile){hover=tile;this.showHint();setTimeout(()=>{if(hover===tile)hideHint()},3300)}
   });
   document.addEventListener('click',e=>{if(e.target.closest('button')&&e.detail)document.activeElement.blur()});
   el('screen').addEventListener('click',e=>{const a=e.target.closest('button');if(a?.dataset.a==='fullscreen')e.preventDefault()});
   window.addEventListener('blur',hideHint);
  },
  showHint(){
   if(!hover||!hover.isConnected||!el('screen').hidden)return hideHint();
   let box=el('hint'),r=hover.getBoundingClientRect();
   text(box,hover.dataset.tip);box.hidden=false;
   box.style.left=Math.max(6,Math.min(innerWidth-box.offsetWidth-6,r.left+(r.width-box.offsetWidth)*.5))+'px';
   box.style.top=Math.max(5,r.top-box.offsetHeight-9)+'px';
   if(innerWidth>800&&innerHeight>540&&el('market').contains(hover)){
    box.style.left=(el('market').getBoundingClientRect().left-box.offsetWidth-10)+'px';
    box.style.top=Math.max(6,Math.min(innerHeight-box.offsetHeight-8,r.y+r.height*.5-box.offsetHeight*.5))+'px';
   }
  },
  press(d,i){this.flash('sell'+d+i,'hit')},
  flash(id,kind){const node=el(id);node.classList.add(kind);setTimeout(()=>node.classList.remove(kind),210)},
  float(x,y,w,loss,bonus){
   if(!Number.isFinite(x+y))return;
   let e=document.createElement('div');e.className=loss?'negative':'';e.style.left=x+'px';e.style.top=y+'px';e.textContent=w;
   if(bonus){let note=document.createElement('small');note.textContent=bonus;e.append(note)}
   const layer=el('floats');
   for(const prev of layer.children){
    if(Math.abs(parseFloat(prev.style.left)-x)>220)continue;
    prev.lift=(prev.lift||0)+(innerWidth<691?24:52);
    prev.style.translate='0 -'+prev.lift+'px';
   }
   layer.append(e);setTimeout(()=>e.remove(),1850)
  },
  damage(g,r,alpha){
   const layer=el('durability');
   let count=0;
   const place=(side,x,y,z,ratio)=>{
    if(ratio>=1||!(ratio>0))return;
    const m=r.cam.vp;
    if(m[3]*x+m[7]*y+m[11]*z+m[15]<1)return;
    const [sx,sy]=r.screen(x,y,z);
    if(sx<0||sy<0||sx>innerWidth||sy>innerHeight)return;
    let e=layer.children[count++];
    if(!e){e=document.createElement('i');e.innerHTML='<u></u>';layer.append(e)}
    e.hidden=false;
    e.style.transform='translate3d('+Math.round(sx-15)+'px,'+Math.round(sy-5)+'px,0)';
    e.className=team[side];
    e.firstChild.style.transform='scaleX('+ratio+')';
   };
   for(const k of g.k){
    const tank=k.ram;
    if(tank)place(k.i,tank.px+(tank.x-tank.px)*alpha,U.World.height(tank.x,tank.z)+3.3,tank.z,tank.hp/tank.max);
    for(const a of Object.values(k.hardware)){
     if(a.dead||a.hp>=a.max)continue;
     const lag=(1-alpha)*U.TUNE.STEP;
     const pos=k.air[a.key]>0?U.airPose(a.kind,k.i,U.airTime(k,a.kind,lag)):a;
     place(k.i,pos.x,pos.y+(a.air?2.12:2.35),pos.z,a.hp/a.max);
    }
   }
   for(;count<layer.children.length;count++)layer.children[count].hidden=true;
  },
  update(g,dt,best){
   this.ticker.step(dt);this.t=(this.t||0)-dt;if(this.t>0)return;this.t=.084;
   text('gold',cash(g.purse));text('profit',cash(g.profit));el('profit').className=trend(g.profit);
   text('best','Best '+cash(best));text('dayn','DAY '+pad(g.day));text('clock','0:'+pad(Math.max(0,Math.ceil(U.TUNE.DAY-g.clock))));
   el('time').style.setProperty('--left',(100*(1-g.clock/U.TUNE.DAY))+'%');
   el('cond').hidden=!g.cond;if(g.cond){text('cond',g.cond.name+' · '+g.cond.brief)}
   const pos=Math.min(100,Math.max(0,50+49*g.lead))+'%';
   el('terr').style.width=pos;el('cursor').style.left=pos;
   text('orders','×'+g.orders);el('forge').classList.toggle('off',!g.orders||g.is('inspection'));
   el('forge').dataset.tip=g.is('inspection')?'Comms check blocks recalls today.':'Recall the leading army for '+g.fooled().toFixed(1)+'s. Repeated orders lose effectiveness.';
   const ready=g.wagons.filter(x=>x.state==='idle').length;
   text('wagons',ready+'/'+g.wagons.length+' ready');
   if(this.fleet!==g.wagons.length){this.fleet=g.wagons.length;el('trucks').innerHTML=g.wagons.map(()=>'<i>'+icon('truck')+'<u></u></i>').join('')}
   g.wagons.forEach((w,i)=>{let e=el('trucks').children[i];e.className=w.state==='idle'?'ready':team[w.side]+' '+w.state;
   e.children[1].style.transform='scaleX('+(w.state==='idle'?0:w.t)+')';
   e.dataset.tip=w.state==='repair'?'Truck lost · replacement in '+Math.ceil(w.repair)+'s':w.state==='idle'?'Truck '+(i+1)+' ready':w.state==='back'?'Returning to depot':(w.trip&&!w.trip.started?'In queue · ':'')+(w.load?.name||'Special cargo')+' → '+side(w.side)+' · '+cash(w.price)});
   text('brickStatus',g.usedBrick?'Used':'1 / day');
   for(let d=0;d<2;d++){
    const k=g.k[d],gun=k.ciws,hp=Math.max(0,Math.ceil(k.gate/k.gateMax*100));
    text('men'+d,k.alive);text('gate'+d,'HQ '+hp+'%');el('gate'+d).classList.toggle('warn',hp<45);
    const down=k.hardware.ciws.dead?['CIWS',k.hardware.ciws]:k.hardware.launcher.dead?['Battery',k.hardware.launcher]:null;
    const mood=k.freeze>0?'Offline '+Math.ceil(k.freeze)+'s':down?down[0]+' ↓ '+Math.ceil(down[1].rebuild)+'s':k.rout>0?'Recall '+Math.ceil(k.rout)+'s':k.ram?'Breacher':k.plague>0?'Outbreak':k.rally>0?'Rally':gun.reload>0?'Reload '+Math.ceil(gun.reload)+'s':'CIWS '+gun.level+' · '+gun.ammo+'/'+gun.max;
    text('mood'+d,mood);el('mood'+d).classList.toggle('warn',!!(down||k.ram||k.freeze||k.rout));
    const b=el('z'+d),why=g.brickReason(d),info=g.brickInfo(d);
    b.classList.toggle('off',!!why);
    text(b.lastElementChild,k.freeze>0?Math.ceil(k.freeze)+'s':k.dependency+'%');
    b.dataset.tip=(d?'West':'East')+' · '+(why||'Disable equipment for '+info.seconds+'s. Bids fall 25% for today.');
    b.ariaLabel='Brick '+side(d)+'. '+b.dataset.tip;
    let ram=el('ram'+d);ram.hidden=!k.ram;if(k.ram)ram.style.left=(50+k.ram.x*1.08)+'%';
   }
   for(let i=0;i<4;i++){
    const item=g.item(i),a=el('g'+i),on=g.unlocked(i),cost=g.cost(i);
    a.classList.toggle('locked',!on);
    const [cat,h,desc,img]=a.firstChild.children;
    if(img.dataset.key!==item.art){img.src=art(item);img.dataset.key=item.art}
    text(cat,i===1&&item.day>=4?'Weapons + 2 AT rockets':categories[i]);
    text(h,item.name.length<=17?item.name:item.label);
    text(desc,on?'Cost '+cash(cost)+(item.electronic?' · Linked':''):'Unlocks day '+g.stocked(i));
    a.firstChild.dataset.tip=item.name+' · '+item.detail+(item.electronic?' Adds 25% dependency.':'');
    for(let d=0;d<2;d++){
     const b=this.btn[d][i],bid=g.price(d,i),margin=bid-cost,bonus=g.want?.side===d&&g.want.good===i,why=g.why(d,i);
     b.classList.toggle('off',!!why);b.classList.toggle('loss',margin<0);b.classList.toggle('wanted',bonus);
     b.classList.toggle('teach',!!(this.teach&&i===0&&g.time<14&&g.stats.sold===0&&ready===g.wagons.length));
     text(b.children[1].firstChild,on?sign(margin):'—');text(b.children[1].lastChild,on?(g.glut(d,i)<.8?'Full ':'Bid ')+cash(bid):'');
     if(bonus)b.lastChild.style.transform='scaleX('+g.want.t/g.want.max+')';
     b.dataset.tip=(why?why+' · ':'')+side(d)+(on?' pays '+cash(bid)+' for '+item.name+'. Net '+sign(margin)+'.':'')+(bonus?' Priority order.':'');
     b.ariaLabel='Sell '+item.name+' to '+side(d)+' ('+keys[d][i]+')';
    }
   }
   if(this.teach&&g.stats.sold>0){this.act.taught();this.teach=null}
   text('guide',g.want?(g.want.side?'West':'East')+' requests '+g.item(g.want.good).label+' · '+Math.ceil(g.want.t)+'s':!ready?'Deployed':'');
   const r=g.letter;el('letter').hidden=!r;
   if(r){text('lfrom',r.from);text('ltext',r.text);text('lhint',r.hint||'');text(el('la').lastElementChild,r.a);text(el('lb').lastElementChild,r.b);text('countdown',Math.ceil(r.t)+'s');el('lt').style.transform='scaleX('+r.t/r.max+')'}
   const deals=g.deals().join('  ·  ');el('pact').hidden=!deals||!!r;if(deals)text('pact',deals);
   if(hover)this.showHint()
  },
  show(content){
   hideHint();
   const screen=el('screen');
   el('hud').inert=true;
   screen.hidden=false;
   screen.innerHTML=content;
   screen.scrollTop=0;
   // Keep Enter available for the default action until the player tabs to a button.
   screen.focus({preventScroll:true});
   this.shownAt=performance.now();
   if(this.prefs)this.settings(...this.prefs)
  },
  hide(){
   el('screen').hidden=true;
   el('screen').innerHTML='';
   el('hud').inert=false;
   this.t=0;
   hideHint()
  },
  settled(){return performance.now()-this.shownAt>230},
  utility(){return '<div class="utility"><button data-a="mute" title="Sound (M)"></button><button data-a="gfx" title="Graphics (G)"></button>'+(document.fullscreenEnabled?'<button data-a="fullscreen" title="Fullscreen">'+icon('full')+'</button>':'')+'</div>'},
  title(best){
   this.show('<div class="cover"></div><div id="dust"></div>'+this.utility()+'<div class="titleGroup">'+
    '<div class="brandlock"><div class="edition">'+emblem+'<span>Modern warfare</span></div>'+
    '<h1><span>War is good</span><b>Business</b></h1></div>'+
    '<p>Supply both armies. Profit from the fighting.<br>If either side wins, you’re out of business.</p>'+
    '<div class="actions">'+button('start','Start campaign','Enter')+button('help','Field manual','?','secondary')+'</div>'+
    (U.stats.available?'<label class="shareStats"><input type="checkbox" id="shareStats"><span>Share play stats<small>Help tune difficulty with milestones and a random 30-day browser ID.</small></span></label>':'')+
    (best>0?'<div class="record">'+icon('star')+' Best profit <b>'+cash(best)+'</b> · '+U.rank(best).name+'</div>':'')+'</div>');
    const share=el('shareStats');
    if(share){
      share.checked=U.stats.allowed;
      share.onchange=()=>U.stats.setAllowed(share.checked);
    }
    el('dust').innerHTML=Array.from({length:33},(_,i)=>'<i style="left:'+(20+Math.random()*80)+'%;animation-delay:-'+Math.random()*14+'s;animation-duration:'+(6+Math.random()*12)+'s"></i>').join('');
  },
  pause(g){
    this.show('<div class="page pause">'+top('Day '+pad(g.day))+'<h2>Paused</h2><p><b>'+g.cause.name+'</b> · '+g.cause.text+'</p><div class="nums">'+small('Cash',cash(g.purse))+small('Profit',cash(g.profit))+small('Delivered',g.stats.sold)+'</div><div class="actions">'+button('pause','Resume','P')+button('help','Field manual','?','secondary')+'</div>'+this.utility()+'<button data-a="home" class="quiet" id="retire">End campaign</button></div>');
    const retire=el('retire');retire.removeAttribute('data-a');retire.onclick=e=>{if(retire.dataset.a)return;e.stopPropagation();retire.textContent='Confirm end and return to title';retire.dataset.a='home'}
  },
  dawn(g){
   const newItems=change(g),stat=(pic,name,n,t='')=>'<div>'+icon(pic)+'<span>'+name+'</span><b class="'+t+'">'+n+'</b></div>';
   const choices=g.offers.map((o,i)=>{
     const u=U.UPGRADES.find(x=>x.id===o.id),c=o.paid||g.upCost(o.id),ok=g.purse-c>=g.breadMin()+4;
     const state=o.sold?'owned':ok?'buyable':'limited';
     return '<button data-buy="'+o.id+'" class="offer '+state+'" '+(o.sold?'disabled':'')+'>'+
      '<div class="art"><img src="'+window.art['upgrade-'+o.id]+'" alt="">'+kbd(i+1)+'</div>'+
      '<div class="cardname">'+icon(upgrades[o.id])+'<h3>'+u.name+'</h3></div><p>'+u.text+'</p>'+
      '<strong>'+(o.sold?'Purchased':cash(c))+icon(o.sold?'check':ok?'plus':'lock')+'</strong></button>'
   }).join('');
   const heading='<div class="shopHeading"><div>'+top('Day '+pad(g.day)+' complete')+'<h2>Upgrade your depot</h2></div>'+
     '<div class="wallet"><small>Available funds</small><b>'+cash(g.purse)+'</b></div></div>';
   const report='<div class="daily">'+stat('balance','Day profit',sign(g.today.profit),trend(g.today.profit))+stat('depotTruck','Deliveries',g.today.sold)+stat('casualty','Casualties',g.today.dead)+'</div>';
   const strip='<div class="inventory"><small>Inventory</small>'+U.UPGRADES.map(u=>{
     const n=u.id==='orders'?g.orders:g.upg[u.id];
     return '<span tabindex="0" aria-label="'+u.name+', '+n+'" class="'+(n?'':'void')+'">'+icon(upgrades[u.id])+'<b>'+n+'</b><i>'+u.name+'</i></span>'
   }).join('')+'</div>';
   const brief='<div class="brief">'+(newItems.length?'<p><b>New stock</b> '+newItems.join(' · ')+'</p>':'')+
     (g.day===3?'<p><b>Armor</b> Weapons now include two anti-tank launchers per load. Use firepower to back them up.</p>':'')+
     (g.tomorrow?'<p><b>'+g.tomorrow.name+'</b> '+g.tomorrow.text+'</p>':'')+'</div>';
   this.show('<div class="page shop">'+heading+report+'<div class="offers">'+choices+'</div>'+
    '<div id="denial" role="status">Buy upgrades or keep your funds for tomorrow’s shipments.</div>'+strip+
    '<div class="outlook">'+brief+button('next','Start day '+pad(g.day+1),'Enter')+'</div></div>');
  },
  over(g,best,record,war){
   const broke=g.winner<0,n=g.lostControl(),rank=U.rank(g.profit),k=g.stats;
   const story=broke?'You ran out of funds and emergency credit. Leave enough cash for your next truck.':side(g.winner)+' took the '+side(1-g.winner)+' headquarters. With the fighting over, both supply contracts have ended.';
   const tip=n?'The front tipped on day '+n.day+'. After that you sent '+n.won+' loads to the winner and '+n.lost+' to its opponent.':'Best sale '+cash(k.bestSale);
   this.show('<div class="page report">'+top(g.cause.name)+'<h2>'+(broke?'Bankrupt':'Peace broke out')+'</h2><p>'+story+'</p>'+
   '<div class="nums">'+small('Total profit',cash(g.profit),'amber')+small('Days',g.day)+small('Deliveries',k.sold)+small('Intercepts',k.intercepts)+'</div>'+
   (g.history.length>4?U.chart(g,n):'')+
   '<div class="badge">'+icon('star')+'<div><b>'+rank.name+'</b><span>'+(record?'New best profit':('Best '+cash(best)))+' · '+(rank.next?cash(Math.ceil(rank.more))+' to '+rank.next:'Highest rank')+'</span></div></div>'+
   '<div class="actions">'+button('start','New campaign','R')+button('home','Main menu','','secondary')+'</div></div>');
   U.bindChart(g,tip);
  }
 };
})(WG);
