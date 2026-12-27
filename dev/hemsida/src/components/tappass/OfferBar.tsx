import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useT } from "../../lib/i18n";
import { timeLeft } from "../../lib/campaign";

/** Samma mjuka form som stämplarna i appen. */
function Cookie({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M50.0 0.5L52.8 1.3L55.5 3.3L57.7 6.2L59.7 9.1L61.5 11.5L63.5 12.9L65.9 13.1L68.8 12.5L72.3 11.5L75.8 10.7L79.2 10.8L81.8 12.1L83.5 14.5L84.2 17.7L84.1 21.4L83.7 24.9L83.6 27.9L84.2 30.2L85.9 32.0L88.6 33.4L91.8 34.8L95.0 36.5L97.5 38.7L98.7 41.4L98.5 44.3L96.9 47.3L94.5 50.0L91.9 52.4L89.9 54.7L88.9 56.9L89.1 59.3L90.2 62.0L91.8 65.2L93.2 68.6L93.6 71.9L92.9 74.7L90.8 76.8L87.7 78.1L84.1 78.6L80.5 78.8L77.6 79.2L75.4 80.3L74.0 82.2L73.1 85.1L72.3 88.5L71.1 92.0L69.3 94.8L66.9 96.5L64.0 96.8L60.8 95.7L57.7 93.8L54.9 91.7L52.3 90.1L50.0 89.5L47.7 90.1L45.1 91.7L42.3 93.8L39.2 95.7L36.0 96.8L33.1 96.5L30.7 94.8L28.9 92.0L27.7 88.5L26.9 85.1L26.0 82.2L24.6 80.3L22.4 79.2L19.5 78.8L15.9 78.6L12.3 78.1L9.2 76.8L7.1 74.8L6.4 71.9L6.8 68.6L8.2 65.2L9.8 62.0L10.9 59.3L11.1 56.9L10.1 54.7L8.1 52.4L5.5 50.0L3.1 47.3L1.5 44.3L1.3 41.4L2.5 38.7L5.0 36.5L8.2 34.8L11.4 33.4L14.1 32.0L15.8 30.2L16.4 27.9L16.3 24.9L15.9 21.4L15.8 17.7L16.5 14.5L18.2 12.1L20.8 10.8L24.2 10.7L27.7 11.5L31.2 12.5L34.1 13.1L36.5 12.9L38.5 11.5L40.3 9.1L42.3 6.2L44.5 3.3L47.2 1.3Z"
      />
    </svg>
  );
}

/**
 * Bandet längst upp på startsidan: rullande erbjudande och nedräkning.
 * Höjden finns i --offer-h (styles.css), och Nav lägger sig under bandet.
 */
export function OfferBar() {
  const { t } = useT();
  const o = t.offer;
  const [now, setNow] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const left = now === null ? null : timeLeft(now);
  const parts: [string, number | null, string][] = [
    ["d", left && left.days, left?.days === 1 ? o.day : o.days],
    ["h", left && left.hours, o.hours],
    ["m", left && left.minutes, o.minutes],
  ];

  const strip = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {[0, 1].flatMap((r) =>
        o.items.map((text, i) => (
          <li
            key={`${r}-${i}`}
            aria-hidden={r > 0 || undefined}
            className={`flex items-center whitespace-nowrap ${
              i === o.loud ? "font-display text-[26px] font-semibold tracking-tight md:text-[34px]" : "text-base font-semibold md:text-lg"
            }`}
          >
            {text}
            <Cookie className="offer-spin mx-5 h-4 w-4 text-[#B5502B] md:mx-7 md:h-5 md:w-5" />
          </li>
        )),
      )}
    </ul>
  );

  return (
    <section
      id="erbjudande"
      aria-label={o.label}
      className="offer-bar relative z-40 flex h-[var(--offer-h)] flex-col overflow-hidden bg-[var(--lime)] text-[#222D08] md:flex-row"
    >
      <p className="sr-only">{o.sr}</p>

      <a
        href="#cta"
        aria-hidden
        tabIndex={-1}
        data-paused={paused || undefined}
        className="offer-track relative flex h-12 min-w-0 items-center overflow-hidden pl-5 md:h-full md:flex-1"
      >
        <div className="offer-roll flex w-max items-center">
          {strip(false)}
          {strip(true)}
        </div>
      </a>

      <div className="relative flex flex-1 items-center justify-between gap-3 bg-[var(--espresso)] px-4 text-[var(--canvas)] md:flex-none md:justify-start md:gap-5 md:px-6">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? o.play : o.pause}
          className="hidden h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-white/70 transition hover:text-white min-[360px]:grid"
        >
          {paused ? <Play className="h-3.5 w-3.5" aria-hidden /> : <Pause className="h-3.5 w-3.5" aria-hidden />}
        </button>
        <span className="hidden text-sm font-medium text-white/80 lg:inline">{o.ends}</span>
        <div role="timer" aria-label={o.timer} className="flex items-start gap-1.5 md:gap-2">
          {parts.map(([k, n, unit], i) => (
            <div key={k} className="flex items-start gap-1.5 md:gap-2">
              {i > 0 && (
                <span aria-hidden className="offer-colon pt-0.5 text-xl font-bold leading-none text-[var(--lime)] md:text-2xl">
                  :
                </span>
              )}
              <span className="flex min-w-[34px] flex-col items-center md:min-w-[40px]">
                <span
                  key={n ?? "x"}
                  className="offer-flip block text-[22px] font-bold leading-none tabular-nums text-[var(--lime)] md:text-[26px]"
                >
                  {n === null ? "–" : String(n).padStart(2, "0")}
                </span>
                <span className="mt-1 text-[11px] leading-none text-white/70">{unit}</span>
              </span>
            </div>
          ))}
        </div>
        <a
          href="#cta"
          className="offer-cta shrink-0 whitespace-nowrap rounded-xl bg-[var(--lime)] px-3.5 py-2.5 text-[13px] font-semibold text-[#222D08] transition-transform hover:-translate-y-0.5 md:px-4 md:text-sm"
        >
          {o.cta}
        </a>
      </div>
    </section>
  );
}
