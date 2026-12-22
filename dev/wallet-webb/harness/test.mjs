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

// 8. Första besöket: ingen stämpel förrän kunden trycker
p = await open("s=start");
check("utan kaka: ingen stämpel", JSON.stringify(await log(p)) === JSON.stringify(["tap jernet-ab12cd34 false"]));
await p.getByRole("button", { name: "Ta stämpeln" }).click();
await p.waitForTimeout(400);
check("Ta stämpeln stämplar", (await log(p)).includes("tap jernet-ab12cd34 true") && await p.getByText("+1 stämpel").isVisible());
await p.close();

// 9. iPhone: ingen Google-knapp
p = await open("s=first&p=ios");
check("iPhone: ingen Google Wallet-knapp", (await p.getByRole("button", { name: "Lägg till i Google Wallet" }).count()) === 0);
await p.close();

// 9b. Innan Google godkänt: ingen knapp
p = await open("s=first&l=0");
check("utan godkännande: ingen Google-knapp", (await p.getByRole("button", { name: "Lägg till i Google Wallet" }).count()) === 0);
await p.close();

// 9c. Apple Wallet
const A = { name: "Lägg till i Apple Wallet" };
p = await open("s=first&p=ios");
check("iPhone utan påslagning: ingen Apple-knapp", (await p.getByRole("button", A).count()) === 0);
await p.close();
p = await open("s=first&p=ios&a=1");
await p.getByRole("button", A).click();
await p.waitForTimeout(400);
check("Apple-knappen hämtar kortet", (await log(p)).includes("apple jernet") && (await p.evaluate(() => location.hash)) === "#pass");
check("Apple-knappen går att trycka på igen", await p.getByRole("button", A).isEnabled());
await p.screenshot({ path: "shots/apple.png" });
await p.close();
p = await open("s=first&p=ios&a=1&af=1");
await p.getByRole("button", A).click();
await p.waitForTimeout(400);
check("Apple-fel visas", await p.getByText("Det gick inte att hämta kortet till Apple Wallet just nu.").isVisible());
await p.close();
p = await open("s=first&p=android&a=1");
check("Android: ingen Apple-knapp", (await p.getByRole("button", A).count()) === 0);
await p.close();

// 10. Nätfel → försök igen
p = await open("s=network");
check("nätfel visas", await p.getByRole("heading", { name: "Något gick fel" }).isVisible());
check("försök igen finns", await p.getByRole("button", { name: "Försök igen" }).isVisible());
await p.close();

await browser.close();
check("inga JS-fel", errors.length === 0, errors.join(" | "));
console.log(`\n${ok} OK, ${fail} FEL`);
process.exit(fail ? 1 : 0);
