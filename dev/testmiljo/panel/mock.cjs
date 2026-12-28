// Fejkade svar för butikspanelens RPC:er (Supabase). Ingen trafik når produktion.
//   mock(page, { quiet, failQuiet, badSession, log })
const DAY = 86400000;
function daily() {
  const out = [];
  const today = new Date("2026-11-14T12:00:00Z");
  const base = [3, 5, 4, 6, 2, 7, 8, 4, 5, 6, 3, 4, 9, 7, 5, 4, 6, 5, 3, 8, 6, 7, 4, 5, 6, 9, 7, 5, 6, 6];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today.getTime() - i * DAY);
    out.push({ day: d.toISOString().slice(0, 10), stamps: base[29 - i] });
  }
  return out;
}
// I går kl. hh:mm svensk tid som ISO-sträng.
function yesterdayAt(h, m) {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" });
  const today = fmt.format(new Date());
  const d = new Date(today + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1);
  const ymd = d.toISOString().slice(0, 10);
  // Stockholm är UTC+1 vintertid (räcker för testet i november)
  return new Date(`${ymd}T${String(h - 1).padStart(2, "0")}:${String(m).padStart(2, "0")}:00Z`).toISOString();
}
function clean(hours) {
  if (!Array.isArray(hours) || hours.length > 7) return null;
  const out = [];
  for (const h of hours) {
    if (!h || !Array.isArray(h.days) || !h.days.length) return null;
    if (!h.days.every((d) => Number.isInteger(d) && d >= 1 && d <= 7)) return null;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.from || "") || !/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/.test(h.to || "")) return null;
    if (h.from >= h.to) return null;
    out.push({ days: [...new Set(h.days)].sort((a, b) => a - b), from: h.from, to: h.to });
  }
  return out;
}
// Svenskt datum k dagar bakåt ("YYYY-MM-DD")
const daysAgo = (k) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - k * 864e5));
const monthKey = (k) => { const [y, m] = daysAgo(0).split("-").map(Number); const d = new Date(Date.UTC(y, m - 1 - k, 1)); return d.toISOString().slice(0, 7); };
// Månadsrapport: innevarande månad (pågår) och två till; föregående månad har andra siffror
function monthReport(p) {
  const months = [monthKey(0), monthKey(1), monthKey(2)];
  const m = months.includes(p) ? p : months[0];
  const i = months.indexOf(m);
  const M = (month, k) => ({ month, stamps: [96, 84, 70, 0][k], extra_stamps: [7, 0, 2, 0][k], visits: [88, 79, 64, 0][k], customers: [41, 36, 30, 0][k],
    new_customers: [12, 9, 30, 0][k], returning_customers: [29, 27, 0, 0][k], rewards: [6, 5, 0, 0][k], rewards_value_kr: [1234, 195, 0, 0][k],
    rewards_unvalued: 0, busiest_dow: [6, 5, 6, null][k], busiest_hour: [10, 9, 11, null][k] });
  return { month: m, complete: i > 0, months, current: M(m, i), previous: M(i + 1 < 3 ? months[i + 1] : monthKey(3), Math.min(i + 1, 3)) };
}

