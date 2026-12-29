// Stämpelkortet på webben (tappass.se/t/… och /kort/…): typer, butikens färger och
// belöningslogik. Samma regler som appen (src/lib/tiers.js och theme.js i appens repo).

export type Tier = { at: number; text: string };

export type WebCard = {
  slug: string;
  name: string;
  area: string | null;
  ink: string | null;
  needed: number;
  reward: string | null;
  rewardShort: string | null;
  tiers: Tier[];
  minOrder?: number | null; // minsta ordervärde i kronor (null = ingen regel)
  website: string | null;
  logoVersion: number;
  stamps: number;
  pending: boolean;
  pendingTier: number | null;
  pendingReward: string | null;
  code: string | null;
  bonusUntil: string | null;
  rewardsRedeemed: number;
  savedKr: number;
  stores: { slug: string; name: string; area: string | null }[] | null;
};

export type TapResult = {
  ok: boolean;
  error?: string;
  stamps?: number;
  complete?: boolean;
  stamps_added?: number;
  bonus_applied?: boolean;
  quiet_applied?: boolean;
  carry_over?: number;
  retry_after_seconds?: number;
  retry_after_minutes?: number;
  code?: string;
  reward?: string;
  tier_at?: number;
  already?: boolean;
  expected?: string;
  got?: string;
  place?: { slug: string; name: string };
};

export type WebState = {
  ok?: boolean;
  error?: string;
  needsStart?: boolean;
  result?: TapResult | null;
  card: WebCard | null;
  wallet: { google: boolean; apple: boolean }; // kunden har ett Wallet-kort
  live?: { google: boolean; apple?: boolean; open?: number }; // knapparna visas för alla; open: ms innan Google Wallet öppnas av sig självt (0 = aldrig)
  app?: boolean; // kunden samlar i appen (stämplarna är flyttade)
};

// Finns kortet redan i telefonens Wallet? synced: Wallet-kortet visar samma antal som sidan.
export type InWallet = { ok: boolean; saved: boolean; synced: boolean; url?: string };

// Länken "Öppna kortet" på Wallet-kortet (tappass.se/w/…). other_card: webbläsaren har egna stämplar.
export type LinkState = {
  ok: boolean;
  slug?: string;
  linked?: boolean; // webbläsaren visade inte det här kortet förut
  merged?: boolean;
  error?: string;
  cards?: MoveCard[];
};

// Flytta till appen (tappass.se/flytta): engångskoden och korten som följer med
export type MoveCard = {
  slug: string;
  name: string;
  stamps: number;
  needed: number;
  pending: boolean;
};
export type MoveState = { ok: boolean; code?: string; cards?: MoveCard[]; error?: string };

// Serverfunktionerna (src/lib/wallet.functions.ts) bakom ett gränssnitt, så att sidorna
// kan visas med låtsasdata i test.
export type WebApi = {
  tap: (token: string, start: boolean) => Promise<WebState>;
  card: (slug: string) => Promise<WebState>;
  save: (slug: string, tier: number | null) => Promise<WebState>;
  cancel: (slug: string) => Promise<WebState>;
  redeem: (slug: string, token: string, tier: number | null) => Promise<WebState>;
  google: (slug: string) => Promise<{ ok: boolean; saveUrl?: string; error?: string }>;
  apple: (slug: string) => Promise<{ ok: boolean; passUrl?: string; error?: string }>;
  wallet: (slug: string, kind: WalletKind) => Promise<InWallet>;
};

export const NETWORK: WebState = {
  ok: false,
  error: "network",
  card: null,
  wallet: { google: false, apple: false },
};

// ── Butikens färger (appens tone()) ──────────────────────────────────────
export type Tone = {
  primary: string;
  container: string;
  deco: string;
  light: string;
  onContainer: string;
  muted: string;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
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
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  const hex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return ("#" + hex(r) + hex(g) + hex(b)).toUpperCase();
}
export function tone(ink: string | null | undefined): Tone {
  const key = hexToRgb(ink ?? "") ? (ink as string) : "#5D6B36";
  const [h, s, l] = rgbToHsl(...(hexToRgb(key) as [number, number, number]));
  const sat = (lo: number, hi: number) => (s < 0.08 ? s : clamp(s, lo, hi));
  return {
    primary: hslToHex(h, s, clamp(l, 0.18, 0.34)),
    container: hslToHex(h, sat(0.3, 0.48), 0.85),
    deco: hslToHex(h, sat(0.25, 0.42), 0.76),
    light: hslToHex(h, sat(0.25, 0.4), 0.92),
    onContainer: hslToHex(h, sat(0.3, 0.6), 0.12),
    muted: hslToHex(h, s < 0.08 ? s : 0.12, 0.3),
  };
}

// ── Minsta ordervärde ─────────────────────────────────────────────────────
// Butikens regel för en stämpel. Den visas bara: stämpeln har ingen koppling till kassan.
export const minOrder = (value: unknown): number | null =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 10000
    ? value
    : null;

export const formatKr = (kr: number) =>
  `${String(kr).replace(/\B(?=(\d{3})+$)/g, "\u00a0")}\u00a0kr`;

// ── Belöningar ───────────────────────────────────────────────────────────
export type RewardOption = { at: number; text: string; title: string; full: boolean };

// Alla belöningar på kortet, minst först: de mindre och sist huvudbelöningen
export function rewardOptions(card: WebCard): RewardOption[] {
  const needed = Math.max(1, card.needed || 1);
  return [
    ...(card.tiers || [])
      .filter((t) => t.at < needed)
      .map((t) => ({ at: t.at, text: t.text, title: t.text, full: false })),
    {
      at: needed,
      text: card.rewardShort || card.reward || "Belöning",
      title: card.reward || card.rewardShort || "Belöning",
      full: true,
    },
  ];
}

