// Google Wallet: stämpelkort som loyaltyClass (per ställe) och loyaltyObject (per kund).
// Tjänstekontots privata nyckel finns bara i Vault (se keys.ts).
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import { keyPair, settings } from "./keys.ts";
import { initialOf } from "./draw.ts";
import { FALLBACK_INK, tone } from "./tone.ts";

const API = "https://walletobjects.googleapis.com/walletobjects/v1";
const SCOPE = "https://www.googleapis.com/auth/wallet_object.issuer";
const enc = new TextEncoder();

export type GoogleCfg = { issuerId: string; email: string; key: CryptoKey; origins: string[] };

export async function config(sb: SupabaseClient): Promise<GoogleCfg | null> {
  const s = await settings(sb);
  if (!s.google_issuer_id || !s.google_sa_email) return null;
  const { privateKey } = await keyPair(sb, "google");
  return {
    issuerId: s.google_issuer_id,
    email: s.google_sa_email,
    key: privateKey,
    origins: ["https://tappass.se", "https://www.tappass.se"],
  };
}

// ── JWT och åtkomst ────────────────────────────────────────────────────
function b64url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function signJwt(key: CryptoKey, claims: Record<string, unknown>): Promise<string> {
  const head = b64url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const body = b64url(enc.encode(JSON.stringify(claims)));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(`${head}.${body}`));
  return `${head}.${body}.${b64url(new Uint8Array(sig))}`;
}

let token: { value: string; exp: number; email: string } | null = null;

async function accessToken(cfg: GoogleCfg): Promise<string> {
  if (token && token.email === cfg.email && token.exp > Date.now() + 60_000) return token.value;
  const now = Math.floor(Date.now() / 1000);
  const assertion = await signJwt(cfg.key, {
    iss: cfg.email, scope: SCOPE, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  });
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(`google_oauth ${res.status}: ${JSON.stringify(data)}`);
  token = { value: data.access_token, exp: Date.now() + (data.expires_in ?? 3600) * 1000, email: cfg.email };
  return token.value;
}

