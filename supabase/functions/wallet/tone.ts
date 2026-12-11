// Butikens färgpalett, samma uträkning som appens tone() i src/lib/theme.js.
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const hex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return ("#" + hex(r) + hex(g) + hex(b)).toUpperCase();
}

export const FALLBACK_INK = "#5D6B36";

export type Tone = {
  primary: string; container: string; deco: string; light: string; onContainer: string; muted: string;
};

export function tone(ink: string): Tone {
  const key = hexToRgb(ink) ? ink : FALLBACK_INK;
  const [h, s, l] = rgbToHsl(...(hexToRgb(key) as [number, number, number]));
  const sat = (lo: number, hi: number) => (s < 0.08 ? s : clamp(s, lo, hi));
  return {
    primary: hslToHex(h, s, clamp(l, 0.18, 0.34)),
    container: hslToHex(h, sat(0.30, 0.48), 0.85),
    deco: hslToHex(h, sat(0.25, 0.42), 0.76),
    light: hslToHex(h, sat(0.25, 0.40), 0.92),
    onContainer: hslToHex(h, sat(0.30, 0.60), 0.12),
    muted: hslToHex(h, s < 0.08 ? s : 0.12, 0.30),
  };
}
