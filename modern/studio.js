// Xu Design Studio panel, result sharing and the support link.
// Nothing here runs during a battle, changes play or asks for money after a loss.
((U) => {
  'use strict';
  const GAME = 'https://jimmyjxu-stack.github.io/war-is-good-business/';
  const SITE = 'https://xudesignstudio.com/';
  // Managed by studio-support in the asset library. Store builds strip everything between the markers.
  const slot = `<!--xu-support:start--><nav data-xu-support="1" aria-label="Support Xu Design Studio" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;padding:8px 0;max-width:100%;flex-basis:auto;position:static;font-family:inherit;line-height:1.35;text-transform:none;letter-spacing:normal"><span style="flex-basis:100%;font-size:13px;font-weight:500;text-align:center;color:inherit">Support Xu Design Studio</span><a href="https://ko-fi.com/xudesignstudio" target="_blank" rel="noopener noreferrer" aria-label="Tip on Ko-fi (opens in a new tab)" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px;padding:6px 12px;border:1px solid currentColor;border-radius:9px;color:inherit;text-decoration:underline;text-underline-offset:3px;font-size:14px;font-weight:600;white-space:normal;text-align:center;width:auto;max-width:100%">Tip on Ko-fi ↗</a></nav><!--xu-support:end-->`;
  const pitch = `<!--tip-copy:start--><h2 id="studioTitle">Support the studio</h2><p>I’m Jimmy. I make games in San Francisco. War Is Good Business is free to play, with no ads and no account.</p><p>If you enjoyed it, a tip on Ko-fi helps me make the next one. Tips don’t change prices, unlock cargo or affect your records.</p><!--tip-copy:end-->`;
  const shown = html => html.replace(/<!--.*?-->/g, '');
  const tips = shown(slot);
  const count = action => U.stats?.studio?.(action);
  const el = id => document.getElementById(id);

  // One square per day: who held the front at dusk. Long wars keep the last 20 days.
  function front(history, limit = 20) {
    const days = new Map();
    for (const point of history) days.set(point.day, point.lead);
    const marks = [...days.values()].map(lead => Math.abs(lead) < .08 ? '⬜' : lead > 0 ? '🟥' : '🟦');
    return (marks.length > limit ? '… ' : '') + marks.slice(-limit).join('');
  }
  // dailyKey is the date the daily operation started on. A run can end after midnight UTC.
  function result(g, dailyKey) {
    const day = dailyKey ? 'Daily operation ' + dailyKey : g.cause.name;
    return ['War Is Good Business · ' + day,
      g.day + (g.day === 1 ? ' day · ' : ' days · ') + U.fmt(g.profit) + ' profit · ' + U.rank(g.profit).name,
      front(g.history)].filter(Boolean).join('\n');
  }

  // The clipboard is refused in some embedded frames and old browsers. Try a plain copy before giving up.
  function plainCopy(text) {
    const box = document.createElement('textarea'), host = document.querySelector('dialog[open]') || document.body;
    box.value = text;
    box.readOnly = true;
    box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    host.append(box);
    box.select();
    try { return document.execCommand('copy'); } catch { return false; } finally { box.remove(); }
  }
  // Resolves to shared, copied, cancelled or failed.
  async function send(text) {
    const message = text + '\n' + GAME;
    if (U.touch && navigator.share) {
      try { await navigator.share({text:message}); return 'shared'; }
      catch (error) { if (error?.name === 'AbortError') return 'cancelled'; }
    }
    try { await navigator.clipboard.writeText(message); return 'copied'; }
    catch { return plainCopy(message) ? 'copied' : 'failed'; }
  }
  async function share(button, text, action) {
    const label = button?.querySelector('span');
    if (!label || button.dataset.busy) return;
    const original = label.textContent;
    button.dataset.busy = '1';
    const outcome = await send(text);
    if (outcome === 'shared' || outcome === 'copied') count(action);
    const note = {copied:'Copied', failed:'Could not copy'}[outcome];
    if (note) {
      button.style.minWidth = button.offsetWidth + 'px';
      label.textContent = note;
      await new Promise(resolve => setTimeout(resolve, 1800));
      label.textContent = original;
      button.style.minWidth = '';
    }
    delete button.dataset.busy;
  }

  function open() {
    const sheet = el('studio');
    if (sheet.open) return;
    const close = '<button class="x" data-close aria-label="Close">' + icon('close') + '</button>';
    sheet.innerHTML = close + '<div class="eyebrow"><span class="emblem">' + window.emblem + '</span>Xu Design Studio</div>' +
      (tips ? shown(pitch) + tips
        : '<h2 id="studioTitle">From the studio</h2>' +
        '<p>I’m Jimmy. I make games in San Francisco. Thanks for playing War Is Good Business.</p>') +
      '<div class="studioMore"><button class="secondary" data-share><span aria-live="polite">Share the game</span></button>' +
      '<a class="secondary" data-site href="' + SITE + '" target="_blank" rel="noopener noreferrer" aria-label="More games by the studio (opens in a new tab)">More games ↗</a></div>';
    for (const node of sheet.querySelectorAll('[data-close]')) node.onclick = () => sheet.close();
    for (const link of sheet.querySelectorAll('[data-xu-support] a')) link.addEventListener('click', () => count('tip'));
    sheet.querySelector('[data-site]').addEventListener('click', () => count('site'));
    sheet.querySelector('[data-share]').onclick = event =>
      share(event.currentTarget, 'War Is Good Business\nSupply both armies. If either side wins, you’re out of business.', 'share_game');
    sheet.showModal();
    sheet.scrollTop = 0;
    count('open');
  }
  U.studio = {open, share, result, front, title:tips ? 'Support' : 'Studio'};
})((globalThis.WG = globalThis.WG || {}));
