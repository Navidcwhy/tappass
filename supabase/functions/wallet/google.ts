// Google Wallet: stämpelkort som loyaltyClass (per ställe) och loyaltyObject (per kund).
// Tjänstekontots privata nyckel finns bara i Vault (se keys.ts).
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import { keyPair, settings } from "./keys.ts";
import { tone } from "./tone.ts";

const API = "https://walletobjects.googleapis.com/walletobjects/v1";
const SCOPE = "https://www.googleapis.com/auth/wallet_object.issuer";
const enc = new TextEncoder();

export type GoogleCfg = { issuerId: string; email: string; key: CryptoKey; origins: string[] };

export type Cafe = {
  slug: string;
  name: string;
  ink_color: string | null;
  stamps_needed: number;
  reward_text: string | null;
  reward_short: string | null;
  reward_tiers: { at: number; text: string }[] | null;
  website: string | null;
};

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

export function tiersOf(cafe: Cafe): { at: number; text: string }[] {
  return (cafe.reward_tiers ?? [])
    .filter((t) => Number.isInteger(t.at) && t.at > 0 && t.at < cafe.stamps_needed && t.text)
    .sort((a, b) => a.at - b.at);
}

export function stampsUrl(base: string, cafe: Cafe, filled: number): string {
  const ink = (cafe.ink_color ?? "#5D6B36").replace("#", "");
  const t = tiersOf(cafe).map((x) => x.at).join(".") || "0";
  return `${base}/img/stamps.png?ink=${ink}&n=${filled}&of=${cafe.stamps_needed}&t=${t}&w=1032&h=336`;
}

function nextReward(cafe: Cafe, filled: number): { at: number; text: string } {
  const main = { at: cafe.stamps_needed, text: cafe.reward_short || cafe.reward_text || "Belöning" };
  return tiersOf(cafe).find((t) => t.at > filled) ?? main;
}

