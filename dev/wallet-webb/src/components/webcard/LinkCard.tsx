import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { type Lang } from "./WebCard";
import type { LinkState, MoveCard } from "../../lib/webcard";

// tappass.se/w/<kort>: länken "Öppna kortet" på Wallet-kortet. Webbläsaren kopplas till kortet direkt. Har den
// egna stämplar (kakan har rensats och kunden har börjat om, eller appen är avinstallerad) väljer kunden om
// korten ska slås ihop. Frågan ställs alltid, eftersom länken kan komma från någon annan.
const SV = {
  title: "Slå ihop dina kort?",
  body: "Den här webbläsaren har egna stämplar som inte finns på kortet i Wallet:",
  of: (c: MoveCard) => `${c.stamps} av ${c.needed}`,
  saved: "sparad belöning",
  rule: "Slår du ihop dem hamnar allt på kortet i Wallet. Stämplar från samma dag hos samma ställe räknas en gång.",
  own: "Gör det bara om kortet i Wallet är ditt.",
  yes: "Slå ihop korten",
  no: "Visa bara kortet i Wallet",
  lose: "Då försvinner stämplarna ovan från den här webbläsaren.",
  failedTitle: "Länken fungerar inte längre",
  failedBody: "Håll telefonen mot TapPass-stämpeln i kassan för att öppna ditt kort.",
  networkTitle: "Något gick fel",
  networkBody: "Kontrollera uppkopplingen och försök igen.",
  retry: "Försök igen",
};
const EN: typeof SV = {
  title: "Combine your cards?",
  body: "This browser has stamps of its own that aren't on the card in Wallet:",
  of: (c) => `${c.stamps} of ${c.needed}`,
  saved: "saved reward",
  rule: "If you combine them, everything ends up on the card in Wallet. Stamps from the same day at the same place count once.",
  own: "Only do this if the card in Wallet is yours.",
  yes: "Combine the cards",
  no: "Just show the card in Wallet",
  lose: "The stamps above then disappear from this browser.",
  failedTitle: "This link no longer works",
  failedBody: "Hold your phone to the TapPass stamp at the counter to open your card.",
  networkTitle: "Something went wrong",
  networkBody: "Check your connection and try again.",
  retry: "Try again",
};
const COPY: Record<Lang, typeof SV> = { sv: SV, en: EN };

const PRIMARY =
  "inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[var(--lime)] px-5 py-3 text-center text-lg font-semibold text-[var(--primary-foreground)] transition hover:bg-[var(--lime-glow)] disabled:opacity-60";
const OUTLINE =
  "inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-white/15 px-5 py-3 text-center font-semibold text-[var(--canvas)] transition hover:border-[var(--lime)] disabled:opacity-60";

export function LinkFlow(props: {
  link: (merge: boolean | null) => Promise<LinkState>;
  lang: Lang;
  onDone: (state: LinkState & { slug: string }) => void;
}) {
  const { link, onDone } = props;
  const copy = COPY[props.lang];
  const [state, setState] = useState<LinkState | null>(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  const run = useCallback(
    async (merge: boolean | null) => {
      setBusy(true);
      const s = await link(merge).catch((): LinkState => ({ ok: false, error: "network" }));
      if (s.ok && s.slug) {
        onDone({ ...s, slug: s.slug });
        return;
      }
      setBusy(false);
      setState(s);
    },
    [link, onDone],
  );
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run(null);
  }, [run]);

  if (!state)
    return (
      <div className="flex flex-1 items-center justify-center" role="status">
        <Loader2 className="h-10 w-10 animate-spin text-[var(--lime)]" aria-hidden="true" />
      </div>
    );
  if (state.error !== "other_card") {
    const network = state.error === "network";
    return (
      <div className="flex flex-1 flex-col justify-center" role="alert">
        <h1 className="text-4xl font-semibold leading-tight">
          {network ? copy.networkTitle : copy.failedTitle}
        </h1>
        <p className="mt-4 text-lg text-[var(--canvas)]/75">
          {network ? copy.networkBody : copy.failedBody}
        </p>
        {network ? (
          <button
            type="button"
            className={PRIMARY + " mt-8"}
            disabled={busy}
            onClick={() => void run(null)}
          >
            {copy.retry}
          </button>
        ) : null}
      </div>
    );
  }
  return (
    <div className="flex flex-1 flex-col justify-center">
      <h1 className="text-4xl font-semibold leading-tight">{copy.title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-[var(--canvas)]/75">{copy.body}</p>
      <ul className="mt-5 grid gap-2">
        {(state.cards ?? []).map((c) => (
          <li
            key={c.slug}
            className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[var(--espresso-mid)] px-4 py-3"
          >
            <span className="font-semibold">{c.name}</span>
            <span className="shrink-0 text-sm text-[var(--canvas)]/70">
              {copy.of(c)}
              {c.pending ? ` · ${copy.saved}` : ""}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-base leading-relaxed text-[var(--canvas)]/75">
        {copy.rule} {copy.own}
      </p>
      <button
        type="button"
        className={PRIMARY + " mt-8"}
        disabled={busy}
        onClick={() => void run(true)}
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
        {copy.yes}
      </button>
      <button
        type="button"
        className={OUTLINE + " mt-3"}
        disabled={busy}
        onClick={() => void run(false)}
      >
        {copy.no}
      </button>
      <p className="mt-2 text-center text-sm text-[var(--canvas)]/65">{copy.lose}</p>
    </div>
  );
}
