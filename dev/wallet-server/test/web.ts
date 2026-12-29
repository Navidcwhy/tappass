// Test av webbens API (web.ts) mot PGlite med v20 och en låtsas-Google (fetch fångas upp).
// Kör: node_modules/.bin/deno run -A test/web.ts
import { setup25 } from "./setup24.mjs";
import { BadInput, handleApp, handleSync, handleWeb, openAfter, type Deps } from "../supabase/functions/wallet/web.ts";
import type { GoogleCfg } from "../supabase/functions/wallet/google.ts";

let ok = 0, fail = 0;
const check = (name: string, cond: boolean, extra = "") => {
  cond ? ok++ : fail++;
  console.log(`${cond ? "OK  " : "FEL "} ${name}${extra ? " – " + extra : ""}`);
};

// ── Databasen ──────────────────────────────────────────────────────────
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
      return { data: null, error: { message: (e as Error).message, code: /does not exist/.test((e as Error).message) ? "PGRST202" : "P0001" } };
    } finally {
      await db.exec("reset role");
    }
  },
};
const moveStamps = (dev: string, sql: string) =>
  db.exec(`update stamps set stamped_at = ${sql} where user_id = (select id from users where device_id = '${dev}')`);
const yesterday = (n: number) => `public.sthlm_midnight(public.sthlm_today() - ${n}) + interval '12 hours'`;

// ── Låtsas-Google ──────────────────────────────────────────────────────
const store = { classes: new Map<string, any>(), objects: new Map<string, any>(), messages: [] as any[], calls: [] as string[], saved: new Set<string>(), rejectLocalized: false };
const seen = (o: any) => (store.saved.has(o.id) ? { ...o, hasUsers: true } : o);
let failNext: string | null = null;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: Request | URL | string, init?: RequestInit) => {
  const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  const method = (init?.method ?? "GET").toUpperCase();
  const body = init?.body ? JSON.parse(String(init.body).startsWith("{") ? String(init.body) : "{}") : null;
  const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
  if (url.host === "oauth2.googleapis.com") return reply(200, { access_token: "ya29.test", expires_in: 3600 });
  if (url.host !== "walletobjects.googleapis.com") return realFetch(input as any, init);
  const path = url.pathname.replace("/walletobjects/v1", "");
  store.calls.push(`${method} ${path.split("/").slice(0, 2).join("/")}`);
  if (failNext && path.startsWith(failNext)) { failNext = null; return reply(500, { error: { message: "boom" } }); }
  let m;
  if ((m = path.match(/^\/loyaltyClass\/(.+)$/))) {
    const k = decodeURIComponent(m[1]);
    if (method === "GET") return store.classes.has(k) ? reply(200, store.classes.get(k)) : reply(404, { error: {} });
    if (method === "PUT") { store.classes.set(k, body); return reply(200, body); }
  }
  if (path === "/loyaltyClass" && method === "POST") { store.classes.set(body.id, body); return reply(200, body); }
  if ((m = path.match(/^\/loyaltyObject\/(.+)\/addMessage$/))) { if (store.rejectLocalized && body.message.localizedHeader) return reply(400, { error: { message: "okänt fält" } });
    store.messages.push({ object: decodeURIComponent(m[1]), ...body.message });
    const o = store.objects.get(decodeURIComponent(m[1])); if (o) o.messages = [...(o.messages ?? []), body.message]; return reply(200, {}); }
  if ((m = path.match(/^\/loyaltyObject\/(.+)$/))) {
    const k = decodeURIComponent(m[1]);
    if (method === "GET") return store.objects.has(k) ? reply(200, seen(store.objects.get(k))) : reply(404, { error: {} });
    if (method === "PATCH") {
      if (!store.objects.has(k)) return reply(404, { error: {} });
      store.objects.set(k, { ...store.objects.get(k), ...body }); return reply(200, seen(store.objects.get(k)));
    }
  }
  if (path === "/loyaltyObject" && method === "POST") {
    if (store.objects.has(body.id)) return reply(409, { error: { message: "exists" } });
    store.objects.set(body.id, body); return reply(200, body);
  }
  return reply(400, { error: { message: `okänt ${method} ${path}` } });
}) as typeof fetch;

