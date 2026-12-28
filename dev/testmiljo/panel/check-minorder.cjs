// Funktionstest av "Minsta ordervärde" (v24) i butikspanelen (riktig m.tsx, fejkade RPC-svar)
const { chromium } = require("playwright"); const { mock } = require("./mock.cjs");
const SESSION = JSON.stringify({ token: "demo", cafeName: "Café Linnea", loginName: "linnea" }), N = "\u00a0";
let ok = 0, fail = 0; const check = (n, c, x = "") => { c ? ok++ : fail++; console.log(`${c ? "OK  " : "FEL "} ${n}${x ? " – " + x : ""}`); };
(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] }); require("fs").mkdirSync("vid", { recursive: true });
  const run = async (name, { lang = "sv", width = 900, height = 1000, expect = 0, ...o }, f) => {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5 }); await ctx.addInitScript((s) => localStorage.setItem("tappass.merchant.session.v2", s), SESSION);
    const page = await ctx.newPage(), errors = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
    const state = await mock(page, o); await page.goto("http://127.0.0.1:5174/?lang=" + lang);
    const s = page.locator("section", { has: page.getByRole("heading", { name: lang === "sv" ? "Minsta ordervärde" : "Minimum spend", exact: true }) });
    await s.waitFor(); await page.waitForTimeout(700);
    await f({ page, s, state, input: s.locator("#min-order"), save: s.getByRole("button", { name: lang === "sv" ? "Spara minsta ordervärde" : "Save minimum spend" }), sets: () => state.calls.filter((c) => c.fn === "merchant_set_min_order").map((c) => c.body.p_kr),
      vis: (t) => s.getByText(t, { exact: false }).first().isVisible().catch(() => false), shot: async (x) => { await s.scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await s.screenshot({ path: `vid/min-${x}.png` }); } });
    check(name + ": inga fel i konsolen", errors.length === expect, errors.join(" | ")); await ctx.close();
  };
  await run("sätta regeln", {}, async ({ page, s, input, save, sets, vis, shot, state }) => {
    check("tomt från början", (await input.inputValue()) === "" && await vis("Ingen gräns – kunden ser ingen text om belopp.") && await save.isDisabled()); await shot("tom");
    const heads = await page.getByRole("heading", { level: 3 }).allInnerTexts(); check("ligger före Belöningar", heads.indexOf("Minsta ordervärde") === heads.indexOf("Belöningar") - 1, heads.slice(0, 9).join(", "));
    await input.fill("120"); check("förhandsvisningen visar kundens text", await vis(`Köp för minst 120${N}kr ger en stämpel`) && await vis("Osparade ändringar") && await save.isEnabled());
    await save.click(); await page.waitForTimeout(700); check("120 sparas", JSON.stringify(sets()) === "[120]" && await vis("Sparat") && await save.isDisabled() && !(await vis("Osparade ändringar"))); await shot("sparad");
    await input.fill("1 000 kr"); check("mellanslag och kr går bra", await vis(`Köp för minst 1${N}000${N}kr ger en stämpel`) && !(await vis("Sparat"))); await save.click(); await page.waitForTimeout(700); check("1000 sparas, fältet städas", sets().at(-1) === 1000 && (await input.inputValue()) === "1000");
    for (const v of ["-5", "12,5", "abc", "10001", "99999999999"]) { await input.fill(v); check(`${v} nekas`, await vis(`Ange ett heltal 0–10${N}000${N}kr.`) && await save.isDisabled() && (await input.getAttribute("aria-invalid")) === "true"); }
    await shot("fel"); await input.press("Enter"); await page.waitForTimeout(300); check("Enter skickar inte ett ogiltigt värde", sets().length === 2);
    await input.fill("0"); check("0 = ingen gräns", await vis("Ingen gräns") && await save.isEnabled()); await input.press("Enter"); await page.waitForTimeout(700); check("0 tar bort regeln", sets().at(-1) === null && state.minOrder === null && (await input.inputValue()) === "");
    await input.fill("0"); check("0 när ingen regel finns är ingen ändring", await save.isDisabled());
  });
  await run("befintlig regel", { minOrder: 120 }, async ({ page, input, save, vis, sets }) => {
    check("värdet hämtas", (await input.inputValue()) === "120" && await vis(`Köp för minst 120${N}kr ger en stämpel`) && await save.isDisabled());
    await input.fill(""); await save.click(); await page.waitForTimeout(700); check("tomt tar bort regeln", sets().at(-1) === null);
  });
  await run("ställe i kedja", { minOrder: 90, minOrderChain: "Kedjan" }, async ({ s, input, vis, shot }) => { check("bara läsning", (await input.count()) === 0 && await vis("Minsta ordervärde gäller i hela Kedjan och ändras av huvudkontot.") && await vis(`Köp för minst 90${N}kr ger en stämpel`) && (await s.getByRole("button").count()) === 0); await shot("kedja"); });
  await run("server före v24", { failMinOrder: true, expect: 1 }, async ({ page, vis }) => { check("felet förklaras, resten av panelen fungerar", await vis("Kunde inte hämta minsta ordervärdet just nu.") && await page.getByRole("button", { name: "Spara belöningar" }).isVisible()); });
  await run("servern nekar", { rejectMinOrder: "chain_managed" }, async ({ page, input, save, vis }) => { await input.fill("50"); await save.click(); await page.waitForTimeout(600); check("kedjans spärr visas", await vis("Ändras av huvudkontot.") && (await input.inputValue()) === "50"); });
  await run("nätfel", { rejectMinOrder: "nät", expect: 1 }, async ({ page, input, save, vis }) => { await input.fill("50"); await save.click(); await page.waitForTimeout(600); check("nätfel visas och värdet är kvar", await vis("Kunde inte spara. Försök igen.") && (await input.inputValue()) === "50" && await save.isEnabled()); });
  await run("utloggad", { rejectMinOrder: "bad_session" }, async ({ page, input, save }) => { await input.fill("50"); await save.click(); await page.waitForTimeout(700); check("gammal inloggning → inloggningssidan", (await page.locator("#min-order").count()) === 0); });
  await run("engelska", { lang: "en", minOrder: 120 }, async ({ vis, shot }) => { check("engelska", await vis("Amount in SEK") && await vis("What customers see") && await vis(`Köp för minst 120${N}kr ger en stämpel`)); await shot("en"); });
  await run("mobil", { width: 360, height: 780, minOrder: 10000 }, async ({ page, vis, shot }) => { check("mobil: inget sticker ut", await vis(`Köp för minst 10${N}000${N}kr ger en stämpel`) && (await page.evaluate(() => document.documentElement.scrollWidth)) <= 360); await shot("mobil"); });
  await browser.close(); console.log(`\n${ok} OK, ${fail} FEL`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
