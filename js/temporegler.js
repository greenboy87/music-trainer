/* Tempo schneller einstellen (Tom, 8.12.2026): − und + gedrückt halten zählt immer schneller weiter,
   die Zahl dazwischen lässt sich nach oben (schneller) oder unten (langsamer) ziehen.
   Verwendung: TempoRegler.binden(gruppe, delta => { … Tempo um delta ändern, Zahl zeigen, merken … })
   gruppe enthält die Knöpfe [data-bpm="-5"] / [data-bpm="5"] und die Zahl #kp-bpm-text. */
const TempoRegler = {
  binden(gruppe, aendern) {
    gruppe.querySelectorAll('[data-bpm]').forEach(b => {
      let uhr = null;
      const halt = () => { clearTimeout(uhr); uhr = null; };
      b.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault();
        halt();
        const schritt = Number(b.dataset.bpm);
        aendern(schritt);
        let n = 0;
        const weiter = () => { aendern(schritt); n++; uhr = setTimeout(weiter, n < 4 ? 160 : n < 10 ? 90 : 50); };
        uhr = setTimeout(weiter, 420);
      });
      ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(t => b.addEventListener(t, halt));
      // Tastatur (Enter/Leertaste) löst nur click aus, ohne pointerdown
      b.addEventListener('click', e => { if (e.detail === 0) aendern(Number(b.dataset.bpm)); });
      b.addEventListener('contextmenu', e => e.preventDefault());
    });
    const zahl = gruppe.querySelector('#kp-bpm-text');
    if (!zahl) return;
    zahl.classList.add('tempo-ziehen');
    zahl.title = 'Nach oben ziehen = schneller, nach unten = langsamer';
    let start = null;
    zahl.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      zahl.setPointerCapture(e.pointerId);
      start = { y: e.clientY, x: e.clientX, schritte: 0 };
      zahl.classList.add('zieht');
    });
    zahl.addEventListener('pointermove', e => {
      if (!start) return;
      // 6 Pixel = 1 Schlag pro Minute; nach oben oder rechts schneller
      const schritte = Math.round(((start.y - e.clientY) + (e.clientX - start.x)) / 6);
      if (schritte !== start.schritte) { aendern(schritte - start.schritte); start.schritte = schritte; }
    });
    const ende = () => { start = null; zahl.classList.remove('zieht'); };
    zahl.addEventListener('pointerup', ende);
    zahl.addEventListener('pointercancel', ende);
  },
};