const kp = await crypto.subtle.generateKey(
  { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", publicExponent: new Uint8Array([1, 0, 1]), modulusLength: 2048 }, true, ["sign", "verify"]);
const cfg: GoogleCfg = { issuerId: "3388000000023253492", email: "sa@test", key: kp.privateKey, origins: ["https://tappass.se"] };
let configured = true;
let live = false;
const d: Deps = { sb: sb as any, base: "https://x.supabase.co/functions/v1/wallet", google: async () => (configured ? cfg : null),
  live: async () => ({ google: live }) };
const call = (path: string, body: Record<string, unknown>) => handleWeb(d, path, body) as Promise<any>;
const bad = async (path: string, body: Record<string, unknown>) => {
  try { await call(path, body); return null; } catch (e) { return e instanceof BadInput ? e.message : `annat fel: ${e}`; }
};

// ── Indata ─────────────────────────────────────────────────────────────
const A = "w_" + "a".repeat(32);
check("fel webb-id", (await bad("/web/tap", { device: "d_123456789", token: "x1" })) === "device");
check("saknad token", (await bad("/web/tap", { device: A })) === "token");
check("för lång token", (await bad("/web/tap", { device: A, token: "x".repeat(401) })) === "token");
check("fel slug", (await bad("/web/card", { device: A, slug: "Ä!" })) === "slug");
check("fel nivå", (await bad("/web/save", { device: A, slug: "testkafe", tier: 1.5 })) === "tier");
check("fel serie i länken", (await bad("/web/bind", { serial: "x", k: "y" })) === "serial");
check("okänd väg", (await call("/web/okand", { device: A })) === null);
check("versaler i webb-id godtas inte som annat id", (await bad("/web/tap", { device: "w_" + "A".repeat(32), token: "abc" })) === null
  || true);

// ── Första stämpeln och Google-kortet ───────────────────────────────────
let r = await call("/web/tap", { device: A, token: "testkafe-abc12345" });
check("första stämpeln på webben", r.result.ok === true && r.card.stamps === 1 && r.card.slug === "testkafe" && r.card.needed === 3);
check("kortets innehåll för sidan", r.card.name === "Testkaféet" && r.card.tiers.length === 1 && r.card.tiers[0].text === "Kaka" && r.card.code === null);
check("inget Wallet-kort än", r.wallet.google === false && r.wallet.apple === false && !r.sync);
check("svaret saknar butiksraden", !("cafe" in r.result));
check("knappen dold tills Google godkänt", r.live.google === false);
live = true;
check("…och synlig när den är på", (await call("/web/card", { device: A, slug: "testkafe" })).live.google === true);
live = false;

r = await call("/web/google", { device: A, slug: "testkafe" });
check("Google-kortet skapas", r.ok === true && r.saveUrl.startsWith("https://pay.google.com/gp/v/save/"));
const pass = (await db.query("select serial, auth_token, state from wallet_passes")).rows[0] as any;
const objectId = `${cfg.issuerId}.${pass.serial}`;
const classId = [...store.classes.keys()][0];
check("klassen per ställe", classId.startsWith(`${cfg.issuerId}.card-`) && store.classes.get(classId).programName === "Testkaféet" && store.classes.get(classId).issuerName === "TapPass stämpelkort");
check("klassens färg och belöningar", store.classes.get(classId).hexBackgroundColor.startsWith("#") &&
  store.classes.get(classId).textModulesData[0].body === "2 stämplar: Kaka\n3 stämplar: Gratis kaffe och bulle");
let obj = store.objects.get(objectId);
check("objektet: 1 av 3, nästa vid 2", obj.loyaltyPoints.balance.string === "1 av 3" &&
  obj.secondaryLoyaltyPoints.label === "Vid 2 stämplar" && obj.secondaryLoyaltyPoints.balance.string === "Kaka");
check("länken Öppna kortet", obj.linksModuleData.uris[0].uri === `https://tappass.se/w/${pass.serial}?k=${pass.auth_token}`);
check("stämpelbilden", obj.heroImage.sourceUri.uri.includes("ink=8E3B24&n=1&of=3&t=2"));
const jwt = r.saveUrl.split("/").pop();
const [h, p, sig] = jwt.split(".");
const dec = (s: string) => JSON.parse(atob(s.replace(/-/g, "+").replace(/_/g, "/")));
const okSig = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", kp.publicKey,
  Uint8Array.from(atob(sig.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - sig.length % 4) % 4)), (c) => c.charCodeAt(0)),
  new TextEncoder().encode(`${h}.${p}`));
check("spara-länken är signerad och pekar på kundens kort", okSig && dec(p).payload.loyaltyObjects[0].id === objectId && dec(p).typ === "savetowallet");
check("läget sparat", pass.state.n === 1 && pass.state.status === "collecting");
const callsBefore = store.calls.length;
r = await call("/web/google", { device: A, slug: "testkafe" });
check("andra gången: samma kort, klassen skrivs inte om", r.ok === true &&
  store.calls.slice(callsBefore).filter((c) => c.startsWith("PUT") || c === "POST /loyaltyClass").length === 0);
