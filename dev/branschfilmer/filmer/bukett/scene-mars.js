const { seg } = kit;
W.scen(kit, 'mars', 'hemma', {
  css: '.ID-hus{position:absolute;left:150px;top:566px;width:780px;height:838px}.ID-kal{left:80px;top:1080px;width:280px;height:310px;overflow:hidden;text-align:center;transform-origin:50% 0}.ID-kal div{background:var(--b);color:var(--second);font-size:46px;font-weight:700;padding:16px 0}.ID-kal b{display:block;font-family:var(--display);font-size:150px;line-height:1.16;font-weight:700}.ID-lov{position:absolute;left:0;top:0;width:80px;height:80px}',
  html: () => W.golv + '<div class="ID-hus">' + W.hus('bukett', 'Din blomsterbutik', { s: 66 }) + '</div><div class="lapp ID-kal"><div>MARS</div><b>11</b></div><div class="ID-lov"><svg viewBox="0 0 80 80" style="width:100%;height:100%"><path d="M10 60C6 26 30 6 70 8 74 44 50 72 10 60z" style="fill:#E98BA1"/><path d="M14 58Q34 40 58 20" style="fill:none;stroke:#C95F78;stroke-width:4;stroke-linecap:round"/></svg></div>',
  txt: H => [{ r: [{ t: 'En vanlig torsdag i mars.', s: 124 }], ut: H.helt }, { r: [{ t: 'Helt tomt.', s: 176, at: H.helt }] }],
  init() { this.k = this.q('.ID-kal'); this.l = this.q('.ID-lov'); },
  render(t, H) {
    this.k.style.transform = 'rotate(' + (-5 + W.knock(t - .2, 1.8, 3) * 8).toFixed(2) + 'deg)'; this.k.style.opacity = seg(t, 0, .15);
    const u = t / 3.4; W.sty(this.l, -80 + 1300 * u, 1400 + Math.sin(u * 9) * 40 - Math.abs(Math.sin(u * 14)) * 60, u * 900, 1);
  },
});
