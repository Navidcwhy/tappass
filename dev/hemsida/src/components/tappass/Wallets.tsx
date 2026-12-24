import { Reveal } from "./effects";
import { AppShot, PhoneFrame } from "./Frames";
import { useT } from "../../lib/i18n";

// Google: skärmbild från en Android-telefon. Apple: illustration av kortet i Apple Wallet.
const SRC = ["/img/wallet/google.webp", "/img/wallet/apple.webp", "/img/app/home.webp"];

/** Samma stämpelkort i Google Wallet, Apple Wallet och TapPass-appen, sida vid sida. */
export function Wallets() {
  const { t } = useT();
  return (
    <section
      id="wallet"
      className="relative overflow-hidden bg-[var(--canvas-warm)] py-24 md:py-32"
    >
      <div className="mx-auto max-w-7xl px-6">
        <Reveal>
          <p className="label-eyebrow text-center text-[var(--lime-dark)]">{t.wallets.eyebrow}</p>
          <h2 className="mx-auto mt-4 max-w-3xl text-balance text-center font-display text-5xl font-semibold leading-[1.02] text-[var(--espresso)] md:text-6xl">
            {t.wallets.title}
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-center text-lg leading-relaxed text-[var(--espresso-soft)]">
            {t.wallets.body}
          </p>
        </Reveal>
      </div>

      <Reveal delay={0.1}>
        <ul
          aria-label={t.wallets.listLabel}
          tabIndex={0}
          className="mx-auto mt-14 flex max-w-5xl snap-x snap-mandatory gap-6 overflow-x-auto px-[calc(50vw-120px)] pb-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime-dark)] md:grid md:grid-cols-3 md:gap-10 md:overflow-visible md:px-6 md:pb-0"
        >
          {t.wallets.items.map((it, i) => (
            <li key={it.name} className="w-[240px] shrink-0 snap-center md:w-auto">
              <PhoneFrame className="mx-auto w-[220px] md:w-full md:max-w-[240px]">
                <AppShot src={SRC[i]} alt={it.alt} />
              </PhoneFrame>
              <p className="mt-2 h-4 text-center text-xs text-[var(--espresso-soft)]">
                {it.note ?? ""}
              </p>
              <p className="label-eyebrow mt-4 text-center text-[var(--espresso-soft)]">{it.tag}</p>
              <h3 className="mt-2 text-center font-display text-2xl font-semibold text-[var(--espresso)]">
                {it.name}
              </h3>
              <p className="mx-auto mt-2 max-w-[260px] text-pretty text-center leading-relaxed text-[var(--espresso-soft)]">
                {it.body}
              </p>
            </li>
          ))}
        </ul>
      </Reveal>

      {/* Varumärkesraderna som Google och Apple kräver. De ska stå på engelska. */}
      <p
        lang="en"
        className="mx-auto mt-6 max-w-2xl px-6 text-center text-xs leading-relaxed text-[var(--espresso-soft)] md:mt-14"
      >
        Google Wallet and Android are trademarks of Google LLC. Apple, Apple Wallet and iPhone are
        trademarks of Apple Inc., registered in the U.S. and other countries.
      </p>
    </section>
  );
}
