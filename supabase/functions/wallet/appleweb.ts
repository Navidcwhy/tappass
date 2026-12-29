// Apples webbtjänst för Wallet-kort (webServiceURL = <funktionen>/apple) och nedladdningen av kortet.
//   GET    /apple/pass/<serial>?k=<nyckel>                                   → .pkpass (knappen på tappass.se)
//   POST   /apple/v1/devices/<lib>/registrations/<passType>/<serial>       → registrera iPhone
//   DELETE /apple/v1/devices/<lib>/registrations/<passType>/<serial>       → avregistrera
//   GET    /apple/v1/devices/<lib>/registrations/<passType>?passesUpdatedSince=<t>
//   GET    /apple/v1/passes/<passType>/<serial>                            → senaste kortet
//   POST   /apple/v1/log                                                   → iPhonens fellogg
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import * as g from "./google.ts";
import { type AppleCfg, buildPkpass } from "./applepass.ts";
import { openUrl, type State } from "./web.ts";

const SERIAL = /^[a-f0-9]{32}$/;
const AUTH = /^[a-f0-9]{64}$/;
const LIB = /^[A-Za-z0-9._-]{1,128}$/;

type Deps = { sb: SupabaseClient; base: string; apple: () => Promise<AppleCfg | null> };

async function rpc<T>(sb: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new Error(`rpc_${fn}: ${error.message}`);
  return data as T;
}

const empty = (status: number, headers: Record<string, string> = {}) =>
  new Response(null, { status, headers: { "cache-control": "no-store", ...headers } });
const jsonRes = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

function applePassAuth(req: Request): string {
  const h = req.headers.get("authorization") ?? "";
  const m = /^ApplePass\s+([A-Za-z0-9]+)$/.exec(h.trim());
  return m ? m[1].toLowerCase() : "";
}

// Kortet just nu för ett Apple-kort. Sparar nytt läge (och ny tid) om kortet har ändrats.
async function current(d: Deps, serial: string, auth: string) {
  const bind = await rpc<{ ok: boolean; device?: string; slug?: string; platform?: string }>(d.sb, "wallet_pass_bind",
    { p_serial: serial, p_auth: auth });
  if (!bind.ok || bind.platform !== "apple") return null;
  const s = await rpc<State>(d.sb, "wallet_web_card", { p_device: bind.device, p_slug: bind.slug });
  if (s.ok === false || !s.card) return null;
  const pass = s.passes.find((p) => p.serial === serial);
  const want = g.passState(s.card, s.code);
  let t = Number(pass?.state?.t) || 0;
  let say = pass?.state?.say ?? null;
  if (!g.sameState(pass?.state, want) || !t) {
    t = Date.now();
    const a = g.announce(pass?.state, want, 0);
    say = a.say;
    await rpc(d.sb, "wallet_pass_synced", { p_serial: serial, p_state: { ...want, ...a, t } });
  }
  return { card: s.card, state: want, t, say };
}

async function pkpassResponse(d: Deps, serial: string, auth: string, req: Request, download: boolean): Promise<Response> {
  const cfg = await d.apple();
  if (!cfg) return empty(503);
  const cur = await current(d, serial, auth);
  if (!cur) return empty(download ? 404 : 401);
  const lastMod = Math.floor(cur.t / 1000) * 1000;
  const ims = Date.parse(req.headers.get("if-modified-since") ?? "");
  if (!download && Number.isFinite(ims) && lastMod <= ims) return empty(304, { "last-modified": new Date(lastMod).toUTCString() });
  const bytes = await buildPkpass({
    cfg, cafe: cur.card.cafe, state: cur.state, serial, auth, say: cur.say,
    webServiceURL: `${d.base}/apple`, openUrl: openUrl(serial, auth),
  }, cfg);
  return new Response(bytes, {
    headers: {
      "content-type": "application/vnd.apple.pkpass",
      "last-modified": new Date(lastMod).toUTCString(),
      "cache-control": "no-store",
      ...(download ? { "content-disposition": `attachment; filename="tappass.pkpass"` } : {}),
    },
  });
}

export async function handleApple(d: Deps, req: Request, path: string, url: URL): Promise<Response | null> {
  let m: RegExpExecArray | null;

  if (req.method === "GET" && (m = /^\/apple\/pass\/([a-f0-9]{32})$/.exec(path))) {
    const k = (url.searchParams.get("k") ?? "").toLowerCase();
    if (!AUTH.test(k)) return empty(404);
    return await pkpassResponse(d, m[1], k, req, true);
  }

  if (!path.startsWith("/apple/v1/")) return null;
  const cfg = await d.apple();
  if (!cfg) return empty(503);

  if (path === "/apple/v1/log" && req.method === "POST") {
    const body = (await req.text()).slice(0, 4000);
    console.log("apple log", body);
    return empty(200);
  }

  if ((m = /^\/apple\/v1\/devices\/([^/]+)\/registrations\/([^/]+)\/([^/]+)$/.exec(path))) {
    const [, lib, type, serial] = m;
    if (type !== cfg.passTypeId || !LIB.test(lib) || !SERIAL.test(serial)) return empty(404);
    const auth = applePassAuth(req);
    if (!AUTH.test(auth)) return empty(401);
    if (req.method === "POST") {
      let pushToken = "";
      try { pushToken = String((await req.json())?.pushToken ?? ""); } catch { /* tomt */ }
      const r = await rpc<string>(d.sb, "wallet_apple_register", { p_device_lib: lib, p_serial: serial, p_auth: auth, p_push: pushToken });
      return empty(r === "created" ? 201 : r === "exists" ? 200 : r === "unauthorized" ? 401 : 400);
    }
    if (req.method === "DELETE") {
      const r = await rpc<string>(d.sb, "wallet_apple_unregister", { p_device_lib: lib, p_serial: serial, p_auth: auth });
      return empty(r === "unauthorized" ? 401 : 200);
    }
    return empty(405);
  }

  if (req.method === "GET" && (m = /^\/apple\/v1\/devices\/([^/]+)\/registrations\/([^/]+)$/.exec(path))) {
    const [, lib, type] = m;
    if (type !== cfg.passTypeId || !LIB.test(lib)) return empty(404);
    const since = Number.parseInt(url.searchParams.get("passesUpdatedSince") ?? "", 10);
    const r = await rpc<{ serials: string[]; last: number; registered: boolean }>(d.sb, "wallet_apple_updated",
      { p_device_lib: lib, p_since: Number.isFinite(since) ? since : null });
    if (!r.registered) return empty(404);
    if (!r.serials.length) return empty(204);
    return jsonRes({ serialNumbers: r.serials, lastUpdated: String(r.last) });
  }

  if (req.method === "GET" && (m = /^\/apple\/v1\/passes\/([^/]+)\/([^/]+)$/.exec(path))) {
    const [, type, serial] = m;
    if (type !== cfg.passTypeId || !SERIAL.test(serial)) return empty(404);
    const auth = applePassAuth(req);
    if (!AUTH.test(auth)) return empty(401);
    return await pkpassResponse(d, serial, auth, req, false);
  }

  return empty(404);
}
