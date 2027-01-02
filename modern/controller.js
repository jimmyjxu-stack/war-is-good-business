(function (ut) {
    "use strict";
    const { Sim: et, SIDES: ct, UI: V, World: St, clamp: F } = ut,
      _t = (g) => document.getElementById(g),
      at = _t("c"),
      G = ut.Audio || { init() {}, play() {}, update() {}, setMuted() {} },
      W = ut.TUNE.STEP,
      gt = new URLSearchParams(location.search),
      pt = Octant.store("wgb.modern.1."),
      meta = ut.Meta.create(pt, ut.CAUSES),
      company = ut.Company.create(pt),
      medals = ut.Medals.create(pt),
      // A fixed seed or scenario in the address is a test run, never the daily operation.
      fixed = gt.has("seed") || gt.has("war"),
      calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let Z;
    try {
      Z = new ut.Renderer(at);
    } catch (g) {
      throw (
        (V.show(
          `<div class="page"><h2>The battlefield could not be drawn</h2><p>${g.message.replace(/</g, "&lt;")}</p></div>`,
        ),
        g)
      );
    }
    const S = (ut.game = {
      sim: null,
      R: Z,
      mode: "title",
      won: [],
      pay: { days: 0, medal: 0, level: 0 },
      paused: !1,
      best: pt.get("best", 0),
      frames: [],
      tip: 0,
      meta,
      company,
      medals,
      daily: !1,
      hold: 0,
      contract: null,
    });
    let j = pt.get("muted", !1),
      u = 0;
    const m = new Set(),
      p = Octant.fixedSteps(W),
      r = Octant.slowWatch(() => {
        if (Z.tier > 1 || gt.has("gfx")) return !1;
        Z.setTier(Z.tier + 1), t();
        ut.stats.event("reduced", S.sim.day);
      });
    G.setMuted(j);
    // Tier 0 is High on both touch and desktop. Only a manual change is saved.
    Z.setTier(gt.has("gfx") ? +gt.get("gfx") : pt.get("gfx", 0));
    const t = () => {
        V.settings(j,Z.q.name,S.paused);
      },
      a = (g) => new et(gt.has("seed") ? +gt.get("seed") : (Math.random() * 1e9) | 0, g),
      e = () => {
        if (gt.has("war") || gt.has("seed")) return gt.get("war") || void 0;
        const g = meta.available(),
          h = pt.get("causes", []).filter((T) => g.includes(T)),
          k = g.filter((T) => !h.includes(T)),
          // The first campaigns share one scenario, so a second try is a fair one.
          H = pt.get("taught", !1) && (meta.career().longest > 3 || meta.career().campaigns > 2) ? k[(Math.random() * k.length) | 0] : g[0];
        return pt.set("causes", [H, ...h.filter((T) => T !== H)].slice(0, 5)), H;
      },
      n = () => {
        const g = Z.cam;
        // Unwind full turns, so the overview takes the short way round.
        g.yaw -= 2 * Math.PI * Math.round(g.yaw / (2 * Math.PI));
        (g.tx = 0), (g.tz = 11), (g.tdist = 113), (g.tyaw = 0), (g.tlow = 0), (w = !0);
      };
    let w = !0;
    function R(daily) {
      m.clear();
      const today = daily === !0 && !fixed ? meta.today() : null;
      S.daily = !!today;
      S.dailyKey = today?.key;
      G.init(),
        G.play("horn"),
        (S.sim = today ? new et(today.seed, today.cause) : a(e())),
        prepare(today),
        Z.reset(),
        (Z.dayU = 0.03),
        (S.mode = "play"),
        (S.paused = !1),
        (S.tip = 0),
        (S.alertAt = 0),
        p.reset(),
        (u = 5),
        (document.body.className = ""),
        V.hide(),Z.resize(),
        n(),Object.assign(Z.cam,{x:0,z:Z.cam.tz,dist:Z.cam.tdist,yaw:0,low:0}),
        // A first campaign opens close to the troops and pulls back to the map.
        S.contract && !calm && Object.assign(Z.cam,{x:-6,z:4,dist:52,yaw:.3,low:.75}),
        t(),V.update(S.sim,0,S.best),
        (V.teach = pt.get("taught", !1) ? null : { step: 0, rescue: 0, forge: 0, until: 0 }),
        (V.gold = void 0),
        V.ticker.clear(),
        S.contract || V.news(
          V.teach
            ? firstTruck()
            : `${S.daily ? "Daily operation · " : ""}${S.sim.place ? ut.theater(S.sim.theater).name + " · " : ""}${S.sim.cause.name}. ${S.sim.cause.text}`,
          "big",
          8,
        );
      // The first campaign waits for the first truck, however long it takes.
      S.hold = S.contract ? Infinity : V.teach ? 20 : 0;
      S.march = S.contract ? 7 : 0;
      S.filed = !1;
      const count = meta.begin();
      ut.stats.start({ run_n: count.run, play_days: count.playDays, daily: S.daily, scenario: S.sim.cause.id });
    }
    // The daily operation is the same for everyone, so company upgrades stay out.
    function prepare(today) {
      const rookie = !today && !fixed && meta.rookie(S.best);
      const theater = gt.get("field") || (today ? ut.dailyTheater?.(today.key) : fixed ? "river" : company.theater()) || "river";
      ut.Campaign.prepare(S.sim, { upgrades: today || fixed ? {} : company.state().upgrades, theater, rookie, offers: !fixed || gt.has("offers") });
      ut.setPaint(company.livery().tint);
      medals.begin(S.sim, theater);
      S.won = [];
      V.held = [];
      S.pay = { days: 0, medal: 0, level: company.level() };
      S.contract = pt.get("taught", !1) || fixed || today ? null : ut.Intro.contract();
      S.faked = S.bricked = S.tipped = S.boast = S.bye = !1;
      S.praised = 0;
      S.shell = 2.5;
      talk.reset();
      lunch.reset();
    }
    // Two generals, one line at a time, above their own headquarters.
    const talk = {
      queue: [], t: 0, n: 0, side: -1,
      reset() { this.queue = []; this.t = 0; this.n = 0; this.side = -1; V.talk(-1); },
      say(...lines) { this.queue.push(...lines); },
      cut() { this.queue.length = 0; this.t = 0; },
      step(g) {
        // A radio call has a countdown. The generals wait until it is answered.
        if (S.sim.letter) {
          if (this.side >= 0) { this.side = -1; this.t = 0.25; V.talk(-1); }
          return;
        }
        if (this.side < 0 && !this.queue.length) {
          if (!(S.hold > 0) || !S.contract) return;
          const H = ut.Intro.WAITING;
          this.queue.push(H[this.n++ % H.length]);
        }
        if ((this.t -= g) > 0) return this.place();
        if (this.side >= 0) { this.side = -1; this.t = 0.25; V.talk(-1); return; }
        const [side, text] = this.queue.shift();
        this.side = side;
        this.t = 2.7;
        V.talk(side, text);
        this.place();
      },
      place() {
        if (this.side < 0) return;
        const X = St.CAMP[this.side], x = (this.side ? 1 : -1) * 41;
        const Q = Z.screen(x, St.height(x, 0) + 12, 0);
        V.placeTalk(this.side, Q[0], Q[1]);
      },
    };
    // Nothing else matters until the first truck leaves, so every way to send it works:
    // the depot, the keys, a button on each headquarters, and a tap anywhere on the battlefield.
    const lunch = {
      t: 0,
      waiting: () => S.mode === "play" && !S.paused && !!S.contract && S.hold > 0 && S.sim.phase === "war",
      reset() { this.t = 0; V.calls(null); },
      step(g) {
        if (!this.waiting()) return V.calls(null);
        V.calls([-41, 41].map((x) => Z.screen(x, St.height(x, 0) + 12, 0)));
        if (Math.floor((this.t += g) / 9) === Math.floor((this.t - g) / 9)) return;
        G.play("letter");
        V.news(`${ut.touch ? "Tap" : "Click"} an army to send it lunch. The clock waits for you.`, "big", 5);
      },
      // A finger on one of the buttons may also be the start of a pinch, so the map gets every touch and finds the button itself.
      tap(g) {
        if (!this.waiting()) return;
        const h = V.callAt(g.x, g.y);
        N.send(h >= 0 ? h : Z.ground(...spot(g))[0] < 0 ? 0 : 1, 0);
      },
    };
    const firstTruck = () =>
      ut.touch
        ? "The clock starts with your first truck. Tap East or West under Rations."
        : "The clock starts with your first truck. Press 1 for East or 7 for West.";
    // Hold the battle, never the controls. Dispatch events still arrive here.
    function holding(g, h) {
      if (!(S.hold > 0)) return !1;
      for (const H of h.drain()) c(H);
      if (!V.teach || V.teach.step || h.stats.sold || h.wagons.some((T) => T.state !== "idle") || (S.hold -= g) <= 0) {
        S.hold = 0;
        p.reset();
        return !1;
      }
      // Both armies march and trade shots for a moment. The clock stays at zero,
      // so waiting never costs the player anything.
      if (S.march > 0) {
        S.march -= g;
        p.advance(g, () => {
          Object.assign(h, { eventT: 16, letterT: 30, wantT: 7 });
          h.step(W);
          h.clock = h.time = 0;
          h.history.length = 0;
          for (const H of h.drain()) c(H);
          return S.sim === h;
        });
      }
      S.contract || V.ticker.now || V.news(firstTruck(), "big", 8);
      return !0;
    }
    // File each campaign once, whether it ends in defeat or from the pause menu.
    function file(h) {
      if (S.filed) return S.filed;
      // Days completed, not days started.
      payDays(h.day - (h.phase === "dawn" ? 0 : 1));
      // The first campaign always pays for a first upgrade.
      const own = company.state(), none = !Object.values(own.upgrades).some(Boolean);
      const short = none ? company.cost(company.cheapest().id) - own.favors : 0;
      if (short > 0) company.earn(short), (S.pay.days += short);
      medals.end();
      const level = company.level(), { days, medal } = S.pay;
      S.filed = meta.finish({ profit: h.profit, days: h.day, cause: h.cause.id, daily: S.daily });
      S.filed.company = { gain: days + medal, days, medal, won: S.won.slice(), levelUp: level > S.pay.level ? company.LEVELS[level].name : "" };
      return S.filed;
    }
    // Favors are paid as they are earned, so closing the page never loses any.
    function payDays(done) {
      const due = ut.Company.payout(done) - S.pay.days;
      if (due > 0) company.earn(due), (S.pay.days += due);
    }
    function E() {
      (S.mode = "title"), (S.sim = a()), Z.reset();
      S.hold = 0;
      document.body.className="title";S.paused=false;S.contract=null;talk.reset();lunch.reset();V.task(null);V.title(S.best,meta,company,medals);t();
      backdrop.open();
    }
    function D(reason) {
      m.clear();
      if (S.mode !== "play" || S.sim.phase !== "war" || S.lost || (S.paused && document.hidden)) return;
      // Flush any dispatch that landed between the last frame and Pause.
      if (!S.paused) for (const event of S.sim.drain()) c(event);
      S.paused = !S.paused;
      if (S.paused) ut.stats.pause(reason);
      else ut.stats.resume();
      G.play("click");
      S.paused ? V.pause(S.sim) : V.hide();
      t();
    }
    function v() {
      if (S.sim.phase !== "dawn") return;
      // A purchase and Continue can land between frames. Process its receipt
      // while the shop's day is still current, before nextDay clears it.
      for (const event of S.sim.drain()) c(event);
      V.hide();
      V.ticker.clear();
      S.sim.nextDay();
      // Record Day 2+ immediately, even if the tab is hidden before the next frame.
      for (const event of S.sim.drain()) c(event);
    }
    const N = (V.act = {
      send(g, h) {
        S.mode !== "play" || S.paused || (V.press(g, h), S.sim.send(g, h), (V.t = 0));
      },
      brick(g){if(S.mode==="play"&&!S.paused){S.sim.brick(g);V.t=0}},
      overview:n,
      focus(){Z.cam.tx=S.sim.front;Z.cam.tz=-2;Z.cam.tdist=48;w=false;},
      help(){V.help()},
      studio(){ut.studio.open()},
      share(){ut.studio.share(_t("screen").querySelector('[data-a="share"]'),V.result,'share_result')},
      home(){m.clear();E();},
      retire(){
        if (S.mode !== "play" || !S.paused || S.sim.phase !== "war") return;
        ut.stats.retire();
        file(S.sim);
        N.home();
      },
      fullscreen(){V.fullscreen()},
      forge() {
        S.mode === "play" && !S.paused && (S.sim.forge(), (V.t = 0));
      },
      answer(g) {
        S.mode === "play" && !S.paused && S.sim.answer(g) && (V.t = 0);
      },
      pause: D,
      start: () => R(),
      daily: () => R(!0),
      next: v,
      taught() {
        pt.set("taught", !0);
      },
      mute() {
        (j = !j), G.init(), G.setMuted(j), pt.set("muted", j), t();
      },
      gfx() {
        Z.setTier((Z.tier + 1) % 3), pt.set("gfx", Z.tier), r.rest(), t();
      },
      buy(g) {
        if (S.sim.buy(g)) {
          const h = V.shownAt;
          V.dawn(S.sim), (V.shownAt = h);
        }
      },
      sellBase(side,kind) {
        if(!S.sim.sellBase(side,kind))return;
        const shown=V.shownAt;
        V.dawn(S.sim);
        V.shownAt=shown;
      },
      deal(accept) {
        if (!ut.Deals.answer(S.sim, accept)) return;
        for (const event of S.sim.drain()) c(event);
        const shown = V.shownAt;
        G.play(accept ? "coin" : "click");
        V.dawn(S.sim);
        V.shownAt = shown;
      },
      redraw() {
        if (!S.sim.redraw()) return;
        const shown = V.shownAt;
        G.play("click");
        V.dawn(S.sim);
        V.shownAt = shown;
      },
      office() { V.office(company, medals, meta); },
      upgrade(id) {
        if (!company.buy(id)) return !1;
        G.init(); G.play("buy");
        ut.stats.event("company", S.sim.day, { id, level: company.state().upgrades[id] });
        return !0;
      },
      refill() {
        if(!S.sim.refillAll())return;
        const shown=V.shownAt;
        V.dawn(S.sim);
        V.shownAt=shown;
      },
      order(kind) {
        if(S.sim.selectOperation(kind)){
          const shown=V.shownAt;
          G.play('click');
          V.dawn(S.sim);
          V.shownAt=shown;
        }
      },
    });
    V.init(),
      t(),
      (_t("track").onclick = () => {
        S.mode === "play" && n();
      }),
      _t("screen").addEventListener("click", (g) => {
        const h = g.target.closest("button");
        // Share and Support leave the screen in place, so a keyboard player keeps the button. A second Enter must not start a campaign.
        const stays=h&&g.detail===0&&(h.dataset.a==='share'||h.dataset.a==='studio');
        if(h){if(!stays)h.blur();G.init(); if(h.dataset.a)N[h.dataset.a](); if(h.dataset.buy)N.buy(h.dataset.buy);if(h.dataset.order)N.order(h.dataset.order);if(h.dataset.deal)N.deal(h.dataset.deal==='yes');if(h.dataset.upgrade)V.spend(h.dataset.upgrade,company,N);if(h.dataset.field&&company.deploy(h.dataset.field)){G.play('click');V.fields(company,h.dataset.field)}if(h.dataset.base)N.sellBase(+h.dataset.side,h.dataset.base);if(h.dataset.system)V.selectSystem(h.dataset.system,g.detail===0)}
      });
    // First-contract tasks and medals listen to the same events as the sounds.
    function progress(g, h) {
      const I = ut.Intro, done = S.contract && (g.type === "sale" ? S.contract.sale(g, h) : g.type === "dawn" ? S.contract.dawn(h) : null);
      if (done?.id) {
        G.play("buy");
        V.news(`${["First sale.", "Both armies fed.", "You are in business."][done.n - 1]} Signing bonus ${ut.fmt(done.cash, !0)}.`, "big", 3.4, 1);
        ut.stats.event("task", h.day, { id: done.id });
        talk.cut();
        if (done.id === "first") talk.say([g.side, I.FED[g.side]], [1 - g.side, I.JEALOUS[1 - g.side]]);
        if (done.id === "other") talk.say([1 - g.side, I.BOTH[1 - g.side]]);
      }
      S.contractPaid = done && !done.id ? done.cash : 0;
      if (g.type === "dawn") payDays(h.day);
      if (g.type === "day") meta.reach(h.day);
      for (const X of medals.track(g, h)) {
        S.won.push(X);
        company.earn(X.reward);
        S.pay.medal += X.reward;
        ut.stats.event("medal", h.day, { id: X.id, grade: X.grade });
        V.medal(X);
      }
    }
    function c(g) {
      const h = S.sim,
        k = S.mode === "play",
        H = g.x !== void 0 ? F(g.x / 45, -1, 1) : g.side !== void 0 ? (g.side ? 0.6 : -0.6) : 0,
        T = (X, Q = 1) => {
          k && G.play(X, { pan: H, gain: Q });
        };
      if(k){
        G.event(g,h);
        ut.stats.event(g.type,h.day,g);
        progress(g,h);
      }
      switch ((Z.event(g), g.type)) {
        case 'unitdown':{
          const title={quad:'Cloaked gunship',carrier:'Drone carrier',ac130:'AC-130',jet:'Jet',gunship:'Attack helicopter',medevac:'Medevac',airlift:'Airlift',medic:'Field medic',rover:'Rover',launcher:'Launcher',ciws:'CIWS'};
          if(g.kind==='truck')V.news('Truck lost in crossfire. '+(h.mods.insured?'Cargo paid in full. ':'')+'Replacement in '+h.mods.truck+'s.','bad',3,2);
          else if(g.air||g.rebuild)V.news(ct[g.side].name+' · '+title[g.kind]+(g.air?' shot down.':' destroyed. Repairs take '+g.rebuild+'s.'),'bad',2.8,1);
          break;
        }
        case 'operation': V.news(g.kind==='nuke'?'Both armies wiped out. Send fresh troops and protection.':'Both armies lost their machines. Infantry can still advance.','big',4,2);break;
        case 'brick': V.news(ct[g.side].name+' cuts bids by 25% for the rest of today.','bad',4,2);break;
        case 'restored': V.news(ct[g.side].name+' is back online.','',3);break;
        case 'towerdown': V.news(ct[g.side].name+' lost its '+ut.DEFENSES.find(d=>d.id===g.kind).name.toLowerCase()+'. Sell a new one between waves.','bad',5,2);T('hit',.8);break;
        case 'tower': if(g.left===0)V.news(ct[g.side].name+' '+ut.DEFENSES.find(d=>d.id===g.kind).name.toLowerCase()+' is out of stock. Refill between waves.','',4,1);break;
        case 'aps': case 'era':
          if(g.left===0)V.news(ct[g.side].name+(g.type==='aps'?' tanks are out of Trophy interceptors.':' tanks have no reactive tiles left.')+' Refill between waves.','bad',4,1);
          else if(h.stats.kits===1)V.news(g.type==='aps'?'Trophy shot down a rocket short of the tank.':'Reactive armor took the hit for the tank.','',4);
          break;
        case 'intercept': if(h.stats.intercepts===1)V.news(g.escort?'Tracked escort intercepted a drone.':g.defense==='laser'?'Laser battery stopped a drone.':g.defense==='dome'?'Iron Dome intercepted incoming fire.':'CIWS intercepted incoming fire.','',4);break;

        case "hit":
          T("hit", 0.5);
          break;
        case "gatehit":
          Math.random() < 0.4 && T("hit", 0.8);
          break;
        case "ram":
          k &&
            (T("drums"),
            V.news(
              `${ct[g.side].name} deploys a breacher tank. ${ct[1 - g.side].name} needs anti-tank weapons or fire support.`,
              "bad",
              7,
              2,
            ));
          break;
        case "ramdown":
          if(k)V.news(ct[g.side].name+' lost its breacher. Morale drops.', 'big', 4);
          break;
        case "dispatch":
          if(k&&V.teach&&!V.teach.step){
            V.teach.step=1;V.ticker.clear();
            V.news("Truck dispatched. You get paid when it reaches camp.", "big", 3.7);
          }
          T("dispatch");
          break;
        case "deny":
          if(_t('denial')){T("deny");_t('denial').textContent=g.text;_t('denial').className='neg';break}
          if (g.text === "All trucks deployed") g.text = `All trucks are out. Next one in ${Math.max(1, ut.nextTruck(h))}s`;
          g.text !== "closed" && (T("deny"), V.flash("purse", "no"), V.news(g.text.replace(/[.!?]?$/,"."), "bad", 2.2, 2));
          break;
        case "sale":
          if (k) {
            if(V.teach&&V.teach.step===1){
              V.teach.step=2;S.contract||V.ticker.clear();
              S.contract||V.news("Keep both HQs standing. Supply the weaker side to hold the front.","big",5);
            }
            if(g.recruits)V.news(ct[g.side].name+' received logistics. Recruiting has resumed.','big',3.5,2);
            h.profit > pt.get("best", 0) && pt.set("best", h.profit), T("arrive", 0.7), T("coin");
            const X = St.CAMP[g.side],
              Q = Z.screen(X.x, St.height(X.x, X.z) + 4, X.z);
            V.float(
              Q[0],
              Q[1]+at.offsetTop,
              ut.fmt(g.gain,true) + (g.wanted ? " bonus!" : ""),
              g.gain < 0,
              g.boost >= 1.3 &&
                `${(g.load||h.item(g.good)).name} · ${g.boost.toFixed(1)}× effect`,
            );
          }
          break;
        case "news":
          k &&
            (T("horn", 0.8),

            V.news(g.text, "big", 6));
          break;
        case "want":
          k &&
            V.news(
              `${ct[g.side].name} is asking for ${(g.load||h.item(g.good)).name.toLowerCase()} and will overpay.`,
              "",
              4,
              0,
            );
          break;
        case "reprieve":
          k &&
            (T("alarm"),
            V.ticker.clear(),
            V.news(rescue(h, g.side, g.airlift), "bad", 7, 2));
          break;
        case "alarm":
          k &&
            (T("alarm"), V.news(`${ct[g.side].name} HQ is under attack. ` + (ut.nextTruck(h) ? `Next truck in ${ut.nextTruck(h)}s. Send it ${g.side ? "West" : "East"}.` : "Send reinforcements!"), "bad", 6, 2));
          break;
        case "retreat":
          if (k) {
            T("retreat");
            const X = ct[g.side].name;
            V.news(
              g.wary<1 ? X+' believed the deepfaked general. Units are falling back.' : X+' is withdrawing. HQ is checking the video.',
              "big",
              5,
              2,
            );
          }
          break;
        case "day":

            k && h.cond && V.news(`${h.cond.name}. ${h.cond.text}`, "big", 6);
          break;
        case "letter":
          k && T("letter");
          break;
        case "answered":
          k && (T(g.gain ? "coin" : "click"), V.news(g.text, "big", 5, 2));
          break;
        case "breach":
          k &&
            (T("deny"),
            V.news(`${ct[g.side].name} enforced its embargo. You paid ${ut.fmt(g.fine)}.`, "bad", 5, 2));
          break;
        case "pactover":
          k && V.news("Your contract is complete. You may sell to anyone again.", "", 4);
          break;
        case "glut":
          k &&
            V.news(
              `${ct[g.side].name} has more ${(g.load||h.item(g.good)).name.toLowerCase()} than it can use, and pays less for it.`,
              "",
              5,
            );
          break;
        case "job":
          if (k) {
            const X = ct[g.side].name;
            g.left
              ? V.news(`${g.left} more for ${X}, in ${Math.ceil(g.t)} seconds.`, "", 3, 0)
              : (T(g.won ? "coin" : "deny"),
                V.news(
                  g.won
                    ? `${X} has all ${g.size} crates. Bonus paid · ${ut.fmt(g.gold)}.`
                    : `${X} is still waiting. Late fee · ${ut.fmt(g.gold)}.`,
                  g.won ? "big" : "bad",
                  5,
                ));
          }
          break;
        case "bet":
          if (k) {
            T(g.won ? "coin" : "deny");
            const X = ct[g.side].name;
            V.news(
              g.won
                ? `${X} is ahead at sunset. The colonel pays ${ut.fmt(g.gold)}.`
                : `${X} is not ahead at sunset. You owe the colonel ${ut.fmt(g.gold)}.`,
              g.won ? "big" : "bad",
              5,
            );
          }
          break;
        case "loan":
          k &&
            (T("buy"),
            V.news(
              `Emergency credit ${ut.fmt(g.amount,true)}. ${ut.fmt(g.penalty)} deducted from profit.`+ (h.loans>1?" Credit limit reached.":""),
              "bad",
              6,
            ));
          break;
        case "baseSale":
          if(h.profit>pt.get("best",0))pt.set("best",h.profit);
          T("coin");
          break;
        case "buy":
          T("buy");
          break;
        case "unlock":
          if(k&&h.upgradeDay!==h.day){
            h.upgradeDay=h.day;
            V.news("New stock · "+[0,1,2,3].filter(i=>h.unlocked(i)&&h.item(i).day===h.day).map(i=>h.item(i).label).join(" / "),"big",4)
          } break;
        case "dawn":
          m.clear();
          k ? (T("dawn"), V.dawn(h)) : h.nextDay();
          break;
        case "broke":
          T("retreat"),
            (u = 4),
            k &&
              (V.ticker.clear(),
              V.news("Credit exhausted. The depot has closed.", "bad", 6));
          break;
        case "fall":
          if ((T("fall"), (u = 5.2), k && (document.body.className = "falling"), k)) {
            const X = Z.cam;
            (X.tx = (g.side ? 1 : -1) * 42), (X.tz = 1), (X.tdist = 46), (X.tyaw = (g.side ? -1 : 1) * 0.45);
          }
          V.ticker.clear(), V.news(`${ct[g.side].name} has fallen!`, "bad", 6);
          break;
      }
    }
    // Point a new player at the army that needs help. Quiet while the front holds.
    function coach(g) {
      const X = g.phase === "war" && S.contract ? S.contract.view(g) : null;
      V.task(X);
      // No priority order may point at the other army while a lesson is still running.
      if (X && ["first", "road", "other"].includes(X.id) && !g.want) g.wantT = Math.max(g.wantT, 3);
      V.aid = X ? { side: X.aid, good: X.good } :
        g.rookie && g.day < 6 && g.phase === "war" && Math.abs(g.lead) > 0.25 ? { side: ut.Intro.losing(g), good: -1 } : null;
    }
    // What can still save a headquarters on its reserves, in order of usefulness.
    function rescue(g, side, airlift) {
      const X = side ? "West" : "East";
      const H = ut.nextTruck(g);
      if (airlift) return `${X} HQ called its only airlift. The attackers are falling back. ` + (H ? `Next truck in ${H}s. Send it ${X}.` : `Send ${X} a truck now.`);
      if (!V.recallBlock(g)) return `${X} HQ is falling! Send a deepfake order now.`;
      return `${X} HQ is falling! ` + (H ? `Next truck in ${H}s. Send it ${X}.` : `Send rations ${X} now.`);
    }
    // New players meet the special tools when they first matter.
    function tools(g) {
      if (!S.contract && !g.rookie) return document.body.classList.remove("noFake", "noBrick");
      if (Math.abs(g.lead) > 0.42 || g.day > 2 || g.reprieve) S.faked = !0;
      if (g.day > 3 || g.k.some((X) => X.dependency > 0)) S.bricked = !0;
      document.body.classList.toggle("noFake", !S.faked);
      document.body.classList.toggle("noBrick", !S.bricked);
    }
    // Say so when the player pulls a runaway front back to the middle.
    function praise(g) {
      const X = Math.abs(g.lead);
      if (g.phase !== "war") return;
      if (X > 0.42) S.tipped = !0;
      else if (S.tipped && X < 0.14) {
        S.tipped = !1;
        if (S.praised === g.day) return;
        S.praised = g.day;
        G.play("coin");
        V.news("Nobody is winning. Perfect.", "big", 3.4, 1);
      }
    }
    // The generals comment on a new player's first two days.
    function banter(g) {
      const I = ut.Intro, X = I.losing(g);
      if (!S.contract || g.phase !== "war" || g.day > 2 || g.letter) return;
      if (!S.boast && Math.abs(g.lead) > 0.33) { S.boast = !0; talk.say([1 - X, I.AHEAD[1 - X]], [X, I.BEHIND[X]]); }
      if (!S.bye && g.day === 1 && g.clock > 38.5) { S.bye = !0; talk.say([0, I.SUNSET[0]], [1, I.SUNSET[1]]); }
    }
    // Warning shots on the first two days, before either army owns artillery.
    // They are drawn only. The simulation knows nothing about them.
    function warningShots(g, dt) {
      if (g.phase !== "war" || g.day > 2 || S.hold > 0 && !(S.march > 0) || (S.shell = (S.shell ?? 2.5) - dt) > 0) return;
      S.shell = 3 + Math.random() * 3.5;
      const side = Math.random() < 0.5 ? 0 : 1, x = F(g.front + (side ? 1 : -1) * (7 + Math.random() * 9), -30, 30);
      const z = St.ZMIN + 2 + Math.random() * (St.ZMAX - St.ZMIN - 4);
      if (g.men.some((X) => !X.dead && Math.hypot(X.x - x, X.z - z) < 3.6)) return void (S.shell = 0.4);
      Z.event({ type: "boom", x, y: St.height(x, z) + 0.3, z, side: 1 - side, tier: 3 });
      G.play("hit", { pan: F(x / 45, -1, 1), gain: 0.35 });
    }
    function s() {
      const g=S.sim,h=g.lead,j=Math.abs(h);
      if(g.phase!=='war'||j<.35)return;
      const urgent=j>.75;
      // First campaigns: say it while two trucks can still turn the front.
      if(g.sheltered()&&j>.5){
        if(V.ticker.now?.rank>=2||g.time<S.alertAt)return;
        S.alertAt=g.time+9;
        const name=h>0?'West':'East';
        V.news(name+(urgent?' is close to collapse. Send '+name+' your next two trucks.':' is losing ground. Send '+name+' two trucks before its HQ comes under attack.'),'bad',3.8,2);
        return;
      }
      // A collapse warning can interrupt ordinary news, but leave alarms and
      // feedback visible. Keep the warning short so it never requeues.
      if(urgent){
        if(V.ticker.now?.rank>=2||g.time<S.alertAt)return;
        const leader=h>0?0:1,buyer=1-leader;
        const action=g.k[buyer].plague?'Send logistics to resume recruiting.':
          g.k[leader].rout||g.disabled(leader,3)?'Dispatch reinforcements now.':
          !V.recallBlock(g)?'Send a deepfake order to stop the leader.':
          g.brickInfo(leader).tier>=3&&!g.brickReason(leader)?'Brick '+(leader?'West':'East')+' to halt the advance.':'Dispatch reinforcements now.';
        S.alertAt=g.time+6;
        V.news(ct[buyer].name+' is close to collapse. '+action,'bad',3.8,2);
        return;
      }
      if(V.ticker.now)return;
      const side=h>0?1:0,T=ct[side].name,missing=g.lacks(side);
      const hint={bread:'rations',powder:'fire support',both:'all four cargo types',arms:'weapons or protection'};
      if(missing)V.news(T+' needs '+hint[missing]+'.','',4);
      else if(S.tip++<3)V.news(ct[1-side].name+' pays more while ahead. Keep both armies in the fight.','',5)
    }
    const canMoveCamera = () => S.mode === "play" && _t("screen").hidden;
    const cameraKeys = new Set(["w","a","s","d","q","e","arrowup","arrowdown","arrowleft","arrowright"]);
    addEventListener("keydown", (g) => {
      if (g.ctrlKey || g.metaKey || g.altKey || S.lost) return;
      if(_t("manual").open){
        if(!g.repeat && (g.key==='/' || g.key==='?')) _t("manual").close();
        return;
      }
      if(_t("office").open)return;
      if(_t("studio").open){
        // A held Enter would otherwise press the close button it has just focused.
        if(g.repeat && g.key==="Enter")g.preventDefault();
        return;
      }
      const h = /^Digit\d$/.test(g.code) ? g.code[5] : g.key.toLowerCase(),
        k = document.activeElement && document.activeElement.tagName === "BUTTON";
      if (canMoveCamera() && cameraKeys.has(h)) {
        if (!g.repeat) m.add(h);
        if (h.startsWith("arrow")) g.preventDefault();
      }
      if (g.repeat) {
        (h === "enter" || h === " ") && g.preventDefault();
        return;
      }
      if (h === "?" || h==="/")return N.help();
      if (h === "m") return N.mute();
      if (h === "g") return N.gfx();
      if (h === "enter" && document.activeElement?.tagName==="SUMMARY") return;
      if (S.sim?.phase === "dawn" && V.inventoryKey(h)) {
        g.preventDefault();
        return;
      }
      if (h === "enter" && k) {
        if ((g.preventDefault(), (S.mode === "over" || S.sim.phase === "dawn") && !V.settled())) return;
        document.activeElement.click();
        return;
      }
      if (S.mode === "title") {
        h === "enter" ? R() : h === "d" && meta.career().campaigns ? R(!0) : h === "o" && meta.career().campaigns && N.office();
        return;
      }
      if ((S.mode === "over" || S.sim.phase === "dawn") && !V.settled()) {
        g.preventDefault();
        return;
      }
      if (S.mode === "over") {
        h === "r" || (h === "enter" && !k) ? R(S.daily) : h === "d" ? R(!0) : h === "o" && N.office();
        return;
      }
      if (S.sim.phase === "dawn") {
        if(h==='arrowleft'||h==='arrowright'){g.preventDefault();return V.cycle(h==='arrowleft'?-1:1)}
        if(h==='a')return N.refill();
        if(h==='q'||h==='w')return N.sellBase(h==='w'?1:0,V.system);
        if(h==='n'||h==='e')return N.order(h==='n'?'nuke':'emp');
        if(h==='y'||h==='x')return N.deal(h==='y');
        if(h==='s')return N.redraw();
        h === "enter" && !k ? v() : "123".includes(h) && S.sim.offers[+h - 1] && N.buy(S.sim.offers[+h - 1].id);
        return;
      }
      if (h === "p" || h === "escape") return D();
      if (S.paused) return;
      if(h==="v")return V.toggleDepot();
      if(h==="z"||h==="x")return N.brick(h==="x"?1:0);
      if(h===" "&&!k) {g.preventDefault();return N.focus()}
      const H = "1234".indexOf(h),
        T = "7890".indexOf(h);
      H >= 0
        ? N.send(0, H)
        : T >= 0
          ? N.send(1, T)
          : h === "5" || h === "6"
            ? N.answer(+h - 5)
            : h === "f"
              ? N.forge()
              : h === "h"
                ? n()
                : undefined;
    }),
      addEventListener("keyup", (g) => m.delete(g.key.toLowerCase())),
      addEventListener("blur", () => m.clear());
    const spot = (g) => {
      const h = at.getBoundingClientRect();
      return [(g.x - h.left) / h.width, (g.y - h.top) / h.height];
    };
    Octant.gestures(at, {
      allow: canMoveCamera,
      first() {
        w = !1;
      },
      hold(g) {
        const h = Z.cam;
        // A new touch catches the map where it is, even while it still glides.
        if (g && !h.held) for (const k of ["x", "z", "dist", "yaw"]) h["t" + k] = h[k];
        h.held = g;
      },
      move(g, h) {
        Z.steer(spot(g), spot(h));
      },
      flick(g, h, k) {
        canMoveCamera() && Math.hypot(g, h) > 0.25 && Z.steer(spot(k), spot({ x: k.x + F(g, -3, 3) * 90, y: k.y + F(h, -3, 3) * 90 }));
      },
      tap(g) {
        lunch.tap(g);
      },
      turn(g, h) {
        const k = Z.cam;
        (k.tyaw -= g * 0.005), (k.tdist *= 1 + h * 0.003);
      },
      pinch({ zoom: g, twist: h, from: k, to: H }) {
        Z.steer(spot(k), spot(H), g, h);
      },
      wheel(g) {
        if (!canMoveCamera()) return;
        w = !1;
        // A trackpad pinch arrives as small steps with the Ctrl key. Some mice count lines instead of pixels.
        const h = spot({ x: g.clientX, y: g.clientY }),
          k = F(g.deltaY * (g.deltaMode === 1 ? 33 : g.ctrlKey ? 8 : 1), -240, 240);
        Z.steer(h, h, Math.exp(k * 0.0011));
      },
    }),
      addEventListener("resize", () => Z.resize()),
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden || S.mode !== "play") return;
        if (!S.paused && S.sim.phase === "war") D("hidden");
        else ut.stats.hidden();
      }),
      addEventListener("pagehide", (event) => {
        if (S.mode !== "play") return;
        if (!S.paused && S.sim.phase === "war") D("pagehide");
        medals.save();
        ut.stats.pagehide(event.persisted);
      }),
      at.addEventListener("webglcontextlost", (g) => {
        ut.stats.pause("context_lost");
        g.preventDefault(),
          (S.lost = !0),
          V.show(
            '<div class="page"><h2>The graphics card dropped the battlefield</h2><p>Another program may have needed it. Reload the page to carry on.</p></div>',
          );
      });
    function M(g) {
      const h = S.sim,
        k = Z.cam;
      if(S.mode==="title"||S.paused){ G.update(g,{paused:true,intensity:0,tension:0,rain:0,day:0});return;
      } else if (canMoveCamera()) {
        const H = k.dist * 0.75 * g,
          T = (m.has("d") || m.has("arrowright") ? 1 : 0) - (m.has("a") || m.has("arrowleft") ? 1 : 0),
          X = (m.has("s") || m.has("arrowdown") ? 1 : 0) - (m.has("w") || m.has("arrowup") ? 1 : 0);
        (k.tx += (T * Math.cos(k.yaw) + X * Math.sin(k.yaw)) * H),
          (k.tz += (X * Math.cos(k.yaw) - T * Math.sin(k.yaw)) * H),
          (k.tyaw += ((m.has("q") ? 1 : 0) - (m.has("e") ? 1 : 0)) * g * 1.3);
      }
      if (
        !(
          !S.paused &&
          !(holding(g, h) || p.advance(g, () => {
            const playing = h.phase === "war";
            h.step(W);
            if (playing) ut.stats.progress(h.day, h.clock);
            for (const H of h.drain()) c(H);
            return S.sim === h;
          }))
        )
      ) {
        if (
          S.mode === "play" &&
          (coach(h), tools(h), praise(h), banter(h), warningShots(h, g), talk.step(g), lunch.step(g), V.update(h, g, Math.max(S.best, h.profit)), s(), h.phase === "over" && (u -= g) <= 0)
        ) {
          const H = h.profit > S.best;
          H && ((S.best = h.profit), pt.set("best", S.best));
          const T = pt.get("bests", {}),
            X = T[h.cause.id],
            Q = X === void 0 || h.profit > X;
          Q && ((T[h.cause.id] = h.profit), pt.set("bests", T)),
            (S.mode = "over"),
            V.over(h, S.best, H, { best: T[h.cause.id], record: Q, meta: file(h), daily: S.daily, dailyKey: S.dailyKey });
        }
        G.update(g, {
          rain: h.is("rain") && S.mode === "play" ? 1 : 0,
          intensity: F((h.k[0].alive + h.k[1].alive) / 130, 0, 1),
          tension: F((Math.abs(h.lead) - 0.25) / 0.6, 0, 1),
          day: F(h.clock / ut.TUNE.DAY, 0, 1),
          paused: S.paused || h.phase === "dawn",
          over: h.phase === "over",
        });
      }
    }
    function $(g, h, k) {
      if(S.mode==="title")return backdrop.frame(g);
      if(S.paused)return;
      w &&
        S.mode === "play" &&
        S.sim.phase === "war" &&
        Z.w < Z.h * 0.8 &&
        ((Z.cam.tx = 0), (Z.cam.tz = 6)),
        M(g),
        Z.frame(S.sim, S.paused || S.sim.phase === "dawn" ? 1 : p.alpha, S.paused ? 0 : g),
        V.damage(S.sim,Z,S.sim.phase==='dawn'?1:p.alpha),
        S.frames.push(h),
        S.frames.length > 600 && S.frames.shift(),
        r.frame(h, k);
    }
    // A staged battle plays behind the title. It steps aside for the painted
    // cover on slow devices, and it stops by itself to save the battery.
    // Measured behind the painted cover, so a slow device never sees a battle that is taken away again.
    const MEASURED = gt.has("live") ? 3 : 13;
    const backdrop = {
      gen: null, sim: null, shown: 0, time: 0, slow: 0, off: gt.has("cover") || calm,
      steps: Octant.fixedSteps(W),
      open() {
        this.time = this.shown = this.slow = 0;
        this.sim = null;
        this.gen = this.off ? null : ut.Intro.stage();
        this.steps.reset();
      },
      frame(g) {
        if (this.off || _t("office").open || _t("manual").open || _t("studio").open) return;
        if (!this.sim) {
          // Build for a few milliseconds per frame. The cover hides the work.
          for (const end = performance.now() + 5; this.gen && performance.now() < end; ) {
            const X = this.gen.next();
            if (X.done) { this.sim = X.value; this.gen = null; Z.reset(); Z.resize(); Z.dayU = 0.72; }
          }
          return;
        }
        if (this.time > 50) return;
        // Ten drawn frames decide whether this device keeps the live view.
        if (this.shown > 2 && this.shown < 13 && !gt.has("live")) {
          this.slow += g;
          if (this.shown === 12 && this.slow / 10 > 0.07) { this.off = !0; return; }
        }
        this.time += g;
        this.steps.advance(g, () => {
          this.sim.clock = 32;
          this.sim.step(W);
          for (const X of this.sim.drain()) Z.event(X);
          if (this.sim.tick % 420 === 0) { ut.Intro.supply(this.sim, 0); ut.Intro.supply(this.sim, 1); }
          for (const X of this.sim.k) X.gate = X.gateMax;
          return !0;
        });
        Object.assign(Z.cam, ut.Intro.pass(this.time, Z.w < Z.h));
        for (const X of ["x", "z", "dist", "yaw", "low"]) Z.cam["t" + X] = Z.cam[X];
        Z.frame(this.sim, this.steps.alpha, g);
        if (++this.shown === MEASURED) document.body.classList.add("live");
      },
    };
    G.prepare && setTimeout(G.prepare, 300),
      (S.start = R),
      (S.holding = holding),
      (S.next = v),
      (S.process=c),
      E(),
      Octant.frames($, { stopped: () => S.lost, idle: () => document.hidden });
  })((globalThis.WG = globalThis.WG || {}));;
