((U)=>{
 const el=id=>document.getElementById(id),all=s=>document.querySelectorAll(s),
 text=(id,v)=>{let e=typeof id==='string'?el(id):id;if(e.textContent!==String(v))e.textContent=v},
 html=(id,v)=>{if(el(id).dataset.v!==v){el(id).innerHTML=v;el(id).dataset.v=v}},
 cash=U.fmt,exact=U.fmtExact,sign=n=>U.fmt(n,true),
 pad=n=>String(n).padStart(2,'0'),side=s=>U.SIDES[s].name,team=['east','west'],keys=['1234','7890'],
 categories=['Logistics','Weapons','Protection','Firepower'],
 emblem='<span class="emblem">'+window.emblem+'</span>',kbd=t=>'<kbd>'+t+'</kbd>',
 upgrades={plating:'shield',engineers:'casualty',service:'cash',wagon:'depotTruck',axle:'motor',bulk:'pallet',tongue:'accord',bonds:'vault',crate:'rack',mason:'bunker',orders:'recall'},
 small=(l,n,t='')=>'<div><small>'+l+'</small><b class="'+t+'">'+n+'</b></div>',
 top=(l)=>'<div class="eyebrow">'+emblem+l+'</div>',
 button=(action,txt,key,cls='primary')=>'<button class="'+cls+'" data-a="'+action+'"><span>'+txt+'</span>'+(key?kbd(key):icon('arrow'))+'</button>',
 trend=n=>n>=0?'pos':'neg',
 shortcut=(key,words)=>'<div>'+kbd(key)+'<span>'+words+'</span></div>',
 change=(g)=>{const list=[];for(let i=0;i<4;i++){let h=g.item(i,g.day+1);if(g.stocked(i)===g.day+1||h.day===g.day+1)list.push(h.name)}return list},
 manual=el('manual'),
 causeName=id=>U.CAUSES.find(c=>c.id===id)?.name||'Campaign',
 // Ten best campaigns on this device. The newest entry is marked after a run.
 recordTable=(list,mark)=>list.length?'<div class="tableScroll"><table class="records"><tr><th>#</th><th>Profit</th><th>Days</th><th>Scenario</th><th>Date</th></tr>'+
  list.map((r,i)=>'<tr class="'+(i+1===mark?'today':'')+'"><td>'+(i+1)+'</td><td>'+cash(r.profit)+'</td><td>'+r.days+'</td><td>'+causeName(r.cause)+(r.daily?' · Daily':'')+'</td><td>'+r.at+'</td></tr>').join('')+'</table></div>':
  '<p>No finished campaigns yet.</p>',
 unlockLine=meta=>{const next=meta.nextUnlock(),open=meta.unlocked().length,total=meta.UNLOCKS.length;
  return 'Scenarios unlocked '+open+'/'+total+(next?' · '+causeName(next.id)+' in '+next.left+' more day'+(next.left===1?'':'s')+' survived':'')};
 const pips=n=>'<span class="pips" aria-label="'+(n?U.Medals.GRADES[n-1]+' medal':'No medal yet')+'">'+[0,1,2].map(i=>'<i class="'+(i<n?'g'+i:'')+'"></i>').join('')+'</span>',
  favors=n=>n+(n===1?' favor':' favors'),
  amount=m=>m.money?cash(m.value)+' of '+cash(m.goal):Math.floor(m.value)+' of '+m.goal,
  medalRow=m=>'<li class="medal'+(m.done?' done':'')+'">'+pips(m.grade)+'<div><b>'+m.name+'</b><span>'+m.text+'</span>'+
   (m.done?'':'<div class="meter"><u style="transform:scaleX('+m.share.toFixed(3)+')"></u></div>')+'</div><small>'+(m.done?'Complete':amount(m)+'<em>+'+favors(m.reward)+'</em>')+'</small></li>',
  upgradeCard=(u,company,wide)=>{
   const have=company.state().upgrades[u.id],price=company.cost(u.id),ok=price!==null&&price<=company.state().favors;
   return '<button class="upgrade '+(price===null?'maxed':ok?'ready':'short')+'" data-upgrade="'+u.id+'" '+(ok?'':'disabled')+'>'+icon(u.icon)+
    '<span><b>'+u.name+(u.cost.length>1?' <em>'+have+'/'+u.cost.length+'</em>':'')+'</b><span>'+(have?'Now: '+u.level(have)+(price===null?'':'<br>Next: '+u.level(have+1)):u.text)+'</span></span>'+
    '<strong>'+(price===null?icon('check'):price+icon(ok?'plus':'lock'))+'</strong></button>'},
  fieldTiles=company=>(U.THEATERS||[]).length<2?'':'<div class="fields" role="group" aria-label="Battlefield">'+company.theaters().map(t=>
   '<button data-field="'+t.id+'" aria-pressed="'+(t.id===company.theater())+'" '+(t.open?'':'disabled')+'>'+(window.art['theater-'+t.id]?'<img alt="" src="'+window.art['theater-'+t.id]+'">':'')+
   '<span><b>'+t.name+'</b>'+(t.open?'<small>'+t.brief+'</small>':'<small>'+icon('lock')+t.needs+'</small>')+'</span></button>').join('')+'</div>';
 let was=false,hover=null;
 function hideHint(){hover=null;el('hint').hidden=true}
 const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&matchMedia('(hover: none)').matches;
 document.documentElement.classList.toggle('touch',touch);
 U.touch=touch;
 const defenseList=(g,k)=>U.DEFENSES.filter(d=>k.base[d.id]).map(d=>{
   const {ammo,capacity}=g.defenseAmmo(k.i,d.id);
   return d.name+' '+ammo+'/'+capacity;
 }).join(' · ')||'No air defenses';
 function baseMarket(g,selection){
  const stock=g.defenseStock(),system=stock.find(d=>d.id===selection);
  if(!system)return '<div class="awaiting">'+icon('target')+'<div><b>No defense orders</b> HQs request counters after an enemy attack with artillery, drones or aircraft.</div></div>';
  const kind=system.id,sales=g.baseSales,bulk=g.refillQuote();
  const unit=n=>kind==='laser'?(n===1?'cell':'cells'):kind==='ciws'?(n===1?'round':'rounds'):kind==='era'?(n===1?'tile':'tiles'):kind==='barracks'?(n===1?'squad':'squads'):kind==='hive'?(n===1?'drone':'drones'):kind==='bay'?(n===1?'mech':'mechs'):kind==='aps'?(n===1?'interceptor':'interceptors'):(n===1?'missile':'missiles');
  let open=0;
  const buttons=stock.map(d=>{
    const requests=g.k.map(k=>g.baseQuote(k.i,d.id)).filter(q=>q.unlocked&&q.quantity);
    const n=requests.length,refills=requests.filter(q=>q.restock).length;
    open+=n;
    const label=refills&&refills<n?'Install + refill':n+' '+(refills?'refill':'install')+(n>1?'s':'');
    return '<button data-system="'+d.id+'" aria-pressed="'+(d.id===kind)+'"><b>'+(d.id==='laser'?'Laser':d.name)+'</b>'+
      (n?'<span>'+label+'</span>':'<span class="complete">'+icon('check')+' Full</span>')+'</button>';
  }).join('');
  // Keep the action in place after a sale so a second tap cannot hit another order.
  const done=sales.filter(q=>q.restock),needed=bulk.count>0;
  let refill='';
  if(needed||done.length){
    const gain=needed?bulk.gain:done.reduce((sum,q)=>sum+q.gain,0);
    const title=needed?'Refill '+bulk.count+' batteries · Cost '+exact(bulk.totalCost)+' · Bid '+exact(bulk.bid)+' · Requires '+exact(bulk.cost)+' available':'All batteries restocked';
    const terms=needed?(bulk.reason?'Need '+cash(bulk.cost):'Start with '+cash(bulk.cost)+' · Bid '+cash(bulk.bid)):'Ammo full';
    refill='<button class="refillAll" data-a="refill" title="'+title+'" '+(bulk.reason||!needed?'disabled':'')+'>'+
      (needed?(bulk.reason?icon('lock'):kbd('A')):icon('check'))+'<span>'+(needed?'Refill all · '+bulk.count:'Refilled · '+done.length)+'<em>'+terms+'</em></span>'+
      '<b title="'+exact(gain,true)+'">'+sign(gain)+'</b></button>';
  }
  const offers=g.k.map(k=>{
    const d=k.i,q=g.baseQuote(d,kind),name=d?'West':'East',hp=Math.ceil(k.gate/k.gateMax*100);
    const sale=sales.find(receipt=>receipt.side===d&&receipt.kind===kind);
    const action=q.restock?'Refill':'Install',amount=q.quantity+' '+unit(q.quantity);
    const terms=action+' · '+amount;
    const summary=q.capacity+'/'+q.capacity+' '+unit(q.capacity);
    const status=sale?(sale.restock?'Refilled':'Installed'):q.reason;
    const title=side(d)+' · '+system.name+' · '+(status?status+' · ':'')+
      (sale?summary+' · Profit '+exact(sale.gain,true):q.unlocked&&q.quantity?terms+' · Cost '+exact(q.cost)+' · Bid '+exact(q.bid)+' · Profit '+exact(q.gain,true):q.unlocked?summary:'');
    const details=sale?'<b>'+sign(sale.gain)+'</b><small class="complete">'+icon('check')+status+'</small><small>'+summary+'</small>':
      (q.reason?'<strong>'+(q.reason==='Insufficient funds'?'Need '+cash(q.cost):q.reason)+'</strong>':'<b>'+sign(q.gain)+'</b>')+
      (q.unlocked&&q.quantity?'<small>'+terms+'</small><small>Cost '+cash(q.cost)+' · Bid '+cash(q.bid)+'</small>':q.unlocked?'<small>'+summary+'</small>':'');
    const short=kind==='barracks'&&!sale&&k.alive<g.k[1-d].alive*.6;
    return '<button class="contract '+team[d]+(sale?' receipt':'')+'" data-base="'+kind+'" data-side="'+d+'" aria-label="'+title+'" title="'+title+'" '+(q.reason?'disabled':'')+'>'+
      '<span>'+(q.reason?'':kbd(d?'W':'Q'))+name+' <em'+(short?' class="need">Needs troops':'>'+hp+'% HQ')+'</em></span>'+details+'</button>';
  }).join('');
  const tabs=stock.length>1?'<div class="systems" role="group" aria-label="Defense systems">'+buttons+'</div>':'';
  const progress=sales.length+open?' · '+sales.length+'/'+(sales.length+open)+' filled':' · Ammo full';
  return '<section class="baseMarket" aria-label="Defense orders">'+tabs+refill+
   '<div class="system"><img class="defenseArt" alt="" src="'+window.art['defense-'+kind]+'">'+
   '<div><small role="status">Defense orders'+progress+'</small><h3>'+system.name+'</h3><p>'+system.text.replace('AC-130','AC‑130')+'</p></div></div>'+
   '<div class="buyers">'+offers+'</div></section>';
 }
 function help(){
  if(manual.open)return manual.close();
  const game=U.game,g=game.sim;
  was=game.mode==='play'&&!game.paused&&g.phase==='war';if(was)UI.act.pause('manual');
  manual.innerHTML='<button id="exitHelp" class="x" aria-label="Close manual">'+icon('close')+'</button>'+top('Modern warfare')+
  '<h2>Field manual</h2><p>Sell to both armies for as many days as possible. Each day lasts 45 seconds. Prices use millions (M), billions (B) and trillions (T). The leader pays more. Supply its opponent before either headquarters falls. Your score is total profit.</p>'+
  '<ol class="basics"><li><b>Send a truck.</b> '+(touch?'Tap':'Click')+' East or West under a supply.</li><li><b>Get paid on arrival.</b> Each button shows your profit.</li><li><b>Help the side that is losing.</b> If one HQ falls, the war is over and so is your business.</li><li><b>Buy one perk</b> between days, then start the next day.</li></ol>'+
  '<div class="manualgrid"><div><h3>Dispatch</h3><p>Pay the cargo cost up front. Each button shows your profit on delivery.'+(touch?'':' The bid appears below it.')+' A gold border marks a premium order. Repeated sales lower demand. Returning trucks become available when parked. A truck lost to crossfire takes five seconds to replace. Undelivered cargo is lost.</p>'+
  '<h3>Control the front</h3><p>Send logistics to recruit, weapons for damage, exoskeletons for protection and firepower to stop tanks. During an outbreak, any logistics delivery restarts recruiting. Only a few infantry can attack an HQ at once. Tanks bypass that limit, fire at enemy armor and overrun infantry in their path. From day 4, each weapons delivery includes two single-use anti-tank launchers. Crews need a clear shot. Wrecks block direct fire. A destroyed launcher takes 9 seconds to rebuild. A destroyed CIWS battery takes 12.</p>'+
  '<h3>Four supplies</h3><p>Each slot upgrades automatically. Firepower starts with mortars and advances through rockets, drone swarms and aircraft. Send another truck whenever one is ready. Trucks on the road keep their original cargo and bid. Earlier deliveries can keep firing alongside the new ones.</p>'+
  '<h3>Defense sales</h3><p>Each HQ orders defenses only after its opponent uses that weapon. Artillery opens CIWS orders, rockets open Iron Dome, drones open lasers and combat aircraft open Patriot. The AC-130 can divert Patriot missiles with flares.</p>'+
  '<h3>Towers</h3><p>A tower turns one sale into a steady stream of units, with no truck and no tapping. The recruiting tower opens after day 1 and sends a squad every 8 seconds. The drone tower opens after day 5 and launches a drone every 5 seconds. The mech bay opens after day 10 and builds a mech every 26 seconds. Each works until its stock runs out, then waits for a refill. Enemy fire support aims some rounds at towers, and a front line that passes one tears it down. A side that loses a tower pays full price for the next.</p>'+
  '<h3>Tank kits</h3><p>Once a side\u2019s tank has taken anti-tank fire, that side orders reactive armor. Each of its six tiles blunts one rocket, missile or tank round. After a rocket or missile hit it also orders Trophy, whose four interceptors each destroy one incoming rocket, missile or drone while the side has power. Refill both between waves.</p>'+
  '<p>Select a system, then sell to either or both HQs. Fill as many orders as you can finance between waves. Cover each cost up front and collect the bid immediately. The large number shows your profit. Batteries reload from finite supplies. Check Inventory for remaining ammunition. Refill all replaces spent ammo across both HQs and skips new installations. It starts with the cheapest refill and uses the proceeds to fund the next one.</p>'+
  '<h3>Depot perks</h3><p>Buy one perk per wave or save your money. Offers cover fleet capacity, earnings and survival. A damaged HQ can draw a repair offer. Perks last for the campaign. Deepfake orders are single use. Check Inventory to see both armies’ defenses and your purchases.</p>'+
  '<h3>Between days</h3><p>After day 3, select one optional order. Select it again to cancel. Starting the day pays for it. Both HQs, your fleet and shipments survive. A nuclear reset costs 10% of closing cash (at least $1.4B). It clears both armies and their stock. Fresh infantry lose 4 HP/s for 15s. From day 11, send logistics for decontamination. Sealed suits cut damage to 1 HP/s.</p>'+
  '<p>An EMP costs 5% (at least $700M). It destroys deployed mechs, tanks, drones and aircraft on both sides, silences electronics for 8s and leaves infantry in place. Both orders then lock for one day after an EMP or two after a nuclear reset.</p>'+
  '<h3>Mechanized support</h3><p>From day 11, protection delivers a robot and suits. Sentry rovers guard HQ, gun dogs escort the lead squad, then heavier units take on armor. Each side fields two machines. Another load refits the weaker one. Rifle fire, fire support and rival mechs can destroy them. A shutdown stops them. From day 13, logistics repairs them.</p>'+
  '<h3>Intervene</h3><p>A deepfake order shows the leading army its own general calling a retreat. Each electronic shipment adds 25% dependency. You can brick one side each day. It loses 50 points of dependency and cuts bids by 25% for the rest of the day.</p>'+
  '<p>25% disables electronics and CIWS for 5s. At 50%, ground vehicles and heavy fire stop for 8s. Planes keep flying without firing. At 75%, troops stop moving for 10s. At 100%, combat and recruitment also stop for 15s.</p></div>'+
  (touch?'<div><h3>Touch controls</h3><p>Tap an East or West profit to send a truck. Tap cargo for details. Drag to move the map. Pinch to zoom in on the spot between your fingers. Twist with two fingers to turn all the way around. Tap the box to hide the depot.</p></div>':'<div class="shortcuts"><h3>Controls</h3>'+[
  ['1 2 3 4','Sell to Eastern Coalition'],['7 8 9 0','Sell to Western Alliance'],['5 6','Answer radio calls'],['F','Deepfake order'],['Z X','Brick East / West'],['H','Map overview'],['V','Hide or show the depot'],['Space','Focus on front'],['WASD / ↑↓←→','Pan map'],['Q E','Rotate view'],['P / Esc','Pause or resume'],['G / M','Graphics / sound'],['1 2 3','Buy daily upgrades'],['← →','Change defense between waves'],['Q W','Sell defense to East / West'],['A','Refill all defenses between waves'],['N / E','Nuclear reset / EMP between days'],['Enter','Start or advance day'],['R','Restart after loss'],['?','Field manual']].map(r=>shortcut(...r)).join('')+
  '<p>Drag to pan. Zoom with the wheel or pinch. Right-drag or twist with two fingers to rotate.</p></div>')+'</div>'+
  '<h3>Company</h3><p>Every campaign earns favors: one for each day you complete and one more once you complete a day, up to 40, plus favors for medals. They are yours the moment you earn them. Spend them at Head office on upgrades that last. Favors you have earned also raise your company level, which opens battlefields and truck paint. Medals count in every campaign. The daily operation ignores upgrades, so everyone starts it equal.</p>'+
  '<h3>Boardroom</h3><p>From day 2 someone may make you an offer between days. Each states its full price before you answer. You can always say no, and an offer you ignore counts as no. Only a demand has a price for refusing, and it says so.</p>'+
  '<h3>First days</h3><p>On your first campaign the clock waits for your first truck, and both armies ask for it. '+(touch?'Tap':'Click')+' an army, or East or West under Rations. During days 1 to 3, the first HQ to collapse holds for 8 seconds on emergency reserves, once per campaign. Use the time to send it rations. Your first four campaigns are easier through day 4: an HQ takes twice as long to breach, and the one reprieve brings an airlift that drives the attackers back. Reaching day 6 ends this early.</p>'+
  '<h3>Daily operation</h3><p>One scenario and one battlefield per calendar day (UTC), the same for everyone. Play it as often as you like. Your best profit and your streak of consecutive days stay on this device.</p>'+
  '<h3>Forecasts</h3><p>A forecast can change the next day. After day 16 there is one every day. Arms Fair raises defense profits, Hazard Pay raises priority orders, Mobilization speeds up recruiting and Sanctions raise weapon and firepower costs.</p>'+
  '<h3>Service record</h3><p>'+unlockLine(U.game.meta)+'. Longest war '+U.game.meta.career().longest+' days across '+U.game.meta.career().campaigns+' campaigns.</p>'+recordTable(U.game.meta.records())+
  '<h3>Supply progression</h3><div class="tableScroll"><table><tr><th>Day</th>'+categories.map(t=>'<th>'+t+'</th>').join('')+'</tr>'+
  Array.from({length:U.lastTechDay},(_,k)=>'<tr class="'+(g.day===k+1?'today':'')+'"><td>'+(k+1)+'</td>'+categories.map((c,i)=>'<td>'+(g.stocked(i)>k+1?'—':g.item(i,k+1).name)+'</td>').join('')+'</tr>').join('')+
  '</table></div>'+
  (U.stats.available?'<h3>Play stats</h3>'+
   '<p>The hosted game automatically sends play stats to PostHog in the US to help tune difficulty. It counts page loads, campaigns, deliveries, purchases, active play time, pauses and how far you get. It also reports game version, control type, graphics fallback and when you leave the page.</p>'+
   '<p>Each campaign gets a fresh random ID. The game saves no tracking ID and records no screen or keystrokes. It keeps a count of campaigns and play days on this device and sends those two numbers with each campaign, along with the scenario and whether it was the daily operation. PostHog receives connection details such as your IP address when a request arrives. Earlier opt-outs and browser privacy signals are respected.</p>':'')+
  '<button class="secondary" id="manualDone" style="margin-top:20px">Close manual</button>';
  el('manualDone').onclick=()=>manual.close();
  el('exitHelp').onclick=()=>manual.close();manual.showModal();manual.scrollTop=0;
 }
 manual.onclose=()=>{if(was&&U.game.paused&&!document.hidden)UI.act.pause();was=false};
 const UI=U.UI={
  ticker:new U.Ticker(o=>{el('newsArea').className=o?'show '+o.kind:'';if(o)text('news',o.text)}),
  news(...a){this.ticker.say(...a)},help,
  recallBlock(g){
   if(!g.orders)return 'No deepfake orders left.';
   if(g.is('inspection'))return 'Comms check blocks recalls today.';
   if(g.mods.press)return 'No deepfake orders while the cameras roll.';
   if(g.k[g.lead>=0?0:1].rout)return 'The leading army is already falling back.';
   return '';
  },
  fullscreen(){try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{})}catch{}},
  settings(muted,gfx,paused){
   for(const e of all('#bMute,[data-a="mute"]')){e.innerHTML=icon(muted?'mute':'sound');e.title=(muted?'Enable':'Mute')+' sound'+(touch?'':' (M)');e.ariaLabel=e.title}
   for(const e of all('#bGfx,[data-a="gfx"]')){e.innerHTML=icon('speed')+'<span>'+gfx+'</span>';e.title='Graphics · '+gfx+(touch?'':' (G)');e.ariaLabel=e.title}
   el('bPause').innerHTML=icon(paused?'play':'pause');
   el('bPause').ariaLabel=paused?'Resume':'Pause';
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
   if(touch)for(const node of all('[title]'))node.title=node.title.replace(/ \([A-Za-z?]+\)$/,'');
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
   const dismissInventory=e=>{
    // Tapping plain text inside Inventory can focus the screen itself.
    if(e.type==='focusin'&&e.target===e.currentTarget)return;
    const panel=el('screen').querySelector('.intel[open]');
    if(panel&&!panel.contains(e.target))panel.open=false;
   };
   el('screen').addEventListener('focusin',dismissInventory);
   el('screen').addEventListener('pointerdown',dismissInventory);
   el('screen').addEventListener('click',e=>{const a=e.target.closest('button');if(a?.dataset.a==='fullscreen')e.preventDefault()});
   window.addEventListener('blur',hideHint);
  },
  inventoryKey(key){
   const screen=el('screen'),panel=screen.querySelector('.intel[open]');
   if(!panel)return false;
   // Reveal the requested action before spending or starting another day.
   const targets={a:'.refillAll',q:'[data-base][data-side="0"]',w:'[data-base][data-side="1"]',
    n:'[data-order="nuke"]',e:'[data-order="emp"]'};
   let target;
   if(/^[123]$/.test(key))target=screen.querySelectorAll('.offer')[+key-1];
   else if(Object.hasOwn(targets,key))target=screen.querySelector(targets[key]);
   else if(key!=='escape'&&key!=='enter')return false;
   panel.open=false;
   (target&&!target.disabled?target:panel.querySelector('summary')).focus();
   return true;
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
   const place=(side,x,y,z,ratio,offline=false,status='')=>{
    if((ratio>=1&&!offline&&!status)||!(ratio>0))return;
    const m=r.cam.vp;
    if(m[3]*x+m[7]*y+m[11]*z+m[15]<1)return;
    const [sx,sy]=r.screen(x,y,z);
    if(sx<0||sy<0||sx>innerWidth||sy>innerHeight)return;
    let e=layer.children[count++];
    if(!e){e=document.createElement('i');e.innerHTML='<u></u>'+icon('outage')+'<b></b>';layer.append(e)}
    e.hidden=false;
    text(e.lastChild,offline?'':status);
    e.style.transform='translate3d('+Math.round(sx-15)+'px,'+Math.round(sy-5)+'px,0)';
    e.className=team[side]+(offline?' stalled':'')+(ratio>=1?' full':'');
    e.firstChild.style.transform='scaleX('+ratio+')';
   };
   for(const k of g.k){
    const tank=k.ram;
    if(tank)place(k.i,tank.px+(tank.x-tank.px)*alpha,U.World.height(tank.x,tank.z)+3.3,tank.z,tank.hp/tank.max,g.disabled(k.i,2));
    for(const m of g.mechs)if(m.s===k.i&&!m.dead)
      place(k.i,m.px+(m.x-m.px)*alpha,U.World.height(m.x,m.z)+U.mechTop(m.tier),m.z,m.hp/m.max,g.offline(m.s));
    if(g.disabled(k.i,3)){
      // One movement warning per visible squad, capped to keep the fight readable.
      let shown=0;
      for(const u of g.men)if(u.s===k.i&&u.flag&&!u.dead&&shown<5){
        place(k.i,u.x,U.World.height(u.x,u.z)+2.6,u.z,1,true);shown++;
      }
    }
    for(const a of Object.values(k.hardware)){
     const offline=a.key==='launcher'?g.disabled(k.i,2):a.key==='ciws'||['jet','gunship','quad','ac130','carrier'].includes(a.kind)?g.offline(k.i):g.disabled(k.i,2);
     const status=a.key==='quad'&&a.cloaked?'Cloaked':'';
     if(a.dead||a.hp>=a.max&&!offline&&!status)continue;
     const lag=(1-alpha)*U.TUNE.STEP;
     const pos=k.air[a.key]>0?U.airPose(a.kind,k.i,U.airTime(k,a.kind,lag)):a;
     place(k.i,pos.x,pos.y+(a.air?2.12:2.35),pos.z,a.hp/a.max,offline,status);
    }
   }
   for(;count<layer.children.length;count++){
    const e=layer.children[count];
    if(!e.hidden){e.hidden=true;e.className='';text(e.lastChild,'')}
   }
  },
  update(g,dt,best){
   this.ticker.step(dt);this.t=(this.t||0)-dt;if(this.t>0)return;this.t=.084;
   text('gold',cash(g.purse));text('profit',cash(g.profit));el('profit').className=trend(g.profit);
   el('gold').title=exact(g.purse);el('profit').title=exact(g.profit);
   text('best','Best '+cash(best));text('dayn','DAY '+pad(g.day));text('clock','0:'+pad(Math.max(0,Math.ceil(U.TUNE.DAY-g.clock))));
   el('time').style.setProperty('--left',(100*(1-g.clock/U.TUNE.DAY))+'%');
   el('cond').hidden=!g.cond;if(g.cond){text('cond',g.cond.name+' · '+g.cond.brief)}
   const cut=g.k.find(k=>k.freeze>0),failure=el('failure'),hazard=el('hazard');
   failure.hidden=!cut;
   if(cut){
    const tier=cut.brickTier;
    const angry=['','You fried our targeting systems!','Our vehicles are dead. Fix this!','We can’t move! What did you sell us?','My entire army is down. You’re paying for this!'];
    const fault=['','Electronics offline','Vehicles stalled','Movement locked','Army immobilized'];
    failure.className=team[cut.i];
    html('failure',icon('rage')+'<span><b>'+U.SIDES[cut.i].king+' · '+fault[tier]+' · '+Math.ceil(cut.freeze)+'s</b>“'+angry[tier]+'”</span>');
   }
   hazard.hidden=!(g.fallout||g.emp);
   if(!hazard.hidden){
    const protectedSides=g.k.filter(k=>k.decon>0).map(k=>(k.i?'West':'East')+' safe '+Math.ceil(k.decon)+'s');
    text('hazard',g.emp?'EMP · Both sides offline '+Math.ceil(g.emp)+'s':'Fallout '+Math.ceil(g.fallout)+'s · Infantry −4 HP/s'+(protectedSides.length?' · '+protectedSides.join(' · '):''));
   }
   const pos=Math.min(100,Math.max(0,50+49*g.lead))+'%';
   el('terr').style.width=pos;el('cursor').style.left=pos;
   const block=this.recallBlock(g);
   text('orders','×'+g.orders);el('forge').classList.toggle('off',!!block);
   el('forge').dataset.tip=block||'Recall the leading army for '+g.fooled().toFixed(1)+'s. Repeated orders lose effectiveness.';
   const ready=g.wagons.filter(x=>x.state==='idle').length;
   text('wagons',ready?ready+'/'+g.wagons.length+' ready':'Next in '+U.nextTruck(g)+'s');
   if(this.fleet!==g.wagons.length){this.fleet=g.wagons.length;el('trucks').innerHTML=g.wagons.map(()=>'<i>'+icon('truck')+'<u></u></i>').join('')}
   g.wagons.forEach((w,i)=>{let e=el('trucks').children[i];e.className=w.state==='idle'?'ready':team[w.side]+' '+w.state;
   e.children[1].style.transform='scaleX('+(w.state==='idle'?0:w.t)+')';
   e.dataset.tip=w.state==='repair'?'Truck lost · replacement in '+Math.ceil(w.repair)+'s':w.state==='idle'?'Truck '+(i+1)+' ready':w.state==='back'?'Returning to depot':(w.trip&&!w.trip.started?'In queue · ':'')+(w.load?.name||'Special cargo')+' → '+side(w.side)+' · '+cash(w.price)});
   text('brickStatus',g.usedBrick?'Used':'1 / day');
   for(let d=0;d<2;d++){
    const k=g.k[d],gun=k.ciws,hp=Math.max(0,Math.ceil(k.gate/k.gateMax*100));
    text('men'+d,k.alive);text('gate'+d,'HQ '+hp+'%');el('gate'+d).classList.toggle('warn',hp<45);
    el('gate'+d).title=Math.ceil(k.gate)+'/'+Math.ceil(k.gateMax)+' HP · '+defenseList(g,k);
    const down=k.hardware.ciws?.dead?['CIWS',k.hardware.ciws]:k.hardware.launcher.dead?['Battery',k.hardware.launcher]:null;
    const highAir=g.k[1-d].air.ac130>0;
    const dry=U.DEFENSES.find(a=>k.base[a.id]&&!g.defenseAmmo(d,a.id).ammo);
    const covered=k.base.patriot&&g.defenseAmmo(d,'patriot').ammo;
    // Time-sensitive warnings need the status line even while bids are reduced.
    const mood=g.emp?'EMP '+Math.ceil(g.emp)+'s':
      k.freeze>0?'Offline '+Math.ceil(k.freeze)+'s':
      k.plague>0?'Outbreak '+Math.ceil(k.plague)+'s':
      highAir?(covered?'Patriot':'Air raid'):
      down?down[0]+' ↓ '+Math.ceil(down[1].rebuild)+'s':
      dry?({ciws:'CIWS',dome:'Dome',laser:'Laser',patriot:'Patriot'})[dry.id]+' empty':
      k.rout>0?'Recall '+Math.ceil(k.rout)+'s':k.ram?'Breacher':k.rally>0?'Rally':
      gun.reload>0?'Reload '+Math.ceil(gun.reload)+'s':k.penalty?'Bids −25%':'';
    text('mood'+d,mood);
    el('mood'+d).classList.toggle('warn',!!(g.emp||k.freeze||k.plague||highAir&&!covered||dry||down||k.ram||k.rout));
    el('mood'+d).closest('.side').classList.toggle('angry',k.penalty>0);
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
    if(img.dataset.key!==item.art){img.src=window.art[item.art];img.dataset.key=item.art}
    text(cat,categories[i]);
    text(h,item.name.length<=(innerWidth<360?15:17)?item.name:item.label);
    text(desc,on?cash(cost)+(item.electronic?' · Linked':''):'Unlocks day '+g.stocked(i));
    a.firstChild.dataset.tip=item.name+' · '+item.detail+(item.electronic?' Adds 25% dependency.':'')+(on?' Cost '+exact(cost)+'.':'');
    for(let d=0;d<2;d++){
     const b=this.btn[d][i],bid=g.price(d,i),margin=bid-cost,bonus=g.want?.side===d&&g.want.good===i,why=g.why(d,i);
     // A depot with every truck out is busy, not broken. Keep its prices lit.
     const busy=why==='All trucks deployed',tag=g.rookie&&g.day<6&&Math.abs(g.lead)>.33?(g.lead>0?0:1)===d?'leads':'help':'';
     b.classList.toggle('off',!!why&&!busy);b.classList.toggle('busy',busy);b.classList.toggle('risky',tag==='leads');b.classList.toggle('loss',margin<0);b.classList.toggle('wanted',bonus);
     const aid=this.aid;
     b.classList.toggle('teach',aid?(aid.side===d||aid.side===2)&&(aid.good<0||aid.good===i)&&!why:!!(this.teach&&i===0&&g.time<14&&g.stats.sold===0&&ready===g.wagons.length));
     text(b.children[1].firstChild,on?sign(margin):'—');text(b.children[1].lastChild,(tag==='help'?'Help ':'')+(d?'West':'East')+(tag==='leads'?' leads':'')+(!touch&&on&&!tag?(g.glut(d,i)<.8?' · Full ':' · ')+cash(bid):''));
     if(bonus)b.lastChild.style.transform='scaleX('+g.want.t/g.want.max+')';
     b.dataset.tip=(why?why+' · ':'')+side(d)+(on?' pays '+exact(bid)+' for '+item.name+'. Net '+exact(margin,true)+'.':'')+(bonus?' Priority order.':'')+(g.k[d].penalty?' Angry buyer · bids down 25% today.':'');
     b.ariaLabel='Sell '+item.name+' to '+side(d)+(touch?'':' ('+keys[d][i]+')')+'. '+b.dataset.tip;
    }
   }
   if(this.teach&&g.stats.sold>0){this.act.taught();this.teach=null}
   text('guide',g.want?(g.want.side?'West':'East')+' requests '+(g.want.good===3?'firepower':g.item(g.want.good).label)+' · '+Math.ceil(g.want.t)+'s':!ready?'Deployed':this.aid?.side===2?(touch?'Tap':'Click')+' East or West':'');
   const r=g.letter;el('letter').hidden=!r;this.showMedals();
   if(r){text('lfrom',r.from);text('ltext',r.text);text('lhint',r.hint||'');text(el('la').lastElementChild,r.a);text(el('lb').lastElementChild,r.b);text('countdown',Math.ceil(r.t)+'s');el('lt').style.transform='scaleX('+r.t/r.max+')'}
   const deals=g.deals().join('  ·  ');el('pact').hidden=!deals||!!r;if(deals)text('pact',deals);
   if(hover)this.showHint()
  },
  // The current paid task, above the battlefield notices.
  task(t){
   const node=el('task');
   node.hidden=!t;
   document.body.dataset.task=t?t.id+(t.id==='other'?t.aid:''):'';
   if(!t){node.dataset.v='';return}
   html('task','<span class="step">'+(t.step||t.n+'/'+t.total)+'</span><b>'+t.title+'</b><em>'+t.reward+'</em>');
  },
  talk(side,line){
   const node=el('talk');
   node.hidden=side<0;
   if(side<0)return;
   node.className=team[side];
   const key=side?'general-west':'general-east';
   node.innerHTML=(window.art[key]?'<img alt="" src="'+window.art[key]+'">':'')+'<span><small>'+U.SIDES[side].king+'</small>'+line+'</span>';
  },
  placeTalk(d,x,y){
   const node=el('talk'),w=node.offsetWidth,h=node.offsetHeight,bound=el('fieldBounds').getBoundingClientRect(),notices=el('notices').getBoundingClientRect();
   if(!Number.isFinite(x+y))return;
   // Keep the whole bubble inside the visible field, on the speaker's half.
   const left=U.clamp(x-(d?w-34:34),8,bound.width-w-8),top=U.clamp(y-h-12,Math.max(el('track').getBoundingClientRect().bottom,notices.height?notices.bottom:0)+12,bound.height-h-60);
   node.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0)';
  },
  // Until the first truck leaves, each headquarters asks for lunch with a button of its own.
  calls(spots){
   const box=el('calls');
   if(box.hidden!==!spots)box.hidden=!spots;
   if(!spots)return document.body.classList.remove('tight');
   if(!box.children.length){
    box.innerHTML=[0,1].map(d=>'<button class="'+team[d]+'" aria-label="Send lunch to '+side(d)+'">'+icon('truck')+'<span><small>'+side(d)+'</small><b>Send lunch</b></span><i>'+icon('tap')+'</i></button>').join('');
    [...box.children].forEach((b,d)=>b.onclick=()=>this.act.send(d,0));
   }
   const bound=el('fieldBounds').getBoundingClientRect(),notices=el('notices').getBoundingClientRect(),roof=Math.max(el('track').getBoundingClientRect().bottom,notices.height?notices.bottom:0)+10,floor=bound.height-box.firstChild.offsetHeight-60,talk=72;
   // A small screen has room for the buttons or for the general. The buttons win.
   const tight=roof+talk>floor;
   document.body.classList.toggle('tight',tight);
   [...box.children].forEach((b,d)=>{
    const [x,y]=spots[d],w=b.offsetWidth;
    if(!Number.isFinite(x+y))return;
    b.style.translate=Math.round(U.clamp(x-w/2,8,bound.width-w-8))+'px '+Math.round(U.clamp(y+4,Math.min(roof+(tight?0:talk),floor),floor))+'px';
   });
  },
  callAt(x,y){
   return el('calls').hidden?-1:[...el('calls').children].findIndex(b=>{const r=b.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom});
  },
  // Medals wait for a closed shop, an answered call and a quiet general, then arrive one or two at a time.
  held:[],
  medal(m){this.held.push(m)},
  showMedals(){
   if(!this.held.length||!el('screen').hidden||!el('letter').hidden||!el('talk').hidden||el('toasts').children.length>1)return;
   const m=this.held.shift(),e=document.createElement('div');
   e.className='medalToast';
   e.innerHTML=pips(m.grade+1)+'<div><small>'+m.label+' medal</small><b>'+m.name+'</b></div><em>+'+favors(m.reward)+'</em>';
   el('toasts').append(e);
   setTimeout(()=>e.remove(),4200);
  },
  // Lasting upgrades, battlefields, paint and medals.
  office(company,medals){
   const box=el('office'),draw=()=>{
    const c=company.state(),next=company.nextLevel(),top=box.scrollTop;
    box.innerHTML='<button id="exitOffice" class="x" aria-label="Close head office">'+icon('close')+'</button>'+
     '<div class="officeHead"><div><div class="eyebrow">'+emblem+'Head office</div><h2>'+company.LEVELS[company.level()].name+'</h2></div>'+
     '<div class="wallet"><small>Favors</small><b>'+c.favors+'</b></div></div>'+
     (next?'<div class="levelBar"><div class="meter"><u style="transform:scaleX('+((c.earned-next.from)/(next.at-next.from)).toFixed(3)+')"></u></div><small>'+favors(next.left)+' to '+next.name+'</small></div>':'<p class="levelBar"><small>Top of the food chain</small></p>')+
     '<h3>Lasting upgrades</h3><div class="upgrades">'+company.UPGRADES.map(u=>upgradeCard(u,company)).join('')+'</div>'+
     ((U.THEATERS||[]).length>1?'<h3>Battlefield</h3>'+fieldTiles(company):'')+
     '<h3>Truck paint</h3><div class="paints">'+company.liveries().map(l=>'<button data-paint="'+l.id+'" aria-pressed="'+(l.id===company.livery().id)+'" '+(l.open?'':'disabled')+'><i style="background:'+l.swatch+'">'+(l.open?'':icon('lock'))+'</i><b>'+l.name+'</b>'+(l.open?'':'<small>'+l.needs+'</small>')+'</button>').join('')+'</div>'+
     '<h3>Medals <small>'+medals.earned()+' of '+medals.total+'</small></h3><ul class="medals">'+medals.all().map(medalRow).join('')+'</ul>'+
     '<button class="secondary" id="officeDone">Close</button>';
    el('exitOffice').onclick=el('officeDone').onclick=()=>box.close();
    box.scrollTop=top;
   };
   box.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.upgrade&&this.act.upgrade(b.dataset.upgrade)||b.dataset.field&&company.deploy(b.dataset.field)||b.dataset.paint&&company.paint(b.dataset.paint)){
     const {upgrade,field,paint}=b.dataset;
     draw();
     // Keep the keyboard where it was, or on the next upgrade when this one is sold out.
     (box.querySelector(upgrade?'[data-upgrade="'+upgrade+'"]:not(:disabled)':field?'[data-field="'+field+'"]':'[data-paint="'+paint+'"]')||box.querySelector('[data-upgrade]:not(:disabled)')||el('officeDone')).focus({preventScroll:true});
    }
   };
   box.onclose=()=>{if(U.game.mode==='title')this.title(U.game.best,U.game.meta,company,medals);else if(U.game.mode==='over')this.rewards(company)};
   draw();
   box.showModal();
   box.scrollTop=0;
  },
  fields(company,id){
   const old=el('screen').querySelector('.fields'),keys=document.activeElement===document.body;
   if(!old)return;
   old.outerHTML=fieldTiles(company);
   if(keys&&!touch)el('screen').querySelector('[data-field="'+id+'"]')?.focus({preventScroll:true});
  },
  // The next upgrade to buy, or how far away it is. Shown after a campaign.
  rewards(company){
   const node=el('screen').querySelector('.spend');
   if(!node)return;
   const ready=company.affordable().sort((a,b)=>company.cost(b.id)-company.cost(a.id)).slice(0,2),next=company.cheapest(),have=company.state().favors;
   node.innerHTML=ready.length?ready.map(u=>upgradeCard(u,company)).join(''):
    next?'<div class="levelBar"><div class="meter"><u style="transform:scaleX('+Math.min(1,have/company.cost(next.id)).toFixed(3)+')"></u></div><small>'+favors(company.cost(next.id)-have)+' to '+next.name+'</small></div>':'';
  },
  spend(id,company,act){if(act.upgrade(id))this.rewards(company)},
  show(content){
   hideHint();
   const screen=el('screen');
   el('hud').inert=true;
   screen.hidden=false;
   screen.innerHTML=content;
   screen.scrollTop=0;
   // Pinned rows reach the edge of the screen, past its padding.
   screen.style.setProperty('--below',getComputedStyle(screen).paddingBottom);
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
  utility(extra=''){return '<div class="utility"><button data-a="mute" title="Sound (M)"></button><button data-a="gfx" title="Graphics (G)"></button>'+(document.fullscreenEnabled?'<button data-a="fullscreen" title="Fullscreen">'+icon('full')+'</button>':'')+extra+'</div>'},
  title(best,meta,company,medals){
   const daily=meta.today(),career=meta.career(),fresh=!career.campaigns,ready=fresh?0:company.affordable().length;
   this.show('<div class="cover"></div><div id="dust"></div>'+this.utility('<button data-a="studio">'+icon('heart')+'<span>'+U.studio.title+'</span></button>')+'<div class="titleGroup">'+
    '<div class="brandlock"><div class="edition">'+emblem+'<span>Modern warfare</span></div>'+
    '<h1><span>War is good</span><b>Business</b></h1></div>'+
    '<p>Supply both armies. Profit from the fighting.<br>If either side wins, you’re out of business.</p>'+
    // A new player gets one decision. The rest opens after the first campaign.
    (fresh?'<div class="actions first">'+button('start','Start selling','Enter')+'</div>':
    '<div class="actions">'+button('start','Start campaign','Enter')+
     '<button class="secondary" data-a="office"><span>Head office</span>'+(ready?'<i class="count" aria-label="'+ready+' upgrades ready">'+ready+'</i>':kbd('O'))+'</button>'+
     button('daily','Daily operation','D','secondary')+button('help','Field manual','?','secondary')+'</div>'+(company.theaters().filter(t=>t.open).length>1?fieldTiles(company):'')+
    '<div class="dailyNote">'+icon('sun')+'<span>Today · <b>'+causeName(daily.cause)+'</b>'+(daily.best!==null?' · Your best '+cash(daily.best):' · Not played yet')+(daily.streak>1?' · '+daily.streak+'-day streak':'')+'</span></div>')+
    (U.stats.allowed?'<small class="statsNote">Campaign stats go to PostHog. Each run gets a new ID.</small>':'')+
    (best>0?'<div class="record">'+icon('star')+'<span>Best profit <b>'+cash(best)+'</b> · '+U.rank(best).name+(career.longest?' · Longest war '+career.longest+' days':'')+'</span></div>':'')+'</div>');
    el('dust').innerHTML=Array.from({length:33},(_,i)=>'<i style="left:'+(20+Math.random()*80)+'%;animation-delay:-'+Math.random()*14+'s;animation-duration:'+(6+Math.random()*12)+'s"></i>').join('');
  },
  pause(g){
    this.show('<div class="page pause">'+top('Day '+pad(g.day))+'<h2>Paused</h2><p><b>'+g.cause.name+'</b> · '+g.cause.text+'</p><div class="nums">'+small('Cash',cash(g.purse))+small('Profit',cash(g.profit))+small('Delivered',g.stats.sold)+'</div>'+
     (U.game.meta.career().campaigns>1?'<ul class="medals near">'+U.game.medals.nearest(3).map(medalRow).join('')+'</ul>':'')+'<div class="actions">'+button('pause','Resume','P')+button('help','Field manual','?','secondary')+'</div>'+this.utility()+'<button class="quiet" id="retire">End campaign</button></div>');
    const retire=el('retire');retire.onclick=e=>{if(retire.dataset.a)return;e.stopPropagation();retire.textContent='Confirm end and return to title';retire.dataset.a='retire'}
  },
  cycle(n){
   const g=U.game.sim,list=g.defenseStock(),i=list.findIndex(d=>d.id===this.system);
   if(list.length>1)this.selectSystem(list[(i+n+list.length)%list.length].id);
  },
  selectSystem(kind,restoreFocus=false){
   const g=U.game.sim;
   if(g.phase!=='dawn'||!g.defenseStock().some(d=>d.id===kind))return;
   const time=this.shownAt;
   this.system=kind;
   this.dawn(g);
   this.shownAt=time;
   if(restoreFocus&&!touch)el('screen').querySelector('[data-system][aria-pressed=true]')?.focus({preventScroll:true});
  },
  dawn(g){
   const redraw=el('screen').querySelector('.shop'),scroll=redraw?el('screen').scrollTop:0;
   const budget=g.purse-(g.operation?.cost||0);
   const chosen=g.offers.find(o=>o.sold),newItems=change(g);
   if(!redraw||!g.defenseStock().some(s=>s.id===this.system))this.system=g.suggestedDefense();
   const heading='<div class="shopHeading"><div class="shopTitle">'+emblem+'<div><div class="eyebrow">Day '+pad(g.day)+' complete</div><h2>Between waves</h2></div></div>'+
     '<div class="wallet"><small>'+(g.operation?'After order':'Available funds')+'</small><b title="'+exact(budget)+'">'+cash(budget)+'</b></div></div>';
   const report='<div class="daily"><span>Profit <b class="'+trend(g.today.profit)+'">'+sign(g.today.profit)+'</b></span><span>'+g.today.sold+' deliveries</span><span>'+g.today.dead+' casualties</span></div>';
   const choices=g.offers.map((o,i)=>{
     const u=U.UPGRADES.find(x=>x.id===o.id),c=o.paid||g.upCost(o.id),ok=budget-c>=g.breadMin()+4;
     const state=o.sold?'owned':chosen?'passed':ok?'buyable':'limited';
     const status=o.sold?'Purchased':chosen?'Passed':cash(c);
     return '<button data-buy="'+o.id+'" class="offer '+state+'" '+(chosen?'disabled':'')+'>'+
      '<div class="art"><img src="'+window.art['upgrade-'+o.id]+'" alt="">'+(chosen?'':kbd(i+1))+'</div>'+
      '<div class="cardname">'+icon(upgrades[o.id])+'<h3>'+u.name+'</h3></div><p>'+u.text+'</p>'+
      '<strong title="'+exact(c)+'">'+status+(chosen&&!o.sold?'':icon(o.sold?'check':ok?'plus':'lock'))+'</strong></button>'
   }).join('');
   const inventory=id=>id==='orders'?g.orders:g.upg[id];
   const held=U.UPGRADES.filter(u=>inventory(u.id)).map(u=>'<li>'+icon(upgrades[u.id])+u.name+' × '+inventory(u.id)+'</li>').join('');
   const swap=g.redraws&&!chosen?'<button class="swap" data-a="redraw" '+(g.redrawLeft?'':'disabled')+'>'+icon('accord')+(g.redrawLeft?'Swap offers'+(touch?'':kbd('S')):'Swapped')+'</button>':'';
   const notes=(g.boardroom?.news||[]).map(n=>'<li class="'+(n.won?'pos':'neg')+'">'+n.text+'</li>'),contract=U.game.contract;
   if(contract){
    const end=U.Intro.FINISH;
    if(g.day===end.day&&contract.state.done)notes.unshift('<li class="pos">First contract complete. '+cash(end.cash)+' paid.</li>');
    else if(g.day<end.day)notes.unshift('<li class="contractLine"><span class="steps">'+[1,2,3].map(n=>'<i class="'+(n<=g.day?'on':'')+'"></i>').join('')+'</span>First contract · Finish day '+end.day+' for '+cash(end.cash)+'</li>');
   }
   const few=g.k[0].alive<g.k[1].alive?g.k[0]:g.k[1],many=g.k[1-few.i];
   if(few.alive<many.alive*.45)notes.push('<li class="neg">'+side(few.i)+' has '+few.alive+' soldiers left against '+many.alive+'. Send it your first truck.</li>');
   const offer=g.boardroom?.offer,demand=offer&&/, or /.test(offer.terms);
   const short=offer?.fee&&budget-offer.fee<g.breadMin()+4;
   const boardroom=!offer?'':'<section class="boardroom'+(offer.answer===null?'':' closed')+'" aria-label="Boardroom offer"><img alt="" src="'+window.art['upgrade-'+offer.art]+'"><div>'+
    '<small>'+(demand?'Demand':'Offer')+' · '+offer.from+'</small>'+(offer.answer===null?'<p>“'+offer.line+'”</p>':'')+'<p class="terms">'+(offer.answer===null?offer.terms:offer.answer?'Agreed. '+offer.terms:'You said no.')+'</p></div>'+
    (offer.answer===null?'<div class="choice"><button class="secondary" data-deal="no">'+(touch?'':kbd('X'))+offer.no+'</button><button class="secondary accept" data-deal="yes" '+(short?'disabled':'')+'>'+(touch?'':kbd('Y'))+(short?'Need '+cash(offer.fee+g.breadMin()+4):offer.yes)+'</button></div>':'')+'</section>';
   const intel='<details class="intel"><summary>Inventory</summary><div><ul>'+(held||'<li>No perks yet</li>')+'</ul>'+
     g.k.map(k=>'<p><b>'+(k.i?'West':'East')+' HQ</b> '+defenseList(g,k)+'</p>').join('')+'</div></details>';
   const brief='<div class="brief">'+(newItems.length?'<p><b>New stock</b> '+newItems.join(' · ')+'</p>':'')+
     (g.day===3?'<p>Weapons now include anti-tank launchers.</p>':'')+
     (g.tomorrow?'<p><b>'+g.tomorrow.name+'</b> '+g.tomorrow.brief+'</p>':'')+'</div>';
   const orders=g.day<3?'':g.day<g.operationReady?
     '<div class="recharge">'+icon('timer')+' Field orders rearm after day '+pad(g.operationReady)+'</div>':
     '<section class="fieldOrders" aria-label="Optional field orders">'+['nuke','emp'].map(kind=>{
      const q=g.operationQuote(kind),armed=g.operation?.kind===kind,nuke=kind==='nuke';
      const desc=nuke?'Clear the field. Fallout lasts 15s.':'Destroy machines. Jam defenses for 8s.';
      return '<button class="order '+kind+'" aria-pressed="'+armed+'" data-order="'+kind+'" title="'+(q.reason||exact(q.cost))+'">'+
       icon(nuke?'nuclear':'pulse')+'<span><b>'+q.name+' <em>'+(armed?'Armed':cash(q.cost))+'</em></b>'+
       '<span>'+desc+'</span></span>'+(q.reason?icon('lock'):kbd(nuke?'N':'E'))+'</button>'
     }).join('')+'</section>';
   const status=g.operation?g.operation.name+' · '+cash(g.operation.cost)+' reserved. Select again to cancel.':'';
   this.show('<div class="page shop'+(redraw?' refresh':'')+'">'+heading+report+(notes.length?'<ul class="notes">'+notes.join('')+'</ul>':'')+(this.showMarket(g)?baseMarket(g,this.system):'')+
    '<div class="perkHead"><h3>'+(chosen?'Perk purchased':'Buy one perk')+'</h3>'+swap+intel+'</div><div class="offers">'+choices+'</div>'+boardroom+
    '<div id="denial" role="status">'+status+'</div>'+orders+
    '<div class="outlook">'+brief+button('next',(g.operation?'Confirm & start ':'Start ')+'day '+pad(g.day+1),'Enter')+'</div></div>');
   // Extend the colors of narrow art into the surround without zooming the picture.
   for(const image of all('.offer .art img'))image.parentElement.style.setProperty('--scene','url("'+image.src+'")');
   if(redraw)el('screen').scrollTop=scroll;
  },
  // The first shop of a first campaign shows defense orders once they can be paid.
  showMarket(g){return !(U.game.contract&&g.day===1&&!g.baseSales.length&&g.defenseStock().every(d=>g.k.every(k=>g.baseQuote(k.i,d.id).reason)))},
  over(g,best,record,war){
   const broke=g.winner<0,n=g.lostControl(),rank=U.rank(g.profit),k=g.stats,m=war.meta,meta=U.game.meta;
   const lines=[],firstRun=meta.career().campaigns<2;
   if(!firstRun&&m.place)lines.push('<b>No. '+m.place+'</b> of your ten best campaigns');
   if(!firstRun&&m.recordDays&&m.longest>1)lines.push('<b>Longest war yet</b> · '+m.longest+' days');
   if(war.daily)lines.push('<b>Daily operation</b> · '+(m.dailyBest?'Best today':'Best today stands')+(m.streak>1?' · '+m.streak+'-day streak':''));
   for(const id of m.unlocked){const c=U.CAUSES.find(x=>x.id===id);lines.push('<b>New scenario · '+c.name+'</b> '+c.text)}
   if(!m.unlocked.length&&m.next)lines.push(causeName(m.next.id)+' unlocks after '+m.next.left+' more day'+(m.next.left===1?'':'s')+' survived');
   const story=broke?'You ran out of funds and emergency credit. Leave enough cash for your next truck.':side(g.winner)+' took the '+side(1-g.winner)+' headquarters. You sent the winner '+k.crates[g.winner]+' trucks and the loser '+k.crates[1-g.winner]+'. With no war, nobody is buying.';
   const tip=n?'The front tipped on day '+n.day+'. After that you sent '+n.won+' loads to the winner and '+n.lost+' to its opponent.':'Best sale '+cash(k.bestSale);
   this.show('<div class="page report"><div class="reportHead">'+top(g.cause.name)+button('share','Share result','','secondary')+'</div><h2>'+(broke?'Bankrupt':'Peace broke out')+'</h2><p>'+story+'</p>'+
   '<div class="nums">'+small('Total profit',cash(g.profit),'amber')+small('Days',g.day)+small('Deliveries',k.sold)+small('Intercepts',k.intercepts)+'</div>'+
   this.earned(m.company)+
   '<ul class="standing">'+lines.map(l=>'<li>'+l+'</li>').join('')+'</ul>'+
   (g.history.length>4?U.chart(g,n):'')+
   '<div class="badge">'+icon('star')+'<div><b>'+rank.name+'</b><span>'+(record?'New best profit':('Best '+cash(best)))+' · '+(rank.next?cash(Math.ceil(rank.more))+' to '+rank.next:'Highest rank')+'</span></div></div>'+
   '<div class="actions">'+button(war.daily?'daily':'start',war.daily?'Retry daily':firstRun?'Play again':'New campaign','R')+(war.daily?button('start','New campaign','','secondary'):button('daily','Daily operation','D','secondary'))+button('home','Main menu','','secondary')+'</div>'+
   '<details class="tally"><summary>Your ten best</summary>'+recordTable(meta.records(),m.place)+'</details></div>');
   U.bindChart(g,tip);
   this.rewards(U.game.company);
   this.result=U.studio.result(g,war.dailyKey);
   el('screen').querySelector('[data-a="share"] span').ariaLive='polite';
  },
  // Favors from this campaign, medals won and the next lasting upgrade.
  earned(c){
   if(!c)return '';
   return '<section class="earned"><div class="favorHead"><b>+'+favors(c.gain)+'</b><span>'+[c.days?c.days+' for your time in business':'',c.medal?c.medal+' for medals':''].filter(Boolean).join(' · ')+'</span>'+
    '<button class="quiet" data-a="office">Head office</button></div>'+(c.levelUp?'<p class="levelUp">'+icon('star')+'<span>Your company is now a <b>'+c.levelUp+'</b></span></p>':'')+
    (c.won.length?'<ul class="won">'+c.won.slice(0,4).map(w=>'<li>'+pips(w.grade+1)+w.name+'</li>').join('')+(c.won.length>4?'<li>and '+(c.won.length-4)+' more</li>':'')+'</ul>':'')+
    '<div class="spend"></div></section>';
  }
 };
})(WG);
