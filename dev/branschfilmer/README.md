# Branschfilmerna (2026-12-28)

Sex Instagramfilmer: frisör, naglar, café (`kaffe`), bageri (`bulle`), blommor (`bukett`) och restaurang (`lunch`).

- `manus.json`: rösternas manus. `…` skiljer scenerna åt.
- `bygg.py`: lägger scenerna efter rösten. Varje scen börjar på ett taktslag, och bilden slår på de ord som står i listan `sc`.
- `lib/`: delade scener (kortet i mobilen, stapeln, gästerna, slutet) och tecknade delar.
- `filmer/<film>/`: scenerna som bara finns i en film.
- `score.py`: musik och effekter per film. `mix.py` lägger ihop rösten och musiken.
- `gor.sh <film> bild|ljud|allt` renderar och `ihop.sh <film>` gör MP4-filen.

Rösterna och själva animationsmotorn (Claudes Motion) ligger inte här, eftersom repot är publikt. Källorna till siffrorna står i CLAUDE.md på main.
