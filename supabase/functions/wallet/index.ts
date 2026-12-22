// TapPass Wallet (Edge Function "wallet"): nycklar, kortbilder, Google Wallet, Apple Wallet och webbens API.
// GET: /keys, /img/*, /apple/cert, /apple/pass/*, /spike/google/* (test). POST: /web/* (anropas av
// tappass.se:s serverfunktioner med kundens webb-id). /apple/v1/*: Apples webbtjänst (appleweb.ts).
// Inga sidor i HTML – Supabase visar HTML som text.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { ensurePublic, keyPair, publicKeyFingerprint, settings } from "./keys.ts";
import * as g from "./google.ts";
import { markPng, stampsPng } from "./draw.ts";
import { fromB64url, storeCertificate } from "./apple.ts";
import { BadInput, handleWeb } from "./web.ts";
import { appleConfig, push } from "./applepass.ts";
import { handleApple } from "./appleweb.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const BASE = `${SUPABASE_URL}/functions/v1/wallet`;

function serviceKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (typeof keys.default === "string" && keys.default) return keys.default;
  } catch { /* äldre projekt: bara den gamla nyckeln */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
}

const sb = createClient(SUPABASE_URL, serviceKey(), { auth: { persistSession: false, autoRefreshToken: false } });

const apple = () => appleConfig(sb);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
const text = (body: string, status = 200) =>
  new Response(body + "\n", { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
const png = (bytes: Uint8Array<ArrayBuffer>, maxAge: number) =>
  new Response(bytes, {
    headers: { "content-type": "image/png", "cache-control": `public, max-age=${maxAge}, immutable` },
  });

const int = (v: string | null, lo: number, hi: number, dflt: number) => {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
};
const hexParam = (v: string | null, dflt: string | null) => (v && /^[0-9a-f]{6}$/i.test(v) ? `#${v}` : dflt);

async function loadCafe(slug: string): Promise<g.Cafe> {
  const { data, error } = await sb
    .from("cafes")
    .select("slug,name,ink_color,stamps_needed,reward_text,reward_short,reward_tiers,website")
    .eq("slug", slug)
    .single();
  if (error || !data) throw new Error(`cafe_missing: ${slug}`);
  return data as g.Cafe;
}

// ── Test: ett kort för Brasserie Jernet i Google Wallet ─────────────────
async function spikeGoogle(path: string): Promise<Response> {
  const cfg = await g.config(sb);
  if (!cfg) return text("Google Wallet är inte uppsatt än: utgivar-ID och tjänstekonto saknas.", 503);
  const cafe = await loadCafe("jernet");
  const classId = `${cfg.issuerId}.spike_jernet_1`;
  const objectId = `${cfg.issuerId}.spike_kort_1`;

  if (path === "/spike/google" || path === "/spike/google/save") {
    await g.upsertClass(cfg, g.loyaltyClass(cafe, classId, BASE));
    if (!(await g.getObject(cfg, objectId))) await g.insertObject(cfg, g.loyaltyObject(cafe, objectId, classId, 0, BASE));
    return Response.redirect(await g.saveUrl(cfg, objectId), 302);
  }

  const obj = await g.getObject(cfg, objectId);
  if (!obj) return text("Testkortet finns inte än. Öppna /spike/google först.", 404);
  const now = Number.parseInt(String(obj.loyaltyPoints?.balance?.string ?? "0"), 10) || 0;
  const total = cafe.stamps_needed;

  if (path === "/spike/google/info") return json(obj);

  let next = now;
  if (path === "/spike/google/stamp") next = now >= total ? 0 : now + 1;
  else if (path === "/spike/google/reset") next = 0;
  else return text("Hittades inte", 404);

  const fresh = g.loyaltyObject(cafe, objectId, classId, next, BASE);
  await g.patchObject(cfg, objectId, {
    loyaltyPoints: fresh.loyaltyPoints,
    secondaryLoyaltyPoints: fresh.secondaryLoyaltyPoints,
    heroImage: fresh.heroImage,
  });

  let note = "";
  if (path === "/spike/google/stamp") {
    const tier = g.tiersOf(cafe).find((t) => t.at === next);
    const msg = next === total
      ? ["Belöning klar!", `${cafe.reward_short || cafe.reward_text} hos ${cafe.name}. Visa kortet i kassan.`]
      : tier ? [`${tier.text} klar!`, `Du har ${next} stämplar hos ${cafe.name}.`] : null;
    if (msg) {
      const r = await g.notify(cfg, objectId, msg[0], msg[1]);
      note = r.status < 300 ? `\nAvisering skickad: ${msg[0]}` : `\nAviseringen gick inte (${r.status}).`;
    }
  }
  return text(`Testkortet har nu ${next} av ${total} stämplar.${note}\nGoogle Wallet uppdaterar kortet inom någon minut.`);
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*?\/wallet(?=\/|$)/, "") || "/";
  try {
    if (req.method === "POST" && path.startsWith("/web/")) {
      const raw = await req.text();
      if (raw.length > 4000) return json({ ok: false, error: "too_large" }, 413);
      let body: Record<string, unknown>;
      try { body = JSON.parse(raw || "{}"); } catch { return json({ ok: false, error: "bad_json" }, 400); }
      if (!body || typeof body !== "object" || Array.isArray(body)) return json({ ok: false, error: "bad_json" }, 400);
      try {
        const out = await handleWeb({
          sb, base: BASE, google: () => g.config(sb), apple, push,
          live: async () => {
            const s = await settings(sb);
            return { google: s.google_wallet_live === "1", apple: s.apple_wallet_live === "1" };
          },
        }, path, body);
        return out ? json(out) : json({ ok: false, error: "not_found" }, 404);
      } catch (e) {
        if (e instanceof BadInput) return json({ ok: false, error: "bad_input", field: e.message }, 400);
        throw e;
      }
    }
    if (path.startsWith("/apple/pass/") || path.startsWith("/apple/v1/")) {
      const res = await handleApple({ sb, base: BASE, apple }, req, path, url);
      if (res) return res;
    }
    if (req.method !== "GET") return text("Bara GET och POST /web/*", 405);

    if (path === "/") return json({ ok: true, service: "TapPass Wallet" });

    if (path === "/keys") {
      const s = await ensurePublic(sb);
      return json({
        google_cert_pem: s.google_cert_pem,
        apple_csr_pem: s.apple_csr_pem,
        google_key_sha256: await publicKeyFingerprint(await keyPair(sb, "google")),
        apple_key_sha256: await publicKeyFingerprint(await keyPair(sb, "apple")),
      });
    }

    if (path === "/img/stamps.png") {
      const p = url.searchParams;
      const total = int(p.get("of"), 1, 20, 10);
      const tiers = (p.get("t") ?? "").split(".").map((v) => Number.parseInt(v, 10)).filter((v) => v > 0 && v < total);
      return png(stampsPng({
        ink: hexParam(p.get("ink"), "#5D6B36")!,
        filled: int(p.get("n"), 0, total, 0),
        total,
        tiers,
        w: int(p.get("w"), 100, 1200, 1032),
        h: int(p.get("h"), 60, 600, 336),
      }), 31536000);
    }

    if (path === "/img/mark.png") {
      const p = url.searchParams;
      return png(markPng(int(p.get("s"), 32, 1024, 660), {
        bg: hexParam(p.get("bg"), null),
        arc: hexParam(p.get("arc"), "#1A1612")!,
      }), 86400);
    }

    // Apples Pass Type ID-certifikat (publikt). Sparas bara om det hör till vår nyckel och är signerat av Apple.
    if (path === "/apple/cert") {
      const der = url.searchParams.get("der");
      if (!der) return text("Saknar certifikatet (der).", 400);
      try {
        const info = await storeCertificate(sb, fromB64url(der));
        return text(`Apple-certifikatet är sparat.\nPass Type ID: ${info.passTypeId}\nTeam: ${info.teamId}\nUtfärdat av: ${info.issuer} (WWDR ${info.wwdr})\nGäller till: ${info.notAfter}`);
      } catch (e) {
        return text(`Certifikatet sparades inte: ${(e as Error).message}`, 422);
      }
    }

    // Kontroll av APNs-anslutningen: en push till en påhittad token. 400 BadDeviceToken betyder att
    // Apple godtog klientcertifikatet; ett anslutningsfel betyder att push inte fungerar.
    if (path === "/apple/push-check") {
      const cfg = await apple();
      if (!cfg) return text("Apple Wallet är inte uppsatt.", 503);
      const [r] = await push(cfg, ["0".repeat(64)]);
      return json({ status: r.status, reason: r.reason ?? null });
    }

    if (path.startsWith("/spike/google")) return await spikeGoogle(path);

    return text("Hittades inte", 404);
  } catch (e) {
    console.error(e);
    return json({ error: "internal", detail: String((e as Error)?.message ?? e).slice(0, 600) }, 500);
  }
});

