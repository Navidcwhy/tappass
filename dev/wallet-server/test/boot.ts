// Startar index.ts som Supabase gör det (EdgeRuntime finns) och kontrollerar vägarna utan databas
Deno.env.set("SUPABASE_URL", "http://127.0.0.1:1"); Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "x.y.z");
const waited: Promise<unknown>[] = []; (globalThis as any).EdgeRuntime = { waitUntil: (p: Promise<unknown>) => waited.push(p) };
await import("../supabase/functions/wallet/index.ts"); await new Promise((r) => setTimeout(r, 300));
const b = "http://127.0.0.1:8000/functions/v1/wallet"; let fail = 0;
const check = (n: string, c: boolean, x = "") => { if (!c) fail++; console.log((c ? "OK   " : "FEL  ") + n + (x ? " – " + x : "")); };
const post = async (p: string, body: unknown) => { const r = await fetch(b + p, { method: "POST", body: JSON.stringify(body) }); return { s: r.status, j: await r.json().catch(() => null) }; };
check("startar", (await (await fetch(b + "/")).json()).service === "TapPass Wallet");
let r = await post("/web/wallet", { device: "w_" + "a".repeat(32), slug: "jernet", platform: "nokia" }); check("/web/wallet: fel plattform", r.s === 400 && r.j.field === "platform", JSON.stringify(r));
r = await post("/web/wallet", { device: "x", slug: "jernet", platform: "google" }); check("/web/wallet: fel id", r.s === 400 && r.j.field === "device");
r = await post("/web/okand", {}); check("okänd väg", r.s === 404);
r = await post("/web/tap", { device: "w_" + "a".repeat(32), token: "jernet-x" }); check("utan databas: 500, inget läcker", r.s === 500 && !JSON.stringify(r.j).includes("x.y.z"), r.j?.detail?.slice(0, 60));
const img = await fetch(b + "/img/stamps.png?ink=8E3B24&n=2&of=9&t=3.5&w=1032&h=336&d=2"); check("bilden", img.status === 200 && img.headers.get("content-type") === "image/png"); await img.body?.cancel();
Deno.exit(fail ? 1 : 0);
