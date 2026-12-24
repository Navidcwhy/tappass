// Ritar kortens bilder (stämpelrad och TapPass-märket) som PNG, utan bildbibliotek.
// Formerna ritas med avståndsfunktioner, så kanterna blir mjuka i alla storlekar.
import { zlibSync } from "npm:fflate@0.8.4";
import { CAP, GLYPHS } from "./glyphs.ts";
import { hexToRgb, tone } from "./tone.ts";

type Sdf = (x: number, y: number) => number;
type Box = [number, number, number, number];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class Canvas {
  readonly px: Float32Array; // rak (icke förmultiplicerad) RGBA, 0..1

  constructor(readonly w: number, readonly h: number, bg: string | null) {
    this.px = new Float32Array(w * h * 4);
    if (bg) {
      const [r, g, b] = rgb(bg);
      for (let i = 0; i < w * h; i++) {
        this.px[i * 4] = r; this.px[i * 4 + 1] = g; this.px[i * 4 + 2] = b; this.px[i * 4 + 3] = 1;
      }
    }
  }

  fill(sdf: Sdf, box: Box, color: string, alpha = 1) {
    const [sr, sg, sb] = rgb(color);
    const x0 = Math.max(0, Math.floor(box[0]) - 1), y0 = Math.max(0, Math.floor(box[1]) - 1);
    const x1 = Math.min(this.w, Math.ceil(box[2]) + 1), y1 = Math.min(this.h, Math.ceil(box[3]) + 1);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const cov = clamp01(0.5 - sdf(x + 0.5, y + 0.5)) * alpha;
        if (cov <= 0) continue;
        const i = (y * this.w + x) * 4;
        const da = this.px[i + 3];
        const oa = cov + da * (1 - cov);
        const k = da * (1 - cov);
        this.px[i] = (sr * cov + this.px[i] * k) / oa;
        this.px[i + 1] = (sg * cov + this.px[i + 1] * k) / oa;
        this.px[i + 2] = (sb * cov + this.px[i + 2] * k) / oa;
        this.px[i + 3] = oa;
      }
    }
  }

  // Bokstäver: slutna linjer, nollskild vindling (delarna i t.ex. A överlappar varandra).
  // Åtta underrader per rad och exakt bredd i sidled ger mjuka kanter utan mycket räknande.
  fillPolygon(contours: [number, number][][], color: string) {
    const [r, g, b] = rgb(color);
    const SUB = 8;
    const edges = contours.flatMap((c) => c.map((p, i) => [...p, ...c[(i + 1) % c.length]])).filter((e) => e[1] !== e[3]);
    const cov = new Float32Array(this.w);
    for (let y = 0; y < this.h; y++) {
      cov.fill(0);
      let any = false;
      for (let k = 0; k < SUB; k++) {
        const sy = y + (k + 0.5) / SUB;
        const xs = edges.filter((e) => (e[1] > sy) !== (e[3] > sy))
          .map((e) => [e[0] + ((sy - e[1]) * (e[2] - e[0])) / (e[3] - e[1]), e[3] > e[1] ? 1 : -1])
          .sort((p, q) => p[0] - q[0]);
        let w = 0;
        for (let i = 0; i + 1 < xs.length; i++) {
          w += xs[i][1];
          if (w === 0) continue;
          const x0 = Math.max(0, xs[i][0]), x1 = Math.min(this.w, xs[i + 1][0]);
          for (let x = Math.floor(x0); x < x1; x++) cov[x] += (Math.min(x + 1, x1) - Math.max(x, x0)) / SUB;
          any = true;
        }
      }
      if (!any) continue;
      for (let x = 0; x < this.w; x++) {
        const c = clamp01(cov[x]);
        if (c <= 0) continue;
        const i = (y * this.w + x) * 4;
        this.px[i] += (r - this.px[i]) * c;
        this.px[i + 1] += (g - this.px[i + 1]) * c;
        this.px[i + 2] += (b - this.px[i + 2]) * c;
      }
    }
  }

  png(): Uint8Array<ArrayBuffer> {
    const { w, h } = this;
    const raw = new Uint8Array(h * (1 + w * 4));
    for (let y = 0; y < h; y++) {
      const row = y * (1 + w * 4);
      raw[row] = 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, o = row + 1 + x * 4;
        raw[o] = Math.round(clamp01(this.px[i]) * 255);
        raw[o + 1] = Math.round(clamp01(this.px[i + 1]) * 255);
        raw[o + 2] = Math.round(clamp01(this.px[i + 2]) * 255);
        raw[o + 3] = Math.round(clamp01(this.px[i + 3]) * 255);
      }
    }
    const ihdr = new Uint8Array(13);
    const dv = new DataView(ihdr.buffer);
    dv.setUint32(0, w); dv.setUint32(4, h);
    ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
    return concat([
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", ihdr),
      chunk("IDAT", zlibSync(raw, { level: 6 })),
      chunk("IEND", new Uint8Array(0)),
    ]);
  }
}

