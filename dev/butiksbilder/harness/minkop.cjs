// Funktionstest av minsta ordervärde (v24) i den riktiga appen (web-bygget)
const pw = require("playwright"); const L = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (o = {}) => L({ ...o, executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const { openApp, stopServer, sleep } = require("./lib.cjs"); const { CAFES } = require("./demo.cjs");
let ok = 0, fail = 0; const check = (n, c, x = "") => { c ? ok++ : fail++; console.log(`${c ? "OK  " : "FEL "} ${n}${x ? " – " + x : ""}`); };
const N = "\u00a0";
(async () => {
  require("fs").mkdirSync("out", { recursive: true });
  const run = async (name, vals, o, f) => {
    for (const [k, v] of Object.entries({ blaklint: undefined, glod: undefined, lunch: undefined, grona: undefined, maja: undefined, ...vals })) { if (v === undefined) delete CAFES[k].min_order_kr; else CAFES[k].min_order_kr = v; }
    const { browser, page, errors } = await openApp({ os: "android", size: { width: 393, height: 830 }, scale: 1.5, ...o }); await sleep(4000);
    const n = (t) => page.getByText(t, { exact: false }).count(), vis = (t) => page.getByText(t, { exact: false }).first().isVisible().catch(() => false);
    await f({ page, n, vis, tab: async (t) => { await page.getByText(t, { exact: true }).last().click(); await sleep(500); }, shot: (x) => page.screenshot({ path: `out/minkop-${x}.png` }) });
    const e = errors.filter((x) => !/Failed to load resource|useNativeDriver|pointerEvents|shadow/i.test(x)); check(name + ": inga JS-fel", e.length === 0, e.slice(0, 2).join(" | ")); await browser.close();
  };
  await run("med regler", { grona: 120, maja: 1250, lunch: 150, glod: 90, blaklint: null }, {}, async ({ page, n, vis, tab, shot }) => {
    check("kortet visar regeln", (await n(`Köp för minst 120${N}kr ger en stämpel`)) === 1);
    check("kort med mindre belöning visar regeln", (await n(`Köp för minst 150${N}kr ger en stämpel`)) === 1);
    check("fullt kort visar den inte", (await n(`minst 90${N}kr`)) === 0);
    check("ställe utan regel visar inget", (await n("Köp för minst")) === 2, String(await n("Köp för minst")));
    await page.getByText(`minst 120${N}kr`).first().scrollIntoViewIfNeeded(); await sleep(400); await shot("kort");
    await tab("Ställen"); check("listan visar regeln, även för nya kunder", (await n(`Minsta köp 120${N}kr`)) === 1 && (await n(`Minsta köp 1${N}250${N}kr`)) === 1 && (await n("Minsta köp")) === 4, String(await n("Minsta köp"))); await shot("lista");
    await page.getByText("Glassbaren Maja").first().click(); await sleep(800);
    check("ställets sida förklarar regeln", (await n(`Minsta köp 1${N}250${N}kr`)) === 2 && await vis("Krävs för att få en stämpel")); await shot("stalle");
  });
  await run("utan regler", {}, {}, async ({ n, tab }) => { check("server före v24: inget visas", (await n("Köp för minst")) === 0); await tab("Ställen"); check("inget i listan", (await n("Minsta köp")) === 0); });
  await run("skräp från servern", { grona: 0, lunch: "abc", maja: -4, blaklint: 99999 }, {}, async ({ n, tab }) => { check("ogiltiga värden visas aldrig", (await n("Köp för minst")) === 0); await tab("Ställen"); check("inte heller i listan", (await n("Minsta köp")) === 0); });
  await run("liten skärm", { grona: 10000 }, { size: { width: 340, height: 640 }, os: "ios" }, async ({ page, n, shot }) => { check("liten skärm", (await n(`Köp för minst 10${N}000${N}kr ger en stämpel`)) === 1); await page.getByText("Köp för minst").first().scrollIntoViewIfNeeded(); await sleep(300); await shot("liten"); });
  stopServer(); console.log(`\n${ok} OK, ${fail} FEL`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
