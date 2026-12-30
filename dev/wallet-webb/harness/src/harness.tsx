import { createRoot } from "react-dom/client";
import "./styles.css";
import { LinkFlow } from "./app/components/webcard/LinkCard";
import { MoveFlow } from "./app/components/webcard/MoveToApp";
import { moveUrl } from "./app/lib/store-links";
import { AppLinks, CardFlow, TapFlow, WebShell } from "./app/components/webcard/WebCard";
import { setCardNote, type LinkState, type WebApi, type WebCard, type WebState } from "./app/lib/webcard";

const q = new URLSearchParams(location.hash.slice(1));
const inApp = q.get("in") === "1";
const inAppUser = q.get("app") === "1";
const walletTest = q.get("w") === "1";
const lang = (q.get("lang") ?? "sv") as "sv" | "en";
const jernet = (stamps: number, extra: Partial<WebCard> = {}): WebCard => ({
  slug: "jernet", name: "Brasserie Jernet", area: "Lidingö", ink: "#8E3B24", needed: 9,
  reward: "En efterrätt och 15 % rabatt på mat och alkoholfria drycker", rewardShort: "Gratis efterrätt + 15 % rabatt",
  tiers: [{ at: 3, text: "10 % på maten" }, { at: 5, text: "Gratis efterrätt" }], website: null, logoVersion: 0,
  minOrder: q.get("min") ? Number(q.get("min")) : null,
  stamps, pending: false, pendingTier: null, pendingReward: null, code: null, bonusUntil: null, rewardsRedeemed: 0, savedKr: 0, stores: null,
  ...extra,
});
const st = (card: WebCard | null, result: WebState["result"] = null, google = false): WebState => ({ card, result, wallet: { google, apple: false }, live: { google: liveGoogle, apple: liveApple, open: Number(q.get("o") ?? 1600) }, app: inAppUser });
// iw = svaret på "finns kortet i telefonens Wallet?": saved | unsaved | stale | fail, sl = svarstid i ms
const inWallet = q.get("iw") ?? "unsaved", slow = Number(q.get("sl") ?? 0);
const JWT = "eyJhbGciOiJSUzI1NiJ9.eyJ0eXAiOiJzYXZldG93YWxsZXQifQ.c2ln";

