// Test av Apple-delen: /web/apple, nedladdningen, Apples webbtjänst och push (låtsas-APNs) mot PGlite.
// Kör: node_modules/.bin/deno run -A test/appleweb.ts
import * as x509 from "npm:@peculiar/x509@1.14.3";
import { unzipSync } from "npm:fflate@0.8.4";
import { setup25 } from "./setup24.mjs";
import { handleWeb, type Deps } from "../supabase/functions/wallet/web.ts";
import { handleApple } from "../supabase/functions/wallet/appleweb.ts";
import type { AppleCfg, PushResult } from "../supabase/functions/wallet/applepass.ts";

x509.cryptoProvider.set(crypto);
let ok = 0, fail = 0;
const check = (name: string, cond: boolean, extra = "") => {
  cond ? ok++ : fail++;
  console.log(`${cond ? "OK  " : "FEL "} ${name}${extra ? " – " + extra : ""}`);
};

const { db } = await setup25();
await db.exec(`
  insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short,
                    stamps_needed, stamp_cooldown_seconds, reward_tiers, website)
  values ('testkafe', 'Testkaféet', 'Café', 'Lidingö', 'T', '#8E3B24', '#eee', '#333', 'Gratis kaffe och bulle', 'Kaffe',
          3, 10, '[{"at": 2, "text": "Kaka"}]', 'https://testkafe.se');
  insert into tags(cafe_id, token) select id, 'testkafe-abc12345' from cafes where slug = 'testkafe';
`);
const sb = {
  async rpc(fn: string, args: Record<string, unknown>) {
    const keys = Object.keys(args);
    try {
      await db.exec("set role service_role");
      const r = await db.query(`select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")}) as r`,
        keys.map((k) => (args[k] !== null && typeof args[k] === "object" ? JSON.stringify(args[k]) : args[k])));
      return { data: r.rows[0].r, error: null };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message } };
    } finally {
      await db.exec("reset role");
    }
  },
};
const moveStamps = (dev: string, sql: string) =>
  db.exec(`update stamps set stamped_at = ${sql} where user_id = (select id from users where device_id = '${dev}')`);
const yesterday = (n: number) => `public.sthlm_midnight(public.sthlm_today() - ${n}) + interval '12 hours'`;

// Låtsas-certifikat (signaturen kontrolleras i test/applepass.ts)
const ALG = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", publicExponent: new Uint8Array([1, 0, 1]), modulusLength: 2048 };
const caKeys = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]) as CryptoKeyPair;
const ca = await x509.X509CertificateGenerator.createSelfSigned({ serialNumber: "01", name: "CN=Test WWDR", notBefore: new Date("2020-01-01"),
  notAfter: new Date("2030-01-01"), signingAlgorithm: ALG, keys: caKeys, extensions: [new x509.BasicConstraintsExtension(true, 0, true)] });
const ours = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]) as CryptoKeyPair;
const cert = await x509.X509CertificateGenerator.create({ serialNumber: "7a", subject: "CN=Pass", issuer: ca.subject,
  notBefore: new Date("2025-01-01"), notAfter: new Date("2028-01-01"), signingAlgorithm: ALG, publicKey: ours.publicKey, signingKey: caKeys.privateKey });
const PT = "pass.se.tappass.card";
const cfg: AppleCfg = { passTypeId: PT, teamId: "Y3BW6QGTQG", certPem: cert.toString("pem"), wwdrPem: ca.toString("pem"),
  key: ours.privateKey, keyPem: async () => "-----BEGIN PRIVATE KEY-----\n-----END PRIVATE KEY-----\n" };
let configured = true;
const pushes: string[][] = [];
let pushStatus = 200;
const push = async (_c: AppleCfg, tokens: string[]): Promise<PushResult[]> => {
  pushes.push(tokens);
  return tokens.map((token) => ({ token, status: pushStatus, reason: pushStatus === 410 ? "Unregistered" : undefined }));
};
const BASE = "https://x.supabase.co/functions/v1/wallet";
const d: Deps = { sb: sb as any, base: BASE, google: async () => null, apple: async () => (configured ? cfg : null), push,
  live: async () => ({ google: false, apple: false }) };
