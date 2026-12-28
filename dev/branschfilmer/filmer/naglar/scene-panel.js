const { seg } = kit;
const H = W.H.panel, TRYCK = H.ser + .5, BJUD = H.ser, RAD = [['Stamgäst 1', 'Senast för 34 dagar sedan', 'rose'], ['Stamgäst 2', 'Senast för 41 dagar sedan', 'main'], ['Stamgäst 3', 'Senast för 52 dagar sedan', 'sand']];
kit.scene('panel', {
  init(kit) {
    kit.css('.panel-kort{position:absolute;left:76px;top:616px;width:928px;height:806px;border-radius:56px;background:color-mix(in srgb,var(--second) 45%,white);color:var(--ground);padding:46px 46px 0;box-shadow:0 60px 110px color-mix(in srgb,var(--ground) 32%,transparent),0 12px 26px color-mix(in srgb,var(--ground) 20%,transparent)}.panel-rub{font-size:46px;font-weight:700;margin:0 0 20px}'
      + '.panel-rad{position:relative;height:158px;border-top:2px solid color-mix(in srgb,var(--sand) 70%,transparent);display:flex;align-items:center;gap:30px}.panel-ans{position:relative;width:116px;height:116px;flex:none}.panel-rad b{display:block;font-size:46px;font-weight:700;line-height:1.15}.panel-rad span{font-size:36px;font-weight:500;color:color-mix(in srgb,var(--ground) 76%,var(--second))}'
      + '.panel-x2{position:absolute;right:0;top:24px;width:110px;height:110px;font-family:var(--display);font-weight:700;font-size:48px;color:var(--ground);display:grid;place-items:center}.panel-x2 i{position:relative;font-style:normal}.panel-knapp{position:absolute;left:46px;right:46px;bottom:44px;height:130px;border-radius:65px;background:var(--ground);color:var(--main);display:grid;place-items:center;font-size:48px;font-weight:700}.panel-knapp>*{grid-area:1/1}');
    const g = kit.h('<div class="ground"><div class="words top dark panel-ett"><h2 class="line" style="font-size:94px">Slutar en<br>stamkund komma?</h2></div><div class="words top dark panel-tva"><h2 class="line" style="font-size:128px">Då ser du det.</h2></div>'
      + '<div class="panel-kort"><p class="panel-rub">Vinn tillbaka</p>' + RAD.map(([a, b, f], i) => '<div class="panel-rad"><div class="panel-ans">' + W.gast('var(--' + f + ')') + '</div><div><b>' + a + '</b><span>' + b + '</span></div><div class="panel-x2 panel-x2' + i + '">' + W.kakaSvg('cookie9', 'var(--main)') + '<i>×2</i></div></div>').join('')
      + '<div class="panel-knapp"><span class="panel-fore">Ge 3 kunder en dubbelstämpel</span><span class="panel-efter">3 kunder fick en dubbelstämpel</span></div></div></div>');
    kit.stage.append(g); const q = s => g.querySelector(s), all = s => [...g.querySelectorAll(s)];
    this.kort = q('.panel-kort'); this.rad = all('.panel-rad'); this.ans = all('.panel-ans'); this.x2 = all('.panel-x2'); this.kn = q('.panel-knapp'); this.fore = q('.panel-fore'); this.efter = q('.panel-efter'); this.w = [q('.panel-ett'), q('.panel-tva')];
    W.bas(kit, this, g, 'panel', 'rosa');
  },
  render(t) {
    this.draw(t); const k = W.knock(t - TRYCK);
    this.kort.style.transform = 'translateY(' + (W.key([[0, 190, 'outExpo'], [.6, 0]], t) + k * 12).toFixed(1) + 'px) rotate(' + W.key([[0, 3, 'outExpo'], [.7, -1.2, 'inOutSine'], [3.94, .4]], t).toFixed(3) + 'deg)';
    this.rad.forEach((e, i) => { const h = .3 + i * .24; e.style.opacity = seg(t, h, h + .14); this.ans[i].style.transform = 'scale(' + W.key([[h, .4, 'outBack'], [h + .3, 1]], t).toFixed(3) + ')'; W.min(this.ans[i], -.7 + 1.7 * seg(t, TRYCK + .06 + i * .07, TRYCK + .2 + i * .07), t + i * .7); W.pop(this.x2[i], t, TRYCK + .05 + i * .07, 1.7); });
    this.kn.style.transform = 'scale(' + W.key([[BJUD, 1, 'inOutSine'], [BJUD + .3, 1.03, 'hold'], [TRYCK - .1, 1.03, 'outCubic'], [TRYCK, .94, 'outBack'], [TRYCK + .3, 1]], t).toFixed(4) + ')';
    const e = seg(t, TRYCK + .04, TRYCK + .1); this.fore.style.opacity = 1 - e; this.efter.style.opacity = e;
    W.pop(this.w[0], t, .05, 1.1); this.w[0].style.opacity *= W.ut(t, BJUD); W.pop(this.w[1], t, BJUD, 1.1);
  },
});
