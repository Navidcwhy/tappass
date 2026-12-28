const { seg } = kit; const HO = 420;
W.scen(kit, 'stapel', W.F.stapel.set || 'lime', {
  css: '.ID-s{position:absolute;bottom:602px;width:270px;border-radius:34px 34px 0 0}.ID-g{position:absolute;left:130px;right:130px;top:1318px;height:6px;border-radius:3px;background:var(--ground)}.ID-n{position:absolute;top:1338px;width:430px;text-align:center;font-size:46px;font-weight:700;line-height:1.15;color:var(--ground)}.ID-t{position:absolute;left:478px;width:464px;text-align:center;color:var(--ground);font-family:var(--display);font-weight:700;letter-spacing:-.02em;line-height:1;font-size:72px}',
  html: (H, F) => '<div class="ID-s ID-a" style="left:188px;background:color-mix(in srgb,var(--ground) 82%,var(--limedeep))"></div><div class="ID-s ID-b" style="left:575px;background:var(--b)"></div><div class="ID-g"></div><p class="ID-t">' + F.stapel.tal + '</p><p class="ID-n" style="left:108px">' + F.stapel.a + '</p><p class="ID-n" style="left:495px">' + F.stapel.b + '</p>' + W.kalla(F.stapel.kalla).replace('class="kalla"', 'class="kalla ID-k" style="color:var(--ground);top:1430px"'),
  txt: (H, F) => F.stapel.txt(H),
  init() { this.a = this.q('.ID-a'); this.b = this.q('.ID-b'); this.tal = this.q('.ID-t'); this.n = this.qa('.ID-n'); this.k = this.q('.ID-k'); },
  render(t, H, F) {
    const M = H.mer; this.a.style.height = W.key([[.35, 0, 'outExpo'], [1.05, HO]], t).toFixed(1) + 'px';
    const hb = W.key([[H.prog, 0, 'outExpo'], [H.prog + .6, HO, 'hold'], [M - .3, HO, 'inOutCubic'], [M + .22, HO * F.stapel.k]], t); this.b.style.height = hb.toFixed(1) + 'px';
    this.tal.style.top = (1318 - HO * F.stapel.k - 92) + 'px'; W.pop(this.tal, t, M + .1, 1.3);
    this.n.forEach((e, i) => { const h = i ? H.prog : .35; e.style.opacity = seg(t, h, h + .2); }); this.k.style.opacity = seg(t, .3, .6);
  },
});
