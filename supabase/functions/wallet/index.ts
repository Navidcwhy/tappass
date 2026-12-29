// TapPass Wallet (Edge Function "wallet"): nycklar, kortbilder, Google Wallet, Apple Wallet och webbens API.
// GET: /keys, /img/*, /apple/cert, /apple/pass/*. POST: /web/* (anropas av
// tappass.se:s serverfunktioner med kundens webb-id) och /sync (anropas av databasen när kunden
// stämplat i appen eller personalen löst in en kod). POST /app/*: tillvalet i appen (v23). /apple/v1/*: Apples webbtjänst (appleweb.ts).
// Inga sidor i HTML – Supabase visar HTML som text.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { ensurePublic, keyPair, publicKeyFingerprint, settings } from "./keys.ts";
import * as g from "./google.ts";
import { avatarPng, markPng, stampsPng } from "./draw.ts";
import { fromB64url, storeCertificate } from "./apple.ts";
import { BadInput, handleApp, handleSync, handleWeb, openAfter } from "./web.ts";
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

// Supabase håller funktionen vid liv tills arbetet är klart, fast svaret redan har gått
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;
const later = typeof EdgeRuntime !== "undefined" && typeof EdgeRuntime.waitUntil === "function"
  ? (p: Promise<unknown>) => EdgeRuntime.waitUntil(p) : undefined;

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

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*?\/wallet(?=\/|$)/, "") || "/";
  try {
    if (req.method === "POST" && (path === "/sync" || path.startsWith("/web/") || path.startsWith("/app/"))) {
      const raw = await req.text();
      if (raw.length > 4000) return json({ ok: false, error: "too_large" }, 413);
      let body: Record<string, unknown>;
      try { body = JSON.parse(raw || "{}"); } catch { return json({ ok: false, error: "bad_json" }, 400); }
      if (!body || typeof body !== "object" || Array.isArray(body)) return json({ ok: false, error: "bad_json" }, 400);
      try {
        const deps = {
          sb, base: BASE, google: () => g.config(sb), apple, push, later,
          live: async () => {
            const s = await settings(sb);
            return { google: s.google_wallet_live === "1", apple: s.apple_wallet_live === "1", open: openAfter(s.google_wallet_open) };
          },
        };
        const out = path === "/sync" ? await handleSync(deps, body)
          : path.startsWith("/app/") ? await handleApp(deps, path, body)
          : await handleWeb(deps, path, body);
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
    if (req.method !== "GET") return text("Bara GET, POST /web/*, /app/* och /sync", 405);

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

    // Ställets logga (PNG eller JPEG), annars initialen i butikens färg
    if (path === "/img/logo.png") {
      const p = url.searchParams;
      const slug = p.get("slug") ?? "";
      if (int(p.get("v"), 0, 1e9, 0) > 0 && /^[a-z0-9][a-z0-9-]{0,59}$/.test(slug)) {
        const { data } = await sb.rpc("cafe_logo", { p_slug: slug });
        const logo = data as { mime?: string; data?: string } | null;
        if (logo?.data && (logo.mime === "image/png" || logo.mime === "image/jpeg")) {
          return new Response(fromB64url(logo.data.replace(/\s+/g, "")), {
            headers: { "content-type": logo.mime, "cache-control": "public, max-age=31536000, immutable" },
          });
        }
      }
      return png(avatarPng(660, hexParam(p.get("ink"), "#5D6B36")!, [...(p.get("c") ?? "").toUpperCase()][0] ?? ""), 31536000);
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

    return text("Hittades inte", 404);
  } catch (e) {
    console.error(e);
    return json({ error: "internal", detail: String((e as Error)?.message ?? e).slice(0, 600) }, 500);
  }
});

