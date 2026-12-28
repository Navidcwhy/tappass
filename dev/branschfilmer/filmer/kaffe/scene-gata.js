const { seg } = kit; const D = 760;
W.scen(kit, 'gata', 'hemma', {
  css: '.ID-rem{position:absolute;left:0;top:0}.ID-hus{position:absolute;top:614px;width:680px;height:731px}.ID-gast{position:absolute;left:0;top:0;width:340px;height:340px;transform-origin:50% 90%}.ID-fr{position:absolute;left:0;top:0;width:220px;height:220px}.ID-fr b{position:absolute;inset:0;display:grid;place-items:center;font-family:var(--display);font-weight:700;font-size:130px;color:var(--main)}.ID-g{top:1336px}',
  html: () => W.golv.replace('gata"', 'gata ID-g"') + '<div class="ID-rem">' + [['Ett café', '#5F7480', '#DDE5E8', '#B4C2C9'], ['Ett café till', '#7A6A86', '#E6E0EA', '#C3B8CC'], ['Och ett till', '#75805A', '#E4E8D6', '#BFC8A6'], ['Ditt café']].map(([n, b, l, d], i) => '<div class="ID-hus" style="left:' + (200 + i * D) + 'px;' + (b ? '--b:' + b + ';--bl:' + l + ';--bd:' + d : '') + '">' + W.hus('kaffe', n, { n: i + 1 }) + '</div>').join('') + '</div><div class="ID-gast">' + W.gast('var(--main)') + '</div><div class="ID-fr">' + W.kakaSvg('cookie9', 'var(--ground)') + '<b>?</b></div>',
  txt: H => [{ r: [{ t: 'I morgon går han förbi tre andra caféer.', s: 104 }], ut: H.varfor }, { r: [{ t: 'Varför ska han välja ditt?', s: 124, at: H.varfor }] }],
  init() { this.p = this.q('.ID-gast'); this.r = this.q('.ID-rem'); this.f = this.q('.ID-fr'); },
  render(t, H) {
    const u = W.key([[0, -.35, 'inOutSine'], [H.varfor + .15, 3]], t), ga = t < H.varfor + .1; W.sty(this.r, -u * D, 0);
    W.min(this.p, ga ? .5 : W.key([[H.varfor, .5, 'inOutSine'], [H.varfor + .3, 0]], t), t); W.sty(this.p, 130, 1080 + (ga ? W.steg(t, 8, 30) : 0), ga ? 5 : Math.sin(t * 2) * 2, 1);
    const s = W.key([[H.valja - .12, 0, 'outBack'], [H.valja + .25, 1]], t); this.f.style.opacity = t < H.valja - .12 ? 0 : 1; W.sty(this.f, 340, 880 + Math.sin(t * 3) * 8, 8 + Math.sin(t * 2.4) * 5, s);
  },
});
