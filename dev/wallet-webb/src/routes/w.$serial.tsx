import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { LinkFlow } from "../components/webcard/LinkCard";
import { WebShell, type Lang } from "../components/webcard/WebCard";
import { webBind } from "../lib/wallet.functions";
import { setCardNote, walletTestFlag, type LinkState } from "../lib/webcard";

// Länken "Öppna kortet" i Google Wallet och Apple Wallet: tappass.se/w/<kort>?k=<nyckel>. Kopplar den här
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
  const [k, setK] = useState<string | null>(null); // null tills adressen är läst
  const [lang, setLang] = useState<Lang>("sv");

  useEffect(() => {
    setLang(window.localStorage.getItem("tappass.lang") === "en" ? "en" : "sv");
    walletTestFlag(); // sparar testläget när länken flyttats från en annan webbläsare
    setK(new URLSearchParams(window.location.search).get("k") ?? "");
  }, []);

  const link = useCallback(
    async (merge: boolean | null): Promise<LinkState> => {
      if (!/^[a-f0-9]{32}$/i.test(serial) || !/^[a-f0-9]{64}$/i.test(k ?? ""))
        return { ok: false, error: "not_found" };
      return (await webBind({ data: { serial, k: k as string, merge } })) as LinkState;
    },
    [serial, k],
  );
  const onDone = useCallback(
    (s: LinkState & { slug: string }) => {
      setCardNote(s.merged ? "merged" : s.linked ? "linked" : null);
      void navigate({ to: "/kort/$slug", params: { slug: s.slug }, replace: true });
    },
    [navigate],
  );

  return (
    <WebShell lang={lang}>
      {k === null ? (
        <div className="flex flex-1 items-center justify-center" role="status">
          <Loader2 className="h-10 w-10 animate-spin text-[var(--lime)]" aria-hidden="true" />
        </div>
      ) : (
        <LinkFlow link={link} lang={lang} onDone={onDone} />
      )}
    </WebShell>
  );
}
