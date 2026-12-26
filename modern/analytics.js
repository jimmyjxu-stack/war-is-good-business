// Campaign milestones only. The offline build, previews and automated runs stay silent.
((game) => {
  'use strict';
  const config = /*PLAY_STATS*/null;
  const enabledHere = !!config &&
    location.origin === 'https://jimmyjxu-stack.github.io' &&
    /^\/war-is-good-business\/(index\.html)?$/.test(location.pathname) &&
    !navigator.webdriver && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1' &&
    !['seed','war','noanalytics'].some(k => new URLSearchParams(location.search).has(k)) &&
    typeof globalThis.crypto?.randomUUID === 'function';
  const storage = Octant.store('wgb.posthog.');
  const lifetime = 30 * 86400000;
  const signals = new Map([
    ['dispatch','dispatch'], ['sale','delivery'], ['day','day'], ['dawn','dawn'],
    ['buy','upgrade'], ['retreat','recall'], ['brick','shutdown'],
    ['fall','hq'], ['broke','broke'], ['home','retire'], ['reduced','reduced']
  ]);
  let allowed = enabledHere && storage.get('enabled', false) === true;
  let visitor, campaign;
  const pending = new Set();

  function setAllowed(on) {
    allowed = enabledHere && on;
    storage.set('enabled', allowed);
    if (!allowed) {
      visitor = campaign = null;
      storage.remove('visitor');
      for (const request of pending) request.abort();
      pending.clear();
    }
  }
  if (enabledHere) addEventListener('storage', event => {
    if (event.key === 'wgb.posthog.enabled' || event.key === null) {
      allowed = storage.get('enabled', false) === true;
      if (!allowed) {
        visitor = campaign = null;
        for (const request of pending) request.abort();
      }
      const box = document.getElementById('shareStats');
      if (box) box.checked = allowed;
    }
  });

  // A narrow Capture v1 client. No session replay, page capture, person profiles or cookies.
  async function send({player_id,kind,run_id,day,build,device}) {
    const timestamp = new Date().toISOString();
    const requestID = crypto.randomUUID(), uuid = crypto.randomUUID();
    const body = JSON.stringify({created_at:timestamp, batch:[{
      event:'wgb_' + kind, uuid, distinct_id:player_id, timestamp,
      options:{process_person_profile:false},
      properties:{run_id,day,build,device,$geoip_disable:true,$ip:null}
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
  function write(kind, day) {
    const key = kind === 'day' || kind === 'dawn' ? kind + day : kind;
    if (campaign.sent.has(key)) return;
    campaign.sent.add(key);
    void send({...campaign.base,kind,day}).catch(() => {});
    if (kind === 'hq' || kind === 'broke' || kind === 'retire') campaign = null;
  }
  game.stats = {
    available: enabledHere,
    get allowed() { return allowed; },
    setAllowed,
    start() {
      if (!allowed) return;
      try {
        const now = Date.now();
        visitor = storage.get('visitor', visitor);
        if (!visitor || !(visitor.until > now && visitor.until <= now + lifetime) ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(visitor.id)) {
          visitor = {id:crypto.randomUUID(), until:now + lifetime};
          storage.set('visitor', visitor);
        }
        campaign = {sent:new Set(), base:{
          run_id:crypto.randomUUID(), player_id:visitor.id, build:config.build,
          device:matchMedia('(pointer: coarse)').matches ? 'touch' : 'desktop'
        }};
        write('start', 1);
      } catch { campaign = null; }
    },
    event(type, day) {
      if (!campaign) return;
      const kind = signals.get(type);
      if (kind && !(kind === 'day' && day === 1)) write(kind, day);
    }
  };
})(WG);
