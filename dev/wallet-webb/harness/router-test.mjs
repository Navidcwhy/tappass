// Adressbytet efter stämpeln i den riktiga routern (TanStack), och meddelandet från /w/… till /kort/…
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] }), ctx = await b.newContext(), p = await ctx.newPage();
const errors = []; p.on("pageerror", (e) => errors.push(e.message)); let fail = 0;
const check = (n, c, x = "") => { if (!c) fail++; console.log((c ? "OK   " : "FEL  ") + n + (x ? " – " + x : "")); };
await p.route(/\/(t|kort|w)\//, (r) => r.fulfill({ contentType: "text/html", body: readFileSync("router.html", "utf8").replace("<body>", `<body><script type="module">import R from "/@react-refresh"; R.injectIntoGlobalHook(window); window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => (t) => t; window.__vite_plugin_react_preamble_installed__ = true;</script>`) }));
const base = "http://127.0.0.1:5199"; await p.goto(base + "/t/jernet-ab12cd34"); await p.waitForTimeout(900);
check("adressen är kortets, sidan är kvar", p.url() === base + "/kort/jernet" && await p.getByText("stämpelsidan 1").isVisible() && (await p.evaluate(() => window.__log.join())) === "stämpel", p.url());
await p.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); }); await p.waitForTimeout(300);
check("fokus och synlighet laddar inte om något", await p.getByText("stämpelsidan 1").isVisible() && (await p.evaluate(() => window.__log.length)) === 1);
await p.reload(); await p.waitForTimeout(700);
check("omladdning visar kortet och stämplar inte", await p.getByText("kortsidan utan").isVisible() && (await p.evaluate(() => window.__log.join())) === "stämpel");
await p.goto(base + "/w/abc"); await p.waitForTimeout(700);
check("länken: meddelandet följer med till kortet", p.url() === base + "/kort/jernet" && await p.getByText("kortsidan merged").isVisible(), p.url());
await p.reload(); await p.waitForTimeout(600); check("…men bara en gång", await p.getByText("kortsidan utan").isVisible());
check("inga JS-fel", errors.length === 0, errors.join(" | ")); await b.close(); process.exit(fail ? 1 : 0);
