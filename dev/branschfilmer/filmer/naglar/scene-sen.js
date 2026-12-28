const { seg } = kit;
W.scen(kit, 'sen', 'hemma', {
  css: '.ID-hand{position:absolute;left:170px;top:560px;width:700px;height:1000px;transform-origin:50% 100%}.ID-lapp{left:90px;top:1040px;width:900px;height:330px;padding:36px 44px;display:flex;align-items:center;gap:34px}.ID-lapp>div:first-child{position:relative;width:180px;height:180px;flex:none}.ID-lapp p{margin:0}',
  html: () => '<div class="ID-hand">' + W.hand() + '</div><div class="lapp ID-lapp"><div>' + W.kakaSvg('cookie9', 'var(--main)', W.BOCK.replace('var(--second)', 'var(--ground)')) + '</div><div><p style="font-size:42px;font-weight:600;opacity:.8">Bokad tid</p><p style="font-family:var(--display);font-weight:700;font-size:70px;letter-spacing:-.02em;line-height:1.1;white-space:nowrap">Salongen intill</p><p style="font-size:46px;font-weight:600;margin-top:8px">Torsdag 15.00</p></div></div>',
  txt: H => [{ r: [{ t: 'Tre veckor senare.', s: 144 }], ut: H.men }, { r: [{ t: 'Det är inte dig hon bokar.', s: 118, at: H.men }] }],
  init() { this.h = this.q('.ID-hand'); this.l = this.q('.ID-lapp'); },
  render(t, H) {
    const g = W.key([[.35, 0, 'inOutSine'], [H.men - .35, 1]], t); for (let i = 0; i < 5; i++) W.nagel(this.h, i, 1, g);
    const d = W.key([[H.men, 0, 'inOutCubic'], [H.men + .5, 1]], t); W.sty(this.h, 0, 10 * Math.sin(t * 2) + 40 * d, Math.sin(t * 1.4) * 1.6, 1);
    const B = H.boka - .55; this.l.style.opacity = seg(t, B, B + .08); this.l.style.transform = 'translateY(' + W.key([[B, 420, 'outExpo'], [B + .6, 0]], t).toFixed(1) + 'px) rotate(' + W.key([[B, 5, 'outExpo'], [B + .7, -2]], t).toFixed(2) + 'deg)';
  },
});
