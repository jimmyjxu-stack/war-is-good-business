(() => {
  const icons = {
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
    sunrise:'<g fill="currentColor" stroke="none"><path d="m12 0 1 4h-2zm-6 2 3.4 3-2 1zM1 6l5 1-1 2zm17-4-1.4 4-2-1zm5 4-4 3-1-2zM6 12a6 6 0 0 1 12 0zM0 10l5 1v1H0zm19 1 5-1v2h-5zM1 14h22l-3 3H4zm5 5h12l-6 5z"/></g>',
    compass:'<g stroke="none" fill="currentColor"><path d="M12 0 9.2 9.2 0 12l9.2 2.8L12 24l2.8-9.2L24 12l-9.2-2.8ZM12 8l4 4-4 4-4-4Z" fill-rule="evenodd"/><path d="m3 3 5 2-1 3-2-1zm18 0-2 4-2 1-1-3zM3 21l2-5 3 1-1 2zm18 0-4-2-1-2 3-1z"/></g>',
    plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
    cash: '<path d="M3.5 16H2V5h17v1.5M5 9h17v11H5z"/><circle cx="13.5" cy="14.5" r="2.8"/><path d="M7 14.5h.35m12.3 0H20"/>',
    truck:
      '<path d="M2 17H1V5h12v12H8m5-9h5l4.6 5v4H21m-5 0h-3m3-9v5h6"/><circle cx="5" cy="17.5" r="2.5"/><circle cx="18.5" cy="17.5" r="2.5"/>',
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
    route:
      '<path d="M4 19v-6a3 3 0 0 1 3-3h13M15.5 5.5 20 10l-4.5 4.5M10 10V7a3 3 0 0 1 3-3h1"/><circle cx="4" cy="19.3" r="2"/>',
    upgrade:
      '<path fill="currentColor" stroke="none" d="M2 8.3 12 2l10 6.3v5L12 7 2 13.3zm0 8L12 10l10 6.3v5L12 15 2 21.3z"/>',
    chevrons: '<path stroke-width="3" d="m2 5 7 7-7 7m10-14 7 7-7 7"/>',
    radio: '<path d="M2 10v4m4-7v10m4-14v18m4-14v10m4-9v8m4-6v4"/>',
    check: '<path d="m4 12 5 5L20 6" stroke-width="3"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    speed:
      '<path d="M3 19a10 10 0 1 1 18 0H3zm9-5 5-6M5 12h1m12 0h1M12 6v1"/><circle cx="12" cy="14" r="1.5"/>',
    shield: '<path d="M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM12 7v9M8 11.5h8"/>',
    warning: '<path d="M12 2 1.5 21h21zM12 8.5v5.2m0 3.1v.1"/>',
    reset: '<path d="M3 4v6h6M3.4 9.6A9 9 0 1 1 4 16"/>',
    arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
    star: '<path d="m12 2 3 6.3 7 1.2-5 5 1 7-6-3.3-6 3.3 1-7-5-5L9 8.3z"/>',
  };
  window.icon = (name) =>
    '<svg aria-hidden="true" viewBox="0 0 ' +
    (name === 'brand' ? '42 42' : '24 24') +
    '" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name] +
    '</svg>';
  document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = window.icon(e.dataset.icon)));
})();
