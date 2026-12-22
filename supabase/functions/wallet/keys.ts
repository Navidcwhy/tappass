// Nycklar för Google Wallet (tjänstekontot) och Apple Wallet (Pass Type ID).
// De privata nycklarna skapas här, sparas i Supabase Vault och lämnar aldrig servern.
// Bara de publika delarna (Googles certifikat och Apples CSR) visas utåt.
import * as x509 from "npm:@peculiar/x509@1.14.3";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";

x509.cryptoProvider.set(crypto);

const RSA_GEN = {
  name: "RSASSA-PKCS1-v1_5",
  hash: "SHA-256",
  publicExponent: new Uint8Array([1, 0, 1]),
  modulusLength: 2048,
} as const;
const RSA = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" } as const;

export type Platform = "google" | "apple";
const SECRET: Record<Platform, string> = { google: "wallet_google_key", apple: "wallet_apple_key" };
const PUBLIC: Record<Platform, string> = { google: "google_cert_pem", apple: "apple_csr_pem" };

// ── PEM ────────────────────────────────────────────────────────────────
export function toPem(label: string, der: ArrayBuffer | Uint8Array): string {
  const bytes = der instanceof Uint8Array ? der : new Uint8Array(der);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  const b64 = btoa(s).match(/.{1,64}/g)!.join("\n");
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----\n`;
}

export function fromPem(text: string): Uint8Array<ArrayBuffer> {
  const b64 = text.replace(/-----(BEGIN|END)[^-]+-----/g, "").replace(/\s+/g, "");
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

// ── Vault och inställningar ────────────────────────────────────────────
async function readSecret(sb: SupabaseClient, name: string): Promise<string | null> {
  const { data, error } = await sb.rpc("wallet_secret", { p_name: name });
  if (error) throw new Error(`vault_read: ${error.message}`);
  return (data as string | null) ?? null;
}

async function createSecret(sb: SupabaseClient, name: string, value: string): Promise<boolean> {
  const { data, error } = await sb.rpc("wallet_secret_init", { p_name: name, p_value: value });
  if (error) throw new Error(`vault_write: ${error.message}`);
  return data === true;
}

let settingsCache: { at: number; map: Record<string, string> } | null = null;

export async function settings(sb: SupabaseClient, fresh = false): Promise<Record<string, string>> {
  if (!fresh && settingsCache && Date.now() - settingsCache.at < 60_000) return settingsCache.map;
  const { data, error } = await sb.from("wallet_settings").select("name,value");
  if (error) throw new Error(`settings: ${error.message}`);
  const map: Record<string, string> = {};
  for (const row of data ?? []) map[row.name] = row.value;
  settingsCache = { at: Date.now(), map };
  return map;
}

async function addSetting(sb: SupabaseClient, name: string, value: string) {
  const { error } = await sb.from("wallet_settings").upsert({ name, value }, { onConflict: "name", ignoreDuplicates: true });
  if (error) throw new Error(`settings_write: ${error.message}`);
  settingsCache = null;
}

// ── Nyckelpar ──────────────────────────────────────────────────────────
const pairCache: Partial<Record<Platform, CryptoKeyPair>> = {};

async function importPair(pkcs8Pem: string): Promise<CryptoKeyPair> {
  const privateKey = await crypto.subtle.importKey("pkcs8", fromPem(pkcs8Pem), RSA, true, ["sign"]);
  const jwk = await crypto.subtle.exportKey("jwk", privateKey);
  const publicKey = await crypto.subtle.importKey(
    "jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, RSA, true, ["verify"],
  );
  return { privateKey, publicKey };
}

// Hämtar nyckeln ur Vault, eller skapar den första gången. Två samtidiga anrop får samma nyckel.
export async function keyPair(sb: SupabaseClient, p: Platform): Promise<CryptoKeyPair> {
  if (pairCache[p]) return pairCache[p]!;
  let pem = await readSecret(sb, SECRET[p]);
  if (!pem) {
    const kp = await crypto.subtle.generateKey(RSA_GEN, true, ["sign", "verify"]);
    await createSecret(sb, SECRET[p], toPem("PRIVATE KEY", await crypto.subtle.exportKey("pkcs8", kp.privateKey)));
    pem = await readSecret(sb, SECRET[p]);
    if (!pem) throw new Error("vault_missing_after_create");
  }
  pairCache[p] = await importPair(pem);
  return pairCache[p]!;
}

// Nyckeln som PEM, bara för APNs-anslutningen (klientcertifikatet). Lämnar aldrig funktionen.
export async function secretPem(sb: SupabaseClient, p: Platform): Promise<string> {
  await keyPair(sb, p);
  const pem = await readSecret(sb, SECRET[p]);
  if (!pem) throw new Error("vault_missing");
  return pem;
}

// ── Publika delar ──────────────────────────────────────────────────────
export async function googleCertificate(keys: CryptoKeyPair): Promise<string> {
  const cert = await x509.X509CertificateGenerator.createSelfSigned({
    serialNumber: hex(crypto.getRandomValues(new Uint8Array(12)).map((b, i) => (i === 0 ? (b & 0x7f) | 0x10 : b))),
    name: "CN=TapPass Wallet, O=Folde.AI AB, C=SE",
    notBefore: new Date(Date.now() - 60_000),
    notAfter: new Date("2031-12-31T23:59:59Z"),
    signingAlgorithm: RSA,
    keys,
    extensions: [
      new x509.BasicConstraintsExtension(false, undefined, true),
      new x509.KeyUsagesExtension(x509.KeyUsageFlags.digitalSignature, true),
    ],
  });
  return cert.toString("pem") + "\n";
}

export async function appleCsr(keys: CryptoKeyPair): Promise<string> {
  const csr = await x509.Pkcs10CertificateRequestGenerator.create({
    name: "E=info@tappass.se, CN=TapPass Wallet, O=Folde.AI AB, C=SE",
    keys,
    signingAlgorithm: RSA,
  });
  return csr.toString("pem") + "\n";
}

// Skapar nycklar och publika delar som saknas och returnerar de publika delarna.
export async function ensurePublic(sb: SupabaseClient): Promise<Record<string, string>> {
  let s = await settings(sb, true);
  for (const p of ["google", "apple"] as Platform[]) {
    const keys = await keyPair(sb, p);
    if (!s[PUBLIC[p]]) {
      await addSetting(sb, PUBLIC[p], p === "google" ? await googleCertificate(keys) : await appleCsr(keys));
      s = await settings(sb, true);
    }
  }
  return s;
}

// Fingeravtryck (SHA-256 av den publika nyckeln) – för att jämföra med certifikat från Apple.
export async function publicKeyFingerprint(keys: CryptoKeyPair): Promise<string> {
  const spki = await crypto.subtle.exportKey("spki", keys.publicKey);
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", spki)));
}

export function hex(b: Uint8Array): string {
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