const scenario = new URLSearchParams(location.hash.slice(1)).get("s") ?? "start";
const liveGoogle = new URLSearchParams(location.hash.slice(1)).get("l") !== "0";
const liveApple = new URLSearchParams(location.hash.slice(1)).get("a") === "1";
const appleFail = new URLSearchParams(location.hash.slice(1)).get("af") === "1";
const platform = (new URLSearchParams(location.hash.slice(1)).get("p") ?? "android") as "android" | "ios" | "other";
const log: string[] = [];
(window as any).__log = log;
let card = jernet(1);
const api: WebApi = {
  async tap(token, start) {
    log.push(`tap ${token} ${start}`);
    switch (scenario) {
      case "start": return start ? st(q.get("tier1") ? jernet(3) : jernet(1), { ok: true, stamps: 1, stamps_added: 1, complete: false }) : { ...st(null), needsStart: true };
      case "first": return st(jernet(1), { ok: true, stamps: 1, stamps_added: 1, complete: false });
      case "again": { const s = st(jernet(2), { ok: true, stamps: 2, stamps_added: 1, complete: false }, true); return { ...s, wallet: { google: platform !== "ios", apple: platform === "ios" } }; }
      case "tier": card = jernet(3); return st(card, { ok: true, stamps: 3, stamps_added: 1, complete: false }, true);
      case "full": case "wrongtag": card = jernet(9); return st(card, { ok: true, stamps: 9, stamps_added: 1, complete: true, carry_over: 0 }, true);
      case "double": return st(jernet(6, { bonusUntil: null }), { ok: true, stamps: 6, stamps_added: 2, bonus_applied: true }, true);
      // En äldre belöning väntar (kunden samlar vidare), och dagens stämpel redan tagen utan någon belöning
      case "waiting": card = jernet(4); return st(card, { ok: true, stamps: 4, stamps_added: 1, complete: false }, true);
      case "dailyfree": return st(jernet(2), { ok: false, error: "web_daily", stamps: 2 }, true);
      case "cooldownfree": return st(jernet(2), { ok: false, error: "cooldown", retry_after_seconds: 42, retry_after_minutes: 1 }, true);
      case "daily": return st(jernet(4), { ok: false, error: "web_daily", stamps: 4 }, true);
      case "cooldown": return st(jernet(4), { ok: false, error: "cooldown", retry_after_seconds: 42, retry_after_minutes: 1 }, true);
      case "pending": card = jernet(5, { pending: true, pendingTier: 5, pendingReward: "Gratis efterrätt", code: "482913" });
        return st(card, { ok: false, error: "pending_reward" }, true);
      case "unknown": return { ...st(null, { ok: false, error: "unknown_tag" }) };
      case "network": return { ok: false, error: "network", card: null, wallet: { google: false, apple: false } };
      default: return st(jernet(2), { ok: true, stamps: 2, stamps_added: 1 });
    }
  },
  async card(slug) { log.push(`card ${slug}`); if (scenario === "nocard") return { ok: false, error: "no_card", card: null, wallet: { google: false, apple: false } };
    if (scenario === "code-redeemed") return st(card.pending ? jernet(0) : jernet(9), null, true);
    return st(card.stamps ? card : jernet(9), null, true); },
  async save(slug, tier) { log.push(`save ${slug} ${tier}`); card = { ...card, pending: true, pendingTier: tier ?? 9, pendingReward: tier === 3 ? "10 % på maten" : tier === 5 ? "Gratis efterrätt" : "Gratis efterrätt + 15 % rabatt", code: "482913" };
    return st(card, { ok: true, code: "482913", reward: card.pendingReward ?? "" }, true); },
  async cancel(slug) { log.push(`cancel ${slug}`); card = { ...card, pending: false, pendingTier: null, pendingReward: null, code: null }; return st(card, { ok: true, stamps: card.stamps }, true); },
  async redeem(slug, token, tier) { log.push(`redeem ${slug} ${token} ${tier}`); await new Promise((r) => setTimeout(r, 300));
    if (scenario === "wrongtag") return st(card, { ok: false, error: "wrong_tag", expected: "Brasserie Jernet", got: "Miyabi" }, true);
    const at = tier ?? 9; const carry = Math.max(0, card.stamps - at); card = jernet(carry);
    return st(card, { ok: true, reward: at === 3 ? "10 % på maten" : at === 5 ? "Gratis efterrätt" : "Gratis efterrätt + 15 % rabatt", carry_over: carry, stamps: carry }, true); },
  async google(slug) { log.push(`google ${slug}`); return { ok: true, saveUrl: "#saved" }; },
  async apple(slug) { log.push(`apple ${slug}`); return appleFail ? { ok: false } : { ok: true, passUrl: inApp ? `https://x.supabase.co/functions/v1/wallet/apple/pass/${"a".repeat(32)}?k=${"b".repeat(64)}` : "#pass" }; },
  async wallet(slug, kind) { log.push(`wallet ${slug} ${kind}`); await new Promise((r) => setTimeout(r, slow));
    const w = (window as any).__iw ?? inWallet;
    if (w === "fail") throw new Error("nät");
    return w === "unsaved" ? { ok: true, saved: false, synced: false } : { ok: true, saved: true, synced: w !== "stale", ...(kind === "google" ? { url: "https://pay.google.com/gp/v/save/" + JWT } : {}) }; },
};
const linkMode = q.get("lm") ?? "direct";
const link = async (merge: boolean | null): Promise<LinkState> => { log.push(`link ${merge}`); const m = (window as any).__lm ?? linkMode; await new Promise((r) => setTimeout(r, 150));
  if (m === "network") throw new Error("nät"); if (m === "gone") return { ok: false, error: "not_found" };
  if (m === "ask" && merge === null) return { ok: false, error: "other_card", slug: "jernet", cards: [{ slug: "jernet", name: "Brasserie Jernet", stamps: 1, needed: 9, pending: false }, { slug: "x", name: "Café Blåklint", stamps: 10, needed: 10, pending: true }] };
  return { ok: true, slug: "jernet", linked: true, merged: merge === true }; };
if (q.get("note")) setCardNote(q.get("note") as "linked" | "merged");
if (scenario === "card" || scenario === "nocard" || scenario === "code-redeemed") card = jernet(9);
const appLinks = <AppLinks lang={lang} platform={platform} storeUrl="#store" openUrl={platform === "other" ? null : "#open"} />;
createRoot(document.getElementById("root")!).render(
  <WebShell lang={lang}>
    {scenario === "move" ? (
      <MoveFlow lang={lang} platform={platform} storeUrl="#store" openUrl={(c) => "#" + moveUrl(c, platform === "android")}
        start={async () => { log.push("move"); const m = (window as any).__move ?? q.get("m") ?? "ok"; if (m === "network") throw new Error("nät");
          return m === "ok" ? { ok: true, code: String(log.length).repeat(32).slice(0, 32), cards: [{ slug: "jernet", name: "Brasserie Jernet", stamps: 4, needed: 9, pending: false }, { slug: "x", name: "Café Blåklint", stamps: 10, needed: 10, pending: true }] } : { ok: false, error: m }; }} />
    ) : scenario === "link" ? (
      <LinkFlow lang={lang} link={link} onDone={(s) => log.push(`done ${s.slug} ${s.linked} ${s.merged}`)} />
    ) : scenario === "card" || scenario === "nocard" || scenario === "code-redeemed"
      ? <CardFlow api={api} slug="jernet" lang={lang} platform={platform} walletTest={walletTest} inApp={inApp} />
      : <TapFlow api={api} token="jernet-ab12cd34" lang={lang} platform={platform} cafeName="Brasserie Jernet" minKr={q.get("min") ? Number(q.get("min")) : null} appLinks={appLinks} walletTest={walletTest} inApp={inApp} onTapped={(slug) => log.push(`tapped ${slug}`)} />}
  </WebShell>,
);
