import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { InWallet, LinkState, MoveCard, MoveState, WebState } from "./webcard";

// Stämpelkortet på webben, i Google Wallet och i Apple Wallet. Kunden känns igen på ett slumpat webb-id i en
// kaka (tp_web, httpOnly) – aldrig namn, e-post eller telefon. Kakan går bara till tappass.se;
// allt annat sker i Supabase (Edge Function "wallet" → SQL, samma regler som appen).
// Inga nycklar här: funktionen är publik och webb-id:t är det enda som identifierar kortet.

const API = "https://yaizagzyjfxvbqpknlsj.supabase.co/functions/v1/wallet";
const COOKIE = "tp_web";
const DEVICE = /^w_[a-f0-9]{32}$/;
const MAX_AGE = 400 * 24 * 60 * 60; // högsta tillåtna i Chrome; förnyas vid varje användning

// Svaret från Edge Function (bara JSON). Webbsidan får aldrig webb-id:t.
type Answer = WebState & {
  saveUrl?: string;
  passUrl?: string;
  device?: string;
  slug?: string;
  code?: string;
  cards?: MoveCard[];
  merged?: boolean;
  saved?: boolean;
  synced?: boolean;
  url?: string;
};
const EMPTY = { google: false, apple: false };

async function cookies() {
  const { getCookie, setCookie } = await import("@tanstack/react-start/server");
  return {
    read(): string | null {
      const value = getCookie(COOKIE);
      return value && DEVICE.test(value) ? value : null;
    },
    remember(device: string) {
      setCookie(COOKIE, device, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: MAX_AGE,
      });
    },
  };
}

function newDevice(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return "w_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function call(
  path: string,
  body: Record<string, string | number | boolean | null>,
): Promise<Answer> {
  try {
    const res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as Answer | null;
    if (!res.ok || !data)
      return {
        ok: false,
        error: res.status === 400 ? "bad_input" : "network",
        card: null,
        wallet: EMPTY,
      };
    return { ...data, wallet: data.wallet ?? EMPTY, card: data.card ?? null };
  } catch {
    return { ok: false, error: "network", card: null, wallet: EMPTY };
  }
}

const noCard: WebState = { ok: false, error: "no_card", card: null, wallet: EMPTY };

// Bara det sidan behöver
const state = (a: Answer): WebState => ({
  ...(a.ok !== undefined ? { ok: a.ok } : {}),
  ...(a.error ? { error: a.error } : {}),
  ...(a.result ? { result: a.result } : {}),
  card: a.card,
  wallet: a.wallet,
  live: {
    google: a.live?.google === true,
    apple: a.live?.apple === true,
    open: typeof a.live?.open === "number" ? a.live.open : 0,
  },
  app: a.app === true,
});

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{0,59}$/);
const tier = z.number().int().min(1).max(100).nullable();

// Stämpla. Utan kaka stämplar vi bara när kunden själv tryckt "Ta stämpeln" (start), så att
// länkförhandsvisningar och sökrobotar aldrig ger stämplar.
export const webTap = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ token: z.string().trim().min(2).max(400), start: z.boolean() }).parse(input),
  )
  .handler(async ({ data }) => {
    const jar = await cookies();
    let device = jar.read();
    if (!device) {
      if (!data.start) return { needsStart: true, card: null, wallet: EMPTY } as WebState;
      device = newDevice();
    }
    const out = await call("/web/tap", { device, token: data.token });
    // Kakan sparas när kunden finns i databasen (stämpel, väntetid, sparad belöning …)
    if (out.card || out.result?.ok) jar.remember(device);
    return state(out);
  });

export const webCard = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ slug }).parse(input))
  .handler(async ({ data }) => {
    const jar = await cookies();
    const device = jar.read();
    if (!device) return noCard;
    jar.remember(device);
    return state(await call("/web/card", { device, slug: data.slug }));
  });

export const webSave = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ slug, tier }).parse(input))
  .handler(async ({ data }) => {
    const device = (await cookies()).read();
    if (!device) return noCard;
    return state(await call("/web/save", { device, slug: data.slug, tier: data.tier }));
  });

