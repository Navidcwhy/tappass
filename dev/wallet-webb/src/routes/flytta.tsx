import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { MoveFlow } from "../components/webcard/MoveToApp";
import { WebShell, type Lang } from "../components/webcard/WebCard";
import { APP_STORE_URL, PLAY_URL, moveUrl } from "../lib/store-links";
import { webMove } from "../lib/wallet.functions";
import { platformOf, type MoveState, type Platform } from "../lib/webcard";

// Flytta stämplarna från webbläsaren (Google eller Apple Wallet) till appen. Appen länkar hit från
// "Har du stämplar i Google eller Apple Wallet?", och stämpelkortet på webben från "Flytta till appen".
export const Route = createFileRoute("/flytta")({
  head: () => ({
    meta: [
      { title: "Flytta stämplarna till appen — TapPass" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "same-origin" },
    ],
  }),
  component: MovePage,
});

function MovePage() {
  const [lang, setLang] = useState<Lang>("sv");
  const [platform, setPlatform] = useState<Platform | null>(null);
  useEffect(() => {
    setLang(window.localStorage.getItem("tappass.lang") === "en" ? "en" : "sv");
    setPlatform(platformOf(navigator.userAgent));
  }, []);
  const start = useCallback(() => webMove() as Promise<MoveState>, []);

  return (
    <WebShell lang={lang}>
      {platform ? (
        <MoveFlow
          start={start}
          lang={lang}
          platform={platform}
          storeUrl={platform === "ios" ? APP_STORE_URL : PLAY_URL}
          openUrl={(code) => moveUrl(code, platform === "android")}
        />
      ) : null}
    </WebShell>
  );
}
