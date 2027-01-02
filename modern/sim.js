(function (ut) {
  "use strict";
  ut.TANK_HULL=Object.freeze({halfLength:2.58,halfWidth:1.24,blade:3.36,bladeWidth:.93});
  const { clamp: et, rng: ct } = ut,
    V = ut.World,
    St = [
      { id: "bread", name: "Rations", cost: 20, sell: 40, day: 1, blurb: "Reinforcements", n: 8 },
      { id: "blades", name: "Automatic Rifles", cost: 32, sell: 64, day: 1, blurb: "Equip infantry", n: 15 },
      { id: "shields", name: "Passive Exoskeletons", cost: 36, sell: 72, day: 2, blurb: "Boost HP + speed", n: 15 },
      { id: "powder", name: "Mortars", cost: 62, sell: 122, day: 3, blurb: "Mortar barrage", n: 6 },
    ],
    F = [
      { name: "Eastern Coalition", king: "Gen. Hale" },
      { name: "Western Alliance", king: "Gen. Vega" },
    ],
    _t = [
      { id: "wagon", name: "Extra Truck", text: "Add one truck to your fleet.", cost: 170, grow: 2, max: 3 },
      { id: "axle", name: "Turbo Diesel", text: "Trucks move 14% faster.", cost: 90, grow: 1.8, max: 3 },
      { id: "bulk", name: "Bulk Supply", text: "All cargo costs 16% less.", cost: 80, grow: 1.8, max: 4 },
      { id: "tongue", name: "Lobbyists", text: "Both sides pay 12% more.", cost: 120, grow: 1.8, max: 5 },
      {
        id: "bonds",
        name: "Credit Line",
        text: "The losing side pays 30% more.",
        cost: 110,
        grow: 1.7,
        max: 2,
      },
      {
        id: "crate",
        name: "Cargo Racks",
        text: "Carry 15% more. Sell for 15% more.",
        cost: 140,
        grow: 1.9,
        max: 3,
      },
      {
        id: "mason",
        name: "HQ Retrofit",
        text: "Repair both HQs and add 70 HP to each.",
        cost: 80,
        grow: 1.6,
        max: 6,
      },
      {
        id: "orders",
        name: "Deepfake Order",
        text: "A deepfaked general orders the leading army to retreat. Single use.",
        cost: 70,
        grow: 1.5,
        max: 99,
      },
      {id:"plating", name:"Armored Cabs", text:"Give each departing truck 30 extra HP.", cost:98, grow:1.6, max:2, day:3},
      {id:"service", name:"Service Contracts", text:"Earn 35% more on defense sales.", cost:95, grow:1.7, max:3, day:2},
      {id:"engineers", name:"Field Engineers", text:"Logistics deliveries repair 10 HQ health.", cost:145, grow:1.8, max:2, day:5},
    ],
    defenses = [
      {id:'ciws', name:'CIWS', cost:180, margin:120, capacity:48, threat:'artillery',
        text:'Tracks incoming shells. Later tiers also engage rockets, aircraft and drones.'},
      {id:'dome', name:'Iron Dome', cost:320, margin:200, capacity:24, threat:'rockets',
        text:'Intercepts shells, rockets and guided missiles.'},
      {id:'laser', name:'Laser battery', cost:480, margin:300, capacity:48, threat:'drones',
        text:'Spends one power cell per drone intercepted.'},
      {id:'patriot', name:'Patriot', cost:640, margin:400, capacity:18, threat:'aircraft',
        text:'Targets exposed combat aircraft, including the AC-130.'},
      // Tank kits ride on whichever tank the buyer fields. Tiles and
      // interceptors are spent per hit and refilled between waves.
      {id:'era', name:'Reactive armor', cost:150, margin:95, capacity:6, threat:'anti-tank fire', kit:true,
        text:'Six explosive tiles for the buyer\u2019s tanks. Each blunts one rocket, missile or tank round.'},
      {id:'aps', name:'Trophy APS', cost:420, margin:260, capacity:4, threat:'anti-tank rockets', kit:true,
        text:'Four interceptors for the buyer\u2019s tanks. Each destroys one incoming rocket, missile or drone. Needs power.'},
      // Production towers stand on the buyer's flank and work without a truck.
      // Enemy fire support and an advancing front can destroy them.
      {id:'barracks', name:'Recruiting tower', cost:240, margin:150, capacity:10, day:1, kit:true,
        tower:{hp:420,every:8,x:34,z:-22.5},
        text:'Sends a squad to the front every 8 seconds with no truck needed. Ten squads per stock. Enemy fire can destroy it.'},
      {id:'hive', name:'Drone tower', cost:380, margin:240, capacity:18, day:5, kit:true,
        tower:{hp:360,every:5,x:37,z:16.5,top:5.6,power:true},
        text:'Launches an attack drone every 5 seconds while the side has power. Eighteen drones per stock.'},
      {id:'bay', name:'Mech bay', cost:560, margin:360, capacity:3, day:10, kit:true,
        tower:{hp:620,every:26,x:29.5,z:17,power:true},
        text:'Builds a mech every 26 seconds, up to the side\u2019s limit, while it has power. Three mechs per stock.'}
    ],
    at = [
      [-1 / 0, "Unpaid Volunteer"],
      [0, "Freelance Courier"],
      [1e3, "Depot Broker"],
      [4e3, "Preferred Vendor"],
      [12e3, "Defense Contractor"],
      [24e3, "War Profiteer"],
      [38e3, "Minister of Supply"],
      [6e4, "Enemy of the Peace Talks"],
      [85e3, "The Military-Industrial Complex"],
      [1e5, "Trillionaire"],
    ],
    G = (r) => {
      let t = 0;
      for (; t + 1 < at.length && r >= at[t + 1][0]; ) t++;
      const a = at[t + 1];
      return { i: t, name: at[t][1], next: a ? a[1] : "", more: a ? a[0] - r : 0 };
    },
    W = {
      STEP: 1 / 20,
      DAY: 45,
      MAX: 130,
      SQUAD: 6,
      HP: 52,
      DMG: 7,
      SPEED: 3.1,
      CORNERED: 1,
      TIRE: 0.06,
      CAP_DAY: 0.005,
      CAP_EDGE: .24,
      MIN_CORNERED: .38,
      SPAWN: 0.95,
      SPAWN_DAY: 0.08,
      SNOW: 0.16,
      SNOW_DAY: 0.028,
      MAX_EDGE: 0.38,
      HOME: 2,
      DOUBT: 0.15,
      TRUST: 4,
      CLEAVE: 0.6,
      GATE: 120,
      ARMORY_PERCENT: 5,
      WALL_HP: 20,
      GATE_HIT: 0.38,
      SIEGE: 0.06,
      BREACH_RATE: 7,
      BREACH_DAY: .25,
      BREACH_MAX: 11,
      REPAIR: 2.4,
      WAGONS: 3,
      WAGON_SPEED: 8.5,
      PURSE: 130,
      REPRIEVE: 8,
      REPRIEVE_DAY: 3,
      REPRIEVE_HP: 0.15,
      // Help for a player's first campaigns, which campaign.js turns on. Through day
      // DAY riflemen breach an HQ at half speed, and the one reprieve also brings an
      // airlift and throws the attackers back.
      ROOKIE: { DAY: 4, BREACH: 0.5, LIFT: 30, ROUT: 7 },
      EVENT: 8,
      EVENT_DAY: 3,
      WINNER_PAY: 2.8,
      LOSER_PAY: 0.3,
      SATURATE: 0.8,
      RECOVER: 0.06,
      WANT: 1.6,
      TRUCE: 3.5,
      LETTER_GAP: 5,
      MARKET_DAY: 0.03,
      LETTER_DAY: 0.18,
      NEWS_GAP: 4,
      ROOM: 8,
      ERA_SHAPED: .4, ERA_KINETIC: .85,
      TOWER_SIEGE: 45, TOWER_AIM: .22,
      THIN_DAY: 10, THIN: .075, THIN_MAX: .45,
      RAM_DAY: 4,
      RAM_LEAD: 0.35,
      RAM_HP: 230,
      RAM_DAYS: 35,
      RAM_SPEED: 2.4,
      RAM_HIT: 7,
      TANK_STOP: 8.4,
      TANK_RANGE: 22,
      TANK_RELOAD: 2.3,
      TANK_DELAY: .2,
      RAM_REST: 70,
      RAM_SCARE: 1.2,
    },
    gt = [
      {
        id: "rain",
        name: "Flooding",
        text: "Floods slow trucks by 25% and ruin half the fire support in each load.",
        brief: "slower trucks, half the fire support",
      },
      {
        id: "harvest",
        name: "Surplus",
        text: "The relief agency ordered twice. Logistics shipments cost half price.",
        brief: "half-price logistics",
        kind: 1,
      },
      {
        id: "inspection",
        name: "Comms Check",
        text: "HQ verifies every video call. Deepfake orders are disabled today.",
        brief: "no deepfake orders",
      },
      {
        id: "payday",
        name: "Payday",
        text: "The leading side got a budget increase. Expect higher bids.",
        brief: "bigger lead premium",
        kind: 1,
      },
      {
        id: "audit",
        name: "Audit",
        text: "The leading side must show receipts. Its usual premium shrinks.",
        brief: "smaller lead premium",
      },
      {
        id: "auction",
        name: "Rush Orders",
        text: "Both sides keep placing priority orders. Fill them for a premium.",
        brief: "frequent priority orders",
        kind: 1,
      },
      {
        id: "fair",
        name: "Arms Fair",
        text: "Both defense ministries brought their checkbooks. Defense sales earn 30% more tonight.",
        brief: "defense sales earn 30% more",
        kind: 1,
      },
      {
        id: "bonus",
        name: "Hazard Pay",
        text: "Priority orders pay 2.2 times the bid today instead of 1.6.",
        brief: "richer priority orders",
        kind: 1,
      },
      {
        id: "draft",
        name: "Mobilization",
        text: "Both armies call up reserves. Recruiting runs 30% faster on each side.",
        brief: "faster recruiting on both sides",
      },
      {
        id: "sanctions",
        name: "Sanctions",
        text: "Export controls bite. Weapons and firepower cost you 25% more today.",
        brief: "weapons and firepower cost 25% more",
      },
    ],
    pt = (r) => Math.max(5, Math.round(r / 5) * 5),
    Z = (r) => (r.lead >= 0 ? 0 : 1),
    S = [
      {
        id: "secrets",
        make: (r, t, a) => ({
          from: F[t].name,
          text: [
            `We'll pay ${ut.fmt(a)} for a copy of the ${F[1 - t].name} briefing. Leave off the cover sheet.`,
            `What did ${F[1 - t].name} put in the latest field report? ${ut.fmt(a)} for the executive summary.`,
            `We have ${ut.fmt(a)}. You have the ${F[1 - t].name} battle plan. How about a trade?`,
          ],
          hint: `${F[t].name} deals 35% more damage for 11 seconds.`,
          a: "Sell intel",
          b: "Decline",
        }),
        a(r, t) {
          return (
            r.earn(t.n),
            (r.k[t.s].rally = Math.max(r.k[t.s].rally, 11)),
            [
              `${F[t.s].name} files your briefing under “open sources.”`,
              `${F[t.s].name} reads the footnotes, too.`,
              `${F[t.s].name} thanks an anonymous industry partner.`,
            ]
          );
        },
        b: () => [
          "You honor the NDA for another day.",
          "The report stays classified. So does your asking price.",
          "You draw the line at selling the same plan twice.",
        ],
      },
      {
        id: "deserters",
        make: () => ({
          from: "Twelve reservists",
          text: [
            "We got two sets of orders and one bus. Which base gets all twelve of us?",
            "Our unit got transferred to a private contractor. Apparently that's you. Where do we report?",
            "We've been on hold with Personnel for three days. Pick a base before the battery dies.",
          ],
          hint: "Your chosen side gets 12 reinforcements.",
          a: "Eastern Coalition",
          b: "Western Alliance",
        }),
        a(r) {
          return (
            (r.k[0].queue += 12),
            [
              "The bus drops twelve reservists at Eastern Coalition HQ.",
              "Eastern Coalition gains twelve troops. Payroll will hear about it eventually.",
              "Eastern Coalition gets twelve troops and a dead phone.",
            ]
          );
        },
        b(r) {
          return (
            (r.k[1].queue += 12),
            [
              "The bus drops twelve reservists at Western Alliance HQ.",
              "Western Alliance gains twelve troops. Payroll will hear about it eventually.",
              "Western Alliance gets twelve troops and a dead phone.",
            ]
          );
        },
      },
      {
        id: "exclusive",
        when: (r) => !r.pact && !r.job,
        make: (r, t, a, e = pt(a * 1.4)) => ({
          n: e,
          from: F[t].name,
          text: [
            `${ut.fmt(e)} up front if you stop shipping to ${F[1 - t].name} for 15 seconds.`,
            `Our lawyers want exclusivity. Keep ${F[1 - t].name} off your route for 15 seconds and take ${ut.fmt(e)} now.`,
            `Call it a temporary embargo. ${ut.fmt(e)} now for 15 seconds without a dispatch to ${F[1 - t].name}.`,
          ],
          hint: `Dispatch to ${F[1 - t].name} early and pay a ${ut.fmt(e * 2)} fine.`,
          a: "Sign deal",
          b: "Refuse",
        }),
        a(r, t) {
          return (
            r.earn(t.n),
            (r.pact = { ban: 1 - t.s, t: 15, fine: t.n * 2 }),
            `No new trucks to ${F[1 - t.s].name} for 15 seconds.`
          );
        },
        b: () => [
          "Your loyalty remains available by the truckload.",
          "The lawyers add a clause about hurt feelings.",
          "The embargo dies in committee.",
        ],
      },
      {
        id: "clerk",
        when: (r) => r.orders < 1 && r.day >= r.clerkDay,
        make: (r, t, a) => ({
          from: "Radio operator",
          text: [
            `One cloned voice model of their general. ${ut.fmt(Math.round(a * 0.7))} and I never heard yours.`,
            `HQ printed a spare authorization slip. I'll put your name on it for ${ut.fmt(Math.round(a * 0.7))}.`,
            `I can render one retreat order for ${ut.fmt(Math.round(a * 0.7))}. Call it a compute fee.`,
          ],
          hint: "Gain one deepfake order.",
          a: "Buy deepfake",
          b: "Report it",
        }),
        can: (r, t) => r.purse >= Math.round(t.n * 0.7) + r.breadMin(),
        a(r, t) {
          const a = Math.round(t.n * 0.7);
          return r.earn(-a), r.orders++, "One deepfake order ready to send.";
        },
        b: () => [
          "HQ transfers the operator to a station with no radio.",
          "The operator now has plenty of time for paperwork.",
          "HQ opens a full inquiry into roaming fees.",
        ],
      },
      {
        id: "truce",
        when: (r) => !r.k[0].rout && !r.k[1].rout,
        make: (r, t, a) => ({
          from: "Peace envoy",
          text: [
            `Both sides agreed to a ceasefire. For ${ut.fmt(Math.round(a * 0.6))} I can postpone the announcement.`,
            `The truce goes live in a moment. A ${ut.fmt(Math.round(a * 0.6))} consulting fee buys a technical delay.`,
            `Peace talks went well. ${ut.fmt(Math.round(a * 0.6))} and I'll say we ran out of time.`,
          ],
          hint: "A ceasefire pulls both armies back for 3.5 seconds.",
          a: "Allow truce",
          b: "Pay envoy",
        }),
        can: () => !0,
        canB: (r, t) => r.purse >= Math.round(t.n * 0.6) + r.breadMin(),
        a(r) {
          return (r.k[0].rout = r.k[1].rout = W.TRUCE), "Both sides pull back. The envoy poses for a photo.";
        },
        b(r, t) {
          return r.earn(-Math.round(t.n * 0.6)), "The envoy announces another round of talks.";
        },
      },
      {
        id: "brigands",
        late: !0,
        when: (r) => !!r.onRoad(),
        side: (r) => r.onRoad().side,
        make(r) {
          const t = r.onRoad(),
            a = pt(t.price * r.r.range(0.65, 1.3));
          return {
            w: t,
            fee: a,
            from: "Unofficial checkpoint",
            text: [
              `We've stopped your ${t.load.name.toLowerCase()} shipment to ${F[t.side].name}. ${ut.fmt(a)} lifts the barrier.`,
              `Your ${t.load.name.toLowerCase()} shipment to ${F[t.side].name} needs a permit. We just set the price at ${ut.fmt(a)}.`,
              `New toll road. Pay ${ut.fmt(a)} to keep your ${t.load.name.toLowerCase()} shipment moving to ${F[t.side].name}.`,
            ],
            hint: `Refuse or time out and lose the cargo and the ${ut.fmt(t.price)} sale.`,
            a: "Pay the toll",
            b: "Refuse",
          };
        },
        open(r, t) {
          t.w.held = !0;
        },
        can: (r, t) => r.purse >= t.fee,
        a(r, t) {
          return (
            r.earn(-t.fee),
            (t.w.held = !1),
            [
              "The barrier lifts. Your truck rolls on.",
              "The permit expires as your truck clears the barricade.",
              "Your driver gets a receipt on the back of a parking ticket.",
            ]
          );
        },
        b(r, t) {
          return (
            (t.w.held = !1),
            (t.w.state = "back"),
            (r.profit -= t.w.cost),
            (r.today.profit -= t.w.cost),
            `The checkpoint keeps the ${t.w.load.name.toLowerCase()}. Your truck heads back empty.`
          );
        },
      },
      {
        id: "commission",
        when: (r) => r.day > 1 && !r.pact && !r.job && Math.abs(r.lead) < 0.6,
        side: (r) => (Math.abs(r.lead) > 0.08 ? Z(r) : r.r.int(2)),
        make(r, t, a) {
          const e = pt(a * 1.1),
            n = 5;
          return {
            pay: e,
            size: n,
            from: `${F[t].name} logistics`,
            text: [
              `Inventory check in 20 seconds. Get ${n} loads here before then for a ${ut.fmt(e)} bonus.`,
              `We have no stock and a very full spreadsheet. Deliver ${n} loads in 20 seconds for an extra ${ut.fmt(e)}.`,
              `The minister arrives in 20 seconds. Fill the shelves with ${n} loads and we'll add ${ut.fmt(e)}.`,
            ],
            hint: `Any cargo counts. Miss the deadline and pay ${ut.fmt(e)}.`,
            a: "Take job",
            b: "Pass",
          };
        },
        a(r, t) {
          return (
            (r.job = { side: t.s, left: t.size, size: t.size, t: 20, pay: t.pay }),
            `Deliver ${t.size} loads to ${F[t.s].name} in 20 seconds.`
          );
        },
        b: () => [
          "Logistics reschedules the inventory check.",
          "The spreadsheet stays full. The shelves stay empty.",
          "The minister will tour the parking lot instead.",
        ],
      },
      {
        id: "wager",
        when: (r, t) => r.day > 1 && !r.bet && t > 17 && Math.abs(r.lead) > 0.05 && Math.abs(r.lead) < 0.55,
        side: Z,
        make(r, t, a) {
          const e = pt(a * (1.4 + 4 * Math.abs(r.lead))),
            n = pt(a);
          return {
            win: e,
            lose: n,
            from: "Col. Banks",
            text: [
              `My ${ut.fmt(e)} against your ${ut.fmt(n)} says ${F[t].name} will still lead at sunset.`,
              `The officers' pool backs ${F[t].name} at sunset. My ${ut.fmt(e)} against your ${ut.fmt(n)}. Interested?`,
              `My pension fund likes ${F[t].name} at sunset. I'll risk ${ut.fmt(e)} if you put up ${ut.fmt(n)}.`,
            ],
            hint: `You win if ${F[1 - t].name} leads with 3 seconds left.`,
            a: "Take the bet",
            b: "Decline",
          };
        },
        can: (r, t) => r.purse >= t.lose + r.breadMin(),
        a(r, t) {
          return (
            (r.bet = { side: 1 - t.s, win: t.win, lose: t.lose }),
            `You now have a financial interest in a ${F[1 - t.s].name} lead.`
          );
        },
        b: () => [
          "The colonel bets against himself and loses.",
          "The colonel takes the pool back to the officers' mess.",
          "The pension fund breathes a sigh of relief.",
        ],
      },
      {
        id: "horses",
        when: (r, t) => r.day > 1 && t > 15 && !r.haste,
        make(r, t, a) {
          const e = pt(a * 0.8);
          return {
            fee: e,
            from: "Motor pool",
            text: [
              `I have a batch of racing diesel. ${ut.fmt(e)} for the lot. Don't tell the warranty office.`,
              `For ${ut.fmt(e)} I can give the fleet a little extra kick. Tell your drivers to secure their coffee.`,
              `Found a fuel drum marked “test use only.” For ${ut.fmt(e)} your fleet can run the test.`,
            ],
            hint: "Double delivery truck speed for 20 seconds.",
            a: "Buy boost",
            b: "Pass",
          };
        },
        can: (r, t) => r.purse >= t.fee + r.breadMin(),
        a(r, t) {
          return (
            r.earn(-t.fee),
            (r.haste = 20),
            [
              "The speedometers run out of numbers.",
              "Every cup holder fails its first field test.",
              "The test is a success. The paperwork is still pending.",
            ]
          );
        },
        b: () => [
          "Your warranty survives another day.",
          "The drivers thank you over coffee.",
          "The drum goes back behind the garage.",
        ],
      },
      {
        id: "relics",
        when: (r) => !!r.idle(),
        make(r, t, a) {
          const e = pt(a);
          return {
            pay: e,
            from: "Press office",
            text: [
              `The minister wants a photo in a supply truck. ${ut.fmt(e)} for a quick lap around the base.`,
              `Our aid convoy needs one more truck to fill the camera frame. We'll pay ${ut.fmt(e)}.`,
              `The minister wants to arrive like an ordinary soldier. ${ut.fmt(e)} to borrow an ordinary truck.`,
            ],
            hint: "Get paid now. One truck leaves for at least 24 seconds.",
            a: "Lend truck",
            b: "Decline",
          };
        },
        can: (r) => !!r.idle(),
        a(r, t) {
          return (
            r.earn(t.pay),
            Object.assign(r.idle(), {
              state: "out",
              side: t.s,
              good: -1,
              t: 0,
              pt: 0,
              price: 0,
              cost: 0,
              load: null,
              trip: null,
              held: false,
              wanted: !1,
            }),
            [
              "The minister spends the entire lap waving at a drone.",
              "Your truck makes the evening news.",
              "An ordinary truck leaves with an extraordinary escort.",
            ]
          );
        },
        b: () => [
          "The minister settles for a cardboard cab.",
          "The camera crew switches to a tighter shot.",
          "The minister takes the helicopter as usual.",
        ],
      },
      {
        id: "scribe",
        late: !0,
        when: (r) => r.forged > 1 && r.forged >= r.trust - 1,
        make(r, t, a) {
          const e = pt(a);
          return {
            fee: e,
            from: "Radio monitor",
            text: [
              `I traced ${r.forged} deepfaked orders to your render farm. ${ut.fmt(e)} keeps the logs out of the briefing.`,
              `Same lip-sync glitch on all ${r.forged} deepfakes. Pay ${ut.fmt(e)} or HQ gets the file.`,
              `The general blinks on the same frame in all ${r.forged} deepfakes. I'll lose the file for ${ut.fmt(e)}.`,
            ],
            hint: `Refuse or time out and deepfakes drop from ${r.fooled().toFixed(1)}s to ${r.fooled(2).toFixed(1)}s.`,
            a: "Pay up",
            b: "Let it air",
          };
        },
        can: (r, t) => r.purse >= t.fee + r.breadMin(),
        a(r, t) {
          return (
            r.earn(-t.fee),
            [
              "The monitor reports a regrettable gap in the recording.",
              "The monitor blames the jingle on a nearby taxi.",
              "The tape goes missing. Thanks for your business.",
            ]
          );
        },
        b(r) {
          return (r.forged += 2), "Both HQs now recognize your voice.";
        },
      },
      {
        id: "astrologer",
        when: (r) => r.day > 2 && !r.tomorrow,
        make(r) {
          const t = r.r.int(2),
            a = gt.filter((w) => (w.kind || 0) === t && w !== r.cond),
            e = a.splice(r.r.int(a.length), 1)[0],
            n = r.r.pick(a);
          return {
            x: e,
            y: n,
            from: "Forecast desk",
            text: t
              ? [
                  "Two good forecasts for tomorrow. We only have room to publish one. Which do you like?",
                  "Tomorrow looks profitable either way. Pick the forecast you want me to send upstairs.",
                  "The two models disagree, but both look good for business. Which one gets the briefing slot?",
                ]
              : [
                  "Tomorrow looks rough. HQ needs a forecast before lunch. Pick your headache.",
                  "I have bad news and different bad news for tomorrow. Pick one for the bulletin.",
                  "Neither forecast looks good for business. Which one can you live with tomorrow?",
                ],
            hint: `${e.name} means ${e.brief}. ${n.name} means ${n.brief}.`,
            a: e.name,
            b: n.name,
          };
        },
        a(r, t) {
          return (r.tomorrow = t.x), `Tomorrow's forecast now reads “${t.x.name}.”`;
        },
        b(r, t) {
          return (r.tomorrow = t.y), `Tomorrow's forecast now reads “${t.y.name}.”`;
        },
      },
      {
        id: "medal",
        when: (r, t) => t > 17 && r.medal < 0 && r.snub() >= 0,
        side: (r) => r.snub(),
        make(r, t) {
          const [a, e] = r.tally(t);
          return {
            from: F[t].king,
            text: [
              `${F[t].name} received ${a || "none"} of your last ${e} loads. Wear our medal so the cameras know whose side you're on.`,
              `Of the last ${e} deliveries, ${a || "none"} went to ${F[t].name}. Our finance office wants to pin a medal on you anyway.`,
              `Our share of the last ${e} loads was ${a || "zero"}. Pin on the ${F[t].name} medal and we'll call it a fresh start.`,
            ],
            hint: `Today ${F[t].name} pays 25% more and ${F[1 - t].name} pays 25% less.`,
            a: "Wear medal",
            b: "Decline",
          };
        },
        a(r, t) {
          return (r.medal = t.s), `${F[1 - t.s].name} spots the medal on the evening news.`;
        },
        b: () => [
          "You duck behind the nearest truck.",
          "Finance cancels the ceremony and keeps the cake.",
          "You leave the medal in its shipping crate.",
        ],
      },
    ],
    j = [
      {
        id: "mercenaries",
        go(r, t, a, e) {
          return (
            (t.queue += e),
            [
              `${F[t.i].name} signs a fresh batch of private contractors.`,
              `A bus of contractors misses its exit. ${F[t.i].name} hires the lot.`,
              `${F[t.i].name} offers signing bonuses. New recruits line up.`,
              `${F[t.i].name} recalls its reservists from a team-building retreat.`,
            ]
          );
        },
      },
      {
        id: "speech",
        go(r, t, a) {
          return (
            (t.rally = Math.min(13,9+r.day)),
            [
              `${F[t.i].king} approves overtime. ${F[t.i].name} hits harder.`,
              `${F[a.i].name} mocks the ${F[t.i].name} mascot on live TV. ${F[t.i].name} hits harder.`,
              `${F[t.i].name} cancels the morning briefing. Morale and firepower rise.`,
              `${F[t.i].king} promises a long weekend. ${F[t.i].name} hits harder.`,
            ]
          );
        },
      },
      {
        id: "oysters",
        when: (r, t, a) => !a.plague,
        go(r, t, a) {
          return (
            (a.plague = 8),
            [
              `${F[a.i].name} recruiting paused for 8s. Deliver logistics to restart it.`,
              `${F[a.i].name} payroll outage. Send logistics or wait 8s for recruits.`,
              `${F[a.i].name} recruits held for 8s. Send logistics to release them.`,
              `${F[a.i].name} intake closed for 8s. A logistics delivery reopens it.`,
            ]
          );
        },
      },
      {
        id: "armoury",
        go(r, t, a, e) {
          return (
            r.stock(t, r.item(1,1), e),
            (t.queue += Math.round(e * 0.6)),
            [
              `${F[t.i].name} opens a reserve depot. More rifles and troops on the way.`,
              `A “lost” ${F[t.i].name} shipment turns up with rifles and recruits.`,
              `${F[t.i].name} cancels a parade. Troops and rifles return to the front.`,
              `${F[t.i].name} finds a spare rifle shipment. The crew gets drafted too.`,
            ]
          );
        },
      },
      {
        id: "circus",
        when: (r) => r.unlocked(3),
        go(r, t, a, e) {
          return (
            r.stock(t, r.item(3), 2 + Math.round(e * 0.12)),
            [
              `${F[t.i].name} calls in extra fire support.`,
              `${F[t.i].name} checks the “office supplies” pallet. More firepower.`,
              `The ${F[t.i].name} quartermaster orders fire support twice. Both orders clear.`,
              `${F[t.i].name} cancels a training exercise. More fire support for the front.`,
            ]
          );
        },
      },
      {
        id: "visitors",
        when: (r) => r.day > 1 && !r.k[0].rout && !r.k[1].rout,
        go(r) {
          const t = r.r.int(2);
          return (
            (r.k[t].rout = 2.5 + 0.1 * r.day),
            [
              `${F[t].name} calls everyone back for a unit photo.`,
              `A drill gets mistaken for a real recall. ${F[t].name} falls back.`,
              `${F[t].name} orders a surprise roll call. Troops return to base.`,
              `The ${F[t].name} mess hall serves fresh coffee. The whole line falls back.`,
            ]
          );
        },
      },
      {
        id: "treasure",
        go(r, t, a, e) {
          return (
            (t.demand = t.demand.map((n) => n * 1.5)),
            (t.queue += Math.round(e * 0.5)),
            [
              `${F[t.i].name} finds a budget surplus. More recruits and higher bids.`,
              `Emergency funding clears for ${F[t.i].name}. Hiring and bids jump.`,
              `${F[t.i].name} taxes bottled water. More recruits and better prices for you.`,
              `${F[t.i].name} wins its own reconstruction contract. Hiring and bids jump.`,
            ]
          );
        },
      },
      {
        id: "rats",
        when: (r) => r.day > 1,
        go(r) {
          const t = r.r.pick(St.map((e, n) => n).filter((e) => r.unlocked(e)));
          r.costMul[t] *= 1.7;
          const a = `Your cost for ${r.item(t).name.toLowerCase()} rises temporarily.`;
          return [
            `Customs holds a container. ${a}`,
            `Your supplier buys a second yacht. ${a}`,
            `A port strike stalls imports. ${a}`,
            `A warehouse goes missing on the inventory map. ${a}`,
          ];
        },
      },
    ],
    u = [
      {
        id: "goose",
        name: "Border Dispute",
        text: "Two evenly matched armies. Each has a map proving the other crossed first.",
      },
      {
        id: "tower",
        name: "Bunker Race",
        text: "Both sides spent big on concrete. HQs have 70% more HP, but bids drop 12%.",
        gate: 1.7,
        pay: [0.88, 0.88],
      },
      {
        id: "ladder",
        name: "Paper Walls",
        text: "Both sides pay 15% more. Their bargain HQs have 45% less HP.",
        gate: 0.55,
        pay: [1.15, 1.15],
      },
      {
        id: "thunder",
        name: "Shock Budget",
        text: "Passive exoskeletons and mortars unlock on day 1. All cargo costs 6% more.",
        early: !0,
        cost: [1.06, 1.06, 1.06, 1.06],
      },
      {
        id: "bridge",
        name: "Bridge Out",
        text: "You get one extra truck. The detour slows the entire fleet by 20%.",
        wagons: 1,
        speed: 0.8,
      },
      {
        id: "letters",
        name: "Open Channel",
        text: "Start with two deepfake orders. Both HQs catch on sooner.",
        orders: 2,
        trust: 2,
      },
      {
        id: "cousins",
        name: "Proxy War",
        text: "Eastern Coalition recruits 10% faster. Western Alliance has a sponsor and pays 20% more.",
        spawn: [1.1, 1],
        pay: [1, 1.2],
      },
      {
        id: "orchard",
        name: "Relief Fund",
        text: "Subsidies cut logistics costs by 40%. Everything else costs 35% more.",
        cost: [0.6, 1.35, 1.35, 1.35],
      },
      {
        id: "skeleton",
        name: "Skeleton Crew",
        text: "One truck is in the shop for good. Both sides pay 18% more to keep you interested.",
        wagons: -1,
        pay: [1.18, 1.18],
      },
      {
        id: "chest",
        name: "War Chest",
        text: "Investors wired an extra $700M up front. They take their cut. Bids drop 10%.",
        purse: 200 / 130,
        pay: [0.9, 0.9],
      },
      {
        id: "levy",
        name: "Mass Levy",
        text: "Both armies recruit 20% faster behind HQs with 20% more HP.",
        spawn: [1.2, 1.2],
        gate: 1.2,
      },
      {
        id: "fog",
        name: "Fog of War",
        text: "Start with three deepfake orders. Nobody can check the paperwork, so cargo costs 8% more.",
        orders: 3,
        cost: [1.08, 1.08, 1.08, 1.08],
      },
    ],
    m = (r, t = 0) => (Array.isArray(r) ? r[t % r.length] : r);
  class p {
    constructor(t = 1, a = "goose") {
      (this.seed = t), (this.r = ct(t)), (this.cause = u.find((n) => n.id === a) || u[0]);
      const e = this.cause;
      (this.time = 0),
        (this.day = 1),
        (this.clock = 0),
        (this.phase = "war"),
        (this.purse = Math.round(W.PURSE * (e.purse || 1))),
        (this.profit = 0),
        (this.today = { profit: 0, dead: 0, sold: 0 }),
        (this.sent = []),
        (this.history = []),
        (this.stats = { fines: 0, dead: 0, sold: 0, crates: [0, 0], bestSale: 0, brink: 0 }),
        (this.upg = {}),
        _t.forEach((n) => (this.upg[n.id] = 0)),
        // Campaign extras. Neutral unless campaign.js prepares this simulation.
        (this.mods = { bid: 1, east: 1, west: 1, cost: 1, speed: 1, spawn: 1, fooled: 1, truck: 5, hold: 0, holdDays: 0, perk: 1 }),
        (this.orders = e.orders || 1),
        (this.trust = e.trust || W.TRUST),
        (this.forged = 0),
        (this.front = 0),
        (this.lead = 0),
        (this.winner = -1),
        (this.loans = 0),
        (this.men = []),
        (this.mechs = []),
        (this.operation = null),
        (this.baseSales = []),
        (this.operationReady = 3),
        (this.fallout = this.emp = 0),
        (this.shots = []),
        (this.tankRounds = []),
        (this.atRounds = []),
        (this.shotNumber = 0),
        (this.events = []),
        (this.offers = []),
        (this.wagons = Array.from({ length: W.WAGONS + (e.wagons || 0) }, (n, w) => this.newWagon(w))),
        (this.k = [0, 1].map((n) => ({
          i: n,
          queue: 6,
          acc: 0,
          blades: 0,
          shields: 0,
          powder: 0,
          fire: 0,
          base: { ciws: 0, dome: 0, laser: 0, patriot: 0, era: 0, aps: 0, barracks: 0, hive: 0, bay: 0 },
          threats: {},
          gate: W.GATE * (e.gate || 1),
          gateMax: W.GATE * (e.gate || 1),
          alive: 0,
          demand: St.map(() => 1),
          rally: 0,
          plague: 0,
          rout: 0,
          hitT: 9,
          breachAt: -1,
          breachRoom: 0,
          ram: null,
          ramT: 0,
          rammed: 0,
        }))),
        (this.costMul = St.map(() => 1)),
        (this.cond = this.tomorrow = null),
        (this.letter = null),
        (this.letterT = 30),
        (this.pact = null),
        (this.seen = []),
        (this.heard = []),
        (this.clerkDay = 2),
        (this.job = this.bet = null),
        (this.haste = 0),
        (this.medal = -1),
        (this.want = null),
        (this.wantT = 7),
        (this.eventT = 16),
        (this.warned = [!1, !1]),
        (this.told = [!1, !1]),
        (this.frontLine = new Float32Array(16));
      this.usedBrick = false;
      this.stats.bricks = this.stats.intercepts = this.stats.hardwareLost = this.stats.airLosses = 0;
      this.bodyNumber=0;this.wreckage=[];this.hulks=[];this.obstacles=ut.solidWrecks;
      for (const team of this.k) this.initSystems(team);

      for (let n = 0; n < 2; n++)
        for (let w = 0; w < 8; w++)
          this.squad(n, 8 + (w % 4) * 6 + this.r.range(-1, 1), V.ZMIN + 3 + ((w * 11) % 27));
    }
    emit(t, a) {
      this.events.push(Object.assign({ type: t }, a));
    }
    drain() {
      const t = this.events;
      return (this.events = []), t;
    }
    newWagon(t) {
      return { i: t, state: "idle", side: 0, good: 0, t: 0, pt: 0, price: 0 };
    }
    // Rented trucks can leave a gap in the yard.
    freeBay() {
      let t = 0;
      while (this.wagons.some((a) => a.i === t)) t++;
      return t;
    }
    // With every bay taken, one of the rented trucks stays for good.
    addTruck() {
      const t = this.freeBay(), a = t > 6 && this.wagons.find((e) => e.rented);
      a ? (a.rented = !1) : this.wagons.push(this.newWagon(t));
    }
    terr(t) {
      return et(t === 0 ? this.lead : -this.lead, -1, 1);
    }
    is(t) {
      return !!this.cond && this.cond.id === t;
    }
    sheltered() {
      return !!this.rookie && this.day <= W.ROOKIE.DAY;
    }
    // New cargo already carries a higher base price. Raise both sides of
    // each quote at the same rate so margins don't compound with tech.
    marketScale(day = this.day, rate = W.MARKET_DAY) {
      return 1 + rate * (Math.min(day, ut.lastTechDay) - 1);
    }
    cost(t, day = this.day, condition = this.cond, surcharge = this.costMul[t]) {
      return Math.round(
        this.item(t, day).cost *
          this.marketScale(day) *
          surcharge *
          (this.cause.cost ? this.cause.cost[t] : 1) *
          this.mods.cost *
          Math.pow(0.84, this.upg.bulk) *
          (t === 0 && condition?.id === "harvest" ? 0.5 : 1) *
          ((t === 1 || t === 3) && condition?.id === "sanctions" ? 1.25 : 1),
      );
    }
    rate(t) {
      const a = this.terr(t);
      return (
        (a > 0
          ? 1 + W.WINNER_PAY * (this.is("payday") ? 1.5 : this.is("audit") ? 0.3 : 1) * a
          : 1 + W.LOSER_PAY * a) *
        (a < -0.08 ? 1 + 0.3 * this.upg.bonds : 1) *
        (this.medal < 0 ? 1 : this.medal === t ? 1.25 : 0.75) *
        (this.cause.pay ? this.cause.pay[t] : 1) *
        this.mods.bid *
        (t ? this.mods.west : this.mods.east)
      );
    }
    price(t, a) {
      const e = this.k[t];
      let n =
        this.item(a).sell *
        this.marketScale() *
        e.demand[a] *
        Math.pow(1.12, this.upg.tongue) *
        Math.pow(1.15, this.upg.crate);
      return (
        (n *= this.rate(t) * this.glut(t, a) * (1-e.penalty)),
        this.want && this.want.side === t && this.want.good === a && (n *= this.is("bonus") ? 2.2 : W.WANT),
        Math.round(n)
      );
    }
    glut(t, a, tier) {
      const e = this.k[t],
        load = this.item(a,tier),
        n = load.n * Math.pow(1.15, this.upg.crate) * W.ROOM;
      return Math.min(1, n / Math.max(1, a===3?(e.supply.powder.find(lot=>lot.tier===load.day)?.n||0):[e.queue, e.blades, e.shields][a]));
    }
    breadMin() {
      // Purchases at dawn must leave enough for tomorrow's first load,
      // even when a discount expires or the next tier costs more.
      return this.phase === "dawn"
        ? this.cost(0, this.day + 1, this.tomorrow)
        : this.cost(0, this.day, this.cond, 1);
    }
    stocked(t) {
      return this.cause.early ? 1 : St[t].day;
    }
    unlocked(t) {
      return this.day >= this.stocked(t);
    }
    idle() {
      return this.wagons.find((t) => t.state === "idle");
    }
    why(t, a) {
      if (!Number.isInteger(a) || !St[a]) return "Unknown supply";
      return this.phase !== "war"
        ? "Depot closed"
        : this.unlocked(a)
          ? this.idle()
            ? this.purse < this.cost(a)
              ? "Insufficient funds"
              : ""
            : "All trucks deployed"
          : "Available on day " + this.stocked(a);
    }
    fine(t) {
      const a = Math.min(t, this.purse);
      return this.earn(-a), (this.stats.fines += a), a;
    }
    earn(t) {
      (this.purse += t), (this.profit += t), (this.today.profit += t);
    }
    answer(t) {
      const a = this.letter;
      if (!a || this.phase !== "war") return !1;
      const e = S.find((E) => E.id === a.id),
        n = t ? e.canB : e.can;
      if (n && !n(this, a))
        return (
          this.emit("deny", {
            text: a.id === "relics" ? "All trucks deployed" : "Insufficient funds",
          }),
          !1
        );
      const w = this.profit,
        R = m((t ? e.b : e.a)(this, a), a.turn);
      return (
        (this.letter = null), this.emit("answered", { text: R, gain: this.profit - w, id: a.id, i: t }), !0
      );
    }
    lapse() {
      const t = this.letter;
      t &&
        (S.find((a) => a.id === t.id).late
          ? this.answer(1)
          : ((this.letter = null), this.emit("expired", {})));
    }
    choose(t, a, e, n) {
      const w = a.slice(-e),
        R = t.filter((v) => !w.includes(v.id) && n(v)),
        E = this.r.pick(R),
        D = this.r.pick(R);
      return E && a.lastIndexOf(D.id) < a.lastIndexOf(E.id) ? D : E;
    }
    turnOf(t, a) {
      return t.filter((e) => e === a).length + (this.seed % 3) + 1;
    }
    post() {
      const t = W.DAY - this.clock,
        a = [];
      for (
        let e;
        (e = this.choose(
          S,
          this.seen,
          W.LETTER_GAP,
          (n) => !a.includes(n) && (!n.late || t > 14) && (!n.when || n.when(this, t)),
        ));
        a.push(e)
      ) {
        const n = e.side ? e.side(this) : this.r.int(2),
          w = Math.round((9 + this.r.int(5)) * this.marketScale(this.day, W.LETTER_DAY)) * 5,
          R = Object.assign({ id: e.id, s: n, n: w, t: 13, max: 13 }, e.make(this, n, w));
        if (
          ((R.turn = this.turnOf(this.seen, e.id)),
          (R.text = m(R.text, R.turn)),
          !((e.can && !e.can(this, R)) || (e.canB && !e.canB(this, R))))
        ) {
          e.id === "clerk" && (this.clerkDay = this.day + 4),
            e.open && e.open(this, R),
            this.seen.push(e.id),
            (this.letter = R),
            (this.letterT = this.r.range(17, 26)),
            this.emit("letter", {});
          return;
        }
      }
      this.letterT = 3;
    }
    onRoad() {
      return this.wagons
        .filter((t) => t.state === "out" && t.good >= 0 && t.t > 0.08 && t.t < 0.8 && !t.held)
        .sort((t, a) => a.t - t.t)[0];
    }
    tally(t) {
      const a = this.sent.slice(-12);
      return [a.filter((e) => e.side === t).length, a.length];
    }
    snub() {
      for (const t of [0, 1]) {
        const [a, e] = this.tally(t);
        if (e >= 6 && a <= e * 0.3) return t;
      }
      return -1;
    }
    deals() {
      const t = [],
        a = (n) => F[n].name,
        e = (n) => Math.ceil(n) + "s";
      return (
        this.pact && t.push(`Embargo on ${a(this.pact.ban)} · ${e(this.pact.t)}`),
        this.job && t.push(`${this.job.left} more for ${a(this.job.side)} · ${e(this.job.t)}`),
        this.bet && t.push(`Bet on ${a(this.bet.side)} at sunset`),
        this.haste && t.push(`Truck boost · ${e(this.haste)}`),
        this.medal >= 0 && t.push(`${a(this.medal)} medal`),
        ut.Deals && t.push(...ut.Deals.strip(this)),
        t
      );
    }
    send(t, a) {
      const e = this.why(t, a);
      if (e) return this.emit("deny", { text: e, side: t, good: a }), !1;
      const n = this.idle(),
        w = this.cost(a),
        R = this.price(t, a);
      if (
        ((this.purse -= w),
        (this.costMul[a] *= 1.05),
        Object.assign(n, { state: "out", side: t, good: a, t: 0, pt: 0, price: R, cost: w, load: this.item(a), rackLevel: this.upg.crate, hp:45+30*this.upg.plating, held:false, trip:null }),
        (this.k[t].demand[a] *= W.SATURATE),
        this.want && this.want.side === t && this.want.good === a
          ? ((n.wanted = !0), (this.want = null), (this.wantT = this.lull()))
          : (n.wanted = !1),
        this.emit("dispatch", { side: t, good: a, cost: w, price: R, load:n.load }),
        this.pact && this.pact.ban === t)
      ) {
        const E = this.fine(this.pact.fine);
        (this.pact = null), this.emit("breach", { fine: E, side: 1 - t });
      }
      return !0;
    }
    fooled(t = 0) {
      return (6.5 * this.mods.fooled) / (1 + W.DOUBT * Math.max(0, this.forged + t + 1 - this.trust));
    }
    forge() {
      if (this.phase !== "war") return !1;
      if (this.orders <= 0) return this.emit("deny", { text: "No deepfake orders left" }), !1;
      if (this.is("inspection"))
        return this.emit("deny", { text: "Comms check blocks deepfake orders today" }), !1;
      if (this.mods.press)
        return this.emit("deny", { text: "No deepfake orders while the cameras roll" }), !1;
      const t = this.lead >= 0 ? 0 : 1;
      return this.k[t].rout > 0
        ? !1
        : (this.orders--,
          (this.k[t].rout = this.fooled()),
          this.forged++,
          this.emit("retreat", { side: t, wary: this.forged + 1 - this.trust }),
          !0);
    }
    // Each HQ buys counters only after encountering that threat. Keep full
    // installations in the catalog so players can see why a bid is closed.
    get baseSale(){return this.baseSales.at(-1)??null}
    defenseStock(side) {
      return defenses.filter(({id,day})=>day?this.day>=day:this.k.some(k=>(side==null||k.i===side)&&k.threats[id]));
    }
    suggestedDefense() {
      const stock=this.defenseStock();
      // Prefer an actionable contract, then a dry battery or a newly
      // threatened buyer over topping up a nearly full installation.
      let choice=stock[0]?.id??null,best=-1;
      // On a tie a threatened battery comes before a tower.
      for(const {id} of [...stock.filter(d=>d.tower),...stock.filter(d=>!d.tower)])for(const side of [0,1]){
        const q=this.baseQuote(side,id);
        if(q.reason)continue;
        const rank=q.restock?(q.ammo?1-q.ammo/q.capacity:3):2;
        if(rank>=best){best=rank;choice=id}
      }
      return choice;
    }
    defenseAmmo(side,kind) {
      const team=this.k[side];
      const rack=kind==='ciws'?team?.ciws:team?.kits?.[kind]||team?.defense[kind];
      return rack?.capacity ? {ammo:rack.ammo+rack.reserve,capacity:rack.capacity} : {ammo:0,capacity:0};
    }
    baseQuote(side,kind) {
      const system=defenses.find(d=>d.id===kind);
      if(!system||(side!==0&&side!==1))return null;
      const buyer=this.k[side],level=buyer.base[kind],installed=level>0;
      const unlocked=system.day?this.day>=system.day:!!buyer.threats[kind],restock=installed;
      const {ammo}=this.defenseAmmo(side,kind),capacity=system.capacity;
      const quantity=capacity-ammo;
      // A full refill costs half the initial package. Charge and earn on
      // exactly the expended rounds, including incomplete magazines.
      const scale=this.marketScale()*(restock?.5*quantity/capacity:1);
      const cost=Math.round(system.cost*scale);
      const gain=Math.round(system.margin*scale*(1+.6*Math.max(0,this.terr(side)))*
        (1-buyer.penalty)*(1+.35*this.upg.service)*(this.is('fair')?1.3:1));
      const reason=this.phase!=="dawn"?"Available between waves":
        !unlocked?(system.day?"Opens after day "+system.day:"No hostile "+system.threat):
        !quantity?"Ammo full":
        this.purse-(this.operation?.cost||0)<cost?"Insufficient funds":"";
      return {side,kind,level,installed,unlocked,restock,ammo,capacity,quantity,cost,bid:cost+gain,gain,reason};
    }
    refillQuote() {
      // Buyers pay on the spot. Settle cheaper refills first so their
      // margins can finance later ones. Check the whole batch before selling.
      const orders=[];
      for(const {id} of defenses)for(const {i} of this.k){
        const q=this.baseQuote(i,id);
        if(q.restock&&q.unlocked&&q.quantity>0)orders.push(q);
      }
      orders.sort((a,b)=>a.cost-b.cost);
      let cost=0,totalCost=0,gain=0;
      for(const q of orders){
        cost=Math.max(cost,q.cost-gain);
        totalCost+=q.cost;
        gain+=q.gain;
      }
      const reason=this.phase!=="dawn"?"Available between waves":
        !orders.length?"No refills needed":
        this.purse-(this.operation?.cost||0)<cost?"Insufficient funds":"";
      return {orders,count:orders.length,cost,totalCost,bid:totalCost+gain,gain,reason};
    }
    refillAll() {
      const batch=this.refillQuote();
      if(batch.reason)return false;
      for(const {side,kind} of batch.orders)this.sellBase(side,kind);
      return true;
    }
    sellBase(side,kind) {
      const quote=this.baseQuote(side,kind);
      if(!quote||quote.reason)return false;
      const buyer=this.k[side];
      this.purse-=quote.cost;
      if(quote.restock)this.restockDefense(buyer,kind,quote.quantity);
      else this.fitDefense(buyer,kind);
      this.purse+=quote.bid;
      this.profit+=quote.gain;
      this.today.profit+=quote.gain;
      this.baseSales.push({...quote,level:buyer.base[kind],installed:true,ammo:quote.capacity});
      this.emit("baseSale",this.baseSale);
      return true;
    }
    // A lasting upgrade: swap the perks on offer once in each shop.
    redraw() {
      if (this.phase !== "dawn" || !(this.redrawLeft > 0) || this.offers.some((o) => o.sold)) return !1;
      const old = this.offers.map((o) => o.id), rest = _t.filter((p) => !old.includes(p.id));
      const pool = rest.filter((p) => this.upg[p.id] < p.max && (!p.day || p.day <= this.day));
      if (pool.length < 3) return !1;
      this.redrawLeft--;
      this.offers = Array.from({ length: 3 }, () => ({ id: pool.splice(this.r.int(pool.length), 1)[0].id, sold: !1 }));
      return this.emit("redraw", {}), !0;
    }
    // One choice from each line of business, with crisis offers when useful.
    perkOffers() {
      const pool=_t.filter(p=>this.upg[p.id]<p.max&&(!p.day||p.day<=this.day));
      const choose=ids=>{
        const matches=pool.filter(p=>ids.includes(p.id));
        if(!pool.length)return null;
        const p=this.r.pick(matches.length?matches:pool);
        pool.splice(pool.indexOf(p),1);
        return {id:p.id,sold:false};
      };
      const damaged=this.k.some(k=>k.gate<k.gateMax*.75);
      const lost=this.wagons.some(w=>w.state==='repair');
      const pressure=damaged?['mason','engineers']:lost?['plating']:['mason','orders','engineers','plating'];
      return [choose(['wagon','axle','crate']),choose(['tongue','bonds','bulk','service']),choose(pressure)].filter(Boolean);
    }
    upCost(t) {
      const a = _t.find((e) => e.id === t);
      const e = Math.round(a.cost * Math.pow(a.grow, t === "orders" ? this.ordersBought || 0 : this.upg[t]));
      // A lasting upgrade can discount the first perk of a campaign.
      return this.perksBought || this.mods.perk === 1 ? e : Math.round(e * this.mods.perk);
    }
    buy(t) {
      const a = this.offers.find((n) => n.id === t);
      if (this.phase !== "dawn" || !a || a.sold || this.offers.some(o=>o.sold)) return !1;
      const e = this.upCost(t);
      if (this.purse < e) return this.emit("deny", { text: "Insufficient funds" }), !1;
      if (this.purse - e - (this.operation?.cost||0) < this.breadMin() + 4)
        return this.emit("deny", { text: "Keep enough cash to load a truck" }), !1;
      if (
        ((this.purse -= e),
        (a.sold = !0),
        (a.paid = e),
        this.upg[t]++,
        (this.perksBought = (this.perksBought || 0) + 1),
        t === "wagon" && this.addTruck(),
        t === "orders" && (this.orders++, (this.ordersBought = (this.ordersBought || 0) + 1)),
        t === "mason")
      )
        for (const n of this.k) (n.gateMax += 70), (n.gate = n.gateMax), (n.rammed = 0);
      return this.emit("buy", { id: t }), !0;
    }
    nextDay() {
      this.phase === "dawn" &&
        ((this.phase = "war"),
        (this.cond = this.tomorrow),
        (this.tomorrow = null),
        this.day++, this.advanceSystems(),
        (this.baseSales.length=0),
        (this.clock = 0),
        (this.today = { profit: 0, dead: 0, sold: 0 }),
        this.executeOperation(),
        ut.Deals && ut.Deals.sunrise(this),
        (this.offers = []),
        (this.eventT = this.r.range(7, 12)),
        this.emit("day", { day: this.day }),
        St.forEach((t, a) => {
          (this.stocked(a) === this.day || this.item(a,this.day).name !== this.item(a,this.day-1).name) && this.emit("unlock", { good: a });
        }));
    }
    squad(t, a = 0, e = this.r.range(V.ZMIN + 2, V.ZMAX - 2)) {
      const n = this.r.range(0.95, 1.06);
      for (let w = 0; w < W.SQUAD; w++) {
        const R = this.spawn(t, a),
          E = t ? -1 : 1,
          D = Math.floor(w / 3) * 1.5,
          v = [0, 1.5, -1.5][w % 3];
        (R.lane = et(e + v, V.ZMIN, V.ZMAX)),
          (R.spd = n),
          (R.flag = w ? 0 : 1),
          (R.x = R.px = E * (-V.GATE_X + a - D)),
          (R.z = R.pz = a ? R.lane : -1 + v);
      }
    }
    spawn(t, a = 0) {
      const e = this.k[t],
        n = t ? -1 : 1,
        w = this.r.range(-7, 5),
        R = n * (-V.GATE_X + a) + this.r.range(-1, 1),
        E = {
          s: t,
          x: R,
          z: w,
          px: R,
          pz: w,
          y: 0,
          yaw: (n * Math.PI) / 2,
          hp: W.HP,
          weapon: 0,
          atAmmo:0,atAim:false,atFlash:99,atPitch:0,atLock:0,atTier:0,coverTime:0,
          exo: 0,
          armed: 0,
          shield: 0,
          cd: this.r() * 0.8,
          atk: 9,
          hurt: 9,
          tgt: null,
          look: this.r() * 0.3,
          lane: this.r.range(V.ZMIN, V.ZMAX),
          ph: this.r() * 6.28,
          spd: this.r.range(0.9, 1.12),
          mv: 0,
          dead: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          spin: 0,
          flag: 0,
          size: this.r.range(0.93, 1.1),
          born: 0,
        };
      return (
        a && ((E.z = E.pz = E.lane), (E.born = 1)),
        e.blades > 0 && this.equip(E,1,this.withdraw(e,"blades")),
        e.shields > 0 && this.equip(E,2,this.withdraw(e,"shields")),
        this.equipLauncher(e,E),
        e.alive++,
        this.men.push(E),
        E
      );
    }
    kill(t, a = 0, e = 0, n = 0) {
      t.dead ||
        ((t.dead = 0.001),
        (t.tgt = null),
        this.k[t.s].alive--,
        this.today.dead++,
        this.stats.dead++,
        (t.vx = a * n),
        (t.vz = e * n),
        (t.vy = n ? 3 + n * 0.7 : 0),
        (t.spin = n ? this.r.range(-9, 9) : 0),
        this.emit("die", { x: t.x, z: t.z, side: t.s, big: n > 0 }));
    }
    hurt(t, a, e, n, w) {
      if(t.kind==='mech')return this.hitMech(t,a);
      (t.hp -= a), (t.hurt = 0), t.hp <= 0 && this.kill(t, e, n, w);
    }
    cleave(t, a) {
      if(t.tgt.kind==='mech')return;
      const e = this.cells,
        n = t.tgt.x,
        w = t.tgt.z;
      let R = null,
        E = 2.6;
      for (let D = -66; D <= 66; D += 66)
        for (let v = -1; v < 2; v++)
          for (const N of e[t.tgt.c + D + v]) {
            if (N.s === t.s || N.dead || N === t.tgt) continue;
            const I = (N.x - n) ** 2 + (N.z - w) ** 2;
            I < E && !ut.wreckBlocks(t.x,t.z,N.x,N.z,this.obstacles) && ((E = I), (R = N));
          }
      R && (this.hurt(R, a, 0, 0, 0), this.emit("cleave", { x: (n + R.x) / 2, z: (w + R.z) / 2 }));
    }
    lacks(t, a = this.time - 25) {
      const e = this.sent.filter((w) => w.side === t && w.t >= a),
        n = (w) => e.some((R) => R.good === w);
      return e.length < 3
        ? ""
        : n(0)
          ? this.unlocked(3)
            ? n(3)
              ? this.day > 6 && !(n(1) && n(2))
                ? "both"
                : ""
              : "powder"
            : n(1) || n(2)
              ? ""
              : "arms"
          : "bread";
    }
    deliver(t) {
      const a = this.k[t.side],
        e = t.load || this.item(t.good),
        n = 1 + W.HOME * Math.max(0, -this.terr(t.side) - 0.15),
        w = Math.round(e.n * Math.pow(1.15, t.rackLevel ?? this.upg.crate) * n);
      this.purse += t.price;
      const R = t.price - t.cost;
      if (
        ((this.profit += R),
        (this.today.profit += R),
        this.today.sold++,
        this.stats.sold++,
        this.stats.crates[t.side]++,
        this.goal?.counts && this.goal.counts[t.side]++,
        this.sent.push({ t: this.time, side: t.side, good: t.good }),
        (this.stats.bestSale = Math.max(this.stats.bestSale, R)),
        e.id === "bread" && (a.queue += w),
        e.id === "powder" && this.stock(a,e,this.is("rain") ? Math.ceil(w / 2) : w),
        e.id === "blades" || e.id === "shields")
      ) {
        const E = e.id === "blades" ? "armed" : "shield";
        let D = w;
        const v = t.side ? -1 : 1,
          N = this.men.filter((I) => I.s === t.side && !I.dead && (e.slot===1?I.weapon:I.exo)<e.day)
            .sort((I, st) => I[E]-st[E] || v * (st.x - I.x));
        for (const I of N) {
          if (!D) break;
          D--,
            this.equip(I,e.slot,e.day),
            this.emit("equip", { x: I.x, z: I.z, side: I.s, kind: E });
        }
        this.stock(a,e,D);
      }
      const recruits=t.good===0 && a.plague>0;
      if(recruits)a.plague=0;
      if(t.good===0 && this.upg.engineers && a.gate>0){
        a.gate=Math.min(a.gateMax,a.gate+10*this.upg.engineers);
        if(a.gate===a.gateMax)a.rammed=0;
      }
      this.glut(t.side, t.good, e.day) < 0.8 &&
        !this.told[t.side] &&
        ((this.told[t.side] = !0), this.emit("glut", { side: t.side, good: t.good, load:e })),
        this.receiveTech(t.side,e), this.emit("sale", {load:e,recruits,
          side: t.side,
          good: t.good,
          price: t.price,
          gain: R,
          wanted: t.wanted,
          boost: n,
        });
    }
    news() {
      const t = this.r,
        a = Math.min(38,W.EVENT + W.EVENT_DAY * (this.day - 1)),
        e = t() < 0.5 ? 0 : 1,
        n = this.k[e],
        w = this.k[1 - e],
        R = this.choose(j, this.heard, W.NEWS_GAP, (v) => !v.when || v.when(this, n, w));
      if(!R)return;
      this.heard.push(R.id);
      const E = m(R.go(this, n, w, a), this.turnOf(this.heard, R.id) - 1),
        D = R.id === "oysters" ? 1 - e : R.id === "visitors" ? (this.k[0].rout ? 0 : 1) : e;
      this.emit("news", { side: e, at: D, text: E, kind: R.id });
    }
    step(t) {
      if (this.phase !== "dawn") {
        if (((this.time += t), this.phase === "war")) {
          this.clock = Math.min(W.DAY,this.clock+t);
          this.economy(t);
        } else for (const a of this.wagons) a.pt = a.t;
        for (const a of this.k) {
          if(this.disabled(a.i,2)){
            a.coast+=t;
            for(const key of ['jet','evac','carrier','ac130']){
              const plane=a.hardware[key];
              if(plane&&!plane.dead&&plane.kind!=='medevac')a.air[key]=Math.max(0,a.air[key]-t);
            }
            if(a.ram){
              a.ram.px=a.ram.x;
              a.ram.pyaw=a.ram.yaw;
              a.ram.ppitch=a.ram.pitch;
            }
          }
          else{
            for(const key in a.air)a.air[key]=Math.max(0,a.air[key]-t);
            a.flight+=t;
            a.rapid=Math.max(0,a.rapid-t);
          }
          a.atDelay=Math.max(0,a.atDelay-t);
          this.hardwareStep(a,t);
        }
        this.wreckStep(t);
        for(const a of this.k){
          if(!this.disabled(a.i,4))this.kingdom(a,t);
          this.cover(a,t);
          this.defend(a,t);
          if(this.phase==='war')this.towerStep(a,t);
        }
        this.landTankRounds(t);
        this.mechStep(t);
        this.fight(t);
        for (const a of this.k) this.siege(a, t);
        this.moveAT(t);
        this.fly(t), this.measure(t);
        if(this.phase==='war')this.hazardStep(t);
        for (const a of this.k) if(a.freeze>0){
          a.freeze = a.freeze<=t+1e-7 ? 0 : a.freeze-t;
          if(!a.freeze){a.brickTier=0;this.emit("restored",{side:a.i});}
        }
        if(this.phase==="war" && this.clock+1e-7>=W.DAY)this.dawn();
      }
    }
    dawn() {
      this.lapse(),
        (this.phase = "dawn"),
        (this.clock = W.DAY),
        (this.medal = -1),
        (this.tomorrow = this.tomorrow
          ? this.tomorrow
          : this.day >= 3 && (this.r() < 0.75 || this.day >= ut.lastTechDay)
            ? this.r.pick(gt.filter((e) => e !== this.cond))
            : null);
      this.offers=this.perkOffers();
      ut.Deals && ut.Deals.dawn(this);
      this.emit("dawn",{});
      this.operationBudget=this.purse;
    }
    lull() {
      return this.is("auction") ? this.r.range(0.5, 1.5) : this.r.range(4, 9);
    }
    economy(t) {
      for (let n = 0; n < 4; n++) {
        this.costMul[n] += (1 - this.costMul[n]) * W.RECOVER * t;
        for (const w of this.k) w.demand[n] += (1 - w.demand[n]) * W.RECOVER * t;
      }
      if (this.want) (this.want.t -= t), this.want.t <= 0 && ((this.want = null), (this.wantT = this.lull()));
      else if ((this.wantT -= t) <= 0) {
        const n = St.map((w, R) => R).filter((w) => this.unlocked(w));
        (this.want = { side: this.r.int(2), good: this.r.pick(n), t: 18, max: 18 }),
          // New players follow the gold border. Point it at the side that needs help.
          this.rookie && this.day < 4 && Math.abs(this.lead) > 0.1 && (this.want.side = this.lead > 0 ? 1 : 0),
          this.emit("want", this.want);
      }
      if (
        ((this.eventT -= t) <= 0 &&
          (this.news(), (this.eventT = this.r.range(15, 22) - Math.min(6, this.day * 0.5))),
        this.pact && (this.pact.t -= t) <= 0 && ((this.pact = null), this.emit("pactover", {})),
        this.job && (this.job.t -= t) <= 0)
      ) {
        const n = this.fine(this.job.pay);
        this.emit("job", { won: !1, side: this.job.side, gold: n }), (this.job = null);
      }
      if (this.bet && this.clock > W.DAY - 3) {
        const n = this.bet,
          w = this.terr(n.side) > 0,
          R = w ? n.win : this.fine(n.lose);
        (this.bet = null), w && this.earn(R), this.emit("bet", { won: w, side: n.side, gold: R });
      }
      (this.haste = Math.max(0, this.haste - t)),
        this.letter
          ? (this.letter.t -= t) <= 0 && this.lapse()
          : (this.letterT -= t) <= 0 && W.DAY - this.clock > 6 && this.post();
      const a =
          (W.WAGON_SPEED *
            (this.cause.speed || 1) *
            this.mods.speed *
            (this.is("rain") ? 0.75 : 1) *
            (this.haste ? 2 : 1) *
            Math.pow(1.14, this.upg.axle)) /
          V.ROAD_LEN,
        e = 1.625 / 24;
      ut.moveTraffic(this,t,a,e);
      this.boardroom && ut.Deals.giveBack(this);
      if (this.purse < this.breadMin() && this.wagons.every((n) => n.state !== "out" || n.good < 0)) {
        if (this.loans >= 2) {
          (this.phase = "over"), (this.winner = -1), (this.want = null), this.emit("broke", {});
          return;
        }
        // A single loan must still buy a load of late-game logistics.
        const amount = Math.max(80, this.cost(0)), penalty = Math.ceil(amount * 1.25);
        (this.purse += amount),
          (this.profit -= penalty),
          (this.today.profit -= penalty),
          this.loans++,
          this.emit("loan", { amount, penalty });
      }
    }
    // From day 11 armies lean on machines. Fewer conscripts walk to the front.
    infantryShare() {
      return 1 - Math.min(W.THIN_MAX, W.THIN * Math.max(0, this.day - W.THIN_DAY));
    }
    count() {
      const t = this.job;
      if (--t.left > 0) return this.emit("job", { left: t.left, side: t.side, t: t.t });
      (this.job = null),
        this.earn(t.pay),
        this.emit("job", { won: !0, side: t.side, gold: t.pay, size: t.size });
    }
    kingdom(t, a) {
      const e = t.i,
        n = e ? -1 : 1,
        w = this.phase === "war";
      // Keep a front-line advantage, with room for the defender to deploy
      // fresh squads even at maximum enemy territory.
      t.droneFlash+=a;
      for (const R of ["rally", "plague", "rout"]) t[R] = Math.max(0, t[R] - a);
      if (
        ((t.hitT += a),
        w &&
          !t.plague &&
          (t.acc +=
            a *
            W.SPAWN *
            (this.cause.spawn ? this.cause.spawn[e] : 1) *
            this.mods.spawn *
            (this.is("draft") ? 1.3 : 1) *
            this.infantryShare() *
            (1 + W.SPAWN_DAY * (this.day - 1)) *
            (1 + Math.min(W.MAX_EDGE,W.SNOW + W.SNOW_DAY * (this.day - 1)) * this.terr(e))),
        t.queue > 0 && t.acc < W.SQUAD)
      ) {
        const R = Math.min(t.queue, a * (t.rapid&&!this.offline(e)?7:4));
        (t.queue -= R), (t.acc += R);
      }
      (t.acc >= W.SQUAD &&
          !t.plague &&
          (t.alive + W.SQUAD <= W.MAX * this.infantryShare() * (1 + Math.min(W.CAP_EDGE, W.CAP_DAY * (this.day - 1) ** 2) * this.terr(e))
            ? ((t.acc -= W.SQUAD), this.squad(e))
            : (t.acc = W.SQUAD)));
      if(t.powder&&w&&!this.disabled(e,2)){
        t.fire=Math.max(0,t.fire-a);
        if(!t.fire)this.fireSupport(t,a);
      }
      // Weapons have a separate finite rack. Both carriers can launch into
      // an empty sector. A power cut suspends unlaunched rounds.
      if(w && t.droneQueue && this.hasLauncher(t) && !this.offline(e) && (t.droneFire-=a)<=0 && t.droneFlash>=.1){
        const enemy=this.k[1-e],tank=enemy.ram;
        let target=tank&&-n*tank.x>=0?tank:null;
        if(!target){
          let best=-Infinity;
          const assigned=new Set(this.shots.filter(p=>p.s===e&&p.drone&&!p.done).map(p=>p.tgt));
          for(const unit of this.men){
            if(unit.s===e||unit.dead)continue;
            const score=-n*unit.x-(assigned.has(unit)?100:0)+(unit.armed?2:0);
            if(score>best){best=score;target=unit}
          }
        }
        const tier=this.withdraw(t,'droneQueue');
        this.launch(t,target,tier,1,a);
        t.droneFire=.65-(tier-8)*.1;
      }
      if(t.gate>0&&t.gate<t.gateMax&&t.hitT>3){
        t.gate=Math.min(t.gateMax,t.gate+W.REPAIR*a);
        if(t.gate===t.gateMax)t.rammed=0;
      }
    }
    droneRound(slot,tier){
      return slot===1||tier===7||tier===8||tier===11||tier===12||tier===13||tier===15;
    }
    // One timer per deployed loadout. A disabled carrier, empty target list or
    // destroyed launcher must never stall independent guns or flights.
    fireSupport(team,dt){
      const side=team.i,enemy=this.k[1-side],dir=side?-1:1,queue=team.supply.powder;
      let troops;
      for(let i=queue.length-1;i>=0;i--){
        const lot=queue[i],tier=lot.tier,rack=team.batteries[tier];
        if(!this.canLaunch(team,tier)||(rack.cooldown-=dt)>1e-6)continue;
        const drone=this.droneRound(3,tier),quad=team.hardware.quad;
        troops??=this.men.filter(u=>u.s!==side&&!u.dead);
        const tank=enemy.ram&&-dir*enemy.ram.x>=0?enemy.ram:null;
        const armor=tank||this.mechs.find(m=>m.s!==side&&!m.dead);
        const attackCrowd=[5,6,10,12,13,14,15,16].includes(tier);
        let target=attackCrowd&&troops.length?null:armor;
        if(!target&&!drone&&tier<11)target=this.supportTarget(team,tier,troops.length);
        // Batteries spare some rounds for the enemy's towers. No random
        // draw is made while there is nothing to aim at.
        const sites=drone?[]:Object.values(enemy.towers);
        if(sites.length&&this.r()<W.TOWER_AIM)target=sites[this.r.int(sites.length)];
        if(!target&&troops.length){
          // Avoid sending entire salvos after the same squad. The committed
          // targets of rockets or drones already in flight influence the next shot.
          const spread=tier===6||tier===13||tier===15||tier===12;
          const recent=spread?this.shots.filter(p=>p.s===side&&p.tier===tier&&!p.done):null;
          let best=-Infinity;
          for(let j=0;j<7;j++){
            const candidate=this.r.pick(troops);
            let score=-dir*candidate.x*.03;
            for(const u of troops)if((u.x-candidate.x)**2+(u.z-candidate.z)**2<14)score++;
            if(spread)for(const p of recent)
              if((p.x1-candidate.x)**2+(p.z1-candidate.z)**2<19)score-=7;
            if(score>best){best=score;target=candidate}
          }
        }
        if(!target&&!drone)continue;
        team.fireTier=tier;
        if(tier===16||tier===14&&rack.burst%2===0){
          this.gunRun(team,target,tier);
          troops=undefined; // Instant hits can remove candidates for another battery.
        }else this.launch(team,target,tier,3,dt);
        rack.burst++;
        if(drone){
          const size=({7:2,8:3,11:1,12:2,13:5,15:3})[tier];
          const pause=({7:1.05,8:1.05,11:.85,12:1.9,13:.7,15:1.85})[tier];
          rack.cooldown=rack.burst%size?(tier===13?.1:.16):pause;
        }else if(tier===14){
          // Leave room for the turn before the exposed second pass.
          quad.passes++;
          rack.cooldown=quad.passes===5?2.3:.72;
        }else rack.cooldown=({6:.49,9:.58,10:.62,16:.86})[tier]||.75;
        team.powder--;
        if(--lot.n===0){
          queue.splice(i,1);
          delete team.batteries[tier];
        }
      }
    }
    launch(team,target,tier,slot,dt,from){
      const side=team.i, drone=this.droneRound(slot,tier);
      const rocket=!drone&&tier===6, missile=!drone&&tier>=9;
      const meta={uid:++this.shotNumber,side,tier,slot,drone,rocket,missile};
      // A truck order or unfired stockpile is not evidence of incoming fire.
      const threats=this.k[1-side].threats;
      if(drone)threats.laser=true;
      else if(rocket||!missile)threats.ciws=true;
      if(rocket)threats.dome=true;
      if(slot===3&&ut.flights[tier])threats.patriot=true;
      const port=drone?team.dronePort++%6:-1;
      let source;
      if(tier===12||tier===14){
        source=ut.airMuzzle(team.hardware[ut.flights[tier]],tier===14?(team.hardware.quad.passes%4===1?-1:1):0);
      }else if(drone){
        team.droneFlash=0;
        source=from||ut.dronePort?.(side,port);
      }else if(missile){
        const kind=tier===9?'gunship':'jet';
        source=ut.airPose?.(kind,side,ut.airTime(team,kind));
      }
      const camp=V.CAMP[side],tank=target&&this.k[1-side].ram===target;
      // Stagger blind launches across the front instead of stacking their
      // search orbits at a single waypoint.
      const fix=target||{x:et(this.front*1.35+(side?-1:1)*(14+port%3*3),-30,30),z:-13+port*3};
      const distance=Math.hypot(fix.x-camp.x,fix.z-camp.z);
      const lead=tank&&!drone&&!missile?(target.x-target.px)/dt*(.9+distance*.02):0;
      const x1=fix.x+lead+(drone||missile?0:this.r.range(-1,1));
      const z1=fix.z+(drone||missile?0:this.r.range(-1,1));
      if(!drone&&!missile)source=ut.tubePose?.(tier,side,x1,z1);
      const {x,z,y=V.height(camp.x,camp.z)+1.6}=source||camp;
      const dx=x1-x,dz=z1-z,range=Math.hypot(dx,dz);
      const y1=target?.key?target.y:V.height(x1,z1);
      const duration=drone?1.25+range*.026:(.9+range*.022)*(rocket||missile ? .8 : 1);
      const yaw=drone?(source?.yaw??(side?-2.06:2.06)):Math.atan2(dx,dz);
      const endurance=drone?8.2+(port%3)*.3:duration;
      this.shots.push({
        ...meta,meta,port,s:side,kind:0,t:0,T:duration,
        x,y,z,px:x,py:y,pz:z,x0:x,y0:y,z0:z,x1,y1,z1,
        h:rocket?6+range*.097:missile?1.4+range*.014:7+range*.16,
        yaw,pitch:drone?(source?.pitch??.25):missile?-.05:.78,
        tgt:drone||missile?target:null,
        release:missile?(source?.yaw??yaw):yaw,heading:yaw,railPitch:source?.pitch??.216,lateral:Math.atan2(dx,dz),span:Math.min(1,range/17),
        spread:drone?[-1,1,-.52,.52,-.78,.78][port]*(slot===1?3.35:4.25):0,
        cruise:Math.max(y+4.25,y1+7.1)+(port%3)*.58,
        diving:false,searching:drone&&!target,loitering:false,
        endurance,fuel:endurance,directTime:duration,
      });
      this.emit('shot',{...meta,x,y,z,tx:x1,ty:y1,tz:z1,duration,endurance});
    }
    droneOrbit(p){
      // Enter tangent to the current heading. The same projectile stays in
      // the normal AA target list and spends its original fuel allocation.
      p.searching=p.loitering=true;
      p.orbitSign=p.port%2?1:-1;
      p.radius=3.8+(p.port%3)*.68;
      p.orbitYaw=p.yaw;
      p.cx=p.x+p.orbitSign*p.radius*Math.cos(p.yaw);
      p.cz=p.z-p.orbitSign*p.radius*Math.sin(p.yaw);
      p.orbitY=p.y;
      p.orbitStart=p.t;
      p.scanAt=p.t+.52+(p.port%3)*.09;
      p.T=p.endurance;
      p.tgt=p.approach=null;
    }
    scanDrone(p){
      const enemy=this.k[1-p.s];
      const assigned=new Set(this.shots.filter(q=>q.s===p.s&&q.drone&&!q.done).map(q=>q.tgt));
      let best=Infinity,lock=null;
      const consider=(target,priority)=>{
        if(!target||target.dead||target.hp<=0)return;
        const dx=target.x-p.x,dz=target.z-p.z,range=Math.hypot(dx,dz);
        const duration=.63+range/24;
        if(range>54||duration+.05>p.fuel)return;
        const heading=Math.atan2(dx,dz);
        const score=priority+range+3*(1-Math.cos(heading-p.yaw))+(assigned.has(target)?8:0);
        if(score<best){best=score;lock={target,duration}}
      };
      consider(enemy.ram,-8);
      for(const m of this.mechs)if(m.s!==p.s)consider(m,-6);
      for(const unit of this.men)if(unit.s!==p.s)consider(unit,0);
      if(!lock&&this.groundTargets){
        for(const target of this.groundTargets(enemy)){
          if(Math.abs(target.x-this.front)>=25)continue;
          consider(target,target.kind==='rover'||target.kind==='medic'?0:75);
        }
      }
      if(!lock)return;
      p.tgt=lock.target;
      p.loitering=p.searching=false;
      p.approach={x:p.x,y:p.y,z:p.z,yaw:p.yaw,start:p.t,
        diveTime:Math.min(.58,p.directTime*.24,lock.duration*.63)};
      p.T=p.t+lock.duration;
    }
    moveDrone(p,dt){
      const valid=p.tgt&&!p.tgt.dead&&p.tgt.hp>0;
      if(!p.diving&&!p.loitering&&!valid){
        p.tgt=null;p.searching=true;
        if(p.approach||p.t>=p.directTime*.7)this.droneOrbit(p);
      }
      p.t=Math.min(p.T,p.t+dt);
      p.fuel=Math.max(0,p.endurance-p.t);
      if(p.fuel<=1e-7&&!p.diving){
        p.fuel=0;p.done=true;
        this.emit('droneLost',{...p.meta,x:p.x,y:p.y,z:p.z,reason:'fuel'});
        return false;
      }
      if(p.loitering){
        p.orbitYaw+=p.orbitSign*dt*10.6/p.radius;
        p.x=p.cx-p.orbitSign*p.radius*Math.cos(p.orbitYaw);
        p.z=p.cz+p.orbitSign*p.radius*Math.sin(p.orbitYaw);
        p.y=p.orbitY+.19*Math.sin((p.t-p.orbitStart)*2.2);
        if(p.t>=p.scanAt&&!this.offline(p.s)){
          p.scanAt=p.t+.18;
          this.scanDrone(p);
        }
      }else{
        if(!p.diving&&valid&&!this.offline(p.s)){
          p.x1=p.tgt.x;p.z1=p.tgt.z;
          p.y1=p.tgt.kind&&Number.isFinite(p.tgt.y)?p.tgt.y:V.height(p.x1,p.z1);
        }
        const a=p.approach;
        const f=a?(p.t-a.start)/(p.T-a.start):Math.min(p.searching ? .7 : 1,p.t/p.T);
        const diveTime=a?.diveTime??p.directTime*.25;
        const dive=Math.max(0,1-(p.T-p.t)/diveTime);
        if(a){
          // Smoothly leave the circle along its tangent. The short downward
          // leg is committed once. It cannot turn back into a search orbit.
          const u=f*f*(2-f),exit=10.6*(p.T-a.start)*f*(1-f)**2;
          const h=Math.max(a.y,p.y1+3.4);
          p.x=a.x+(p.x1-a.x)*u+Math.sin(a.yaw)*exit;
          p.z=a.z+(p.z1-a.z)*u+Math.cos(a.yaw)*exit;
          p.y=a.y+(h-a.y)*Math.min(1,f*3)-(h-p.y1)*dive*dive;
        }else{
          const u=f*f*(2.2-1.2*f);
          const thrust=25*f*(1-f)**3*p.span;
          const fan=p.spread*p.span*Math.sin(Math.PI*f)**2;
          const climb=Math.min(1,f/.26),lift=climb*climb*(3-2*climb);
          const rail=thrust*Math.tan(p.railPitch)*(1-climb)**2;
          p.x=p.x0+(p.x1-p.x0)*u+Math.sin(p.heading)*thrust+Math.cos(p.lateral)*fan;
          p.z=p.z0+(p.z1-p.z0)*u+Math.cos(p.heading)*thrust-Math.sin(p.lateral)*fan;
          p.y=p.y0+(p.cruise-p.y0)*lift+rail-(p.cruise-p.y1)*dive*dive;
        }
        if(!p.searching&&!p.diving&&p.T-p.t<=diveTime+1e-7){
          p.diving=true;
          this.emit('dive',{...p.meta,x:p.x,y:p.y,z:p.z,tx:p.x1,ty:p.y1,tz:p.z1,remaining:p.T-p.t});
        }
        if(p.diving&&p.t>=p.T){p.x=p.x1;p.y=p.y1;p.z=p.z1}
      }
      const dx=p.x-p.px,dz=p.z-p.pz;
      p.yaw=Math.atan2(dx,dz);
      p.pitch=Math.atan2(p.y-p.py,Math.hypot(dx,dz));
      if(p.searching&&!p.loitering&&p.t>=p.directTime*.7)this.droneOrbit(p);
      return p.diving&&p.t>=p.T;
    }
    moveShot(p,dt){
      if(p.done)return false;
      p.px=p.x;p.py=p.y;p.pz=p.z;
      if(p.drone)return this.moveDrone(p,dt);
      p.t=Math.min(p.T,p.t+dt);
      const f=p.t/p.T;
      if(p.tgt&&!p.tgt.dead&&p.tgt.hp>0&&!this.offline(p.s)&&f<.92){
        p.x1=p.tgt.x;p.z1=p.tgt.z;p.y1=p.tgt.key?p.tgt.y:V.height(p.x1,p.z1);
      }
      // Mortars keep a high ballistic arc. Rockets build forward speed out
      // of the launcher. Aircraft missiles descend from their actual pylon.
      let u=f,ox=0,oz=0;
      if(p.rocket){
        u=f*(.25+.75*f);
        p.y=p.y0+(p.y1-p.y0)*u+p.h*Math.sin(Math.PI*f);
      }else if(p.missile){
        // A brief drop follows the flight path before ignition and turn-in.
        const carry=f*(1-f)**3*(p.tier===10?29:15);
        ox=carry*Math.sin(p.release);oz=carry*Math.cos(p.release);
        u=f*f*(1.51-.51*f);
        p.y=p.y0+(p.y1-p.y0)*f*f-5*f*(1-f)**4+p.h*Math.sin(Math.PI*f)**2;
      }else p.y=p.y0+(p.y1-p.y0)*f+p.h*4*f*(1-f);
      p.x=p.x0+(p.x1-p.x0)*u+ox;
      p.z=p.z0+(p.z1-p.z0)*u+oz;
      if(f===1){p.x=p.x1;p.y=p.y1;p.z=p.z1}
      const dx=p.x-p.px,dz=p.z-p.pz;
      p.yaw=Math.atan2(dx,dz);
      p.pitch=Math.atan2(p.y-p.py,Math.hypot(dx,dz));
      return f===1;
    }
    // The gate has limited frontage. The first volley lands at full strength,
    // then only a handful of riflemen can fire through the breach at once.
    // Tanks still inflict their full structural damage on a direct hit.
    breach(home,damage){
      const rate=Math.min(W.BREACH_MAX,W.BREACH_RATE+Math.max(0,this.day-6)*W.BREACH_DAY)*(this.sheltered()?W.ROOKIE.BREACH:1);
      const room=Math.min(rate,home.breachRoom+(this.time-home.breachAt)*rate);
      const hit=Math.min(room,damage);
      home.breachRoom=room-hit;
      home.breachAt=this.time;
      if(!hit)return false;
      home.gate-=hit;
      home.hitT=0;
      return true;
    }
    siegecraft() {
      return 1 + W.SIEGE * Math.max(0, this.day - 6);
    }
    siege(t, a) {
      const e = t.i,
        n = e ? -1 : 1,
        w = this.k[1 - e],
        R = t.ram,
        E = this.phase === "war",
        frozen = this.disabled(e,2),
        // Both guns project past the blades when aimed head-on.
        clearance = 9.15;
      if (!R) {
        if (E && !frozen && this.day >= W.RAM_DAY && (t.ramT -= a) <= 0 && this.terr(e) > W.RAM_LEAD && !t.rout) {
          const I = n*Math.min(1-V.GATE_X,w.ram?n*w.ram.x-clearance:0),
            // Keep the original curve through day 10, then add a single
            // armor increment per day so late-game counters can keep up.
            st = W.RAM_HP + W.RAM_DAYS * (Math.min(5,Math.max(0,this.day-5))**2 + Math.max(0,this.day-10));
          (t.ram = { s: e, x: I, z: -1, px: I, hp: st, max: st, hit: 9, ph: 0,
            yaw:n*Math.PI/2,pyaw:n*Math.PI/2,pitch:0,ppitch:0,fire:9,aim:null }),
            this.emit("ram", { side: e }),
            this.unlocked(3) && (this.want = { side: 1 - e, good: 3, t: 18, max: 18 });
          this.tankContact(t.ram,a,false);
        }
        return;
      }
      R.px=R.x;
      R.pyaw=R.yaw??=n*Math.PI/2;
      R.ppitch=R.pitch??=0;
      if(frozen){
        this.tankContact(R,a,false);
        return;
      }
      R.fire=(R.fire??R.hit??9)+a;
      R.hit=(R.hit??9)+a;
      let gap=V.GATE_X-n*R.x-W.TANK_STOP;
      for(const h of this.hulks){
        const ahead=n*(h.x-R.x);
        if(ahead>0&&Math.abs(h.z-R.z)<2.7)gap=Math.min(gap,ahead-8.55);
      }
      if(w.ram&&Math.abs(w.ram.z-R.z)<ut.TANK_HULL.halfWidth*2){
        gap=Math.min(gap,n*(w.ram.x-R.x)-clearance);
      }
      if(!t.rout && (E||this.winner===e) && gap>.01){
        const distance=Math.min(gap,W.RAM_SPEED*a);
        R.x+=n*distance;
        R.ph+=distance;
      }
      this.tankContact(R,a,E&&!t.rout&&n*(R.x-R.px)>0);
      if(E&&!t.rout&&w.gate>0)this.tankFire(t,a);
    }
    tankContact(r,dt,moving){
      const dir=r.s?-1:1,{halfLength,halfWidth,blade,bladeWidth}=ut.TANK_HULL;
      const lane=halfWidth+.38;
      for(const u of this.men){
        if(u.dead)continue;
        const x=dir*(u.x-r.x),z=u.z-r.z;
        const prev=dir*((u.px??u.x)-r.px),pz=(u.pz??u.z)-r.z;
        if(x>blade+3.3||prev< -halfLength-3||Math.abs(z)>lane+.25)continue;
        const hostile=u.s!==r.s;
        const sign=Math.sign(z)||Math.sign(u.lane-r.z)||dir;
        // Friendly troops yield early. Troops facing the blade have only
        // a short time to get out of its path, especially in a crowd.
        const alert=hostile&&moving?1.42:3.25;
        if(Math.abs(z)<lane&&x<=blade+alert&&x>=-halfLength-2.8&&!this.disabled(u.s,3)){
          const step=dt*(hostile?2.19*(u.spd??1):3.16*Math.max(.65,u.spd??1));
          u.z+=sign*Math.min(lane-Math.abs(z),step);
        }
        const dz=u.z-r.z;
        if(moving&&hostile&&prev>=0&&x<=blade){
          // Test the moving front faces at the instant of contact in the
          // tank's frame. The plow is narrower than the two tracks.
          const crosses=(reach,width)=>{
            if(x>reach||prev<x)return false;
            const f=prev<=reach?0:(prev-reach)/(prev-x);
            return Math.abs(pz+(dz-pz)*f)<=width;
          };
          if(crosses(blade,bladeWidth)||crosses(halfLength,halfWidth)){
            this.emit('overrun',{side:r.s,x:u.x,y:V.height(u.x,u.z),z:u.z});
            u.hp=0;
            this.kill(u);
            continue;
          }
        }
        if(Math.abs(dz)>=lane||x<=-halfLength-.32)continue;
        const front=Math.abs(dz)<=bladeWidth+(moving&&hostile?0:.25)?blade:halfLength;
        // Resolve against the face approached, never through the chassis.
        // Keep the advancing enemy's actual contact face unobstructed.
        if(x>=front+.32)continue;
        if(moving&&hostile&&x>=0&&x<front){
          // A glancing approach can enter through the side after missing
          // a corner of the blade. Slide it clear instead of counting a hit.
          u.z=r.z+sign*lane;
        }else if(prev>=front-.01&&Math.abs(pz)<lane){
          if(!moving||!hostile)u.x=r.x+dir*(front+.32);
        }else if(prev<=-halfLength+.01&&Math.abs(pz)<lane){
          u.x=r.x-dir*(halfLength+.32);
        }else u.z=r.z+sign*lane;
      }
    }
    tankFire(team,dt){
      const r=team.ram,side=team.i,dir=side?-1:1,forward=dir*Math.PI/2;
      const hq=V.GATE_X-dir*r.x<=W.TANK_STOP+.01;
      if(r.fire<.15)return;
      const enemy=this.k[1-side].ram;
      const armor=!!(!hq&&enemy&&dir*(enemy.x-r.x)>0&&Math.hypot(enemy.x-r.x,enemy.z-r.z)<=W.TANK_RANGE&&!ut.wreckBlocks(r.x,r.z,enemy.x,enemy.z,this.obstacles));
      let target=armor?enemy:null,best=Infinity;
      if(!hq&&!armor){
        for(const unit of this.men){
          if(unit.s===side||unit.dead)continue;
          const dx=dir*(unit.x-r.x),dz=unit.z-r.z;
          if(dx<0||dx>W.TANK_RANGE||Math.abs(dz)>W.TANK_RANGE)continue;
          const distance=Math.hypot(dx,dz);
          if(distance<6||distance>W.TANK_RANGE||ut.wreckBlocks(r.x,r.z,unit.x,unit.z,this.obstacles))continue;
          // Keep the current lock while enemies cross in front of one another.
          const score=distance+Math.abs(dz)*.22-(unit===r.aim?10:0);
          if(score<best){best=score;target=unit}
        }
      }
      r.aim=target;
      const lead=(v,prev)=>et((v-(prev??v))*W.TANK_DELAY/dt,-.78,.78);
      const tx=target?target.x+lead(target.x,target.px)-(armor?dir*1.32:0):dir*V.GATE_X;
      const tz=target?target.z+lead(target.z,target.pz):r.z;
      const ty=V.height(tx,tz)+(hq?1.85:armor?1.28:1);
      const desired=ut.tankAim?.(side,r,tx,ty,tz);
      const yaw=desired?.yaw??Math.atan2(tx-r.x,tz-r.z);
      const pitch=et(desired?.pitch??Math.atan2(ty-V.height(r.x,r.z)-1.64,Math.hypot(tx-r.x,tz-r.z)),-.105,.33);
      const turn=Math.atan2(Math.sin(yaw-forward),Math.cos(yaw-forward));
      const goal=forward+et(turn,-Math.PI/2,Math.PI/2);
      r.yaw+=et(goal-r.yaw,-1.95*dt,1.95*dt);
      r.pitch+=et(pitch-r.pitch,-dt,dt);
      if((!target&&!hq)||Math.abs(goal-r.yaw)>.025||Math.abs(pitch-r.pitch)>.025)return;
      if(r.fire+1e-7<(hq?2:W.TANK_RELOAD))return;
      const muzzle=ut.tankMuzzle?.(side,r)||{
        x:r.x+4.3*Math.sin(r.yaw),y:V.height(r.x,r.z)+1.64+4.3*Math.sin(r.pitch),z:r.z+4.3*Math.cos(r.yaw)
      };
      const uid=++this.shotNumber,duration=W.TANK_DELAY;
      r.fire=0;
      if(hq)r.hit=0;
      this.emit('tankshot',{side,uid,hq,armor,x:muzzle.x,y:muzzle.y,z:muzzle.z,tx,ty,tz,duration});
      this.tankRounds.push({side,uid,hq,armor,x:tx,y:ty,z:tz,remaining:duration,
        damage:hq?W.RAM_HIT*this.siegecraft():armor?84+.1*(enemy.max??W.RAM_HP):56+Math.min(10,2*Math.max(0,this.day-W.RAM_DAY))});
    }
    landTankRounds(dt){
      if(!this.tankRounds.length)return;
      if(this.phase!=='war'){this.tankRounds.length=0;return}
      for(let i=this.tankRounds.length-1;i>=0;i--){
        const shot=this.tankRounds[i];
        shot.remaining-=dt;
        if(shot.remaining>1e-7)continue;
        this.tankRounds.splice(i,1);
        const {side,uid,hq,armor,x,y,z,damage}=shot;
        const enemy=this.k[1-side],r=enemy.ram,h=ut.TANK_HULL;
        const hit=!armor||!!(r&&Math.abs(x-r.x)<=h.halfLength&&Math.abs(z-r.z)<=h.halfWidth);
        this.emit('tankhit',{side,uid,hq,armor,hit,x,y,z});
        if(hq){
          enemy.gate-=damage;
          enemy.rammed+=damage;
          enemy.hitT=0;
          this.emit('ramhit',{side:1-side,uid,x,y,z});
        }else if(armor){
          if(hit)this.batter(enemy,damage,'kinetic');
        }else{
          this.blastHardware(this.k[1-side],x,y,z,2.4,damage);
          for(const unit of this.men){
            if(unit.dead||unit.s===side)continue;
            const dx=unit.x-x,dz=unit.z-z,distance=Math.hypot(dx,dz);
            if(distance>=2.4)continue;
            const force=Math.min(1,(2.4-distance)/1.8);
            this.hurt(unit,damage*force,dx/(distance||1),dz/(distance||1),2.65*force);
          }
        }
      }
    }
    // Towers turn one sale into a steady stream of units for that side.
    towerStep(team,dt){
      const dir=team.i?-1:1;
      for(const id in team.towers){
        const tw=team.towers[id],kit=team.kits[id],spec=tw.spec;
        tw.hurt+=dt;
        // An enemy line that has passed the tower tears it down.
        if(dir*(this.front-tw.x)<-2)this.hitTower(team,id,W.TOWER_SIEGE*dt);
        if(!team.towers[id]||!kit.ammo||team.rout||(spec.power&&this.offline(team.i)))continue;
        if((tw.t-=dt)>0)continue;
        tw.t=spec.every;
        if(id==='barracks')team.queue+=W.SQUAD;
        else if(id==='hive'){
          const enemy=this.k[1-team.i];
          let target=enemy.ram&&-dir*enemy.ram.x>=0?enemy.ram:null,best=-Infinity;
          if(!target)for(const m of this.mechs)if(m.s!==team.i&&!m.dead&&-dir*m.x>best){best=-dir*m.x;target=m}
          if(!target)for(const u of this.men)if(u.s!==team.i&&!u.dead&&-dir*u.x>best){best=-dir*u.x;target=u}
          if(!target){tw.t=1;continue}
          this.launch(team,target,8,1,dt,{x:tw.x,y:V.height(tw.x,tw.z)+spec.top,z:tw.z});
        }else{
          if(this.mechs.filter(m=>m.s===team.i&&!m.dead).length>=this.mechLimit()){tw.t=2;continue}
          const tiers=[11,12,13,14,16].filter(t=>t<=Math.max(11,this.day));
          this.deliverMech(team.i,tiers[tiers.length-1-tw.built%Math.min(3,tiers.length)]);
        }
        tw.built++;kit.ammo--;
        this.stats.towerUnits=(this.stats.towerUnits||0)+1;
        this.emit('tower',{side:team.i,kind:id,x:tw.x,z:tw.z,left:kit.ammo});
      }
    }
    hitTower(team,id,damage){
      const tw=team.towers[id];
      if(!tw||damage<=0)return;
      tw.hp-=damage;tw.hurt=0;
      if(tw.hp>0)return;
      // The contract is gone with the building. The buyer needs a new one.
      delete team.towers[id];delete team.kits[id];team.base[id]=0;
      this.stats.towersLost=(this.stats.towersLost||0)+1;
      this.emit('towerdown',{side:team.i,kind:id,x:tw.x,z:tw.z});
    }
    blastTowers(team,x,z,radius,damage){
      for(const id in team.towers){
        const tw=team.towers[id],d=Math.hypot(tw.x-x,tw.z-z);
        if(d<radius+2.5)this.hitTower(team,id,damage*(1-d/(radius+4)));
      }
    }
    // A shaped charge (rocket, missile, drone) or a tank round first meets
    // the buyer's kits. Trophy needs power and only stops shaped charges.
    armorKit(team,tank,damage,kind){
      team.threats.era=true;
      if(kind==='shaped')team.threats.aps=true;
      const aps=team.kits?.aps,era=team.kits?.era;
      if(kind==='shaped'&&aps?.ammo>0&&!this.offline(team.i)){
        aps.ammo--;
        this.stats.kits=(this.stats.kits||0)+1;
        this.emit('aps',{side:team.i,x:tank.x,z:tank.z,left:aps.ammo});
        return 0;
      }
      if(era?.ammo>0){
        era.ammo--;
        this.stats.kits=(this.stats.kits||0)+1;
        this.emit('era',{side:team.i,x:tank.x,z:tank.z,left:era.ammo});
        return damage*(kind==='shaped'?W.ERA_SHAPED:W.ERA_KINETIC);
      }
      return damage;
    }
    batter(t, a, kind) {
      const e = t.ram;
      if(!e||a<=0)return;
      if(kind)a=this.armorKit(t,e,a,kind);
      if(a<=0)return;
      e.hp=Math.max(0,e.hp-a);
      if(e.hp>0)return;
      e.dead=true;
      this.hulks.push({x:e.x,z:e.z,side:t.i,yaw:e.yaw,ph:e.ph,age:0,duration:9,
        length:2.77,width:1.28,s:1,c:0});
      this.obstacles=ut.solidWrecks.concat(this.hulks);
      t.ram=null;
      t.ramT=W.RAM_REST;
      t.rout=Math.max(t.rout,W.RAM_SCARE);
      this.emit("ramdown",{side:t.i,x:e.x,z:e.z});
    }
    gateThreat(u) {
      const tank=this.k[1-u.s].ram;
      if(!tank||tank.dead||this.phase!=='war'||this.k[u.s].rout)return null;
      // Only divert nearby defenders in the final second of the approach
      // and during the siege. Keep their lock between rifle volleys.
      const gateDistance=V.GATE_X+(u.s?-tank.x:tank.x);
      if(gateDistance>W.TANK_STOP+W.RAM_SPEED||(!u.tgt&&u.cd>0))return null;
      if(Math.hypot(u.x-tank.x,u.z-tank.z)>13||ut.wreckBlocks(u.x,u.z,tank.x,tank.z,this.obstacles))return null;
      return tank;
    }
    fight(t) {
      const a = this.men,
        e = 2 * (V.GATE_X + 3),
        n = 66,
        w = 28,
        R = this.strips || (this.strips = [0, 1].map(() => Array.from({ length: e }, () => []))),
        E = this.cells || (this.cells = Array.from({ length: n * w }, () => []));
      for (const D of a) D.c !== void 0 && ((E[D.c].length = 0), (R[D.s][D.b].length = 0));
      for (const D of a)
        D.dead ||
          ((D.b = et(Math.floor(D.x + V.GATE_X + 2), 0, e - 1)),
          (D.c = et(Math.floor((D.z + 24) / 1.5), 1, w - 2) * n + et(Math.floor((D.x + 47) / 1.5), 1, n - 2)),
          R[D.s][D.b].push(D),
          E[D.c].push(D));
      for (let D = 0; D < a.length; D++) {
        const v = a[D];
        if (((v.px = v.x), (v.pz = v.z), v.dead)) {
          (v.dead += t),
            (v.vy || v.y > 0) &&
              ((v.x += v.vx * t),
              (v.z += v.vz * t),
              (v.y += v.vy * t),
              (v.vy -= 18 * t),
              v.y <= 0 && ((v.y = 0), (v.vy = v.vx = v.vz = 0), (v.spin = 0)));
          continue;
        }
        if(this.disabled(v.s,4)){v.mv=0;v.atk=9;v.hurt+=t;v.atAim=false;v.atLock=0;v.atFlash=99;v.coverTime=0;continue;}
        (v.born += t), (v.atk += t), (v.hurt += t), (v.cd -= t);
        if(v.coverTime>0){
          v.coverTime=Math.max(0,v.coverTime-t);
          v.mv=Math.max(0,v.mv-t*8);continue;
        }
        if((v.atAmmo||v.atAim)&&this.antiArmor(v,t)){
          v.mv=Math.max(0,v.mv-t*8);continue;
        }
        const N = this.k[v.s],
          I = v.s ? -1 : 1,
          st = N.rout > 0;
        if ((v.look -= t) <= 0 || (v.tgt && v.tgt.dead)) {
          v.look = 0.3;
          v.tgt = this.gateThreat(v);
          if (!v.tgt) {
            let Q = 170;
            for(const m of this.mechs){
              if(m.s===v.s||m.dead)continue;
              const score=(m.x-v.x)**2+(m.z-v.z)**2;
              if(score<Q&&!ut.wreckBlocks(v.x,v.z,m.x,m.z,this.obstacles)){
                v.tgt=m;
                Q=score*(v.weapon>=11&&!this.offline(v.s)?.5:.9);
              }
            }
            for (let ot = 0; ot < 14 && !((ot - 1) * (ot - 1) > Q && ot > 1); ot++)
              for (let Pt = ot ? 0 : 1; Pt < 2; Pt++) {
                const ft = R[1 - v.s][v.b + (Pt ? ot : -ot)];
                if (ft)
                  for (const Mt of ft) {
                    if (Mt.dead) continue;
                    const U = Mt.x - v.x,
                      q = Mt.z - v.z,
                      dt = U * U + q * q * 0.8;
                    dt < Q && !ut.wreckBlocks(v.x,v.z,Mt.x,Mt.z,this.obstacles) && ((Q = dt), (v.tgt = Mt));
                  }
              }
          }
        }
        let mt,
          l,
          c = 0;
        const armor=!!v.tgt && v.tgt===this.k[1-v.s].ram,
          weapon=this.offline(v.s)&&v.weapon>=6?1:v.weapon,
          range=(weapon?5.9+Math.max(0,weapon-4)*.31:4.15)+(armor?ut.TANK_HULL.halfWidth:0),
          cadence=weapon>=14?1.02:weapon>=11?.61:weapon===3?.73:weapon>=6?.72:.85;
        const s = this.k[1 - v.s],
          x = I * V.GATE_X - v.x,
          M = s.gate > 0 && I * x < 2.2 && Math.abs(v.z + 1) < 8;
        if (st) (mt = -I * 30), (l = (v.lane - v.z) * 0.2);
        else if (v.tgt) (mt = v.tgt.x - v.x), (l = v.tgt.z - v.z), (c = range-.82);
        else {
          const Q = et(1 - (I * x) / 16, 0, 1);
          (mt = I * 8),
            (l = (v.lane * (1 - Q) + (-1 + v.lane * 0.25) * Q - v.z) * (0.35 + Q)),
            M && ((mt = I * 0.01), (l = 0), (c = 9));
        }
        const $ = Math.hypot(mt, l) || 1;
        let X = Math.atan2(mt, l) - v.yaw;
        X = Math.atan2(Math.sin(X), Math.cos(X));
        v.yaw += X * Math.min(1, t * 9);
        if (!st && (!armor || this.phase==='war') && v.cd <= 0 && Math.abs(X)<.48) {
          const Q = N.rally > 0 ? 1.35 : 1,
            ot =
              W.DMG *
              this.weaponPower(v,v.tgt) *
              (1 + Math.max(W.MIN_CORNERED, W.CORNERED - W.TIRE * (this.day - 1)) * Math.max(0, -this.terr(v.s))) *
              Q *
              this.r.range(0.7, 1.3);
          if (v.tgt && $ < range && !ut.wreckBlocks(v.x,v.z,v.tgt.x,v.tgt.z,this.obstacles)) {
            v.cd = cadence;
            v.atk = 0;
            this.volley(v,v.tgt,weapon);
            if (armor) {
              // Small arms chip tracks, while AP rounds and advanced
              // weapons can pierce armor. Only batter() can wreck a hull.
              const penetration=weapon>=14?1.18:weapon>=11?.68:weapon>=4?.33:.14;
              this.batter(s,ot*penetration);
            } else {
              this.hurt(v.tgt, ot, 0, 0, 0);
              if (v.armed && this.terr(v.s) < -0.1)
                this.cleave(v, ot * W.CLEAVE * Math.min(1, -this.terr(v.s) * 2.5));
            }
            if (this.r() < 0.35) this.emit("hit", { x: v.tgt.x, z: v.tgt.z });
          } else if (M && !v.tgt && this.phase === "war") {
            v.cd = cadence;
            v.atk = 0;
            if(this.breach(s,W.GATE_HIT*this.siegecraft()*this.weaponPower(v,v.tgt)*Q))
              this.emit("gatehit", { side: 1 - v.s, x: v.x, z: v.z });
          }
        }
        if(this.disabled(v.s,3)){v.mv=0;continue;}
        const boost=v.exo&&!(v.exo>=4&&this.offline(v.s))?1+.035+.016*v.exo:1;
        let g = W.SPEED * boost * v.spd * (st ? 1.25 : 1) * (this.phase === "over" ? 0.4 : 1);
        // A newly issued launcher may be inside its minimum range. Back
        // away facing the hull until antiArmor() can take over the shot.
        const backstep=armor && !st && v.atAmmo && $ < c;
        if ($ < c && !backstep) g = 0;
        const speed=backstep?-g:g;
        let h = (mt / $) * speed,
          k = (l / $) * speed;
        for (let Q = -n; Q <= n; Q += n)
          for (let ot = -1; ot < 2; ot++)
            for (const Pt of E[v.c + Q + ot]) {
              if (Pt === v || Pt.dead) continue;
              const ft = v.x - Pt.x,
                Mt = v.z - Pt.z;
              if (Mt > 1.25 || Mt < -1.25) continue;
              const U = ft * ft + Mt * Mt;
              if (U < 1.56 && U > 1e-6) {
                const q = Math.sqrt(U),
                  dt = ((1.25 - q) * 4) / q;
                (h += ft * dt), (k += Mt * dt);
              }
            }
        (v.x = et(v.x + h * t, -V.GATE_X - 1, V.GATE_X + 1)), (v.z = et(v.z + k * t, V.ZMIN - 2, V.ZMAX + 2));
        const H = g > 0 ? 1 : 0;
        (v.mv += (H - v.mv) * Math.min(1, t * 10)), (v.ph += t * 9 * v.spd * (st ? 1.4 : 1) * v.mv);
        ut.routeWreck(v,v.x,v.z,t,this.obstacles);
      }
      // Only live infantry entered this tick's grid. An instant air strike
      // can kill a recruit before it ever receives a cell or strip index.
      if (a.length) this.men = a.filter(unit=>unit.dead<7);
      for (const D of this.k) {
        if (this.reprieve && this.reprieve.side === D.i) {
          // Nothing can finish the HQ while its reserve holds the gate.
          D.gate = Math.max(D.gate, this.reprieve.floor);
          (this.reprieve.t -= t) <= 0 && (this.reprieve = null);
        } else if (D.gate <= 0 && this.phase === "war" && (this.day <= W.REPRIEVE_DAY + this.mods.holdDays || this.sheltered()) && !this.reprieved) {
          this.reprieved = !0;
          D.gate = D.gateMax * W.REPRIEVE_HP;
          D.queue += W.SQUAD;
          this.reprieve = { side: D.i, t: W.REPRIEVE + this.mods.hold, floor: D.gate };
          const airlift = this.sheltered();
          if (airlift) {
            const foe = this.k[1 - D.i];
            D.queue += W.ROOKIE.LIFT;
            D.rapid = Math.max(D.rapid, W.REPRIEVE);
            foe.rout = Math.max(foe.rout, W.ROOKIE.ROUT);
            this.deploy(D, "evac", 7, W.REPRIEVE); // The transport helicopter of day 7.
          }
          this.emit("reprieve", { side: D.i, seconds: W.REPRIEVE + this.mods.hold, airlift });
        }
        D.gate <= 0 && this.phase === "war" && this.fall(D.i);
      }
    }
    lostControl() {
      const t = this.history,
        a = this.winner;
      if (a < 0 || !t.length) return null;
      const e = a ? -1 : 1;
      let n = t.length - 1;
      for (; n > 0 && t[n].lead * e >= 0.15; ) n--;
      const w = this.stats.crates;
      return {
        i: n,
        t: t[n].t,
        day: t[n].day,
        won: w[a] - t[n].crates[a],
        lost: w[1 - a] - t[n].crates[1 - a],
      };
    }
    fall(t) {
      (this.k[t].gate = 0),
        (this.phase = "over"),
        (this.winner = 1 - t),
        (this.want = this.letter = this.pact = this.job = this.bet = null),
        this.emit("fall", { side: t });
    }
    fly(t) {
      for (const a of this.shots) {
        if(a.done)continue;
        if(this.moveShot(a,t)){
            a.done=true;
            if(a.kind!==0)continue;
            this.emit("boom", { ...a.meta,x:a.x1,y:a.y1,z:a.z1,side:a.s,tier:a.tier });
            const n = this.k[1 - a.s],
              w = n.ram;
            const level=Math.max(0,(a.tier||3)-3);
            const light=a.slot===1&&a.drone;
            // Gunships concentrate their warheads on armor. Jets carry a
            // larger fragmentation charge to break up infantry formations.
            const gunship=a.missile&&a.tier===9;
            const hunter=a.drone&&a.tier===11;
            const radius=light?2.35:hunter?2.65:gunship?4.12:a.missile?4.35:a.drone?3.4+Math.min(level,6)*.12:3.4+level*.12;
            const damage=light?42+2*(a.tier-8):hunter?145:gunship?92:a.missile?96:52+Math.min(level,6)*3.5;
            this.blastHardware(n,a.x1,a.y1,a.z1,radius,damage);
            this.blastTowers(n,a.x1,a.z1,radius,damage);
            if(w&&Math.hypot(w.x-a.x1,w.z-a.z1)<4){
              this.batter(n,light?49:hunter?276:gunship?282:a.missile?207:80+Math.min(level,6)*9,
                a.drone||a.missile||a.rocket?'shaped':undefined);
            }
            if(a.y1-V.height(a.x1,a.z1)>radius)continue;
            for (const R of this.men) {
              if (R.dead || R.s === a.s) continue;
              const E = R.x - a.x1,
                D = R.z - a.z1,
                v = Math.hypot(E, D);
              v < radius && this.hurt(R, damage * (1 - v / (radius+1.6)), E / (v || 1), D / (v || 1), 6.5 - v);
            }
          }
      }
      this.shots.length && (this.shots = this.shots.filter((a) => !a.done));
    }
    measure(t) {
      if ((this.tick = (this.tick || 0) + 1) % 3) return;
      t *= 3;
      const a = [[], []];
      for (const E of this.men) E.dead || a[E.s].push(E.x);
      a[0].sort((E, D) => D - E), a[1].sort((E, D) => E - D);
      const e = (E, D) => {
          const v = Math.min(9, E.length);
          if (!v) return D;
          let N = 0;
          for (let I = 0; I < v; I++) N += E[I];
          return N / v;
        },
        n = (e(a[0], -V.GATE_X) + e(a[1], V.GATE_X)) / 2;
      (this.front += (n - this.front) * Math.min(1, t * 1.6)),
        (this.lead = et(this.front / (V.GATE_X - 5), -1, 1));
      const w = this.frontLine,
        R = new Float32Array(32);
      for (let E = 0; E < 16; E++) (R[E] = -99), (R[16 + E] = 99);
      for (const E of this.men)
        if (!E.dead) {
          const D = et(Math.floor(((E.z - V.ZMIN + 2) / (V.ZMAX - V.ZMIN + 4)) * 16), 0, 15);
          E.s === 0 ? (R[D] = Math.max(R[D], E.x)) : (R[16 + D] = Math.min(R[16 + D], E.x));
        }
      for (let E = 0; E < 16; E++) {
        const D = R[E],
          v = R[16 + E],
          N = D > -99 && v < 99 ? et((D + v) / 2, this.front - 12, this.front + 12) : this.front;
        w[E] += (N - w[E]) * Math.min(1, t * 1.2);
      }
      for (let E = 0; E < 16; E++)
        w[E] += ((w[Math.max(0, E - 1)] + w[Math.min(15, E + 1)]) / 2 - w[E]) * Math.min(1, t * 3);
      if (
        (this.phase === "war" &&
          this.time >= this.history.length &&
          this.history.push({
            t: this.time,
            day: this.day,
            lead: this.lead,
            crates: this.stats.crates.slice(),
            alive: this.k.map((E) => E.alive),
          }),
        this.phase === "war")
      )
        for (let E = 0; E < 2; E++) {
          const D = this.k[E];
          D.gate < D.gateMax * 0.97 &&
            D.hitT < 1.5 &&
            !this.warned[E] &&
            ((this.warned[E] = !0), this.emit("alarm", { side: E })),
            this.terr(E) > -0.6 && D.hitT > 6 && (this.warned[E] = !1),
            this.terr(E) < -0.7 && (this.stats.brink += t);
        }
    }
  }
  Object.assign(ut, {
    Sim: p,
    CAUSES: u,
    RANKS: at,
    rank: G,
    LETTERS: S,
    NEWS: j,
    CONDITIONS: gt,
    GOODS: St,
    SIDES: F,
    UPGRADES: _t,
    DEFENSES: defenses,
    TUNE: W,
  });
})((globalThis.WG = globalThis.WG || {}));
