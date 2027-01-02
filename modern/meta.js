// Campaign records, the daily operation and the service record.
// Everything here stays on the device. No value identifies a player.
((game) => {
  'use strict';
  const DAY_MS = 864e5, TOP = 10;
  // The first campaigns on a device are easier, see TUNE.ROOKIE. Reaching day 6 ends
  // that early, and so does a best profit from before this record existed.
  const ROOKIE = Object.freeze({campaigns:4, days:6, best:2000});
  // Scenarios earned by total days survived across every campaign on this device.
  const UNLOCKS = Object.freeze([
    Object.freeze({id:'skeleton', days:4}),
    Object.freeze({id:'chest', days:12}),
    Object.freeze({id:'levy', days:30}),
    Object.freeze({id:'fog', days:60})
  ]);
  const pad = n => String(n).padStart(2, '0');
  // Calendar day in UTC, so every player gets the same daily operation.
  const dayKey = (now = Date.now()) => {
    const d = new Date(now);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  };
  const dayNumber = key => Math.round(Date.parse(key + 'T00:00:00Z') / DAY_MS);
  // FNV-1a over the date. Stable across browsers and releases.
  function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  const whole = (value, fallback = 0) => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback;

  function create(store, causes = game.CAUSES || []) {
    const locked = new Set(UNLOCKS.map(u => u.id));
    const career = () => {
      const c = store.get('career', null) || {};
      return {campaigns:whole(c.campaigns), days:whole(c.days), longest:whole(c.longest), reached:whole(c.reached),
        playDays:whole(c.playDays), lastDay:typeof c.lastDay === 'string' ? c.lastDay : ''};
    };
    const records = () => {
      const list = store.get('records', []);
      return Array.isArray(list) ? list.filter(r => r && Number.isFinite(r.profit) && Number.isFinite(r.days)).slice(0, TOP) : [];
    };
    const daily = () => {
      const d = store.get('daily', null) || {};
      return {day:typeof d.day === 'string' ? d.day : '', best:Number.isFinite(d.best) ? d.best : null,
        tries:whole(d.tries), streak:whole(d.streak), last:typeof d.last === 'string' ? d.last : ''};
    };
    const unlocked = (days = career().days) => UNLOCKS.filter(u => days >= u.days).map(u => u.id);
    const api = {
      UNLOCKS,
      career, records, unlocked,
      // Scenarios the random rotation may use. Anything not gated is always open.
      available(days) {
        const open = new Set(unlocked(days));
        return causes.filter(c => !locked.has(c.id) || open.has(c.id)).map(c => c.id);
      },
      nextUnlock(days = career().days) {
        const next = UNLOCKS.find(u => days < u.days);
        return next ? {id:next.id, days:next.days, left:next.days - days} : null;
      },
      today(now = Date.now()) {
        const key = dayKey(now), ids = causes.filter(c => !locked.has(c.id)).map(c => c.id);
        const h = hash('wgb-daily-' + key), state = daily();
        const current = state.day === key;
        // A streak survives until a full calendar day is missed.
        const alive = state.last && dayNumber(key) - dayNumber(state.last) <= 1;
        return {key, seed:h % 1e9, cause:ids.length ? ids[(h >>> 8) % ids.length] : undefined,
          best:current ? state.best : null, tries:current ? state.tries : 0, streak:alive ? state.streak : 0};
      },
      // Ask before begin() counts the new campaign.
      rookie(best = 0) {
        const c = career();
        return c.campaigns < ROOKIE.campaigns && Math.max(c.longest, c.reached) < ROOKIE.days && (c.campaigns > 0 || !(best >= ROOKIE.best));
      },
      // The furthest day started, kept even when the page closes before the campaign ends.
      reach(day) {
        const c = career();
        if (day > c.reached) store.set('career', {...c, reached:whole(day)});
      },
      // Count a campaign when it starts. Returns the counters the stats event may carry.
      begin(now = Date.now()) {
        const c = career(), key = dayKey(now);
        c.campaigns++;
        if (c.lastDay !== key) { c.playDays++; c.lastDay = key; }
        store.set('career', c);
        return {run:Math.min(c.campaigns, 999), playDays:Math.min(c.playDays, 999)};
      },
      // File a finished campaign. Returns its place in the table and anything it unlocked.
      finish(run, now = Date.now()) {
        const profit = Number.isFinite(run.profit) ? Math.round(run.profit) : 0, days = whole(run.days, 1);
        const c = career(), before = unlocked(c.days);
        const recordDays = days > c.longest;
        c.days += days;
        c.longest = Math.max(c.longest, days);
        store.set('career', c);
        const entry = {profit, days, cause:String(run.cause || ''), at:dayKey(now), daily:!!run.daily};
        const list = records();
        list.push(entry);
        list.sort((a, b) => b.profit - a.profit || b.days - a.days);
        const place = list.indexOf(entry) + 1;
        store.set('records', list.slice(0, TOP));
        let dailyBest = false, streak = 0;
        if (run.daily) {
          const key = dayKey(now), d = daily();
          const same = d.day === key;
          dailyBest = !same || d.best === null || profit > d.best;
          streak = d.last === key ? d.streak : d.last && dayNumber(key) - dayNumber(d.last) === 1 ? d.streak + 1 : 1;
          store.set('daily', {day:key, best:same && !dailyBest ? d.best : profit, tries:(same ? d.tries : 0) + 1, streak, last:key});
        }
        return {place:place <= TOP ? place : 0, recordDays, longest:c.longest, totalDays:c.days,
          unlocked:unlocked(c.days).filter(id => !before.includes(id)), next:api.nextUnlock(c.days), dailyBest, streak};
      }
    };
    return api;
  }
  game.Meta = {create, dayKey, hash, UNLOCKS};
})((globalThis.WG = globalThis.WG || {}));
