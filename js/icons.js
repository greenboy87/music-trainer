/* Icon-Satz wie im School-Tool: schlanke Strich-Symbole (24×24), die die
   Textfarbe übernehmen.

   Verwendung im HTML:  <button data-icon="play">Start</button>
   Verwendung im JS:    el.innerHTML = Icons.raw('star') + 'Text';          */
const Icons = {
  set: {
    ear:       '<path d="M6 8.5a6 6 0 1 1 12 0c0 3-2 4.2-3 5.5-.9 1.2-.8 2.4-1.3 3.6A3.2 3.2 0 0 1 8 16.5"/><path d="M9.5 9a2.5 2.5 0 1 1 4.3 1.8c-.7.7-1.3 1.2-1.3 2.2"/>',
    music:     '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    play:      '<path d="M6 3.5 20 12 6 20.5z"/>',
    check:     '<path d="M20 6 9 17l-5-5"/>',
    schloss:   '<rect x="4.5" y="11" width="15" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    x:         '<path d="M18 6 6 18M6 6l12 12"/>',
    timer:     '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/>',
    target:    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    volume:    '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a10 10 0 0 1 0 13"/>',
    reset:     '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    back:      '<path d="m15 18-6-6 6-6"/>',
    next:      '<path d="m9 18 6-6-6-6"/>',
    star:      '<path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z"/>',
    trophy:    '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    piano:     '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M8 20v-6M12 20v-6M16 20v-6"/><path d="M6.5 4v10h3V4M14.5 4v10h3V4" fill="currentColor" stroke="none" opacity=".8"/>',
    drum:      '<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8"/><path d="m4 3 6 5M20 3l-6 5"/>',
    wave:      '<path d="M2 12h2l2-6 3 12 3-15 3 15 3-12 2 6h2"/>',
    stairs:    '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
    sun:       '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon:      '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    user:      '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    sparkles:  '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="m18.5 15 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    pen:       '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    qr:        '<rect x="3.5" y="3.5" width="6" height="6" rx="1"/><rect x="14.5" y="3.5" width="6" height="6" rx="1"/><rect x="3.5" y="14.5" width="6" height="6" rx="1"/><path d="M14.5 14.5h2.5v2.5h-2.5zM20.5 14.5v.01M14.5 20.5h.01M18 20.5h2.5V18"/>',
    auge:      '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    augeZu:    '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    raster:    '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/><rect x="9" y="9" width="6" height="6" fill="currentColor" stroke="none"/>',
    drucker:   '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    liste:     '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
    regler:    '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    expand:    '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    tastenLicht: '<path d="M12 1.8a4.3 4.3 0 0 0-2.6 7.7c.5.4.8 1 .8 1.6h3.6c0-.6.3-1.2.8-1.6A4.3 4.3 0 0 0 12 1.8z"/><path d="M10.4 12.9h3.2"/><rect x="2.5" y="15" width="19" height="7.5" rx="1.2"/><path d="M7.2 22.5v-2.6M12 22.5v-2.6M16.8 22.5v-2.6"/><path d="M5.8 15v4.9h2.8V15M15.4 15v4.9h2.8V15" fill="currentColor" stroke="none" opacity=".8"/>',
    tastenName: '<rect x="4.5" y="1.8" width="15" height="20.4" rx="1.8"/><text x="12" y="19" text-anchor="middle" font-size="10" font-weight="800" font-family="system-ui, sans-serif" fill="currentColor" stroke="none">C</text>',
    metronom:  '<path d="M9.2 2.5h5.6l4.4 19H4.8z"/><path d="M4.8 17.5h14.4"/><path d="M12 15.5 16.5 5.5"/><circle cx="15" cy="8.8" r="1.3" fill="currentColor"/>',
    lupe:      '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    lupePlus:  '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/>',
    lupeMinus: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6"/>',
    shrink:    '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>',
    hand:      '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5"/><path d="M14 10.5V5.5a1.5 1.5 0 0 1 3 0V13"/><path d="M17 9.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3.6 15.6a1.6 1.6 0 0 1 2.5-2L8 15.5"/>',
    undo:      '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    schnecke:  '<path d="M2 19h15.5a3.5 3.5 0 0 0 3.5-3.5V11"/><path d="M21 11l-1.8-3.6M21 11l1-3.8"/><circle cx="10" cy="12.5" r="6"/><path d="M10 12.5a1.5 1.5 0 1 1 1.5 1.5 3 3 0 0 1-3-3 4.2 4.2 0 0 1 4.2-4.2"/>',
    kamera:    '<path d="M3 8.6A2.6 2.6 0 0 1 5.6 6h1.9l1.7-2.3h5.6L16.5 6h1.9A2.6 2.6 0 0 1 21 8.6v9a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 17.6z"/><circle cx="12" cy="13" r="3.9"/><path d="M10.6 11.6h2.8v2.8h-2.8z" stroke-width="1.2"/><circle cx="17.7" cy="9.1" r=".7" fill="currentColor" stroke="none"/>',
    stop:      '<rect x="5.5" y="5.5" width="13" height="13" rx="1.5" fill="currentColor"/>',
    padLicht:  '<rect x="5" y="9" width="14" height="13" rx="3"/><rect x="8.5" y="12.5" width="7" height="6" rx="1.5" fill="currentColor" stroke="none" opacity=".55"/><path d="M12 1.8v3.4M4.6 3.8l2.2 2.6M19.4 3.8l-2.2 2.6M1.6 10.5h2M20.4 10.5h2"/>',
    hihat:     '<path d="M3 8.2c3.2-2.4 14.8-2.4 18 0"/><path d="M3 10.6c3.2 2.2 14.8 2.2 18 0"/><path d="M12 5.4V22M8 22l4-3.5 4 3.5"/>',
    snare:     '<ellipse cx="12" cy="8.5" rx="9" ry="3"/><path d="M3 8.5v6.5c0 1.7 4 3 9 3s9-1.3 9-3V8.5"/><path d="M6.5 11.3v6M12 11.5v6.5M17.5 11.3v6"/>',
    bassdrum:  '<circle cx="12" cy="11" r="8.5"/><circle cx="12" cy="11" r="3"/><path d="M6.5 18 4.5 22M17.5 18l2 4"/>',
    pads:      '<rect x="1.8" y="6" width="6" height="12" rx="1.6"/><rect x="9" y="6" width="6" height="12" rx="1.6"/><rect x="16.2" y="6" width="6" height="12" rx="1.6"/>',
    drumset:   '<circle cx="12" cy="16.5" r="5"/><ellipse cx="12" cy="6.8" rx="3.6" ry="1.4"/><path d="M8.4 6.8v2.4c0 .8 1.6 1.5 3.6 1.5s3.6-.7 3.6-1.5V6.8"/><path d="M1.5 5.5h6M4.5 5.5V22"/><ellipse cx="19.5" cy="11.8" rx="3" ry="1.2"/><path d="M16.5 11.8v2.2c0 .7 1.3 1.2 3 1.2s3-.5 3-1.2v-2.2M19.5 15.2V22"/>',
    pfeileTausch: '<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
    zwei:      '<circle cx="7.5" cy="8" r="3.2"/><circle cx="16.500" cy="8" r="3.200"/><path d="M2 20v-1.500a5 5 0 0 1 5-5h1a4.500 4.500 0 0 1 4 2.600 4.500 4.500 0 0 1 4-2.600h1a5 5 0 0 1 5 5V20"/>',
    springer:  '<path d="M8 18c0-4 4-5 4-9-2 1-3 1-4.500 2L6 12.500c-1.500.5-3-1-2.500-2.500.8-2 2.500-3 3.500-5C7.800 3.500 9 3 10 2.500L10.500 1l2.500 2c4.500 1 7 5 7 10 0 2-.3 3.500-.7 5z"/><path d="M6 22h15"/>',
    karten:    '<rect x="3" y="6" width="10.500" height="15" rx="2"/><path d="M9.500 3h9.500a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-1.500"/><path d="M8.500 16v-6l2 1.200"/><circle cx="7.200" cy="16" r="1.300"/>',
    seil:      '<circle cx="4.500" cy="6.500" r="2"/><circle cx="19.500" cy="6.500" r="2"/><path d="M5 11l-2 9M19 11l2 9M5 12h14M12 9.500v7l-1.800-1.500M12 16.500l1.800-1.500"/>',
    schnee:    '<path d="M12 2.500v19M3.800 7.200l16.400 9.600M20.200 7.200 3.800 16.800M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>',
    neu:       '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  },

  raw(name, extraClass = '') {
    const paths = this.set[name];
    if (!paths) return '';
    return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
      `stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  },

  /* Alle Elemente mit data-icon im Dokument bestücken */
  hydrate(root = document) {
    root.querySelectorAll('[data-icon]').forEach(el => {
      if (el.querySelector(':scope > svg.icon')) return;
      el.insertAdjacentHTML('afterbegin', this.raw(el.dataset.icon));
    });
  },
};
