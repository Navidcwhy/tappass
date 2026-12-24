import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { WebShell, type Lang } from "../components/webcard/WebCard";
import { webBind } from "../lib/wallet.functions";
import { walletTestFlag } from "../lib/webcard";

// Länken "Öppna kortet" i Google Wallet: tappass.se/w/<kort>?k=<nyckel>. Kopplar den här
// webbläsaren till kortet (kakan) och visar kortet. Länken byts ut mot /kort/… direkt.
export const Route = createFileRoute("/w/$serial")({
  head: () => ({
    meta: [
      { title: "Ditt stämpelkort — TapPass" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: BindPage,
});

function BindPage() {
  const { serial } = Route.useParams();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const [lang, setLang] = useState<Lang>("sv");

  useEffect(() => {
    setLang(window.localStorage.getItem("tappass.lang") === "en" ? "en" : "sv");
    walletTestFlag(); // sparar testläget när länken flyttats från en annan webbläsare
    const k = new URLSearchParams(window.location.search).get("k") ?? "";
    if (!/^[a-f0-9]{32}$/i.test(serial) || !/^[a-f0-9]{64}$/i.test(k)) {
      setFailed(true);
      return;
    }
    webBind({ data: { serial, k } })
      .then((r) => {
        if (r.ok && r.slug)
          void navigate({ to: "/kort/$slug", params: { slug: r.slug }, replace: true });
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, [serial, navigate]);

  return (
    <WebShell lang={lang}>
      {failed ? (
        <div className="flex flex-1 flex-col justify-center" role="alert">
          <h1 className="text-4xl font-semibold leading-tight">
            {lang === "en" ? "This link no longer works" : "Länken fungerar inte längre"}
          </h1>
          <p className="mt-4 text-lg text-[var(--canvas)]/75">
            {lang === "en"
              ? "Hold your phone to the TapPass stamp at the counter to open your card."
              : "Håll telefonen mot TapPass-stämpeln i kassan för att öppna ditt kort."}
          </p>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center" role="status">
          <Loader2 className="h-10 w-10 animate-spin text-[var(--lime)]" aria-hidden="true" />
        </div>
      )}
    </WebShell>
  );
}
