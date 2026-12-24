import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { CardFlow, WebShell, type Lang } from "../components/webcard/WebCard";
import { inAppBrowser, platformOf, walletTestFlag, type Platform } from "../lib/webcard";
import { webApi } from "../lib/webcard-api";

// Kundens stämpelkort på webben (öppnas från länken "Öppna kortet" i Google Wallet).
// Här kan kortet visas och sparas; inlösen med stämpeln sker när telefonen hålls mot den.
export const Route = createFileRoute("/kort/$slug")({
  head: () => ({
    meta: [
      { title: "Ditt stämpelkort — TapPass" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "same-origin" },
    ],
  }),
  component: KortPage,
});

function KortPage() {
  const { slug } = Route.useParams();
  const [lang, setLang] = useState<Lang>("sv");
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [walletTest, setWalletTest] = useState(false);
  const [inApp, setInApp] = useState(false);

  useEffect(() => {
    setWalletTest(walletTestFlag());
    setInApp(inAppBrowser(navigator.userAgent));
    setPlatform(platformOf(navigator.userAgent));
    setLang(window.localStorage.getItem("tappass.lang") === "en" ? "en" : "sv");
  }, []);

  return (
    <WebShell lang={lang}>
      {platform ? (
        <CardFlow
          api={webApi}
          slug={slug.toLowerCase()}
          lang={lang}
          platform={platform}
          walletTest={walletTest}
          inApp={inApp}
        />
      ) : (
        <div className="flex flex-1 items-center justify-center" role="status">
          <Loader2 className="h-10 w-10 animate-spin text-[var(--lime)]" aria-hidden="true" />
        </div>
      )}
    </WebShell>
  );
}
