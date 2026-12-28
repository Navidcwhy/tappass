const FARG = ['main', 'second', 'rose', 'sand', 'main', 'bd'], N = FARG.length;
W.scen(kit, 'lordag', 'brl', {
  css: '.ID-hus{position:absolute;left:290px;top:566px;width:780px;height:838px}.ID-gast{position:absolute;left:0;top:0;width:270px;height:270px;transform-origin:50% 90%}',
  html: () => W.golv + '<div class="ID-hus">' + W.hus('bulle', 'Ditt bageri') + '</div>' + FARG.map(f => '<div class="ID-gast">' + W.gast('var(--' + f + ')') + '</div>').join(''),
  txt: H => [{ r: [{ t: 'Lördag morgon.', s: 122 }, { t: 'Kön går ända ut på gatan.', s: 58, sans: 1, at: H.kon }] }],
  init() { this.p = this.qa('.ID-gast'); },
  render(t, H) {
    const takt = .72, s = t / takt, st = Math.floor(s) + W.key([[0, 0, 'inOutCubic'], [.45, 1]], s % 1);
    // the queue: from the lower left, round a bend, up to the door
    const plats = q => { q = Math.max(-1, q); return q <= 0 ? [790 + q * 0, 1130 + q * 60, .82 + q * .2] : q < 2 ? [790 - q * 215, 1130 + q * 74, .82 + q * .08] : [360 - (q - 2) * 210, 1278 + Math.sin((q - 2) * 1.2) * 60, .98 + (q - 2) * .05]; };
    this.p.forEach((e, i) => { let q = i - st + 1.0; while (q < -1) q += N + 1; const [x, y, k] = plats(q), ror = s % 1 < .45; e.style.opacity = q < -.35 ? W.kl((q + 1) / .65) : 1; e.style.zIndex = Math.round(y); W.min(e, .8, t + i * .5); W.sty(e, x - 135, y - 40 + (ror ? W.steg(t + i * .2, 9, 22) : 0), Math.sin(t * 2 + i) * 2.4, k); });
  },
});
