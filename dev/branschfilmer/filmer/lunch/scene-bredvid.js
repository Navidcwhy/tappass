const { seg } = kit;
W.scen(kit, 'bredvid', 'hemma', {
  css: '.ID-hus{position:absolute;top:800px;width:520px;height:559px}.ID-gast{position:absolute;left:0;top:0;width:290px;height:290px;transform-origin:50% 90%}.ID-g{top:1350px}.ID-tank{position:absolute;left:0;top:0;width:200px;height:200px}',
  html: () => W.golv.replace('gata"', 'gata ID-g"') + '<div class="ID-hus" style="left:10px">' + W.hus('lunch', 'Din restaurang', { s: 78, n: 1 }) + '</div><div class="ID-hus" style="left:550px;--b:#3F5F6B;--bl:#DCE7EA;--bd:#A9C0C8">' + W.hus('lunch', 'Stället bredvid', { s: 78, n: 2 }) + '</div><div class="ID-gast">' + W.gast('var(--main)') + '</div>',
  txt: H => [{ r: [{ t: 'Nästa vecka äter han på stället bredvid.', s: 108 }], ut: H.tankte - .25 }, { r: [{ t: 'Han tänkte bara inte på dig.', s: 124, at: H.tankte - .25 }] }],
  init() { this.p = this.q('.ID-gast'); this.h = this.qa('.ID-hus'); },
  render(t, H) {
    const S = H.bredvid, x = W.key([[0, -300, 'inOutSine'], [S + .35, 830]], t), inn = W.key([[S + .4, 0, 'inOutCubic'], [S + .95, 1]], t); W.min(this.p, .7, t); this.p.style.opacity = 1 - seg(inn, .7, 1); W.sty(this.p, x + 0 * inn, 1180 - 130 * inn + (inn < 1 ? W.steg(t, 8, 28) : 0), 4, 1 - .4 * inn);
    const d = seg(t, H.tankte - .3, H.tankte + .2); this.h[0].style.filter = d ? 'saturate(' + (1 - .55 * d) + ')' : ''; this.h[1].style.transform = 'scale(' + (1 + .02 * Math.max(0, W.knock(t - S - .95, 2, 5))) + ')';
  },
});
