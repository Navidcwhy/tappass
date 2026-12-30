import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Clock, Copy as CopyIcon, Gift, Loader2, ReceiptText, Sparkles } from "lucide-react";
import wordmarkDark from "../../assets/brand/tappass-wordmark-dark-bg.svg";
import googleWalletSv from "../../assets/wallet/google-wallet-sv.svg";
import googleWalletEn from "../../assets/wallet/google-wallet-en.svg";
import appleWalletSv from "../../assets/wallet/apple-wallet-sv.svg";
import appleWalletEn from "../../assets/wallet/apple-wallet-en.svg";
import {
  NETWORK,
  cardLink,
  carryAfter,
  clockText,
  crossedReward,
  formatCode,
  formatKr,
  freshVisit,
  intentUrl,
  minOrder,
  nextReward,
  readyOptions,
  takeCardNote,
  tone,
  walletFor,
  type InWallet,
  type Platform,
  type RewardOption,
  type TapResult,
  type WalletKind,
  type WebApi,
  type WebCard,
  type WebState,
} from "../../lib/webcard";

export type Lang = "sv" | "en";

// ── Texter ──────────────────────────────────────────────────────────────
type Widen<T> = {
  [K in keyof T]: T[K] extends (...args: infer A) => string
    ? (...args: A) => string
    : T[K] extends string
      ? string
      : T[K];
};
const SV = {
  startTitle: (name: string | null) => (name ? `Samla stämplar hos ${name}` : "Din stämpel väntar"),
  startBody: "Ta stämpeln här direkt – ingen app behövs.",
  startWallet: "Du får stämpeln och kortet sparas i Google Wallet. Ingen app behövs.",
  // Navids beslut 2026-12-27: vi skriver Apple Wallet. Apples eget svenska märke säger Apple Plånbok, därför appleAlt nedan.
  appleName: "Apple Wallet",
  startApple: "Du får stämpeln och kortet sparas i Apple Wallet. Ingen app behövs.",
  justStamp: "Nej tack, bara stämpeln",
  openingGoogle: "Öppnar Google Wallet …",
  openingApple: "Öppnar Apple Wallet …",
  inAppTitle: (browser: string) => `Öppna sidan i ${browser}`,
  inAppStart: (browser: string, wallet: string) =>
    `Du är i en annan apps webbläsare, och den kan inte spara kortet i ${wallet}. Kopiera länken och klistra in den i ${browser}.`,
  inAppCard: (browser: string, wallet: string) =>
    `Den här webbläsaren kan inte spara kortet i ${wallet}. Kopiera länken och klistra in den i ${browser}, så följer stämplarna med.`,
  copyLink: "Kopiera länken",
  copied: (browser: string) => `Kopierad – klistra in den i ${browser}`,
  copyManual: "Håll fingret på länken för att kopiera den:",
  copyFailed: "Länken gick inte att hämta just nu. Försök igen.",
  stampHere: "Ta stämpeln här ändå",
  startButton: "Ta stämpeln",
  cookie:
    "Vi sparar ett anonymt id i en kaka i den här webbläsaren så att kortet känns igen nästa gång.",
  privacy: "Integritetspolicy",
  or: "eller",
  app: "Hämta TapPass-appen",
  openApp: "Jag har redan appen — öppna",
  appHint: "Hellre en app?",
  working: "Stämplar …",
  stamped: (n: number) => (n === 2 ? "+2 stämplar" : "+1 stämpel"),
  stampedAt: (name: string) => `hos ${name}`,
  double: "Dubbelstämpel!",
  quiet: "Lugn timme – dubbla stämplar",
  daily: "Du har redan fått dagens stämpel här",
  dailySub: "Välkommen tillbaka i morgon.",
  cooldown: "Redan stämplad",
  cooldownSub: (when: string) => `Nästa stämpel ${when}.`,
  pending: "Du har en sparad belöning här",
  pendingSub: "Lös in den innan du samlar nya stämplar.",
  soon: (s: number, m: number) =>
    s > 0 && s < 60
      ? `om ${s} sek`
      : m >= 60
        ? `om ${Math.ceil(m / 60)} tim`
        : m > 0
          ? `om ${m} min`
          : "strax",
  unknown: "Stämpeln känns inte igen",
  unknownSub: "Fråga personalen, eller försök igen.",
  inactive: "Stället använder inte TapPass just nu",
  sdmRequired: "Håll telefonen mot stämpeln i kassan",
  sdmRequiredSub: "Stämpeln räknas bara när telefonen hålls mot den – en länk räcker inte.",
  sdmInvalid: "Stämpeln kunde inte kontrolleras",
  network: "Något gick fel",
  networkSub: "Kontrollera uppkopplingen och försök igen.",
  retry: "Försök igen",
  of: "av",
  next: (o: RewardOption) => `Nästa: ${o.text} vid ${o.at}`,
  minOrder: (kr: string) => `Köp för minst ${kr} ger en stämpel`,
  stores: (n: number) => `Gäller på ${n} ställen`,
  bonus: "Dubbelstämpel aktiv",
  ready: "Belöning klar",
  saved: "Sparad belöning",
  choose: "Välj belöning",
  redeemNow: "Lös in nu",
  notNow: "Inte nu",
  keepCollecting: "Samla vidare",
  showCode: "Visa sifferkod i stället",
  tapToRedeem: "Håll telefonen mot stämpeln i kassan och tryck Lös in.",
  cancelSaved: "Ångra – samla vidare",
  confirmTitle: (r: string) => `Lös in ${r}?`,
  confirmBody: "Gör det vid kassan – personalen ser bekräftelsen på din skärm.",
  confirm: "Lös in",
  cancel: "Avbryt",
  redeemed: "Inlöst!",
  redeemedAt: (t: string) => `kl. ${t}`,
  now: "Nu",
  showStaff: "Visa skärmen för personalen.",
  carry: (n: number) =>
    n === 1 ? "Kortet börjar om på 1 stämpel." : `Kortet börjar om på ${n} stämplar.`,
  already: "Belöningen är redan inlöst",
  alreadySub: "Personalen har redan löst in den med koden.",
  done: "Klar",
  codeTitle: "Visa koden för personalen",
  codeBody: "Personalen skriver in koden i TapPass-panelen. Skärmen ändras när den är inlöst.",
  waiting: "Väntar på personalen …",
  back: "Tillbaka",
  wrongTag: (expected?: string) =>
    expected ? `Fel stämpel – använd ${expected}-stämpeln.` : "Fel stämpel.",
  redeemFailed: "Det gick inte att lösa in just nu. Försök igen eller visa sifferkoden.",
  chooseFirst: "Välj vilken belöning du vill lösa in.",
  openGoogle: "Öppna i Google Wallet",
  googleChecking: "Uppdaterar kortet i Google Wallet …",
  googleUpdated: "Kortet i Google Wallet är uppdaterat.",
  googleSoon: "Kortet i Google Wallet uppdateras strax.",
  appleChecking: "Uppdaterar kortet i Apple Wallet …",
  haveCard: (wallet: string) => `Har du redan kortet i ${wallet}?`,
  haveCardGoogle:
    "Öppna kortet i Google Wallet, bläddra ned och tryck på Öppna kortet. Håll sedan telefonen mot stämpeln igen, så hamnar stämpeln på samma kort.",
  haveCardApple:
    "Öppna kortet i Apple Wallet, tryck på ··· och sedan på Öppna kortet. Håll sedan telefonen mot stämpeln igen, så hamnar stämpeln på samma kort.",
  linked: "Kortet är kopplat till den här webbläsaren",
  linkedSub: "Håll telefonen mot stämpeln i kassan för att få dagens stämpel.",
  merged: "Korten är hopslagna",
  mergedSub: "Stämplarna finns nu på kortet i Wallet och här.",
  walletAdd: "Spara kortet – det uppdateras av sig självt när du stämplar.",
  walletFailed: "Det gick inte att spara kortet i Google Wallet just nu.",
  walletAlt: "Lägg till i Google Wallet",
  appleAdded: "Kortet i Apple Wallet uppdateras av sig självt.",
  appleFailed: "Det gick inte att hämta kortet till Apple Wallet just nu.",
  appleAlt: "Lägg till i Apple Plånbok",
  moveTitle: "Vill du samla i appen?",
  moveBody: "Flytta stämplarna till TapPass-appen. Kortet i Wallet fortsätter att uppdateras.",
  moveButton: "Flytta till appen",
  inTheApp: "Du samlar i TapPass-appen. Här, i appen och i Wallet visas samma stämplar.",
  noCard: "Inget kort här ännu",
  noCardSub: "Håll telefonen mot TapPass-stämpeln i kassan för att börja samla.",
  footer: "TapPass är en produkt från Folde.AI AB",
};
type Copy = Widen<typeof SV>;
const EN: Copy = {
  startTitle: (name: string | null) =>
    name ? `Collect stamps at ${name}` : "Your stamp is waiting",
  startBody: "Take the stamp right here – no app needed.",
  startWallet: "You get the stamp and the card is saved in Google Wallet. No app needed.",
  appleName: "Apple Wallet",
  startApple: "You get the stamp and the card is saved in Apple Wallet. No app needed.",
  justStamp: "No thanks, just the stamp",
  openingGoogle: "Opening Google Wallet …",
  openingApple: "Opening Apple Wallet …",
  inAppTitle: (browser: string) => `Open this page in ${browser}`,
  inAppStart: (browser: string, wallet: string) =>
    `You are in another app's browser, and it can't save the card in ${wallet}. Copy the link and paste it in ${browser}.`,
  inAppCard: (browser: string, wallet: string) =>
    `This browser can't save the card in ${wallet}. Copy the link and paste it in ${browser}, and your stamps come along.`,
  copyLink: "Copy the link",
  copied: (browser: string) => `Copied – paste it in ${browser}`,
  copyManual: "Press and hold the link to copy it:",
  copyFailed: "Couldn't get the link right now. Please try again.",
  stampHere: "Take the stamp here anyway",
  startButton: "Take the stamp",
  cookie:
    "We store an anonymous ID in a cookie in this browser so your card is recognised next time.",
  privacy: "Privacy policy",
  or: "or",
  app: "Get the TapPass app",
  openApp: "I already have the app — open it",
  appHint: "Prefer an app?",
  working: "Stamping …",
  stamped: (n: number) => (n === 2 ? "+2 stamps" : "+1 stamp"),
  stampedAt: (name: string) => `at ${name}`,
  double: "Double stamp!",
  quiet: "Quiet hour – double stamps",
  daily: "You already got today's stamp here",
  dailySub: "Welcome back tomorrow.",
  cooldown: "Already stamped",
  cooldownSub: (when: string) => `Next stamp ${when}.`,
  pending: "You have a saved reward here",
  pendingSub: "Redeem it before collecting new stamps.",
  soon: (s: number, m: number) =>
    s > 0 && s < 60
      ? `in ${s} s`
      : m >= 60
        ? `in ${Math.ceil(m / 60)} h`
        : m > 0
          ? `in ${m} min`
          : "soon",
  unknown: "This stamp isn't recognised",
  unknownSub: "Ask the staff, or try again.",
  inactive: "This place doesn't use TapPass right now",
  sdmRequired: "Hold your phone to the stamp at the counter",
  sdmRequiredSub: "The stamp only counts when the phone touches it – a link is not enough.",
  sdmInvalid: "The stamp couldn't be verified",
  network: "Something went wrong",
  networkSub: "Check your connection and try again.",
  retry: "Try again",
  of: "of",
  next: (o: RewardOption) => `Next: ${o.text} at ${o.at}`,
  minOrder: (kr: string) => `Spend at least ${kr} to get a stamp`,
  stores: (n: number) => `Valid at ${n} places`,
  bonus: "Double stamp active",
  ready: "Reward ready",
  saved: "Saved reward",
  choose: "Choose a reward",
  redeemNow: "Redeem now",
  notNow: "Not now",
  keepCollecting: "Keep collecting",
  showCode: "Show a number code instead",
  tapToRedeem: "Hold your phone to the stamp at the counter and tap Redeem.",
  cancelSaved: "Undo – keep collecting",
  confirmTitle: (r: string) => `Redeem ${r}?`,
  confirmBody: "Do it at the counter – the staff see the confirmation on your screen.",
  confirm: "Redeem",
  cancel: "Cancel",
  redeemed: "Redeemed!",
  redeemedAt: (t: string) => `at ${t}`,
  now: "Now",
  showStaff: "Show the screen to the staff.",
  carry: (n: number) =>
    n === 1 ? "Your card starts over with 1 stamp." : `Your card starts over with ${n} stamps.`,
  already: "The reward is already redeemed",
  alreadySub: "The staff already redeemed it with the code.",
  done: "Done",
  codeTitle: "Show the code to the staff",
  codeBody: "The staff enter the code in the TapPass panel. The screen changes when it's redeemed.",
  waiting: "Waiting for the staff …",
  back: "Back",
  wrongTag: (expected?: string) =>
    expected ? `Wrong stamp – use the ${expected} stamp.` : "Wrong stamp.",
  redeemFailed: "Couldn't redeem right now. Try again or show the number code.",
  chooseFirst: "Choose which reward to redeem.",
  openGoogle: "Open in Google Wallet",
  googleChecking: "Updating the card in Google Wallet …",
  googleUpdated: "The card in Google Wallet is up to date.",
  googleSoon: "The card in Google Wallet will update shortly.",
  appleChecking: "Updating the card in Apple Wallet …",
  haveCard: (wallet: string) => `Already have the card in ${wallet}?`,
  haveCardGoogle:
    "Open the card in Google Wallet, scroll down and tap Open the card. Then hold your phone to the stamp again, and the stamp ends up on the same card.",
  haveCardApple:
    "Open the card in Apple Wallet, tap ··· and then Open the card. Then hold your phone to the stamp again, and the stamp ends up on the same card.",
  linked: "The card is linked to this browser",
  linkedSub: "Hold your phone to the stamp at the counter to get today's stamp.",
  merged: "Your cards are combined",
  mergedSub: "The stamps are now on the card in Wallet and here.",
  walletAdd: "Save the card – it updates by itself when you collect stamps.",
  walletFailed: "Couldn't save the card to Google Wallet right now.",
  walletAlt: "Add to Google Wallet",
  appleAdded: "The card in Apple Wallet updates by itself.",
  appleFailed: "Couldn't get the card for Apple Wallet right now.",
  appleAlt: "Add to Apple Wallet",
  moveTitle: "Rather collect in the app?",
  moveBody: "Move your stamps to the TapPass app. The card in Wallet keeps updating.",
  moveButton: "Move to the app",
  inTheApp: "You collect in the TapPass app. It shows the same stamps as this page and Wallet.",
  noCard: "No card here yet",
  noCardSub: "Hold your phone to the TapPass stamp at the counter to start collecting.",
  footer: "TapPass is a product from Folde.AI AB",
};
const COPY: Record<Lang, Copy> = { sv: SV, en: EN };

