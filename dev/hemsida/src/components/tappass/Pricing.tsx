import { motion } from "framer-motion";
import { Reveal } from "./effects";
import { useT } from "../../lib/i18n";
import { useCampaign } from "../../lib/campaign";

export function Pricing() {
  const { t } = useT();
  const offer = useCampaign();
  return (
    <section id="pricing" className="relative bg-[var(--canvas-warm)] py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <Reveal>
          <p className="label-eyebrow text-[var(--lime-dark)]">{t.pricing.eyebrow}</p>
          <h2 className="mt-4 max-w-3xl font-display text-5xl font-semibold leading-[1.02] text-[var(--espresso)] md:text-6xl">
            {t.pricing.title}
          </h2>
        </Reveal>

        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          {t.pricing.tiers.map((p, i) => (
            <motion.div
              key={p.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, delay: i * 0.15, ease: [0.2, 0.8, 0.2, 1] }}
              className={`relative rounded-3xl p-8 ${
                p.featured
                  ? "scale-[1.04] border-2 border-[var(--lime)] bg-[var(--paper)] glow-pulse md:scale-105"
                  : "border border-[var(--espresso)]/10 bg-[var(--paper)]"
              }`}
            >
              {p.featured && (
                <span className="label-eyebrow absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--espresso)] px-3 py-1 text-[var(--lime)]">
                  {t.pricing.popular}
                </span>
              )}
              <h3 className="font-display text-2xl font-semibold text-[var(--espresso)]">
                {p.name}
              </h3>
              <div className="mt-4 font-display text-4xl font-semibold text-[var(--espresso)]">
                {p.price}
              </div>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-[var(--espresso-soft)]">
                {t.pricing.vat}
              </p>
              <p className="mt-2 text-sm text-[var(--espresso-soft)]">{offer && i === 0 ? t.offer.pilotSub : p.sub}</p>

              {p.volume && (
                <div className="mt-5 rounded-2xl bg-[var(--espresso)]/5 p-4">
                  <p className="label-eyebrow text-[var(--espresso-soft)]">{t.pricing.volumeTitle}</p>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {p.volume.map((v) => (
                      <li key={v.range} className="flex justify-between gap-3">
                        <span className="text-[var(--espresso-mid)]">{v.range}</span>
                        <span className="text-right font-semibold text-[var(--espresso)]">{v.price}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <ul className="mt-7 space-y-3 text-sm text-[var(--espresso-mid)]">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-3">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--lime)]/30 text-[var(--lime-dark)]">
                      ✓
                    </span>
                    {f}
                  </li>
                ))}
              </ul>

              <a
                href="#cta"
                className={`mt-8 block rounded-xl px-5 py-3.5 text-center text-sm font-semibold transition-all hover:-translate-y-0.5 ${
                  p.featured
                    ? "bg-[var(--lime)] text-[#222D08] shadow-[0_12px_30px_-10px_rgba(159,203,30,0.6)]"
                    : "border border-[var(--espresso)]/20 text-[var(--espresso)] hover:border-[var(--espresso)]/50"
                }`}
              >
                {p.cta}
              </a>
            </motion.div>
          ))}
        </div>

        <p className="mx-auto mt-12 max-w-3xl text-center text-sm leading-relaxed text-[var(--espresso-mid)]">
          {offer ? t.offer.footnote : t.pricing.footnote}
        </p>
      </div>
    </section>
  );
}
