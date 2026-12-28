const { seg } = kit; const FARG = ['second', 'main', 'rose', 'sand', 'main'], BU = [['#E98BA1', '#F6C9D0', '#D9574A'], ['#F3C74B', '#FFF1C9', '#F39A48'], ['#B79AD8', '#E7DBF3', '#8B66B8'], ['#F39A48', '#F6C9D0', '#E98BA1']];
W.scen(kit, 'mors', 'rosa', {
  css: '.ID-hus{position:absolute;left:290px;top:566px;width:780px;height:838px}.ID-gast{position:absolute;left:0;top:0;width:270px;height:270px;transform-origin:50% 90%}.ID-bu{position:absolute;left:0;top:0;width:190px;height:261px;transform-origin:50% 100%;z-index:1100}',
  html: () => W.golv + '<div class="ID-hus">' + W.hus('bukett', 'Din blomsterbutik', { s: 66 }) + '</div>' + BU.map(b => '<div class="ID-bu"><svg viewBox="0 0 240 330" style="width:100%;height:100%;overflow:visible">' + W.bukett(...b) + '</svg></div>').join('') + FARG.map(f => '<div class="ID-gast">' + W.gast('var(--' + f + ')') + '</div>').join(''),
  txt: H => [{ r: [{ t: 'Mors dag.', s: 190 }], ut: H.bu }, { r: [{ t: 'Buketterna tar slut.', s: 132, at: H.bu }] }],
  init() { this.p = this.qa('.ID-gast'); this.b = this.qa('.ID-bu'); },
  render(t, H) {
    this.b.forEach((e, i) => { const a = H.bu - .1 + (3 - i) * .3, u = W.key([[a, 0, 'inOutCubic'], [a + .4, 1]], t), n = W.key([[.05 + i * .06, 0, 'outBack'], [.4 + i * .06, 1]], t); e.style.opacity = 1 - seg(u, .75, 1); W.sty(e, 306 + i * 116 + (790 - 306 - i * 116) * u, 1010 - 230 * 4 * u * (1 - u) * .5 + 60 * u, -6 + i * 4 + u * 30, .82 * n * (1 - .4 * u)); });
    this.p.forEach((e, i) => { const x = 730 - i * 205 + (i > 1 ? 0 : 0), y = 1112 + [0, 110, 176, 190, 170][i], g = W.kl((t - i * .06) / .3); e.style.zIndex = 1200 + i * 60; W.min(e, .9, t + i * .5); W.sty(e, x, y + W.steg(t + i * .17, 5, 18), Math.sin(t * 2 + i) * 3, (.84 + i * .06) * W.key([[i * .06, 0, 'outBack'], [i * .06 + .35, 1]], t)); });
  },
});