// ── Ram ─────────────────────────────────────────────────────────────────
export function WebShell({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[var(--espresso)] px-5 py-6 text-[var(--canvas)]">
      <main className="mx-auto flex w-full max-w-md flex-col">
        <a href="https://tappass.se" aria-label="TapPass">
          <img src={wordmarkDark} alt="TapPass" className="h-9 w-auto" width={120} height={36} />
        </a>
        <div className="flex flex-1 flex-col py-6">{children}</div>
        <p className="text-center text-xs text-[var(--canvas)]/50">
          <a href="https://tappass.se" className="hover:text-[var(--lime)]">
            {COPY[lang].footer}
          </a>
        </p>
      </main>
    </div>
  );
}

// ── Stämplarna ──────────────────────────────────────────────────────────
const COOKIE9 =
  "M50.0 0.5L52.8 1.3L55.5 3.3L57.7 6.2L59.7 9.1L61.5 11.5L63.5 12.9L65.9 13.1L68.8 12.5L72.3 11.5L75.8 10.7L79.2 10.8L81.8 12.1L83.5 14.5L84.2 17.7L84.1 21.4L83.7 24.9L83.6 27.9L84.2 30.2L85.9 32.0L88.6 33.4L91.8 34.8L95.0 36.5L97.5 38.7L98.7 41.4L98.5 44.3L96.9 47.3L94.5 50.0L91.9 52.4L89.9 54.7L88.9 56.9L89.1 59.3L90.2 62.0L91.8 65.2L93.2 68.6L93.6 71.9L92.9 74.7L90.8 76.8L87.7 78.1L84.1 78.6L80.5 78.8L77.6 79.2L75.4 80.3L74.0 82.2L73.1 85.1L72.3 88.5L71.1 92.0L69.3 94.8L66.9 96.5L64.0 96.8L60.8 95.7L57.7 93.8L54.9 91.7L52.3 90.1L50.0 89.5L47.7 90.1L45.1 91.7L42.3 93.8L39.2 95.7L36.0 96.8L33.1 96.5L30.7 94.8L28.9 92.0L27.7 88.5L26.9 85.1L26.0 82.2L24.6 80.3L22.4 79.2L19.5 78.8L15.9 78.6L12.3 78.1L9.2 76.8L7.1 74.8L6.4 71.9L6.8 68.6L8.2 65.2L9.8 62.0L10.9 59.3L11.1 56.9L10.1 54.7L8.1 52.4L5.5 50.0L3.1 47.3L1.5 44.3L1.3 41.4L2.5 38.7L5.0 36.5L8.2 34.8L11.4 33.4L14.1 32.0L15.8 30.2L16.4 27.9L16.3 24.9L15.9 21.4L15.8 17.7L16.5 14.5L18.2 12.1L20.8 10.8L24.2 10.7L27.7 11.5L31.2 12.5L34.1 13.1L36.5 12.9L38.5 11.5L40.3 9.1L42.3 6.2L44.5 3.3L47.2 1.3Z";

