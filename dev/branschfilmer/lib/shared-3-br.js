window.W ||= {};
W.BEST = (d, f, ex = '') => '<path d="' + d + '" style="fill:' + f + ';' + ex + '"/>';
const V = n => 'var(--' + n + ')', MIX = (a, p, b) => 'color-mix(in srgb,' + a + ' ' + p + '%,' + b + ')';
W.mix = MIX;
Object.assign(W.IK, {
  sax: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  nagellack: '<path d="M9.500 9V3.500a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V9"/><path d="M7 21.500a2 2 0 0 1-2-2V13a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v6.500a2 2 0 0 1-2 2z"/><path d="M5 15.500h14"/>',
  blomma: '<circle cx="12" cy="8.500" r="2.200"/><path d="M12 6.300a2.700 2.700 0 1 1 1.900 3.300M14 7.600a2.700 2.700 0 1 1-1 3.200M12.600 10.700a2.700 2.700 0 1 1-3-1.100M10 9.500a2.700 2.700 0 1 1 .4-3.300"/><path d="M12 13.500V22"/><path d="M12 19c-3 0-5-1.500-5.500-4 3 0 5 1.200 5.500 4z"/>',
});
// text rows of a scene: each block pops on its word and leaves when the next one comes
W.txt = (g, id, list) => {
  const e = list.map((b, i) => { const d = document.createElement('div'); d.className = 'words top' + (b.ljus ? '' : ' dark'); if (b.y) d.style.top = b.y + 'px'; d.style.gap = (b.gap ?? 12) + 'px';
    d.innerHTML = b.r.map(x => '<p class="line" style="font-size:' + (x.s ?? 120) + 'px;' + (x.c ? 'color:' + x.c + ';' : '') + (x.sans ? 'font-family:var(--sans);font-weight:600;letter-spacing:0;line-height:1.16;' : '') + 'text-wrap:balance">' + x.t + '</p>').join(''); g.append(d); return d; });
  return t => list.forEach((b, i) => { e[i].style.opacity = b.ut == null ? 1 : W.ut(t, b.ut); [...e[i].children].forEach((p, j) => W.pop(p, t, b.r[j].at ?? .03, j ? 1.14 : 1.1)); });
};
W.scen = (kit, id, set, def) => kit.scene(id, {
  init(kit) {
    const H = W.H[id], F = W.F, T = s => s.replaceAll('ID-', id + '-');
    if (def.css) kit.css(T(typeof def.css === 'function' ? def.css(H, F) : def.css));
    const g = kit.h('<div class="ground">' + T(def.html(H, F)) + '</div>'); kit.stage.append(g);
    this.q = s => g.querySelector(T(s)); this.qa = s => [...g.querySelectorAll(T(s))]; this.g = g;
    W.bas(kit, this, g, id, set, def.bas ?? {});
    this.txt = W.txt(g, id, def.txt(H, F)); def.init?.call(this, kit, H, F);
  },
  render(t) { this.draw(t, def.ljus?.(t, W.H[id]) ?? {}); this.txt(t); def.render.call(this, t, W.H[id], W.F); },
});
W.sty = (e, x, y, r = 0, s = 1, s2) => { e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + r.toFixed(2) + 'deg) scale(' + s.toFixed(4) + (s2 == null ? '' : ',' + s2.toFixed(4)) + ')'; };
W.kl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// a step: hops while it moves
W.steg = (t, hz = 6.4, h = 26) => -Math.abs(Math.sin(t * hz)) * h;

