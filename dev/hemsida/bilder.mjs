import { chromium } from "/home/claude/webcard-harness/node_modules/playwright-core/index.mjs";
import fs from "node:fs";
const D = "/home/claude/site/img/", b64 = (p, m = "png") => `data:image/${m};base64,` + fs.readFileSync(p).toString("base64");
// Statusfältet: samma klockslag som i appens bilder på sidan
const icons = `<svg width="66" height="13" viewBox="0 0 66 13" fill="#fff"><rect x="0" y="8" width="3" height="4.5" rx=".8"/><rect x="4.7" y="5.6" width="3" height="6.9" rx=".8"/><rect x="9.4" y="3" width="3" height="9.5" rx=".8"/><rect x="14.1" y=".4" width="3" height="12.1" rx=".8"/><path d="M30.5 2.6c2.4 0 4.6.9 6.3 2.5l1.2-1.3A10.9 10.9 0 0 0 30.5.8 10.9 10.9 0 0 0 23 3.8l1.2 1.3a9 9 0 0 1 6.3-2.5Zm0 4c1.3 0 2.5.5 3.5 1.4l1.2-1.3a6.9 6.9 0 0 0-9.4 0L27 8a5 5 0 0 1 3.5-1.4Zm2 3-2 2.2-2-2.2a2.9 2.9 0 0 1 4 0Z"/><rect x="42.6" y=".9" width="20" height="11" rx="3.2" fill="none" stroke="#fff" stroke-opacity=".5"/><rect x="44.2" y="2.5" width="16.8" height="7.8" rx="1.9"/><path d="M64 4.6v3.6c.8-.3 1.3-1 1.3-1.8S64.800 4.900 64 4.600Z" fill-opacity=".5"/></svg>`;
const bar = (pad) => `<div style="position:absolute;inset:0 0 auto 0;height:38px;padding:${pad};display:flex;justify-content:space-between;align-items:center;font:600 15px Inter;color:#fff"><span>9:41</span>${icons}</div>`;
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await (await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1.5 })).newPage();
const shot = async (n, html) => { await p.setContent(`<body style="margin:0;width:360px;height:780px;position:relative;overflow:hidden;font-family:Inter">${html}</body>`); await p.waitForTimeout(300); await p.screenshot({ path: D + n + ".png" }); };
// Google Wallet: Navids riktiga skärmbild 2026-12-24 20.49, bara statusfältet är bytt
await shot("google", `<img src="${b64("/mnt/user-data/uploads/c4962ded-image.jpg", "jpeg")}" style="position:absolute;inset:0;width:360px;height:780px"><div style="position:absolute;inset:0 0 auto 0;height:36px;background:rgb(138,58,35)"></div>${bar("2px 14px 0 18px")}`);
// Apple Plånbok: illustration med kortets riktiga stämpelrad, logga, färger och fält (applepass.ts), måtten från en skärmbild på en iPhone
const k = 360 / 721, px = (v) => (v * k).toFixed(1) + "px";
await shot("apple", `<div style="position:absolute;inset:0;background:#000"></div>${bar("8px 18px 0 28px")}
<div style="position:absolute;left:${px(34)};top:${px(115)};width:${px(653)};height:${px(918)};border-radius:${px(24)};overflow:hidden;background:linear-gradient(#8A3A23,#82361F);box-shadow:0 0 24px rgba(138,58,35,.45);color:#fff">
 <img src="${b64(D + "logo.png")}" style="position:absolute;left:${px(22)};top:${px(10)};width:${px(94)};height:${px(94)}">
 <div style="position:absolute;left:${px(130)};top:0;height:${px(112)};display:flex;align-items:center;font-weight:600;font-size:${px(33)};letter-spacing:-.01em">Brasserie Jernet</div>
 <div style="position:absolute;right:${px(26)};top:${px(20)};text-align:right"><div style="font-size:${px(21)};font-weight:600;letter-spacing:.04em;color:#EBCEC6">STÄMPLAR</div><div style="font-size:${px(33)};line-height:1.15">1 av 9</div></div>
 <img src="${b64(D + "strip.png")}" style="position:absolute;left:0;top:${px(119)};width:${px(653)};height:${px(214)}">
 <div style="position:absolute;left:${px(27)};right:${px(27)};top:${px(350)};display:flex;justify-content:space-between"><div><div style="font-size:${px(21)};font-weight:600;letter-spacing:.04em;color:#EBCEC6">VID 3 STÄMPLAR</div><div style="font-size:${px(37)};line-height:1.25">10 % på maten</div></div>
 <div style="text-align:right"><div style="font-size:${px(21)};font-weight:600;letter-spacing:.04em;color:#EBCEC6">KVAR</div><div style="font-size:${px(37)};line-height:1.25">2 stämplar</div></div></div>
</div>`);
await b.close();
