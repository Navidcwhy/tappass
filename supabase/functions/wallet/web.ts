// Webbens API (steg 2): tappass.se anropar härifrån sina serverfunktioner, med kundens webb-id
// ur en kaka. All logik ligger i SQL (wallet_web_* i v20); här läggs Google Wallet-kortet till
// och svaren skalas ned till det webbsidan behöver.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import * as g from "./google.ts";
import type { AppleCfg, PushResult } from "./applepass.ts";

const DEVICE = /^w_[a-f0-9]{32}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{0,59}$/;
const SERIAL = /^[a-f0-9]{32}$/;
const AUTH = /^[a-f0-9]{64}$/;
const APP = /^(?!w_|raderad_)[A-Za-z0-9_-]{8,100}$/;   // appens id (skiljer på versaler)

type Pass = { platform: "google" | "apple"; serial: string; auth_token: string; state: Partial<g.PassState> | null };
export type State = {
  ok?: boolean;
  error?: string;
  result?: Record<string, unknown>;
  card: (g.CardRow & Record<string, unknown>) | null;
  code: string | null;
  passes: Pass[];
  app?: boolean;                                 // v22: kunden samlar i appen
};
export type Deps = {
  sb: SupabaseClient;
  base: string;                                  // Edge Functionens adress (bilderna)
  google: () => Promise<g.GoogleCfg | null>;
  apple?: () => Promise<AppleCfg | null>;
  push?: (cfg: AppleCfg, tokens: string[]) => Promise<PushResult[]>;
  live: () => Promise<{ google: boolean; apple?: boolean }>;   // knapparna visas för alla
};

export class BadInput extends Error {}

async function rpc<T>(sb: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new Error(`rpc_${fn}: ${error.message}`);
  return data as T;
}

export const openUrl = (serial: string, auth: string) => `https://tappass.se/w/${serial}?k=${auth}`;

// ── Det webbsidan får (inga serienummer, nycklar eller interna id:n) ──────
export function webCard(row: State["card"], code: string | null) {
  if (!row || !row.cafe) return null;
  const c = row.cafe as g.CardRow["cafe"] & Record<string, unknown>;
  const stores = Array.isArray(row.stores) ? (row.stores as Record<string, unknown>[]) : null;
  return {
    slug: c.slug,
    name: c.name,
    area: (c.area as string | null) ?? null,
    ink: c.ink_color ?? null,
    needed: c.stamps_needed,
    reward: c.reward_text ?? null,
    rewardShort: c.reward_short ?? null,
    tiers: g.cardTiers(c),
    minOrder: g.minOrder(c),   // v24: minsta ordervärde (null = ingen regel)
    website: c.website ?? null,
    logoVersion: Number(c.logo_version) || 0,
    stamps: Math.max(0, Number(row.stamps) || 0),
    pending: !!row.pending,
    pendingTier: row.pending_tier ?? null,
    pendingReward: row.pending_reward ?? null,
    code: row.pending ? code : null,
    bonusUntil: (row.bonus_expires_at as string | null) ?? null,
    rewardsRedeemed: Number(row.rewards_redeemed) || 0,
    savedKr: Number(row.saved_kr) || 0,
    stores: stores ? stores.map((s) => ({ slug: s.slug, name: s.name, area: s.area ?? null })) : null,
  };
}

const RESULT_KEYS = [
  "ok", "error", "stamps", "complete", "stamps_added", "bonus_applied", "quiet_applied", "carry_over",
  "retry_after_seconds", "retry_after_minutes", "code", "reward", "tier_at", "already", "expected", "got", "needed",
];
export function webResult(r: Record<string, unknown> | undefined | null) {
  if (!r || typeof r !== "object") return null;
  const out: Record<string, unknown> = {};
  for (const k of RESULT_KEYS) if (k in r) out[k] = r[k];
  const place = r.place as Record<string, unknown> | undefined;
  if (place && typeof place === "object") out.place = { slug: place.slug, name: place.name };
  return out;
}

export function webState(s: State, sync: string[] = [], live: { google: boolean; apple?: boolean } = { google: false }) {
  const passes = Array.isArray(s.passes) ? s.passes : [];
  return {
    ...(s.result ? { result: webResult(s.result) } : {}),
    card: webCard(s.card, s.code),
    wallet: { google: passes.some((p) => p.platform === "google"), apple: passes.some((p) => p.platform === "apple") },
    live: { google: !!live.google, apple: !!live.apple },
    app: !!s.app,
    ...(sync.length ? { sync } : {}),
  };
}

