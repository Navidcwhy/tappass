export const PLAY_URL =
  "https://play.google.com/store/apps/details?id=se.tappass.app";

export const APP_STORE_URL =
  "https://apps.apple.com/se/app/tappass/id6786742127";

export function playUrlForToken(token: string) {
  return `${PLAY_URL}&referrer=${encodeURIComponent(`token=${token}`)}`;
}

/** Keeps only a dynamic tag's SUN parameters (e or p = 32 hex, c = 16 hex) from a query string. */
export function sunQuery(search: string): string {
  const params = new URLSearchParams(search);
  const e = params.get("e") ?? params.get("p");
  const c = params.get("c");
  if (!e || !c || !/^[0-9a-fA-F]{32}$/.test(e) || !/^[0-9a-fA-F]{16}$/.test(c)) return "";
  return `?e=${e}&c=${c}`;
}

export function androidIntentUrl(token: string, query = "") {
  return `intent://tappass.se/t/${token}${query}#Intent;scheme=https;package=se.tappass.app;S.browser_fallback_url=${encodeURIComponent(playUrlForToken(token))};end`;
}

export function iosSchemeUrl(token: string, query = "") {
  return `tappass://t/${token}${query}`;
}

/** Opens the app with the one-time code from /flytta. Android goes to Google Play if the app is missing. */
export function moveUrl(code: string, android: boolean) {
  return android
    ? `intent://flytta/${code}#Intent;scheme=tappass;package=se.tappass.app;S.browser_fallback_url=${encodeURIComponent(PLAY_URL)};end`
    : `tappass://flytta/${code}`;
}