const web = (path: string, body: Record<string, unknown>) => handleWeb(d, path, body) as Promise<any>;
const ws = (method: string, path: string, opts: { auth?: string; body?: unknown; headers?: Record<string, string> } = {}) => {
  const url = new URL(BASE + path);
  const headers: Record<string, string> = { ...(opts.headers ?? {}) };
  if (opts.auth) headers.authorization = `ApplePass ${opts.auth}`;
  const req = new Request(url, { method, headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
  return handleApple({ sb: sb as any, base: BASE, apple: async () => (configured ? cfg : null) }, req, url.pathname.replace(/^.*?\/wallet/, ""), url) as Promise<Response>;
};

// ── Kortet på webben → Apple-kortet ─────────────────────────────────────
const A = "w_" + "a".repeat(32);
let r = await web("/web/tap", { device: A, token: "testkafe-abc12345" });
check("första stämpeln", r.result.ok === true && r.card.stamps === 1 && r.wallet.apple === false && r.live.apple === false);
r = await web("/web/apple", { device: A, slug: "testkafe" });
check("/web/apple ger en länk till kortet", r.ok === true && new RegExp(`^${BASE}/apple/pass/[a-f0-9]{32}\\?k=[a-f0-9]{64}$`).test(r.passUrl), r.passUrl);
const pass = (await db.query("select serial, auth_token, state from wallet_passes where platform = 'apple'")).rows[0] as any;
check("läget sparat med tid", pass.state.n === 1 && pass.state.t > 0);
const t0 = pass.state.t;
check("utan Apple-uppsättning", (configured = false, (await web("/web/apple", { device: A, slug: "testkafe" })).error === "not_configured") && (configured = true));
check("utan stämplar nekas", (await web("/web/apple", { device: "w_" + "c".repeat(32), slug: "testkafe" })).ok === false);
check("svaret på kortet säger att Apple-kortet finns", (await web("/web/card", { device: A, slug: "testkafe" })).wallet.apple === true);

// Nedladdningen
let res = await ws("GET", `/apple/pass/${pass.serial}?k=${pass.auth_token}`);
check("nedladdning: .pkpass", res.status === 200 && res.headers.get("content-type") === "application/vnd.apple.pkpass" &&
  /attachment/.test(res.headers.get("content-disposition") ?? ""));
let files = unzipSync(new Uint8Array(await res.arrayBuffer()));
let pj = JSON.parse(new TextDecoder().decode(files["pass.json"]));
check("kortet: 1 av 3, webbtjänsten och nyckeln", pj.storeCard.headerFields[0].value === "1 av 3" && pj.webServiceURL === `${BASE}/apple` &&
  pj.authenticationToken === pass.auth_token && pj.serialNumber === pass.serial && pj.passTypeIdentifier === PT);
check("fel nyckel: 404", (await ws("GET", `/apple/pass/${pass.serial}?k=${"0".repeat(64)}`)).status === 404);
check("utan nyckel: 404", (await ws("GET", `/apple/pass/${pass.serial}`)).status === 404);

// ── Registrering ───────────────────────────────────────────────────────
const LIB = "6b7e3d9a0f1c2b3d", TOKEN = "f".repeat(64);
const regPath = `/apple/v1/devices/${LIB}/registrations/${PT}/${pass.serial}`;
check("registrering utan nyckel: 401", (await ws("POST", regPath, { body: { pushToken: TOKEN } })).status === 401);
check("registrering med fel nyckel: 401", (await ws("POST", regPath, { auth: "0".repeat(64), body: { pushToken: TOKEN } })).status === 401);
check("fel pass type: 404", (await ws("POST", `/apple/v1/devices/${LIB}/registrations/pass.other/${pass.serial}`, { auth: pass.auth_token, body: { pushToken: TOKEN } })).status === 404);
check("registrering: 201", (await ws("POST", regPath, { auth: pass.auth_token, body: { pushToken: TOKEN } })).status === 201);
check("igen: 200", (await ws("POST", regPath, { auth: pass.auth_token, body: { pushToken: TOKEN } })).status === 200);
check("utan pushtoken: 400", (await ws("POST", `/apple/v1/devices/other1/registrations/${PT}/${pass.serial}`, { auth: pass.auth_token, body: {} })).status === 400);

const listPath = (since?: number) => `/apple/v1/devices/${LIB}/registrations/${PT}${since !== undefined ? `?passesUpdatedSince=${since}` : ""}`;
res = await ws("GET", listPath());
let body = await res.json();
check("lista utan tid: kortet", res.status === 200 && body.serialNumbers[0] === pass.serial && body.lastUpdated === String(t0), JSON.stringify(body));
res = await ws("GET", listPath(t0));
check("lista sedan senaste: 204", res.status === 204);
check("okänd iPhone: 404", (await ws("GET", `/apple/v1/devices/okand/registrations/${PT}`)).status === 404);

// Senaste kortet med If-Modified-Since
const passPath = `/apple/v1/passes/${PT}/${pass.serial}`;
res = await ws("GET", passPath, { auth: pass.auth_token });
const lastMod = res.headers.get("last-modified") ?? "";
check("hämta kortet: 200 med Last-Modified", res.status === 200 && !!lastMod);
check("oförändrat: 304", (await ws("GET", passPath, { auth: pass.auth_token, headers: { "if-modified-since": lastMod } })).status === 304);
check("hämta utan nyckel: 401", (await ws("GET", passPath)).status === 401);
check("hämta med fel nyckel: 401", (await ws("GET", passPath, { auth: "1".repeat(64) })).status === 401);

// ── Ny stämpel → push → iPhonen hämtar ──────────────────────────────────
await moveStamps(A, yesterday(1));
r = await web("/web/tap", { device: A, token: "testkafe-abc12345" });
check("andra stämpeln: push till iPhonen", r.result.ok === true && r.card.stamps === 2 && r.sync.includes("apple:pushed") &&
  pushes.length === 1 && pushes[0][0] === TOKEN, JSON.stringify(r.sync));
const t1 = ((await db.query(`select state from wallet_passes where serial = '${pass.serial}'`)).rows[0] as any).state.t;
check("ny tid sparad", t1 > t0);
body = await (await ws("GET", listPath(t0))).json();
check("listan visar kortet som ändrat", body.serialNumbers[0] === pass.serial && body.lastUpdated === String(t1));
await new Promise((ok) => setTimeout(ok, 1100));
res = await ws("GET", passPath, { auth: pass.auth_token, headers: { "if-modified-since": new Date(t0 - 1000).toUTCString() } });
files = unzipSync(new Uint8Array(await res.arrayBuffer()));
pj = JSON.parse(new TextDecoder().decode(files["pass.json"]));
check("nya kortet: 2 av 3, Kaka klar med avisering", res.status === 200 && pj.storeCard.headerFields[0].value === "2 av 3" &&
  pj.storeCard.secondaryFields[0].value === "Kaka" && pj.storeCard.headerFields[0].changeMessage === "Belöning klar! Du har %@ stämplar.");
r = await web("/web/card", { device: A, slug: "testkafe" });
check("kortet öppnas: ingen ny push", r.sync.includes("apple:same") && pushes.length === 1);

// Sparad kod → push; inlösen med kod i panelen (utan webben) → iPhonen får rätt kort vid nästa hämtning
r = await web("/web/save", { device: A, slug: "testkafe", tier: 2 });
check("spara: push och koden på kortet", r.sync.includes("apple:pushed") && pushes.length === 2);
const code = r.result.code;
files = unzipSync(new Uint8Array(await (await ws("GET", passPath, { auth: pass.auth_token })).arrayBuffer()));
pj = JSON.parse(new TextDecoder().decode(files["pass.json"]));
check("koden på Apple-kortet", pj.storeCard.auxiliaryFields[0]?.value === `${code.slice(0, 3)} ${code.slice(3)}`);
await db.exec(`update redemptions set status = 'redeemed', redeemed_at = now() where redeem_code = '${code}'`);
const before = ((await db.query(`select state from wallet_passes where serial = '${pass.serial}'`)).rows[0] as any).state.t;
files = unzipSync(new Uint8Array(await (await ws("GET", passPath, { auth: pass.auth_token })).arrayBuffer()));
pj = JSON.parse(new TextDecoder().decode(files["pass.json"]));
const after = ((await db.query(`select state from wallet_passes where serial = '${pass.serial}'`)).rows[0] as any).state.t;
check("inlöst i panelen: hämtningen visar nya läget och sparar ny tid", pj.storeCard.auxiliaryFields[0].key === "left" && after > before, pj.storeCard.headerFields[0].value);

// Apple säger att token inte gäller längre → registreringen tas bort
pushStatus = 410;
await moveStamps(A, yesterday(1));
r = await web("/web/tap", { device: A, token: "testkafe-abc12345" });
check("410: token tas bort", r.sync.some((s: string) => s.startsWith("apple:push_410")) &&
  (await db.query("select count(*)::int c from wallet_apple_devices")).rows[0].c === 0, JSON.stringify(r.sync));
pushStatus = 200;
r = await web("/web/card", { device: A, slug: "testkafe" });
check("utan registrerade iPhones: ingen push", pushes.length === 3);

// Avregistrering
await ws("POST", regPath, { auth: pass.auth_token, body: { pushToken: TOKEN } });
check("avregistrera: 200", (await ws("DELETE", regPath, { auth: pass.auth_token })).status === 200);
check("…och borta", (await ws("GET", listPath())).status === 404);
check("loggen tas emot", (await ws("POST", "/apple/v1/log", { body: { logs: ["test"] } })).status === 200);
check("okänd väg: 404", (await ws("GET", "/apple/v1/okand")).status === 404);
configured = false;
check("utan uppsättning: 503", (await ws("GET", passPath, { auth: pass.auth_token })).status === 503);

{
  const { handleApp } = await import("../supabase/functions/wallet/web.ts");
  const P = "d_AppIphone_Test1"; configured = true;
  await db.exec("set role anon"); await db.query("select public.tap_token($1, 'testkafe-abc12345')", [P]); await db.exec("reset role");
  await db.exec(`insert into wallet_settings(name, value) values ('apple_wallet_live_testkafe', '1') on conflict (name) do update set value = '1'`);
  const a = await handleApp(d, "/app/apple", { device: P, slug: "testkafe" }) as any;
  check("/app/apple ger länken till kortet", a.ok === true && new RegExp(`^${BASE}/apple/pass/[a-f0-9]{32}\\?k=[a-f0-9]{64}$`).test(a.url), JSON.stringify(a).slice(0, 80));
  const u = new URL(a.url), res = await handleApple({ sb: sb as any, base: BASE, apple: async () => cfg }, new Request(u), u.pathname.replace(/^.*?\/wallet/, ""), u) as Response;
  check("kortet går att hämta", res.status === 200 && res.headers.get("content-type") === "application/vnd.apple.pkpass");
}

// ── v24: butiken ändrar minsta ordervärde → push → iPhonen hämtar kortet med regeln ──────
{
  const { handleSync } = await import("../supabase/functions/wallet/web.ts");
  const B = "w_" + "b".repeat(32), T2 = "e".repeat(64); configured = true; pushStatus = 200;
  await web("/web/tap", { device: B, token: "testkafe-abc12345" }); await web("/web/apple", { device: B, slug: "testkafe" });
  const p2 = (await db.query(`select serial, auth_token, state from wallet_passes w join users u on u.id = w.user_id where u.device_id = '${B}'`)).rows[0] as any;
  await ws("POST", `/apple/v1/devices/iphone2/registrations/${PT}/${p2.serial}`, { auth: p2.auth_token, body: { pushToken: T2 } });
  const front = async () => { const f = unzipSync(new Uint8Array(await (await ws("GET", `/apple/v1/passes/${PT}/${p2.serial}`, { auth: p2.auth_token })).arrayBuffer()));
    const c = JSON.parse(new TextDecoder().decode(f["pass.json"])).storeCard; return { aux: c.auxiliaryFields[0], back: c.backFields.find((x: any) => x.key === "min_order")?.value }; };
  check("utan regel: KVAR på framsidan", (await front()).aux.label === "KVAR" && !(await front()).back);
  await db.exec("delete from net.calls"); await db.exec("update cafes set min_order_kr = 120 where slug = 'testkafe'");
  const mine = ((await db.query("select body from net.calls")).rows as any[]).map((x) => x.body).find((b) => b.serial === p2.serial);
  const n = pushes.length, sy = await handleSync(d, mine) as any;
  check("ändrad regel ger push till iPhonen", sy.sync.includes("apple:pushed") && pushes.length === n + 1 && pushes[n].includes(T2), JSON.stringify(sy));
  let f = await front(); check("iPhonen får kortet med regeln", f.aux.label === "MINSTA KÖP" && f.aux.value === "120\u00a0kr" && f.back === "Köp för minst 120\u00a0kr ger en stämpel.", JSON.stringify(f));
  check("ingen push till", (await handleSync(d, mine) as any).sync.includes("apple:same") && pushes.length === n + 1);
  await db.exec("update cafes set min_order_kr = null where slug = 'testkafe'"); await handleSync(d, mine);
  f = await front(); check("borttagen regel försvinner", f.aux.label === "KVAR" && !f.back && pushes.length === n + 2);
}

// ── v25: kortet finns redan i Apple Wallet ──────────────────────────────
{
  const { handleSync } = await import("../supabase/functions/wallet/web.ts");
  await db.exec(`insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short, stamps_needed, stamp_cooldown_seconds, reward_tiers)
    values ('krogen', 'Krogen', 'Restaurang', 'Lidingö', 'K', '#8E3B24', '#eee', '#333', 'Efterrätt', 'Efterrätt', 9, 10, '[{"at": 3, "text": "10 % på maten"}]');
    insert into tags(cafe_id, token) select id, 'krogen-abc12345' from cafes where slug = 'krogen';`);
  const K = "w_" + "3".repeat(32), T = { device: K, token: "krogen-abc12345" }, C = { device: K, slug: "krogen" };
  await web("/web/tap", T); await web("/web/apple", C);
  const pw = (await db.query("select serial, auth_token from wallet_passes w join users u on u.id = w.user_id where u.device_id = $1", [K])).rows[0] as any;
  const wallet = () => web("/web/wallet", { ...C, platform: "apple" });
  check("hämtat men inte tillagt: inte sparat", JSON.stringify(await wallet()) === '{"ok":true,"saved":false,"synced":false}');
  const reg = `/apple/v1/devices/iphone3/registrations/${PT}/${pw.serial}`;
  await ws("POST", reg, { auth: pw.auth_token, body: { pushToken: "d".repeat(64) } });
  check("tillagt i Wallet: sparat, utan länk", JSON.stringify(await wallet()) === '{"ok":true,"saved":true,"synced":true}');
  const front = async () => { const f = unzipSync(new Uint8Array(await (await ws("GET", `/apple/v1/passes/${PT}/${pw.serial}`, { auth: pw.auth_token })).arrayBuffer()));
    const c = JSON.parse(new TextDecoder().decode(f["pass.json"])).storeCard; return { n: c.headerFields[0].value, say: c.headerFields[0].changeMessage, status: c.secondaryFields[0] }; };
  const back = (dev: string) => moveStamps(dev, "stamped_at - interval '1 day'");
  check("första hämtningen är tyst", (await front()).say === undefined);
  await back(K); const n = pushes.length; r = await web("/web/tap", T); let f = await front();
  check("ny stämpel: push och Ny stämpel på låsskärmen", r.sync.join() === "apple:pushed" && pushes.length === n + 1 && f.n === "2 av 9" && f.say === "Ny stämpel: %@", JSON.stringify(f));
  check("samma kort igen ger samma text", (await front()).say === "Ny stämpel: %@");
  await back(K); await web("/web/tap", T); f = await front();
  check("belöningen klar: värdet i fältet är detsamma, så texten sitter på stämplarna", f.n === "3 av 9" && f.status.value === "10 % på maten" && f.status.label === "BELÖNING KLAR" && f.say === "Belöning klar! Du har %@ stämplar." && !f.status.changeMessage);
  await back(K); await web("/web/tap", T); f = await front();
  check("samlar vidare: vanlig stämpel, inte Belöning klar igen", f.n === "4 av 9" && f.say === "Ny stämpel: %@");
  const mv = await web("/web/move", { device: K }), APP = "d_app_krogen_2";
  await db.query("select public.wallet_move_claim($1, $2, true)", [APP, mv.code]); await back(APP);
  await db.exec("set role anon"); await db.query("select public.tap_token($1, 'krogen-abc12345')", [APP]); await db.exec("reset role");
  await handleSync(d, { serial: pw.serial, k: pw.auth_token }); f = await front();
  check("stämpeln i appen: kortet uppdateras tyst", f.n === "5 av 9" && f.say === undefined, JSON.stringify(f));
  await ws("DELETE", reg, { auth: pw.auth_token });
  check("borttaget ur Wallet: Lägg till visas igen", (await wallet()).saved === false);
}

console.log(`\n${ok} OK, ${fail} FEL`);
Deno.exit(fail ? 1 : 0);
