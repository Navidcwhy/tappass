# Stämpelkortet på webben (Wallet) – kopia av koden på tappass.se

Källan är Lovable-projektet (tappass.se). Filerna under `src/` är exakta kopior av dem som lades in i Lovable-utkastet "Wallet: stämpelkort på webben och inlösen" (`drft_01m9yv7m44evprh26v8bbvxdg2`), med samma sökvägar som i Lovable. De finns här för test och historik: ändra i Lovable, inte här.

- `src/lib/webcard.ts` – typer, butikens färger (appens `tone()`) och belöningslogik
- `src/lib/wallet.functions.ts` – serverfunktionerna (kakan `tp_web`, anrop till Edge Function `wallet`, `/web/*`)
- `src/lib/webcard-api.ts` – serverfunktionerna som `WebApi`
- `src/components/webcard/WebCard.tsx` – sidorna: stämpling, kortet, inlösen, sifferkod, Google Wallet-knappen
- `src/routes/t.$.tsx`, `src/routes/kort.$slug.tsx`, `src/routes/w.$serial.tsx` – tappass.se/t/…, /kort/… och /w/…
- Startsidan (2026-12-24): Wallet-knappen ger stämpeln och öppnar Wallet direkt, "Nej tack, bara stämpeln" är valfritt. I Snapchat, Instagram m.fl. visas "Öppna sidan i Safari/Chrome" med "Kopiera länken".
- `src/routes/flytta.tsx` + `src/components/webcard/MoveToApp.tsx` – tappass.se/flytta: engångskod och länken som öppnar appen (v22)
- Kortet finns redan i Wallet (2026-12-29): sidan är bara en kvittens på stämpeln och Google Wallet öppnas av sig självt. `src/components/webcard/LinkCard.tsx` är frågan om att slå ihop korten på /w/….
- Rättning 2026-12-30 (`dev/hemsida/patchar/wallet-klar.patch`): Wallet öppnas bara när kunden är klar med sidan, aldrig ovanpå "Inlöst!".
- `src/assets/wallet/` – Googles och Apples officiella knappar (sv, en), oförändrade. Apples märke får bara användas för våra egna kort, enligt Apples licens som Folde.AI AB godkände 2026-12-24.

## Testmiljön (`harness/`)

Vite + React med låtsas-API (`src/harness.tsx`), inga anrop till produktion.

```bash
cd harness && ./sync.sh && npm install
npx vite &            # http://127.0.0.1:5199
node test.mjs         # funktionstest, 143 kontroller (kräver /usr/bin/google-chrome)
node router-test.mjs  # adressbytet efter stämpeln i den riktiga routern
node shots.mjs        # skärmbilder till harness/shots/
```

Servern: Edge Function `wallet` (`supabase/functions/wallet/web.ts`) och SQL v20–v25. Testerna ligger i `dev/wallet-server`.
