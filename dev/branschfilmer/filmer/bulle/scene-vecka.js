const { seg } = kit; const DAG = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön'], HJ = [150, 96, 170, 190, 300, 470, 360];
W.scen(kit, 'vecka', 'brl', {
  css: '.ID-s{position:absolute;bottom:560px;width:112px;border-radius:26px 26px 0 0}.ID-d{position:absolute;top:1376px;width:130px;text-align:center;font-size:42px;font-weight:700;color:var(--ground);margin:0}.ID-g{position:absolute;left:80px;right:80px;top:1360px;height:6px;border-radius:3px;background:var(--ground)}.ID-gast{position:absolute;left:0;top:0;width:210px;height:210px}.ID-x2{position:absolute;left:0;top:0;width:260px;height:260px}.ID-x2 b{position:absolute;inset:0;display:grid;place-items:center;font-family:var(--display);font-weight:700;font-size:124px;color:var(--main)}',
  html: () => HJ.map((h, i) => '<div class="ID-s" style="left:' + (92 + i * 131) + 'px;background:' + (i === 1 ? 'var(--b)' : i === 5 ? 'color-mix(in srgb,var(--b) 74%,var(--ground))' : 'var(--bd)') + '"></div><p class="ID-d" style="left:' + (83 + i * 131) + 'px;' + (i === 1 || i === 5 ? '' : 'opacity:.7') + '">' + DAG[i] + '</p>').join('') + '<div class="ID-g"></div><div class="ID-gast">' + W.gast('var(--main)') + '</div><div class="ID-x2">' + W.kakaSvg('cookie9', 'var(--ground)') + '<b>×2</b></div><p class="kalla" style="top:1452px;color:var(--ground)">Exempel på besök under en vecka</p>',
  txt: H => [{ r: [{ t: 'Tänk om lördagskunden kom på tisdagen också.', s: 96, at: .03 }], ut: H.dubbla - .1 }, { r: [{ t: 'Dubbla stämplar', s: 128, at: H.dubbla - .1 }, { t: 'när det är lugnt.', s: 104, at: H.lugnt - .3, c: 'var(--b)' }] }],
  init() { this.s = this.qa('.ID-s'); this.p = this.q('.ID-gast'); this.x = this.q('.ID-x2'); },
  render(t, H) {
    const T = H.tis, h = HJ.map((v, i) => { const a = .1 + i * .05; return v * W.key([[a, 0, 'outBack'], [a + .45, 1]], t); }); h[1] += 190 * W.key([[H.dubbla, 0, 'outBack'], [H.dubbla + .5, 1]], t);
    this.s.forEach((e, i) => { e.style.height = h[i].toFixed(1) + 'px'; });
    const u = W.key([[T - .35, 0, 'inOutSine'], [T + .3, 1]], t), x = 148 + 131 * (5 - 4 * u), y = 1360 - (h[5] + (h[1] - h[5]) * u) - 200 - 330 * 4 * u * (1 - u) * .7; this.p.style.opacity = seg(t, .3, .4); W.min(this.p, .6 + .5 * seg(t, T + .3, T + .5), t); W.sty(this.p, x - 105, y + Math.sin(t * 3) * 3 + W.knock(t - T - .3, 2.6, 6) * 16, -360 * u, 1);
    const s = W.slag(t, H.dubbla + .05, 1.8); this.x.style.opacity = s.o; W.sty(this.x, 330, 800 + Math.sin(t * 2.4) * 8, -8 + W.knock(t - H.dubbla, 2.2, 4) * 8, s.s);
  },
});
