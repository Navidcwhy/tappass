// Funktionstest av webbkortet (låtsas-API i src/harness.tsx)
import { chromium } from "playwright-core";
const base = "http://127.0.0.1:5199/";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
let ok = 0, fail = 0;
const check = (name, cond, extra = "") => { cond ? ok++ : fail++; console.log(`${cond ? "OK  " : "FEL "} ${name}${extra ? " – " + extra : ""}`); };
const errors = [];
async function open(hash) {
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "#" + hash);
  await p.waitForTimeout(500);
  return p;
}
const log = (p) => p.evaluate(() => window.__log);

// 1. Välj den mindre belöningen och lös in
let p = await open("s=full");
await p.getByLabel("10 % på maten").check();
await p.getByRole("button", { name: "Lös in nu" }).click();
check("bekräftelsen nämner belöningen", await p.getByRole("dialog").getByText("Lös in 10 % på maten?").isVisible());
await p.getByRole("button", { name: "Lös in", exact: true }).click();
await p.waitForTimeout(600);
check("inlösen med nivå 3", (await log(p)).includes("redeem jernet jernet-ab12cd34 3"), JSON.stringify(await log(p)));
check("Inlöst! visas", await p.getByRole("heading", { name: "Inlöst!" }).isVisible());
check("överskottet", await p.getByText("Kortet börjar om på 6 stämplar.").isVisible());
const t1 = await p.getByText(/^Nu \d\d\.\d\d\.\d\d$/).textContent();
await p.waitForTimeout(1300);
const t2 = await p.getByText(/^Nu \d\d\.\d\d\.\d\d$/).textContent();
check("klockan tickar", t1 !== t2, `${t1} → ${t2}`);
await p.getByRole("button", { name: "Klar" }).click();
check("kortet efteråt: 6 av 9", await p.getByLabel("Brasserie Jernet").getByText("6", { exact: false }).first().isVisible());
await p.close();

// 2. Huvudbelöningen (förvald) → inget nivåval skickas
p = await open("s=full");
await p.getByRole("button", { name: "Lös in nu" }).click();
check("huvudbelöningen: kort titel", await p.getByText("Lös in gratis efterrätt + 15 % rabatt?").isVisible());
await p.getByRole("button", { name: "Lös in", exact: true }).click();
await p.waitForTimeout(600);
check("inlösen utan nivå", (await log(p)).includes("redeem jernet jernet-ab12cd34 null"));
await p.close();

// 3. Sparad belöning
p = await open("s=pending");
check("sparad belöning visas", await p.getByText("Sparad belöning", { exact: false }).first().isVisible());
await p.getByRole("button", { name: "Lös in nu" }).click();
await p.getByRole("button", { name: "Lös in", exact: true }).click();
await p.waitForTimeout(600);
check("sparad: inlösen utan nivå", (await log(p)).includes("redeem jernet jernet-ab12cd34 null"));
await p.close();

// 4. Fel stämpel
p = await open("s=wrongtag");
await p.getByRole("button", { name: "Lös in nu" }).click();
await p.getByRole("button", { name: "Lös in", exact: true }).click();
await p.waitForTimeout(600);
check("fel stämpel visas", await p.getByText("Fel stämpel – använd Brasserie Jernet-stämpeln.").isVisible());
check("ingen Inlöst-skärm", !(await p.getByRole("heading", { name: "Inlöst!" }).isVisible()));
await p.close();

// 5. Koden → personalen löser in i panelen → Inlöst!
p = await open("s=code-redeemed");
await p.getByRole("button", { name: "Visa sifferkod i stället" }).click();
await p.waitForTimeout(400);
check("koden visas", await p.getByText("482 913").isVisible());
check("sparar huvudbelöningen", (await log(p)).includes("save jernet null"), JSON.stringify(await log(p)));
await p.waitForTimeout(2600);
check("panelens inlösen upptäcks", await p.getByRole("heading", { name: "Inlöst!" }).isVisible(), JSON.stringify(await log(p)));
await p.close();

// 6. Mindre belöning som kod → Ångra
p = await open("s=tier");
await p.getByRole("button", { name: "Visa sifferkod i stället" }).click();
await p.waitForTimeout(400);
check("koden för 10 % på maten", (await log(p)).includes("save jernet 3") && await p.getByRole("dialog").getByText("10 % på maten").isVisible());
await p.getByRole("dialog").getByRole("button", { name: "Ångra – samla vidare" }).click();
await p.waitForTimeout(400);
check("ångra stänger koden", (await log(p)).includes("cancel jernet") && !(await p.getByText("482 913").isVisible()));
await p.close();

