// The three characters talk on the title screen, so the story is told before
// the first tap and never holds up play. Lines live in rift-text.js.
((WG) => {
  'use strict';
  const T = WG.RIFT_TEXT, SCENES = [
    T.opening,
    [['human', 'One dragon-proof hat, please.'], ['till', 'That’ll be 62 credits.'], ['mystic', 'And one hat-proof dragon.'], ['till', 'I love this job.']],
    [['mystic', 'I shall pay you from my sock.'], ['till', 'Clean sock?'], ['mystic', 'It is a very old sock.']],
    [['human', 'You sell to him too?'], ['till', 'I sell to everyone. Equally.'], ['human', 'Outrageous. Is there a discount?']]
  ];
  const READ = 1500, LETTER = 42;
  let timer = 0;
  function banter(box) {
    clearTimeout(timer);
    if (!box) return;
    let scene = 0, at = 0;
    const show = () => {
      if (!box.isConnected) return;
      const [who, text] = SCENES[scene][at], cast = T.cast[who];
      box.innerHTML = '';
      const bubble = document.createElement('p'), name = document.createElement('b');
      bubble.className = 'bubble ' + who;
      name.textContent = cast.name;
      bubble.append(name, text);
      box.append(bubble);
      at++;
      let wait = READ + text.length * LETTER;
      if (at === SCENES[scene].length) { at = 0; scene = (scene + 1) % SCENES.length; wait += 2600; }
      timer = setTimeout(show, wait);
    };
    timer = setTimeout(show, 700);
  }
  // The first part of the field manual: what happened, who is who, and how to play the war.
  const page = () => '<section class="story"><h3>' + T.mode.name + '</h3>' + T.about.map(p => '<p>' + p + '</p>').join('') +
    '<ul class="cast">' + ['till', 'mystic', 'human'].map(id => '<li class="' + id + '"><i></i><span><b>' + T.cast[id].name + '</b><small>' + T.cast[id].role + '</small>' + T.cast[id].bio + '</span></li>').join('') + '</ul>' +
    '<h3>Running the shop</h3><p>' + T.sides[0].name + ' buy from the left stall and pay gold. ' + T.sides[1].name + ' buy from the right stall and pay credits. Tap a tile to send a truck. An order at the top of a stall pays much better, and it goes stale if you wait.</p>' +
    '<p>Spend the money on research to sell stranger things. Swap gold and credits when the rate is good. If one side is about to lose, call a ceasefire. It is cheaper than a new tower.</p>' +
    (WG.touch ? '' : '<div class="shortcuts">' + [['1 2 3 4', 'Sell to the ' + T.sides[0].name], ['7 8 9 0', 'Sell to the ' + T.sides[1].name], ['L', 'Research'], ['X', 'Swap gold and credits'], ['F', 'Ceasefire'], ['P / Esc', 'Pause or resume']].map(([key, words]) => '<div><kbd>' + key + '</kbd><span>' + words + '</span></div>').join('') + '</div>') + '</section>';
  // The faces are embedded once, in window.art. The stylesheet borrows them here.
  const style = typeof document === 'undefined' ? null : document.documentElement?.style;
  for (const who of Object.keys(T.cast)) style?.setProperty?.('--cast-' + who, 'url(' + (globalThis.art || {})[T.cast[who].art] + ')');
  WG.Story = {banter, page, SCENES};
})((globalThis.WG = globalThis.WG || {}));