// Belöningar som kan lösas in nu. En sparad belöning är den enda som gäller.
export function readyOptions(card: WebCard): RewardOption[] {
  const all = rewardOptions(card);
  if (card.pending) {
    const at = card.pendingTier ?? card.needed;
    const o = all.find((x) => x.at === at) ?? all[all.length - 1];
    return [{ ...o, title: card.pendingReward || o.title, text: card.pendingReward || o.text }];
  }
  return all.filter((o) => o.at <= card.stamps);
}

// Den största belöningen som nåddes med det senaste tappet (added = stämplar det gav)
export function crossedReward(card: WebCard, added: number): RewardOption | null {
  const before = card.stamps - Math.max(1, added || 1);
  const crossed = rewardOptions(card).filter((o) => before < o.at && o.at <= card.stamps);
  return crossed.length ? crossed[crossed.length - 1] : null;
}

export const nextReward = (card: WebCard): RewardOption | null =>
  rewardOptions(card).find((o) => o.at > card.stamps) ?? null;

// Stämplar kvar på kortet när belöningen på nivå `at` löses in
export const carryAfter = (stamps: number, at: number) => Math.max(0, (stamps || 0) - (at || 0));

export const formatCode = (code: string | null | undefined) =>
  code && /^\d{6}$/.test(code) ? `${code.slice(0, 3)} ${code.slice(3)}` : (code ?? "");

export const clockText = (d: Date, seconds = false) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    hour: "2-digit",
    minute: "2-digit",
    ...(seconds ? { second: "2-digit" } : {}),
    hourCycle: "h23",
  })
    .format(d)
    .replace(/:/g, ".");

export type Platform = "android" | "ios" | "other";
export const platformOf = (ua: string): Platform =>
  /Android/i.test(ua) ? "android" : /iPhone|iPad|iPod/i.test(ua) ? "ios" : "other";

// Webbläsaren inuti en annan app (Snapchat, Instagram, Messenger …). Den kan inte öppna
// Wallet-kort på iPhone och är inte inloggad på Google på Android.
export function inAppBrowser(ua: string): boolean {
  if (
    /Snapchat|Instagram|FBAN|FBAV|FB_IAB|Messenger|musical_ly|BytedanceWebview|TikTok|LinkedInApp|Pinterest|Twitter/i.test(
      ua,
    )
  )
    return true;
  if (/iPhone|iPad|iPod/i.test(ua)) return !/Safari\//.test(ua);
  return /Android/i.test(ua) && /; wv\)/.test(ua);
}

// Vilken Wallet startsidan erbjuder innan första stämpeln. Servern avgör ändå om knappen visas på
// kortet (state.live: google_wallet_live och apple_wallet_live i databasen).
export type WalletKind = "google" | "apple";
const WALLET_START: Record<WalletKind, boolean> = { google: true, apple: true };
export function walletFor(platform: Platform, test: boolean): WalletKind | null {
  const kind = platform === "ios" ? "apple" : platform === "android" ? "google" : null;
  return kind && (test || WALLET_START[kind]) ? kind : null;
}

// Kortets egen länk (tappass.se/w/<kort>?k=<nyckel>) ur adressen till Apple-kortet, så att
// stämplarna följer med när kunden byter webbläsare.
export function cardLink(passUrl: string, origin: string, test: boolean): string | null {
  const m = /\/apple\/pass\/([a-f0-9]{32})\?k=([a-f0-9]{64})$/i.exec(passUrl);
  return m ? `${origin}/w/${m[1]}?k=${m[2]}${test ? "&wallet=test" : ""}` : null;
}

// Testläge för Wallet-knapparna innan de är på för alla: ?wallet=test slår på dem i den här
// webbläsaren (Google på Android och dator, Apple på iPhone), ?wallet=off stänger av dem.
export function walletTestFlag(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get("wallet");
    if (q === "test") window.localStorage.setItem("tappass.walletTest", "1");
    if (q === "off") window.localStorage.removeItem("tappass.walletTest");
    return window.localStorage.getItem("tappass.walletTest") === "1";
  } catch {
    return false;
  }
}

// Öppnar kortet i Google Wallet utan att kunden trycker. Som intent-länk stannar sidan kvar om telefonen
// säger nej; en vanlig https-länk hade då visat Googles webbsida.
export const intentUrl = (url: string) =>
  `intent://${url.replace(/^https:\/\//, "")}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;

// Sidan öppnades av stämpeln eller en länk, inte genom omladdning eller bakåtknappen
export function freshVisit(): boolean {
  try {
    const nav = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    return !nav || nav.type === "navigate";
  } catch {
    return true;
  }
}

// Byter adressen utan att ladda om. /t/<stämpel> stämplar varje gång sidan öppnas, så en gammal flik som
// laddades om nästa dag gav en stämpel utan besök. Routern byter ut history.replaceState på objektet,
// därför används webbläsarens egen.
export function replaceAddress(path: string) {
  try {
    History.prototype.replaceState.call(window.history, window.history.state, "", path);
  } catch {
    /* adressen får stå kvar */
  }
}

// Meddelandet på /kort/… efter att webbläsaren kopplats till kortet
export type CardNote = "linked" | "merged";
let cardNote: CardNote | null = null;
export const setCardNote = (note: CardNote | null) => {
  cardNote = note;
};
export const takeCardNote = () => {
  const note = cardNote;
  cardNote = null;
  return note;
};
