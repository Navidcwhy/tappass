import { Reveal } from "./effects";
import { useT } from "../../lib/i18n";

function Mark({ v, yes, no }: { v: string; yes: string; no: string }) {
  if (v === "yes")
    return <span className="text-[var(--oliv)]" aria-label={yes}>✓</span>;
  if (v === "no")
    return <span className="text-[var(--clay)]" aria-label={no}>✗</span>;
  return <span>{v}</span>;
}

export function Compare() {
  const { t } = useT();
  return (
    <section className="relative bg-[var(--canvas)] py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <p className="label-eyebrow text-[var(--lime-dark)]">{t.compare.eyebrow}</p>
          <h2 className="mt-4 max-w-3xl font-display text-5xl font-semibold leading-[1.02] text-[var(--espresso)] md:text-6xl">
            {t.compare.title}
          </h2>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-12 overflow-x-auto rounded-3xl border border-[var(--espresso)]/10 bg-[var(--paper)]">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--espresso)]/10 text-sm">
                  <th className="px-3 py-5 font-medium text-[var(--espresso-soft)] sm:px-6">{t.compare.feature}</th>
                  <th className="px-3 py-5 font-medium text-[var(--espresso-soft)] sm:px-6">{t.compare.paper}</th>
                  <th className="bg-[var(--lime)]/30 px-3 py-5 font-display text-lg font-semibold text-[var(--espresso)] sm:px-6">
                    {t.compare.tappass}
                  </th>
                </tr>
              </thead>
              <tbody>
                {t.compare.rows.map((row, i) => (
                  <tr
                    key={row.feature}
                    className={`border-b border-[var(--espresso)]/5 text-sm ${
                      i === t.compare.rows.length - 1 ? "border-0" : ""
                    }`}
                  >
                    <td className="px-3 py-4 text-[var(--espresso-mid)] sm:px-6">{row.feature}</td>
                    <td className="px-3 py-4 text-lg sm:px-6"><Mark v={row.paper} yes={t.compare.yes} no={t.compare.no} /></td>
                    <td className="bg-[var(--lime)]/15 px-3 py-4 text-lg font-medium sm:px-6"><Mark v={row.tappass} yes={t.compare.yes} no={t.compare.no} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
