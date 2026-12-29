// Lokalt test av Apple-kortet: låtsas-WWDR och låtsas-certifikat för en egen nyckel, bygger .pkpass,
// packar upp och kontrollerar manifest och signatur med openssl.
// Kör: node_modules/.bin/deno run -A test/applepass.ts
import * as x509 from "npm:@peculiar/x509@1.14.3";
import { unzipSync } from "npm:fflate@0.8.4";
import { buildPkpass, passJson } from "../supabase/functions/wallet/applepass.ts";
import { passState, type CardRow } from "../supabase/functions/wallet/google.ts";
import { toPem } from "../supabase/functions/wallet/keys.ts";

x509.cryptoProvider.set(crypto);
let ok = 0, fail = 0;
const check = (name: string, cond: boolean, extra = "") => {
  cond ? ok++ : fail++;
  console.log(`${cond ? "OK  " : "FEL "} ${name}${extra ? " – " + extra : ""}`);
};

const ALG = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", publicExponent: new Uint8Array([1, 0, 1]), modulusLength: 2048 };
const caKeys = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]) as CryptoKeyPair;
const ca = await x509.X509CertificateGenerator.createSelfSigned({
  serialNumber: "01", name: "CN=Test WWDR, OU=G4, O=Test, C=US",
  notBefore: new Date("2020-01-01"), notAfter: new Date("2030-01-01"), signingAlgorithm: ALG, keys: caKeys,
  extensions: [new x509.BasicConstraintsExtension(true, 0, true), new x509.KeyUsagesExtension(x509.KeyUsageFlags.keyCertSign, true)],
});
const ours = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]) as CryptoKeyPair;
const cert = await x509.X509CertificateGenerator.create({
  serialNumber: "7a", subject: "0.9.2342.19200300.100.1.1=pass.se.tappass.card, CN=Pass Type ID, OU=Y3BW6QGTQG, O=Folde.AI AB, C=SE",
  issuer: ca.subject, notBefore: new Date("2025-01-01"), notAfter: new Date("2028-01-01"),
  signingAlgorithm: ALG, publicKey: ours.publicKey, signingKey: caKeys.privateKey,
  extensions: [new x509.KeyUsagesExtension(x509.KeyUsageFlags.digitalSignature, true)],
});

const cafe: CardRow["cafe"] = {
  id: "11111111-2222-3333-4444-555555555555", slug: "jernet", name: "Brasserie Jernet", ink_color: "#8E3B24",
  stamps_needed: 9, reward_text: "En efterrätt och 15 % rabatt", reward_short: "Gratis efterrätt + 15 % rabatt",
  reward_tiers: [{ at: 3, text: "10 % på maten" }, { at: 5, text: "Gratis efterrätt" }], website: "https://jernet.se",
};
const cfg = { passTypeId: "pass.se.tappass.card", teamId: "Y3BW6QGTQG", certPem: cert.toString("pem"), wwdrPem: ca.toString("pem"), key: ours.privateKey };
const serial = "a".repeat(32), auth = "b".repeat(64);

