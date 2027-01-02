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
  // The faces are embedded once, in window.art. The stylesheet borrows them here.
  const style = typeof document === 'undefined' ? null : document.documentElement?.style;
  for (const who of Object.keys(T.cast)) style?.setProperty?.('--cast-' + who, 'url(' + (globalThis.art || {})[T.cast[who].art] + ')');
  WG.Story = {banter, SCENES};
})((globalThis.WG = globalThis.WG || {}));
