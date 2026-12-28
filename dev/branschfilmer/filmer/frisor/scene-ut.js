const HAR = '#7B3A20', G = W.gnistor(9, 250, 380);
W.scen(kit, 'ut', 'brl', {
  css: '.ID-hus{position:absolute;left:150px;top:566px;width:780px;height:838px}.ID-gast{position:absolute;left:0;top:0;width:400px;height:400px;transform-origin:50% 90%}.ID-gn{position:absolute;left:0;top:0}',
  html: () => W.golv + '<div class="ID-hus">' + W.hus('frisor', 'Din salong') + '</div><div class="ID-gast">' + W.har('var(--main)', HAR) + '</div>' + G.map(g => '<div class="ID-gn" style="width:' + g[2] * 2 + 'px;height:' + g[2] * 2 + 'px">' + W.gnista + '</div>').join(''),
  txt: H => [{ r: [{ t: 'Nyklippt.', s: 134 }, { t: 'Och jättenöjd.', s: 100, at: H.nojd, c: 'var(--b)' }] }],
  init() { this.p = this.q('.ID-gast'); this.gn = this.qa('.ID-gn'); },
  render(t, H) {
    const e = W.key([[.15, 0, 'inOutCubic'], [1.5, 1]], t), x = 578 - 238 * e, y = 1010 + 120 * e, s = .74 + .5 * e, sv = Math.sin(t * 5.4) * (1 - e * .4) * 7, nk = W.knock(t - H.nykl, 2.2, 5) + W.knock(t - H.nojd, 2.2, 5);
    W.harl(this.p, 62, 0, sv + nk * 16); W.min2(this.p, W.key([[0, .5], [H.nojd - .1, .7, 'outBack'], [H.nojd + .2, 1.2]], t), t);
    this.p.style.opacity = W.kl(t / .12); W.sty(this.p, x, y + (e < 1 ? W.steg(t, 7, 24) : 0) + Math.sin(t * 2) * 4, Math.sin(t * 1.8) * 2 + nk * 5, s);
    this.gn.forEach((g, i) => { const a = (i % 2 ? H.nojd : H.nykl) + i * .035, d = t - a, k = d < 0 ? 0 : W.kl(d / .16) * W.kl((1.15 - d) / .5); g.style.opacity = k; W.sty(g, 540 + G[i][0] * (.8 + .3 * W.kl(d)) - G[i][2], 1330 + G[i][1] * (.8 + .3 * W.kl(d)) - G[i][2], d * 60, .4 + .6 * k); });
  },
});