for (const [label, row] of [
  ["2 stämplar", { cafe, stamps: 2, pending: false, pending_tier: null, pending_reward: null }],
  ["4 stämplar", { cafe, stamps: 4, pending: false, pending_tier: null, pending_reward: null }],
  ["sparad belöning", { cafe, stamps: 5, pending: true, pending_tier: 5, pending_reward: "Gratis efterrätt" }],
  ["fullt kort", { cafe, stamps: 9, pending: false, pending_tier: null, pending_reward: null }],
] as [string, CardRow][]) {
  const state = passState(row, row.pending ? "123456" : null);
  const say = ({ 2: "stamp", 4: null, 9: "ready" } as const)[row.stamps as 2 | 4 | 9] ?? null;
  const input = { cfg, cafe, state, serial, auth, say, webServiceURL: "https://example.supabase.co/functions/v1/wallet/apple", openUrl: `https://tappass.se/w/${serial}?k=${auth}` };
  const zip = await buildPkpass(input, cfg);
  const files = unzipSync(zip);
  const names = Object.keys(files).sort();
  check(`${label}: filerna finns`, ["icon.png", "icon@2x.png", "icon@3x.png", "logo.png", "manifest.json", "pass.json", "signature", "strip@2x.png"].every((n) => names.includes(n)), names.join(" "));
  const manifest = JSON.parse(new TextDecoder().decode(files["manifest.json"]));
  let mOk = true;
  for (const [n, h] of Object.entries(manifest)) {
    const d = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-1", new Uint8Array(files[n]))), (x) => x.toString(16).padStart(2, "0")).join("");
    if (d !== h) mOk = false;
  }
  check(`${label}: manifestet stämmer`, mOk && Object.keys(manifest).length === names.length - 2);

  const dir = await Deno.makeTempDir();
  await Deno.writeFile(`${dir}/manifest.json`, files["manifest.json"]);
  await Deno.writeFile(`${dir}/signature`, files["signature"]);
  await Deno.writeTextFile(`${dir}/ca.pem`, ca.toString("pem"));
  const v = await new Deno.Command("openssl", {
    args: ["smime", "-verify", "-binary", "-inform", "DER", "-in", `${dir}/signature`, "-content", `${dir}/manifest.json`,
      "-CAfile", `${dir}/ca.pem`, "-purpose", "any", "-out", "/dev/null"],
  }).output();
  const err = new TextDecoder().decode(v.stderr).trim();
  check(`${label}: signaturen godkänns av openssl`, v.code === 0, err);
  const p = await new Deno.Command("openssl", { args: ["pkcs7", "-inform", "DER", "-in", `${dir}/signature`, "-print_certs", "-noout"] }).output();
  const certs = new TextDecoder().decode(p.stdout);
  check(`${label}: passcertifikatet och WWDR följer med`, certs.includes("pass.se.tappass.card") && certs.includes("Test WWDR"));

  const pj = JSON.parse(new TextDecoder().decode(files["pass.json"]));
  check(`${label}: pass.json grundfält`, pj.formatVersion === 1 && pj.passTypeIdentifier === cfg.passTypeId && pj.teamIdentifier === cfg.teamId
    && pj.serialNumber === serial && pj.authenticationToken === auth && pj.webServiceURL.startsWith("https://"));
  check(`${label}: stämplar i sidhuvudet`, pj.storeCard.headerFields[0].value === `${state.n} av 9`, pj.storeCard.headerFields[0].value);
  if (row.pending) check(`${label}: koden visas`, pj.storeCard.auxiliaryFields[0]?.value === "123 456");
  const msgs = Object.values(pj.storeCard).flat().map((f: any) => f.changeMessage).filter(Boolean);
  const msg = pj.storeCard.headerFields[0].changeMessage;
  check(`${label}: högst en avisering, med ett enda %-tecken`, msgs.length === (say ? 1 : 0) && msgs.every((m) => m === msg && m.split("%").length === 2 && m.includes("%@")), String(msg));
  if (row.stamps === 9) check(`${label}: avisering när belöningen är klar`, msg.replace("%@", pj.storeCard.headerFields[0].value) === "Belöning klar! Du har 9 av 9 stämplar.");
  if (row.stamps === 9) check(`${label}: så gör man i kassan`, pj.storeCard.auxiliaryFields[0].value === "Håll mot stämpeln");
  if (row.stamps === 2) check(`${label}: avisering vid ny stämpel`, msg.replace("%@", pj.storeCard.headerFields[0].value) === "Ny stämpel: 2 av 9" && pj.storeCard.secondaryFields[0].label === "VID 3 STÄMPLAR" && pj.storeCard.auxiliaryFields[0].value === "1 stämpel");
  if (row.stamps === 4) check(`${label}: tyst när inget ska sägas`, msg === undefined && pj.storeCard.secondaryFields[0].value === "10 % på maten");
  check(`${label}: länken till kortet`, pj.storeCard.backFields.some((f: any) => f.key === "open" && f.attributedValue.includes(`/w/${serial}?k=${auth}`)));
  if (label === "4 stämplar") {
    await Deno.mkdir("out/apple", { recursive: true });
    await Deno.writeFile("out/apple/jernet_4.pkpass", zip);
    for (const n of ["strip@2x.png", "icon@3x.png", "logo@3x.png"]) await Deno.writeFile(`out/apple/${n}`, files[n]);
    await Deno.writeTextFile("out/apple/pass.json", JSON.stringify(pj, null, 2));
  }
}
{
  const N = "\u00a0", mk = (kr: unknown, over: Partial<CardRow> = {}, code: string | null = null) => {
    const c = { ...cafe, min_order_kr: kr as number }, row = { cafe: c, stamps: 1, pending: false, pending_tier: null, pending_reward: null, ...over };
    return passJson({ cfg, cafe: c, state: passState(row, code), serial, auth, webServiceURL: "https://x/apple", openUrl: "https://tappass.se/w/x?k=y" }).storeCard as any;
  };
  const back = (s: any) => s.backFields.find((f: any) => f.key === "min_order")?.value;
  let s = mk(120);
  check("minsta köp på framsidan medan kunden samlar", s.auxiliaryFields.length === 1 && s.auxiliaryFields[0].label === "MINSTA KÖP" && s.auxiliaryFields[0].value === `120${N}kr`);
  check("minsta köp på baksidan", back(s) === `Köp för minst 120${N}kr ger en stämpel.`);
  check("tusental", mk(1250).auxiliaryFields[0].value === `1${N}250${N}kr` && mk(10000).auxiliaryFields[0].value === `10${N}000${N}kr`);
  s = mk(120, { stamps: 5 }); check("mindre belöning klar: regeln bara på baksidan", s.auxiliaryFields[0].label === "TILL FULLT KORT" && !!back(s));
  s = mk(120, { stamps: 9 }); check("fullt kort: regeln bara på baksidan", s.auxiliaryFields[0].label === "I KASSAN" && !!back(s));
  s = mk(120, { stamps: 5, pending: true, pending_tier: 5, pending_reward: "Gratis efterrätt" }, "123456"); check("sparad belöning: koden syns", s.auxiliaryFields[0].value === "123 456" && !!back(s));
  for (const bad of [null, undefined, 0, -5, 10001, 12.5, "120", NaN]) check(`ingen regel för ${String(bad)}`, mk(bad).auxiliaryFields[0].label === "KVAR" && !back(mk(bad)));
}
check("passJson utan webbplats", !passJson({ cfg, cafe: { ...cafe, website: null }, state: passState({ cafe, stamps: 0, pending: false, pending_tier: null, pending_reward: null }, null), serial, auth, webServiceURL: "https://x/apple", openUrl: "https://tappass.se/w/x?k=y" }).storeCard.backFields.some((f: any) => f.key === "site"));
console.log(`\n${ok} OK, ${fail} FEL`);
if (fail) Deno.exit(1);
console.log(toPem.name ? "" : "");
