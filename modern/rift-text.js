// Every word the player reads about the two worlds lives here. The rules in
// rift.js and rift-battle.js only use the ids, so names and jokes can change
// without touching the game. Labels stay under 13 letters to fit a phone.
((WG) => {
  'use strict';
  WG.RIFT_TEXT = {
    mode:{name:'The Silly War', tagline:'Two worlds at war. One shop. Sell to both.'},
    // Index 0 stands on the left and pays in gold. Index 1 pays in credits.
    sides:[
      {id:'mystic', name:'Mystics', hq:'Wonky Tower', lab:'Spell Book', study:'magic', coin:'gold', crew:'volunteers'},
      {id:'human', name:'Humans', hq:'Fort Overkill', lab:'Gadget Lab', study:'gadget', coin:'credits', crew:'volunteers'}
    ],
    branches:{
      troops:{name:'Troops', why:'A big crowd with good aim brings down anything that flies.'},
      heavy:{name:'Heavies', why:'Too big to care about a turret. Sits on it.'},
      turret:{name:'Defenses', why:'Clears a whole squad in one go.'},
      sky:{name:'Sky', why:'Drops things on big slow targets.'}
    },
    // id: [name, short label, what one truck holds, detail]
    arms:{
      rifle:['Rookies','Rookies','18 rookies','Eighteen new recruits with new rifles. Two of them read the manual.'],
      exo:['Power Suits','Power Suits','18 power suits','Robot trousers for everyone. Tougher and faster than rookies.'],
      laser:['Laser Squad','Laser Squad','18 laser troops','Pew, but instant. Hits further away than any rifle.'],
      arc:['Zap Squad','Zap Squad','18 zappers','Every shot jumps to a second target. Rubber boots included.'],
      tank:['Plow Tank','Plow Tank','1 tank','A tank with a shovel on the front. Flattens a turret, then knocks on the gate.'],
      dogs:['Robo Dogs','Robo Dogs','2 robo dogs','Good boys with guns. They fetch turret crews.'],
      siegesuit:['Stompy Suit','Stompy Suit','1 stompy suit','A pilot, two big feet and rockets on both shoulders.'],
      colossus:['Big Kevin','Big Kevin','1 Kevin','Three stories tall. Flattens a turret in a few shots. Named by his mom.'],
      sentry:['Pew Turret','Pew Turret','1 turret and a crew','Spins, spots the nearest soldier, goes pew.'],
      flame:['Hot Floor','Hot Floor','1 hot floor and a crew','The floor is lava. We checked.'],
      grid:['Laser Fence','Laser Fence','1 laser fence and a crew','A glowing net sweeps the grass. Jump or don’t.'],
      lance:['Sunburner','Sunburner','1 sunburner and a crew','A giant mirror and a sunny day. Drags a hot beam along the front.'],
      mortar:['Boom Tubes','Boom Tubes','7 booms','Seven booms, lobbed over everyone’s heads at the biggest thing out there.'],
      drones:['Buzz Swarm','Buzz Swarm','9 drones','Nine drones circle, pick the fattest target and dive.'],
      heli:['Whirlybird','Whirlybird','1 whirlybird','Chases heavies with rockets for 16 seconds. Very loud.'],
      gunship:['Sky Whale','Sky Whale','1 sky whale','Circles for 20 seconds with a cannon out of every window.'],
      acolyte:['Wandlings','Wandlings','18 wandlings','Eighteen students in borrowed hats. They throw light and hope.'],
      rune:['Rune Knights','Rune Knights','18 rune knights','Armor carved with spells and one shopping list. Hard to dent.'],
      seer:['Star Gazers','Star Gazers','18 star gazers','They look up, hum and draw a line of starlight through the enemy.'],
      ascended:['Floaty Ones','Floaty Ones','18 floaty ones','Too wise to walk. Their lightning hops from one soldier to the next.'],
      golem:['Mossy Golem','Mossy Golem','1 golem','A walking rock with a bird’s nest. Throws smaller rocks.'],
      hounds:['Bitey Hounds','Bitey Hounds','2 hounds','Mostly teeth. Fast, loyal and fond of turret crews.'],
      thorn:['Grumpy Tree','Grumpy Tree','1 grumpy tree','Woken up too early. Throws spears a very long way about it.'],
      titan:['Grandpa Titan','Grandpa','1 grandpa','Older than the war. Each slap knocks a turret off its feet.'],
      totem:['Spitty Totem','Spitty Totem','1 totem and a crew','Three carved faces. All of them spit ghosts.'],
      ember:['Toasty Ring','Toasty Ring','1 toasty ring and a crew','A circle of runes in the grass. Cozy from outside, less so inside.'],
      obelisk:['Zappy Rock','Zappy Rock','1 zappy rock and a crew','A tall rock in a bad mood. Lightning leaps through nine soldiers.'],
      void:['Tiny Void','Tiny Void','1 tiny void and a crew','A small hole in everything. Pulls in a crowd, then closes. Do not feed.'],
      stars:['Falling Stars','Falling Stars','7 stars','Make seven wishes. They land on the biggest thing first.'],
      wisps:['Angry Wisps','Angry Wisps','9 wisps','Nine cross little lights circle, pick the fattest target and dive.'],
      wyvern:['Smug Wyvern','Smug Wyvern','1 wyvern','Chases heavies and breathes fire for 16 seconds. Won’t stop bragging.'],
      dragon:['Actual Dragon','Dragon','1 actual dragon','Yes, a real one. Circles for 20 seconds and melts anything big.']
    },
    // effect: [mystic name, human name, what it does]
    forks:{
      mend:['Humming Circle','Sticky Plasters','Squads heal 3 HP a second when nobody is shooting at them.'],
      haste:['Fizzy Potion','Extra Coffee','Squads shoot and move 15% faster.'],
      plate:['Thicker Moss','Second Paint Job','Heavies take 30% less damage from the sky.'],
      reach:['Longer Arms','Longer Barrels','Heavies reach 25% further.'],
      feed:['Hungry Ghosts','Warranty Void','Defenses do 25% more damage.'],
      ward:['Eyes on Top','Look Up Kit','Defenses also shoot at anything that flies.'],
      crack:['Heavier Wishes','Bigger Booms','Sky strikes do 35% more damage to heavies.'],
      dodge:['Slippery Scales','Nervous Pilots','Flyers take 35% less damage from troops.']
    },
    house:{
      truck4:['Fourth Truck','One more truck in the yard.'],
      axle1:['Bigger Engine','Trucks drive 18% faster.'],
      changer:['Cousin at the Bank','The money changer keeps 2% of each trade. It was 8%.'],
      truck5:['Fifth Truck','One more truck in the yard.'],
      bulk:['Buy in Bulk','All stock costs you 12% less.'],
      herald:['Louder Bell','Counter orders stay open 8 seconds longer and pay 15% more.'],
      truck6:['Sixth Truck','One more truck in the yard.'],
      axle2:['Enchanted Wheels','Trucks drive another 18% faster.'],
      envoy:['Second Tea Break','Call two ceasefires a round. Each lasts 3 seconds longer.'],
      truck7:['Seventh Truck','One more truck in the yard. The yard is full.']
    },
    goals:{
      human:'Sell a load to the Humans', mystic:'Sell a load to the Mystics', first:'Buy your first upgrade',
      counter:'Fill 2 counter orders', defense:'Sell a defense', six:'Own 6 upgrades', streak:'Fill 5 orders in a row',
      second:'Unlock a tier II item', trade:'Swap gold and credits', twelve:'Own 12 upgrades', sky:'Sell 8 sky strikes',
      third:'Unlock a tier III item', twenty:'Own 22 upgrades', ten:'Fill 10 orders in a row',
      fourth:'Unlock a tier IV item', thirty:'Own 34 upgrades', giants:'Sell a Dragon and a Sky Whale', all:'Own every upgrade'
    },

    // --- The story ------------------------------------------------------
    // Who talks. Art keys are files in modern/assets.
    cast:{
      till:{name:'Till', role:'Your cash box', art:'cast-till', bio:'Half treasure chest, half card machine. Eats money, gives advice.'},
      mystic:{name:'Archmage Mumble', role:'Buys for the Mystics', art:'cast-mystic', bio:'Nine hundred years old. Pays in gold, out of a sock.'},
      human:{name:'General Bluster', role:'Buys for the Humans', art:'cast-human', bio:'Signs every form. Reads none of them.'}
    },
    // The opening, one card at a time. [who, line]
    opening:[
      ['till', 'Two worlds bumped into each other right here. Nobody said sorry.'],
      ['mystic', 'We came for the peace and quiet. Who ARE these people?'],
      ['human', 'Nice field. We’d like it in writing that it’s ours.'],
      ['till', 'So they fight. And we, my friend, have a shop.']
    ],
    about:['A crack opened between two worlds. The Humans marched through it looking for parking. The Mystics floated through it looking for their cat. They met in a meadow, and both said “mine”.',
      'That was a while ago. Nobody remembers the cat. Everybody still needs supplies, and you own the only shop.',
      'Mystics pay in gold. Humans pay in credits. Sell one side a thing, and the other side wants the thing that beats it.',
      'If a headquarters falls, you pay to put it back up. A war with one side is just a picnic, and nobody buys a dragon for a picnic.'],
    // Short lines for a speech bubble. {item} and {enemy} are filled in.
    voice:{
      order:[
        ['They have {enemy}? Hmm. {item}, please.', 'The stars ask for {item}. Urgently.', 'I dreamt of {enemy}. Bring {item}.', '{item}. And a biscuit, if you have one.'],
        ['{enemy}?! I need {item}! In triplicate!', 'Requesting {item}. Form’s in the post.', 'Put {item} on my card. Any card.', 'Who sold them {enemy}? Never mind. {item}!']
      ],
      call:[
        ['We seem to be out of {item}.', 'A little {item} would be lovely.', 'The cauldron is empty. {item}?'],
        ['We’re low on {item}!', 'I have budget left. {item}!', 'Quarter ends today. {item}, quick!']
      ],
      filled:[
        ['Splendid. Keep the sock.', 'Ooh. It’s still warm.', 'I foresaw this. Sort of.', 'You have my gold and my hat off.'],
        ['Signed! Sealed! Where do I sign?', 'Now THAT is a procurement.', 'Delivered early? I’ll need a new form.', 'Outstanding! Invoice me!']
      ],
      lapsed:[
        ['Never mind. We used a spoon.', 'I’ve forgotten what I wanted.'],
        ['Too late! I’ll write a stern letter.', 'Cancelled! Well, postponed.']
      ],
      caught:[
        ['You sell to THEM too? How enlightened.', 'I saw that truck. I see all trucks.'],
        ['You sell to them?! Is there a discount?', 'I saw nothing. Officially.']
      ],
      winning:[
        ['We’re winning! Gold is only metal!', 'Destiny! Also, good prices!'],
        ['We’re winning! Money’s no object!', 'Victory! Charge it!']
      ],
      losing:[
        ['If we lose, who buys your dragons?', 'This is fine. The tower always leaned.'],
        ['If we lose, you lose my business!', 'We’re advancing! Backwards!']
      ],
      collapse:[
        ['The tower fell down. Again. Send the bill.', 'It was structural. Mostly.'],
        ['Who parked a battle in my fort?', 'That wall was under warranty!']
      ],
      truce:[
        ['Tea? How civilized.', 'A short nap, then.'],
        ['Cease fire! Coffee break!', 'Everyone freeze! Union rules!']
      ]
    },
    till:{
      start:'Tap a side to sell it something. Gold from the left, credits from the right.',
      gold:'Mmm, gold. Crunchy.', credits:'Credits! They tickle.', short:'My tummy’s empty. Sell something first.',
      counter:'Sold them one thing? Sell the others the thing that beats it.',
      research:'New stock! I call it an investment. You call it shopping.',
      rateUp:'Gold is up! Good time to swap some.', rateDown:'Gold is down. Cheap shiny, get some.',
      lead:'Too one-sided. If they win, we’re a picnic stand.', streak:'{n} in a row! I love us.',
      collapse:'Ouch. We’re paying for that wall.', rich:'I’m so full. Invest me!', truce:'Tea break. Everybody hug. Nobody? Okay.'
    }
  };
  // A line for the moment, never the same one twice running.
  const last = {};
  WG.RIFT_TEXT.say = (event, side, words = {}, random = Math.random) => {
    const T = WG.RIFT_TEXT, list = side === 'till' ? [T.till[event]] : T.voice[event]?.[side];
    if (!list?.[0]) return '';
    const key = event + side, pool = list.length > 1 ? list.filter(x => x !== last[key]) : list;
    const line = last[key] = pool[Math.floor(random() * pool.length) % pool.length];
    const text = line.replace(/\{(\w+)\}/g, (_, k) => words[k] ?? '');
    return text[0].toUpperCase() + text.slice(1);
  };
})((globalThis.WG = globalThis.WG || {}));
