// One table, one sun. World: x right, y away from the viewer, z up, all in centimetres.
const cv = document.getElementById('c'), g = cv.getContext('2d', { alpha: false }), W = 1080, H = 1920, EL = 52 * Math.PI / 180, SE = Math.sin(EL), CE = Math.cos(EL), SX = .878, SY = -.634;
const C = { gul: '#F2B632', bla: '#2643BE', gradde: '#F4EADA', rosa: '#F3A79B', gron: '#17443A', svart: '#1A120C', papper: '#FCF6EA', rod: '#E0482B', lime: '#C6E74C', limem: '#A6C92E', kaffe: '#2A1409', brun: '#6B3B1E' };
let TID, SP = {}, cam = { x: 0, y: 0, z: 40 };
const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, u) => a + (b - a) * u, seg = (t, a, b) => kl((t - a) / (b - a));
const E = { lin: u => u, ut: u => 1 - (1 - u) ** 3, utx: u => u >= 1 ? 1 : 1 - 2 ** (-10 * u), io: u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, inn: u => u ** 3, bak: u => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2, sin: u => .5 - .5 * Math.cos(Math.PI * u) };
const key = (k, t) => { if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) { const [a, v, e] = k[i], [b, w] = k[i + 1]; return e === 'hold' ? v : mix(v, w, E[e || 'io']((t - a) / (b - a))); } return k[k.length - 1][1]; };
const nm = s => s.toLowerCase().replace(/[^a-zåäöé0-9]/g, '');
// time of the n:th word w in scene s
const ord = (s, w, n = 1) => { for (const o of TID.ord) if (o[0] === s && nm(o[1]) === w && !--n) return o[2]; throw Error(s + ' ' + w); };
const scen = s => TID.scen.find(x => x[0] === s)[1];
const slump = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const P = (x, y, z = 0) => [W / 2 + (x - cam.x) * cam.z, H / 2 - ((y - cam.y) * SE + z * CE) * cam.z];
// what each picture shows: width, height in cm and the table point in its middle
const DIM = { kopp: [22, 18, 1.5, 0, 1], koppliten: [16, 15, 1, 0, 1], mugg: [26, 22, 5.5, -1.5, 3.4], tpstampel: [22, 22, 4.5, -1, 4.6], trastampel: [14, 14, 2.6, -.5, 2.4], telefon: [14, 18, .6, 0, 0], t156: [34, 17, 3.5, -1, 3], t127: [34, 17, 3.5, -1, 3], t108: [36, 22, 4, -1, 4], t10000: [44, 15, 3.5, -1, 3], t20: [40, 16, 3.5, -1, 3], ord: [42, 16, 3.5, -1, 3], fraga: [20, 22, 4, -1, 4] };
const lista = [];   // things standing up this frame: drawn after everything flat, back to front
function sak(n, x, y, o = {}) { const z = o.z || 0, k = o.k ?? 1, al = o.a ?? 1; if (al <= 0 || k <= .01) return; lista.push({ n, x, y, z, k, al, d: o.d ?? y, skugga: o.skugga ?? 1 }); }
function ritaSaker() {
  const box = (s, dx = 0, dy = 0) => { const [b, h, cx, cy, cz] = DIM[s.n], [X, Y] = P(s.x + cx * s.k, s.y + cy * s.k, cz * s.k); return [X - b * s.k * cam.z / 2 + dx, Y - h * s.k * cam.z / 2 + dy, b * s.k * cam.z, h * s.k * cam.z]; };
  const syns = b => b[0] < W && b[1] < H && b[0] + b[2] > 0 && b[1] + b[3] > 0;
  for (const s of lista) { const b = box(s, s.z * SX * cam.z, -s.z * SY * SE * cam.z); if (!syns(b) || !s.skugga) continue; g.globalAlpha = .92 * s.al * s.skugga * Math.exp(-s.z / 26); g.drawImage(valj(s.n + '_s', b[2]), ...b); }
  EFTER.forEach(f => f()); EFTER = []; lista.sort((a, b) => b.d - a.d);
  for (const s of lista) { const b = box(s, 0, -s.z * CE * cam.z); if (!syns(b)) continue; g.globalAlpha = s.al; g.drawImage(valj(s.n, b[2]), ...b); }
  g.globalAlpha = 1; lista.length = 0;
}
// smaller copies for small sizes, so that 108 cups are quick and clean
const mini = {}; function valj(n, bredd) { const im = SP[n]; let k = 1; while (im.width * k / 2 > bredd * 1.05 && k > 1 / 16) k /= 2; if (k === 1) return im; const id = n + k; if (!mini[id]) { let src = im, w = im.width, h = im.height; for (let q = 1; q > k; q /= 2) { const c = document.createElement('canvas'); c.width = Math.round(w / 2); c.height = Math.round(h / 2); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); src = c; w = c.width; h = c.height; } mini[id] = src; } return mini[id]; }
// draw on the table plane: f gets a context where one unit is one centimetre, y towards the viewer
function plan(x, y, rot, f, o = {}) { const c = Math.cos(rot), s = Math.sin(rot), Z = cam.z * (o.k ?? 1), [X, Y] = P(x, y, o.z || 0); g.save(); g.setTransform(Z * c, -Z * SE * s, Z * s, Z * SE * c, X, Y); f(g); g.restore(); }
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function papper(x, y, rot, w, h, farg, z, r, f, o = {}) {
  if ((o.a ?? 1) <= 0) return; const lyft = z + .12; g.globalAlpha = o.a ?? 1;
  plan(x + lyft * SX * .55, y + lyft * SY * .55, rot, () => { g.fillStyle = `rgba(38,16,4,${(.42 * Math.exp(-z / 9)).toFixed(3)})`; g.filter = z > .6 ? `blur(${Math.min(14, z * 1.2).toFixed(1)}px)` : 'none'; rr(-w / 2, -h / 2, w, h, r); g.fill(); g.filter = 'none'; }, o);
  plan(x, y, rot, () => { rr(-w / 2, -h / 2, w, h, r); g.fillStyle = farg; g.fill(); g.save(); g.clip(); f?.(g); g.restore(); }, { ...o, z }); g.globalAlpha = 1;
}
// words painted on the table; each appears on its own time. rader = [[[word, time, colour?], …], …]
function text(x, y, rader, s, o = {}) {
  const font = o.font || 'Rub', lh = s * (o.lh || 1.0), t = o.t, ut = o.ut != null ? 1 - seg(t, o.ut - .14, o.ut) : 1; if (ut <= 0) return;
  plan(x, y, o.rot || 0, () => { g.font = `100px ${font}`; g.textBaseline = 'alphabetic'; const k = s / 100; g.scale(k, k);
    rader.forEach((r, i) => { const m = g.measureText(' ').width, b = r.map(w => g.measureText(w[0]).width), tot = b.reduce((a, c) => a + c, 0) + m * (r.length - 1); let X = o.al === 'v' ? 0 : o.al === 'h' ? -tot : -tot / 2;
      r.forEach((w, j) => { const u = seg(t, w[1] - .05, w[1] + .13); if (u > 0) { g.save(); g.globalAlpha = u * ut * (o.a ?? 1); const q = 1 + .16 * (1 - E.ut(u)); g.translate(X + b[j] / 2, i * lh / k); g.scale(q, q); g.fillStyle = w[2] || o.farg || C.svart; g.fillText(w[0], -b[j] / 2, 0); g.restore(); } X += b[j] + m; }); }); });
}
const rad = (s, t0, steg = .0, farg) => s.split(' ').map((w, i) => [w.replaceAll('_', '\u00a0'), t0 + i * steg, farg]);
// ---- the two cards of the experiment
const RUTA = { a: { n: 10, kol: 5, farg: C.rod, w: 18, h: 11 }, b: { n: 12, kol: 6, farg: C.limem, w: 18, h: 11 } };
function ruta(k, i) { const R = RUTA[k], dx = (R.w - 2.4) / R.kol, c = i % R.kol, r = Math.floor(i / R.kol); return [-R.w / 2 + 1.2 + dx * (c + .5), -.35 + r * 3.5, Math.min(dx, 3.4) * .43]; }
function kort(k, x, y, rot, z, o = {}) {
  const R = RUTA[k]; papper(x, y, rot, R.w, R.h, C.papper, z, .7, () => {
    g.fillStyle = R.farg; g.fillRect(-R.w / 2, -R.h / 2, R.w, 2.35); g.fillStyle = k === 'a' ? C.papper : C.svart; g.textBaseline = 'middle'; g.save(); g.scale(.01, .01); g.font = '132px Rub'; g.textAlign = 'left'; g.fillText('Kaffekort', (-R.w / 2 + .9) * 100, (-R.h / 2 + 1.27) * 100); g.font = '66px Mono'; g.textAlign = 'right'; g.fillText(R.n + ' rutor', (R.w / 2 - .9) * 100, (-R.h / 2 + 1.24) * 100); g.restore();
    for (let i = 0; i < R.n; i++) { const [u, v, r] = ruta(k, i), p = o.puls ? o.puls(i) : 0; g.beginPath(); g.arc(u, v, r * (1 + .1 * p), 0, 7); g.fillStyle = p > 0 ? `rgba(242,182,50,${(.75 * p).toFixed(2)})` : 'rgba(60,30,10,.045)'; g.fill(); g.lineWidth = .09; g.setLineDash([.32, .2]); g.strokeStyle = 'rgba(60,30,10,.62)'; g.stroke(); g.setLineDash([]);
      if (i === R.n - 1) { g.save(); g.scale(.01, .01); g.textAlign = 'center'; g.fillStyle = C.brun; g.font = '62px Rub'; g.fillText('gratis', u * 100, v * 100 - 26); g.fillText('kaffe', u * 100, v * 100 + 34); g.restore(); }
      else if (o.nr) { const a = o.nr(i); if (a) { g.save(); g.scale(.01, .01); g.textAlign = 'center'; g.fillStyle = C.brun; g.globalAlpha = a[1]; g.font = '150px Rub'; g.fillText(a[0], u * 100, v * 100 + 8); g.restore(); } }
      const st = o.stampel ? o.stampel(i) : 0; if (st > 0) blackmarke(u, v, r * 1.02, st, i); }
    g.textAlign = 'left'; }, o); }
