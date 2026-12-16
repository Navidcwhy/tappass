// Apple Wallet: Pass Type ID-certifikatet. Apple utfärdar det för vår CSR (nyckeln i Vault),
// så här kontrolleras att certifikatet hör till vår nyckel och är signerat av Apple innan det sparas.
import * as x509 from "npm:@peculiar/x509@1.14.3";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import { keyPair, settings, toPem } from "./keys.ts";

x509.cryptoProvider.set(crypto);

// Apples mellancertifikat (WWDR). Pass-certifikat utfärdas i dag av G4; de andra prövas om G4 inte stämmer.
const WWDR = ["G4", "G3", "G5", "G6"].map((g) => ({ g, url: `https://www.apple.com/certificateauthority/AppleWWDRCA${g}.cer` }));

function equal(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/").replace(/\s+/g, "");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function upsert(sb: SupabaseClient, rows: { name: string; value: string }[]) {
  const { error } = await sb.from("wallet_settings").upsert(
    rows.map((r) => ({ ...r, updated_at: new Date().toISOString() })),
    { onConflict: "name" },
  );
  if (error) throw new Error(`settings_write: ${error.message}`);
}

export type AppleCertInfo = {
  passTypeId: string;
  teamId: string;
  subject: string;
  issuer: string;
  wwdr: string;
  notAfter: string;
};

// Kontrollerar och sparar certifikatet. Kastar fel om det inte är vårt eller inte är Apples.
export async function storeCertificate(sb: SupabaseClient, der: Uint8Array<ArrayBuffer>): Promise<AppleCertInfo> {
  const cert = new x509.X509Certificate(der);

  const keys = await keyPair(sb, "apple");
  const ours = new Uint8Array(await crypto.subtle.exportKey("spki", keys.publicKey));
  if (!equal(new Uint8Array(cert.publicKey.rawData), ours)) throw new Error("cert_not_for_our_key");

  let wwdr: { g: string; cert: x509.X509Certificate } | null = null;
  for (const w of WWDR) {
    const res = await fetch(w.url);
    if (!res.ok) continue;
    const ca = new x509.X509Certificate(new Uint8Array(await res.arrayBuffer()));
    if (ca.subject !== cert.issuer) continue;
    if (await cert.verify({ publicKey: ca.publicKey, signatureOnly: true })) {
      wwdr = { g: w.g, cert: ca };
      break;
    }
  }
  if (!wwdr) throw new Error(`cert_not_signed_by_apple_wwdr (issuer: ${cert.issuer})`);

  const uid = /(?:^|,\s*)(?:UID|0\.9\.2342\.19200300\.100\.1\.1)=([^,]+)/.exec(cert.subject)?.[1]?.trim() ?? "";
  const team = /(?:^|,\s*)OU=([^,]+)/.exec(cert.subject)?.[1]?.trim() ?? "";
  if (!uid.startsWith("pass.")) throw new Error(`cert_not_pass_type (subject: ${cert.subject})`);
  if (cert.notAfter.getTime() < Date.now()) throw new Error("cert_expired");

  const s = await settings(sb, true);
  if (s.apple_pass_type_id && s.apple_pass_type_id !== uid) throw new Error(`pass_type_mismatch: ${s.apple_pass_type_id}`);

  await upsert(sb, [
    { name: "apple_pass_cert_pem", value: toPem("CERTIFICATE", der) },
    { name: "apple_wwdr_pem", value: toPem("CERTIFICATE", new Uint8Array(wwdr.cert.rawData)) },
    { name: "apple_pass_type_id", value: uid },
    { name: "apple_team_id", value: team },
    { name: "apple_cert_not_after", value: cert.notAfter.toISOString() },
  ]);

  return {
    passTypeId: uid,
    teamId: team,
    subject: cert.subject,
    issuer: cert.issuer,
    wwdr: wwdr.g,
    notAfter: cert.notAfter.toISOString(),
  };
}
