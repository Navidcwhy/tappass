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
const DIM = { tpstampel: [22, 22, 4.5, -1, 4.6], telefon: [14, 18, .6, 0, 0], fraga: [20, 22, 4, -1, 4] };
const lista = [];   // things standing up this frame: drawn after everything flat, back to front
function sak(n, x, y, o = {}) { const z = o.z || 0, k = o.k ?? 1, al = o.a ?? 1; if (al <= 0 || k <= .01) return; lista.push({ n, x, y, z, k, al, d: o.d ?? y, skugga: o.skugga ?? 1 }); }
const lager = (d, f) => lista.push({ f, d });   // something drawn by hand at depth d, between the pictures
function ritaSaker() {
  const box = (s, dx = 0, dy = 0) => { const [b, h, cx, cy, cz] = DIM[s.n], [X, Y] = P(s.x + cx * s.k, s.y + cy * s.k, cz * s.k); return [X - b * s.k * cam.z / 2 + dx, Y - h * s.k * cam.z / 2 + dy, b * s.k * cam.z, h * s.k * cam.z]; };
  const syns = b => b[0] < W && b[1] < H && b[0] + b[2] > 0 && b[1] + b[3] > 0;
  for (const s of lista) { if (s.f) continue; const b = box(s, s.z * SX * cam.z, -s.z * SY * SE * cam.z); if (!syns(b) || !s.skugga) continue; g.globalAlpha = .92 * s.al * s.skugga * Math.exp(-s.z / 26); g.drawImage(valj(s.n + '_s', b[2]), ...b); }
  EFTER.forEach(f => f()); EFTER = []; lista.sort((a, b) => b.d - a.d);
  for (const s of lista) { if (s.f) { g.globalAlpha = 1; s.f(); g.globalAlpha = 1; continue; } const b = box(s, 0, -s.z * CE * cam.z); if (!syns(b)) continue; g.globalAlpha = s.al; g.drawImage(valj(s.n, b[2]), ...b); }
  g.globalAlpha = 1; lista.length = 0; OVAN.forEach(f => f()); OVAN = [];
}
// smaller copies for small sizes, so that a hundred things are quick and clean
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
let KORN; function korn() { KORN = document.createElement('canvas'); KORN.width = KORN.height = 512; const x = KORN.getContext('2d'), d = x.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + slump(i * .37) * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }
function ljus(t) {   // paper grain that follows the table, the window's light and a soft fall-off
  g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .55; const k = 1, ox = ((-cam.x * cam.z) % 512 + 512) % 512, oy = ((cam.y * SE * cam.z) % 512 + 512) % 512; for (let x = ox - 512; x < W; x += 512) for (let y = oy - 512; y < H; y += 512) g.drawImage(KORN, x, y); g.restore();
}
function fonster(t) { g.save(); g.globalCompositeOperation = 'multiply'; const s = Math.sin(t * .35) * 26; g.translate(540 + s, 960); g.transform(1, .34, -.62, 1, 0, 0); g.fillStyle = 'rgba(96,58,60,.17)'; g.filter = 'blur(16px)'; for (const x of [-1500, -620, 250, 1120]) g.fillRect(x, -2400, 74, 4800); g.fillRect(-2400, -430, 4800, 66); g.fillRect(-2400, 900, 4800, 66); g.filter = 'none'; g.restore();
  const v = g.createRadialGradient(400, 700, 500, 540, 960, 1350); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(60,24,10,.22)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
let KALLA = ''; const kalla = (t, a, b, farg, y = 1536) => { const o = seg(t, a, a + .3) * (1 - seg(t, b - .2, b)); if (o <= 0) return; g.save(); g.globalAlpha = o * .86; g.fillStyle = farg; g.font = '25px Mono'; g.textAlign = 'center'; g.fillText(KALLA, 540, y); g.restore(); g.textAlign = 'left'; };
const falla = (t, a, h = 26, d = .34) => t < a - d ? null : t < a ? h * (1 - E.inn((t - a + d) / d)) : Math.max(0, 1.5 * Math.exp(-9 * (t - a)) * Math.abs(Math.sin((t - a) * 17)));
const skak = (t, a, s = 1) => t < a ? 0 : s * Math.exp(-9 * (t - a)) * Math.cos((t - a) * 46);
function tint(n, farg) { const id = n + farg; if (!SP[id]) { const s = SP[n], c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = farg; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(s, 0, 0); SP[id] = c; SP[id + '_s'] = SP[n + '_s']; DIM[id] = DIM[n]; } return id; }
const pil = (x0, y0, x1, y1, w, f) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = f; g.lineCap = 'round'; g.stroke(); };
const dunk = (t, h, k) => t > h && t < h + .5 ? k * Math.exp(-9 * (t - h)) * Math.sin((t - h) * 52) : 0;
// key frames for the camera: [time, x, y, zoom, ease to the next]
function filma(K, t, d = 0) { const f = i => key(K.map(k => [k[0], k[i], k[4]]), t); cam.z = Math.exp(key(K.map(k => [k[0], Math.log(k[3]), k[4]]), t)); cam.x = f(1) + d * .5 / cam.z; cam.y = f(2) + d / cam.z; }
// centred words straight on the screen, for the dark scene
function ruttext(t, u, rader, cx, y0, s, ut) { const al = ut ? 1 - seg(t, ut - .14, ut) : 1; if (al <= 0) return; g.font = s + 'px Rub'; g.textBaseline = 'alphabetic'; rader.forEach((r, i) => { const m = g.measureText(' ').width, bb = r.map(w => g.measureText(w[0]).width), tot = bb.reduce((p, c) => p + c, 0) + m * (r.length - 1); let x = cx - tot / 2; r.forEach((w, j) => { const k = seg(t, w[1] - .05, w[1] + .14); g.globalAlpha = u * k * al; g.fillStyle = w[2] || '#F7EAD6'; g.fillText(w[0], x, y0 + i * s * .98 + 14 * (1 - E.ut(k))); x += bb[j] + m; }); }); g.globalAlpha = 1; }
// an ink stamp: word in a frame, pressed on the paper
function blackord(x, y, rot, s, ord, t0, t, farg = '#B3261A') { if (t < t0) return; const u = E.ut(seg(t, t0, t0 + .12)); plan(x, y, rot, () => { const q = 1 + .5 * (1 - u); g.scale(q * s / 100, q * s / 100); g.globalAlpha = .9 * u; g.font = '100px Rub'; g.textBaseline = 'middle'; g.textAlign = 'center'; const b = g.measureText(ord).width; g.strokeStyle = g.fillStyle = farg; g.lineWidth = 9; g.beginPath(); g.roundRect(-b / 2 - 34, -66, b + 68, 132, 18); g.stroke(); g.fillText(ord, 0, 6); g.textAlign = 'left'; }); g.globalAlpha = 1; }
// rings that spread from a stamp's tap
const ringar = (t, x, y, tap, r0, r1, farg = '198,231,76') => { for (let i = 0; i < 3; i++) { const u = seg(t, tap + i * .16, tap + 1.1 + i * .16); if (u > 0 && u < 1) plan(x, y, 0, () => { g.beginPath(); g.arc(0, 0, r0 + r1 * E.ut(u), 0, 7); g.lineWidth = .55 * (1 - u); g.strokeStyle = `rgba(${farg},${(1 - u).toFixed(2)})`; g.stroke(); }); } };
// a candle flame at a point in the air; luta leans it when the candle moves
function flamma(t, x, y, z, s, fro = 0, luta = 0, a = 1) { if (a <= 0) return; const [X, Y] = P(x, y, z), k = s * cam.z, f = 1 + .1 * Math.sin(t * 23 + fro * 5) + .07 * Math.sin(t * 37 + fro * 9), v = .1 * Math.sin(t * 9 + fro * 3) + luta; g.save(); g.translate(X, Y); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(0, -k * .5, 0, 0, -k * .5, k * 3.4); q.addColorStop(0, `rgba(255,190,90,${.5 * a})`); q.addColorStop(.3, `rgba(255,140,50,${.16 * a})`); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(-k * 3.5, -k * 4, k * 7, k * 7); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; g.transform(1, 0, -v, 1, 0, 0);
  for (const [w, h, c] of [[.36, 1.35, '#FF9A2E'], [.25, 1.0, '#FFCB4D'], [.13, .62, '#FFF6D2']]) { g.beginPath(); g.moveTo(0, k * .08); g.bezierCurveTo(k * w * 1.25, k * .05, k * w * .95, -k * h * .5 * f, 0, -k * h * f); g.bezierCurveTo(-k * w * .95, -k * h * .5 * f, -k * w * 1.25, k * .05, 0, k * .08); g.fillStyle = c; g.fill(); } g.restore(); }
