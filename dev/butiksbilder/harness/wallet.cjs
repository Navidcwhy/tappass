// Funktionstest av Wallet som tillval (v23) i den riktiga appen (web-bygget)
const pw = require("playwright"); const L = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (o = {}) => L({ ...o, executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const { openApp, stopServer, sleep } = require("./lib.cjs");
let ok = 0, fail = 0; const check = (n, c, x = "") => { c ? ok++ : fail++; console.log(`${c ? "OK  " : "FEL "} ${n}${x ? " – " + x : ""}`); };
const H = { "access-control-allow-origin": "*", "content-type": "application/json", "access-control-allow-headers": "*" };
const ASK = /Vill du ha kortet i (Google Wallet|Apple Wallet) också/;
(async () => {
  require("fs").mkdirSync("out", { recursive: true });
  const run = async (name, { offer = () => "add", add = () => ({ ok: true, url: "https://pay.google.com/gp/v/save/test" }), os = "android", prefs = {}, statusOk = true, size }, f) => {
    const { browser, page, calls, errors, context } = await openApp({ os, size: size || { width: 393, height: 830 }, scale: 1.5, prefs });
    const adds = []; let n = 0; const k = os === "ios" ? "apple" : "google";
    await context.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return { opener: null }; }; });
    await page.route("**/rest/v1/rpc/wallet_app_status", async (r) => {
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
      n++; if (!statusOk) return r.fulfill({ status: 404, headers: H, body: '{"message":"finns inte"}' });
      const cards = Object.fromEntries(["cafe-blaklint", "bageri-glod", "lunchkompaniet", "grona-skalen", "glassbaren-maja"].map((s) => [s, { google: null, apple: null, [k]: offer(s, adds) }]));
      return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, cards }) });
    });
    await page.route("**/functions/v1/wallet/app/*", async (r) => {
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
      const b = JSON.parse(r.request().postData()); adds.push({ path: new URL(r.request().url()).pathname.split("/").pop(), ...b });
      await sleep(350); const x = add(b, adds.length); return x === "abort" ? r.abort() : r.fulfill({ status: 200, headers: H, body: JSON.stringify(x) });
    });
    await page.reload(); await sleep(4000);
    const vis = (t) => page.getByText(t, { exact: false }).first().isVisible().catch(() => false);
    await f({ page, calls, adds, vis, statusCalls: () => n, opened: () => page.evaluate(() => window.__opened), ask: () => page.evaluate(() => JSON.parse(localStorage.getItem("tappass.walletAsk") || "null")),
      stamp: async (slug, wait = 8000) => { await page.evaluate((u) => window.__openUrl(u), "https://tappass.se/t/" + slug + "-" + { "grona-skalen": "q9", "cafe-blaklint": "k7", "bageri-glod": "p2", "glassbaren-maja": "x3" }[slug]); await sleep(wait); },
      button: () => page.getByRole("button", { name: /Lägg till i (Google Wallet|Apple Plånbok)/ }), shot: (x) => page.screenshot({ path: `out/wallet-${x}.png` }) });
    const e = errors.filter((x) => !/Failed to load resource|useNativeDriver|pointerEvents|shadow/i.test(x)); check(name + ": inga JS-fel", e.length === 0, e.slice(0, 2).join(" | "));
    await browser.close();
  };
  let S = "grona-skalen";
  await run("lägg till", { offer: (s, adds) => adds.length ? "added" : "add" }, async ({ vis, stamp, button, adds, opened, ask, shot, page }) => {
    check("ingen fråga vid start", !(await vis(ASK)));
    await stamp(S); check("frågan kommer efter stämpeln", await vis(ASK) && await vis("Nej tack")); await shot("fraga");
    check("frågan räknas som ställd", JSON.stringify(await ask()) === JSON.stringify({ off: false, asked: [S] }));
    await button().click(); await sleep(120); await shot("vantar"); await sleep(900);
    check("kortet skapas för rätt ställe och telefon", adds.length === 1 && adds[0].path === "google" && adds[0].slug === S && /.{8,}/.test(adds[0].device));
    check("Google Wallet öppnas", (await opened()).join() === "https://pay.google.com/gp/v/save/test", (await opened()).join());
    check("arket stängs", !(await vis(ASK)));
    await page.getByText("Ställen", { exact: true }).last().click(); await sleep(400);
    await page.getByText("Gröna Skålen").first().click(); await sleep(700);
    check("ställets sida: finns i Google Wallet", await vis("Finns i Google Wallet")); await page.getByText("Lägg till igen").scrollIntoViewIfNeeded(); await shot("stalle-finns");
    await page.getByText("Lägg till igen").click(); await sleep(300); await button().click(); await sleep(900);
    check("lägg till igen", adds.length === 2);
  });
  await run("nej tack", {}, async ({ page, vis, stamp, ask, adds, button, shot }) => {
    await stamp(S); await page.getByText("Nej tack", { exact: true }).click(); await sleep(400);
    check("Nej tack stänger och sparas", !(await vis(ASK)) && (await ask()).off === true && adds.length === 0);
    await stamp("glassbaren-maja"); check("ingen ny fråga hos nästa ställe", !(await vis(ASK)));
    await page.getByText("Ställen", { exact: true }).last().click(); await sleep(400); await page.getByText("Gröna Skålen").first().click(); await sleep(700);
    check("knappen finns kvar på ställets sida", (await button().count()) === 1); await button().scrollIntoViewIfNeeded(); await shot("stalle");
  });
  await run("en gång per kort", { prefs: { "tappass.walletAsk": JSON.stringify({ off: false, asked: [S] }) } }, async ({ vis, stamp }) => { await stamp(S); check("ingen fråga andra gången", !(await vis(ASK))); });
  await run("finns redan", { offer: () => "added" }, async ({ vis, stamp }) => { await stamp(S); check("ingen fråga när kortet finns", !(await vis(ASK))); });
  await run("Wallet av", { offer: () => null }, async ({ vis, stamp, page, button }) => {
    await stamp(S); check("ingen fråga när Wallet är av", !(await vis(ASK)));
    await page.getByText("Ställen", { exact: true }).last().click(); await sleep(400); await page.getByText("Gröna Skålen").first().click(); await sleep(700);
    check("ingen knapp när Wallet är av", (await button().count()) === 0 && !(await vis("Finns i Google Wallet")));
  });
  await run("server före v23", { statusOk: false }, async ({ vis, stamp }) => { await stamp(S); check("ingen fråga mot en äldre server", !(await vis(ASK))); });
  await run("fel", { add: (b, n) => n === 1 ? "abort" : n === 2 ? { ok: false, error: "not_live" } : { ok: true, url: "https://pay.google.com/x" } }, async ({ vis, stamp, button, opened, shot }) => {
    await stamp(S); await button().click(); await sleep(900); check("nätfel förklaras", await vis("Kontrollera uppkopplingen och försök igen.")); await shot("fel");
    await button().click(); await sleep(900); check("avstängt förklaras", await vis("Det går inte att lägga till kortet just nu"));
    await button().click(); await sleep(900); check("tredje försöket öppnar", (await opened()).length === 1 && !(await vis(ASK)));
  });
  const SER = "a".repeat(32), KEY = "b".repeat(64), PASS = `https://x.supabase.co/functions/v1/wallet/apple/pass/${SER}?k=${KEY}`;
  await run("iPhone", { os: "ios", add: (b, n) => n === 1 ? { ok: true, url: "https://x.supabase.co/annat" } : { ok: true, url: PASS } }, async ({ page, vis, stamp, adds, opened, shot }) => {
    const go = page.getByRole("button", { name: "Fortsätt på tappass.se" });
    await stamp(S); check("iPhone: frågan om Apple Wallet", await vis("Vill du ha kortet i Apple Wallet också?") && await vis("Kortet öppnas i webbläsaren. Tryck på Apples svarta knapp där.")); await shot("ios");
    check("iPhone: ingen egen Apple-knapp i appen", (await page.getByRole("button", { name: /Lägg till i Apple (Wallet|Plånbok)/ }).count()) === 0);
    await go.click(); await sleep(900); check("iPhone: okänd adress öppnas aldrig", (await opened()).length === 0 || (await opened()).join() === "null", (await opened()).join());
    await shot("ios-fel");
    if (await go.isVisible().catch(() => false)) { await go.click(); await sleep(900); }
    check("iPhone: kortets sida på tappass.se öppnas", adds.every((x) => x.path === "apple") && (await opened()).pop() === `https://tappass.se/w/${SER}?k=${KEY}`, (await opened()).join());
    check("iPhone: arket stängs", !(await vis(ASK)));
  });
  await run("liten skärm", { size: { width: 360, height: 640 } }, async ({ stamp, vis, shot }) => { await stamp(S); check("liten skärm", await vis("Nej tack")); await shot("liten"); });
  stopServer(); console.log(`\n${ok} OK, ${fail} FEL`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
