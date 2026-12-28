import { Platform } from "react-native";

// Wallet som tillval i appen (v23): kunden samlar i appen och kan också ha kortet i
// Google Wallet (Android) eller Apple Wallet (iPhone). Servern avgör om det erbjuds.

export const walletPlatform = () => (Platform.OS === "ios" ? "apple" : "google");
// Skriv alltid Apple Wallet (Navids beslut 2026-12-27). På svenska iPhones heter appen Plånbok, och
// så står det på Apples eget märke, som inte får ändras.
export const walletName = () => (walletPlatform() === "apple" ? "Apple Wallet" : "Google Wallet");

// status = svaret från wallet_app_status: { ok, cards: { slug: { google, apple } } }
// "add" = kan läggas till, "added" = finns redan, null = erbjuds inte (eller okänt)
export function walletOffer(status, slug) {
  const c = status && status.ok && status.cards ? status.cards[slug] : null;
  const v = c ? c[walletPlatform()] : null;
  return v === "add" || v === "added" ? v : null;
}

// Frågan efter en stämpel: en gång per kort, och aldrig mer efter "Nej tack".
// ask = { off, asked: [slug] } från telefonen (null = inte läst än → fråga inte)
export function shouldAskWallet(status, ask, slug) {
  return !!ask && !ask.off && !ask.asked.includes(slug) && walletOffer(status, slug) === "add";
}
export const askedFor = (ask, slug) => ({ off: !!(ask && ask.off), asked: [...((ask && ask.asked) || []).filter((s) => s !== slug), slug].slice(-200) });

// Adressen som öppnas när kortet är skapat. Google: länken som sparar kortet. Apple kräver sin egen
// inbyggda knapp i appar (PKAddPassButton, nytt butiksbygge), så på iPhone öppnas kortets sida på
// tappass.se, där Apples officiella märke finns.
export function walletOpenUrl(url) {
  if (walletPlatform() !== "apple") return url;
  const m = /\/apple\/pass\/([a-f0-9]{32})\?k=([a-f0-9]{64})$/i.exec(url || "");
  return m ? "https://tappass.se/w/" + m[1] + "?k=" + m[2] : null;
}

export function walletAddError(error) {
  if (error === "not_live" || error === "not_configured") return "Det går inte att lägga till kortet just nu. Försök igen senare.";
  if (error === "no_card" || error === "not_found") return "Kortet hittades inte. Ta en stämpel och försök igen.";
  if (error === "open") return (walletPlatform() === "apple" ? "Kortet" : walletName()) + " gick inte att öppna på den här telefonen.";
  return "Kontrollera uppkopplingen och försök igen.";
}