function rgb(hex: string): [number, number, number] {
  const c = hexToRgb(hex) ?? [0, 0, 0];
  return [c[0] / 255, c[1] / 255, c[2] / 255];
}

// ── PNG ────────────────────────────────────────────────────────────────
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(parts: Uint8Array[]): number {
  let c = 0xffffffff;
  for (const p of parts) for (let i = 0; i < p.length; i++) c = CRC[(c ^ p[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const t = new TextEncoder().encode(type);
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  out.set(t, 4);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32([t, data]));
  return out;
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// ── Former (avstånd i pixlar, negativt = innanför) ─────────────────────
export const circle = (cx: number, cy: number, r: number): Sdf => (x, y) => Math.hypot(x - cx, y - cy) - r;

// cookie9 från appen: r(θ) = 44,5 + 5·cos(9θ) i en 100-ruta, flik rakt upp.
export function cookie(cx: number, cy: number, R: number, n = 9): Sdf {
  const base = (R * 44.5) / 49.5, amp = (R * 5) / 49.5;
  return (x, y) => {
    const dx = x - cx, dy = y - cy;
    const rho = Math.hypot(dx, dy);
    if (rho < 1e-6) return -base;
    const th = Math.atan2(dy, dx) + Math.PI / 2;
    const r = base + amp * Math.cos(n * th);
    const dr = -n * amp * Math.sin(n * th);
    return (rho - r) / Math.sqrt(1 + (dr / rho) ** 2);
  };
}

export function segment(ax: number, ay: number, bx: number, by: number, hw: number): Sdf {
  const vx = bx - ax, vy = by - ay, len2 = vx * vx + vy * vy;
  return (x, y) => {
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len2));
    return Math.hypot(x - ax - t * vx, y - ay - t * vy) - hw;
  };
}

export const union = (...fs: Sdf[]): Sdf => (x, y) => {
  let d = Infinity;
  for (const f of fs) d = Math.min(d, f(x, y));
  return d;
};

// Båge med runda ändar, vinklar i radianer (från a0 till a1 medurs i bildens koordinater).
export function arc(cx: number, cy: number, r: number, a0: number, a1: number, hw: number): Sdf {
  const e0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
  const e1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  return (x, y) => {
    const a = Math.atan2(y - cy, x - cx);
    if (a >= a0 && a <= a1) return Math.abs(Math.hypot(x - cx, y - cy) - r) - hw;
    return Math.min(Math.hypot(x - e0[0], y - e0[1]), Math.hypot(x - e1[0], y - e1[1])) - hw;
  };
}

export function roundRect(x0: number, y0: number, x1: number, y1: number, rr: number): Sdf {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 - rr, hy = (y1 - y0) / 2 - rr;
  return (x, y) => {
    const qx = Math.abs(x - cx) - hx, qy = Math.abs(y - cy) - hy;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
  };
}

// ── Stämplar ───────────────────────────────────────────────────────────
// Bock och paket som lucide-ikonerna i appen (Check och Gift), i en ruta på halva stämpelns storlek.
function drawCheck(c: Canvas, cx: number, cy: number, R: number, color: string) {
  const u = (2 * R) / 0.99 / 48; // 1 enhet i lucides 24-ruta
  const hw = (3.5 / 2) * u * 1.0;
  const p = (ix: number, iy: number): [number, number] => [cx + (ix - 12) * u, cy + (iy - 12) * u];
  const [a, b, d] = [p(4, 12), p(9, 17), p(20, 6)];
  c.fill(union(segment(a[0], a[1], b[0], b[1], hw), segment(b[0], b[1], d[0], d[1], hw)),
    [cx - R, cy - R, cx + R, cy + R], color);
}

function drawGift(c: Canvas, cx: number, cy: number, R: number, color: string) {
  const u = (2 * R) / 0.99 / 48;
  const hw = (2.4 / 2) * u;
  const p = (ix: number, iy: number): [number, number] => [cx + (ix - 12) * u, cy + (iy - 12) * u];
  const ring = (sdf: Sdf): Sdf => (x, y) => Math.abs(sdf(x, y)) - hw;
  const [l0, l1] = [p(3, 8), p(21, 12)];
  const lid = ring(roundRect(l0[0], l0[1], l1[0], l1[1], u));
  const [b0, b1] = [p(5, 12), p(19, 21)];
  const body = (x: number, y: number) => (y < b0[1] ? Infinity : Math.abs(roundRect(b0[0], b0[1] - 3 * u, b1[0], b1[1], 2 * u)(x, y)) - hw);
  const ribbon = segment(...p(12, 8), ...p(12, 21), hw);
  const bowL = (x: number, y: number) => {
    const [ox, oy] = p(7.5, 5.5);
    return y > p(0, 8)[1] ? Infinity : Math.abs(Math.hypot(x - ox, y - oy) - 2.5 * u) - hw;
  };
  const bowR = (x: number, y: number) => {
    const [ox, oy] = p(16.5, 5.5);
    return y > p(0, 8)[1] ? Infinity : Math.abs(Math.hypot(x - ox, y - oy) - 2.5 * u) - hw;
  };
  c.fill(union(lid, body, ribbon, bowL, bowR), [cx - R, cy - R, cx + R, cy + R], color);
}

export type StampOpts = { ink: string; filled: number; total: number; tiers?: number[]; w: number; h: number };

export function stampsPng(o: StampOpts): Uint8Array<ArrayBuffer> {
  const t = tone(o.ink);
  const total = Math.max(1, Math.min(20, Math.round(o.total)));
  const filled = Math.max(0, Math.min(total, Math.round(o.filled)));
  const tiers = new Set((o.tiers ?? []).filter((n) => n > 0 && n < total));
  const c = new Canvas(o.w, o.h, t.container);
  const rows = total <= 6 ? 1 : total <= 14 ? 2 : 3;
  const perRow = Math.ceil(total / rows);
  const cell = Math.min((o.w * 0.88) / perRow, (o.h * 0.84) / rows);
  const R = cell * 0.43;
  let i = 0;
  for (let row = 0; row < rows; row++) {
    const count = row < rows - 1 ? perRow : total - perRow * (rows - 1);
    const y = o.h / 2 + (row - (rows - 1) / 2) * cell;
    const x0 = (o.w - count * cell) / 2 + cell / 2;
    for (let k = 0; k < count; k++, i++) {
      const x = x0 + k * cell;
      const on = i < filled;
      c.fill(cookie(x, y, R), [x - R, y - R, x + R, y + R], on ? t.primary : t.deco);
      if (on) drawCheck(c, x, y, R, "#FFFFFF");
      else if (i + 1 === total || tiers.has(i + 1)) drawGift(c, x, y, R, t.primary); // sista rutan = huvudbelöningen
    }
  }
  return c.png();
}

export const initialOf = (name: string): string => {
  const ch = [...String(name ?? "").toUpperCase()].find((c) => c in GLYPHS);
  return ch ?? "";
};

// Butikens märke som i appen (CafeAvatar): initialen i en cookie9 i butikens färg. Google visar
// loggan i en cirkel, så formen hålls innanför den.
export function avatarPng(size: number, ink: string, initial: string): Uint8Array<ArrayBuffer> {
  const t = tone(ink);
  const c = new Canvas(size, size, t.light);
  const m = size / 2, R = size * 0.385;
  c.fill(cookie(m, m, R), [m - R, m - R, m + R, m + R], t.primary);
  const glyph = GLYPHS[initial];
  if (glyph) {
    const top = Math.max(...glyph.flatMap((g) => g.filter((_, i) => i % 2 === 1)));   // Å, Ä, Ö är högre
    const k = Math.min((R * 0.92) / CAP, (R * 1.12) / top);
    const xs = glyph.flatMap((g) => g.filter((_, i) => i % 2 === 0));
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const pts = glyph.map((g) => {
      const out: [number, number][] = [];
      for (let i = 0; i < g.length; i += 2) out.push([m + (g[i] - mid) * k, m - (g[i + 1] - Math.max(CAP, top) / 2) * k]);
      return out;
    });
    c.fillPolygon(pts, "#FFFFFF");
  }
  return c.png();
}

// TapPass-märket (lime punkt + två radarbågar) centrerat i en kvadrat.
export function markPng(size: number, opts: { bg: string | null; arc: string; dot?: string; pad?: number }): Uint8Array<ArrayBuffer> {
  const c = new Canvas(size, size, opts.bg);
  // Märkets ruta i appens 100-koordinater: x 13–94, y 7,5–87 → centrum (53,5; 47,25), bredd 81.
  const pad = opts.pad ?? 0.18;
  const s = (size * (1 - 2 * pad)) / 81;
  const tx = (v: number) => size / 2 + (v - 53.5) * s;
  const ty = (v: number) => size / 2 + (v - 47.25) * s;
  const cx = tx(30), cy = ty(70);
  c.fill(circle(cx, cy, 17 * s), [cx - 18 * s, cy - 18 * s, cx + 18 * s, cy + 18 * s], opts.dot ?? "#C6E84C");
  const a0 = Math.atan2(32.9 - 70, 45 - 30), a1 = Math.atan2(57.6 - 70, 68 - 30);
  c.fill(union(arc(cx, cy, 40 * s, a0, a1, 5 * s), arc(cx, cy, 62 * s, a0, a1, 5 * s)),
    [0, 0, size, size], opts.arc);
  return c.png();
}