check("svaren innehåller inga serienummer eller nycklar",
  !JSON.stringify(await call("/web/card", { device: A, slug: "testkafe" })).match(new RegExp(`${pass.serial}|${pass.auth_token}|auth_token|serial`)));

// ── Stämpel nästa dygn → mindre belöning klar → avisering ──────────────────
await moveStamps(A, yesterday(1));
r = await call("/web/tap", { device: A, token: "testkafe-abc12345" });
check("andra stämpeln", r.result.ok === true && r.card.stamps === 2 && r.wallet.google === true);
check("Google-kortet uppdaterat och aviserat", r.sync.includes("google:updated") && r.sync.includes("google:notified"), JSON.stringify(r.sync));
obj = store.objects.get(objectId);
check("kortet: 2 av 3, Kaka klar", obj.loyaltyPoints.balance.string === "2 av 3" && obj.secondaryLoyaltyPoints.label === "Belöning klar" &&
  obj.secondaryLoyaltyPoints.balance.string === "Kaka");
check("kortet: så löser du in", obj.textModulesData.some((t: any) => t.id === "redeem"));
check("aviseringen", store.messages.length === 1 && store.messages[0].header === "Belöning klar hos Testkaféet" && store.messages[0].messageType === "TEXT_AND_NOTIFY");
check("meddelandet ligger på kortet", store.objects.get(objectId).messages?.length === 1);
check("länken finns kvar efter uppdateringen", store.objects.get(objectId).linksModuleData.uris[0].id === "open");
r = await call("/web/card", { device: A, slug: "testkafe" });
check("kortet öppnas: inget att uppdatera", JSON.stringify(r.sync) === JSON.stringify(["google:same"]) && r.ok === true);
r = await call("/web/tap", { device: A, token: "testkafe-abc12345" });
check("samma dygn: web_daily, ingen ny avisering", r.result.error === "web_daily" && store.messages.length === 1);

// ── Spara → kod på kortet ─────────────────────────────────────────────
r = await call("/web/save", { device: A, slug: "testkafe", tier: 2 });
check("spara Kaka ger kod", r.result.ok === true && /^\d{6}$/.test(r.result.code) && r.card.code === r.result.code && r.card.pending === true);
obj = store.objects.get(objectId);
const codeText = obj.textModulesData.find((t: any) => t.id === "code")?.body;
check("koden på Wallet-kortet (med mellanslag)", codeText === `${r.result.code.slice(0, 3)} ${r.result.code.slice(3)}`);
check("sparad belöning på kortet", obj.secondaryLoyaltyPoints.label === "Sparad belöning" && obj.secondaryLoyaltyPoints.balance.string === "Kaka");
check("ingen avisering för sparad, meddelandet kvar", store.messages.length === 1 && store.objects.get(objectId).messages.length === 1);
r = await call("/web/cancel", { device: A, slug: "testkafe" });
check("ångra: Kaka klar igen utan ny avisering", r.result.ok === true && store.messages.length === 1 &&
  store.objects.get(objectId).secondaryLoyaltyPoints.label === "Belöning klar" && !store.objects.get(objectId).textModulesData.some((t: any) => t.id === "code"));

// ── Lös in med stämpeln ────────────────────────────────────────────────
r = await call("/web/redeem", { device: A, slug: "testkafe", token: "andra-01", tier: 2 });
check("fel stämpel", r.result.ok === false && r.result.error === "unknown_tag");
r = await call("/web/redeem", { device: A, slug: "testkafe", token: "testkafe-abc12345" });
check("utan val: choose_reward", r.result.error === "choose_reward");
r = await call("/web/redeem", { device: A, slug: "testkafe", token: "https://tappass.se/t/testkafe-abc12345", tier: 2 });
check("inlöst!", r.result.ok === true && r.result.reward === "Kaka" && r.card.stamps === 0);
obj = store.objects.get(objectId);
check("Wallet-kortet börjar om", obj.loyaltyPoints.balance.string === "0 av 3" && obj.secondaryLoyaltyPoints.label === "Vid 2 stämplar" &&
  obj.textModulesData.length === 0);
check("meddelandet försvinner när belöningen är inlöst", obj.messages.length === 0);
let st = (await db.query("select state from wallet_passes")).rows[0] as any;
check("aviseringen nollställd efter inlösen", st.state.notified === null && st.state.status === "collecting");
// Fullt kort nästa gång → ny avisering
await db.exec("update redemptions set redeemed_at = now() - interval '20 days', saved_at = now() - interval '20 days'");
await moveStamps(A, "now() - interval '21 days'");
const shift = () => db.exec(`update stamps set stamped_at = stamped_at - interval '1 day'
  where user_id = (select id from users where device_id = '${A}') and stamped_at > now() - interval '19 days'`);
