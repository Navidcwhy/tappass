const { seg } = kit; const POS = [[70, 0], [390, 0], [710, 0], [230, -232], [550, -232]];
W.scen(kit, 'tisdag', 'hemma', {
  css: '.ID-disk{position:absolute;left:-60px;right:-60px;top:1240px;height:760px;border-radius:60px 60px 0 0;background:linear-gradient(180deg,color-mix(in srgb,var(--b) 78%,var(--second)),var(--b) 20%,color-mix(in srgb,var(--b) 56%,var(--ground)));box-shadow:0 -30px 60px color-mix(in srgb,var(--ground) 22%,transparent)}.ID-bricka{position:absolute;left:36px;right:36px;top:1206px;height:52px;border-radius:26px;background:linear-gradient(180deg,#F4F1EA,#C9C2B4)}.ID-b{position:absolute;left:0;top:0;width:310px;height:248px;transform-origin:50% 90%}.ID-kl{position:absolute;left:380px;top:1330px;height:112px;border-radius:56px;background:var(--second);color:var(--ground);display:grid;place-items:center;width:320px;font-size:64px;font-weight:700}',
  html: () => '<div class="ID-disk"></div><div class="ID-bricka"></div>' + POS.map((p, i) => '<div class="ID-b"><svg viewBox="0 0 120 96" style="width:100%;height:100%;overflow:visible">' + W.bullen(['#D98E3C', '#D1832F', '#DF9A4A', '#D98E3C', '#D4883A'][i]) + '<g><ellipse cx="60" cy="69" rx="38" ry="17" style="fill:#E9AE62"/><ellipse class="oga" cx="44" cy="66" rx="3.6" ry="4.6" style="fill:var(--ground)"/><ellipse class="oga" cx="76" cy="66" rx="3.6" ry="4.6" style="fill:var(--ground)"/><path class="mu" style="fill:none;stroke:var(--ground);stroke-width:3.2;stroke-linecap:round"/></g></svg></div>').join('') + '<div class="ID-kl">15.00</div>',
  txt: H => [{ r: [{ t: 'Tisdag eftermiddag.', s: 144 }], ut: H.bullar }, { r: [{ t: 'Bullarna ligger kvar.', s: 144, at: H.bullar }] }],
  init() { this.b = this.qa('.ID-b'); this.kl = this.q('.ID-kl'); },
  render(t, H) {
    this.b.forEach((e, i) => { const [x, y] = POS[i], s = W.key([[H.bullar - .3 + i * .05, .7, 'inOutSine'], [H.kvar + .1 + i * .05, -1]], t), su = .5 + .5 * Math.sin(t * 2.6 + i * .7), n = W.key([[.05 + i * .05, 0, 'outBack'], [.4 + i * .05, 1]], t);
      e.querySelector('.mu').setAttribute('d', 'M52 ' + (74 - s).toFixed(1) + 'Q60 ' + (74 + 6 * s).toFixed(1) + ' 68 ' + (74 - s).toFixed(1)); const b = (t + i * .9) % 2.9, k = b < .16 ? .14 : 1; for (const o of e.querySelectorAll('.oga')) o.setAttribute('ry', 4.6 * k);
      W.sty(e, x - 10, 976 + y, 0, n * (1 + su * .012), n * (1 - su * .03)); });
    W.pop(this.kl, t, .25, 1.3);
  },
});
