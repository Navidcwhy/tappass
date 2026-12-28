// Minsta ordervärde (v24) — butikens regel för att få en stämpel, i kronor. Butiken anger den i
// panelen och kunden ser den. Den är ingen spärr: TapPass har ingen koppling till kassan, så
// stämpeln fungerar som förut och personalen avgör.
import { formatKr } from "./savings";

export const minOrderTitle = (kr) => "Minsta köp " + formatKr(kr);                       // "Minsta köp 120 kr"
export const minOrderText = (kr) => "Köp för minst " + formatKr(kr) + " ger en stämpel";
