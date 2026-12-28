const { seg } = kit;
W.scen(kit, 'bord', 'hemma', {
  html: () => '<div class="ID-gast">' + W.gast('var(--main)') + '</div>' + W.bord(kit, 'bord'),
  txt: H => [{ r: [{ t: 'Han äter lunch hos dig.', s: 128 }], ut: H.nojd - .25 }, { r: [{ t: 'Han är nöjd.', s: 146, at: H.nojd - .25 }] }],
  init() { this.p = this.q('.ID-gast'); this.m = this.q('.ID-mat'); this.c = [0, 1].map(i => this.q('.ID-chip' + i)); },
  render(t, H) {
    const B = [.9, 1.45, 2.0], k = B.reduce((s, h) => s + W.knock(t - h, 2.6, 8), 0), n = W.knock(t - H.mat, 2.4, 6) + W.knock(t - H.service, 2.4, 6); W.tugga(this.m, t, B); this.m.style.transform = 'scale(' + (1 + Math.max(0, k) * .06).toFixed(3) + ')';
    W.min(this.p, W.key([[0, .5, 'hold'], [H.mat, .5, 'outBack'], [H.mat + .25, 1.1]], t), t); W.sty(this.p, 0, W.key([[0, 210, 'outExpo'], [.55, 0]], t) + k * 14 + n * 26, Math.sin(t * 1.5) * 2.2 + n * 4, 1);
    [H.mat, H.service].forEach((h, i) => { const s = W.slag(t, h, 1.7); this.c[i].style.opacity = s.o; this.c[i].style.transform = 'scale(' + s.s.toFixed(4) + ') rotate(' + (i ? 1.4 : -1.6) + 'deg)'; });
  },
});
