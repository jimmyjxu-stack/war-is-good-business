// Only the published game can submit stats. Explicit live checks are tagged separately.
((game) => {
  'use strict';
  const config = /*PLAY_STATS*/null;
  const isTest = location.hash === '#stats-test';
  const enabledHere = !!config &&
    location.origin === 'https://jimmyjxu-stack.github.io' &&
    /^\/war-is-good-business\/(index\.html)?$/.test(location.pathname) &&
    (!navigator.webdriver || isTest) && !navigator.globalPrivacyControl &&
    ![navigator.doNotTrack, navigator.msDoNotTrack, globalThis.doNotTrack].some(v => v === '1' || v === 'yes' || v === 1) &&
    !['seed','war','noanalytics'].some(k => new URLSearchParams(location.search).has(k)) &&
    typeof globalThis.crypto?.randomUUID === 'function';

  const storage = Octant.store('wgb.posthog.');
  const signals = new Map([
    ['dispatch','dispatch'], ['sale','delivery'], ['day','day'], ['dawn','dawn'],
    ['buy','upgrade'], ['retreat','recall'], ['brick','shutdown'],
    ['fall','hq'], ['broke','broke'], ['reduced','reduced']
  ]);
  const endings = new Map([['hq','hq_fell'], ['broke','credit_exhausted'], ['retire','retired']]);
  const pending = new Set();
  // No new analytics preferences or visitor IDs. Keep earlier denials in force.
  let allowed = enabledHere && storage.get('enabled', true) === true;
  let campaign = null, viewed = false;
  if (enabledHere) {
    storage.remove('visitor');
    storage.remove('remember');
    addEventListener('storage', event => {
      // An older open tab can still withdraw permission. Never resume an
      // interrupted run or attach later milestones to a different campaign.
      if (event.key !== null && event.key !== 'wgb.posthog.enabled') return;
      if (event.key !== null && storage.get('enabled', false) === true) return;
      allowed = false;
      campaign = null;
      for (const request of pending) request.abort();
      pending.clear();
    });
  }

  // A narrow Capture v1 client. Never forward a raw game event, URL or referrer.
  async function send(kind, id, properties) {
    const timestamp = new Date().toISOString(), build = config.build;
    const requestID = crypto.randomUUID(), uuid = crypto.randomUUID();
    const body = JSON.stringify({created_at:timestamp, batch:[{
      event:'wgb_' + kind, uuid, distinct_id:id, timestamp,
      options:{process_person_profile:false},
      properties:{build,is_test:isTest,...properties,$geoip_disable:true,$ip:null}
    }]});
    const request = new AbortController();
    pending.add(request);
    const timeout = setTimeout(() => request.abort(), 8000);
    try {
      // Keep both identifiers unchanged on a retry. Never cache plays for later upload.
      for (let attempt = 1; attempt <= 2 && allowed && !request.signal.aborted; attempt++) {
        let wait = 500 + Math.random() * 250;
        try {
          const response = await fetch('https://' + config.region + '.i.posthog.com/i/v1/analytics/events', {
            method:'POST', body, credentials:'omit', referrerPolicy:'no-referrer',
            keepalive:true, redirect:'error', signal:request.signal,
            headers:{
              Authorization:'Bearer ' + config.token, 'Content-Type':'application/json',
              'PostHog-Sdk-Info':'wgb/' + build, 'PostHog-Request-Id':requestID,
              'PostHog-Attempt':String(attempt), 'PostHog-Request-Timestamp':new Date().toISOString()
            }
          });
          if (response.ok) {
            const result = (await response.json()).results?.[uuid]?.result;
            if (result !== 'retry') return;
          } else if (![404,408,429,500,502,503,504].includes(response.status)) return;
          const retry = response.headers.get('Retry-After');
          if (retry) wait = Math.max(wait, /^\d+$/.test(retry) ? Number(retry)*1000 : Date.parse(retry)-Date.now());
        } catch { /* A blocked or offline request cannot interrupt play. */ }
        if (attempt === 2 || request.signal.aborted || !(wait < 8000)) break;
        await new Promise(resolve => setTimeout(resolve, wait));
      }
    } finally {
      clearTimeout(timeout);
      pending.delete(request);
    }
  }

  // One visible page load, independent of campaigns and restarts.
  function pageview() {
    if (!allowed || viewed || document.hidden || document.prerendering) return;
    try {
      viewed = true;
      void send('pageview', crypto.randomUUID(), {}).catch(() => {});
    } catch { /* Analytics must never prevent the game from loading. */ }
  }
  if (enabledHere) {
    addEventListener('visibilitychange', pageview);
    addEventListener('prerenderingchange', pageview);
    pageview();
  }

  // The simulation clock can run slowly on a busy device. Track foreground
  // battle time separately, stopping the monotonic timer during pauses and shops.
  function elapsed(now) {
    return campaign.activeMs + (campaign.since === null ? 0 : now - campaign.since);
  }
  function freeze() {
    campaign.activeMs = elapsed(performance.now());
    campaign.since = null;
  }
  const repeating = new Set(['research','goal','collapse','purchase','progress','pause','resume','hidden','pagehide']);
  function write(kind, day, extra = {}) {
    if (!repeating.has(kind)) {
      const key = kind === 'day' || kind === 'dawn' || kind === 'round' ? kind + day : kind;
      if (campaign.sent.has(key)) return;
      campaign.sent.add(key);
    }
    const {run_id,device,mode} = campaign;
    // In Rift War a day is one round. Every event of such a run carries its mode.
    const properties = {run_id,day,device,linked:false,...(mode ? {mode} : {}),
      active_seconds:kind === 'start' ? 0 : Math.round(elapsed(performance.now())) / 1000,
      game_seconds:Math.round(((day - 1) * (mode ? game.RIFT.TUNING.ROUND : game.TUNE.DAY) + campaign.clock) * 1000) / 1000,
      ...extra};
    if (kind === 'dawn') properties.days_survived = day;
    if (endings.has(kind)) {
      properties.end_reason = endings.get(kind);
      properties.days_survived = day - 1;
      campaign = null;
    }
    void send(kind, run_id, properties).catch(() => {});
  }
  // Rift War reports the first truck, rounds, research, goals, collapses and the first trade.
  function duel(type, day, info) {
    if (type === 'round') write('round', day);
    else if (type === 'dispatch') write('dispatch', day);
    else if (type === 'research' && game.RIFT.byId[info.id]) write('research', day, {item:info.id});
    else if (type === 'goal' && game.RIFT.GOALS.some(g => g.id === info.id)) write('goal', day, {item:info.id});
    else if (type === 'fall') write('collapse', day, {side:game.RIFT.SIDES[info.side]?.id});
    else if (type === 'trade') write('trade', day);
  }
  const sideName = side => side === 0 ? 'east' : side === 1 ? 'west' : undefined;
  game.stats = {
    available: enabledHere,
    get allowed() { return allowed; },
    // Counters come from the local service record. They are small whole numbers
    // and a scenario name, never an identifier.
    start(info = {}) {
      if (!allowed) return;
      try {
        const run_id = crypto.randomUUID();
        const count = n => Number.isInteger(n) && n > 0 ? Math.min(n, 999) : undefined;
        const extra = {run_n:count(info.run_n), play_days:count(info.play_days), daily:info.daily === true ? true : undefined,
          scenario:game.CAUSES?.some(c => c.id === info.scenario) ? info.scenario : undefined};
        const duel = info.mode === 'duel', day = duel && count(info.round) || 1;
        if (duel) extra.resumed = info.resumed === true;
        campaign = {sent:new Set(), run_id, mode:duel ? 'duel' : undefined,
          day, clock:0, next:15, activeMs:0, since:performance.now(),
          device:matchMedia('(pointer: coarse)').matches ? 'touch' : 'desktop'};
        write('start', day, extra);
      } catch { campaign = null; }
    },
    progress(day, clock) {
      if (!campaign || campaign.since === null || day !== campaign.day) return;
      campaign.clock = clock;
      // The final step lands at exactly DAY. Sample it before handling dawn.
      if (clock + 1e-7 >= campaign.next) {
        write('progress', day, {checkpoint_seconds:campaign.next});
        campaign.next += 15;
      }
    },
    pause(reason) {
      if (!campaign || campaign.since === null) return;
      freeze();
      const source = ['hidden','manual','pagehide','context_lost'].includes(reason) ? reason : 'player';
      write('pause', campaign.day, {reason:source});
    },
    resume() {
      if (!campaign || campaign.since !== null || document.hidden || campaign.inShop) return;
      campaign.since = performance.now();
      write('resume', campaign.day);
    },
    hidden() {
      if (campaign) write('hidden', campaign.day);
    },
    pagehide(persisted) {
      if (!campaign) return;
      freeze();
      write('pagehide', campaign.day, {persisted:!!persisted});
      // A cached page can be restored with its paused campaign intact.
      if (!persisted) campaign = null;
    },
    // Only the confirmed pause-menu action may retire a run. A truck also
    // emits "home" on return or repair and must never terminate analytics.
    retire() {
      if (campaign) write('retire', campaign.day);
    },
    event(type, day, info = {}) {
      if (!campaign || !Number.isInteger(day) || day < 1) return;
      // A purchased operation can execute before the new day's "day" event.
      if (day > campaign.day) {
        campaign.day = day;
        campaign.clock = 0;
        campaign.next = 15;
        campaign.inShop = false;
        campaign.since = performance.now();
      }
      if (campaign.mode) return duel(type, day, info);
      if (type === 'dawn' && !campaign.inShop) {
        freeze();
        campaign.inShop = true;
      }
      if (type === 'buy' && game.UPGRADES.some(item => item.id === info.id)) {
        write('purchase', day, {category:'upgrade',item:info.id});
      } else if (type === 'baseSale' && game.DEFENSES.some(item => item.id === info.kind)) {
        write('purchase', day, {category:info.restock ? 'refill' : 'defense',item:info.kind,side:sideName(info.side)});
      } else if (type === 'operation' && ['nuke','emp'].includes(info.kind)) {
        write('purchase', day, {category:'operation',item:info.kind});
      }
      const kind = signals.get(type);
      if (kind && !(kind === 'day' && day === 1)) write(kind, day, kind === 'hq' ? {side:sideName(info.side)} : {});
    }
  };
})(WG);