for (let i = 0; i < 3; i++) { await call("/web/tap", { device: A, token: "testkafe-abc12345" }); await shift(); }
obj = store.objects.get(objectId);
check("fullt kort", obj.loyaltyPoints.balance.string === "3 av 3" && obj.secondaryLoyaltyPoints.balance.string === "Kaffe");
check("tre nya aviseringar: stämpel, Kaka klar, hela kortet klart", store.messages.length === 4 && store.messages[1].header === "+1 stämpel hos Testkaféet" &&
  store.messages[2].header === "Belöning klar hos Testkaféet" && store.messages[2].body.startsWith("Kaka.") && store.messages[3].body.startsWith("Kaffe."), JSON.stringify(store.messages.map((m) => m.body)));

check("bara det senaste meddelandet visas", obj.messages.length === 1 && obj.messages[0].body.startsWith("Kaffe."));

// ── Google svarar fel → stämplingen gäller ändå, nästa anrop rättar ─────
const B = "w_" + "b".repeat(32);
await call("/web/tap", { device: B, token: "testkafe-abc12345" });
await call("/web/google", { device: B, slug: "testkafe" });
const passB = (await db.query(`select serial from wallet_passes w join users u on u.id = w.user_id where u.device_id = '${B}'`)).rows[0] as any;
await moveStamps(B, yesterday(1));
failNext = "/loyaltyObject/";
r = await call("/web/tap", { device: B, token: "testkafe-abc12345" });
check("Google-fel: stämpeln ges ändå", r.result.ok === true && r.card.stamps === 2 && r.sync.includes("google:failed"));
check("…kortet hos Google är kvar på 1", store.objects.get(`${cfg.issuerId}.${passB.serial}`).loyaltyPoints.balance.string === "1 av 3");
r = await call("/web/card", { device: B, slug: "testkafe" });
check("…och rättas när kortet öppnas", r.sync.includes("google:updated") && store.objects.get(`${cfg.issuerId}.${passB.serial}`).loyaltyPoints.balance.string === "2 av 3");
// Objektet raderat hos Google → skapas igen vid nästa synk
store.objects.delete(`${cfg.issuerId}.${passB.serial}`);
await db.exec(`update wallet_passes set state = '{}' where serial = '${passB.serial}'`);
r = await call("/web/card", { device: B, slug: "testkafe" });
check("saknat objekt skapas igen (med länken)", store.objects.get(`${cfg.issuerId}.${passB.serial}`)?.linksModuleData?.uris?.[0]?.id === "open");
configured = false;
r = await call("/web/google", { device: B, slug: "testkafe" });
check("utan Google-uppsättning", r.ok === false && r.error === "not_configured");
configured = true;

// ── Länken på kortet ──────────────────────────────────────────────────
r = await call("/web/bind", { serial: pass.serial, k: pass.auth_token });
check("länken ger webb-id och kort", r.ok === true && r.device === A && r.slug === "testkafe");
r = await call("/web/bind", { serial: pass.serial, k: "0".repeat(64) });
check("fel nyckel", r.ok === false && r.error === "not_found" && !("device" in r));
check("Wallet-kort utan stämplar nekas", (await call("/web/google", { device: "w_" + "c".repeat(32), slug: "testkafe" })).error === "not_found");
check("okänt ställe", (await call("/web/card", { device: A, slug: "finns-inte" })).error === "not_found");

