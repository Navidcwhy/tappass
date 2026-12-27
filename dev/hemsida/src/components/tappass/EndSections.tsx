import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AppShot, PhoneFrame, STAMP } from "./Frames";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Reveal } from "./effects";
import wordmarkDark from "../../assets/brand/tappass-wordmark-dark-bg.svg";
import { useT } from "../../lib/i18n";
import { useCampaign } from "../../lib/campaign";
import { submitLead } from "../../lib/leads.functions";
import { APP_STORE_URL, PLAY_URL } from "../../lib/store-links";

const LEGAL_LINK_ROUTES: Record<string, string> = {
  Integritetspolicy: "/integritet",
  Användarvillkor: "/anvandarvillkor",
  Köpvillkor: "/kopvillkor",
  "Privacy Policy": "/privacy",
  "Terms of Use": "/terms",
  "Purchase Terms": "/purchase-terms",
};

export function ForCustomers() {
  const { t } = useT();
  return (
    <section id="for-you" className="relative overflow-hidden bg-[var(--espresso)] py-24 text-[var(--canvas)] md:py-32">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 md:grid-cols-2 md:gap-16">
        <div>
          <Reveal>
            <p className="label-eyebrow text-[var(--lime)]">{t.customers.eyebrow}</p>
            <h2 className="mt-4 font-display text-5xl font-semibold leading-[1.02] text-[var(--canvas)] md:text-6xl">
              {t.customers.title}
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[var(--canvas)]/75">
              {t.customers.body}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={PLAY_URL}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-3 rounded-xl bg-[var(--lime)] px-5 py-3.5 font-semibold text-[#222D08] transition hover:-translate-y-0.5"
              >
                <svg width="20" height="22" viewBox="0 0 20 22" fill="none" aria-hidden>
                  <path d="M3 3l14 8L3 19V3z" fill="currentColor" />
                </svg>
                {t.customers.android}
              </a>
              <a
                href={APP_STORE_URL}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--lime)] px-5 py-3.5 font-semibold text-[#222D08] transition hover:-translate-y-0.5"
              >
                {t.customers.ios}
              </a>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.15}>
          <CustomerVisual />
        </Reveal>
      </div>

      <div className="mx-auto mt-24 max-w-7xl px-6 md:mt-32">
        <Reveal>
          <p className="label-eyebrow text-[var(--lime)]">{t.customers.whatHappens.eyebrow}</p>
          <h3 className="mt-3 max-w-2xl font-display text-3xl font-semibold leading-[1.05] text-[var(--canvas)] md:text-4xl">
            {t.customers.whatHappens.title}
          </h3>
        </Reveal>
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          {t.customers.whatHappens.steps.map((s, i) => (
            <Reveal key={s.n} delay={0.1 + i * 0.08}>
              <div className="h-full rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-[var(--lime)]/40">
                <div className="font-display text-2xl text-[var(--lime)]">{s.n}</div>
                <h4 className="mt-3 font-display text-xl font-semibold text-[var(--canvas)]">{s.title}</h4>
                <p className="mt-2 text-sm leading-relaxed text-[var(--canvas)]/70">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CustomerVisual() {
  const { t } = useT();
  const reduced = useReducedMotion();
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[460px]">
      <div
        aria-hidden
        className="absolute inset-10 rounded-full blur-3xl"
        style={{ background: "radial-gradient(closest-side, rgba(203,235,87,0.35), transparent 70%)" }}
      />
      <PhoneFrame className="absolute right-[8%] top-[6%] w-[38%] rotate-[8deg] opacity-90">
        <AppShot src="/img/app/celebrate.webp" alt={t.customers.alts.celebrate} />
      </PhoneFrame>
      <motion.div
        animate={reduced ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="absolute left-[26%] top-[2%] w-[40%]"
      >
        <PhoneFrame>
          <AppShot src="/img/app/home.webp" alt={t.customers.alts.home} />
        </PhoneFrame>
      </motion.div>
      <motion.img
        src={STAMP.src}
        alt={t.customers.alts.stamp}
        width={STAMP.w}
        height={STAMP.h}
        loading="lazy"
        decoding="async"
        animate={reduced ? undefined : { y: [0, -6, 0], rotate: [-6, -2, -6] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-[4%] left-[8%] h-auto w-[16%] rounded-xl drop-shadow-[0_16px_24px_rgba(0,0,0,0.5)]"
      />
    </div>
  );
}

export function CtaOrder() {
  const { t } = useT();
  const offer = useCampaign();
  const head = offer
    ? { eyebrow: t.offer.ctaEyebrow, title: t.offer.ctaTitle, body: t.offer.ctaBody }
    : { eyebrow: t.cta.trialEyebrow, title: t.cta.title, body: t.cta.body };
  const [name, setName] = useState("");
  const [cafe, setCafe] = useState("");
  const [address, setAddress] = useState("");
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [contact, setContact] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = useServerFn(submitLead);
  return (
    <section id="cta" className="relative bg-[var(--lime)] py-24 text-[#222D08] md:py-32">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <Reveal>
          <p className="label-eyebrow text-[#222D08]/70">{head.eyebrow}</p>
          <h2 className="mt-3 font-display text-[44px] font-semibold leading-[1.02] tracking-tight md:text-6xl">
            {head.title[0]}{" "}
            <br />
            {head.title[1]}
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-[#222D08]/80">
            {head.body}
          </p>
        </Reveal>

        <Reveal delay={0.15}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!name.trim() || !cafe.trim() || !address.trim() || !contact.trim()) return;
              setSubmitting(true);
              setError(null);
              try {
                await submit({
                  data: {
                    name: name.trim(),
                    cafe: cafe.trim(),
                    address: address.trim(),
                    contactMethod: method,
                    contact: contact.trim(),
                  },
                });
                setSent(true);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
              } finally {
                setSubmitting(false);
              }
            }}
            className="mx-auto mt-10 grid max-w-2xl gap-3 rounded-2xl bg-[#222D08]/5 p-4 text-left sm:p-6"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.cta.fields.name}
                className="rounded-xl border border-[#222D08]/15 bg-white px-4 py-3 text-[#222D08] outline-none placeholder:text-[#222D08]/50 focus:border-[#222D08]/60 focus:ring-2 focus:ring-[#222D08]/20"
              />
              <input
                type="text"
                required
                maxLength={100}
                value={cafe}
                onChange={(e) => setCafe(e.target.value)}
                placeholder={t.cta.fields.cafe}
                className="rounded-xl border border-[#222D08]/15 bg-white px-4 py-3 text-[#222D08] outline-none placeholder:text-[#222D08]/50 focus:border-[#222D08]/60 focus:ring-2 focus:ring-[#222D08]/20"
              />
            </div>
            <textarea
              required
              maxLength={300}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t.cta.fields.address}
              rows={2}
              className="rounded-xl border border-[#222D08]/15 bg-white px-4 py-3 text-[#222D08] outline-none placeholder:text-[#222D08]/50 focus:border-[#222D08]/60 focus:ring-2 focus:ring-[#222D08]/20"
            />
            <fieldset className="grid gap-2">
              <legend className="label-eyebrow text-[#222D08]/70">
                {t.cta.fields.contactMethod}
              </legend>
              <div className="flex gap-2">
                {(["email", "phone"] as const).map((m) => (
                  <label
                    key={m}
                    className={`flex-1 cursor-pointer rounded-xl border px-4 py-2.5 text-center text-sm font-medium transition ${
                      method === m
                        ? "border-[#222D08] bg-[#222D08] text-[var(--lime)]"
                        : "border-[#222D08]/20 bg-white text-[#222D08] hover:border-[#222D08]/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="contactMethod"
                      value={m}
                      checked={method === m}
                      onChange={() => {
                        setMethod(m);
                        setContact("");
                      }}
                      className="sr-only"
                    />
                    {m === "email" ? t.cta.fields.contactEmail : t.cta.fields.contactPhone}
                  </label>
                ))}
              </div>
              <input
                type={method === "email" ? "email" : "tel"}
                required
                maxLength={120}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={
                  method === "email"
                    ? t.cta.fields.contactValueEmail
                    : t.cta.fields.contactValuePhone
                }
                className="rounded-xl border border-[#222D08]/15 bg-white px-4 py-3 text-[#222D08] outline-none placeholder:text-[#222D08]/50 focus:border-[#222D08]/60 focus:ring-2 focus:ring-[#222D08]/20"
              />
            </fieldset>
            <button
              type="submit"
              disabled={sent || submitting}
              className="mt-1 rounded-xl bg-[#222D08] px-6 py-3.5 font-semibold text-[var(--lime)] transition hover:-translate-y-0.5 disabled:opacity-70"
            >
              {sent ? t.cta.thanks : submitting ? "Sending..." : t.cta.submit}
            </button>
            {error && (
              <p className="text-center text-sm text-red-800">{error}</p>
            )}
            <p className="text-center text-xs text-[#222D08]/60">{t.cta.fine}</p>
          </form>
        </Reveal>

        <p className="mt-6 text-sm text-[#222D08]/70">
          {t.cta.call}{" "}
          <a href="mailto:info@tappass.se" className="underline">info@tappass.se</a>
        </p>
      </div>
    </section>
  );
}

export function Footer() {
  const { t } = useT();
  return (
    <footer className="bg-[var(--espresso)] py-16 text-[var(--canvas)]/75">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
          <div className="col-span-2 md:col-span-1">
            <img
              src={wordmarkDark}
              alt="TapPass"
              className="h-9 w-auto"
              draggable={false}
              loading="lazy"
              decoding="async"
              width={120}
              height={36}
            />
            <p className="mt-4 max-w-xs text-sm text-[var(--canvas)]/55">
              {t.footer.tagline}
            </p>
          </div>
          {t.footer.columns.map((col) => (
            <div key={col.title}>
              <h4 className="label-eyebrow text-[var(--canvas)]/55">{col.title}</h4>
              <ul className="mt-4 space-y-2 text-sm">
                {col.links.map((l) => {
                  const to = LEGAL_LINK_ROUTES[l];
                  return (
                    <li key={l}>
                      {to ? (
                        <Link to={to as never} className="transition hover:text-[var(--lime)]">
                          {l}
                        </Link>
                      ) : (
                        <a href="#" className="transition hover:text-[var(--lime)]">
                          {l}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[var(--canvas)]/50 sm:flex-row">
          <span>{t.footer.legal}</span>
          <div className="flex items-center gap-4">
            <a href="/m" className="transition hover:text-[var(--lime)]">
              {t.footer.merchantLink}
            </a>
            <span className="label-eyebrow">{t.footer.city}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