// paper confetti thrown from a point, in screen space
function konfetti(t, t0, x, y, z, n = 60, kraft = 1) { const u = t - t0; if (u < 0 || u > 2.6) return; const [X, Y] = P(x, y, z), F = [C.lime, C.gul, '#FFF8EA', '#F2583A', '#F3A79B']; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (slump(i * 3.1) - .5) * 2.5, v = (620 + 900 * slump(i * 7.7)) * kraft, drag = (1 - Math.exp(-2.1 * u)) / 2.1, px = X + Math.cos(a) * v * drag + 26 * Math.sin(u * 5 + i), py = Y + Math.sin(a) * v * drag + 420 * u * u * .62; g.save(); g.translate(px, py); g.rotate(i + u * (slump(i) * 9 - 4)); g.scale(1, Math.cos(u * (6 + 7 * slump(i * 1.9)) + i)); g.globalAlpha = 1 - seg(u, 2, 2.6); g.fillStyle = F[i % 5]; g.fillRect(-11, -7, 22, 14); g.restore(); } g.globalAlpha = 1; }
// the phone with a full TapPass card; n = stamps now, av = stamps on the card, ny = when the last one landed
function telefon(px, py, k, o) { const { t, n, av, ny = 9e9, namn, bel, puls = 9e9 } = o; const nu = t >= ny ? n + 1 : n, kol = Math.ceil(av / 2);
  TEL = () => plan(px, py, 0, () => { const w = 11.6, h = 24.8; rr(-w / 2, -h / 2, w, h, .75); g.save(); g.clip(); g.globalAlpha = o.a ?? 1; g.fillStyle = '#F6EFE3'; g.fillRect(-w / 2, -h / 2, w, h); g.scale(.01, .01); g.textBaseline = 'alphabetic'; const T = (s, x, y, f, c, al = 'left') => { g.font = f; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); };
    T('9:41', -510, -1120, '62px Txt', C.svart); T('Dina kort', -510, -960, '120px Rub', C.svart); g.fillStyle = o.farg || C.gron; g.beginPath(); g.roundRect(-535, -880, 1070, 1130, 90); g.fill(); T(namn, -455, -725, '104px Rub', C.papper); T(nu + ' av ' + av, 455, -730, '84px Rub', C.lime, 'right');
    for (let i = 0; i < av; i++) { const dx = 780 / (kol - 1), x = -390 + (i % kol) * dx, y = -510 + Math.floor(i / kol) * 215, f = i < nu, pu = i === n ? E.bak(seg(t, ny, ny + .35)) : o.fyll ? E.bak(seg(t, o.fyll[0] + i * o.fyll[1], o.fyll[0] + i * o.fyll[1] + .3)) : 1; g.beginPath(); g.arc(x, y, 80, 0, 7); g.fillStyle = 'rgba(252,246,234,.14)'; g.fill(); if (f) { g.beginPath(); g.arc(x, y, 80 * pu, 0, 7); g.fillStyle = C.lime; g.fill(); g.beginPath(); g.moveTo(x - 34 * pu, y + 2); g.lineTo(x - 9 * pu, y + 28 * pu); g.lineTo(x + 36 * pu, y - 26 * pu); g.lineWidth = 17; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = o.farg || C.gron; g.stroke(); } else if (i === av - 1) T('gratis', x, y + 17, '50px Rub', C.papper, 'center'); }
    const q = 1 + .12 * Math.max(0, skak(t, puls, 1)); g.save(); g.translate(0, 90); g.scale(q, q); T(av - nu + ' kvar till ' + bel, 0, 30, (o.bs || 88) + 'px Rub', t >= ny ? C.lime : C.papper, 'center'); g.restore();
    for (const y of [310, 640]) { g.fillStyle = 'rgba(60,30,10,.09)'; g.beginPath(); g.roundRect(-535, y, 1070, 280, 80); g.fill(); g.beginPath(); g.arc(-400, y + 105, 52, 0, 7); g.fill(); g.beginPath(); g.roundRect(-310, y + 78, 420, 52, 26); g.fill(); } g.restore(); }, { z: .95 * k }); TELPOS = [px, py, k]; }