function StampGrid({ card, fresh }: { card: WebCard; fresh: number }) {
  const t = tone(card.ink);
  const needed = Math.max(1, card.needed);
  const filled = Math.min(card.stamps, needed);
  const cols = needed <= 6 ? needed : Math.ceil(needed / 2);
  const tiers = new Set((card.tiers || []).map((x) => x.at));
  return (
    <div
      className="mt-5 grid gap-2"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: needed }, (_, i) => {
        const on = i < filled;
        const isNew = on && i >= filled - fresh;
        const gift = !on && (tiers.has(i + 1) || i + 1 === needed);
        return (
          <div
            key={i}
            className="relative mx-auto aspect-square w-full max-w-[52px]"
            style={
              isNew
                ? {
                    animation: `tpw-pop 520ms cubic-bezier(.2,1.4,.4,1) ${(i - (filled - fresh)) * 140 + 150}ms both`,
                  }
                : undefined
            }
          >
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path d={COOKIE9} fill={on ? t.primary : t.deco} />
            </svg>
            {on ? (
              <Check
                className="absolute inset-0 m-auto h-1/2 w-1/2"
                color="#FFFFFF"
                strokeWidth={3}
                aria-hidden="true"
              />
            ) : gift ? (
              <Gift
                className="absolute inset-0 m-auto h-[42%] w-[42%]"
                color={t.primary}
                strokeWidth={2.25}
                aria-hidden="true"
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function CardFace({ card, copy, fresh = 0 }: { card: WebCard; copy: Copy; fresh?: number }) {
  const t = tone(card.ink);
  const nxt = nextReward(card);
  const meta = card.stores && card.stores.length > 1 ? copy.stores(card.stores.length) : card.area;
  const bonus = card.bonusUntil && new Date(card.bonusUntil).getTime() > Date.now();
  const collecting = !card.pending && card.stamps < card.needed;
  const min = minOrder(card.minOrder);
  return (
    <section
      className="rounded-[28px] p-5 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.6)]"
      style={{ background: t.container, color: t.onContainer }}
      aria-label={card.name}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-2xl font-semibold leading-tight">{card.name}</h2>
          {meta ? (
            <p className="truncate text-sm" style={{ color: t.muted }}>
              {meta}
            </p>
          ) : null}
        </div>
        <p className="shrink-0 text-lg font-semibold" style={{ color: t.primary }}>
          {Math.min(card.stamps, card.needed)}
          <span className="text-sm font-medium" style={{ color: t.muted }}>
            {" "}
            {copy.of} {card.needed}
          </span>
        </p>
      </div>
      <StampGrid card={card} fresh={fresh} />
      {bonus ? (
        <p
          className="mt-4 flex items-center gap-2 text-sm font-semibold"
          style={{ color: t.primary }}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" /> {copy.bonus}
        </p>
      ) : null}
      {!card.pending && nxt && card.stamps < card.needed ? (
        <p className="mt-4 text-sm" style={{ color: t.muted }}>
          {copy.next(nxt)}
        </p>
      ) : null}
      {collecting && min ? (
        <p className="mt-2 flex items-center gap-2 text-sm" style={{ color: t.muted }}>
          <ReceiptText className="h-4 w-4 shrink-0" aria-hidden="true" />
          {copy.minOrder(formatKr(min))}
        </p>
      ) : null}
    </section>
  );
}

// ── Händelsen (stämpel, väntetid, fel) ─────────────────────────────────────
function EventBanner({
  result,
  card,
  copy,
}: {
  result: TapResult | null | undefined;
  card: WebCard | null;
  copy: Copy;
}) {
  if (!result) return null;
  let icon: ReactNode = <Clock className="h-5 w-5" aria-hidden="true" />;
  let title = "";
  let sub = "";
  if (result.ok) {
    const n = result.stamps_added === 2 ? 2 : 1;
    return (
      <div className="mb-5 flex items-center gap-4" role="status" aria-live="polite">
        <div
          className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[var(--lime)] text-xl font-semibold text-[var(--primary-foreground)]"
          style={{ animation: "tpw-pop 520ms cubic-bezier(.2,1.4,.4,1) both" }}
        >
          +{n}
        </div>
        <div>
          <p className="text-xl font-semibold leading-tight">{copy.stamped(n)}</p>
          <p className="text-sm text-[var(--canvas)]/70">
            {copy.stampedAt(result.place?.name || card?.name || "")}
            {result.quiet_applied
              ? ` · ${copy.quiet}`
              : result.bonus_applied
                ? ` · ${copy.double}`
                : ""}
          </p>
        </div>
      </div>
    );
  }
  switch (result.error) {
    case "web_daily":
      title = copy.daily;
      sub = copy.dailySub;
      break;
    case "cooldown":
      title = copy.cooldown;
      sub = copy.cooldownSub(
        copy.soon(result.retry_after_seconds ?? 0, result.retry_after_minutes ?? 0),
      );
      break;
    case "pending_reward":
      icon = <Gift className="h-5 w-5" aria-hidden="true" />;
      title = copy.pending;
      sub = copy.pendingSub;
      break;
    default:
      return null;
  }
  return <InfoBox icon={icon} title={title} sub={sub} />;
}

function InfoBox({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <div
      className="mb-5 flex items-start gap-3 rounded-2xl border border-white/10 bg-[var(--espresso-mid)] p-4"
      role="status"
      aria-live="polite"
    >
      <span className="mt-0.5 text-[var(--lime)]">{icon}</span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-[var(--canvas)]/70">{sub}</p>
      </div>
    </div>
  );
}

function ErrorView({
  result,
  copy,
  onRetry,
}: {
  result: TapResult | null;
  copy: Copy;
  onRetry?: () => void;
}) {
  const e = result?.error;
  const [title, sub] =
    e === "unknown_tag"
      ? [copy.unknown, copy.unknownSub]
      : e === "inactive_cafe"
        ? [copy.inactive, ""]
        : e === "sdm_required"
          ? [copy.sdmRequired, copy.sdmRequiredSub]
          : e === "sdm_invalid"
            ? [copy.sdmInvalid, copy.unknownSub]
            : [copy.network, copy.networkSub];
  return (
    <div className="flex flex-1 flex-col justify-center" role="alert">
      <h1 className="text-4xl font-semibold leading-tight">{title}</h1>
      {sub ? <p className="mt-4 text-lg text-[var(--canvas)]/75">{sub}</p> : null}
      {onRetry && (e === "network" || e === "sdm_invalid" || !e) ? (
        <button type="button" onClick={onRetry} className={PRIMARY + " mt-8"}>
          {copy.retry}
        </button>
      ) : null}
    </div>
  );
}

const lowerFirst = (s: string) =>
  /^[A-ZÅÄÖ][a-zåäö]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;

const PRIMARY =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--lime)] px-5 py-3 text-center font-semibold text-[var(--primary-foreground)] transition hover:bg-[var(--lime-glow)] disabled:opacity-60";
const DARK =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--espresso)] px-5 py-3 text-center font-semibold text-[var(--canvas)] transition hover:opacity-90 disabled:opacity-60";
const LINK = "text-sm font-medium underline decoration-current/40 underline-offset-4";

// ── Belöningen ──────────────────────────────────────────────────────────
function RewardPanel(props: {
  card: WebCard;
  copy: Copy;
  canTap: boolean;
  busy: boolean;
  error: string | null;
  onRedeem: (o: RewardOption) => void;
  onCode: (o: RewardOption) => void;
  onCancelSaved: () => void;
  onDismiss?: () => void;
  dismissLabel?: string;
}) {
  const { card, copy } = props;
  const options = readyOptions(card);
  const best = options.length ? options[options.length - 1].at : 0;
  const keys = options.map((o) => o.at).join(",");
  const [pick, setPick] = useState(best);
  useEffect(() => {
    setPick(best);
  }, [keys, best]);
  if (!options.length) return null;
  const chosen = options.find((o) => o.at === pick) ?? options[options.length - 1];
  const smallerSaved = card.pending && card.pendingTier != null && card.pendingTier < card.needed;
  return (
    <section
      className="mt-4 rounded-[24px] bg-[var(--lime)] p-5 text-[var(--primary-foreground)]"
      aria-live="polite"
    >
      <p className="label-eyebrow">{card.pending ? copy.saved : copy.ready}</p>
      {options.length > 1 ? (
        <fieldset className="mt-3">
          <legend className="sr-only">{copy.choose}</legend>
          <div className="grid gap-2">
            {options.map((o) => (
              <label
                key={o.at}
                className="flex cursor-pointer items-center gap-3 rounded-xl bg-white/45 px-4 py-3"
              >
                <input
                  type="radio"
                  name="reward"
                  className="h-4 w-4 accent-[var(--espresso)]"
                  checked={o.at === pick}
                  onChange={() => setPick(o.at)}
                />
                <span className="text-base font-semibold leading-tight">{o.title}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <h2 className="mt-2 text-3xl font-semibold leading-tight">{chosen.title}</h2>
      )}
      {props.error ? (
        <p className="mt-3 text-sm font-semibold" role="alert">
          {props.error}
        </p>
      ) : null}
      <div className="mt-5 grid gap-3">
        {props.canTap ? (
          <button
            type="button"
            className={DARK}
            disabled={props.busy}
            onClick={() => props.onRedeem(chosen)}
          >
            {props.busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
            {copy.redeemNow}
          </button>
        ) : (
          <p className="text-sm font-medium">{copy.tapToRedeem}</p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <button
            type="button"
            className={LINK}
            disabled={props.busy}
            onClick={() => props.onCode(chosen)}
          >
            {copy.showCode}
          </button>
          {smallerSaved ? (
            <button
              type="button"
              className={LINK}
              disabled={props.busy}
              onClick={props.onCancelSaved}
            >
              {copy.cancelSaved}
            </button>
          ) : props.onDismiss ? (
            <button type="button" className={LINK} onClick={props.onDismiss}>
              {props.dismissLabel ?? copy.notNow}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function ConfirmSheet({
  option,
  copy,
  busy,
  onConfirm,
  onClose,
}: {
  option: RewardOption;
  copy: Copy;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tpw-confirm"
    >
      <div
        className="w-full max-w-md rounded-[28px] bg-[var(--canvas)] p-6 text-[var(--espresso)]"
        style={{ animation: "tpw-up 260ms ease-out both" }}
      >
        <h2 id="tpw-confirm" className="text-2xl font-semibold leading-tight">
          {copy.confirmTitle(lowerFirst(option.text))}
        </h2>
        <p className="mt-3 text-base text-[var(--espresso-soft)]">{copy.confirmBody}</p>
        <div className="mt-6 grid gap-3">
          <button type="button" className={PRIMARY} disabled={busy} onClick={onConfirm} autoFocus>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
            {copy.confirm}
          </button>
          <button
            type="button"
            className="min-h-12 rounded-xl font-semibold"
            disabled={busy}
            onClick={onClose}
          >
            {copy.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}

// Inlöst: tydligt, levande (klockan tickar och ringarna rör sig) så att personalen ser att
// det hände nu och inte är en skärmbild.
function RedeemedView({
  copy,
  title,
  place,
  at,
  carry,
  already,
  onDone,
}: {
  copy: Copy;
  title: string;
  place: string;
  at: Date;
  carry: number;
  already: boolean;
  onDone: () => void;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = window.setInterval(() => setNow(new Date()), 1000);
    const close = window.setTimeout(onDone, 5 * 60 * 1000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(close);
    };
  }, [onDone]);
  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[var(--lime)] text-[var(--primary-foreground)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tpw-done"
    >
      <div className="flex min-h-full flex-col items-center justify-center overflow-hidden px-6 py-10 text-center">
        <div className="relative grid h-36 w-36 shrink-0 place-items-center">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute inset-0 rounded-full border-4 border-[var(--espresso)]/30"
              style={{ animation: `tpw-ring 2.4s ease-out ${i * 0.8}s infinite` }}
            />
          ))}
          <span
            className="grid h-28 w-28 place-items-center rounded-full bg-[var(--espresso)]"
            style={{ animation: "tpw-pop 600ms cubic-bezier(.2,1.4,.4,1) both" }}
          >
            <Check className="h-14 w-14" color="#CBEB57" strokeWidth={3} aria-hidden="true" />
          </span>
        </div>
        <h1 id="tpw-done" className="mt-8 text-5xl font-semibold leading-none">
          {already ? copy.already : copy.redeemed}
        </h1>
        <p className="mt-4 text-2xl font-semibold leading-tight">{title}</p>
        <p className="mt-1 text-lg">
          {place} · {copy.redeemedAt(clockText(at))}
        </p>
        <p
          className="mt-6 rounded-full bg-[var(--espresso)] px-5 py-2 font-mono text-lg text-[var(--lime)]"
          aria-live="off"
        >
          {copy.now} {clockText(now, true)}
        </p>
        <p className="mt-6 text-base font-medium">{already ? copy.alreadySub : copy.showStaff}</p>
        {!already && carry > 0 ? <p className="mt-1 text-sm">{copy.carry(carry)}</p> : null}
        <button
          type="button"
          onClick={onDone}
          className="mt-10 min-h-12 w-full max-w-xs rounded-xl bg-[var(--espresso)] px-5 font-semibold text-[var(--canvas)]"
        >
          {copy.done}
        </button>
      </div>
    </div>
  );
}

function CodeView({
  copy,
  code,
  title,
  smaller,
  busy,
  onBack,
  onCancelSaved,
}: {
  copy: Copy;
  code: string;
  title: string;
  smaller: boolean;
  busy: boolean;
  onBack: () => void;
  onCancelSaved: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 overflow-y-auto bg-[var(--canvas)] text-[var(--espresso)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tpw-code"
    >
      <div className="flex min-h-full flex-col items-center justify-center px-6 py-10 text-center">
        <p id="tpw-code" className="label-eyebrow text-[var(--espresso-soft)]">
          {copy.codeTitle}
        </p>
        <p className="mt-4 font-mono text-6xl font-bold tracking-wider">{formatCode(code)}</p>
        <p className="mt-4 text-xl font-semibold">{title}</p>
        <p className="mt-4 max-w-xs text-base text-[var(--espresso-soft)]">{copy.codeBody}</p>
        <p className="mt-6 flex items-center gap-2 text-sm text-[var(--espresso-soft)]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {copy.waiting}
        </p>
        <div className="mt-10 grid w-full max-w-xs gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-12 rounded-xl bg-[var(--espresso)] px-5 font-semibold text-[var(--canvas)]"
          >
            {copy.back}
          </button>
          {smaller ? (
            <button
              type="button"
              onClick={onCancelSaved}
              disabled={busy}
              className="min-h-12 rounded-xl font-semibold"
            >
              {copy.cancelSaved}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// Kör en gång när auto blir sant (kunden valde Wallet redan på startsidan, eller kortet finns där)
function useAuto(auto: boolean, delay: () => number, run: () => Promise<void>) {
  const done = useRef(false);
  const latest = useRef({ delay, run });
  latest.current = { delay, run };
  useEffect(() => {
    if (!auto || done.current) return;
    const t = window.setTimeout(() => {
      done.current = true;
      void latest.current.run();
    }, latest.current.delay());
    return () => window.clearTimeout(t);
  }, [auto]);
}

const GoogleWalletImage = ({ lang, copy }: { lang: Lang; copy: Copy }) => (
  <img
    src={lang === "en" ? googleWalletEn : googleWalletSv}
    alt={copy.walletAlt}
    className="mx-auto h-12 w-auto"
  />
);
const GOOGLE_BUTTON =
  "block w-full rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] disabled:opacity-60";
// Apples officiella märke (Add to Apple Wallet badge guidelines): bilden får inte ritas om,
// tonas ner, animeras eller få effekter. Därför ändras den inte medan kortet hämtas.
const AppleWalletImage = ({ lang, copy }: { lang: Lang; copy: Copy }) => (
  <img
    src={lang === "en" ? appleWalletEn : appleWalletSv}
    alt={copy.appleAlt}
    className="h-12 w-auto"
  />
);
const APPLE_BUTTON =
  "mx-auto block w-fit rounded-xl p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]";
// Varumärkesraden som Apple kräver. Den ska stå på engelska.
const AppleCredit = () => (
  <p lang="en" className="mt-4 text-center text-xs leading-relaxed text-[var(--canvas)]/55">
    Apple and Apple Wallet are trademarks of Apple Inc., registered in the U.S. and other countries.
  </p>
);

// Kunden är i en annan apps webbläsare: kopiera länken och öppna den i Safari eller Chrome
function CopyLink({
  copy,
  browser,
  getLink,
}: {
  copy: Copy;
  browser: string;
  getLink: () => Promise<string | null>;
}) {
  const [phase, setPhase] = useState<"idle" | "busy" | "copied" | "manual" | "failed">("idle");
  const [link, setLink] = useState("");
  const onCopy = async () => {
    setPhase("busy");
    const pending = getLink();
    try {
      // Safari kräver att kopieringen börjar i själva trycket, så länken skickas med som ett löfte
      const blob = pending.then((l) => {
        if (!l) throw new Error("no_link");
        return new Blob([l], { type: "text/plain" });
      });
      blob.catch(() => undefined); // felet visas nedan
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
      setPhase("copied");
      return;
    } catch {
      /* nästa försök */
    }
    const l = await pending.catch(() => null);
    if (!l) {
      setPhase("failed");
      return;
    }
    try {
      await navigator.clipboard.writeText(l);
      setPhase("copied");
    } catch {
      setLink(l);
      setPhase("manual");
    }
  };
  return (
    <div className="mt-5">
      <button type="button" className={PRIMARY} disabled={phase === "busy"} onClick={onCopy}>
        {phase === "copied" ? (
          <Check className="h-5 w-5" aria-hidden="true" />
        ) : (
          <CopyIcon className="h-5 w-5" aria-hidden="true" />
        )}
        {copy.copyLink}
      </button>
      <p className="mt-2 min-h-5 text-center text-sm text-[var(--canvas)]/75" aria-live="polite">
        {phase === "copied"
          ? copy.copied(browser)
          : phase === "manual"
            ? copy.copyManual
            : phase === "failed"
              ? copy.copyFailed
              : ""}
      </p>
      {phase === "manual" ? (
        <p className="mt-2 select-all break-all rounded-xl border border-white/15 p-3 text-sm">
          {link}
        </p>
      ) : null}
    </div>
  );
}

// Kortet finns redan i telefonens Wallet?
//   none      kunden har inget Wallet-kort här
//   checking  servern uppdaterar kortet och svarar strax
//   saved     det finns i telefonen (synced: med samma antal som sidan)
type WalletStatus =
  { is: "none" } | { is: "checking" } | { is: "saved"; synced: boolean; url: string | null };

function useWalletStatus(api: WebApi, slug: string, kind: WalletKind | null): WalletStatus {
  const [answer, setAnswer] = useState<InWallet | null>(null);
  const [visit, setVisit] = useState(0);
  // Kunden kan ha sparat kortet och kommit tillbaka till sidan
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState === "visible") setVisit((n) => n + 1);
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, []);
  useEffect(() => {
    if (!kind) return;
    let active = true;
    void api
      .wallet(slug, kind)
      .catch((): InWallet => ({ ok: false, saved: false, synced: false }))
      .then((r) => {
        // Tappad uppkoppling när kunden kommer tillbaka: behåll det som visas
        if (active) setAnswer((old) => (!r.ok && old ? old : r));
      });
    return () => {
      active = false;
    };
  }, [api, slug, kind, visit]);
  if (!kind) return { is: "none" };
  if (!answer) return { is: "checking" };
  return answer.saved
    ? { is: "saved", synced: answer.synced, url: answer.url ?? null }
    : { is: "none" };
}

// Kortet finns redan i Google Wallet: sidan är bara en kvittens. Wallet öppnas av sig självt (auto) när
// kortet där visar rätt antal. Säger telefonen nej finns knappen.
function GoogleWalletOpen({
  copy,
  url,
  synced,
  auto,
  openAt,
}: {
  copy: Copy;
  url: string | null;
  synced: boolean;
  auto: boolean;
  openAt: number;
}) {
  const [opened, setOpened] = useState(false);
  const delay = () => Math.max(300, openAt - Date.now()); // stämpeln ska hinna synas
  useAuto(auto, delay, async () => {
    const late = Date.now() > openAt + 8000; // kom svaret först när kunden var tillbaka på sidan?
    if (url && !late && document.visibilityState === "visible") {
      window.location.href = intentUrl(url);
      await new Promise((done) => window.setTimeout(done, 2500));
    }
    setOpened(true);
  });
  return (
    <div className="mt-6">
      {url ? (
        <a href={url} className={PRIMARY}>
          {copy.openGoogle}
        </a>
      ) : null}
      <p className="mt-2 text-center text-sm text-[var(--canvas)]/65" aria-live="polite">
        {auto && !opened ? copy.openingGoogle : synced ? copy.googleUpdated : copy.googleSoon}
      </p>
    </div>
  );
}

function GoogleWalletButton({
  lang,
  copy,
  auto,
  onAdd,
}: {
  lang: Lang;
  copy: Copy;
  auto: boolean;
  onAdd: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(auto);
  const [failed, setFailed] = useState(false);
  const add = async () => {
    setBusy(true);
    setFailed(false);
    const ok = await onAdd();
    if (!ok) {
      setFailed(true);
      setBusy(false);
    }
  };
  // Stämpeln hinner synas innan Google öppnas
  useAuto(auto, () => 900, add);
  // Tillbaka från Google: sidan ligger kvar, eller kommer ur webbläsarens minne, med knappen låst
  useEffect(() => {
    const unlock = () => {
      if (document.visibilityState === "visible") setBusy(false);
    };
    window.addEventListener("pageshow", unlock);
    document.addEventListener("visibilitychange", unlock);
    return () => {
      window.removeEventListener("pageshow", unlock);
      document.removeEventListener("visibilitychange", unlock);
    };
  }, []);
  return (
    <div className="mt-6">
      <button
        type="button"
        disabled={busy}
        aria-label={copy.walletAlt}
        className={GOOGLE_BUTTON}
        onClick={() => void add()}
      >
        <GoogleWalletImage lang={lang} copy={copy} />
      </button>
      <p
        className="mt-2 text-center text-sm text-[var(--canvas)]/65"
        role={failed ? "alert" : undefined}
      >
        {failed ? copy.walletFailed : busy ? copy.openingGoogle : copy.walletAdd}
      </p>
    </div>
  );
}

function AppleWalletButton({
  lang,
  copy,
  auto,
  onAdd,
}: {
  lang: Lang;
  copy: Copy;
  auto: boolean;
  onAdd: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(auto);
  const [failed, setFailed] = useState(false);
  const add = async () => {
    setBusy(true);
    setFailed(false);
    const ok = await onAdd();
    if (!ok) setFailed(true);
    // iPhonen visar kortet ovanpå sidan, så knappen ska gå att trycka på igen
    setBusy(false);
  };
  // Direkt: Safari öppnar kortet utan fråga så länge trycket är färskt
  useAuto(auto, () => 0, add);
  return (
    <div className="mt-6">
      <button
        type="button"
        disabled={busy}
        aria-label={copy.appleAlt}
        className={APPLE_BUTTON}
        onClick={() => void add()}
      >
        <AppleWalletImage lang={lang} copy={copy} />
      </button>
      <p
        className="mt-2 text-center text-sm text-[var(--canvas)]/65"
        role={failed ? "alert" : undefined}
      >
        {failed ? copy.appleFailed : busy ? copy.openingApple : copy.walletAdd}
      </p>
      <AppleCredit />
    </div>
  );
}

function Keyframes() {
  return (
    <style>{`
      @keyframes tpw-pop { 0% { transform: scale(.2); opacity: 0 } 60% { transform: scale(1.12); opacity: 1 } 100% { transform: scale(1) } }
      @keyframes tpw-ring { 0% { transform: scale(.75); opacity: .9 } 100% { transform: scale(2.1); opacity: 0 } }
      @keyframes tpw-up { 0% { transform: translateY(24px); opacity: 0 } 100% { transform: none; opacity: 1 } }
    `}</style>
  );
}

// ── Kortet med belöning, Wallet och appen ─────────────────────────────────
const READ_MS = 2200; // extra tid innan Google Wallet öppnas när det finns något att läsa eller lösa in
type Done = { title: string; place: string; at: Date; carry: number; already: boolean };

function CardScreen(props: {
  api: WebApi;
  lang: Lang;
  platform: Platform;
  state: WebState;
  setState: (s: WebState) => void;
  token: string | null; // läst stämpel: krävs för att lösa in med "Lös in nu"
  event?: TapResult | null;
  fresh?: number;
  walletTest: boolean;
  inApp: boolean;
  autoWallet?: boolean; // kunden valde Wallet på startsidan
  autoOpen?: boolean; // sidan öppnades nyss av stämpeln: Google Wallet får öppnas av sig självt
}) {
  const { api, state, setState, token, walletTest } = props;
  const copy = COPY[props.lang];
  const card = state.card as WebCard;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<RewardOption | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [code, setCode] = useState<{ code: string; title: string; smaller: boolean } | null>(null);
  const [hidden, setHidden] = useState(false);
  const [made, setMade] = useState(false); // Wallet-kortet skapades på den här sidan
  const [shownAt] = useState(() => Date.now());
  const cancelling = useRef(false);

  const errorText = (r: TapResult | null | undefined) =>
    r?.error === "wrong_tag"
      ? copy.wrongTag(r.expected)
      : r?.error === "choose_reward"
        ? copy.chooseFirst
        : copy.redeemFailed;

  const redeem = async (o: RewardOption) => {
    setBusy(true);
    setError(null);
    const s = await api
      .redeem(card.slug, token as string, card.pending || o.full ? null : o.at)
      .catch(() => NETWORK);
    setBusy(false);
    setConfirm(null);
    if (s.result?.ok) {
      if (s.card) setState(s);
      setDone({
        title: s.result.reward || o.title,
        place: card.name,
        at: new Date(),
        carry: s.result.carry_over ?? carryAfter(card.stamps, o.at),
        already: !!s.result.already,
      });
    } else {
      if (s.card) setState(s);
      setError(errorText(s.result));
    }
  };

  const showCode = async (o: RewardOption) => {
    setBusy(true);
    setError(null);
    const s = await api.save(card.slug, card.pending || o.full ? null : o.at).catch(() => NETWORK);
    setBusy(false);
    if (s.result?.ok && s.result.code) {
      if (s.card) setState(s);
      const saved = s.card ?? card;
      setCode({
        code: s.result.code,
        title: s.result.reward || o.title,
        smaller: saved.pendingTier != null && saved.pendingTier < saved.needed,
      });
    } else {
      setError(errorText(s.result));
    }
  };

  const cancelSaved = async () => {
    cancelling.current = true;
    setBusy(true);
    const s = await api.cancel(card.slug).catch(() => NETWORK);
    setBusy(false);
    if (s.card) setState(s);
    setCode(null);
    cancelling.current = false;
  };

  // Medan koden visas: personalen löser in i panelen → kortet har ingen sparad belöning längre
  useEffect(() => {
    if (!code) return;
    let stop = false;
    const started = Date.now();
    const poll = async () => {
      if (stop || Date.now() - started > 15 * 60 * 1000) return;
      const s = await api.card(card.slug).catch(() => null);
      if (stop) return;
      if (s && s.ok !== false && s.card && !s.card.pending && !cancelling.current) {
        setState(s);
        setDone({
          title: code.title,
          place: card.name,
          at: new Date(),
          carry: s.card.stamps,
          already: false,
        });
        setCode(null);
        return;
      }
      window.setTimeout(poll, 2000);
    };
    const first = window.setTimeout(poll, 2000);
    return () => {
      stop = true;
      window.clearTimeout(first);
    };
  }, [code, api, card.slug, card.name, setState]);

  const onAddWallet = useCallback(async () => {
    const r = await api
      .google(card.slug)
      .catch(() => ({ ok: false }) as { ok: boolean; saveUrl?: string });
    if (r.ok && r.saveUrl) {
      window.location.href = r.saveUrl;
      setMade(true);
      return true;
    }
    return false;
  }, [api, card.slug]);

  const onAddApple = useCallback(async () => {
    const r = await api
      .apple(card.slug)
      .catch(() => ({ ok: false }) as { ok: boolean; passUrl?: string });
    if (r.ok && r.passUrl) {
      window.location.href = r.passUrl;
      return true;
    }
    return false;
  }, [api, card.slug]);

  const getCardLink = useCallback(async () => {
    const r = await api
      .apple(card.slug)
      .catch(() => ({ ok: false }) as { ok: boolean; passUrl?: string });
    return r.ok && r.passUrl ? cardLink(r.passUrl, window.location.origin, walletTest) : null;
  }, [api, card.slug, walletTest]);

  const closeDone = useCallback(() => setDone(null), []);
  const crossed = props.event?.ok ? crossedReward(card, props.event.stamps_added ?? 1) : null;
  const showPanel = readyOptions(card).length > 0 && !hidden;
  const googleOn = props.platform !== "ios" && (!!state.live?.google || walletTest);
  const appleOn = props.platform === "ios" && (!!state.live?.apple || walletTest);
  // Avgörs när stämpeln tas. Efter en inlösen ska "Inlöst!" stå kvar, så att personalen ser den.
  const [auto] = useState(() => !!props.autoWallet && readyOptions(card).length === 0);
  // Finns kortet redan i Wallet ska sidan bara vara en kvittens på stämpeln
  const kind: WalletKind | null = googleOn ? "google" : appleOn ? "apple" : null;
  const has = kind !== null && !props.autoWallet && !!state.wallet?.[kind];
  const wallet = useWalletStatus(api, card.slug, has || made ? kind : null);
  const add = wallet.is === "none" || made;
  const openMs = state.live?.open || (walletTest ? 1800 : 0); // 0 = Wallet öppnas inte av sig självt
  // Wallet öppnas av sig självt när kunden inte har något kvar att göra på sidan. Den ligger kvar när en
  // belöning nåddes med den här stämpeln, när kunden blippade för att lösa in en och efter ett tryck på
  // belöningen. Väntar en äldre belöning, eller är dagens stämpel redan tagen, får kunden READ_MS till.
  const [waiting] = useState(() => readyOptions(card).length > 0);
  const [stay, setStay] = useState(() =>
    props.event?.ok
      ? !!crossed || card.pending || card.stamps >= card.needed
      : waiting || !["web_daily", "cooldown"].includes(props.event?.error ?? ""),
  );
  const [openAt, setOpenAt] = useState(
    () => shownAt + openMs + (waiting || !props.event?.ok ? READ_MS : 0),
  );
  const autoOpen =
    !!props.autoOpen && props.platform === "android" && !props.inApp && !stay && openMs > 0;

  return (
    <>
      <Keyframes />
      <EventBanner result={props.event} card={card} copy={copy} />
      <CardFace card={card} copy={copy} fresh={props.fresh ?? 0} />
      {showPanel ? (
        <div onPointerDownCapture={() => setStay(true)} onClickCapture={() => setStay(true)}>
          <RewardPanel
            card={card}
            copy={copy}
            canTap={!!token}
            busy={busy}
            error={error}
            onRedeem={(o) => setConfirm(o)}
            onCode={showCode}
            onCancelSaved={cancelSaved}
            onDismiss={() => {
              setHidden(true);
              setStay(false); // samlar vidare: klar med sidan
              setOpenAt(Date.now());
            }}
            dismissLabel={crossed && !crossed.full ? copy.keepCollecting : copy.notNow}
          />
        </div>
      ) : null}
      {wallet.is === "checking" && !made ? (
        <p
          className="mt-6 flex min-h-20 items-center justify-center gap-2 text-sm text-[var(--canvas)]/65"
          role="status"
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {googleOn ? copy.googleChecking : copy.appleChecking}
        </p>
      ) : null}
      {googleOn && wallet.is === "saved" ? (
        <GoogleWalletOpen
          copy={copy}
          url={wallet.url}
          synced={wallet.synced}
          auto={autoOpen && wallet.synced}
          openAt={openAt}
        />
      ) : googleOn && add ? (
        <GoogleWalletButton lang={props.lang} copy={copy} auto={auto} onAdd={onAddWallet} />
      ) : null}
      {appleOn && wallet.is === "saved" ? (
        <p className="mt-6 text-center text-sm text-[var(--canvas)]/65" role="status">
          {copy.appleAdded}
        </p>
      ) : null}
      {appleOn && add && wallet.is !== "saved" && !props.inApp ? (
        <AppleWalletButton lang={props.lang} copy={copy} auto={auto} onAdd={onAddApple} />
      ) : null}
      {appleOn && add && wallet.is !== "saved" && props.inApp ? (
        <div className="mt-6 text-center">
          <p className="text-sm leading-relaxed text-[var(--canvas)]/75">
            {copy.inAppCard("Safari", copy.appleName)}
          </p>
          <CopyLink copy={copy} browser="Safari" getLink={getCardLink} />
        </div>
      ) : null}
      {props.event && wallet.is !== "none" && !made ? null : (
        <div className="mt-8 border-t border-white/10 pt-6 text-center">
          {state.app ? (
            <p className="text-sm leading-relaxed text-[var(--canvas)]/65">{copy.inTheApp}</p>
          ) : (
            <>
              <p className="font-semibold">{copy.moveTitle}</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--canvas)]/65">
                {copy.moveBody}
              </p>
              <a
                href="/flytta"
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-white/15 px-5 py-3 font-semibold text-[var(--canvas)] transition hover:border-[var(--lime)]"
              >
                {copy.moveButton}
              </a>
            </>
          )}
        </div>
      )}
      {confirm ? (
        <ConfirmSheet
          option={confirm}
          copy={copy}
          busy={busy}
          onConfirm={() => redeem(confirm)}
          onClose={() => setConfirm(null)}
        />
      ) : null}
      {code ? (
        <CodeView
          copy={copy}
          code={code.code}
          title={code.title}
          smaller={code.smaller}
          busy={busy}
          onBack={() => setCode(null)}
          onCancelSaved={cancelSaved}
        />
      ) : null}
      {done ? <RedeemedView copy={copy} {...done} onDone={closeDone} /> : null}
    </>
  );
}

// ── tappass.se/t/<stämpel> ────────────────────────────────────────────────
export function TapFlow(props: {
  api: WebApi;
  token: string;
  lang: Lang;
  platform: Platform;
  cafeName: string | null;
  minKr?: number | null; // minsta ordervärde, visas innan kunden tar stämpeln
  appLinks: ReactNode;
  walletTest: boolean;
  inApp: boolean;
  onTapped?: (slug: string) => void; // stämpeln är tagen: adressen ska inte kunna stämpla igen
}) {
  const copy = COPY[props.lang];
  const { api, token, onTapped } = props;
  const [autoWallet, setAutoWallet] = useState(false);
  const [fresh] = useState(freshVisit);
  const [phase, setPhase] = useState<"loading" | "start" | "working" | "done" | "error">("loading");
  const [state, setState] = useState<WebState | null>(null);
  const [event, setEvent] = useState<TapResult | null>(null);
  const once = useRef(false);

  const run = useCallback(
    async (start: boolean) => {
      setPhase(start ? "working" : "loading");
      const s = await api.tap(token, start).catch(() => NETWORK);
      if (s.needsStart) {
        setPhase("start");
        return;
      }
      const r = s.result ?? (s.ok === false ? { ok: false, error: s.error } : null);
      if (!s.card) {
        setEvent(r);
        setPhase("error");
        return;
      }
      setEvent(r?.error === "replay" ? null : r);
      setState(s);
      setPhase("done");
      onTapped?.(s.card.slug);
    },
    [api, token, onTapped],
  );

  // Stämpla först när sidan syns (inte vid förhandsrendering eller i en dold flik)
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const doc = document as Document & { prerendering?: boolean };
    const go = () => {
      void run(false);
    };
    if (doc.prerendering) {
      document.addEventListener("prerenderingchange", go, { once: true });
      return;
    }
    if (document.visibilityState === "visible") {
      go();
      return;
    }
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisible);
      go();
    };
    document.addEventListener("visibilitychange", onVisible);
  }, [run]);

  if (phase === "loading" || phase === "working") {
    return (
      <div
        className="flex flex-1 flex-col items-center justify-center gap-4"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="h-10 w-10 animate-spin text-[var(--lime)]" aria-hidden="true" />
        {phase === "working" ? <p className="text-lg">{copy.working}</p> : null}
      </div>
    );
  }
  if (phase === "error")
    return <ErrorView result={event} copy={copy} onRetry={() => void run(true)} />;
  if (phase === "start") {
    const wallet = walletFor(props.platform, props.walletTest);
    const walletName = wallet === "apple" ? copy.appleName : "Google Wallet";
    const browser = props.platform === "ios" ? "Safari" : "Chrome";
    const moveOver = props.inApp && wallet !== null;
    const start = (save: boolean) => {
      setAutoWallet(save);
      void run(true);
    };
    return (
      <div className="flex flex-1 flex-col justify-center">
        <p className="label-eyebrow text-[var(--lime)]">TAPPASS</p>
        <h1 className="mt-4 text-5xl font-semibold leading-[1.04]">
          {moveOver ? copy.inAppTitle(browser) : copy.startTitle(props.cafeName)}
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-[var(--canvas)]/80">
          {moveOver
            ? copy.inAppStart(browser, walletName)
            : wallet === "apple"
              ? copy.startApple
              : wallet === "google"
                ? copy.startWallet
                : copy.startBody}
        </p>
        {props.minKr ? (
          <p className="mt-4 flex items-center gap-2 text-base text-[var(--canvas)]/80">
            <ReceiptText className="h-5 w-5 shrink-0 text-[var(--lime)]" aria-hidden="true" />
            {copy.minOrder(formatKr(props.minKr))}
          </p>
        ) : null}
        {moveOver ? (
          <CopyLink
            copy={copy}
            browser={browser}
            getLink={() => Promise.resolve(window.location.href)}
          />
        ) : wallet === "google" ? (
          <button
            type="button"
            aria-label={copy.walletAlt}
            className={GOOGLE_BUTTON + " mt-8"}
            onClick={() => start(true)}
          >
            <GoogleWalletImage lang={props.lang} copy={copy} />
          </button>
        ) : wallet === "apple" ? (
          <button
            type="button"
            aria-label={copy.appleAlt}
            className={APPLE_BUTTON + " mt-8"}
            onClick={() => start(true)}
          >
            <AppleWalletImage lang={props.lang} copy={copy} />
          </button>
        ) : (
          <button
            type="button"
            className={PRIMARY + " mt-8 glow-pulse"}
            onClick={() => start(false)}
          >
            {copy.startButton}
          </button>
        )}
        {wallet ? (
          <button
            type="button"
            className="mt-4 min-h-12 w-full rounded-xl px-5 py-3 font-semibold text-[var(--canvas)] underline decoration-[var(--lime)] underline-offset-4"
            onClick={() => start(false)}
          >
            {moveOver ? copy.stampHere : copy.justStamp}
          </button>
        ) : null}
        {wallet && !moveOver ? (
          <details className="mt-2 text-base text-[var(--canvas)]/80">
            <summary className="mx-auto w-fit cursor-pointer px-3 py-2 text-center text-sm font-medium underline decoration-white/30 underline-offset-4">
              {copy.haveCard(walletName)}
            </summary>
            <p className="mt-2 rounded-2xl border border-white/10 bg-[var(--espresso-mid)] p-4 leading-relaxed">
              {wallet === "apple" ? copy.haveCardApple : copy.haveCardGoogle}
            </p>
          </details>
        ) : null}
        <p className="mt-4 text-xs leading-relaxed text-[var(--canvas)]/55">
          {copy.cookie}{" "}
          <a
            href={props.lang === "en" ? "/privacy" : "/integritet"}
            className="underline underline-offset-2 hover:text-[var(--lime)]"
          >
            {copy.privacy}
          </a>
        </p>
        {wallet === "apple" && !moveOver ? <AppleCredit /> : null}
        <div className="my-8 flex items-center gap-3 text-xs uppercase tracking-[0.15em] text-[var(--canvas)]/40">
          <span className="h-px flex-1 bg-white/10" /> {copy.or}{" "}
          <span className="h-px flex-1 bg-white/10" />
        </div>
        {props.appLinks}
      </div>
    );
  }
  return state ? (
    <CardScreen
      api={props.api}
      lang={props.lang}
      platform={props.platform}
      state={state}
      setState={setState}
      token={props.token}
      event={event}
      fresh={event?.ok ? (event.stamps_added === 2 ? 2 : 1) : 0}
      walletTest={props.walletTest}
      inApp={props.inApp}
      autoWallet={autoWallet}
      autoOpen={fresh}
    />
  ) : null;
}

// ── tappass.se/kort/<ställe> (länken på Wallet-kortet) ─────────────────────
export function CardFlow(props: {
  api: WebApi;
  slug: string;
  lang: Lang;
  platform: Platform;
  walletTest: boolean;
  inApp: boolean;
}) {
  const copy = COPY[props.lang];
  const [state, setState] = useState<WebState | null>(null);
  const [failed, setFailed] = useState<TapResult | null>(null);
  const [note] = useState(takeCardNote); // nyss kopplat eller hopslaget (tappass.se/w/…)
  const load = useCallback(async () => {
    setFailed(null);
    const s = await props.api.card(props.slug).catch(() => NETWORK);
    if (s.card) setState(s);
    else setFailed({ ok: false, error: s.ok === true ? "no_card" : (s.error ?? "network") });
  }, [props.api, props.slug]);
  useEffect(() => {
    void load();
  }, [load]);

  if (failed?.error === "no_card" || failed?.error === "not_found") {
    return (
      <div className="flex flex-1 flex-col justify-center">
        <h1 className="text-4xl font-semibold leading-tight">{copy.noCard}</h1>
        <p className="mt-4 text-lg text-[var(--canvas)]/75">{copy.noCardSub}</p>
      </div>
    );
  }
  if (failed) return <ErrorView result={failed} copy={copy} onRetry={() => void load()} />;
  if (!state) {
    return (
      <div className="flex flex-1 items-center justify-center" role="status">
        <Loader2 className="h-10 w-10 animate-spin text-[var(--lime)]" aria-hidden="true" />
      </div>
    );
  }
  return (
    <>
      {note ? (
        <InfoBox
          icon={<Check className="h-5 w-5" aria-hidden="true" />}
          title={note === "merged" ? copy.merged : copy.linked}
          sub={note === "merged" ? copy.mergedSub : copy.linkedSub}
        />
      ) : null}
      <CardScreen
        api={props.api}
        lang={props.lang}
        platform={props.platform}
        state={state}
        setState={setState}
        token={null}
        walletTest={props.walletTest}
        inApp={props.inApp}
      />
    </>
  );
}

export function AppLinks(props: {
  lang: Lang;
  platform: Platform;
  storeUrl: string;
  openUrl: string | null;
}) {
  const copy = COPY[props.lang];
  return (
    <div className="grid gap-3 text-center">
      <p className="text-sm text-[var(--canvas)]/60">{copy.appHint}</p>
      <a
        href={props.storeUrl}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-white/15 px-5 py-3 font-semibold text-[var(--canvas)] transition hover:border-[var(--lime)]"
      >
        {copy.app}
      </a>
      {props.openUrl ? (
        <a
          href={props.openUrl}
          className="text-sm font-medium text-[var(--canvas)]/70 underline decoration-[var(--lime)] underline-offset-4 hover:text-[var(--canvas)]"
        >
          {copy.openApp}
        </a>
      ) : null}
    </div>
  );
}
