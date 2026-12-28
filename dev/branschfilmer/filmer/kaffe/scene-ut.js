W.scen(kit, 'ut', 'brl', {
  css: '.ID-hus{position:absolute;left:150px;top:566px;width:780px;height:838px}.ID-gast{position:absolute;left:0;top:0;width:360px;height:360px;transform-origin:50% 90%}.ID-mugg{position:absolute;left:250px;top:170px;width:120px;height:176px;transform-origin:50% 100%}.ID-damm{position:absolute;left:0;top:0;width:90px;height:90px;border-radius:50%;background:color-mix(in srgb,var(--second) 60%,white)}',
  html: () => W.golv + '<div class="ID-hus">' + W.hus('kaffe', 'Ditt café') + '</div>' + [0, 1, 2, 3].map(() => '<div class="ID-damm"></div>').join('') + '<div class="ID-gast">' + W.gast('var(--main)') + '<div class="ID-mugg"><svg viewBox="0 0 92 136" style="width:100%;height:100%;overflow:visible">' + W.mugg() + '</svg></div></div>',
  txt: H => [{ r: [{ t: '08.00', s: 230, c: 'var(--b)' }], ut: H.koper }, { r: [{ t: 'Han köper en kaffe hos dig.', s: 116, at: H.koper }], ut: H.springer }, { r: [{ t: 'Och springer vidare.', s: 132, at: H.springer }] }],
  init() { this.p = this.q('.ID-gast'); this.m = this.q('.ID-mugg'); this.d = this.qa('.ID-damm'); },
  render(t, H) {
    const K = H.koper, S = H.springer, x = W.key([[0, -380, 'inOutSine'], [K, 520, 'hold'], [S - .1, 520, 'inOutSine'], [S + .12, 470, 'inQuad'], [S + .85, 1300]], t), ga = t < K || t > S;
    W.min(this.p, W.key([[0, .3, 'hold'], [K + .35, .3, 'outBack'], [K + .6, 1.1]], t), t); W.sty(this.p, x, 1130 + (ga ? W.steg(t, t > S ? 13 : 8, t > S ? 40 : 28) : 0), t > S ? 9 : ga ? 4 : Math.sin(t * 2.4) * 2, 1);
    const a = K + .4; this.m.style.opacity = t < a ? 0 : 1; this.m.style.transform = 'scale(' + W.key([[a, .2, 'outBack'], [a + .3, 1]], t).toFixed(3) + ') rotate(' + (6 + W.knock(t - a, 2.4, 5) * 14).toFixed(1) + 'deg)';
    this.d.forEach((e, i) => { const d = t - S - .18 - i * .1; e.style.opacity = d < 0 ? 0 : .8 * W.kl(1 - d / .6); W.sty(e, 560 + i * 90 - d * 60, 1420 - d * 60, 0, .4 + W.kl(d) * 1.4); });
  },
});
