const G = W.gnistor(11, 330, 470);
W.scen(kit, 'ut', 'brl', {
  css: '.ID-hand{position:absolute;left:170px;top:560px;width:700px;height:1000px;transform-origin:50% 100%}.ID-gn{position:absolute;left:0;top:0}.ID-lack{position:absolute;left:0;top:0;width:150px;height:260px}',
  html: () => '<div class="ID-hand">' + W.hand() + '</div><div class="ID-lack"><svg viewBox="0 0 74 128" style="width:100%;height:100%;overflow:visible">' + W.lack('var(--b)') + '</svg></div>' + G.map(g => '<div class="ID-gn" style="width:' + g[2] * 2 + 'px;height:' + g[2] * 2 + 'px">' + W.gnista + '</div>').join(''),
  txt: H => [{ r: [{ t: 'Första besöket hos dig.', s: 124 }], ut: H.alskar }, { r: [{ t: 'Hon älskar sina nya naglar.', s: 118, at: H.alskar }] }],
  init() { this.h = this.q('.ID-hand'); this.gn = this.qa('.ID-gn'); this.l = this.q('.ID-lack'); },
  render(t, H) {
    const y = W.key([[0, 900, 'outExpo'], [.7, 0]], t); for (let i = 0; i < 5; i++) { const a = .55 + i * (H.alskar - .5) / 5; W.nagel(this.h, i, W.key([[a, 0, 'outCubic'], [a + .34, 1]], t), 0); }
    W.sty(this.h, 0, y, Math.sin(t * 1.9) * 2 + W.knock(t - H.alskar, 2, 4) * 5, 1);
    const u = W.kl((t - .4) / (H.alskar - .3)); W.sty(this.l, 130 + 640 * u, W.key([[.2, 1500, 'outExpo'], [.7, 560 + 90 * Math.abs(u - .4)], [H.alskar, 640, 'inCubic'], [H.alskar + .5, 2000]], t), -18 + 30 * u, 1);
    this.gn.forEach((g, i) => { const d = t - H.alskar - .05 - i * .04, k = d < 0 ? 0 : W.kl(d / .16) * (.55 + .45 * Math.sin(t * 7 + i)); g.style.opacity = k; W.sty(g, 500 + G[i][0] - G[i][2], 830 + G[i][1] * .8 - G[i][2], d * 40, .5 + .5 * k); });
  },
});
