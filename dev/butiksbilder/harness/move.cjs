// Funktionstest av flytten från Wallet i den riktiga appen (web-bygget)
const pw = require("playwright"); const L = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (o = {}) => L({ ...o, executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const { openApp, stopServer, sleep } = require("./lib.cjs");
let ok = 0, fail = 0; const check = (n, c, x = "") => { c ? ok++ : fail++; console.log(`${c ? "OK  " : "FEL "} ${n}${x ? " – " + x : ""}`); };
const CODE = "ab".repeat(16);
const H = { "access-control-allow-origin": "*", "content-type": "application/json" };
(async () => {
  const run = async (name, { claim, empty = false, os = "android" }, f) => {
    const { browser, page, calls, errors } = await openApp({ os, size: { width: 393, height: 800 }, scale: 1.5 });
    const seen = [];
    await page.route("**/rest/v1/rpc/wallet_move_claim", async (r) => {
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...H, "access-control-allow-headers": "*" } });
      const a = JSON.parse(r.request().postData()); seen.push(a); const b = claim(a, seen.length);
      if (b === "abort") return r.abort(); return r.fulfill({ status: 200, headers: H, body: JSON.stringify(b) });
    });
    if (empty) await page.route("**/rest/v1/rpc/load_wallet", (r) => r.request().method() === "OPTIONS" ? r.fallback() : r.fulfill({ status: 200, headers: H, body: "[]" }));
    if (empty) await page.reload();
    await sleep(4500);
    await f({ page, seen, calls, open: (u) => page.evaluate((x) => window.__openUrl(x), u), vis: (t) => page.getByText(t, { exact: false }).first().isVisible().catch(() => false), shot: (n) => page.screenshot({ path: `out/move-${n}.png` }) });
    const e = errors.filter((x) => !/Failed to load resource|useNativeDriver|pointerEvents|shadow/i.test(x)); check(name + ": inga JS-fel", e.length === 0, e.slice(0, 2).join(" | "));
    await browser.close();
  };
  require("fs").mkdirSync("out", { recursive: true });
  const cards = [{ slug: "bageri-glod", name: "Bageri Glöd", stamps: 4, needed: 8, pending: false }, { slug: "glassbaren-maja", name: "Glassbaren Maja", stamps: 6, needed: 6, pending: true }];
  await run("flytt", { claim: (a) => a.p_confirm ? { ok: true, moved_stamps: 10, cards } : { ok: true, cards } }, async ({ page, seen, calls, open, vis, shot }) => {
    await open("tappass://flytta/" + CODE.toUpperCase()); await sleep(900);
    check("bekräftelsen visar korten", await vis("Flytta dina stämplar hit") && await vis("4 av 8") && await vis("6 av 6 · sparad belöning")); await shot("bekrafta");
    check("inget flyttas utan bekräftelse", seen.length === 1 && seen[0].p_confirm === false && seen[0].p_code === CODE && /.{8,}/.test(seen[0].p_device_id));
    const n = calls.filter((c) => c === "load_wallet").length;
    await page.getByText("Flytta till appen", { exact: true }).click(); await sleep(900);
    check("klart", await vis("Klart!") && await vis("10 stämplar finns nu i appen.") && seen.length === 2 && seen[1].p_confirm === true); await shot("klart");
    check("korten hämtas igen", calls.filter((c) => c === "load_wallet").length > n);
    await page.getByText("Visa mina kort", { exact: true }).click(); await sleep(400);
    check("arket stängs", !(await vis("Klart!")));
  });
  await run("inte nu", { claim: () => ({ ok: true, cards }) }, async ({ page, seen, open, vis }) => {
    await open("tappass:///flytta/" + CODE); await sleep(800);
    await page.getByText("Inte nu", { exact: true }).click(); await sleep(400);
    check("Inte nu: inget flyttas", seen.length === 1 && !(await vis("Flytta dina stämplar hit")));
  });
  await run("utgången", { claim: () => ({ ok: false, error: "expired" }) }, async ({ open, vis, shot }) => {
    await open("tappass://flytta/" + CODE); await sleep(800);
    check("utgången länk förklaras, inget Försök igen", await vis("Länken har gått ut eller redan använts") && !(await vis("Försök igen"))); await shot("utgangen");
  });
  await run("nätfel", { claim: (a, n) => n === 1 ? { ok: true, cards } : n === 2 ? "abort" : { ok: true, moved_stamps: 1, cards: cards.slice(0, 1) } }, async ({ page, seen, open, vis }) => {
    await open("tappass://flytta/" + CODE); await sleep(800);
    await page.getByText("Flytta till appen", { exact: true }).click(); await sleep(6000);
    check("nätfel vid flytten", await vis("Kontrollera uppkopplingen"));
    await page.getByText("Försök igen", { exact: true }).click(); await sleep(900);
    check("försök igen flyttar", await vis("1 stämpel finns nu i appen.") && seen[seen.length - 1].p_confirm === true);
  });
  await run("tappat svar", { claim: (a, n) => n === 1 ? { ok: true, cards } : n === 2 ? "abort" : { ok: false, error: "expired" } }, async ({ page, open, vis }) => {
    await open("tappass://flytta/" + CODE); await sleep(800);
    await page.getByText("Flytta till appen", { exact: true }).click(); await sleep(6000);
    await page.getByText("Försök igen", { exact: true }).click(); await sleep(900);
    check("tappat svar: flytten räknas som klar", await vis("Klart!") && await vis("10 stämplar finns nu i appen."));
  });
  await run("tomt", { empty: true, claim: () => ({}) }, async ({ page, seen, open, vis, shot }) => {
    check("tomt läge: vägen till Wallet", await vis("Inga kort än") && await vis("Har du stämplar i Google eller Apple Wallet?")); await shot("tomt");
    for (const u of ["https://tappass.se/flytta/" + CODE, "tappass://flytta/kort", "tappass://t/miyabi-01x"]) await open(u);
    await sleep(500); check("andra länkar startar ingen flytt", seen.length === 0);
  });
  stopServer(); console.log(`\n${ok} OK, ${fail} FEL`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