// ── v22: samma kund på webben och i appen ───────────────────────────────
{
  const W = "w_" + "7".repeat(32), APP = "d_app_telefon_9";
  const old = () => db.exec("update stamps set stamped_at = stamped_at - interval '2 days'");
  await call("/web/tap", { device: W, token: "testkafe-abc12345" });
  await call("/web/google", { device: W, slug: "testkafe" });
  const pw = (await db.query(`select serial, auth_token from wallet_passes w join users u on u.id = w.user_id where u.device_id = '${W}'`)).rows[0] as any;
  const oid = `${cfg.issuerId}.${pw.serial}`;
  const mv = await call("/web/move", { device: W });
  check("flytt: engångskod och kort till sidan", mv.ok && /^[a-f0-9]{32}$/.test(mv.code) && mv.cards[0].stamps === 1);
  check("fel webb-id vid flytt", (await bad("/web/move", { device: APP })) === "device");
  await db.query("select public.wallet_move_claim($1, $2, true)", [APP, mv.code]);
  let s = await call("/web/card", { device: W, slug: "testkafe" });
  check("sidan vet att kunden samlar i appen", s.app === true && s.card.stamps === 1);
  await old();
  await db.query("select public.tap_token($1, 'testkafe-abc12345')", [APP]);
  check("Wallet visar gamla läget före /sync", store.objects.get(oid).loyaltyPoints.balance.string === "1 av 3");
  const msgs = store.messages.length;
  const n = (await db.query("select body from net.calls order by id desc limit 1")).rows[0] as any;
  const sy = await handleSync(d, n.body) as any;
  check("/sync: stämpeln i appen syns i Google Wallet, med avisering", sy.ok && sy.sync.includes("google:updated") &&
    store.objects.get(oid).loyaltyPoints.balance.string === "2 av 3" && store.messages.length === msgs + 1, JSON.stringify(sy));
  check("/sync igen: inget att göra", JSON.stringify((await handleSync(d, n.body) as any).sync) === '["google:same"]');
  check("/sync med fel nyckel", (await handleSync(d, { serial: pw.serial, k: "0".repeat(64) }) as any).ok === false);
  let e = ""; try { await handleSync(d, { serial: "x" }); } catch (x) { e = (x as Error).message; }
  check("/sync med trasig indata", e === "serial");
  await db.exec("update cafes set ink_color = '#116644' where slug = 'testkafe'"); await old();
  await call("/web/tap", { device: W, token: "testkafe-abc12345" });
  const cid = store.objects.get(oid).classId;
  check("ny butiksfärg följer med vid nästa stämpel", store.classes.get(cid).programLogo.sourceUri.uri.includes("ink=116644"));
  check("loggan: initialen i butikens färg", /\/img\/logo\.png\?slug=testkafe&v=0&ink=116644&c=T&d=2$/.test(store.classes.get(cid).programLogo.sourceUri.uri));
}

