import { useEffect, useState } from "react";

/**
 * Erbjudandet: butiker som går med till och med 31 januari 2027 (svensk tid)
 * får de två första månaderna gratis. Efter den tiden försvinner allt om
 * erbjudandet av sig självt och sajten visar den vanliga provperioden igen.
 */
export const CAMPAIGN_END = Date.parse("2027-02-01T00:00:00+01:00");

export const campaignOn = (now: number = Date.now()) => now < CAMPAIGN_END;

/** Hela dagar, timmar och minuter kvar, avrundat uppåt till hel minut så att den aldrig visar 0 för tidigt. */
export function timeLeft(now: number) {
  const min = Math.max(0, Math.ceil((CAMPAIGN_END - now) / 60_000));
  return { days: Math.floor(min / 1440), hours: Math.floor((min % 1440) / 60), minutes: min % 60 };
}

/** true medan erbjudandet gäller; slår om till false av sig självt även i en öppen flik. */
export function useCampaign() {
  const [on, setOn] = useState(() => campaignOn());
  useEffect(() => {
    setOn(campaignOn());
    if (!campaignOn()) return;
    const id = window.setInterval(() => setOn(campaignOn()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return on;
}
