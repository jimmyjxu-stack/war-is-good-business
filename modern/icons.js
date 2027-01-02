(() => {
  const icons = {
    outage:'<path d="M4 6H2v12h2m16-12h2v12h-2M13 2l-7 11h5l-1 9 8-12h-6z"/>',
    rage:'<circle cx="12" cy="12" r="10"/><path d="M6 8l4 2m8-2-4 2M9 17q3-4 6 0M9 11v1m6-1v1"/>',
    nuclear:'<circle cx="12" cy="12" r="2"/><path d="M8 12H2a10 10 0 0 1 5-8.66l3 5.2A4 4 0 0 0 8 12zm8 0h6a10 10 0 0 0-5-8.66l-3 5.2A4 4 0 0 1 16 12zm-6 3.46-3 5.2a10 10 0 0 0 10 0l-3-5.2a4 4 0 0 1-4 0z" fill="currentColor" stroke="none"/>',
    pulse:'<path d="M2 12h5l3-7 4 14 3-7h5M4 7a9 9 0 0 1 16 0M4 17a9 9 0 0 0 16 0"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    motor:'<path d="M18 6a9 9 0 1 0 3 9h-5a5 5 0 1 1-4-8h10V3H12"/><path d="m8 12 4-3 4 3v4l-4 2-4-2z" fill="currentColor" fill-opacity=".24"/><circle cx="12" cy="13.5" r=".74"/>',
    depotTruck:'<path d="m1 8 1-3h11v11H1zm12 1h6l3 4v3h-9M4 7v5m3-5v5m3-5v5m5-1h4"/><circle cx="5" cy="17.5" r="2"/><circle cx="10" cy="17.5" r="2"/><circle cx="18" cy="17.5" r="2"/>',
    pallet:'<path d="M2 21h20M3 10h8v8H3zm10 0h8v8h-8zM8 2h8v8H8zM7 10v3m10-3v3M12 2v3M5 21v-2m14 2v-2"/>',
    accord:'<path d="M2 9 5 5l4 2-4 9-4-2zm20 0-4-4-3 2 4 9 4-2zM9 7l6 .3M5 15l7 5 6-5-6-5-3 2-1-2m1 5 3 2m0-4 3 2"/>',
    vault:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M5 20v2m14-2v2M19 8v8M2 8h2m-2 7h2M10 9v6m-3-3h6"/><circle cx="10" cy="12" r="5"/>',
    rack:'<path d="M2 3v18M22 3v18M2 10h20M2 19h20M5 10V4h6v6m3 0V4h5v6M5 19v-6h14v6m-7-6v6"/>',
    bunker:'<path d="M2 19h20l-2-9-3-3H7l-3 3zm3-8h14m-11 3h8m-4-7V2l5 2-5 1"/>',
    handset:'<rect x="6" y="7" width="12" height="15" rx="2"/><path d="M8 7V1m6 6V4m-5 7h6m-6 3h6m-6 4h1m4 0h1M2 4q-2 3 0 6m19-6q2 3 0 6"/>',
    balance:'<path d="M2 18h20M4 14l5-5 4 3 7-8m-5 0h5v5"/>',
    casualty:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>',
    advance:'<path d="M3 12h18m-7-7 7 7-7 7M3 5v14"/>',
    brand:
      '<g fill="currentColor" stroke="none"><path d="M2 4h40l-6 8H13L8 24 0 18zM15 16h16l-5 8h-9l-6 15-6-9z"/><path d="M22 27h9L17 40z"/></g>',
    // Two heraldic flags. Their different silhouettes survive color loss.
    eastFlag:'<g stroke="none"><path fill="#bb3029" d="M0 0h72v48H0z"/><path fill="#eb4d34" d="M0 0h72L36 31Z"/>'+
      '<path fill="#ffcc69" d="m36 4 3 10 8-7-3 10 11-2-8 7 10 3-13 2H28l-13-2 10-3-8-7 11 2-3-10 8 7Z"/>'+
      '<circle cx="36" cy="24" r="10" fill="#fff1bc"/><path fill="#351d21" d="M0 19 20 30 28 23 36 30 42 24 51 31 72 17V48H0Z"/>'+
      '<path fill="#f9c664" d="M0 23 36 37 72 23V28L36 43 0 28Z"/></g>',
    westFlag:'<g stroke="none"><path fill="#142f55" d="M0 0h72v48H0z"/><path fill="#428dcf" d="M0 8h72v32H0z"/>'+
      '<path fill="#d9f1ff" d="M0 14h72v5H0zm0 15h72v5H0z"/><path fill="#16355e" d="M0 20h72v8H0zM36 0l24 24-24 24-24-24Z"/>'+
      '<path fill="#73c4ff" d="m23 11 13 7 13-7-7 13 7 13-13-7-13 7 7-13Z"/>'+
      '<path fill="#fff" d="m36 2 5 16 16 6-16 6-5 16-5-16-16-6 16-6Z"/><path fill="#1c487b" d="m36 19 4 5-4 5-4-5Z"/></g>',
    plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
    cash: '<path d="M3.5 16H2V5h17v1.5M5 9h17v11H5z"/><circle cx="13.5" cy="14.5" r="2.8"/><path d="M7 14.5h.35m12.3 0H20"/>',
    tap:'<path fill="currentColor" stroke="none" d="M9 11V3.5a1.5 1.5 0 0 1 3 0V10l5.6 1.1a2 2 0 0 1 1.6 2.3L18 20a2 2 0 0 1-2 1.7h-5a2 2 0 0 1-1.6-.8l-4.8-6.3a1.4 1.4 0 0 1 2.1-1.8L9 14.7z"/>',
    truck:'<g fill="currentColor" stroke="none"><path d="M1 3 4 1h16l2 2v11H1zM0 15h22v3H0z"/>'+
      '<path fill-rule="evenodd" d="M23 5h8l4 7 4 1v5H23zm2 2v5h7l-3-5Z"/>'+
      '<path fill="#161e20" opacity=".5" d="M5 4h2v9H5zm6 0h2v9h-2zm6 0h2v9h-2z"/>'+
      '<g stroke="#151e1d" stroke-width="1.6"><circle cx="6" cy="18" r="4.5"/><circle cx="16" cy="18" r="4.5"/><circle cx="31" cy="18" r="4.5"/></g></g>',
    timer:
      '<circle cx="12" cy="14" r="8.3"/><path d="M9 1.8h6M12 2v3M18.5 7.8l2-2M12 14V9.3m0 4.7 3 1.6"/>',
    sun: '<circle cx="12" cy="12" r="4.9"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.2 2.2m11.2 11.2 2.2 2.2M4.2 19.8l2.2-2.2M17.6 6.4l2.2-2.2"/>',
    moon: '<path d="M20.8 14.1A9 9 0 0 1 10 3.3 9 9 0 1 0 20.8 14.1Z"/><path d="M17 3v5m-2.5-2.5h5"/>',
    pause: '<path d="M5 4h5v16H5zm9 0h5v16h-5z" stroke="none" fill="currentColor"/>',
    play: '<path fill="currentColor" stroke="none" d="M6 3v18l15-9z"/>',
    sound: '<path d="M2 9h4l5-4v14l-5-4H2zM15 8a5.9 5.9 0 0 1 0 8m3-11a9.9 9.9 0 0 1 0 14"/>',
    mute: '<path d="M2 9h4l5-4v14l-5-4H2zM16 9l6 6m0-6-6 6"/>',
    help: '<circle cx="12" cy="12" r="9.3"/><path d="M9.4 9a2.7 2.7 0 1 1 4 2.4c-1 .6-1.4 1.1-1.4 2.2m0 3h.01"/>',
    full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
    box: '<path d="M2.8 7 12 2l9.2 5v10L12 22l-9.2-5zM3 7l9 5 9-5M12 12v10M7.5 4.6l9 5v4"/>',
    target:
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.8"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
    recall:'<path stroke="none" fill="currentColor" d="M1 12 10 4v5h2c8 0 11 6 11 13-2.8-4.7-6.5-7-11-7h-2v5Z"/>'+
      '<path stroke-width="2" d="M15 2q5 .7 7 6m-7-2q1.9.2 3 2.5"/>',
    upgrade:
      '<path fill="currentColor" stroke="none" d="M2 8.3 12 2l10 6.3v5L12 7 2 13.3zm0 8L12 10l10 6.3v5L12 15 2 21.3z"/>',
    radio: '<path d="M2 10v4m4-7v10m4-14v18m4-14v10m4-9v8m4-6v4"/>',
    check: '<path d="m4 12 5 5L20 6" stroke-width="3"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    speed:
      '<path d="M3 19a10 10 0 1 1 18 0H3zm9-5 5-6M5 12h1m12 0h1M12 6v1"/><circle cx="12" cy="14" r="1.5"/>',
    shield: '<path d="M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM12 7v9M8 11.5h8"/>',
    warning: '<path d="M12 2 1.5 21h21zM12 8.5v5.2m0 3.1v.1"/>',
    reset: '<path d="M3 4v6h6M3.4 9.6A9 9 0 1 1 4 16"/>',
    arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
    heart: '<path d="M12 21C6 16.5 2 13 2 8.5A5.2 5.2 0 0 1 12 6.3 5.2 5.2 0 0 1 22 8.5C22 13 18 16.5 12 21z"/>',
    star: '<path d="m12 2 3 6.3 7 1.2-5 5 1 7-6-3.3-6 3.3 1-7-5-5L9 8.3z"/>',
  };
  window.icon = (name) =>
    '<svg aria-hidden="true" viewBox="0 0 ' +
    (name==='truck'?'40 24':name.endsWith('Flag')?'72 48':name==='brand'?'42 42':'24 24') +
    '" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name] +
    '</svg>';
  document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = window.icon(e.dataset.icon)));
})();
