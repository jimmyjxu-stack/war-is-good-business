// Only the published game can submit stats. Explicit live checks are tagged separately.
((game) => {
  'use strict';
  const config = /*PLAY_STATS*/null;
  const isTest = location.hash === '#stats-test';
  const published = !!config &&
    location.origin === 'https://jimmyjxu-stack.github.io' &&
    /^\/war-is-good-business\/(index\.html)?$/.test(location.pathname);
  const privacySignal = !!navigator.globalPrivacyControl ||
    [navigator.doNotTrack, navigator.msDoNotTrack, globalThis.doNotTrack].some(v => v === '1' || v === 'yes' || v === 1);
  const enabledHere = published && !privacySignal && (!navigator.webdriver || isTest) &&
    !['seed','war','noanalytics'].some(k => new URLSearchParams(location.search).has(k)) &&
    typeof globalThis.crypto?.randomUUID === 'function';

  const storage = Octant.store('wgb.posthog.');
  const signals = new Map([
    ['dispatch','dispatch'], ['sale','delivery'], ['day','day'], ['dawn','dawn'],
    ['buy','upgrade'], ['retreat','recall'], ['brick','shutdown'],
    ['fall','hq'], ['broke','broke'], ['reduced','reduced']
  ]);
  const endings = new Map([['hq','hq_fell'], ['broke','credit_exhausted'], ['retire','retired']]);
  const studioActions = new Set(['open','tip','site','share_result','share_game','preview']);
  const pending = new Set();
  // Running totals for this browser, kept on the device. Only small whole numbers
  // leave it. A live check keeps its own totals so it never counts as a player.
  const TOTALS = isTest ? 'totals-test' : 'totals', SITTING_MS = 30 * 60e3;
  // No new analytics preferences or visitor IDs. Keep earlier denials in force.
  let allowed = enabledHere && storage.get('enabled', true) === true;
  let campaign = null, viewed = false;
  if (enabledHere || (published && privacySignal)) {
    storage.remove('visitor');
    storage.remove('remember');
    if (!allowed) storage.remove(TOTALS);
  }
  if (enabledHere) {
    addEventListener('storage', event => {
      // An older open tab can still withdraw permission. Never resume an
      // interrupted run or attach later milestones to a different campaign.
      if (event.key !== null && event.key !== 'wgb.posthog.enabled') return;
      if (event.key !== null && storage.get('enabled', false) === true) return;
      allowed = false;
      campaign = null;
      storage.remove(TOTALS);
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
  const whole = (value, top) => Number.isFinite(value) && value > 0 ? Math.min(Math.floor(value), top) : 0;
  const localDay = now => {
    const d = new Date(now);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  };
  // Read, change and save in one step, because another tab may have added to the
  // totals. Returns null when the browser keeps nothing, so that a private window
  // without storage does not report every campaign as someone's first.
  function addUp(change) {
    const now = Date.now(), saved = storage.get(TOTALS, null) || {};
    const totals = {runs:whole(saved.runs, 1e6), sitting:whole(saved.sitting, 1e6), days:whole(saved.days, 1e6),
      day:typeof saved.day === 'string' ? saved.day : '',
      ms:Number.isFinite(saved.ms) && saved.ms > 0 ? saved.ms : 0, seen:Number.isFinite(saved.seen) ? saved.seen : 0};
    // A long gap ends the sitting, whatever the first event after it is.
    if (Math.abs(now - totals.seen) >= SITTING_MS) totals.sitting = 0;
    change(totals, now);
    totals.seen = now;
    storage.set(TOTALS, totals);
    return storage.get(TOTALS, null)?.seen === now ? totals : null;
  }
  // Battle time in every campaign this browser has played, this one included.
  // The second number is where the stretch this campaign added begins. It moves up
  // when a campaign in another tab has added time, so no minute is reported twice.
  function playerMinutes() {
    const active = elapsed(performance.now()), added = Math.max(0, active - campaign.counted);
    const totals = addUp(t => {
      if (t.ms !== campaign.total) campaign.from = t.ms;
      campaign.total = t.ms += added;
      // Playing on after a long gap begins a sitting, so the next start is a restart.
      if (added) t.sitting ||= 1;
    });
    campaign.counted = active;
    return totals ? {player_minutes:whole(totals.ms / 60e3, 99999),
      player_minutes_from:whole(campaign.from / 60e3, 99999)} : {};
  }
  function countStart() {
    let newDay = false;
    const totals = addUp((t, now) => {
      const today = localDay(now);
      t.sitting++;
      t.runs++;
      if ((newDay = t.day !== today)) { t.days++; t.day = today; }
    });
    return totals ? {run_n:whole(totals.runs, 999), session_run:whole(totals.sitting, 999),
      play_days:whole(totals.days, 999), new_day:newDay} : {};
  }
  const repeating = new Set(['purchase','progress','pause','resume','hidden','pagehide']);
  function write(kind, day, extra = {}) {
    if (!repeating.has(kind)) {
      const key = kind === 'day' || kind === 'dawn' ? kind + day : kind;
      if (campaign.sent.has(key)) return;
      campaign.sent.add(key);
    }
    const {run_id,device} = campaign;
    const properties = {run_id,day,device,linked:false,
      active_seconds:kind === 'start' ? 0 : Math.round(elapsed(performance.now())) / 1000,
      game_seconds:Math.round(((day - 1) * game.TUNE.DAY + campaign.clock) * 1000) / 1000,
      ...playerMinutes(), ...extra};
    if (kind === 'dawn') properties.days_survived = day;
    if (endings.has(kind)) {
      properties.end_reason = endings.get(kind);
      properties.days_survived = day - 1;
      campaign = null;
    }
    void send(kind, run_id, properties).catch(() => {});
  }
  const sideName = side => side === 0 ? 'east' : side === 1 ? 'west' : undefined;
  game.stats = {
    available: enabledHere,
    get allowed() { return allowed; },
    start() {
      if (!allowed) return;
      try {
        const run_id = crypto.randomUUID();
        campaign = {sent:new Set(), run_id,
          day:1, clock:0, next:15, activeMs:0, counted:0, since:performance.now(),
          device:matchMedia('(pointer: coarse)').matches ? 'touch' : 'desktop'};
        write('start', 1, countStart());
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
    // The studio panel works with no campaign running, so like a page load each
    // action has its own random ID and is never tied to a campaign.
    studio(action) {
      if (!allowed || !studioActions.has(action)) return;
      void send('studio', crypto.randomUUID(), {action}).catch(() => {});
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
