import { motion } from "framer-motion";
import { PhoneDemo } from "./PhoneDemo";
import { HandDrawnUnderline } from "./effects";
import { useT } from "../../lib/i18n";
import { useCampaign } from "../../lib/campaign";

export function Hero() {
  const { t } = useT();
  const offer = useCampaign();
  const tags = offer ? [t.offer.heroTag, ...t.hero.tags.slice(1)] : t.hero.tags;
  return (
    <section id="top" className="relative overflow-hidden pt-28 md:pt-36">
      {/* paper texture parallax */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 10%, rgba(203,235,87,0.18), transparent 45%), radial-gradient(circle at 90% 70%, rgba(181,80,43,0.06), transparent 50%)",
        }}
      />
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 pb-20 md:grid-cols-[1.05fr_1fr] md:gap-8 md:pb-28">
        {/* LEFT */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="label-eyebrow text-[var(--lime-dark)]"
          >
            {t.hero.eyebrow}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18 }}
            className="relative mt-5 font-display text-[52px] font-semibold leading-[0.95] tracking-tight text-[var(--espresso)] sm:text-[72px] md:text-[88px]"
          >
            <span className="inline">{t.hero.title[0]}</span>
            <PulseDot delay={0} />
            <span className="inline">{t.hero.title[1]}</span>
            <PulseDot delay={0.6} />
            <span className="inline">{t.hero.title[2]}</span>
            <PulseDot delay={1.2} />
            <HandDrawnUnderline />
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="mt-7 max-w-xl font-display text-[20px] italic leading-[1.55] text-[var(--espresso-soft)] md:text-[22px]"
          >
            {t.hero.subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <a
              href="#cta"
              className="group inline-flex items-center gap-2 rounded-2xl bg-[var(--lime)] px-6 py-4 text-base font-semibold text-[#222D08] shadow-[0_14px_40px_-10px_rgba(159,203,30,0.7)] transition-all hover:-translate-y-0.5 hover:shadow-[0_22px_50px_-12px_rgba(159,203,30,0.9)]"
            >
              {t.hero.cta}
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </a>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--espresso)]/15 bg-transparent px-6 py-4 text-base font-medium text-[var(--espresso)] transition-all hover:-translate-y-0.5 hover:border-[var(--espresso)]/40"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                <path d="M4 3l9 5-9 5V3z" fill="currentColor" />
              </svg>
              {t.hero.seeHow}
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.85 }}
            className="label-eyebrow mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[var(--espresso-soft)]"
          >
            {tags.map((tag, i) => (
              <span key={i} className="flex items-center gap-x-4">
                {i > 0 && <span aria-hidden>·</span>}
                <span>{tag}</span>
              </span>
            ))}
          </motion.div>
        </div>

        {/* RIGHT */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <PhoneDemo />
          <motion.ol
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.9 }}
            className="mt-12 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center"
          >
            <li className="flex items-center gap-2 rounded-full bg-[var(--espresso)]/5 px-3.5 py-1.5 text-xs font-medium text-[var(--espresso-soft)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--lime-dark)]" />
              {t.hero.chipTap}
            </li>
            <li className="text-[10px] text-[var(--espresso-soft)]/40">→</li>
            <li className="flex items-center gap-2 rounded-full bg-[var(--espresso)]/5 px-3.5 py-1.5 text-xs font-medium text-[var(--espresso-soft)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--lime-dark)]" />
              {t.hero.chipPlus}
            </li>
            <li className="text-[10px] text-[var(--espresso-soft)]/40">→</li>
            <li className="flex items-center gap-2 rounded-full bg-[var(--espresso)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--espresso)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--lime)]" />
              {t.hero.chipUpdated}
            </li>
          </motion.ol>
        </motion.div>
      </div>
    </section>
  );
}

function PulseDot({ delay }: { delay: number }) {
  return (
    <span
      className="ml-[2px] inline-block"
      style={{
        color: "var(--lime-dark)",
        animation: `tp-dot-pulse 3.6s ease-in-out ${delay}s infinite`,
      }}
    >
      .
    </span>
  );
}