// the ending every film shares: want to know more, the stamp, the word to comment, a message
function slutscen(t, X, Y, ordn, dmtext, ok = 1) { const o = (w, n) => ord('slut', w, n), ko = o('kommentera'), vi = o('vi'), tp = o('tappass'), dm = o('skickar');
  text(X, Y + 11, [rad('Vill du', o('vill'), .2), rad('veta mer?', o('veta'), .2)], 7.2, { t, farg: C.papper, ut: vi - .02 }); text(X, Y + 17.2, [[...rad('Vi på', vi, .14), ...rad('TapPass', tp - .04, 0, C.lime)], rad('hjälper dig gärna.', o('hjälper'), .25)], 4.0, { t, farg: C.papper, ut: ko - .02 });
  const h = falla(t, tp + .05, 34, .36), up = E.inn(seg(t, ko - .3, ko + .1)); if (h != null && up < 1) { sak('tpstampel', X - 1.2, Y - 9.6, { z: h + 40 * up, k: 1.62 }); ringar(t, X - 1.2, Y - 9.6, tp + .05, 5.4, 9); }
  text(X, Y + 17.6, [rad('Kommentera', ko)], 4.6, { t, farg: C.papper }); const hk = falla(t, o(ordn) + .05, 24); if (hk != null) sak('ord', X - .2, Y + 2.6, { z: hk, k: ok });
  if (t > dm - .3) { const u = E.bak(seg(t, dm - .1, dm + .35)), q = seg(t, dm - .1, dm + .05); papper(X, Y - 9 - 7 * (1 - u), -.03, 20.5, 7.4, C.papper, .5 + 2 * (1 - q), .9, () => { g.save(); g.scale(.01, .01); g.textBaseline = 'alphabetic'; g.fillStyle = C.brun; g.font = '92px Mono'; g.fillText('Nytt meddelande', -930, -170); g.fillStyle = C.svart; g.font = '190px Rub'; g.fillText(dmtext, -930, 60); g.fillStyle = 'rgba(60,30,10,.14)'; g.fillRect(-930, 150, 1500, 26); g.fillRect(-930, 220, 1130, 26); g.restore(); }, { a: q }); }
  const l = seg(t, dm + .7, dm + 1.0); if (l > 0) { g.globalAlpha = l; g.drawImage(SP.logo, 540 - 190, 1380, 380, 98); g.globalAlpha = 1; } }
