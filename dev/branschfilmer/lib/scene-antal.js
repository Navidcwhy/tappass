// a crowd of guests: some leave, or some light up
const { seg } = kit;
W.scen(kit, 'antal', W.F.antal.set || 'studio', {
  css: '.ID-p,.ID-o{position:absolute;left:0;top:0}.ID-o path{fill:none!important;stroke:color-mix(in srgb,var(--second) 34%,transparent);stroke-width:1.5;stroke-dasharray:5 4}.ID-m{position:absolute;right:-8%;top:-10%;width:52%;height:52%}',
  html: (H, F) => { const A = F.antal; return A.ort.map(([x, y], i) => '<div class="ID-o" style="width:' + A.d + 'px;height:' + A.d + 'px;transform:translate(' + x + 'px,' + y + 'px)">' + W.kakaSvg('cookie9', 'none') + '</div><div class="ID-p" style="width:' + A.d + 'px;height:' + A.d + 'px">' + W.gast('var(--' + ['main', 'bl', 'second', 'sand', 'bd', 'main', 'second', 'bl'][(i * 3 + (i > 9)) % 8] + ')') + (A.marke ? '<div class="ID-m">' + W.kakaSvg('cookie9', 'var(--b)', W.BOCK.replace('var(--second)', 'white')) + '</div>' : '') + '</div>').join('') + W.kalla(A.kalla).replace('class="kalla"', 'class="kalla ID-k"'); },
  txt: (H, F) => F.antal.txt(H),
  init() { this.p = this.qa('.ID-p'); this.m = this.qa('.ID-m'); this.k = this.q('.ID-k'); },
  render(t, H, F) {
    const A = F.antal; let n = 0;
    this.p.forEach((e, i) => { const [x, y] = A.ort[i], h = i * (.35 / A.ort.length), inn = W.key([[h, 0, 'outBack'], [h + .32, 1]], t); let dy = 0, o = 1, m = .7, r = Math.sin(t * 1.7 + i) * 3, s = inn;
      if (A.ut.includes(i)) { const a = H.ga + n++ * A.takt, d = t - a; if (A.marke) { m = W.key([[H.ga - .1, .7, 'inOutSine'], [H.ga + .4, .1]], t); o = 1 - .55 * seg(t, H.ga, H.ga + .4); } else { m = W.key([[a - .4, .7, 'inOutSine'], [a - .06, -.5]], t); if (d > 0) { dy = 900 * d * d + 60 * d; r += d * 90; o = 1 - seg(d, .12, .27); } } }
      else if (A.marke) { const a = H.ga + (i - n) * A.takt; W.pop(this.m[i], t, a, 1.9); s *= 1 + .1 * Math.max(0, W.knock(t - a, 2.4, 8)); m = .7 + .4 * seg(t, a, a + .2); }
      if (A.marke && A.ut.includes(i)) this.m[i].style.opacity = 0;
      W.min(e, m, t + i * .43); e.style.opacity = o; W.sty(e, x, y + dy, r, s); });
    this.k.style.opacity = seg(t, .4, .7);
  },
});
