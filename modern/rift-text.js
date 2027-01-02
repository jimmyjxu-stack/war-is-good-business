// Every word the player reads about the two armies lives here. The rules in
// rift.js and rift-battle.js only use the ids, so names and flavor can change
// without touching the game.
((WG) => {
  'use strict';
  WG.RIFT_TEXT = {
    mode:{name:'Rift War', tagline:'Two armies. Two currencies. One supplier.'},
    // Index 0 stands on the left and pays in gold. Index 1 pays in credits.
    sides:[
      {id:'mystic', name:'Mystics', hq:'Hollow Keep', lab:'Magic research', study:'magic', coin:'gold', crew:'volunteers'},
      {id:'human', name:'Humans', hq:'Fort Meridian', lab:'Tech research', study:'tech', coin:'credits', crew:'volunteers'}
    ],
    branches:{
      troops:{name:'Troops', why:'Massed fire brings down anything that flies.'},
      heavy:{name:'Heavies', why:'Heavy hulls shrug off turret fire and wreck the turret.'},
      turret:{name:'Defenses', why:'Hazards clear whole squads at once.'},
      sky:{name:'Sky', why:'Strikes from above crack heavy armor.'}
    },
    // id: [name, short label, what one truck holds, detail]
    arms:{
      rifle:['Rifle Platoon','Rifles','18 riflemen','Three squads with automatic rifles. They march as soon as the truck arrives.'],
      exo:['Exo Troopers','Exo troops','18 armored troops','Powered frames and armor-piercing rounds. Tougher and faster than riflemen.'],
      laser:['Laser Infantry','Laser troops','18 laser troops','Instant-hit beams that reach further than any rifle.'],
      arc:['Arc Legion','Arc Legion','18 arc troops','Each shot jumps to a second target. Full sealed armor.'],
      tank:['Breacher Tank','Tank','1 tank','A plow and a cannon. It crushes a turret, then starts on the gate.'],
      dogs:['Gun Dogs','Gun dogs','2 robot dogs','Fast four-legged guns that run down crews and turret bases.'],
      siegesuit:['Siege Exosuit','Siege suit','1 walker','A piloted walker with shoulder rockets and a long reach.'],
      colossus:['Colossus','Colossus','1 giant walker','Three stories of armor. Its twin guns level a turret in a few salvos.'],
      sentry:['Sentry Gun','Sentry','1 turret and a crew','A rapid-fire gun on a turntable. It picks off the nearest soldier.'],
      flame:['Flame Field','Flame field','1 hazard and a crew','Burners under the ground. Anyone who walks across it burns.'],
      grid:['Laser Grid','Laser grid','1 hazard and a crew','A glowing lattice sweeps the lane and cuts down every soldier it crosses.'],
      lance:['Helios Lance','Helios lance','1 tower and a crew','A mirror tower drags a sunbeam along the front and leaves the ground burning.'],
      mortar:['Mortar Battery','Mortars','7 shells','Seven shells from the rear, aimed at armor first.'],
      drones:['Drone Swarm','Drones','9 drones','Nine drones circle the front and dive on the heaviest thing they find.'],
      heli:['Attack Helicopter','Helicopter','1 helicopter','Hunts heavies with rockets for 16 seconds.'],
      gunship:['AC-130 Gunship','AC-130','1 gunship','Circles the front for 20 seconds with a cannon no hull can take.'],
      acolyte:['Acolyte Circle','Acolytes','18 acolytes','Three circles of robed casters who throw bolts of light.'],
      rune:['Rune Guard','Rune guard','18 rune guards','Carved armor turns bullets. Their bolts bite through plate.'],
      seer:['Star Seers','Star seers','18 seers','They draw a line of starlight straight through the enemy.'],
      ascended:['The Ascended','Ascended','18 ascended','Their lightning leaps from one soldier to the next.'],
      golem:['Stone Golem','Golem','1 golem','Walking granite. It throws boulders at a turret, then at the gate.'],
      hounds:['Dire Hounds','Hounds','2 hounds','A fast pair that tears into turret crews and infantry.'],
      thorn:['Thorn Giant','Thorn giant','1 giant','A living tree that hurls spears of thornwood over a long reach.'],
      titan:['Elder Titan','Titan','1 titan','Older than the war. Each blow shakes a turret off its base.'],
      totem:['Spirit Totem','Totem','1 totem and a crew','Carved faces spit spirits at the nearest soldier.'],
      ember:['Ember Circle','Ember circle','1 hazard and a crew','A rune ring in the dirt. Anyone who steps inside burns.'],
      obelisk:['Storm Obelisk','Obelisk','1 tower and a crew','Lightning leaps through nine soldiers at a time.'],
      void:['Void Well','Void well','1 hazard and a crew','Opens under a crowd, drags it in and closes.'],
      stars:['Falling Stars','Stars','7 meteors','Seven burning stars called down on armor first.'],
      wisps:['Wisp Swarm','Wisps','9 wisps','Nine angry lights circle the front and dive on the heaviest thing they find.'],
      wyvern:['Wyvern','Wyvern','1 wyvern','Hunts heavies with gouts of fire for 16 seconds.'],
      dragon:['Dragon','Dragon','1 dragon','Circles the front for 20 seconds. Its breath melts any hull.']
    },
    // effect: [mystic name, human name, what it does]
    forks:{
      mend:['Mending Chant','Field Medics','Squads heal 3 HP a second when nobody is shooting at them.'],
      haste:['Blood Frenzy','Stim Packs','Squads fire and move 15% faster.'],
      plate:['Living Stone','Reactive Plating','Heavies take 30% less damage from the sky.'],
      reach:['Long Shadow','Siege Optics','Heavies reach 25% further.'],
      feed:['Hungry Spirits','Napalm Mix','Defenses do 25% more damage.'],
      ward:['Sky Ward','Flak Collar','Defenses also shoot at anything that flies.'],
      crack:['Starsplitter','Bunker Busters','Strikes do 35% more damage to heavies.'],
      dodge:['Silver Scales','Evasive Pilots','Flyers take 35% less damage from troops.']
    },
    house:{
      truck4:['Fourth Truck','One more truck in the yard.'],
      axle1:['Turbo Diesel','Trucks drive 18% faster.'],
      changer:['Money Changer','The exchange keeps 2% of each trade. It was 8%.'],
      truck5:['Fifth Truck','One more truck in the yard.'],
      bulk:['Bulk Supply','All cargo costs you 12% less.'],
      herald:['War Heralds','Counter orders stay open 8 seconds longer and pay 15% more.'],
      truck6:['Sixth Truck','One more truck in the yard.'],
      axle2:['Enchanted Axles','Trucks drive another 18% faster.'],
      envoy:['Second Ceasefire','Call two ceasefires a round. Each lasts 3 seconds longer.'],
      truck7:['Seventh Truck','One more truck in the yard. The lot is full.']
    },
    goals:{
      human:'Sell a load to the Humans', mystic:'Sell a load to the Mystics', first:'Buy your first research',
      counter:'Fill 2 counter orders', defense:'Sell a defense', six:'Own 6 upgrades', streak:'Reach a 5-order streak',
      second:'Research a tier II weapon', trade:'Trade at the exchange', twelve:'Own 12 upgrades', sky:'Sell 8 sky strikes',
      third:'Research a tier III weapon', twenty:'Own 22 upgrades', ten:'Reach a 10-order streak',
      fourth:'Research a tier IV weapon', thirty:'Own 34 upgrades', giants:'Sell a Dragon and an AC-130', all:'Own every upgrade'
    }
  };
})((globalThis.WG = globalThis.WG || {}));