// 7. Google Wallet
p = await open("s=first");
await p.getByRole("button", { name: "Lägg till i Google Wallet" }).click();
await p.waitForTimeout(400);
check("Google-knappen", (await log(p)).includes("google jernet") && (await p.evaluate(() => location.hash)) === "#saved");
await p.close();

// 8. Första besöket på dator: ingen stämpel förrän kunden trycker
const G = { name: "Lägg till i Google Wallet" };
const hash = (p) => p.evaluate(() => location.hash);
p = await open("s=start&p=other");
check("utan kaka: ingen stämpel", JSON.stringify(await log(p)) === JSON.stringify(["tap jernet-ab12cd34 false"]));
await p.getByRole("button", { name: "Ta stämpeln" }).click();
await p.waitForTimeout(400);
check("Ta stämpeln stämplar", (await log(p)).includes("tap jernet-ab12cd34 true") && await p.getByText("+1 stämpel").isVisible());
await p.waitForTimeout(1200);
check("dator: Wallet öppnas inte av sig självt", !(await log(p)).includes("google jernet"));
await p.close();

// 8b. Android: ett tryck ger stämpeln och öppnar Google Wallet
p = await open("s=start&p=android");
check("Android: ingen stämpel före trycket", JSON.stringify(await log(p)) === JSON.stringify(["tap jernet-ab12cd34 false"]));
check("Android: Google-knappen på startsidan", await p.getByRole("button", G).isVisible() && (await p.getByRole("button", { name: "Ta stämpeln", exact: true }).count()) === 0);
await p.getByRole("button", G).click();
await p.waitForTimeout(500);
check("Android: stämpeln syns först", await p.getByText("+1 stämpel").isVisible() && await p.getByText("Öppnar Google Wallet …").isVisible() && !(await log(p)).includes("google jernet"));
await p.waitForTimeout(1000);
check("Android: Google Wallet öppnas en gång", (await hash(p)) === "#saved" && (await log(p)).filter((x) => x === "google jernet").length === 1, JSON.stringify(await log(p)));
await p.close();
p = await open("s=start&p=android");
await p.getByRole("button", { name: "Nej tack, bara stämpeln" }).click();
await p.waitForTimeout(1600);
check("Android: nej tack ger bara stämpeln", (await log(p)).includes("tap jernet-ab12cd34 true") && !(await log(p)).includes("google jernet") && await p.getByRole("button", G).isVisible());
await p.close();
p = await open("s=start&p=android&tier1=1");
await p.getByRole("button", G).click();
await p.waitForTimeout(1600);
check("klar belöning: Wallet öppnas inte av sig självt", !(await log(p)).includes("google jernet") && await p.getByRole("button", { name: "Lös in nu" }).isVisible());
await p.close();
p = await open("s=start&p=android&l=0");
await p.getByRole("button", G).click();
await p.waitForTimeout(1600);
check("Google avstängt på servern: bara stämpeln", !(await log(p)).includes("google jernet") && await p.getByText("+1 stämpel").isVisible());
await p.close();

// 8c. iPhone
p = await open("s=start&p=ios");
const badge = (q) => q.getByRole("button", { name: /Lägg till i Apple Plånbok|Add to Apple Wallet/ }).locator("img");
const CREDIT = "Apple and Apple Wallet are trademarks of Apple Inc., registered in the U.S. and other countries.";
check("iPhone: Apples märke på startsidan", await badge(p).isVisible() && /apple-wallet-sv/.test(await badge(p).getAttribute("src") ?? "") || (await badge(p).getAttribute("src") ?? "").startsWith("data:"));
check("iPhone: varumärkesraden", await p.getByText(CREDIT).isVisible());
const box = await badge(p).boundingBox();
check("iPhone: märket är 48 px högt med fri yta runt om", Math.round(box.height) === 48 && (await badge(p).evaluate((e) => parseFloat(getComputedStyle(e.parentElement).paddingTop))) >= 4.8, JSON.stringify(box));
await p.getByRole("button", { name: "Lägg till i Apple Plånbok" }).click();
await p.waitForTimeout(700);
check("iPhone, Wallet av på servern: bara stämpeln", !(await log(p)).includes("apple jernet") && await p.getByText("+1 stämpel").isVisible());
await p.close();
p = await open("s=start&p=ios&a=1&lang=en");
check("iPhone, engelska: Add to Apple Wallet", await badge(p).isVisible() && await p.getByRole("button", { name: "Add to Apple Wallet" }).isVisible());
await p.close();
p = await open("s=start&p=ios&a=1");
await p.getByRole("button", { name: "Nej tack, bara stämpeln" }).click();
await p.waitForTimeout(700);
check("iPhone: Nej tack ger bara stämpeln", !(await log(p)).includes("apple jernet") && await badge(p).isVisible());
await p.close();
p = await open("s=start&p=ios&a=1");
await p.getByRole("button", { name: "Lägg till i Apple Plånbok" }).click();
await p.waitForTimeout(700);
check("iPhone: stämpel och kortet direkt", (await hash(p)) === "#pass" && (await log(p)).filter((x) => !x.startsWith("tapped")).join() === "tap jernet-ab12cd34 false,tap jernet-ab12cd34 true,apple jernet", (await log(p)).filter((x) => !x.startsWith("tapped")).join());
check("iPhone: knappen går att trycka på igen", await p.getByRole("button", { name: "Lägg till i Apple Plånbok" }).isEnabled());
await p.close();

