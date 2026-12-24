import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Loader2, Smartphone } from "lucide-react";
import { type Lang } from "./WebCard";
import type { MoveCard, MoveState, Platform } from "../../lib/webcard";

// tappass.se/flytta: kunden har samlat stämplar i webbläsaren (Google eller Apple Wallet) och vill
// ha dem i appen. Sidan får en engångskod från servern och öppnar appen med den. Appen visar vad
// som flyttas och kunden bekräftar där.
const SV = {
  title: "Flytta stämplarna till appen",
  body: "Sedan visar appen och kortet i Wallet samma stämplar.",
  of: (c: MoveCard) => `${c.stamps} av ${c.needed}`,
  saved: "sparad belöning",
  step1: "Hämta TapPass-appen om du inte har den. Kom sedan tillbaka till den här sidan.",
  step2: "Tryck på Flytta till appen och bekräfta i appen.",
  get: "Hämta TapPass-appen",
  move: "Flytta till appen",
  hint: "Händer inget? Då saknas appen i telefonen, eller så behöver den uppdateras.",
  doneTitle: "Stämplarna finns i appen",
  doneBody: "Appen, den här webbläsaren och kortet i Wallet visar nu samma stämplar.",
  open: "Öppna appen",
  noneTitle: "Vi hittar inga stämplar i den här webbläsaren",
  noneBody:
    "Öppna stämpelkortet i Google Wallet eller Apple Wallet och tryck på Öppna kortet. På iPhone finns länken bakom ··· på kortet. Tryck sedan på Flytta till appen.",
  phoneTitle: "Öppna sidan i telefonen",
  phoneBody:
    "Gå till tappass.se/flytta i telefonen där du har samlat stämplarna och där appen finns.",
  errorTitle: "Något gick fel",
  errorBody: "Kontrollera uppkopplingen och försök igen.",
  retry: "Försök igen",
};
const EN: typeof SV = {
  title: "Move your stamps to the app",
  body: "The app and the card in Wallet will then show the same stamps.",
  of: (c) => `${c.stamps} of ${c.needed}`,
  saved: "saved reward",
  step1: "Get the TapPass app if you don't have it. Then come back to this page.",
  step2: "Tap Move to the app and confirm in the app.",
  get: "Get the TapPass app",
  move: "Move to the app",
  hint: "Nothing happens? Then the app is missing on this phone, or it needs an update.",
  doneTitle: "Your stamps are in the app",
  doneBody: "The app, this browser and the card in Wallet now show the same stamps.",
  open: "Open the app",
  noneTitle: "We can't find any stamps in this browser",
  noneBody:
    "Open the stamp card in Google Wallet or Apple Wallet and tap Open the card. On iPhone the link is behind ··· on the card. Then tap Move to the app.",
  phoneTitle: "Open this page on your phone",
  phoneBody:
    "Go to tappass.se/flytta on the phone where you collected the stamps and have the app.",
  errorTitle: "Something went wrong",
  errorBody: "Check your connection and try again.",
  retry: "Try again",
};
const COPY: Record<Lang, typeof SV> = { sv: SV, en: EN };

const PRIMARY =
  "inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[var(--lime)] px-5 py-3 text-center text-lg font-semibold text-[var(--primary-foreground)] transition hover:bg-[var(--lime-glow)]";
const OUTLINE =
  "inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-white/15 px-5 py-3 text-center font-semibold text-[var(--canvas)] transition hover:border-[var(--lime)]";

export function MoveFlow(props: {
  start: () => Promise<MoveState>;
  lang: Lang;
  platform: Platform;
  storeUrl: string;
  openUrl: (code: string) => string;
}) {
  const { start, lang, platform } = props;
  const copy = COPY[lang];
  const [state, setState] = useState<MoveState | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    const s = await start().catch((): MoveState => ({ ok: false, error: "network" }));
    if (id !== seq.current) return;
    // Tappad uppkoppling när kunden kommer tillbaka från appen: behåll det som visas
    setState((old) => (s.error === "network" && old?.ok ? old : s));
  }, [start]);

  // Ny kod varje gång sidan visas igen: då syns också om flytten blev klar i appen
  useEffect(() => {
    if (platform === "other") return;
    void load();
    const onShow = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [load, platform]);

  const message = (title: string, body: string, button?: React.ReactNode) => (
    <div className="flex flex-1 flex-col justify-center">
      <h1 className="text-4xl font-semibold leading-tight">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-[var(--canvas)]/75">{body}</p>
      {button ? <div className="mt-8">{button}</div> : null}
    </div>
  );

  if (platform === "other") return message(copy.phoneTitle, copy.phoneBody);
  if (!state)
    return (
      <div className="flex flex-1 items-center justify-center" role="status">
        <Loader2 className="h-10 w-10 animate-spin text-[var(--lime)]" aria-hidden="true" />
      </div>
    );
  if (state.error === "already")
    return (
      <div className="flex flex-1 flex-col justify-center" role="status">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--lime)] text-[var(--espresso)]">
          <Check className="h-8 w-8" strokeWidth={3} aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-4xl font-semibold leading-tight">{copy.doneTitle}</h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--canvas)]/75">{copy.doneBody}</p>
        <a href="tappass://" className={PRIMARY + " mt-8"}>
          {copy.open}
        </a>
      </div>
    );
  if (state.error === "no_card") return message(copy.noneTitle, copy.noneBody);
  if (!state.ok || !state.code)
    return message(
      copy.errorTitle,
      copy.errorBody,
      <button type="button" className={PRIMARY} onClick={() => void load()}>
        {copy.retry}
      </button>,
    );

  return (
    <div className="flex flex-1 flex-col justify-center">
      <p className="label-eyebrow text-[var(--lime)]">TAPPASS</p>
      <h1 className="mt-4 text-4xl font-semibold leading-[1.08]">{copy.title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-[var(--canvas)]/80">{copy.body}</p>
      <ul className="mt-6 divide-y divide-white/10 rounded-2xl border border-white/15 px-4">
        {(state.cards ?? []).map((c) => (
          <li key={c.slug} className="flex items-baseline justify-between gap-4 py-3">
            <span className="font-semibold">{c.name}</span>
            <span className="shrink-0 text-right text-sm text-[var(--canvas)]/70">
              {copy.of(c)}
              {c.pending ? ` · ${copy.saved}` : ""}
            </span>
          </li>
        ))}
      </ul>
      <ol className="mt-6 grid gap-5">
        <li className="flex gap-3">
          <StepNumber n={1} />
          <div className="flex-1">
            <p className="leading-relaxed">{copy.step1}</p>
            <a href={props.storeUrl} className={OUTLINE + " mt-3"}>
              {copy.get}
            </a>
          </div>
        </li>
        <li className="flex gap-3">
          <StepNumber n={2} />
          <div className="flex-1">
            <p className="leading-relaxed">{copy.step2}</p>
            <a href={props.openUrl(state.code)} className={PRIMARY + " mt-3"}>
              <Smartphone className="h-5 w-5" aria-hidden="true" />
              {copy.move}
            </a>
            <p className="mt-2 text-sm leading-relaxed text-[var(--canvas)]/60">{copy.hint}</p>
          </div>
        </li>
      </ol>
    </div>
  );
}

const StepNumber = ({ n }: { n: number }) => (
  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-semibold">
    {n}
  </span>
);
