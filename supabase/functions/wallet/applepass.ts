// Apple Wallet (steg 3): kortet (.pkpass), Apples webbtjänst och push via APNs.
// Kortet byggs ur samma läge som Google-kortet (google.ts passState) och signeras med
// Pass Type ID-certifikatet. Nyckeln ligger i Vault och lämnar aldrig servern.
import * as pkijs from "npm:pkijs@3.4.3";
import * as asn1js from "npm:asn1js@3.1.0";
import { zipSync } from "npm:fflate@0.8.4";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import { fromPem, keyPair, secretPem, settings } from "./keys.ts";
import { cardTiers, formatCode, formatKr, minOrder, minOrderText, type CardRow, type PassState } from "./google.ts";
import { markPng, stampsPng } from "./draw.ts";
import { hexToRgb, tone } from "./tone.ts";

pkijs.setEngine("webcrypto", new pkijs.CryptoEngine({ name: "webcrypto", crypto }));

export type AppleCfg = {
  passTypeId: string;
  teamId: string;
  certPem: string;
  wwdrPem: string;
  key: CryptoKey;
  keyPem: () => Promise<string>;
};

export async function appleConfig(sb: SupabaseClient): Promise<AppleCfg | null> {
  const s = await settings(sb);
  if (!s.apple_pass_type_id || !s.apple_team_id || !s.apple_pass_cert_pem || !s.apple_wwdr_pem) return null;
  const keys = await keyPair(sb, "apple");
  return {
    passTypeId: s.apple_pass_type_id,
    teamId: s.apple_team_id,
    certPem: s.apple_pass_cert_pem,
    wwdrPem: s.apple_wwdr_pem,
    key: keys.privateKey,
    keyPem: () => secretPem(sb, "apple"),
  };
}

// ── Kortets innehåll ────────────────────────────────────────────────────
const rgb = (hex: string) => {
  const c = hexToRgb(hex) ?? [93, 107, 54];
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
};
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&#39;");

export type PassInput = {
  cfg: Pick<AppleCfg, "passTypeId" | "teamId">;
  cafe: CardRow["cafe"];
  state: PassState;
  serial: string;
  auth: string;
  webServiceURL: string;
  openUrl: string;
  say?: "stamp" | "ready" | null;   // aviseringen när iPhonen hämtar det ändrade kortet
};

// iPhonen visar texten bara när fältets värde ändras, så den sitter på antalet stämplar, som alltid
// ändras med en stämpel. Belöningens namn är ofta detsamma före och efter ("Kaka" vid 2 → Kaka klar).
// Inget annat %-tecken än %@: texten är en formatsträng, och belöningar heter t.ex. "10 % på maten".
const SAY = { stamp: "Ny stämpel: %@", ready: "Belöning klar! Du har %@ stämplar." } as const;