export async function gapi(cfg: GoogleCfg, method: string, path: string, body?: unknown) {
  const res = await fetch(API + path, {
    method,
    headers: { authorization: `Bearer ${await accessToken(cfg)}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text.slice(0, 500) }; }
  return { status: res.status, data };
}

function must(r: { status: number; data: any }, what: string) {
  if (r.status >= 300) throw new Error(`google_${what} ${r.status}: ${JSON.stringify(r.data?.error ?? r.data)}`);
  return r.data;
}

const id = (s: string) => encodeURIComponent(s);

// ── Kortets innehåll ───────────────────────────────────────────────────
const lang = (sv: string, en: string) => ({
  defaultValue: { language: "sv", value: sv },
  translatedValues: [{ language: "en", value: en }],
});

// ── Anrop ──────────────────────────────────────────────────────────────
// Meddelande med avisering på telefonen (Google tillåter högst tre per kort och dygn).
// Den får också telefonen att hämta kortet direkt; annars kan Google Wallet visa det gamla antalet länge.
export type Message = { header: string; body: string; en?: { header: string; body: string } };
export async function notify(cfg: GoogleCfg, objectId: string, m: Message) {
  const plain = { id: `m${Date.now()}`, header: m.header, body: m.body, messageType: "TEXT_AND_NOTIFY" };
  const send = (message: unknown) => gapi(cfg, "POST", `/loyaltyObject/${id(objectId)}/addMessage`, { message });
  if (!m.en) return send(plain);
  const r = await send({ ...plain, localizedHeader: lang(m.header, m.en.header), localizedBody: lang(m.body, m.en.body) });
  return r.status === 400 ? send(plain) : r;   // hellre på svenska än inte alls
}

// Kortet hos Google (hasUsers = någon har sparat det i sin Wallet)
export async function getObject(cfg: GoogleCfg, objectId: string) {
  const r = await gapi(cfg, "GET", `/loyaltyObject/${id(objectId)}`);
  return r.status === 404 ? null : must(r, "object_get");
}

export async function saveUrl(cfg: GoogleCfg, objectId: string): Promise<string> {
  const jwt = await signJwt(cfg.key, {
    iss: cfg.email,
    aud: "google",
    typ: "savetowallet",
    iat: Math.floor(Date.now() / 1000),
    origins: cfg.origins,
    payload: { loyaltyObjects: [{ id: objectId }] },
  });
  return `https://pay.google.com/gp/v/save/${jwt}`;
}

// ── Steg 2: riktiga kort (ett per kund och stämpelkort) ─────────────────
// Klassen = stämpelkortet hos ett ställe (eller en kedja), objektet = kundens kort.
// Utseendet räknas fram ur raden från load_wallet (samma som appen visar).

export type Tier = { at: number; text: string };

export type CardRow = {
  cafe: {
    id: string; slug: string; name: string; ink_color: string | null; stamps_needed: number;
    reward_text: string | null; reward_short: string | null; reward_tiers: Tier[] | null;
    website: string | null; area?: string | null; logo_version?: number | null;
    min_order_kr?: number | null;   // v24: minsta ordervärde för en stämpel (null = ingen regel)
  };
  stamps: number;
  pending: boolean;
  pending_tier: number | null;
  pending_reward: string | null;
};

export type PassState = {
  v: 2;                  // höjs när utseendet ändras, så att alla kort skrivs om
  n: number;             // stämplar som visas (högst of)
  of: number;
  status: "collecting" | "tier" | "full" | "saved";
  label: string;         // raden under stämplarna
  value: string;
  code: string | null;   // sparad kod (personalen kan skriva in den i panelen)
  ready: string | null;  // belöningen som är klar, t.ex. "full:9" eller "tier:5"
  min: number | null;    // minsta ordervärde (v24), så att korten skrivs om när butiken ändrar regeln
  // Bara i det sparade läget (wallet_passes.state), inte i jämförelsen sameState:
  notified?: string | null;            // belöningen som kunden fått en avisering om
  saved?: boolean;                     // Google: kortet är sparat i kundens Wallet (hasUsers)
  t?: number;                          // Apple: ändringstiden i ms
  say?: "stamp" | "ready" | null;      // Apple: aviseringen som kortet visar när iPhonen hämtar det
};

const REDEEM_HOW = "Håll telefonen mot TapPass-stämpeln i kassan och tryck Lös in. Visa sedan skärmen för personalen.";
const REDEEM_HOW_EN = "Hold your phone to the TapPass stamp at the counter and tap Redeem. Then show the screen to the staff.";

export function cardTiers(cafe: CardRow["cafe"]): Tier[] {
  const seen = new Set<number>();
  return (Array.isArray(cafe.reward_tiers) ? cafe.reward_tiers : [])
    .filter((t) => t && Number.isInteger(t.at) && t.at > 0 && t.at < cafe.stamps_needed && typeof t.text === "string" && t.text.trim())
    .filter((t) => (seen.has(t.at) ? false : (seen.add(t.at), true)))
    .sort((a, b) => a.at - b.at);
}

// Minsta ordervärde (v24) är butikens regel, inte en spärr. Samma ord som i appen (minorder.js).
export function minOrder(cafe: CardRow["cafe"]): number | null {
  const v = cafe.min_order_kr;
  return typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 10000 ? v : null;
}
export const formatKr = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0")}\u00a0kr`;
export const minOrderText = (kr: number) => `Köp för minst ${formatKr(kr)} ger en stämpel.`;

export const formatCode = (c: string) => (/^\d{6}$/.test(c) ? `${c.slice(0, 3)} ${c.slice(3)}` : c);

export function passState(row: CardRow, code: string | null): PassState {
  const cafe = row.cafe;
  const of = cafe.stamps_needed;
  const stamps = Math.max(0, Number(row.stamps) || 0);
  const n = Math.min(of, stamps);
  const main = cafe.reward_short || cafe.reward_text || "Belöning";
  const tiers = cardTiers(cafe);
  const reached = tiers.filter((t) => t.at <= stamps).pop() ?? null;
  const base = { v: 2 as const, n, of, code: row.pending ? code : null, min: minOrder(cafe) };
  if (row.pending) {
    return { ...base, status: "saved", label: "Sparad belöning", value: row.pending_reward || main, ready: null };
  }
  if (stamps >= of) return { ...base, status: "full", label: "Belöning klar", value: main, ready: `full:${of}` };
  if (reached) return { ...base, status: "tier", label: "Belöning klar", value: reached.text, ready: `tier:${reached.at}` };
  const next = tiers.find((t) => t.at > stamps) ?? { at: of, text: main };
  return { ...base, status: "collecting", label: `Vid ${next.at} stämplar`, value: next.text, ready: null };
}

export const sameState = (a: Partial<PassState> | null | undefined, b: PassState) =>
  !!a && a.v === b.v && a.n === b.n && a.of === b.of && a.status === b.status &&
  a.label === b.label && a.value === b.value && (a.code ?? null) === b.code && (a.min ?? null) === b.min;

// Ny avisering? En klar belöning går före en vanlig stämpel. stamped = stämplar som kunden just fick på
// webben (0 = stämpeln togs i appen, som visar den själv, eller något annat ändrades).
export function announce(prev: Partial<PassState> | null | undefined, want: PassState, stamped: number) {
  const before = prev?.notified ?? null;
  const say: "stamp" | "ready" | null = want.ready && want.ready !== before ? "ready" : stamped > 0 ? "stamp" : null;
  // Inlöst: nästa belöning aviseras igen
  const notified = say === "ready" ? want.ready : want.status === "collecting" ? null : before;
  return { say, notified };
}

const LABEL_EN: Record<string, string> = { "Belöning klar": "Reward ready", "Sparad belöning": "Saved reward" };
const labelEn = (sv: string) => LABEL_EN[sv] ?? sv.replace(/^Vid (\d+) stämplar$/, "At $1 stamps");

export function readyMessage(cafe: CardRow["cafe"], s: PassState): Message {
  return {
    header: `Belöning klar hos ${cafe.name}`,
    body: `${s.value}. Håll telefonen mot stämpeln i kassan och tryck Lös in.`,
  };
}
// "+1 stämpel hos Brasserie Jernet" · "Du har 2 av 9. Vid 3 stämplar: 10 % på maten."
export function stampMessage(cafe: CardRow["cafe"], s: PassState, stamped: number): Message {
  const two = stamped === 2;
  const value = s.value.replace(/[.!\s]+$/, "");
  return {
    header: `${two ? "+2 stämplar" : "+1 stämpel"} hos ${cafe.name}`,
    body: `Du har ${s.n} av ${s.of}. ${s.label}: ${value}.`,
    en: {
      header: `${two ? "+2 stamps" : "+1 stamp"} at ${cafe.name}`,
      body: `You have ${s.n} of ${s.of}. ${labelEn(s.label)}: ${value}.`,
    },
  };
}

export const classIdFor = (issuerId: string, cafeId: string) => `${issuerId}.card-${cafeId}`;
export const objectIdFor = (issuerId: string, serial: string) => `${issuerId}.${serial}`;

// Butikens logga om den finns, annars initialen i butikens färg (index.ts /img/logo.png)
export function logoUrl(cafe: CardRow["cafe"], base: string): string {
  const ink = (cafe.ink_color ?? FALLBACK_INK).replace("#", "");
  const v = Number(cafe.logo_version) || 0;
  return `${base}/img/logo.png?slug=${cafe.slug}&v=${v}&ink=${ink}&c=${encodeURIComponent(initialOf(cafe.name))}&d=2`;
}

// Bildens adress: d=2 är utseendets version, eftersom bilderna får sparas i ett år
export function stampsUrl(cafe: CardRow["cafe"], n: number, base: string): string {
  const ink = (cafe.ink_color ?? FALLBACK_INK).replace("#", "");
  const t = cardTiers(cafe).map((x) => x.at).join(".") || "0";
  return `${base}/img/stamps.png?ink=${ink}&n=${n}&of=${cafe.stamps_needed}&t=${t}&w=1032&h=336&d=2`;
}

export function cardClass(cafe: CardRow["cafe"], classId: string, base: string) {
  const t = tone(cafe.ink_color ?? "");
  const main = cafe.reward_text || cafe.reward_short || "Belöning";
  const rewards = [...cardTiers(cafe).map((x) => `${x.at} stämplar: ${x.text}`), `${cafe.stamps_needed} stämplar: ${main}`].join("\n");
  const min = minOrder(cafe);
  const links = [{ id: "tappass", uri: "https://tappass.se", description: "TapPass" }];
  if (cafe.website && /^https?:\/\/[^\s]+\.[^\s]+$/.test(cafe.website)) links.push({ id: "site", uri: cafe.website, description: cafe.name });
  return {
    id: classId,
    // Google visar issuerName som en liten rad och programName stort: stället ska synas mest
    issuerName: "TapPass stämpelkort",
    localizedIssuerName: lang("TapPass stämpelkort", "TapPass stamp card"),
    programName: cafe.name,
    programLogo: {
      sourceUri: { uri: logoUrl(cafe, base) },
      contentDescription: lang(cafe.name, cafe.name),
    },
    hexBackgroundColor: t.primary,
    countryCode: "SE",
    reviewStatus: "UNDER_REVIEW",
    multipleDevicesAndHoldersAllowedStatus: "ONE_USER_ALL_DEVICES",
    textModulesData: [
      { id: "rewards", header: "Belöningar", body: rewards, localizedHeader: lang("Belöningar", "Rewards") },
      ...(min ? [{
        id: "min", header: "Minsta köp", body: minOrderText(min), localizedHeader: lang("Minsta köp", "Minimum spend"),
        localizedBody: lang(minOrderText(min), `Spend at least ${formatKr(min)} to get a stamp.`),
      }] : []),
      {
        id: "how",
        header: "Så samlar du",
        body: "Håll telefonen mot TapPass-stämpeln i kassan. Kortet här uppdateras av sig självt.",
        localizedHeader: lang("Så samlar du", "How to collect"),
        localizedBody: lang(
          "Håll telefonen mot TapPass-stämpeln i kassan. Kortet här uppdateras av sig självt.",
          "Hold your phone to the TapPass stamp at the counter. This card updates by itself.",
        ),
      },
    ],
    linksModuleData: { uris: links },
  };
}

// Fälten som ändras när kunden stämplar eller löser in (PATCH skriver över just dessa)
export function cardObjectFields(cafe: CardRow["cafe"], s: PassState, base: string) {
  const texts: Record<string, unknown>[] = [];
  if (s.code) {
    texts.push({ id: "code", header: "Kod till personalen", body: formatCode(s.code),
      localizedHeader: lang("Kod till personalen", "Code for the staff") });
  }
  if (s.status !== "collecting") {
    texts.push({ id: "redeem", header: "Så löser du in", body: REDEEM_HOW,
      localizedHeader: lang("Så löser du in", "How to redeem"), localizedBody: lang(REDEEM_HOW, REDEEM_HOW_EN) });
  }
  return {
    state: "ACTIVE",
    loyaltyPoints: {
      label: "Stämplar",
      localizedLabel: lang("Stämplar", "Stamps"),
      balance: { string: `${s.n} av ${s.of}` },
    },
    secondaryLoyaltyPoints: { label: s.label, localizedLabel: lang(s.label, labelEn(s.label)), balance: { string: s.value } },
    heroImage: {
      sourceUri: { uri: stampsUrl(cafe, s.n, base) },
      contentDescription: lang(`${s.n} av ${s.of} stämplar`, `${s.n} of ${s.of} stamps`),
    },
    textModulesData: texts,
  };
}

export function cardObject(cafe: CardRow["cafe"], s: PassState, objectId: string, classId: string, base: string, openUrl: string) {
  return {
    id: objectId,
    classId,
    ...cardObjectFields(cafe, s, base),
    linksModuleData: { uris: [{ id: "open", uri: openUrl, description: "Öppna kortet",
      localizedDescription: lang("Öppna kortet", "Open the card") }] },
  };
}

// Klassen skrivs bara om när något i den har ändrats (namn, färg, belöningar, länkar)
export async function ensureClass(cfg: GoogleCfg, cls: ReturnType<typeof cardClass>) {
  const got = await gapi(cfg, "GET", `/loyaltyClass/${id(cls.id)}`);
  if (got.status === 404) return must(await gapi(cfg, "POST", "/loyaltyClass", cls), "class_insert");
  const cur = must(got, "class_get");
  const pick = (c: any) => JSON.stringify([
    c.issuerName, c.programName, c.hexBackgroundColor, c.programLogo?.sourceUri?.uri,
    (c.textModulesData ?? []).map((t: any) => [t.id, t.header, t.body]),
    (c.linksModuleData?.uris ?? []).map((u: any) => [u.id, u.uri, u.description]),
  ]);
  if (pick(cur) === pick(cls)) return cur;
  return must(await gapi(cfg, "PUT", `/loyaltyClass/${id(cls.id)}`, cls), "class_update");
}

// PATCH av kundens kort; finns objektet inte (404) skapas det.
// clear: ta bort gamla meddelanden ("Belöning klar" ska inte ligga kvar när den är inlöst).
export async function writeObject(cfg: GoogleCfg, obj: ReturnType<typeof cardObject>, clear = false) {
  const { id: objectId, classId: _c, linksModuleData: _l, ...fields } = obj;
  const r = await gapi(cfg, "PATCH", `/loyaltyObject/${id(objectId)}`, clear ? { ...fields, messages: [] } : fields);
  if (r.status === 404) return must(await gapi(cfg, "POST", "/loyaltyObject", obj), "object_insert");
  return must(r, "object_patch");
}