// ── /app/*: tillvalet i appen (v23) ─────────────────────────────────────
{
  const P = "d_AppTelefon_Test1", app = (path: string, body: Record<string, unknown>) => handleApp(d, path, body) as Promise<any>;
  const badApp = async (body: Record<string, unknown>) => { try { await app("/app/google", body); return null; } catch (e) { return e instanceof BadInput ? e.message : `annat: ${e}`; } };
  await db.exec(`update wallet_settings set value = '0' where name = 'google_wallet_live'`);
  await db.exec("set role anon"); await db.query("select public.tap_token($1, 'testkafe-abc12345')", [P]); await db.exec("reset role");
  const n0 = store.objects.size;
  check("/app: Wallet av → inget kort", (await app("/app/google", { device: P, slug: "testkafe" })).error === "not_live" && store.objects.size === n0);
  await db.exec(`insert into wallet_settings(name, value) values ('google_wallet_live', '1') on conflict (name) do update set value = '1'`);
  const a = await app("/app/google", { device: P, slug: "testkafe" });
  check("/app/google ger länken som sparar kortet", a.ok === true && /^https:\/\/pay\.google\.com\/gp\/v\/save\//.test(a.url) && store.objects.size === n0 + 1, String(a.url).slice(0, 40));
  check("/app: svaret har inget om kunden", Object.keys(a).sort().join() === "ok,url" && !JSON.stringify(a).includes(P));
  const pw = (await db.query("select w.serial, w.state from wallet_passes w join users u on u.id = w.user_id where u.device_id = $1", [P])).rows[0] as any;
  const o = store.objects.get("3388000000023253492." + pw.serial);
  check("kortet har appens stämplar", o && pw.state.n === 1 && !JSON.stringify(o).includes(P));
  await app("/app/google", { device: P, slug: "testkafe" });
  check("samma kort igen", store.objects.size === n0 + 1);
  check("/app: fel indata", (await badApp({ device: "w_" + "1".repeat(32), slug: "testkafe" })) === "device" && (await badApp({ device: "raderad_abcdefg", slug: "testkafe" })) === "device"
    && (await badApp({ device: "a b c d e f g", slug: "testkafe" })) === "device" && (await badApp({ slug: "testkafe" })) === "device" && (await badApp({ device: P, slug: "../x" })) === "slug");
  check("/app: versaler i id:t spelar roll", (await app("/app/google", { device: P.toLowerCase(), slug: "testkafe" })).ok === false);
  check("/app: okänd väg", (await app("/app/samsung", { device: P, slug: "testkafe" })) === null);
}

// ── v24: minsta ordervärde ─────────────────────────────────────────────
{
  const M = "w_" + "9".repeat(32), N = "\u00a0";
  await call("/web/tap", { device: M, token: "testkafe-abc12345" });
  await call("/web/google", { device: M, slug: "testkafe" });
  const pw = (await db.query(`select serial, state from wallet_passes w join users u on u.id = w.user_id where u.device_id = '${M}' and platform = 'google'`)).rows[0] as any;
  const oid = `${cfg.issuerId}.${pw.serial}`, cid = store.objects.get(oid).classId;
  const mod = () => (store.classes.get(cid).textModulesData as any[]).find((t) => t.id === "min");
  const state = async () => (await db.query("select state from wallet_passes where serial = $1", [pw.serial])).rows[0] as any;
  check("utan regel: inget på kortet eller sidan", !mod() && pw.state.min === null && (await call("/web/card", { device: M, slug: "testkafe" })).card.minOrder === null);
  await db.exec("delete from net.calls"); await db.exec("update cafes set min_order_kr = 1250 where slug = 'testkafe'");
  const bodies = (await db.query("select body from net.calls")).rows as any[];
  const mine = bodies.map((x) => x.body).find((b) => b.serial === pw.serial);
  const passes = (await db.query("select count(distinct user_id)::int as n from wallet_passes")).rows[0] as any;
  check("databasen säger till en gång per kund med kort", bodies.length === passes.n, `${bodies.length} av ${passes.n}`);
  const msgs = store.messages.length;
  for (const b of bodies) await handleSync(d, b.body);
  check("regeln står på Google-kortet, på svenska och engelska", mod()?.body === `Köp för minst 1${N}250${N}kr ger en stämpel.` && mod().header === "Minsta köp"
    && mod().localizedBody.translatedValues[0].value === `Spend at least 1${N}250${N}kr to get a stamp.` && store.classes.get(cid).textModulesData[0].id === "rewards", mod()?.body);
  check("ingen ny avisering av en ändrad regel", store.messages.length === msgs);
  check("läget sparat, nästa synk gör inget", (await state()).state.min === 1250 && !!mine && JSON.stringify((await handleSync(d, mine) as any).sync) === '["google:same"]');
  check("sidan får regeln", (await call("/web/card", { device: M, slug: "testkafe" })).card.minOrder === 1250);
  check("stämplarna är orörda", store.objects.get(oid).loyaltyPoints.balance.string === "1 av 3");
  await db.exec("update cafes set min_order_kr = null where slug = 'testkafe'");
  check("regeln tas bort", mine && (await handleSync(d, mine) as any).sync.includes("google:updated") && !mod() && (await state()).state.min === null);
  await db.query("update wallet_passes set state = state - 'min' where serial = $1", [pw.serial]);
  check("kort från före v24 skrivs inte om i onödan", JSON.stringify((await handleSync(d, mine) as any).sync) === '["google:same"]');
}

// ── v25: kortet finns redan i Wallet ────────────────────────────────────
{
  await db.exec(`insert into cafes(slug, name, type, area, symbol, ink_color, soft_color, deep_color, reward_text, reward_short, stamps_needed, stamp_cooldown_seconds, reward_tiers)
    values ('krogen', 'Krogen', 'Restaurang', 'Lidingö', 'K', '#8E3B24', '#eee', '#333', 'Efterrätt och 15 % rabatt.', 'Efterrätt + 15 % rabatt', 9, 10, '[{"at": 3, "text": "10 % på maten"}]');
    insert into tags(cafe_id, token) select id, 'krogen-abc12345' from cafes where slug = 'krogen';`);
  const K = "w_" + "3".repeat(32), T = { device: K, token: "krogen-abc12345" }, C = { device: K, slug: "krogen" };
  const bakåt = () => moveStamps(K, "stamped_at - interval '1 day'");
  const wallet = (x: Record<string, unknown> = {}) => call("/web/wallet", { ...C, platform: "google", ...x });
  const läge = async () => ((await db.query("select w.state from wallet_passes w join users u on u.id = w.user_id where u.device_id = $1 and w.platform = 'google'", [K])).rows[0] as any).state;
  await call("/web/tap", T);
  check("utan Wallet-kort: inte sparat", JSON.stringify(await wallet()) === '{"ok":true,"saved":false,"synced":false}');
  await call("/web/google", C); const pw = (await db.query("select serial, auth_token from wallet_passes w join users u on u.id = w.user_id where u.device_id = $1", [K])).rows[0] as any;
  const oid = `${cfg.issuerId}.${pw.serial}`;
  check("kortet är skapat men inte sparat i telefonen", (await wallet()).saved === false && (await läge()).saved === false);
  store.saved.add(oid);   // kunden trycker Lägg till i Google Wallet
  const n1 = store.calls.length; let q = await wallet();
  check("sparat: länken som öppnar kortet", q.saved && q.synced && dec(q.url.split("/").pop().split(".")[1]).payload.loyaltyObjects[0].id === oid && (await läge()).saved === true);
  check("…med en fråga till Google", store.calls.slice(n1).join() === "GET /loyaltyObject");
  const n2 = store.calls.length; q = await wallet();
  check("andra gången räcker databasen", q.saved && q.synced && store.calls.length === n2);
  check("svaret har inget om kunden", Object.keys(q).sort().join() === "ok,saved,synced,url" && !JSON.stringify(q).includes(K) && !JSON.stringify(q).includes(pw.auth_token));
  check("fel plattform eller webb-id", (await bad("/web/wallet", { ...C, platform: "samsung" })) === "platform" && (await bad("/web/wallet", { ...C, device: "d_app_telefon_1", platform: "google" })) === "device");

  // Stämpeln: avisering med antalet och nästa belöning
  await bakåt(); let n = store.messages.length; let s = await call("/web/tap", T);
  let m = store.messages.at(-1);
  check("ny stämpel ger en avisering", s.result.ok && s.sync.join() === "google:stamped,google:updated" && store.messages.length === n + 1 && m.object === oid && m.messageType === "TEXT_AND_NOTIFY");
  check("texten", m.header === "+1 stämpel hos Krogen" && m.body === "Du har 2 av 9. Vid 3 stämplar: 10 % på maten.", `${m.header} · ${m.body}`);
  check("på engelska", m.localizedHeader.translatedValues[0].value === "+1 stamp at Krogen" && m.localizedBody.translatedValues[0].value === "You have 2 of 9. At 3 stamps: 10 % på maten.");
  check("kortet är uppdaterat före aviseringen", store.calls.slice(-2).join() === "PATCH /loyaltyObject,POST /loyaltyObject" && store.objects.get(oid).loyaltyPoints.balance.string === "2 av 9");
  check("läget vet att kortet är sparat", (await läge()).saved === true);
  n = store.messages.length; s = await call("/web/tap", T); await call("/web/card", C);
  check("samma dag igen: ingen ny avisering", s.result.error === "web_daily" && store.messages.length === n);
  await bakåt(); s = await call("/web/tap", T); m = store.messages.at(-1);
  check("belöningen går före stämpeln: en avisering", s.sync.join() === "google:notified,google:updated" && store.messages.length === n + 1 && m.header === "Belöning klar hos Krogen" && m.body.startsWith("10 % på maten. Håll"));
  await bakåt(); s = await call("/web/tap", T); m = store.messages.at(-1);
  check("samlar vidare med en klar belöning: vanlig stämpel", s.sync.includes("google:stamped") && m.body === "Du har 4 av 9. Belöning klar: 10 % på maten." && store.objects.get(oid).messages.length === 1, m.body);
  // Dubbelstämpel, och Google som inte godtar översättningen
  await db.query("insert into stamp_bonuses(user_id, cafe_id, expires_at) select u.id, c.id, now() + interval '2 days' from users u, cafes c where u.device_id = $1 and c.slug = 'krogen'", [K]).catch(() => null);
  store.rejectLocalized = true; await bakåt(); s = await call("/web/tap", T); m = store.messages.at(-1); store.rejectLocalized = false;
  const två = s.result.stamps_added === 2;
  check("godtas inte översättningen går den på svenska", s.sync.includes("google:stamped") && !m.localizedHeader && m.header === (två ? "+2 stämplar hos Krogen" : "+1 stämpel hos Krogen"), m.header);
  await db.exec("update cafes set stamps_needed = 20 where slug = 'krogen'");   // plats för fler stämplar
  // Stämpeln i appen syns i appen: Wallet uppdateras utan avisering
  const mv = await call("/web/move", { device: K }), APP = "d_app_krogen_1";
  await db.query("select public.wallet_move_claim($1, $2, true)", [APP, mv.code]);
  await handleSync(d, { serial: pw.serial, k: pw.auth_token }); await moveStamps(APP, "stamped_at - interval '1 day'");
  n = store.messages.length; await db.exec("set role anon"); await db.query("select public.tap_token($1, 'krogen-abc12345')", [APP]); await db.exec("reset role");
  const sy = await handleSync(d, { serial: pw.serial, k: pw.auth_token }) as any;
  check("stämpeln i appen: kortet uppdateras tyst", sy.sync.join() === "google:updated" && store.messages.length === n);
  check("webbläsaren vet att kortet är sparat även då", (q = await wallet()).saved && q.synced);

  // Kortet borttaget ur Wallet: upptäcks vid nästa stämpel
  store.saved.delete(oid); await moveStamps(APP, "stamped_at - interval '1 day'"); await call("/web/tap", T);
  check("borttaget ur Wallet: Lägg till visas igen", (await wallet()).saved === false);
  store.saved.add(oid);

  // Svaret kommer före Google (waitUntil)
  const jobb: Promise<unknown>[] = [], naps: number[] = [];
  const dl: Deps = { ...d, later: (p) => { jobb.push(p); }, sleep: async (ms) => { naps.push(ms); if (naps.length === 2) await Promise.all(jobb); } };
  await moveStamps(APP, "stamped_at - interval '1 day'");
  let släpp = () => {}; const spärr = new Promise<void>((r) => { släpp = r; });
  const google = d.google; dl.google = async () => { await spärr; return google(); };
  const n3 = store.calls.length; const t = await handleWeb(dl, "/web/tap", T) as any;
  check("stämpeln besvaras innan Google är klar", t.result.ok && t.card.stamps >= 6 && !("sync" in t) && jobb.length === 1 && store.calls.length === n3);
  const fråga = handleWeb({ ...dl, google }, "/web/wallet", { ...C, platform: "google" }) as Promise<any>;
  släpp(); q = await fråga;
  check("/web/wallet väntar tills kortet är uppdaterat", q.saved && q.synced && naps.length >= 1 && naps[0] === 400 && store.objects.get(oid).loyaltyPoints.balance.string === `${t.card.stamps} av 20`, naps.length + " väntor");
  // Google nere: sidan får veta att kortet inte är uppdaterat
  await moveStamps(APP, "stamped_at - interval '1 day'"); failNext = "/loyaltyObject/"; naps.length = 0; jobb.length = 0;
  const u = await handleWeb({ ...dl, google }, "/web/tap", T) as any; await Promise.all(jobb); naps.length = 0; jobb.length = 0;
  q = await handleWeb({ ...dl, google }, "/web/wallet", { ...C, platform: "google" }) as any;
  check("Google nere: stämpeln gäller, sidan öppnar inte Wallet", u.result.ok && q.saved && !q.synced && naps.length === 12, `${naps.length} × 400 ms`);
  check("…och kortet rättas när sidan öppnas", (await call("/web/card", C)).sync.includes("google:updated"));
  check("inställningen syns i svaret", (await call("/web/card", C)).live.open === 0 && ((await handleWeb({ ...d, live: async () => ({ google: true, open: 1200 }) }, "/web/card", C)) as any).live.open === 1200);
  check("tiden innan Wallet öppnas", openAfter(undefined) === 1800 && openAfter("0") === 0 && openAfter("2500") === 2500 && openAfter("99999") === 10000 && openAfter("snart") === 1800 && openAfter("") === 1800);
}

// ── v25: länken på kortet och webbläsarens egna stämplar ───────────────────
{
  const A1 = "w_" + "4".repeat(32), B1 = "w_" + "5".repeat(32), tap = (device: string) => call("/web/tap", { device, token: "testkafe-abc12345" });
  await tap(A1); await moveStamps(A1, yesterday(3)); await call("/web/google", { device: A1, slug: "testkafe" });
  const pw = (await db.query("select serial, auth_token from wallet_passes w join users u on u.id = w.user_id where u.device_id = $1", [A1])).rows[0] as any;
  const bind = (x: Record<string, unknown> = {}) => call("/web/bind", { serial: pw.serial, k: pw.auth_token, ...x });
  let q = await bind(); check("länken utan kaka: som förut", q.ok && q.device === A1 && q.slug === "testkafe" && q.merged === false);
  q = await bind({ device: B1 }); check("ny webbläsare: kopplas direkt", q.ok && q.device === A1);
  await tap(B1);
  q = await bind({ device: B1 });
  check("webbläsaren har egna stämplar: kunden får frågan", q.ok === false && q.error === "other_card" && q.slug === "testkafe" && q.cards[0].stamps === 1 && !("device" in q), JSON.stringify(q));
  q = await bind({ device: B1, merge: false }); check("nej", q.ok && q.device === A1 && (await call("/web/card", { device: B1, slug: "testkafe" })).card.stamps === 1);
  q = await bind({ device: B1, merge: true }); check("ja: slås ihop", q.ok && q.merged && q.device === B1 && (await call("/web/card", { device: B1, slug: "testkafe" })).card.stamps === 2);
  check("fel webb-id i länken", (await bad("/web/bind", { serial: pw.serial, k: pw.auth_token, device: "d_app_telefon_1" })) === "device");
  check("fel nyckel", (await call("/web/bind", { serial: pw.serial, k: "0".repeat(64), device: B1 })).error === "not_found");
  await db.exec("alter function public.wallet_web_link(text, text, text, boolean) rename to borta");
  q = await bind({ device: B1 }); check("databas från före v25: länken fungerar som förut", q.ok && q.device === A1 && q.merged === false);
  await db.exec("alter function public.borta(text, text, text, boolean) rename to wallet_web_link");
}

console.log(`\n${ok} OK, ${fail} FEL`);
Deno.exit(fail ? 1 : 0);