// 8d. Snapchat m.fl. (webbläsaren i en annan app)
await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
const clip = (p) => p.evaluate(() => navigator.clipboard.readText());
p = await open("s=start&p=ios&w=1&in=1");
check("i app: Öppna sidan i Safari", await p.getByRole("heading", { name: "Öppna sidan i Safari" }).isVisible());
await p.getByRole("button", { name: "Kopiera länken" }).click();
await p.waitForTimeout(400);
check("i app: sidans länk kopierad", (await clip(p)) === p.url() && await p.getByText("Kopierad – klistra in den i Safari").isVisible(), await clip(p));
check("i app: ingen stämpel än", (await log(p)).length === 1);
await p.getByRole("button", { name: "Ta stämpeln här ändå" }).click();
await p.waitForTimeout(700);
check("i app: ingen Apple-knapp på kortet", (await p.getByRole("button", { name: "Lägg till i Apple Plånbok" }).count()) === 0 && !(await log(p)).includes("apple jernet"));
await p.getByRole("button", { name: "Kopiera länken" }).click();
await p.waitForTimeout(500);
check("i app: kortets länk kopierad", (await clip(p)) === `http://127.0.0.1:5199/w/${"a".repeat(32)}?k=${"b".repeat(64)}&wallet=test`, await clip(p));
await p.close();
p = await open("s=start&p=android&in=1&lang=en");
check("i app Android: Chrome, engelska", await p.getByRole("heading", { name: "Open this page in Chrome" }).isVisible());
await p.close();
p = await open("s=first&p=ios&in=1&a=1&af=1");
await p.getByRole("button", { name: "Kopiera länken" }).click();
await p.waitForTimeout(500);
check("i app: fel när länken inte går att hämta", await p.getByText("Länken gick inte att hämta just nu. Försök igen.").isVisible());
await p.close();
const ua = await (async () => { const q = await ctx.newPage(); await q.goto(base + "#s=start"); const r = await q.evaluate(async () => {
  const m = await import("/src/app/lib/webcard.ts"); const f = m.inAppBrowser;
  const ip = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ";
  return { snap: f(ip + "Version/27.2 Mobile/15E148 Snapchat/14.30.0.59 (like Safari/8625.2.8.10.7, panda)"), safari: f(ip + "Version/27.2 Mobile/15E148 Safari/604.1"), crios: f(ip + "CriOS/159.0 Mobile/15E148 Safari/604.1"),
    insta: f(ip + "Mobile/15E148 Instagram 400.0"), wk: f(ip + "Mobile/15E148"), wv: f("Mozilla/5.0 (Linux; Android 16; SM-S931B Build/X; wv) AppleWebKit/537.36 Version/4.0 Chrome/159 Mobile Safari/537.36"),
    chrome: f("Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36"), samsung: f("Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/30.0 Chrome/140 Mobile Safari/537.36"), pc: f("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/159 Safari/537.36") }; }); await q.close(); return r; })();
check("känner igen appars webbläsare", ua.snap && ua.insta && ua.wk && ua.wv && !ua.safari && !ua.crios && !ua.chrome && !ua.samsung && !ua.pc, JSON.stringify(ua));

// 9. iPhone: ingen Google-knapp
p = await open("s=first&p=ios");
check("iPhone: ingen Google Wallet-knapp", (await p.getByRole("button", { name: "Lägg till i Google Wallet" }).count()) === 0);
await p.close();

// 9b. Innan Google godkänt: ingen knapp
p = await open("s=first&l=0");
check("utan godkännande: ingen Google-knapp", (await p.getByRole("button", { name: "Lägg till i Google Wallet" }).count()) === 0);
await p.close();