export function loyaltyClass(cafe: Cafe, classId: string, base: string) {
  const t = tone(cafe.ink_color ?? "");
  const rewards = [
    ...tiersOf(cafe).map((x) => `${x.at} stämplar: ${x.text}`),
    `${cafe.stamps_needed} stämplar: ${cafe.reward_text || cafe.reward_short || "Belöning"}`,
  ].join("\n");
  const links = [{ id: "tappass", uri: "https://tappass.se", description: "TapPass" }];
  if (cafe.website && /^https?:\/\//.test(cafe.website)) links.push({ id: "site", uri: cafe.website, description: cafe.name });
  return {
    id: classId,
    issuerName: cafe.name,
    programName: "Stämpelkort",
    localizedProgramName: lang("Stämpelkort", "Stamp card"),
    programLogo: {
      sourceUri: { uri: `${base}/img/mark.png?s=660&bg=FFFFFF` },
      contentDescription: lang("TapPass", "TapPass"),
    },
    hexBackgroundColor: t.primary,
    countryCode: "SE",
    reviewStatus: "UNDER_REVIEW",
    multipleDevicesAndHoldersAllowedStatus: "ONE_USER_ALL_DEVICES",
    textModulesData: [
      { id: "rewards", header: "Belöningar", body: rewards, localizedHeader: lang("Belöningar", "Rewards") },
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

export function loyaltyObject(cafe: Cafe, objectId: string, classId: string, filled: number, base: string) {
  const total = cafe.stamps_needed;
  const n = Math.max(0, Math.min(total, filled));
  const next = nextReward(cafe, n);
  const done = n >= total;
  return {
    id: objectId,
    classId,
    state: "ACTIVE",
    loyaltyPoints: {
      label: "Stämplar",
      localizedLabel: lang("Stämplar", "Stamps"),
      balance: { string: `${n} av ${total}` },
    },
    secondaryLoyaltyPoints: done
      ? { label: "Belöning", localizedLabel: lang("Belöning", "Reward"), balance: { string: "Klar att lösa in" } }
      : { label: `Vid ${next.at}`, localizedLabel: lang(`Vid ${next.at}`, `At ${next.at}`), balance: { string: next.text } },
    heroImage: {
      sourceUri: { uri: stampsUrl(base, cafe, n) },
      contentDescription: lang(`${n} av ${total} stämplar`, `${n} of ${total} stamps`),
    },
  };
}

// ── Anrop ──────────────────────────────────────────────────────────────
export async function upsertClass(cfg: GoogleCfg, cls: { id: string }) {
  const got = await gapi(cfg, "GET", `/loyaltyClass/${id(cls.id)}`);
  if (got.status === 404) return must(await gapi(cfg, "POST", "/loyaltyClass", cls), "class_insert");
  must(got, "class_get");
  return must(await gapi(cfg, "PUT", `/loyaltyClass/${id(cls.id)}`, cls), "class_update");
}

export async function getObject(cfg: GoogleCfg, objectId: string) {
  const got = await gapi(cfg, "GET", `/loyaltyObject/${id(objectId)}`);
  if (got.status === 404) return null;
  return must(got, "object_get");
}

export async function insertObject(cfg: GoogleCfg, obj: { id: string }) {
  return must(await gapi(cfg, "POST", "/loyaltyObject", obj), "object_insert");
}

export async function patchObject(cfg: GoogleCfg, objectId: string, patch: Record<string, unknown>) {
  return must(await gapi(cfg, "PATCH", `/loyaltyObject/${id(objectId)}`, patch), "object_patch");
}

// Meddelande med avisering på telefonen (Google tillåter högst tre per kort och dygn).
export async function notify(cfg: GoogleCfg, objectId: string, header: string, body: string) {
  return gapi(cfg, "POST", `/loyaltyObject/${id(objectId)}/addMessage`, {
    message: { id: `m${Date.now()}`, header, body, messageType: "TEXT_AND_NOTIFY" },
  });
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
    website: string | null; area?: string | null;
  };
  stamps: number;
  pending: boolean;
  pending_tier: number | null;
  pending_reward: string | null;
};

export type PassState = {
  v: 1;
  n: number;             // stämplar som visas (högst of)
  of: number;
  status: "collecting" | "tier" | "full" | "saved";
  label: string;         // raden under stämplarna
  value: string;
  code: string | null;   // sparad kod (personalen kan skriva in den i panelen)
  ready: string | null;  // belöningen som är klar, t.ex. "full:9" eller "tier:5"
  notified?: string | null;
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

export const formatCode = (c: string) => (/^\d{6}$/.test(c) ? `${c.slice(0, 3)} ${c.slice(3)}` : c);

export function passState(row: CardRow, code: string | null): PassState {
  const cafe = row.cafe;
  const of = cafe.stamps_needed;
  const stamps = Math.max(0, Number(row.stamps) || 0);
  const n = Math.min(of, stamps);
  const main = cafe.reward_short || cafe.reward_text || "Belöning";
  const tiers = cardTiers(cafe);
  const reached = tiers.filter((t) => t.at <= stamps).pop() ?? null;
  const base = { v: 1 as const, n, of, code: row.pending ? code : null };
  if (row.pending) {
    return { ...base, status: "saved", label: "Sparad belöning", value: row.pending_reward || main, ready: null };
  }
  if (stamps >= of) return { ...base, status: "full", label: "Belöning klar", value: main, ready: `full:${of}` };
  if (reached) return { ...base, status: "tier", label: "Belöning klar", value: reached.text, ready: `tier:${reached.at}` };
  const next = tiers.find((t) => t.at > stamps) ?? { at: of, text: main };
  return { ...base, status: "collecting", label: `Vid ${next.at}`, value: next.text, ready: null };
}

export const sameState = (a: Partial<PassState> | null | undefined, b: PassState) =>
  !!a && a.v === b.v && a.n === b.n && a.of === b.of && a.status === b.status &&
  a.label === b.label && a.value === b.value && (a.code ?? null) === b.code;

export const classIdFor = (issuerId: string, cafeId: string) => `${issuerId}.card-${cafeId}`;
export const objectIdFor = (issuerId: string, serial: string) => `${issuerId}.${serial}`;

export function cardClass(cafe: CardRow["cafe"], classId: string, base: string) {
  const t = tone(cafe.ink_color ?? "");
  const main = cafe.reward_text || cafe.reward_short || "Belöning";
  const rewards = [...cardTiers(cafe).map((x) => `${x.at} stämplar: ${x.text}`), `${cafe.stamps_needed} stämplar: ${main}`].join("\n");
  const links = [{ id: "tappass", uri: "https://tappass.se", description: "TapPass" }];
  if (cafe.website && /^https?:\/\/[^\s]+\.[^\s]+$/.test(cafe.website)) links.push({ id: "site", uri: cafe.website, description: cafe.name });
  return {
    id: classId,
    issuerName: cafe.name,
    programName: "Stämpelkort",
    localizedProgramName: lang("Stämpelkort", "Stamp card"),
    programLogo: {
      sourceUri: { uri: `${base}/img/mark.png?s=660&bg=FFFFFF` },
      contentDescription: lang("TapPass", "TapPass"),
    },
    hexBackgroundColor: t.primary,
    countryCode: "SE",
    reviewStatus: "UNDER_REVIEW",
    multipleDevicesAndHoldersAllowedStatus: "ONE_USER_ALL_DEVICES",
    textModulesData: [
      { id: "rewards", header: "Belöningar", body: rewards, localizedHeader: lang("Belöningar", "Rewards") },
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
  const ink = (cafe.ink_color ?? "#5D6B36").replace("#", "");
  const t = cardTiers(cafe).map((x) => x.at).join(".") || "0";
  return {
    state: "ACTIVE",
    loyaltyPoints: {
      label: "Stämplar",
      localizedLabel: lang("Stämplar", "Stamps"),
      balance: { string: `${s.n} av ${s.of}` },
    },
    secondaryLoyaltyPoints: { label: s.label, balance: { string: s.value } },
    heroImage: {
      sourceUri: { uri: `${base}/img/stamps.png?ink=${ink}&n=${s.n}&of=${s.of}&t=${t}&w=1032&h=336` },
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
    c.issuerName, c.hexBackgroundColor, c.programLogo?.sourceUri?.uri,
    (c.textModulesData ?? []).map((t: any) => [t.id, t.header, t.body]),
    (c.linksModuleData?.uris ?? []).map((u: any) => [u.id, u.uri, u.description]),
  ]);
  if (pick(cur) === pick(cls)) return cur;
  return must(await gapi(cfg, "PUT", `/loyaltyClass/${id(cls.id)}`, cls), "class_update");
}

// PATCH av kundens kort; finns objektet inte (404) skapas det.
export async function writeObject(cfg: GoogleCfg, obj: ReturnType<typeof cardObject>) {
  const { id: objectId, classId: _c, linksModuleData: _l, ...fields } = obj;
  const r = await gapi(cfg, "PATCH", `/loyaltyObject/${id(objectId)}`, fields);
  if (r.status === 404) return must(await gapi(cfg, "POST", "/loyaltyObject", obj), "object_insert");
  return must(r, "object_patch");
}