// ── Wallet-korten följer kortet ─────────────────────────────────────────
// Körs efter varje stämpling och inlösen (och när kortet öppnas). Ett fel i Google stoppar
// aldrig stämplingen: läget sparas inte, så nästa anrop försöker igen.
export async function syncPasses(d: Deps, s: State): Promise<string[]> {
  if (!s.card || !Array.isArray(s.passes) || s.passes.length === 0) return [];
  const want = g.passState(s.card, s.code);
  const out: string[] = [];
  for (const p of s.passes) {
    if (p.platform === "apple") { out.push(await syncApple(d, p, want)); continue; }
    if (p.platform !== "google") continue;
    if (g.sameState(p.state, want)) { out.push("google:same"); continue; }
    try {
      const cfg = await d.google();
      if (!cfg) { out.push("google:no_config"); continue; }
      const objectId = g.objectIdFor(cfg.issuerId, p.serial);
      const classId = g.classIdFor(cfg.issuerId, s.card.cafe.id);
      await g.ensureClass(cfg, g.cardClass(s.card.cafe, classId, d.base));   // butiken kan ha ändrat färg eller belöningar
      let notified = p.state?.notified ?? null;
      const fresh = !!want.ready && want.ready !== notified;
      await g.writeObject(cfg, g.cardObject(s.card.cafe, want, objectId, classId, d.base, openUrl(p.serial, p.auth_token)),
        fresh || want.status === "collecting");
      if (fresh) {
        notified = want.ready;
        const r = await g.notify(cfg, objectId, `Belöning klar hos ${s.card.cafe.name}`,
          `${want.value}. Håll telefonen mot stämpeln i kassan och tryck Lös in.`);
        out.push(r.status < 300 ? "google:notified" : `google:notify_${r.status}`);
      }
      if (want.status === "collecting") notified = null;   // inlöst: nästa belöning aviseras igen
      await rpc(d.sb, "wallet_pass_synced", { p_serial: p.serial, p_state: { ...want, notified } });
      out.push("google:updated");
    } catch (e) {
      console.error("sync", p.serial.slice(0, 6), e);
      out.push("google:failed");
    }
  }
  return out;
}

// Apple: läget sparas med tidsstämpel (t) och iPhonerna som har kortet får en tom push.
// De hämtar sedan kortet från webbtjänsten (/apple/v1/passes/…), som bygger det ur kortet nu.
export async function syncApple(d: Deps, p: Pass, want: g.PassState): Promise<string> {
  if (g.sameState(p.state, want)) return "apple:same";
  try {
    await rpc(d.sb, "wallet_pass_synced", { p_serial: p.serial, p_state: { ...want, t: Date.now() } });
    const tokens = await rpc<string[]>(d.sb, "wallet_apple_tokens", { p_serial: p.serial });
    if (!tokens?.length) return "apple:updated";
    const cfg = d.apple ? await d.apple() : null;
    if (!cfg || !d.push) return "apple:no_config";
    const res = await d.push(cfg, tokens);
    for (const r of res) {
      if (r.status === 410 || (r.status === 400 && r.reason === "BadDeviceToken")) {
        await rpc(d.sb, "wallet_apple_drop_token", { p_push: r.token });
      }
    }
    const okCount = res.filter((r) => r.status === 200).length;
    return okCount === res.length ? "apple:pushed" : `apple:push_${res.map((r) => r.status).join(",")}`;
  } catch (e) {
    console.error("apple sync", p.serial.slice(0, 6), e);
    return "apple:failed";
  }
}

// ── Indata ─────────────────────────────────────────────────────────────
function str(v: unknown, re: RegExp, name: string): string {
  const s = typeof v === "string" ? v.trim().toLowerCase() : "";
  if (!re.test(s)) throw new BadInput(name);
  return s;
}
function token(v: unknown): string {
  if (typeof v !== "string" || v.trim().length < 2 || v.length > 400) throw new BadInput("token");
  return v.trim();
}
function tier(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 100) throw new BadInput("tier");
  return n;
}

// ── /sync: databasen säger till när kunden stämplat i appen eller en kod lösts in (v22) ────
// Skyddas av kortets egen nyckel. Svaret innehåller inget om kunden.
export async function handleSync(d: Deps, body: Record<string, unknown>) {
  const b = await rpc<{ ok: boolean; device?: string; slug?: string }>(d.sb, "wallet_pass_bind",
    { p_serial: str(body.serial, SERIAL, "serial"), p_auth: str(body.k, AUTH, "k") });
  if (!b.ok) return { ok: false, error: "not_found" };
  const s = await rpc<State>(d.sb, "wallet_web_card", { p_device: b.device, p_slug: b.slug });
  if (s.ok === false) return { ok: false, error: "not_found" };
  return { ok: true, sync: await syncPasses(d, s) };
}

// ── Lägg till i Wallet: kortet skrivs och kunden får länken som sparar det ─────────────
type Ensured = State & { serial: string; auth_token: string; created: boolean };