// ---- hair: back, then the face, then the fringe. L is where it ends, r how ragged it is
W.har = (fill, farg) => '<svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><path class="hb" style="fill:' + MIX(farg, 78, V('ground')) + '"/><path d="' + W.SH.cookie9 + '" style="fill:' + fill + '"/>'
  + '<ellipse class="oga" cx="38" cy="50" rx="3.600" ry="4.600" style="fill:var(--ground)"/><ellipse class="oga" cx="62" cy="50" rx="3.600" ry="4.600" style="fill:var(--ground)"/><circle cx="28" cy="61" r="4.600" style="fill:var(--accent);opacity:.26"/><circle cx="72" cy="61" r="4.600" style="fill:var(--accent);opacity:.26"/><path class="mun" style="fill:none;stroke:var(--ground);stroke-width:3.400;stroke-linecap:round"/>'
  + '<path class="hf" style="fill:' + farg + '"/><path class="hg" style="fill:none;stroke:' + MIX(farg, 70, 'white') + ';stroke-width:2.200;stroke-linecap:round;opacity:.55"/></svg>';
W.harl = (el, L, r, sv = 0) => {
  const n = 6, bot = []; for (let i = 0; i <= n; i++) { const x = 104 - i * 108 / n, u = i % 2 ? 1 : 0; bot.push([x + sv * (.4 + i % 3 * .2), L + (i === 0 || i === n ? -8 : 0) + u * r * (6 + i % 3 * 3) - (1 - u) * r * 2]); }
  const p = (a) => a.map(v => v.toFixed(2)).join(' ');
  let d = 'M50 -9C82 -9 104 12 105 42L' + p(bot[0]); for (let i = 1; i <= n; i++) { const a = bot[i - 1], b = bot[i]; d += 'Q' + p([(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 7 - r * 5]) + ' ' + p(b); } d += 'L-5 42C-4 12 18 -9 50 -9Z';
  el.querySelector('.hb').setAttribute('d', d);
  const f = 30 + r * 9;   // the fringe creeps down over the eyes
  el.querySelector('.hf').setAttribute('d', 'M-2 ' + (46 + r * 10).toFixed(1) + 'C-4 14 16 -10 50 -10C84 -10 104 14 102 ' + (46 + r * 10).toFixed(1) + 'C96 ' + (38 + r * 4) + ' 88 ' + (30 + r * 4) + ' 82 ' + (22 + r * 6) + 'C74 ' + (f + 4) + ' 58 ' + (f + 2) + ' 40 ' + (f - 6) + 'C34 ' + (f + 2) + ' 12 ' + (f + 4) + ' -2 ' + (46 + r * 10).toFixed(1) + 'Z');
  el.querySelector('.hg').setAttribute('d', 'M22 6C32 -1 46 -4 60 -2');
};
W.min2 = (el, m, t = 0) => { el.querySelector('.mun').setAttribute('d', 'M38 ' + (65 - 2 * m).toFixed(2) + 'Q50 ' + (65 + 11 * m).toFixed(2) + ' 62 ' + (65 - 2 * m).toFixed(2)); const b = (t + .7) % 2.7, k = b < .16 ? Math.max(.12, Math.abs(b - .08) / .08) : 1; for (const e of el.querySelectorAll('.oga')) e.setAttribute('ry', (4.6 * k).toFixed(2)); };

// ---- small things
W.kopp = (f = V('second'), a = V('b')) => '<g><path d="M0 26h92v34a34 34 0 0 1-34 34H34A34 34 0 0 1 0 60z" style="fill:' + f + '"/><path d="M92 36h10a18 18 0 0 1 0 36h-12" style="fill:none;stroke:' + f + ';stroke-width:11"/><rect x="0" y="26" width="92" height="12" style="fill:' + MIX(a, 80, V('ground')) + '"/><path d="M0 58h92v6H0z" style="fill:' + a + ';opacity:.85"/></g>';
W.mugg = (f = V('second'), a = V('b')) => '<g><path d="M8 22h76l-9 104a10 10 0 0 1-10 9H27a10 10 0 0 1-10-9z" style="fill:' + f + '"/><path d="M11 56h70l-4 42H15z" style="fill:' + a + '"/><rect x="0" y="6" width="92" height="20" rx="9" style="fill:' + MIX(V('ground'), 82, a) + '"/><rect x="12" y="-4" width="68" height="14" rx="6" style="fill:' + MIX(V('ground'), 72, a) + '"/></g>';
W.bullen = (c = '#D98E3C') => '<g><ellipse cx="60" cy="86" rx="58" ry="10" style="fill:var(--ground);opacity:.16"/><path d="M2 62C2 22 28 4 60 4s58 18 58 58c0 16-12 22-26 22H28C14 84 2 78 2 62z" style="fill:' + c + '"/><path d="M2 62C2 22 28 4 60 4s58 18 58 58c0 2 0 4-.6 6C112 40 90 22 60 22S8 40 2.600 68C2.200 66 2 64 2 62z" style="fill:white;opacity:.2"/><path d="M62 54c-10 0-16-8-12-16s20-10 28 0 4 28-14 30-34-8-32-26S52 14 68 14" style="fill:none;stroke:' + MIX(c, 52, '#4A2410') + ';stroke-width:7;stroke-linecap:round"/><g style="fill:#FFF8EA"><rect x="30" y="22" width="8" height="6" rx="2" transform="rotate(20 34 25)"/><rect x="88" y="30" width="8" height="6" rx="2" transform="rotate(-24 92 33)"/><rect x="58" y="8" width="8" height="6" rx="2"/><rect x="94" y="54" width="8" height="6" rx="2" transform="rotate(14 98 57)"/><rect x="18" y="50" width="8" height="6" rx="2" transform="rotate(-18 22 53)"/></g></g>';
W.limpa = (c = '#B9702E') => '<g><path d="M4 62C4 30 30 12 76 12s72 18 72 50c0 12-8 18-20 18H24C12 80 4 74 4 62z" style="fill:' + c + '"/><g style="stroke:#F7E3C3;stroke-width:6;stroke-linecap:round;opacity:.8"><path d="M44 26l14 26M72 20l14 30M100 24l12 26"/></g></g>';
W.lack = (c, k = V('ground')) => '<g><rect x="20" y="0" width="34" height="58" rx="9" style="fill:' + k + '"/><path d="M6 64a12 12 0 0 1 12-12h38a12 12 0 0 1 12 12v50a14 14 0 0 1-14 14H20a14 14 0 0 1-14-14z" style="fill:' + c + '"/><path d="M14 68a8 8 0 0 1 8-8h4v58h-4a8 8 0 0 1-8-8z" style="fill:white;opacity:.34"/></g>';
W.blom = (x, y, s, c, m = '#F3C74B', r = 0) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')"><path d="' + W.SH.flower8 + '" transform="translate(-50 -50)" style="fill:' + c + '"/><circle r="15" style="fill:' + m + '"/></g>';
// a bouquet in paper: 240 x 330
W.bukett = (a, b, c, papper = V('second')) => '<g><g style="fill:none;stroke:#3F7A4F;stroke-width:8;stroke-linecap:round"><path d="M120 210 70 90M120 210 120 60M120 210 172 92"/></g><g style="fill:#4E9160"><path d="M52 150q-34-14-44-50 40 4 52 40z"/><path d="M190 150q34-14 44-50-40 4-52 40z"/><path d="M96 78q-12-34 10-62 18 32 2 64z"/></g>' + W.blom(64, 96, .92, a, undefined, 10) + W.blom(176, 98, .92, b, undefined, -12) + W.blom(120, 58, 1, c, undefined, 5) + W.blom(120, 134, .84, a, undefined, 24)
  + '<path d="M34 150 120 330 206 150q-44 40-86 40t-86-40z" style="fill:' + papper + '"/><path d="M120 330 206 150q-44 40-86 40z" style="fill:var(--ground);opacity:.08"/><path d="M84 246q36 16 72 0l-6 18q-30 12-60 0z" style="fill:var(--b)"/></g>';
W.gn = (inner, x, y, s, r = 0) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')">' + inner + '</g>';

// ---- the shop front. The window dressing says which trade it is. 800 x 860
const FON = {
  frisor: () => '<ellipse cx="118" cy="132" rx="78" ry="104" style="fill:white;opacity:.85"/><ellipse cx="118" cy="132" rx="78" ry="104" style="fill:none;stroke:var(--b);stroke-width:12"/><path d="M76 96q18-34 48-44" style="fill:none;stroke:var(--bd);stroke-width:10;stroke-linecap:round"/><rect x="24" y="262" width="190" height="14" rx="7" style="fill:var(--b)"/>' + [['bd', 44], ['main', 84], ['b', 124], ['rose', 164]].map(([c, x], i) => '<rect x="' + x + '" y="' + (212 - i % 2 * 12) + '" width="28" height="' + (50 + i % 2 * 12) + '" rx="8" style="fill:var(--' + c + ')"/>').join('')
    + '<path d="M262 96h88a20 20 0 0 1 20 20v96H242v-96a20 20 0 0 1 20-20z" style="fill:var(--b)"/><rect x="226" y="204" width="160" height="40" rx="18" style="fill:' + MIX(V('b'), 74, V('ground')) + '"/><rect x="298" y="240" width="16" height="52" style="fill:var(--ground)"/><rect x="250" y="288" width="112" height="16" rx="8" style="fill:var(--ground)"/>',
  naglar: () => '<rect x="22" y="150" width="366" height="12" rx="6" style="fill:var(--b)"/><rect x="22" y="306" width="366" height="12" rx="6" style="fill:var(--b)"/>' + ['b', 'rose', 'main', 'accent', 'bd'].map((c, i) => W.gn(W.lack(V(c)), 34 + i * 72, 44, .82)).join('') + ['bd', 'accent', 'b', 'main', 'rose'].map((c, i) => W.gn(W.lack(V(c)), 34 + i * 72, 200, .82)).join(''),
  kaffe: () => [90, 300].map(x => '<path d="M' + x + ' 0V44" style="stroke:var(--ground);stroke-width:6"/><path d="M' + (x - 44) + ' 84q0-44 44-44t44 44z" style="fill:var(--b)"/><circle cx="' + x + '" cy="88" r="15" style="fill:#FFF3C4"/>').join('') + '<rect x="0" y="262" width="410" height="70" style="fill:' + MIX(V('b'), 82, V('ground')) + '"/><rect x="0" y="250" width="410" height="16" rx="8" style="fill:var(--b)"/>' + W.gn(W.kopp(), 40, 154, 1.04) + W.gn(W.kopp(V('main'), V('ground')), 176, 176, .8) + W.gn(W.mugg(), 306, 126, .92),
  bulle: () => [128, 262].map(y => '<rect x="12" y="' + y + '" width="386" height="14" rx="7" style="fill:var(--b)"/>').join('') + [0, 1, 2].map(i => W.gn(W.bullen(), 22 + i * 126, 44, .98)).join('') + W.gn(W.limpa(), 22, 184, 1.04) + W.gn(W.limpa('#C98238'), 214, 184, 1.04),
  bukett: () => [[60, '#E98BA1', '#F6C9D0', '#D9574A'], [205, '#F3C74B', '#FFF1C9', '#F39A48'], [350, '#B79AD8', '#E7DBF3', '#8B66B8']].map(([x, a, b, c], i) => '<g style="stroke:#3F7A4F;stroke-width:7;stroke-linecap:round"><path d="M' + x + ' 240 ' + (x - 30) + ' 130M' + x + ' 240 ' + (x + 32) + ' 126M' + x + ' 240V96"/></g>' + W.blom(x - 32, 128, .72, a) + W.blom(x + 34, 122, .72, b) + W.blom(x, 88, .82, c) + '<path d="M' + (x - 42) + ' 200h84l-12 104h-60z" style="fill:var(--' + ['b', 'second', 'b'][i] + ')"/>').join(''),
  lunch: () => '<path d="M205 0v58" style="stroke:var(--ground);stroke-width:6"/><path d="M135 112q0-58 70-58t70 58z" style="fill:var(--b)"/><circle cx="205" cy="118" r="18" style="fill:#FFF3C4"/><rect x="28" y="220" width="354" height="20" rx="10" style="fill:var(--b)"/><rect x="196" y="236" width="20" height="84" style="fill:' + MIX(V('b'), 74, V('ground')) + '"/><ellipse cx="112" cy="212" rx="58" ry="12" style="fill:white"/><path d="M72 206q40-54 80 0z" style="fill:var(--limedeep)"/><ellipse cx="298" cy="212" rx="58" ry="12" style="fill:white"/><path d="M258 206q40-54 80 0z" style="fill:#E0A33F"/>' };
W.hus = (bransch, skylt, o = {}) => '<svg viewBox="0 0 800 860" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible' + (o.css ? ';' + o.css : '') + '"><defs><linearGradient id="vagg' + (o.n ?? 0) + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + MIX(V('second'), 78, 'white') + '"/><stop offset="1" style="stop-color:' + MIX(V('second'), 72, V('bd')) + '"/></linearGradient><linearGradient id="ljus' + (o.n ?? 0) + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:#FFF6DC"/><stop offset="1" style="stop-color:#F7DFAE"/></linearGradient></defs>'
  + '<ellipse cx="400" cy="858" rx="470" ry="30" style="fill:var(--ground);opacity:.24"/><rect x="0" y="0" width="800" height="860" rx="44" style="fill:url(#vagg' + (o.n ?? 0) + ')"/>'
  + '<rect x="36" y="40" width="728" height="124" rx="32" style="fill:var(--b)"/><text class="skylt" x="400" y="125" text-anchor="middle" style="fill:var(--second);font-family:var(--display);font-weight:700;font-size:' + (o.s ?? 72) + 'px;letter-spacing:-.01em">' + skylt + '</text>'
  + '<rect x="52" y="338" width="436" height="358" rx="26" style="fill:' + MIX(V('b'), 88, V('ground')) + '"/><svg x="65" y="351" width="410" height="332" viewBox="0 0 410 332" class="fonster"><rect width="410" height="332" rx="16" style="fill:url(#ljus' + (o.n ?? 0) + ')"/>' + FON[bransch]() + '<path d="M0 0h120L0 210z" style="fill:white;opacity:.2"/></svg>'
  + '<rect x="40" y="690" width="460" height="24" rx="10" style="fill:var(--b)"/><rect x="0" y="776" width="800" height="84" rx="26" style="fill:' + MIX(V('bd'), 74, V('ground')) + '"/>'
  + '<path d="M536 860V364a26 26 0 0 1 26-26h164a26 26 0 0 1 26 26v496z" style="fill:' + MIX(V('b'), 84, V('ground')) + '"/><rect x="566" y="372" width="156" height="304" rx="16" style="fill:url(#ljus' + (o.n ?? 0) + ')"/><path d="M566 480V388a16 16 0 0 1 16-16h70z" style="fill:white;opacity:.3"/><circle cx="574" cy="728" r="13" style="fill:var(--main)"/>'
  + '<g class="oppet"><path d="M612 430l32-34 32 34" style="fill:none;stroke:var(--ground);stroke-width:4"/><rect x="586" y="428" width="116" height="52" rx="12" style="fill:var(--main)"/><text x="644" y="464" text-anchor="middle" style="fill:var(--ground);font-family:var(--sans);font-weight:700;font-size:30px">Öppet</text></g>'
  + '<path d="M20 304h760v22H20z" style="fill:var(--ground);opacity:.12"/>' + Array.from({ length: 10 }, (_, i) => '<path d="M' + (i * 80) + ' 190h80v92a40 40 0 0 1-80 0z" style="fill:' + (i % 2 ? MIX(V('second'), 60, 'white') : V('b')) + '"/>').join('') + '<path d="M0 190h800v20H0z" style="fill:var(--ground);opacity:.14"/></svg>';
W.golv = '<div class="gata"></div>';

// ---- confetti-like sparkles around a point
W.gnistor = (n, r0, r1) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + .3, r = r0 + (i * 37 % 10) / 10 * (r1 - r0); return [Math.cos(a) * r, Math.sin(a) * r * .86, 26 + i * 53 % 26]; });
W.gnista = '<svg viewBox="-50 -50 100 100" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><path d="M0-48C5-12 12-5 48 0 12 5 5 12 0 48-5 12-12 5-48 0-12-5-5-12 0-48z" style="fill:var(--main)"/></svg>';
W.kalla = t => '<p class="kalla">' + t + '</p>';
W.X = '<g transform="translate(24 24) scale(2.1667)" style="fill:none;stroke:var(--second);stroke-width:3.4;stroke-linecap:round"><path d="M6 6 18 18M18 6 6 18"/></g>';
// ---- a hand: g = weeks of growth 0..1, m = how much of the polish is on, per nail
const FING = [[96, 236, 0], [222, 150, 0], [348, 184, 0], [474, 292, 0]];
W.hand = () => '<svg viewBox="0 0 700 1000" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><defs><linearGradient id="hud" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:#F8D9BC"/><stop offset="1" style="stop-color:#E3AE87"/></linearGradient></defs>'
  + '<g style="fill:url(#hud)"><g transform="translate(640 640) rotate(38)"><rect x="-58" y="-250" width="116" height="380" rx="58"/></g><path d="M96 520h494v260q0 70-60 120v160H176V900q-80-60-80-160z"/>' + FING.map(([x, y]) => '<rect x="' + x + '" y="' + y + '" width="116" height="' + (640 - y) + '" rx="58"/>').join('') + '</g>'
  + '<g style="fill:none;stroke:#C98F68;stroke-width:5;stroke-linecap:round;opacity:.55">' + FING.map(([x, y]) => '<path d="M' + (x + 30) + ' ' + (y + 190) + 'q28 10 56 0"/>').join('') + '<path d="M150 640q180 60 340-10"/></g><path d="M150 940h406v120H150z" style="fill:var(--b)"/><rect x="136" y="912" width="434" height="56" rx="24" style="fill:' + MIX(V('b'), 72, 'white') + '"/>'
  + FING.map(([x, y], i) => '<g class="nag" transform="translate(' + (x + 58) + ' ' + (y + 96) + ')"><path class="nb" style="fill:#FBE6DA"/><path class="nl" style="fill:var(--b)"/><path class="ng" style="fill:none;stroke:white;stroke-width:9;stroke-linecap:round;opacity:.6"/></g>').join('') + '<g class="nag" transform="translate(755 512) rotate(38)"><path class="nb" style="fill:#FBE6DA"/><path class="nl" style="fill:var(--b)"/><path class="ng" style="fill:none;stroke:white;stroke-width:9;stroke-linecap:round;opacity:.6"/></g></svg>';
W.nagel = (el, i, m, g) => {   // base at y 0, the tip upward
  const n = el.querySelectorAll('.nag')[i], w = 40, L = 104 + g * 62, b = g * 46, f = (lo, hi) => 'M' + -w + ' ' + -lo + 'C' + -w + ' ' + (-lo + 20 * (lo < 4 ? 1 : .35)) + ' ' + w + ' ' + (-lo + 20 * (lo < 4 ? 1 : .35)) + ' ' + w + ' ' + -lo + 'V' + -(hi - 34) + 'C' + w + ' ' + -(hi + 4) + ' ' + -w + ' ' + -(hi + 4) + ' ' + -w + ' ' + -(hi - 34) + 'Z';
  n.querySelector('.nb').setAttribute('d', f(0, L)); const top = b + (L - b) * m; n.querySelector('.nl').setAttribute('d', m > .02 ? f(b, Math.max(b + 40, top)) : 'M0 0'); n.querySelector('.ng').setAttribute('d', m > .9 ? 'M-20 ' + -(b + 22) + 'V' + -(L - 46) : 'M0 0');
};