// the café's ink mark: a cup in a ring, a little worn
function blackmarke(u, v, r, a, i, farg = '#9A2B17') { g.save(); g.translate(u, v); g.rotate((slump(i + 3) - .5) * .5); g.scale(r, r); g.globalAlpha *= a; g.strokeStyle = g.fillStyle = farg; g.lineWidth = .13; g.beginPath(); g.arc(0, 0, .9, 0, 7); g.stroke(); g.lineWidth = .05; g.beginPath(); g.arc(0, 0, .75, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(-.42, -.2); g.lineTo(.32, -.2); g.quadraticCurveTo(.3, .36, -.05, .36); g.quadraticCurveTo(-.4, .36, -.42, -.2); g.fill(); g.lineWidth = .09; g.beginPath(); g.arc(.36, .02, .15, -1.5, 1.7); g.stroke(); g.fillRect(-.46, .44, .86, .07); g.lineWidth = .06; for (const d of [-.2, 0, .2]) { g.beginPath(); g.moveTo(d - .05, -.3); g.quadraticCurveTo(d + .07, -.42, d - .05, -.55); g.stroke(); }
  g.globalCompositeOperation = 'source-atop'; g.restore(); }
// ---- stations on the table
const ST = { hook: [0, 0], test: [120, 0], rut: [150, -150], kort: [0, -150], lopp: [-120, -150], kop: [-60, -320], mobil: [260, -320] };
function mark(t) {
  g.fillStyle = C.gul; g.fillRect(0, 0, W, H); const yta = (x0, y0, x1, y1, f) => { const [a, b] = P(x0, y1), [c, d] = P(x1, y0); g.fillStyle = f; g.fillRect(a, b, c - a, d - b); };
  yta(-200, -235, -60, 80, C.gradde); yta(-60, -235, 60, -75, C.gul); yta(-300, -480, 232, -235, C.rosa); yta(60, t < scen('kort') + .4 ? -330 : -285, 232, 70, C.bla); yta(232, -480, 420, -235, C.gron);
}
let KORN; function korn() { KORN = document.createElement('canvas'); KORN.width = KORN.height = 512; const x = KORN.getContext('2d'), d = x.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + slump(i * .37) * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }
function ljus(t) {   // paper grain that follows the table, the window's light and a soft fall-off
  g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .55; const k = 1, ox = ((-cam.x * cam.z) % 512 + 512) % 512, oy = ((cam.y * SE * cam.z) % 512 + 512) % 512; for (let x = ox - 512; x < W; x += 512) for (let y = oy - 512; y < H; y += 512) g.drawImage(KORN, x, y); g.restore();
}
function fonster(t) { g.save(); g.globalCompositeOperation = 'multiply'; const s = Math.sin(t * .35) * 26; g.translate(540 + s, 960); g.transform(1, .34, -.62, 1, 0, 0); g.fillStyle = 'rgba(96,58,60,.17)'; g.filter = 'blur(16px)'; for (const x of [-1500, -620, 250, 1120]) g.fillRect(x, -2400, 74, 4800); g.fillRect(-2400, -430, 4800, 66); g.fillRect(-2400, 900, 4800, 66); g.filter = 'none'; g.restore();
  const v = g.createRadialGradient(400, 700, 500, 540, 960, 1350); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(60,24,10,.22)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
const kalla = (t, a, b, farg, y = 1536) => { const o = seg(t, a, a + .3) * (1 - seg(t, b - .2, b)); if (o <= 0) return; g.save(); g.globalAlpha = o * .86; g.fillStyle = farg; g.font = '25px Mono'; g.textAlign = 'center'; g.fillText('Kivetz m.fl., Journal of Marketing Research, 2006', 540, y); g.restore(); g.textAlign = 'left'; };
const falla = (t, a, h = 26, d = .34) => t < a - d ? null : t < a ? h * (1 - E.inn((t - a + d) / d)) : Math.max(0, 1.5 * Math.exp(-9 * (t - a)) * Math.abs(Math.sin((t - a) * 17)));
const skak = (t, a, s = 1) => t < a ? 0 : s * Math.exp(-9 * (t - a)) * Math.cos((t - a) * 46);
let KOPAR;
// ten purchases in a row: the pause shrinks evenly to 80 % of the first one
const KXS = [-48]; for (let i = 0; i < 9; i++) KXS.push(KXS[i] + 17 * (1 - .2 * i / 8)); const KX = i => KXS[i], KT = i => ord('kop', 'ju') + .1 + (KXS[i] - KXS[0]) / (KXS[9] - KXS[0]) * 2.35;
function forbered() {
  // 108 guests, dealt at random
  KOPAR = Array.from({ length: 108 }, (_, i) => { const c = i % 12, r = Math.floor(i / 12); return { x: (c - 5.5) * 11.4, y: (4 - r) * 13.4, k: slump(i * 3.3 + 1) < .5 ? 'a' : 'b', d: Math.hypot((c - 5.5) * .8, r - 4) }; });
}
function kamera(t) {
  const s = scen, Tt = s('test'), Tk = s('kort'), Tl = s('lopp'), Tp = s('kop'), Tc = s('slutsats'), Tm = s('mobil'), Te = s('slut'), zut = ord('test', 'hundraåtta') - .35, k2 = ord('kort', 'det', 2) - .3, ut = ord('kort', 'alltså') - .3, ju = ord('kop', 'ju') - .35, tat = ord('kop', 'tätare');
  const K = [[0, 1.4, -3, 45, 'ut'], [1.1, 0, -.5, 40, 'lin'], [ord('hook', 'men') - .1, 0, -1.2, 41, 'io'], [ord('hook', 'ser') + .1, 0, -2, 43.5, 'lin'], [Tt - .35, 0, -2, 44.5, 'io'],
    [Tt + .35, 120, 0, 38, 'lin'], [zut, 120, -.6, 39.5, 'io'], [zut + .95, 150, -131, 7.6, 'lin'], [Tk - .4, 150, -132.5, 7.95, 'io'],
    [Tk + .3, 0, -141.5, 47, 'lin'], [k2, 0, -142, 48, 'io'], [k2 + .55, 0, -151.2, 45, 'lin'], [ut, 0, -151.6, 46, 'io'], [ut + .6, 0, -148.5, 38, 'lin'], [Tl - .35, 0, -148.5, 38.6, 'io'],
    [Tl + .35, -120, -150, 38, 'lin'], [Tp - .35, -120, -150, 39, 'io'], [Tp + .35, -60, -290, 36, 'lin'], [ju, -60, -290.5, 37, 'io'], [ju + .45, KX(0) + 5, -326, 34, 'lin'], [KT(9), KX(9) + 5, -326, 34, 'ut'], [KT(9) + .5, 98, -329, 34, 'lin'], [Tc - .55, 98, -329.4, 34.4, 'inn'],
    [Tc + .02, 107, -321.63, 420, 'hold'], [Tm - .5, 271.5, -338.63, 420, 'utx'], [Tm + .4, 260, -322, 41, 'lin'], [ord('mobil', 'där'), 260, -322, 42, 'io'], [ord('mobil', 'varje'), 260, -321, 46, 'lin'], [Te - .3, 260, -321, 47, 'io'], [Te + .3, 310, -330, 36, 'lin'], [ord('slut', 'kommentera') - .3, 310, -330, 37, 'io'], [ord('slut', 'kommentera') + .15, 310, -331, 39, 'ut'], [TID.dur, 310, -331, 40]];
  const f = i => key(K.map(k => [k[0], k[i], k[4]]), t); cam.x = f(1); cam.y = f(2); const lz = key(K.map(k => [k[0], Math.log(k[3]), k[4]]), t); cam.z = Math.exp(lz);
}
function tint(n, farg) { const id = n + farg; if (!SP[id]) { const s = SP[n], c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = farg; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(s, 0, 0); SP[id] = c; SP[id + '_s'] = SP[n + '_s']; DIM[id] = DIM[n]; } return id; }
const pil = (x0, y0, x1, y1, w, f) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = f; g.lineCap = 'round'; g.stroke(); };
const S = {
  hook(t, a, b) { const o = (w, n) => ord('hook', w, n), men = o('men'), ut = b;
    const in1 = E.utx(seg(t, -.42, .5)), in2 = E.utx(seg(t, -.34, .7)), pg = i => (t > o('gratis') - .1 && t < men) ? Math.max(0, Math.sin((t - o('gratis') + .1) * 5.2)) ** .7 * .9 : 0;
    kort('a', mix(-34, -1.2, in1), .5, mix(-.6, .05, in1), 3 * (1 - in1) + skak(t, .7, .05), { puls: i => i === 9 ? pg(i) : 0 }); kort('b', mix(36, 1.3, in2), -12.2, mix(.7, -.045, in2), 3 * (1 - in2), { puls: i => i === 11 ? pg(i) : 0, stampel: i => i < 2 ? 1 : 0 });
    text(0, 16.6, [rad('Två', -.2), rad('stämpelkort.', -.2)], 4.9, { t, ut: o('båda') - .05 });
    text(0, 16.6, [rad('Båda ger', o('båda'), .2), rad('gratis kaffe', o('gratis'), .4), rad('efter tio köp.', o('efter'), .3)], 4.3, { t, ut: men });
    text(0, 16.6, [[...rad('Men det ena', men, .28)], rad('blev fullt nästan', o('blev'), .22), rad('3 dagar snabbare.', o('tre'), .4, '#C22F14')], 3.45, { t, ut: o('ser') });
    text(0, 15.6, [rad('Ser du', o('ser'), .1), rad('vilket?', o('vilket'))], 5.4, { t, ut: b + .5 });
    const h = falla(t, o('vilket') + .02); if (h != null) sak('fraga', 9.6, -5.4, { z: h, k: .62 });
    sak('kopp', -11.4, -23.5, { k: .95 }); sak('trastampel', 11.4, -22.4); },
  test(t, a, b) { const o = (w, n) => ord('test', w, n), [X] = ST.test, sl = o('slumpmässigt'), z0 = o('hundraåtta');
    if (t < z0 + 1.2) { text(X, 17.6, [rad('Ett riktigt', o('ett') - .1, .1), rad('experiment.', o('experiment') - .1)], 5.2, { t, farg: C.papper });
      const u = E.utx(seg(t, a - .1, a + .7)); papper(X - .6, mix(-40, -6.4, u), mix(.3, -.07, u), 18.6, 23.5, '#FFFDF8', 2 * (1 - u), .1, () => { g.save(); g.scale(.01, .01); const T = (s, x, y, f, k) => { g.font = f; g.fillStyle = k; g.fillText(s, x, y); }; g.textBaseline = 'alphabetic'; T('JOURNAL OF MARKETING RESEARCH', -800, -990, '50px Mono', C.brun); g.textAlign = 'right'; T('FEBRUARI 2006', 800, -990, '50px Mono', C.brun); g.textAlign = 'left'; g.fillStyle = C.svart; g.fillRect(-800, -955, 1600, 9); T('The Goal-Gradient', -800, -800, '176px Rub', C.svart); T('Hypothesis', -800, -640, '176px Rub', C.svart); T('Resurrected', -800, -480, '176px Rub', C.svart); T('Kivetz, Urminsky & Zheng', -800, -370, '66px Txt', C.rod);
        for (const sx of [-800, 40]) for (let i = 0; i < 23; i++) { g.fillStyle = 'rgba(40,24,14,.20)'; g.fillRect(sx, -270 + i * 60, i % 7 === 6 ? 420 : 760 - slump(i + sx) * 40, 20); } g.restore(); });
      sak('mugg', X + 9.8, -17.5, { k: .95 }); }
    if (t > z0 - .3) { const [GX, GY] = ST.rut; KOPAR.forEach((p, i) => { const h = falla(t, z0 + .1 + p.d * .085, 60, .3); if (h == null) return; sak('koppliten', GX + p.x - 1, GY + p.y, { z: h, k: .78, d: GY + p.y });
        const d0 = o('varsitt') + p.d * .035, u = E.bak(seg(t, d0, d0 + .3)); if (t < d0) return; const klar = sl - .1 + slump(i * 7.7) * .75, kod = t > klar ? p.k : (Math.floor(t * 9 + slump(i) * 9) % 2 ? 'a' : 'b'), f = kod === 'a' ? C.rod : C.lime; papper(GX + p.x + 1.6, GY + p.y - 5.4, (slump(i * 5) - .5) * .3, 6 * u, 3.7 * u, C.papper, .1, .4, () => { g.fillStyle = f; g.fillRect(-3, -1.85, 6, 2.3); }); });
      const h = falla(t, z0 + .55, 60, .4); if (h != null) sak('t108', GX - 3, GY + 99, { z: h, k: 3.1 });
      EFTER.push(() => text(GX, GY + 84, [rad('gäster fick varsitt kort,', o('gäster'), .5), rad('helt slumpmässigt.', o('helt'), .2, C.gul)], 14, { t, farg: C.papper, ut: b + .5 })); } },
  kort(t, a, b) { const o = (w, n) => ord('kort', w, n), d2 = o('det', 2), al = o('alltså'), A = [-147.6, .02], B = [-160.2, -.02];
    const s1 = o('två') + .12, s2 = o('redan') + .1, rk = i => { const h = o('tio') + i * .075; return t > h && t < d2 ? Math.exp(-3.2 * (t - h)) : 0; }, tk = i => { const h = o('tolv') + i * .06; return t > h && t < s1 ? Math.exp(-4 * (t - h)) : 0; };
    const nr = f => i => { const n = f(i), h = al + .1 + n * .13; return n > 0 && t > h ? [n, seg(t, h, h + .1)] : null; }, np = f => i => { const n = f(i), h = al + .1 + n * .13; return n > 0 && t > h ? Math.exp(-3 * (t - h)) : 0; };
    kort('a', 0, A[0], A[1], .1, { puls: i => Math.max(rk(i), np(k => k + 1)(i)), nr: nr(k => k + 1) }); kort('b', 0, B[0], B[1], .1 + skak(t, s1, .06) + skak(t, s2, .06), { puls: i => Math.max(tk(i), np(k => k - 1)(i)), nr: nr(k => k - 1), stampel: i => i === 0 ? (t >= s1 ? 1 : 0) : i === 1 ? (t >= s2 ? 1 : 0) : 0 });
    text(0, -127, [rad('Det ena:', o('det'), .15), rad('tio tomma', o('tio'), .4, '#C22F14'), rad('rutor.', o('rutor') - .05, 0, '#C22F14')], 4.4, { t, ut: d2 - .15 });
    text(0, -134.4, [rad('Det andra: tolv.', d2, .35), rad('Men två är', o('men'), .22), rad('redan stämplade.', o('redan'), .3, '#4E6A00')], 3.3, { t, ut: al - .1 });
    text(0, -130.4, [rad('Exakt', o('exakt') - .1), rad('lika långt', o('lika'), .3), rad('kvar.', o('kvar') - .05)], 4.7, { t, ut: b + .4 });
    if (t > d2 + .1 && t < al + .3) { const c0 = ruta('b', 0), c1 = ruta('b', 1), wx = u => u[0], wy = u => B[0] - u[1], z = key([[d2 + .1, 26, 'ut'], [s1 - .3, 9, 'inn'], [s1, 0, 'hold'], [s1 + .1, 0, 'ut'], [s1 + .28, 6, 'io'], [s2 - .16, 6, 'inn'], [s2, 0, 'hold'], [s2 + .14, 0, 'io'], [s2 + .7, 30]], t), u = E.io(seg(t, s1 + .12, s2 - .1)), q = E.inn(seg(t, s2 + .2, s2 + .9)); sak('trastampel', mix(wx(c0), wx(c1), u) + 14 * q, mix(wy(c0), wy(c1), u), { z, k: .8, a: 1 - seg(t, s2 + .55, s2 + .8), d: -400 }); } },
  lopp(t, a, b) { const o = (w, n) => ord('lopp', w, n), [X, Y0] = ST.lopp, DG = 1.14, y = d => Y0 - 11.4 + d * DG, t0 = a + .2, t1 = o('sex') + .1, dag = 15.6 * E.lin(seg(t, t0, t1)), nA = o('femton') + .15, nB = o('tolv', 1) + .05, gp = o('sju') + .3;
    text(X, Y0 + 18.4, [rad('Så många dagar', a + .05, .08), rad('tog det att fylla kortet', a + .3, .08)], 3.1, { t, ut: gp });
    for (const d of [0, 4, 8, 12, 16]) plan(X, y(d), 0, () => { const u = E.ut(seg(t, a - .2 + d * .03, a + .3 + d * .03)); pil(-12.2 * u, 0, 12.2 * u, 0, .07, 'rgba(60,30,10,.28)'); g.save(); g.scale(.01, .01); g.globalAlpha = u; g.font = '92px Mono'; g.textAlign = 'center'; g.fillStyle = C.gradde; g.fillRect(-190, -60, 380, 120); g.fillStyle = 'rgba(60,30,10,.72)'; g.fillText(d ? 'dag ' + d : 'start', 0, 32); g.restore(); });
    for (const [k, x, slut, f] of [['a', -7, 15.6, C.rod], ['b', 7, 12.7, C.limem]]) { const d = Math.min(dag, slut); plan(X + x, y(0), 0, () => { g.fillStyle = 'rgba(60,30,10,.09)'; rr(-1.7, -16 * DG, 3.4, 16 * DG, 1.7); g.fill(); if (d > .05) { g.fillStyle = f; rr(-1.7, -d * DG - .6, 3.4, d * DG + .6, 1.7); g.fill(); } });
      kort(k, X + x, y(0) - 4.9, 0, .1, { k: .56, stampel: i => { const st = k === 'b' ? 2 : 0; return i < st || (i - st + 1) / 10 <= dag / slut + .001 ? 1 : 0; } });
      sak('koppliten', X + x - .5, y(d) + (d < slut ? .15 * Math.abs(Math.sin(t * 13)) : 0), { k: .5 }); }
    const hA = falla(t, nA), hB = falla(t, nB); if (hA != null) sak('t156', X - 8.2, y(15.6) - 5.4, { z: hA + 0, k: .6, d: y(15.6) - 9 }); if (hB != null) sak('t127', X + 5.8, y(12.7) - 5.4, { z: hB, k: .6, d: y(12.7) - 9 });
    text(X, Y0 + 18.4, [rad('Nästan 3 dagar', gp + .02, .14, '#4E6A00'), rad('snabbare.', gp + .5, 0, '#4E6A00')], 4.3, { t, ut: b + .5 });
    kalla(t, a + .6, gp, C.brun, 566); },
  kop(t, a, b) { const o = (w, n) => ord('kop', w, n), ju = o('ju'), X = -60;
    if (t < ju + .6) { text(X, -267.6, [rad('Forskarna följde', o('forskarna'), .3)], 3.6, { t, ut: ju - .1 }); const h = falla(t, o('tiotusen') + .15); if (h != null) sak('t10000', X - 2.2, -284, { z: h, k: .82 }); text(X, -292.6, [rad('kaffeköp', o('kaffeköp') - .1), rad('på samma café.', o('på'), .2)], 4.6, { t, ut: ju + .3, farg: C.svart });
      sak('kopp', X - 10, -309, { k: .9 }); sak('mugg', X + 8.6, -308, { k: .85 }); }
    if (t > ju - .4) { const y = -326; plan(KX(0), y - 4.2, 0, () => { for (let i = 0; i < 9; i++) { const u = E.ut(seg(t, KT(i), KT(i + 1))); if (u <= 0) continue; const x0 = KX(i) - KX(0) + .5, x1 = KX(i + 1) - KX(0) - .5; pil(x0, 0, mix(x0, x1, u), 0, .34, C.brun); pil(x0, -.7, x0, .7, .2, C.brun); if (u >= 1) pil(x1, -.7, x1, .7, .2, C.brun); } });
      for (let i = 0; i < 10; i++) { const h = falla(t, KT(i), 8, .2); if (h != null) sak('mugg', KX(i), y, { z: h, k: .82 }); }
      sak('kopp', 107, y, {}); const tt = [cam.x, cam.y + 690 / (cam.z * SE) - 3.4], sista = KT(9) + .1;
      if (t < b - .5) text(tt[0], tt[1], [rad('Ju närmare', ju, .2), rad('gratiskoppen,', o('gratiskoppen')), [], []], 4.3, { t, ut: o('desto') - .05 }); if (t < b - .42) text(tt[0], tt[1], [rad('desto tätare', o('desto'), .3), rad('kom de tillbaka.', o('kom', 2), .18)], 4.3, { t, ut: b - .4 });
      if (t > sista) { const u1 = E.utx(seg(t, sista, sista + .45)), u2 = E.utx(seg(t, sista + .3, sista + .8)); plan(84.4, -339.6, 0, () => { g.fillStyle = C.brun; rr(0, 0, 18 * u1, 2.1, .4); g.fill(); g.fillStyle = C.rod; rr(0, 4.7, 14.4 * u2, 2.1, .4); g.fill(); g.save(); g.scale(.01, .01); g.font = '118px Txt'; g.textBaseline = 'middle'; g.fillStyle = C.papper; g.globalAlpha = u1; g.fillText('Pausen i början', 60, 112); g.globalAlpha = u2; g.fillText('Pausen i slutet', 60, 582); g.restore(); });
        const h = falla(t, o('tätare') + .45 > sista + .55 ? o('tätare') + .45 : sista + .55, 18); if (h != null) sak('t20', 106.0, -346.4, { z: h, k: .46 }); EFTER.push(() => text(106.4, -349.7, [rad('kortare', o('kom', 2))], 2.3, { t, farg: C.svart, ut: b - .4 })); }
      kalla(t, sista, b - .5, C.brun, 1580); } },
  slutsats(t, a, b) { const o = (w, n) => ord('slutsats', w, n), u = seg(t, a - .16, a + .02) * (1 - seg(t, b - .5, b - .34)); if (u <= 0) return;
    g.globalAlpha = u; const q = g.createRadialGradient(430, 760, 80, 540, 960, 1250); q.addColorStop(0, '#4A2614'); q.addColorStop(.5, '#2C1409'); q.addColorStop(1, '#170A05'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    const R = 452, cx = 540, cy = 900, v = key([[a, 0, 'ut'], [a + .5, 0, 'hold'], [o('redan') - .1, 0, 'ut'], [o('redan') + .35, 2 / 12, 'hold'], [o('på') - .05, 2 / 12, 'ut'], [b - .4, 9 / 12]], t); g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const s = -Math.PI / 2 + i / 12 * 2 * Math.PI + .045, e = s + 2 * Math.PI / 12 - .09, f = kl(v * 12 - i), g0 = E.ut(seg(t, a + i * .03, a + .35 + i * .03)); g.lineWidth = 30; g.globalAlpha = u * g0; g.strokeStyle = 'rgba(190,122,66,.28)'; g.beginPath(); g.arc(cx, cy, R, s, e); g.stroke(); if (f > 0) { g.strokeStyle = C.lime; g.beginPath(); g.arc(cx, cy, R, s, mix(s, e, f)); g.stroke(); } }
    g.globalAlpha = u; const Tx = (rader, y0, s, ut) => { const al = ut ? 1 - seg(t, ut - .14, ut) : 1; if (al <= 0) return; g.font = s + 'px Rub'; g.textBaseline = 'alphabetic'; rader.forEach((r, i) => { const m = g.measureText(' ').width, bb = r.map(w => g.measureText(w[0]).width), tot = bb.reduce((p, c) => p + c, 0) + m * (r.length - 1); let x = cx - tot / 2; r.forEach((w, j) => { const k = seg(t, w[1] - .05, w[1] + .14); g.globalAlpha = u * k * al; g.fillStyle = w[2] || '#F7EAD6'; g.fillText(w[0], x, y0 + i * s * .98 + 14 * (1 - E.ut(k))); x += bb[j] + m; }); }); };
    Tx([rad('Det är inte', o('så') + .1, .12), rad('bara', o('bara')), rad('gratiskaffet.', o('gratiskaffet') - .05)], 820, 132, o('det', 2) - .05); Tx([rad('Det är', o('det', 2), .12), rad('känslan av', o('känslan'), .3), rad('att redan vara', o('att'), .2), rad('på väg.', o('på') - .02, .2, C.lime)], 748, 124); g.globalAlpha = 1; },
  mobil(t, a, b) { const o = (w, n) => ord('mobil', w, n), tap = o('varje') + .1, px = 256.4 + 1.75 * E.io(seg(t, tap - .55, tap)) - .25 * E.ut(seg(t, tap + .1, tap + .6)), py = -327.4, k = 1.5;
    text(260, -302.6, [rad('Kortet får plats', o('den') + .25, .18), rad('i mobilen.', o('mobilen') - .1, .1, C.lime)], 4.0, { t, farg: C.papper, ut: o('där') + .05 }); text(260, -302.6, [rad('Hur lite är kvar?', o('där') + .1, .1), rad('Det syns', o('gästen'), .2, C.lime), rad('varje gång.', o('varje'), .3, C.lime)], 3.3, { t, farg: C.papper, ut: b + .4 });
    for (let i = 0; i < 3; i++) { const u = seg(t, tap + i * .16, tap + 1.1 + i * .16); if (u > 0 && u < 1) plan(268, -324, 0, () => { g.beginPath(); g.arc(0, 0, 4 + 9 * E.ut(u), 0, 7); g.lineWidth = .5 * (1 - u); g.strokeStyle = `rgba(198,231,76,${(1 - u).toFixed(2)})`; g.stroke(); }); }
    TEL = () => plan(px, py, 0, () => { const w = 11.6, h = 24.8, n = t >= tap ? 9 : 8; rr(-w / 2, -h / 2, w, h, .75); g.save(); g.clip(); g.fillStyle = '#F6EFE3'; g.fillRect(-w / 2, -h / 2, w, h); g.scale(.01, .01); g.textBaseline = 'alphabetic'; const T = (s, x, y, f, c, al = 'left') => { g.font = f; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); };
      T('9:41', -510, -1120, '62px Txt', C.svart); T('Dina kort', -510, -960, '120px Rub', C.svart); g.fillStyle = C.gron; g.beginPath(); g.roundRect(-535, -880, 1070, 1130, 90); g.fill(); T('Ditt café', -455, -725, '104px Rub', C.papper); T(n + ' av 10', 455, -730, '84px Rub', C.lime, 'right');
      for (let i = 0; i < 10; i++) { const x = -390 + (i % 5) * 195, y = -510 + Math.floor(i / 5) * 215, f = i < n, pu = i === 8 ? E.bak(seg(t, tap, tap + .35)) : 1; g.beginPath(); g.arc(x, y, 80, 0, 7); g.fillStyle = 'rgba(252,246,234,.14)'; g.fill(); if (f) { g.beginPath(); g.arc(x, y, 80 * pu, 0, 7); g.fillStyle = C.lime; g.fill(); g.beginPath(); g.moveTo(x - 34 * pu, y + 2); g.lineTo(x - 9 * pu, y + 28 * pu); g.lineTo(x + 36 * pu, y - 26 * pu); g.lineWidth = 17; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = C.gron; g.stroke(); } else if (i === 9) T('gratis', x, y + 17, '50px Rub', C.papper, 'center'); }
      const q = 1 + .12 * Math.max(0, skak(t, o('kvar') - .1, 1)); g.save(); g.translate(0, 90); g.scale(q, q); T(10 - n + ' kvar till gratis kaffe', 0, 30, '92px Rub', n === 9 ? C.lime : C.papper, 'center'); g.restore();
      for (const y of [310, 640]) { g.fillStyle = 'rgba(60,30,10,.09)'; g.beginPath(); g.roundRect(-535, y, 1070, 280, 80); g.fill(); g.beginPath(); g.arc(-400, y + 105, 52, 0, 7); g.fill(); g.beginPath(); g.roundRect(-310, y + 78, 420, 52, 26); g.fill(); } g.restore(); }, { z: .95 * k });
    TELPOS = [px, py, k]; sak('tpstampel', 268, -324, { k: 1.2, z: Math.max(0, skak(t, tap, .16)) }); sak('kopp', 271.5, -343, {}); },
  slut(t, a, b) { const o = (w, n) => ord('slut', w, n), X = 310, Y = -331, ko = o('kommentera'), vi = o('vi'), tp = o('tappass'), dm = o('skickar');
    text(X, Y + 11, [rad('Vill du', o('vill'), .2), rad('veta mer?', o('veta'), .2)], 7.2, { t, farg: C.papper, ut: vi - .02 }); text(X, Y + 17.2, [[...rad('Vi på', vi, .14), ...rad('TapPass', tp - .04, 0, C.lime)], rad('hjälper dig gärna.', o('hjälper'), .25)], 4.0, { t, farg: C.papper, ut: ko - .02 });
    const h = falla(t, tp + .05, 34, .36), up = E.inn(seg(t, ko - .3, ko + .1)); if (h != null && up < 1) { sak('tpstampel', X - 1.2, Y - 9.6, { z: h + 40 * up, k: 1.62 }); for (let i = 0; i < 3; i++) { const u = seg(t, tp + .05 + i * .16, tp + 1.2 + i * .16); if (u > 0 && u < 1) plan(X - 1.2, Y - 9.6, 0, () => { g.beginPath(); g.arc(0, 0, 5.4 + 9 * E.ut(u), 0, 7); g.lineWidth = .6 * (1 - u); g.strokeStyle = `rgba(198,231,76,${(1 - u).toFixed(2)})`; g.stroke(); }); } }
    text(X, Y + 17.6, [rad('Kommentera', ko)], 4.6, { t, farg: C.papper }); const hk = falla(t, o('kaffe') + .05, 24); if (hk != null) sak('ord', X - .2, Y + 2.6, { z: hk, k: 1.0 });
    if (t > dm - .3) { const u = E.bak(seg(t, dm - .1, dm + .35)), q = seg(t, dm - .1, dm + .05); papper(X, Y - 9 - 7 * (1 - u), -.03, 20.5, 7.4, C.papper, .5 + 2 * (1 - q), .9, () => { g.save(); g.scale(.01, .01); g.textBaseline = 'alphabetic'; g.fillStyle = C.brun; g.font = '92px Mono'; g.fillText('Nytt meddelande', -930, -170); g.fillStyle = C.svart; g.font = '190px Rub'; g.fillText('Så gör vi på ett café', -930, 60); g.fillStyle = 'rgba(60,30,10,.14)'; g.fillRect(-930, 150, 1500, 26); g.fillRect(-930, 220, 1130, 26); g.restore(); }, { a: q }); }
    const l = seg(t, dm + .7, dm + 1.0); if (l > 0) { g.globalAlpha = l; g.drawImage(SP.logo, 540 - 190, 1380, 380, 98); g.globalAlpha = 1; } },
};
let TEL = null, TELPOS = null, EFTER = [];
window.rita = t => {
  kamera(t); mark(t); ljus(t); TEL = null; const i = TID.scen.findIndex(s => t < s[1] + s[2]), n = i < 0 ? TID.scen.length - 1 : i;
  for (const j of [n - 1, n, n + 1]) { const s = TID.scen[j]; if (!s || s[0] === 'slutsats') continue; const nara = j === n || (j === n - 1 && t < s[1] + s[2] + .55) || (j === n + 1 && t > s[1] - .6); if (nara) S[s[0]](t, s[1], s[1] + s[2]); }
  if (TEL) { // the phone lies flat: draw it before what stands up
    const alla = lista.splice(0); sak('telefon', TELPOS[0], TELPOS[1], { k: TELPOS[2] }); ritaSaker(); TEL(); lista.push(...alla); }
  ritaSaker(); fonster(t); const sl = TID.scen.find(s => s[0] === 'slutsats'); S.slutsats(t, sl[1], sl[1] + sl[2]);
};
window.start = async () => {
  TID = await (await fetch('tid.json')).json(); const im = async (n, f) => { const i = new Image(); i.src = f; await i.decode(); SP[n] = i; };
  await Promise.all([...Object.keys(DIM).flatMap(n => [im(n, 'sp/' + n + '.png').catch(() => { SP[n] = Object.assign(document.createElement('canvas'), { width: 10, height: 10 }); }), im(n + '_s', 'sp/' + n + '_s.png').catch(() => { SP[n + '_s'] = Object.assign(document.createElement('canvas'), { width: 10, height: 10 }); })]), im('logo', 'logo.svg')]);
  for (const f of ['Rub', 'Txt', 'Mono']) await document.fonts.load('40px ' + f, 'Åäö09'); korn(); forbered(); return TID.dur;
};