// 9c. Apple Wallet
const A = { name: "Lägg till i Apple Plånbok" };
p = await open("s=first&p=ios");
check("iPhone utan påslagning: ingen Apple-knapp", (await p.getByRole("button", A).count()) === 0);
await p.close();
p = await open("s=first&p=ios&a=1");
await p.getByRole("button", A).click();
await p.waitForTimeout(400);
check("Apple-knappen hämtar kortet", (await log(p)).includes("apple jernet") && (await p.evaluate(() => location.hash)) === "#pass");
check("Apple-knappen går att trycka på igen", await p.getByRole("button", A).isEnabled());
check("märket tonas aldrig ner", await p.getByRole("button", A).evaluate((b) => { b.disabled = true; const o = getComputedStyle(b).opacity; b.disabled = false; return o === "1"; }));
await p.screenshot({ path: "shots/apple.png" });
await p.close();
p = await open("s=first&p=ios&a=1&af=1");
await p.getByRole("button", A).click();
await p.waitForTimeout(400);
check("Apple-fel visas", await p.getByText("Det gick inte att hämta kortet till Apple Wallet just nu.").isVisible());
await p.close();
p = await open("s=first&p=android&a=1");
check("Android: ingen Apple-knapp", (await p.getByRole("button", A).count()) === 0 && (await p.getByText(CREDIT).count()) === 0);
await p.close();

// 11. Flytta till appen
p = await open("s=first");
check("kortet: länken Flytta till appen", (await p.getByRole("link", { name: "Flytta till appen" }).getAttribute("href")) === "/flytta" && (await p.getByText("Jag har redan appen").count()) === 0);
await p.close();
p = await open("s=card&app=1");
check("samlar i appen: ingen flyttlänk", (await p.getByRole("link", { name: "Flytta till appen" }).count()) === 0 && await p.getByText("Du samlar i TapPass-appen").isVisible());
await p.close();
p = await open("s=move&p=android");
const href = () => p.getByRole("link", { name: "Flytta till appen" }).getAttribute("href");
check("flytta: korten och Android-länken", await p.getByText("4 av 9").isVisible() && await p.getByText("10 av 10 · sparad belöning").isVisible() &&
  (await href()) === "#intent://flytta/" + "1".repeat(32) + "#Intent;scheme=tappass;package=se.tappass.app;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dse.tappass.app;end", await href());
const show = () => p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
await show(); await p.waitForTimeout(200);
check("ny kod när sidan visas igen", (await href()).includes("2".repeat(32)));
await p.evaluate(() => { window.__move = "network"; }); await show(); await p.waitForTimeout(200);
check("nätfel vid återkomst behåller sidan", await p.getByText("4 av 9").isVisible());
await p.evaluate(() => { window.__move = "already"; }); await show(); await p.waitForTimeout(200);
check("klart när flytten är gjord i appen", await p.getByRole("heading", { name: "Stämplarna finns i appen" }).isVisible() && (await p.getByRole("link", { name: "Öppna appen" }).getAttribute("href")) === "tappass://");
await p.close();
p = await open("s=move&p=ios"); check("flytta: iPhone-länken", (await href()) === "#tappass://flytta/" + "1".repeat(32)); await p.close();
p = await open("s=move&m=no_card"); check("flytta: inga stämplar här", await p.getByText("tryck på Öppna kortet", { exact: false }).isVisible()); await p.close();
p = await open("s=move&m=network"); check("flytta: nätfel med försök igen", await p.getByRole("button", { name: "Försök igen" }).isVisible()); await p.close();
p = await open("s=move&p=other"); check("flytta: dator", await p.getByRole("heading", { name: "Öppna sidan i telefonen" }).isVisible() && (await log(p)).length === 0); await p.close();
p = await open("s=move&p=android&lang=en"); check("flytta: engelska", await p.getByRole("heading", { name: "Move your stamps to the app" }).isVisible()); await p.close();

// 10. Nätfel → försök igen
p = await open("s=network");
check("nätfel visas", await p.getByRole("heading", { name: "Något gick fel" }).isVisible());
check("försök igen finns", await p.getByRole("button", { name: "Försök igen" }).isVisible());
await p.close();

