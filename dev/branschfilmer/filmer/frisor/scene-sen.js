const { seg } = kit; const HAR = '#7B3A20';
W.scen(kit, 'sen', 'hemma', {
  css: '.ID-gast{position:absolute;left:230px;top:680px;width:620px;height:620px;transform-origin:50% 100%}.ID-lapp{left:80px;top:600px;width:920px;height:500px;padding:40px 44px}.ID-lapp h3{margin:0 0 18px;font-size:42px;font-weight:700}.ID-rad{display:flex;align-items:center;gap:26px;height:172px;border-top:2px solid color-mix(in srgb,var(--sand) 70%,transparent);font-size:48px;font-weight:700}.ID-rad>div:first-child{position:relative;width:110px;height:110px;flex:none}.ID-tid{margin-left:auto;height:88px;border-radius:44px;padding:0 36px;display:grid;place-items:center;font-size:42px;font-weight:700;background:color-mix(in srgb,var(--sand) 60%,white);white-space:nowrap}.ID-vald{position:absolute;inset:0;border-radius:44px;background:var(--main);display:grid;place-items:center}.ID-tid2{position:relative}',
  html: () => '<div class="ID-gast">' + W.har('var(--main)', HAR) + '</div><div class="lapp ID-lapp"><h3>Lediga tider i dag</h3><div class="ID-rad"><div>' + W.kakaSvg('cookie9', 'var(--b)', W.ikon('sax', 1.9, 'white')) + '</div><span>Din salong</span><div class="ID-tid" style="opacity:.75;font-weight:600">Fullbokat</div></div><div class="ID-rad"><div>' + W.kakaSvg('cookie9', 'var(--sand)', W.ikon('sax', 1.9)) + '</div><span>Salongen intill</span><div class="ID-tid ID-tid2">Boka 14.30<div class="ID-vald">Bokad 14.30</div></div></div></div>',
  txt: H => [{ r: [{ t: 'Två månader senare.', s: 124 }], ut: H.boka }, { r: [{ t: 'Då bokar hon där det finns en tid.', s: 112, at: H.boka }] }],
  init() { this.p = this.q('.ID-gast'); this.l = this.q('.ID-lapp'); this.t2 = this.q('.ID-tid2'); this.v = this.q('.ID-vald'); },
  render(t, H) {
    const v = W.key([[.25, 0, 'inOutSine'], [H.boka - .5, 1]], t), B = H.boka, u = W.key([[B - .1, 0, 'inOutCubic'], [B + .5, 1]], t), s = Math.sin(t * 2.2);
    W.harl(this.p, 62 + 56 * v, v, s * 4); W.min2(this.p, W.key([[0, 1], [B - .3, -.25, 'hold'], [H.tid, -.25, 'outBack'], [H.tid + .25, .9]], t), t);
    W.sty(this.p, 0, 214 * u + s * 5, s * 1.6, 1.06 - .44 * u); this.l.style.opacity = seg(t, B, B + .1); this.l.style.transform = 'translateY(' + W.key([[B, 300, 'outExpo'], [B + .6, 0]], t).toFixed(1) + 'px) rotate(' + W.key([[B, 4, 'outExpo'], [B + .7, -1.4]], t).toFixed(2) + 'deg)';
    this.t2.style.transform = 'scale(' + W.key([[H.tid - .1, 1, 'outCubic'], [H.tid, .86, 'outBack'], [H.tid + .3, 1.06]], t).toFixed(3) + ')'; this.v.style.opacity = seg(t, H.tid, H.tid + .06);
  },
});
