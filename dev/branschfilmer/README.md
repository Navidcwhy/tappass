# Branschfilmerna (2026-12-28)

Sex Instagramfilmer: frisör, naglar, café (`kaffe`), bageri (`bulle`), blommor (`bukett`) och restaurang (`lunch`).

- `manus.json`: rösternas manus. `…` skiljer scenerna åt.
- `bygg.py`: lägger scenerna efter rösten. Varje scen börjar på ett taktslag, och bilden slår på de ord som står i listan `sc`.
- `lib/`: delade scener (kortet i mobilen, stapeln, gästerna, slutet) och tecknade delar.
- `filmer/<film>/`: scenerna som bara finns i en film.
- `score.py`: musik och effekter per film. `mix.py` lägger ihop rösten och musiken.
- `gor.sh <film> bild|ljud|allt` renderar och `ihop.sh <film>` gör MP4-filen.

Rösterna och själva animationsmotorn (Claudes Motion) ligger inte här, eftersom repot är publikt. Källorna till siffrorna står i CLAUDE.md på main.

## Bordsfilmerna (cafe, frisor3d och rest3d)

- `bord/karna.js` har allt som är gemensamt: bordet, kameran, solljuset, texten, telefonen och slutscenen. En ny film behöver en egen `film.js` med stationer, kamera och scener.
- `bord/tid.py` läser `manus.json` och rösten (`rost/rost.json`, `rost/rost.pau.json`) och räknar ut `tid.json`. `bord/rita.mjs` ritar stillbilder eller film från mappen man står i.
- `bord/klar.sh` fogar ihop halvorna, och `bord/byt.py` ritar om ett par avsnitt utan att hela filmen görs om.
- Lägg stationerna tätt (45–60 cm mellan mittpunkterna). Då glider nästa scen in medan den förra glider ut. Med 400 cm emellan blir det upp till tio tomma bildrutor i varje kamerasvep.
- `bord/tid.py` flyttar ett klipp bakåt om det börjar mitt i ett ord. Läs raden "flyttad kant".
- `ljud.py` i filmens mapp har musiken, ackorden och effekterna, och `bord/ljudmotor.py` renderar dem. `bord/mixa.py <från-till>` lägger ihop allt; tiderna är där musiken ska vara tyst. `UNDER=17.5` sänker musiken om den är ljus. Skriptet visar hur långt under rösten den ligger i det som hörs i en telefon (sikta på 20 dB).
- `bord/saker.py` har hjälpfunktionerna för Blender, och varje films `sprites.py` renderar sakerna (`pip install bpy`). Frisörens saker använder samma ljus och kamera som `cafe/sprites.py`.
- Rösten, sakernas bilder och ljudmotorn ligger inte här, eftersom repot är publikt.
