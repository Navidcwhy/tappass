import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { merchantSupabase } from "../lib/merchant-supabase";
import {
  APP_STORE_URL,
  androidIntentUrl,
  iosSchemeUrl,
  playUrlForToken,
  sunQuery,
} from "../lib/store-links";
import { AppLinks, TapFlow, WebShell, type Lang } from "../components/webcard/WebCard";
import {
  inAppBrowser,
  minOrder,
  platformOf,
  replaceAddress,
  walletTestFlag,
  type Platform,
} from "../lib/webcard";
import { webApi } from "../lib/webcard-api";

// Kunden har läst en TapPass-stämpel utan appen (Android utan appen, iPhone utan appen,
// eller en länk). Stämpeln tas här på webben och kortet kan sparas i Google Wallet;
// appen finns kvar som alternativ.
export const Route = createFileRoute("/t/$")({
  head: () => ({
    meta: [
      { title: "TapPass — stämpelkort" },
      {
        name: "description",
        content: "Samla stämplar hos ställen med TapPass – utan app eller i appen.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "same-origin" },
      { property: "og:title", content: "TapPass — stämpelkort" },
      { property: "og:description", content: "Samla stämplar hos ställen med TapPass." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TPage,
});

// Efter stämpeln visar adressen kortet, så att en omladdad flik inte stämplar igen
const onTapped = (slug: string) => replaceAddress(`/kort/${slug}`);

function TPage() {
  const { _splat } = Route.useParams();
  const token = (_splat ?? "").replaceAll("/", "").toLowerCase();
  const [lang, setLang] = useState<Lang>("sv");
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [cafeName, setCafeName] = useState<string | null>(null);
  const [minKr, setMinKr] = useState<number | null>(null);
  const [sun, setSun] = useState("");
  const [walletTest, setWalletTest] = useState(false);
  const [inApp, setInApp] = useState(false);

  useEffect(() => {
    setSun(sunQuery(window.location.search));
    setWalletTest(walletTestFlag());
    setInApp(inAppBrowser(navigator.userAgent));
    setPlatform(platformOf(navigator.userAgent));
    setLang(window.localStorage.getItem("tappass.lang") === "en" ? "en" : "sv");
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    void Promise.resolve(merchantSupabase.rpc("tag_public_info", { p_token: token }))
      .then(({ data, error }) => {
        if (error || !active || !data || typeof data !== "object") return;
        const result = data as { ok?: unknown; name?: unknown; min_order_kr?: unknown };
        if (result.ok === true && typeof result.name === "string" && result.name.trim()) {
          setCafeName(result.name.trim());
          setMinKr(minOrder(result.min_order_kr));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [token]);

  const appLinks = platform ? (
    <AppLinks
      lang={lang}
      platform={platform}
      storeUrl={platform === "ios" ? APP_STORE_URL : playUrlForToken(token)}
      openUrl={
        platform === "android"
          ? androidIntentUrl(token, sun)
          : platform === "ios"
            ? iosSchemeUrl(token, sun)
            : null
      }
    />
  ) : null;

  return (
    <WebShell lang={lang}>
      {platform && token ? (
        <TapFlow
          api={webApi}
          token={token + sun}
          lang={lang}
          platform={platform}
          cafeName={cafeName}
          minKr={minKr}
          appLinks={appLinks}
          walletTest={walletTest}
          inApp={inApp}
          onTapped={onTapped}
        />
      ) : (
        <div className="flex flex-1 items-center justify-center" role="status">
          <Loader2 className="h-10 w-10 animate-spin text-[var(--lime)]" aria-hidden="true" />
        </div>
      )}
    </WebShell>
  );
}
