import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useRouter, useRouterState } from "@tanstack/react-router";
import wordmark from "../../assets/brand/tappass-wordmark.svg";
import { persistLang, useT, type Lang } from "../../lib/i18n";
import { LEGAL_PAGE_PAIRS } from "../../lib/legal-routes";

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [y, setY] = useState(0);
  const { t, lang, setLang } = useT();
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      // Räcker till höjden på OfferBar (--offer-h); efter det ändras inget mer.
      setY(Math.min(Math.max(window.scrollY, 0), 160));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
      style={{ top: `max(0px, calc(var(--offer-h, 0px) - ${y}px))` }}
      className={`fixed inset-x-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled
          ? "border-b border-[var(--lime-dark)]/30 bg-[var(--canvas)]/75 backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <a href="#top" className="group flex items-center" aria-label={t.nav.home}>
          <img
            src={wordmark}
            alt="TapPass"
            className="h-9 w-auto md:h-10"
            draggable={false}
          />
        </a>

        <nav className="hidden items-center gap-8 md:flex">
          {t.nav.links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="group relative text-sm text-[var(--espresso-mid)] transition hover:text-[var(--espresso)]"
            >
              {l.label}
              <span className="absolute -bottom-1 left-0 h-[2px] w-0 bg-[var(--lime-dark)] transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <LangSwitcher lang={lang} setLang={setLang} />
          <a
            href="#login"
            className="hidden text-sm text-[var(--espresso-mid)] hover:text-[var(--espresso)] sm:inline"
          >
            {t.nav.login}
          </a>
          <a
            href="#cta"
            className="group whitespace-nowrap rounded-xl bg-[var(--lime)] px-3 py-2 text-xs font-semibold text-[#222D08] shadow-[0_8px_24px_-8px_rgba(159,203,30,0.6)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-10px_rgba(159,203,30,0.8)] sm:px-4 sm:py-2.5 sm:text-sm"
          >
            {t.nav.orderKit}
          </a>
        </div>
      </div>
    </motion.header>
  );
}

function LangSwitcher({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const opts: { code: Lang; label: string }[] = [
    { code: "en", label: "EN" },
    { code: "sv", label: "SV" },
  ];
  const onPick = (code: Lang) => {
    persistLang(code);
    setLang(code);
    // If we're on a localized home route, swap the prefix so the URL is shareable.
    if (pathname === "/en" || pathname === "/sv" || pathname === "/") {
      router.navigate({ to: code === "sv" ? "/sv" : "/en", replace: true });
      return;
    }
    // Swap between paired legal-page routes when applicable.
    const pair = LEGAL_PAGE_PAIRS[pathname];
    if (pair) {
      const target = pair[code];
      if (target && target !== pathname) {
        router.navigate({ to: target as never, replace: true });
      }
    }
  };
  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center rounded-full border border-[var(--espresso)]/15 bg-[var(--paper)]/60 p-0.5 text-[11px] font-semibold tracking-wide"
    >
      {opts.map((o) => {
        const active = lang === o.code;
        return (
          <button
            key={o.code}
            type="button"
            onClick={() => onPick(o.code)}
            aria-pressed={active}
            aria-label={o.code === "en" ? "English" : "Svenska"}
            className={`rounded-full px-2.5 py-1 transition-colors ${
              active
                ? "bg-[var(--espresso)] text-[var(--lime)]"
                : "text-[var(--espresso-mid)] hover:text-[var(--espresso)]"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
