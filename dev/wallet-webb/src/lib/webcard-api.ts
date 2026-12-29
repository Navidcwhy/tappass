import {
  webApple,
  webCancel,
  webCard,
  webGoogle,
  webRedeem,
  webSave,
  webTap,
  webWallet,
} from "./wallet.functions";
import type { InWallet, WebApi, WebState } from "./webcard";

// Serverfunktionerna som WebApi (sidorna i components/webcard tar emot ett WebApi)
export const webApi: WebApi = {
  tap: (token, start) => webTap({ data: { token, start } }) as Promise<WebState>,
  card: (slug) => webCard({ data: { slug } }) as Promise<WebState>,
  save: (slug, tier) => webSave({ data: { slug, tier } }) as Promise<WebState>,
  cancel: (slug) => webCancel({ data: { slug } }) as Promise<WebState>,
  redeem: (slug, token, tier) => webRedeem({ data: { slug, token, tier } }) as Promise<WebState>,
  google: (slug) =>
    webGoogle({ data: { slug } }) as Promise<{ ok: boolean; saveUrl?: string; error?: string }>,
  apple: (slug) =>
    webApple({ data: { slug } }) as Promise<{ ok: boolean; passUrl?: string; error?: string }>,
  wallet: (slug, kind) => webWallet({ data: { slug, kind } }) as Promise<InWallet>,
};
