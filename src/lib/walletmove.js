// Flytta stämplarna från Google/Apple Wallet (webben) till appen (v22).
// Kunden öppnar tappass.se/flytta i webbläsaren där stämplarna togs. Sidan skapar en engångskod
// och öppnar appen med tappass://flytta/<kod>. Appen visar vad som flyttas och kunden bekräftar.

export const MOVE_URL = "https://tappass.se/flytta";

// tappass://flytta/<kod> och tappass:///flytta/<kod> → koden (32 hex), annars null.
// Bara appens eget schema: en vanlig webblänk ska aldrig starta en flytt.
export function moveCodeFromUrl(url) {
  const m = /^tappass:\/\/\/?flytta\/([a-f0-9]{32})\/?(?:[?#].*)?$/i.exec(String(url || "").trim());
  return m ? m[1].toLowerCase() : null;
}

const count = (n) => (n === 1 ? "1 stämpel" : n + " stämplar");

// Korten som flyttas: { slug, name, stamps, needed, pending }
export function moveCards(cards) {
  return (Array.isArray(cards) ? cards : [])
    .filter((c) => c && c.name)
    .map((c) => ({
      slug: c.slug, name: String(c.name), pending: !!c.pending,
      stamps: Math.max(0, Number(c.stamps) || 0), needed: Math.max(1, Number(c.needed) || 1),
    }));
}

export function moveRowText(c) {
  if (c.pending) return c.stamps + " av " + c.needed + " · sparad belöning";
  return c.stamps + " av " + c.needed + (c.stamps >= c.needed ? " · belöning klar" : "");
}

// Rubriken när det är klart. Ett kort utan stämplar (nyss inlöst) kan också flyttas.
export function moveDoneText(moved, cards) {
  const n = Math.max(0, Number(moved) || 0);
  if (n === 0) return cards.length > 1 ? "Korten finns nu i appen." : "Kortet finns nu i appen.";
  return count(n) + " finns nu i appen.";
}

export function moveErrorText(error) {
  if (error === "expired") return "Länken har gått ut eller redan använts. Öppna tappass.se/flytta och tryck Flytta till appen igen.";
  if (error === "bad_code" || error === "bad_device") return "Länken fungerar inte. Öppna tappass.se/flytta och försök igen.";
  return "Kontrollera uppkopplingen och försök igen.";
}
export const canRetryMove = (error) => error !== "expired" && error !== "bad_code" && error !== "bad_device";