async function mock(page, opts = {}) {
  const state = {
    quiet: opts.quiet ?? [{ days: [1, 2, 3, 4, 5], from: "14:00", to: "16:00" }],
    active: opts.active ?? true,
    visits30: opts.visits30 ?? 18,
    visitsTotal: opts.visitsTotal ?? 46,
    failQuiet: !!opts.failQuiet,
    badSession: !!opts.badSession,
    calls: [],
    // Senast inlösta (v9): två i dag, en i går kväll (svensk tid)
    recent: opts.recent ?? [
      { redeemed_at: new Date(Date.now() - 3 * 60000).toISOString(), via: "tap", customer_label: "Kund #a41f", reward: "Valfri kaka" },
      { redeemed_at: new Date(Date.now() - 41 * 60000).toISOString(), via: "code", customer_label: "Kund #7c02", reward: "Gratis kaffe" },
      { redeemed_at: yesterdayAt(21, 10), via: "tap", customer_label: "Kund #e9b4", reward: "Valfri kaka" },
    ],
    // Fler belöningar (v10)
    needed: opts.needed ?? 10,
    tiers: opts.tiers ?? [{ at: 5, text: "Valfri kaka" }],
    mainValue: opts.mainValue ?? null,           // v10: huvudbelöningens värde i kr
    failTiers: !!opts.failTiers,
    forceInvalidValue: !!opts.forceInvalidValue, // servern svarar invalid_value (t.ex. en äldre klient)
    // v11: stamgäster — kunder per nivå senaste 12 månaderna
    guests: opts.guests ?? { brons: 34, silver: 12, guld: 3, customers: 128 },
    failGuests: !!opts.failGuests,
    // v12: insikter, vinn tillbaka, månadsrapport
    insights: opts.insights ?? {
      customers_90d: 48, repeat_90d: 21, repeat_rate: 0.44, visits_90d: 133, median_gap_days: 9, gap_pairs: 85,
      heatmap: [[1, 8, 3], [1, 9, 5], [1, 12, 4], [2, 8, 1], [2, 14, 1], [3, 9, 6], [4, 9, 4], [5, 9, 7], [5, 16, 3], [6, 10, 12], [6, 11, 9], [7, 11, 6]],
      busiest: { dow: 6, hour: 10, stamps: 12 }, stamps_90d: 61, lapsed_count: 4,
      tips: [{ key: "lapsed", count: 4 }, { key: "unclaimed", count: 2 }, { key: "quiet_day", dow: 2, share: 0.04 }, { key: "no_value" }],
    },
    failInsights: !!opts.failInsights,
    lapsed: opts.lapsed ?? {
      count: 4, eligible: 3, stamps_needed: 10, sent_60d: 5, returned_60d: 2,
      customers: [
        { customer_label: "Kund #a41f", visits: 14, last_visit: daysAgo(79), gap_days: 7, days_since: 79, card_stamps: 4, winback_at: null, eligible: true },
        { customer_label: "Kund #7c02", visits: 9, last_visit: daysAgo(33), gap_days: 2, days_since: 33, card_stamps: 8, winback_at: null, eligible: true },
        { customer_label: "Kund #e5d1", visits: 5, last_visit: daysAgo(31), gap_days: 1, days_since: 31, card_stamps: 2, winback_at: null, eligible: true },
        { customer_label: "Kund #33b8", visits: 3, last_visit: daysAgo(45), gap_days: 12, days_since: 45, card_stamps: 3, winback_at: new Date(Date.now() - 10 * 864e5).toISOString(), eligible: false },
      ],
    },
    failLapsed: !!opts.failLapsed,
    failWinback: !!opts.failWinback,
    report: opts.report ?? null,
    // v13: profil
    profile: opts.profile ?? { name: "Café Linnea", slug: "linnea", city: "Stockholm", stamps_needed: 10, type: "Kafé", area: "Vasastan",
      reward_text: "En kaffe på huset", reward_short: "Gratis kaffe", ink_color: "#7A4A26", address: "", description: "", website: "",
      instagram: "", opening_hours: [], logo_version: 0, logo: null, updated_at: null },
    failProfile: !!opts.failProfile,
    rejectField: opts.rejectField ?? null,
    // v15: födelsedagspresent
    birthday: opts.birthday ?? { text: null, value_kr: null, redeemed_30d: 0, redeemed_total: 0, upcoming_30d: 3 },
    failBirthday: !!opts.failBirthday,
    rejectBirthday: opts.rejectBirthday ?? null,
    // v24: minsta ordervärde
    minOrder: opts.minOrder ?? null,
    failMinOrder: !!opts.failMinOrder,
    rejectMinOrder: opts.rejectMinOrder ?? null,
    // v16: bjud in en vän
    invite: opts.invite ?? { friends_30d: 4, friends_total: 11, stamps_30d: 16 },
    failInvite: !!opts.failInvite,
  };
  await page.route("**/rest/v1/rpc/**", async (route) => {
    const fn = route.request().url().split("/rpc/")[1].split("?")[0];
    let body = {};
    try { body = route.request().postDataJSON() || {}; } catch {}
    state.calls.push({ fn, body });
    if (opts.log) opts.log(fn, body);
    const json = (data, delay = 120) => new Promise((r) => setTimeout(r, delay)).then(() =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(data) }));
    if (state.badSession && fn !== "merchant_logout") return json({ ok: false, error: "bad_session" });
    if (opts.badQuietOnly && /quiet_hours/.test(fn)) return json({ ok: false, error: "bad_session" });
    switch (fn) {
      case "merchant_stats": return json({ ok: true, today: 6, week: 31, month: 118, total: 412, pending: 1 });
      case "merchant_daily": return json({ ok: true, days: daily() });
      case "merchant_pending_list":
        return json({ ok: true, pending: [{ code: "482913", saved_at: new Date(Date.now() - 25 * 60000).toISOString(), customer_label: "Kund #A41F", reward: "Valfri kaka" }] });
      case "merchant_campaign_stats":
        return json({ ok: true, bonus_stamps_30d: 4, bonus_stamps_total: 4, active_bonuses: 1, new_customers_30d: 2, carried_over_30d: 1, ...(opts.campaign || {}) });
      case "merchant_get_settings":
        return json({ ok: true, stamp_cooldown_seconds: 60, cooldown_min_seconds: 10, cooldown_max_seconds: 86400, login_name: "miyabi" });
      case "merchant_get_quiet_hours":
        if (state.failQuiet) return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "fel" }) });
        return json({ ok: true, quiet_hours: state.quiet, active_now: state.quiet.length ? state.active : false,
          visits_30d: state.visits30, visits_total: state.visitsTotal });
      case "merchant_set_quiet_hours": {
        const c = clean(body.p_hours);
        if (!c) return json({ ok: false, error: "invalid_quiet_hours", max_periods: 7 }, 350);
        state.quiet = c;
        return json({ ok: true, quiet_hours: c, active_now: c.length ? state.active : false }, 450);
      }
      case "merchant_recent_redemptions":
        if (opts.badRecentOnly) return json({ ok: false, error: "bad_session" });
        return json({ ok: true, recent: state.recent });
      case "merchant_get_reward_tiers":
        if (state.failTiers) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "not found" }) });
        return json({ ok: true, stamps_needed: state.needed, reward_text: "En kaffe på huset", reward_short: "Gratis kaffe", reward_value_kr: state.mainValue, tiers: state.tiers, max_tiers: 3,
          redeemed_30d: [{ tier_at: 5, reward: "Valfri kaka", count: 12 }, { tier_at: 10, reward: "Gratis kaffe", count: 4 }] });
      case "merchant_set_reward_tiers": {
        // Som servern efter v10: tre argument, alltid alla (annars hittar PostgREST ingen funktion)
        if (!("p_reward_value_kr" in body) || !("p_tiers" in body)) {
          return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "Could not find the function public.merchant_set_reward_tiers(p_tiers, p_token)" }) });
        }
        const kr = (v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 10000);
        const mv = body.p_reward_value_kr;
        if (state.forceInvalidValue || !kr(mv)) return json({ ok: false, error: "invalid_value" }, 300);
        const t = body.p_tiers;
        const okList = Array.isArray(t) && t.length <= 3 && t.every((x) => Number.isInteger(x.at) && x.at >= 1 && x.at < state.needed && String(x.text || "").trim().length >= 1 && String(x.text).trim().length <= 40
            && (x.value_kr === undefined || kr(x.value_kr)))
          && new Set(t.map((x) => x.at)).size === t.length;
        if (!okList) return json({ ok: false, error: "invalid_tiers", max_tiers: 3, stamps_needed: state.needed }, 300);
        state.tiers = t.map((x) => ({ at: x.at, text: String(x.text).trim(), ...(x.value_kr != null ? { value_kr: x.value_kr } : {}) })).sort((a, b) => a.at - b.at);
        state.mainValue = mv;
        return json({ ok: true, tiers: state.tiers, stamps_needed: state.needed, reward_value_kr: mv }, 400);
      }
      case "merchant_guest_levels": {
        if (state.failGuests) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "not found" }) });
        const g = state.guests;
        return json({ ok: true, customers: g.customers, period_days: 365, levels: [
          { key: "brons", name: "Brons", visits: 3, customers: g.brons },
          { key: "silver", name: "Silver", visits: 10, customers: g.silver },
          { key: "guld", name: "Guld", visits: 25, customers: g.guld },
        ] });
      }
      case "merchant_insights":
        if (state.failInsights) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "not found" }) });
        return json({ ok: true, ...state.insights });
      case "merchant_lapsed":
        if (state.failLapsed) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "not found" }) });
        return json({ ok: true, ...state.lapsed });
      case "merchant_winback": {
        if (state.failWinback) return json({ ok: false, error: "network" }, 300);
        const now = new Date().toISOString();
        let sent = 0;
        state.lapsed = { ...state.lapsed, customers: state.lapsed.customers.map((c) => (c.eligible ? (sent++, { ...c, eligible: false, winback_at: now }) : c)) };
        state.lapsed.eligible = 0;
        state.lapsed.sent_60d += sent;
        return json({ ok: true, sent, expires_at: new Date(Date.now() + 15 * 864e5).toISOString() }, 400);
      }
      case "merchant_month_report": {
        const r = state.report || monthReport(body.p_month);
        return json({ ok: true, ...r });
      }
      case "merchant_get_profile":
        if (state.failProfile) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "not found" }) });
        return json({ ok: true, ...state.profile });
      case "merchant_set_profile": {
        const p = body.p_profile || {};
        if (state.rejectField) return json({ ok: false, error: "invalid_field", field: state.rejectField }, 300);
        const txt = (k, lo, hi) => typeof p[k] === "string" && p[k].trim().length >= lo && p[k].trim().length <= hi;
        for (const [k, lo, hi] of [["type", 1, 30], ["area", 1, 40], ["reward_text", 1, 60], ["reward_short", 1, 40], ["address", 0, 120], ["description", 0, 160]])
          if (k in p && !txt(k, lo, hi)) return json({ ok: false, error: "invalid_field", field: k }, 300);
        if ("website" in p && p.website !== "" && !/^https?:\/\/[^\s/?#]+\.[^\s/?#]+([/?#]\S*)?$/i.test(p.website)) return json({ ok: false, error: "invalid_field", field: "website" }, 300);
        if ("instagram" in p && p.instagram !== "" && !/^@?[A-Za-z0-9._]{1,30}$/.test(p.instagram)) return json({ ok: false, error: "invalid_field", field: "instagram" }, 300);
        if ("ink_color" in p && !/^#[0-9A-Fa-f]{6}$/.test(p.ink_color)) return json({ ok: false, error: "invalid_field", field: "ink_color" }, 300);
        if ("opening_hours" in p && (!Array.isArray(p.opening_hours) || p.opening_hours.length > 14 || p.opening_hours.some((h) => !h.days || !h.days.length || !(h.from < h.to))))
          return json({ ok: false, error: "invalid_field", field: "opening_hours" }, 300);
        const next = { ...state.profile };
        for (const k of ["type", "area", "reward_text", "reward_short", "address", "description", "website"]) if (k in p) next[k] = p[k].trim();
        if ("instagram" in p) next.instagram = p.instagram.replace(/^@/, "");
        if ("ink_color" in p) next.ink_color = p.ink_color.toUpperCase();
        if ("opening_hours" in p) next.opening_hours = p.opening_hours;
        next.updated_at = new Date().toISOString();
        state.profile = next;
        return json({ ok: true, ...next }, 400);
      }
      case "merchant_set_logo": {
        if (body.p_data == null) { state.profile = { ...state.profile, logo: null, logo_version: 0 }; return json({ ok: true, logo_version: 0 }, 300); }
        const bytes = Buffer.from(String(body.p_data), "base64");
        if (!["image/png", "image/jpeg", "image/webp"].includes(body.p_mime) || bytes.length < 12 || bytes.length > 200000) return json({ ok: false, error: "invalid_logo" }, 300);
        state.profile = { ...state.profile, logo: { mime: body.p_mime, data: body.p_data }, logo_version: state.profile.logo_version + 1 };
        return json({ ok: true, logo_version: state.profile.logo_version }, 400);
      }
      case "merchant_invite_stats":
        if (state.failInvite) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "Could not find the function public.merchant_invite_stats(p_token)" }) });
        return json({ ok: true, ...state.invite });
      case "merchant_get_min_order":
        if (state.failMinOrder) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "Could not find the function public.merchant_get_min_order(p_token)" }) });
        return json({ ok: true, min_order_kr: state.minOrder, ...(opts.minOrderChain ? { managed_by_chain: true, chain_name: opts.minOrderChain } : {}) });
      case "merchant_set_min_order": {
        if (state.rejectMinOrder === "nät") return route.abort();
        if (state.rejectMinOrder) return json({ ok: false, error: state.rejectMinOrder, max: 10000 }, 250);
        const v = body.p_kr;
        if (!("p_kr" in body) || (v !== null && !Number.isInteger(v))) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "fel argument" }) });
        if (v !== null && (v < 0 || v > 10000)) return json({ ok: false, error: "invalid_value", max: 10000 }, 250);
        state.minOrder = v || null;
        return json({ ok: true, min_order_kr: state.minOrder }, 300);
      }
      case "merchant_get_birthday":
        if (state.failBirthday) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "Could not find the function public.merchant_get_birthday(p_token)" }) });
        return json({ ok: true, ...state.birthday });
      case "merchant_set_birthday": {
        if (state.rejectBirthday) return json({ ok: false, error: state.rejectBirthday }, 250);
        const txt = typeof body.p_text === "string" ? body.p_text.trim() : "";
        if (!txt) { state.birthday = { ...state.birthday, text: null, value_kr: null }; return json({ ok: true, ...state.birthday }, 250); }
        if (txt.length < 2 || txt.length > 60 || /[\u0000-\u001f]/.test(txt)) return json({ ok: false, error: "invalid_text" }, 250);
        const v = body.p_value_kr;
        if (v != null && !(Number.isInteger(v) && v >= 1 && v <= 10000)) return json({ ok: false, error: "invalid_value" }, 250);
        state.birthday = { ...state.birthday, text: txt, value_kr: v ?? null };
        return json({ ok: true, ...state.birthday }, 250);
      }
      case "merchant_redeem_by_code":
        // v15: presentkoder börjar med 0 (099999 = utgången)
        if (/^0\d{5}$/.test(String(body.p_code))) {
          if (body.p_code === "099999") return json({ ok: false, error: "expired" }, 300);
          return json({ ok: true, code: body.p_code, kind: "birthday", carry_over: null, tier_at: null, reward: "Födelsedagspresent: En kaka på huset" }, 300);
        }
        return json({ ok: true, code: body.p_code, carry_over: 0, tier_at: 5, reward: "Valfri kaka" }, 300);
      case "merchant_logout": return json({ ok: true });
      default: return json({ ok: false, error: "unknown_fn_" + fn });
    }
  });
  return state;
}
module.exports = { mock };