// 11. Minsta ordervärde (v24): butikens regel visas, men stämpeln fungerar som förut
{
  const N = "\u00a0", T = (kr) => `Köp för minst ${kr}${N}kr ger en stämpel`;
  p = await open("s=start&p=android&min=120"); check("startsidan visar regeln före stämpeln", await p.getByText(T("120")).isVisible());
  await p.screenshot({ path: "shots/min-start.png" });
  await p.getByRole("button", { name: "Nej tack, bara stämpeln" }).click(); await p.waitForTimeout(500);
  check("stämpeln ges och kortet visar regeln", await p.getByText("+1 stämpel").isVisible() && await p.getByText(T("120")).isVisible() && (await log(p)).some((x) => x.endsWith("true")));
  await p.screenshot({ path: "shots/min-kort.png" }); await p.close();
  p = await open("s=first&min=1250"); check("tusental", await p.getByText(T(`1${N}250`)).isVisible()); await p.close();
  p = await open("s=full&min=120"); check("fullt kort: ingen regel", (await p.getByText("Köp för minst").count()) === 0); await p.close();
  p = await open("s=pending&min=120"); check("sparad belöning: ingen regel", (await p.getByText("Köp för minst").count()) === 0); await p.close();
  p = await open("s=start&p=android"); check("ställe utan regel: inget på startsidan", (await p.getByText("Köp för minst").count()) === 0);
  await p.getByRole("button", { name: "Nej tack, bara stämpeln" }).click(); await p.waitForTimeout(400); check("…och inget på kortet", (await p.getByText("Köp för minst").count()) === 0); await p.close();
  for (const bad of ["0", "-5", "12.5", "20000"]) { p = await open("s=first&min=" + bad); check(`ogiltigt värde ${bad} visas aldrig`, (await p.getByText("Köp för minst").count()) === 0); await p.close(); }
  p = await open("s=start&p=ios&min=120&lang=en"); check("engelska", await p.getByText(`Spend at least 120${N}kr to get a stamp`).isVisible()); await p.close();
}