export const webCancel = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ slug }).parse(input))
  .handler(async ({ data }) => {
    const device = (await cookies()).read();
    if (!device) return noCard;
    return state(await call("/web/cancel", { device, slug: data.slug }));
  });

export const webRedeem = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ slug, token: z.string().trim().min(2).max(400), tier }).parse(input),
  )
  .handler(async ({ data }) => {
    const device = (await cookies()).read();
    if (!device) return noCard;
    return state(
      await call("/web/redeem", { device, slug: data.slug, token: data.token, tier: data.tier }),
    );
  });

export const webGoogle = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ slug }).parse(input))
  .handler(async ({ data }) => {
    const device = (await cookies()).read();
    if (!device) return { ok: false, error: "no_card" };
    const out = await call("/web/google", { device, slug: data.slug });
    if (out.ok === true && typeof out.saveUrl === "string")
      return { ok: true, saveUrl: out.saveUrl };
    return { ok: false, error: out.error ?? "network" };
  });

// Apple Wallet: länken till kundens kort (.pkpass). iPhonen visar kortet med knappen Lägg till.
export const webApple = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ slug }).parse(input))
  .handler(async ({ data }) => {
    const device = (await cookies()).read();
    if (!device) return { ok: false, error: "no_card" };
    const out = await call("/web/apple", { device, slug: data.slug });
    if (out.ok === true && typeof out.passUrl === "string" && out.passUrl.startsWith(`${API}/`))
      return { ok: true, passUrl: out.passUrl };
    return { ok: false, error: out.error ?? "network" };
  });

// Finns kortet redan i telefonens Wallet? Servern svarar när kortet där är uppdaterat (högst fem sekunder).
export const webWallet = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ slug, kind: z.enum(["google", "apple"]) }).parse(input))
  .handler(async ({ data }): Promise<InWallet> => {
    const device = (await cookies()).read();
    if (!device) return { ok: false, saved: false, synced: false };
    const out = await call("/web/wallet", { device, slug: data.slug, platform: data.kind });
    return {
      ok: out.ok === true,
      saved: out.saved === true,
      synced: out.synced === true,
      ...(typeof out.url === "string" && out.url.startsWith("https://pay.google.com/gp/v/save/")
        ? { url: out.url }
        : {}),
    };
  });

// Flytta till appen: en engångskod (30 min) som appen löser in när kunden bekräftat där
export const webMove = createServerFn({ method: "POST" }).handler(async (): Promise<MoveState> => {
  const device = (await cookies()).read();
  if (!device) return { ok: false, error: "no_card" };
  const out = await call("/web/move", { device });
  if (out.ok === true && typeof out.code === "string" && /^[a-f0-9]{32}$/.test(out.code))
    return { ok: true, code: out.code, cards: Array.isArray(out.cards) ? out.cards : [] };
  return { ok: false, error: out.error ?? "network" };
});

// Länken "Öppna kortet" på Wallet-kortet: kopplar den här webbläsaren till kortet igen. Har webbläsaren
// egna stämplar svarar servern other_card, och kunden väljer om korten ska slås ihop (merge).
export const webBind = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        serial: z.string().regex(/^[a-f0-9]{32}$/i),
        k: z.string().regex(/^[a-f0-9]{64}$/i),
        merge: z.boolean().nullish(),
      })
      .parse(input),
  )
  .handler(async ({ data }): Promise<LinkState> => {
    const jar = await cookies();
    const before = jar.read();
    const out = await call("/web/bind", {
      serial: data.serial.toLowerCase(),
      k: data.k.toLowerCase(),
      device: before,
      merge: data.merge ?? null,
    });
    const slug = String(out.slug ?? "");
    if (out.error === "other_card")
      return {
        ok: false,
        error: "other_card",
        slug,
        cards: Array.isArray(out.cards) ? out.cards : [],
      };
    if (out.ok !== true || typeof out.device !== "string" || !DEVICE.test(out.device))
      return { ok: false, error: out.error ?? "not_found" };
    jar.remember(out.device);
    return { ok: true, slug, linked: out.device !== before, merged: out.merged === true };
  });