export function passJson(p: PassInput) {
  const { cafe, state: s } = p;
  const t = tone(cafe.ink_color ?? "");
  const main = cafe.reward_text || cafe.reward_short || "Belöning";
  const rewards = [...cardTiers(cafe).map((x) => `${x.at} stämplar: ${x.text}`), `${cafe.stamps_needed} stämplar: ${main}`].join("\n");
  const min = minOrder(cafe);

  const aux: Record<string, unknown>[] = [];
  const right = { textAlignment: "PKTextAlignmentRight" };
  const left = (n: number) => `${n} ${n === 1 ? "stämpel" : "stämplar"}`;
  if (s.code) aux.push({ key: "code", label: "KOD TILL PERSONALEN", value: formatCode(s.code), ...right });
  // Regeln visas på framsidan bara medan kunden samlar, så att den inte läses som ett villkor för belöningen.
  // Den ersätter KVAR, som ändå framgår av "4 av 9" och raden bredvid.
  else if (s.status === "collecting" && min) aux.push({ key: "min", label: "MINSTA KÖP", value: formatKr(min), ...right });
  else if (s.status === "collecting") {
    const next = cardTiers(cafe).find((x) => x.at > s.n)?.at ?? s.of;
    aux.push({ key: "left", label: "KVAR", value: left(next - s.n), ...right });
  } else if (s.status === "tier") aux.push({ key: "left", label: "TILL FULLT KORT", value: left(s.of - s.n), ...right });
  else if (s.status === "full") aux.push({ key: "left", label: "I KASSAN", value: "Håll mot stämpeln", ...right });

  const back: Record<string, unknown>[] = [
    { key: "rewards", label: "Belöningar", value: rewards },
    ...(min ? [{ key: "min_order", label: "Minsta köp", value: minOrderText(min) }] : []),
    { key: "how", label: "Så samlar du", value: "Håll telefonen mot TapPass-stämpeln i kassan. Kortet här uppdateras av sig självt." },
    {
      key: "redeem", label: "Så löser du in",
      value: "Öppna kortet på webben, håll telefonen mot TapPass-stämpeln i kassan och tryck Lös in. Visa sedan skärmen för personalen.",
    },
    { key: "open", label: "Kortet på webben", value: "Öppna kortet", attributedValue: `<a href='${esc(p.openUrl)}'>Öppna kortet</a>` },
  ];
  if (cafe.website && /^https?:\/\/[^\s'"<>]+\.[^\s'"<>]+$/.test(cafe.website)) {
    back.push({ key: "site", label: cafe.name, value: cafe.website, attributedValue: `<a href='${esc(cafe.website)}'>${esc(cafe.website.replace(/^https?:\/\//, ""))}</a>` });
  }
  back.push({ key: "tappass", label: "TapPass", value: "Stämpelkort från TapPass · Folde.AI AB · tappass.se" });

  return {
    formatVersion: 1,
    passTypeIdentifier: p.cfg.passTypeId,
    teamIdentifier: p.cfg.teamId,
    serialNumber: p.serial,
    authenticationToken: p.auth,
    webServiceURL: p.webServiceURL,
    organizationName: cafe.name,
    description: `Stämpelkort hos ${cafe.name}`,
    logoText: cafe.name,
    foregroundColor: "rgb(255, 255, 255)",
    labelColor: rgb(t.container),
    backgroundColor: rgb(t.primary),
    sharingProhibited: true,
    suppressStripShine: true,
    storeCard: {
      headerFields: [{
        key: "stamps", label: "STÄMPLAR", value: `${s.n} av ${s.of}`, textAlignment: "PKTextAlignmentRight",
        ...(p.say ? { changeMessage: SAY[p.say] } : {}),
      }],
      secondaryFields: [{ key: "status", label: s.label.toUpperCase(), value: s.value }],
      auxiliaryFields: aux,
      backFields: back,
    },
  };
}

// Bilderna: ikon (märket på vitt), logga (märket i vitt) och stämpelraden som strip.
export function passImages(cafe: CardRow["cafe"], s: PassState): Record<string, Uint8Array> {
  const ink = cafe.ink_color ?? "#5D6B36";
  const tiers = cardTiers(cafe).map((x) => x.at);
  const out: Record<string, Uint8Array> = {};
  for (const [scale, sfx] of [[1, ""], [2, "@2x"], [3, "@3x"]] as const) {
    out[`icon${sfx}.png`] = markPng(29 * scale, { bg: "#FFFFFF", arc: "#1A1612", pad: 0.12 });
    out[`logo${sfx}.png`] = markPng(50 * scale, { bg: null, arc: "#FFFFFF", pad: 0.06 });
    out[`strip${sfx}.png`] = stampsPng({ ink, filled: s.n, total: s.of, tiers, w: 375 * scale, h: 123 * scale });
  }
  return out;
}

// ── Signering (PKCS #7, frånkopplad, över manifest.json) ─────────────────
const ab = (u: Uint8Array): Uint8Array<ArrayBuffer> => new Uint8Array(u);
const hexOf = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const certOf = (pem: string) => pkijs.Certificate.fromBER(fromPem(pem));

export async function signManifest(manifest: Uint8Array, cfg: Pick<AppleCfg, "certPem" | "wwdrPem" | "key">, at = new Date()): Promise<Uint8Array> {
  const cert = certOf(cfg.certPem);
  const wwdr = certOf(cfg.wwdrPem);
  const digest = await crypto.subtle.digest("SHA-256", ab(manifest));
  const signed = new pkijs.SignedData({
    version: 1,
    encapContentInfo: new pkijs.EncapsulatedContentInfo({ eContentType: "1.2.840.113549.1.7.1" }),
    signerInfos: [new pkijs.SignerInfo({
      version: 1,
      sid: new pkijs.IssuerAndSerialNumber({ issuer: cert.issuer, serialNumber: cert.serialNumber }),
      signedAttrs: new pkijs.SignedAndUnsignedAttributes({
        type: 0,
        attributes: [
          new pkijs.Attribute({ type: "1.2.840.113549.1.9.3", values: [new asn1js.ObjectIdentifier({ value: "1.2.840.113549.1.7.1" })] }),
          new pkijs.Attribute({ type: "1.2.840.113549.1.9.5", values: [new asn1js.UTCTime({ valueDate: at })] }),
          new pkijs.Attribute({ type: "1.2.840.113549.1.9.4", values: [new asn1js.OctetString({ valueHex: digest })] }),
        ],
      }),
    })],
    certificates: [cert, wwdr],
  });
  await signed.sign(cfg.key, 0, "SHA-256");
  const info = new pkijs.ContentInfo({ contentType: "1.2.840.113549.1.7.2", content: signed.toSchema(true) });
  return new Uint8Array(info.toSchema().toBER(false));
}

export async function buildPkpass(p: PassInput, cfg: Pick<AppleCfg, "certPem" | "wwdrPem" | "key">): Promise<Uint8Array<ArrayBuffer>> {
  const files: Record<string, Uint8Array> = {
    "pass.json": new TextEncoder().encode(JSON.stringify(passJson(p), null, 2)),
    ...passImages(p.cafe, p.state),
  };
  const manifest: Record<string, string> = {};
  for (const [name, bytes] of Object.entries(files)) manifest[name] = hexOf(await crypto.subtle.digest("SHA-1", ab(bytes)));
  files["manifest.json"] = new TextEncoder().encode(JSON.stringify(manifest, null, 2));
  files["signature"] = await signManifest(files["manifest.json"], cfg);
  return ab(zipSync(files, { level: 6 }));
}

// ── Push via APNs ───────────────────────────────────────────────────────
// Apple Wallet tar emot en tom push på Pass Type ID:t; iPhonen frågar sedan webbtjänsten vad
// som ändrats. Anslutningen kräver Pass Type ID-certifikatet som klientcertifikat.
let apnsClient: { client: Deno.HttpClient; at: number } | null = null;

async function client(cfg: AppleCfg): Promise<Deno.HttpClient> {
  if (apnsClient && Date.now() - apnsClient.at < 30 * 60_000) return apnsClient.client;
  const key = await cfg.keyPem();
  // deno-lint-ignore no-explicit-any
  const c = (Deno as any).createHttpClient({ cert: cfg.certPem, key, certChain: cfg.certPem, privateKey: key, http2: true });
  apnsClient = { client: c, at: Date.now() };
  return c;
}

export type PushResult = { token: string; status: number; reason?: string };

export async function push(cfg: AppleCfg, tokens: string[]): Promise<PushResult[]> {
  if (tokens.length === 0) return [];
  const c = await client(cfg);
  return await Promise.all(tokens.map(async (token) => {
    try {
      const res = await fetch(`https://api.push.apple.com/3/device/${token}`, {
        method: "POST",
        headers: { "apns-topic": cfg.passTypeId, "apns-priority": "5", "content-type": "application/json" },
        body: "{}",
        // deno-lint-ignore no-explicit-any
        client: c,
      } as any);
      const body = await res.text();
      let reason: string | undefined;
      try { reason = body ? JSON.parse(body).reason : undefined; } catch { reason = body.slice(0, 80); }
      return { token, status: res.status, reason };
    } catch (e) {
      return { token, status: 0, reason: String((e as Error)?.message ?? e).slice(0, 160) };
    }
  }));
}