async function googleSave(d: Deps, e: Ensured) {
  if (!e.ok || !e.card) return { ok: false, error: e.error ?? "no_card" };
  const cfg = await d.google();
  if (!cfg) return { ok: false, error: "not_configured" };
  const want = g.passState(e.card, e.code);
  const classId = g.classIdFor(cfg.issuerId, e.card.cafe.id);
  const objectId = g.objectIdFor(cfg.issuerId, e.serial);
  await g.ensureClass(cfg, g.cardClass(e.card.cafe, classId, d.base));
  await g.writeObject(cfg, g.cardObject(e.card.cafe, want, objectId, classId, d.base, openUrl(e.serial, e.auth_token)), want.status === "collecting");
  // Kunden ser kortet just nu: ingen avisering för en belöning som redan är klar
  const prev = e.passes.find((p) => p.serial === e.serial)?.state;
  await rpc(d.sb, "wallet_pass_synced", { p_serial: e.serial, p_state: { ...want, notified: prev?.notified ?? want.ready } });
  return { ok: true, saveUrl: await g.saveUrl(cfg, objectId) };
}

async function appleSave(d: Deps, e: Ensured) {
  if (!e.ok || !e.card) return { ok: false, error: e.error ?? "no_card" };
  const cfg = d.apple ? await d.apple() : null;
  if (!cfg) return { ok: false, error: "not_configured" };
  const want = g.passState(e.card, e.code);
  const prev = e.passes.find((p) => p.serial === e.serial)?.state as (Partial<g.PassState> & { t?: number }) | undefined;
  if (!g.sameState(prev, want) || !prev?.t) {
    await rpc(d.sb, "wallet_pass_synced", { p_serial: e.serial, p_state: { ...want, t: Date.now() } });
  }
  return { ok: true, passUrl: `${d.base}/apple/pass/${e.serial}?k=${e.auth_token}` };
}

// ── /app/*: tillvalet i appen (v23). Appens id är kundens nyckel, som i appens andra anrop ─────
export async function handleApp(d: Deps, path: string, body: Record<string, unknown>) {
  const platform = path === "/app/google" ? "google" : path === "/app/apple" ? "apple" : null;
  if (!platform) return null;
  if (typeof body.device !== "string" || !APP.test(body.device)) throw new BadInput("device");
  const e = await rpc<Ensured>(d.sb, "wallet_app_ensure",
    { p_device_id: body.device, p_slug: str(body.slug, SLUG, "slug"), p_platform: platform });
  const r = await (platform === "google" ? googleSave(d, e) : appleSave(d, e)) as { ok: boolean; error?: string; saveUrl?: string; passUrl?: string };
  return r.ok ? { ok: true, url: r.saveUrl ?? r.passUrl } : r;
}

// ── Anropen ────────────────────────────────────────────────────────────
export async function handleWeb(d: Deps, path: string, body: Record<string, unknown>) {
  const device = () => str(body.device, DEVICE, "device");
  const slug = () => str(body.slug, SLUG, "slug");
  const act = async (fn: string, args: Record<string, unknown>) => {
    const s = await rpc<State>(d.sb, fn, args);
    return webState(s, await syncPasses(d, s), await d.live());
  };

  switch (path) {
    case "/web/tap":
      return act("wallet_web_tap", { p_device: device(), p_token: token(body.token) });
    case "/web/card": {
      const s = await rpc<State>(d.sb, "wallet_web_card", { p_device: device(), p_slug: slug() });
      if (s.ok === false) return { ok: false, error: s.error ?? "not_found" };
      return { ok: true, ...webState(s, await syncPasses(d, s), await d.live()) };
    }
    case "/web/save":
      return act("wallet_web_save", { p_device: device(), p_slug: slug(), p_tier: tier(body.tier) });
    case "/web/cancel":
      return act("wallet_web_cancel", { p_device: device(), p_slug: slug() });
    case "/web/redeem":
      return act("wallet_web_redeem", { p_device: device(), p_slug: slug(), p_token: token(body.token), p_tier: tier(body.tier) });

    case "/web/google":
      return googleSave(d, await rpc<Ensured>(d.sb, "wallet_pass_ensure", { p_device: device(), p_slug: slug(), p_platform: "google" }));
    case "/web/apple":
      return appleSave(d, await rpc<Ensured>(d.sb, "wallet_pass_ensure", { p_device: device(), p_slug: slug(), p_platform: "apple" }));

    // Flytta till appen (v22): engångskoden i länken tappass://flytta/<kod>
    case "/web/move":
      return await rpc<Record<string, unknown>>(d.sb, "wallet_move_start", { p_device: device() });

    case "/web/bind": {
      const r = await rpc<{ ok: boolean; error?: string; device?: string; slug?: string }>(d.sb, "wallet_pass_bind",
        { p_serial: str(body.serial, SERIAL, "serial"), p_auth: str(body.k, AUTH, "k") });
      return r.ok ? { ok: true, device: r.device, slug: r.slug } : { ok: false, error: "not_found" };
    }
  }
  return null;
}
