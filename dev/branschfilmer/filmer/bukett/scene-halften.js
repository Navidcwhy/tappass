const { seg } = kit;
W.scen(kit, 'halften', 'brl', {
  css: '.ID-bl{position:absolute;left:260px;top:826px;width:560px;height:560px}',
  html: () => '<div class="ID-bl"><svg viewBox="0 0 100 100" style="width:100%;height:100%;overflow:visible"><defs><clipPath id="hk"><rect class="ID-c" x="-10" y="0" width="120" height="120"/></clipPath></defs><path d="' + W.SH.flower8 + '" style="fill:color-mix(in srgb,var(--second) 55%,white)"/><g clip-path="url(#hk)"><path d="' + W.SH.flower8 + '" style="fill:#E98BA1"/></g><path d="' + W.SH.flower8 + '" style="fill:none;stroke:color-mix(in srgb,#C95F78 80%,var(--ground));stroke-width:1"/><circle cx="50" cy="50" r="13" style="fill:#F3C74B"/><g style="fill:var(--ground)"><ellipse class="oga" cx="45.500" cy="48.500" rx="1.300" ry="1.700"/><ellipse class="oga" cx="54.500" cy="48.500" rx="1.300" ry="1.700"/></g><path d="M45.500 53q4.500 4.400 9 0" style="fill:none;stroke:var(--ground);stroke-width:1.300;stroke-linecap:round"/></svg></div>' + W.kalla('Källa: Växttrender 2024, Plantagen och HUI Research.<br>Riksrepresentativt urval, 1 019 svarande.').replace('class="kalla"', 'class="kalla" style="color:var(--ground)"'),
  txt: H => [{ gap: 18, r: [{ t: 'Nästan hälften', s: 146, at: Math.max(.1, H.nastan - .3) }, { t: 'av svenskarna tycker att snittblommor är ett bra sätt att förgylla vardagen.', s: 56, sans: 1, at: H.svensk }] }],
  init() { this.b = this.q('.ID-bl'); this.c = this.q('.ID-c'); },
  render(t, H) {
    const n = H.nastan, f = W.key([[n, 0, 'inOutCubic'], [n + .9, 48]], t); this.c.setAttribute('y', (100 - f + Math.sin(t * 4) * .5).toFixed(2)); W.sty(this.b, 0, Math.sin(t * 2) * 6, 0, W.key([[0, 0, 'outBack'], [.45, 1]], t) * (1 + .05 * Math.max(0, W.knock(t - H.vardag, 2, 4))));
    this.b.firstElementChild.style.transform = 'rotate(' + (Math.sin(t * 1.3) * 3).toFixed(2) + 'deg)';
  },
});