// ── Kortet finns redan i Wallet (v25) ───────────────────────────────────
{
  const URL_ = "https://pay.google.com/gp/v/save/eyJhbGciOiJSUzI1NiJ9.eyJ0eXAiOiJzYXZldG93YWxsZXQifQ.c2ln";
  const INTENT = URL_.replace("https://", "intent://") + "#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end";
  // Webbläsaren berättar vilka appar sidan försöker öppna
  const watch = async (hash, wait = 500, reload = false) => {
    const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
    const cdp = await ctx.newCDPSession(p); await cdp.send("Page.enable"); const gone = []; const t0 = Date.now();
    cdp.on("Page.frameRequestedNavigation", (e) => { if (!e.url.startsWith(base)) gone.push({ url: e.url, ms: Date.now() - t0 }); });
    await p.goto(base + "#" + hash); if (reload) { await p.waitForTimeout(300); gone.length = 0; await p.reload(); }
    await p.waitForTimeout(wait); return { p, gone };
  };
  const OPEN = { name: "Öppna i Google Wallet" }, APPBOX = "Vill du samla i appen?";
  let { p, gone } = await watch("s=again&iw=saved");
  check("sparat kort: stämpeln syns först", await p.getByText("+1 stämpel").isVisible() && await p.getByText("Öppnar Google Wallet …").isVisible() && gone.length === 0);
  check("…utan Lägg till och utan apprutan", (await p.getByRole("button", G).count()) === 0 && (await p.getByText(APPBOX).count()) === 0);
  check("…och en knapp om telefonen säger nej", (await p.getByRole("link", OPEN).getAttribute("href")) === URL_);
  await p.screenshot({ path: "shots/wallet-oppnar.png" });
  await p.waitForTimeout(1500);
  check("Google Wallet öppnas av sig självt efter ungefär 1,6 s", gone.length === 1 && gone[0].url === INTENT && gone[0].ms > 1500 && gone[0].ms < 2600, JSON.stringify(gone));
  await p.waitForTimeout(2800);
  check("sidan ligger kvar och Wallet öppnas inte igen", gone.length === 1 && await p.getByText("Kortet i Google Wallet är uppdaterat.").isVisible() && await p.getByText("+1 stämpel").isVisible());
  await p.screenshot({ path: "shots/wallet-kvar.png" });
  check("adressen byts efter stämpeln", (await log(p)).filter((x) => x === "tapped jernet").length === 1 && (await log(p)).filter((x) => x.startsWith("wallet ")).join() === "wallet jernet google", JSON.stringify(await log(p)));
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(400);
  check("tillbaka från Wallet: läget hämtas igen, inget öppnas", (await log(p)).filter((x) => x.startsWith("wallet ")).length === 2 && gone.length === 1 && await p.getByRole("link", OPEN).isVisible());
  await p.close();
  ({ p, gone } = await watch("s=again&iw=saved&sl=1200", 400));
  check("medan servern uppdaterar kortet", await p.getByText("Uppdaterar kortet i Google Wallet …").isVisible() && await p.getByText("+1 stämpel").isVisible() && (await p.getByRole("button", G).count()) === 0);
  await p.waitForTimeout(1700); check("…väntan räknas in i de 1,6 sekunderna", gone.length === 1 && gone[0].ms < 2600, JSON.stringify(gone.map((x) => x.ms))); await p.close();
  for (const [namn, hash, wait, text] of [
    ["servern hann inte uppdatera kortet", "s=again&iw=stale", 2600, "Kortet i Google Wallet uppdateras strax."],
    ["avstängt på servern", "s=again&iw=saved&o=0", 2600, "Kortet i Google Wallet är uppdaterat."],
    ["samma dag igen", "s=daily&iw=saved", 2600, "Du har redan fått dagens stämpel här"],
    ["klar belöning", "s=tier&iw=saved", 2600, "Lös in nu"],
    ["i Snapchat", "s=again&iw=saved&in=1", 2600, "Kortet i Google Wallet är uppdaterat."],
    ["på datorn", "s=again&iw=saved&p=other", 2600, "Kortet i Google Wallet är uppdaterat."]]) {
    ({ p, gone } = await watch(hash, wait));
    check(namn + ": Wallet öppnas inte av sig självt", gone.length === 0 && await p.getByText(text).first().isVisible() && await p.getByRole("link", OPEN).isVisible(), JSON.stringify(gone)); await p.close();
  }
  // Kunden har något kvar att göra på sidan, eller blir klar med den
  const redeemNow = async (p) => { await p.getByRole("button", { name: "Lös in nu" }).click(); await p.getByRole("button", { name: "Lös in", exact: true }).click(); await p.getByRole("heading", { name: "Inlöst!" }).waitFor(); };
  for (const [namn, s] of [["belöningen nåddes nu", "tier"], ["fullt kort", "full"], ["en äldre belöning", "waiting"]]) {
    ({ p, gone } = await watch(`s=${s}&iw=saved`)); await redeemNow(p); await p.waitForTimeout(4600);
    check(`inlösen (${namn}): Inlöst! står kvar, Wallet öppnas inte ovanpå`, gone.length === 0 && await p.getByRole("heading", { name: "Inlöst!" }).isVisible(), JSON.stringify(gone));
    await p.getByRole("button", { name: "Klar" }).click(); await p.waitForTimeout(2600); check("…inte heller efter Klar", gone.length === 0, JSON.stringify(gone)); await p.close();
  }
  ({ p, gone } = await watch("s=waiting&iw=saved", 3000));
  check("äldre belöning: kunden hinner se den", gone.length === 0 && await p.getByRole("button", { name: "Lös in nu" }).isVisible() && await p.getByText("+1 stämpel").isVisible() && await p.getByText("Öppnar Google Wallet …").isVisible());
  await p.screenshot({ path: "shots/wallet-vantar.png", fullPage: true }); await p.waitForTimeout(1700);
  check("…sedan öppnas Wallet efter ungefär 3,8 s", gone.length === 1 && gone[0].url === INTENT && gone[0].ms > 3600 && gone[0].ms < 4900, JSON.stringify(gone.map((x) => x.ms))); await p.close();
  ({ p, gone } = await watch("s=waiting&iw=saved", 900)); await p.getByRole("button", { name: "Lös in nu" }).click(); await p.waitForTimeout(4600);
  check("den som trycker på belöningen stannar", gone.length === 0 && await p.getByRole("dialog").isVisible() && await p.getByText("Kortet i Google Wallet är uppdaterat.").isVisible(), JSON.stringify(gone)); await p.close();
  ({ p, gone } = await watch("s=tier&iw=saved", 900)); await p.getByRole("button", { name: "Visa sifferkod i stället" }).click(); await p.waitForTimeout(4600);
  check("medan sifferkoden visas öppnas inget", gone.length === 0 && await p.getByText("482 913").isVisible(), JSON.stringify(gone)); await p.close();
  for (const [s, knapp] of [["tier", "Samla vidare"], ["waiting", "Inte nu"], ["full", "Inte nu"]]) {
    ({ p, gone } = await watch(`s=${s}&iw=saved`, 900)); const t = Date.now(); await p.getByRole("button", { name: knapp }).click(); await p.waitForTimeout(900);
    check(`${s}, ${knapp}: klar med sidan, Wallet öppnas direkt`, gone.length === 1 && gone[0].url === INTENT, JSON.stringify(gone.map((x) => x.ms)) + " " + (Date.now() - t)); await p.close();
  }
  for (const [s, text] of [["dailyfree", "Du har redan fått dagens stämpel här"], ["cooldownfree", "Redan stämplad"]]) {
    ({ p, gone } = await watch(`s=${s}&iw=saved`, 3000)); const lugn = gone.length === 0 && await p.getByText(text).isVisible(); await p.waitForTimeout(1700);
    check(`${s}: kunden hinner läsa varför, sedan öppnas Wallet`, lugn && gone.length === 1 && gone[0].ms > 3600, JSON.stringify(gone.map((x) => x.ms))); await p.close();
  }
  for (const s of ["daily", "cooldown", "pending"]) {   // blippade för att lösa in
    ({ p, gone } = await watch(`s=${s}&iw=saved`, 4900)); check(`${s} med en belöning som väntar: sidan ligger kvar`, gone.length === 0 && await p.getByRole("button", { name: "Lös in nu" }).isVisible(), JSON.stringify(gone)); await p.close();
  }
  ({ p, gone } = await watch("s=again&iw=stale", 10400)); await p.evaluate(() => { window.__iw = "saved"; document.dispatchEvent(new Event("visibilitychange")); }); await p.waitForTimeout(1200);
  check("svaret kom först när kunden var tillbaka: inget öppnas", gone.length === 0 && await p.getByText("Kortet i Google Wallet är uppdaterat.").isVisible() && await p.getByRole("link", OPEN).isVisible(), JSON.stringify(gone)); await p.close();
  // Första stämpeln direkt till Wallet: når den en belöning får inlösen vara i fred
  ({ p, gone } = await watch("s=start&p=android&tier1=1")); await p.getByRole("button", { name: /Google Wallet/ }).first().click(); await p.getByRole("button", { name: "Lös in nu" }).waitFor(); await redeemNow(p); await p.waitForTimeout(2000);
  check("första stämpeln gav en belöning: Google öppnas inte ovanpå Inlöst!", gone.length === 0 && !(await log(p)).some((x) => x.startsWith("google ")) && await p.getByRole("heading", { name: "Inlöst!" }).isVisible(), JSON.stringify(await log(p))); await p.close();

  ({ p, gone } = await watch("s=again&iw=saved&o=0&w=1", 2800)); check("testläget öppnar även när det är avstängt", gone.length === 1); await p.close();
  ({ p, gone } = await watch("s=again&iw=saved&o=700", 1500)); check("servern bestämmer tiden", gone.length === 1 && gone[0].ms < 1400, JSON.stringify(gone.map((x) => x.ms))); await p.close();
  ({ p, gone } = await watch("s=again&iw=saved", 2600, true)); check("omladdad sida öppnar inte Wallet", gone.length === 0 && await p.getByRole("link", OPEN).isVisible()); await p.close();
  for (const iw of ["unsaved", "fail"]) {
    ({ p, gone } = await watch("s=again&iw=" + iw, 2300));
    check((iw === "fail" ? "servern svarar inte" : "kortet är inte sparat") + ": Lägg till och apprutan som förut", gone.length === 0 && await p.getByRole("button", G).isVisible() && await p.getByText(APPBOX).isVisible() && (await p.getByRole("link", OPEN).count()) === 0); await p.close();
  }
  // Kunden sparar kortet och kommer tillbaka
  ({ p, gone } = await watch("s=first"));
  await p.getByRole("button", G).click(); await p.waitForTimeout(400); await p.evaluate(() => { window.__iw = "saved"; document.dispatchEvent(new Event("visibilitychange")); }); await p.waitForTimeout(400);
  check("nysparat kort: knappen blir Öppna, inget öppnas igen", await p.getByRole("link", OPEN).isVisible() && (await p.getByRole("button", G).count()) === 0 && gone.length === 0, JSON.stringify(gone)); await p.close();
  ({ p } = await watch("s=first")); await p.getByRole("button", G).click(); await p.waitForTimeout(300);
  const låst = await p.getByRole("button", G).isDisabled(); await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(300);
  check("tillbaka utan att ha sparat: knappen går att trycka på igen", låst && await p.getByRole("button", G).isEnabled()); await p.close();

  // iPhone
  ({ p, gone } = await watch("s=again&p=ios&a=1&iw=saved", 2300));
  check("iPhone med kortet: bara kvittensen", await p.getByText("+1 stämpel").isVisible() && await p.getByText("Kortet i Apple Wallet uppdateras av sig självt.").isVisible() && (await badge(p).count()) === 0 && (await p.getByText(APPBOX).count()) === 0 && gone.length === 0 && (await log(p)).includes("wallet jernet apple"));
  await p.screenshot({ path: "shots/wallet-iphone.png" }); await p.close();
  ({ p } = await watch("s=again&p=ios&a=1&iw=saved&sl=900", 400)); check("iPhone: medan servern svarar", await p.getByText("Uppdaterar kortet i Apple Wallet …").isVisible() && (await badge(p).count()) === 0); await p.close();
  ({ p } = await watch("s=again&p=ios&a=1&iw=unsaved")); check("iPhone utan kortet: Apples märke", await badge(p).isVisible() && await p.getByText(APPBOX).isVisible()); await p.close();
  ({ p } = await watch("s=again&p=ios&a=1&iw=saved&in=1")); check("iPhone i Snapchat med kortet: ingen kopiera-länk", (await p.getByRole("button", { name: "Kopiera länken" }).count()) === 0 && await p.getByText("Kortet i Apple Wallet uppdateras av sig självt.").isVisible()); await p.close();
  ({ p } = await watch("s=again&iw=saved&lang=en")); check("engelska", await p.getByRole("link", { name: "Open in Google Wallet" }).isVisible() && await p.getByText("Opening Google Wallet …").isVisible()); await p.close();
  ({ p } = await watch("s=card&iw=saved", 2300)); check("/kort: Öppna i Google Wallet, apprutan kvar", await p.getByRole("link", OPEN).isVisible() && await p.getByText(APPBOX).isVisible()); await p.close();
  for (const s of ["unknown", "network", "start"]) { ({ p } = await watch("s=" + s)); check(`${s}: adressen byts inte`, !(await log(p)).some((x) => x.startsWith("tapped"))); await p.close(); }

  // Startsidan: har du redan kortet?
  ({ p } = await watch("s=start&p=android"));
  check("startsidan frågar om kortet redan finns", await p.getByText("Har du redan kortet i Google Wallet?").isVisible() && !(await p.getByText("bläddra ned och tryck på Öppna kortet").isVisible()));
  await p.getByText("Har du redan kortet i Google Wallet?").click(); check("…och säger hur", await p.getByText("bläddra ned och tryck på Öppna kortet").isVisible() && (await log(p)).length === 1);
  await p.screenshot({ path: "shots/start-har-kort.png", fullPage: true }); await p.close();
  ({ p } = await watch("s=start&p=ios")); await p.getByText("Har du redan kortet i Apple Wallet?").click(); check("iPhone: hur", await p.getByText("tryck på ··· och sedan på Öppna kortet").isVisible()); await p.close();
  for (const h of ["p=other", "p=ios&in=1"]) { ({ p } = await watch("s=start&" + h)); check(h + ": ingen fråga", (await p.getByText(/Har du redan kortet/).count()) === 0); await p.close(); }

  // Länken på Wallet-kortet
  ({ p } = await watch("s=link&lm=direct", 700)); check("länken: kopplas direkt", (await log(p)).join() === "link null,done jernet true false", JSON.stringify(await log(p))); await p.close();
  ({ p } = await watch("s=link&lm=ask", 700));
  check("webbläsaren har egna stämplar: frågan", await p.getByRole("heading", { name: "Slå ihop dina kort?" }).isVisible() && await p.getByText("1 av 9").isVisible() && await p.getByText("10 av 10 · sparad belöning").isVisible() && (await log(p)).join() === "link null");
  await p.screenshot({ path: "shots/sla-ihop.png", fullPage: true });
  await p.getByRole("button", { name: "Slå ihop korten" }).click(); await p.waitForTimeout(400); check("ja", (await log(p)).join() === "link null,link true,done jernet true true"); await p.close();
  ({ p } = await watch("s=link&lm=ask", 700)); await p.getByRole("button", { name: "Visa bara kortet i Wallet" }).click(); await p.waitForTimeout(400); check("nej", (await log(p)).join() === "link null,link false,done jernet true false"); await p.close();
  ({ p } = await watch("s=link&lm=gone", 700)); check("ogiltig länk", await p.getByRole("heading", { name: "Länken fungerar inte längre" }).isVisible() && (await p.getByRole("button").count()) === 0); await p.close();
  ({ p } = await watch("s=link&lm=network", 700)); await p.evaluate(() => { window.__lm = "direct"; }); await p.getByRole("button", { name: "Försök igen" }).click(); await p.waitForTimeout(400); check("nätfel: försök igen", (await log(p)).at(-1) === "done jernet true false"); await p.close();
  ({ p } = await watch("s=card&note=linked")); check("efter kopplingen", await p.getByText("Kortet är kopplat till den här webbläsaren").isVisible() && await p.getByText("för att få dagens stämpel").isVisible()); await p.close();
  ({ p } = await watch("s=card&note=merged")); check("efter hopslagningen", await p.getByText("Korten är hopslagna").isVisible()); await p.close();
  ({ p } = await watch("s=card")); check("annars inget meddelande", (await p.getByText(/Kortet är kopplat|hopslagna/).count()) === 0); await p.close();
}

await browser.close();
check("inga JS-fel", errors.length === 0, errors.join(" | "));
console.log(`\n${ok} OK, ${fail} FEL`);
process.exit(fail ? 1 : 0);