let TEL = null, TELPOS = null, EFTER = [], OVAN = [], EFTERLJUS = [], OVER = [];   // OVER: scenes drawn over the light, straight on the screen
function starta({ S, kamera, mark, forbered }) {
  window.rita = t => { kamera(t); mark(t); ljus(t); TEL = null; const i = TID.scen.findIndex(s => t < s[1] + s[2]), n = i < 0 ? TID.scen.length - 1 : i;
    for (const j of [n - 1, n, n + 1]) { const s = TID.scen[j]; if (!s || OVER.includes(s[0])) continue; if (j === n || (j === n - 1 && t < s[1] + s[2] + .55) || (j === n + 1 && t > s[1] - .6)) S[s[0]](t, s[1], s[1] + s[2]); }
    if (TEL) { const alla = lista.splice(0); const ov = OVAN; OVAN = []; sak('telefon', TELPOS[0], TELPOS[1], { k: TELPOS[2] }); ritaSaker(); OVAN = ov; TEL(); lista.push(...alla); }   // the phone lies flat: before what stands up
    ritaSaker(); fonster(t); EFTERLJUS.forEach(f => f()); EFTERLJUS = []; for (const n of OVER) { const s = TID.scen.find(s => s[0] === n); S[n](t, s[1], s[1] + s[2]); } };
  window.start = async () => { TID = await (await fetch('tid.json')).json(); const tom = () => Object.assign(document.createElement('canvas'), { width: 10, height: 10 }), im = async (n, f) => { const i = new Image(); i.src = f; try { await i.decode(); SP[n] = i; } catch { SP[n] = tom(); console.log('SAKNAS', f); } };
    await Promise.all([...Object.keys(DIM).flatMap(n => [im(n, 'sp/' + n + '.png'), im(n + '_s', 'sp/' + (n.startsWith('stolpe') ? 'stolpe0' : n) + '_s.png')]), im('logo', 'logo.svg')]); for (const f of ['Rub', 'Txt', 'Mono']) await document.fonts.load('40px ' + f, 'Åäö09'); korn(); forbered?.(); return TID.dur; };
}