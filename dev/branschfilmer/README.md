# Branschfilmerna (2026-12-28)

Sex Instagramfilmer: frisör, naglar, café (`kaffe`), bageri (`bulle`), blommor (`bukett`) och restaurang (`lunch`).

- `manus.json`: rösternas manus. `…` skiljer scenerna åt.
- `bygg.py`: lägger scenerna efter rösten. Varje scen börjar på ett taktslag, och bilden slår på de ord som står i listan `sc`.
- `lib/`: delade scener (kortet i mobilen, stapeln, gästerna, slutet) och tecknade delar.
- `filmer/<film>/`: scenerna som bara finns i en film.
- `score.py`: musik och effekter per film. `mix.py` lägger ihop rösten och musiken.
- `gor.sh <film> bild|ljud|allt` renderar och `ihop.sh <film>` gör MP4-filen.

Rösterna och själva animationsmotorn (Claudes Motion) ligger inte här, eftersom repot är publikt. Källorna till siffrorna står i CLAUDE.md på main.

## Bordsfilmerna (cafe, frisor3d, rest3d, bageri3d, blom3d och naglar3d)

Sedan kvällen den 28 december 2026 är alla sex filmerna bordsfilmer. Filerna ovan (`manus.json`, `bygg.py`, `lib/`, `filmer/`) hör till de första versionerna.

- `bord/karna.js` har allt som är gemensamt: bordet, kameran, solljuset, texten, telefonen och slutscenen. En ny film behöver en egen `film.js` med stationer, kamera och scener.
- `bord/tid.py` läser `manus.json` och rösten (`rost/rost.json`, `rost/rost.pau.json`) och räknar ut `tid.json`. `bord/rita.mjs` ritar stillbilder eller film från mappen man står i.
- `bord/klar.sh` fogar ihop halvorna, och `bord/byt.py` ritar om ett par avsnitt utan att hela filmen görs om.
- Lägg stationerna tätt (45–60 cm mellan mittpunkterna). Då glider nästa scen in medan den förra glider ut. Med 400 cm emellan blir det upp till tio tomma bildrutor i varje kamerasvep.
- `bord/tid.py` flyttar ett klipp bakåt om det börjar mitt i ett ord. Läs raden "flyttad kant".
- `ljud.py` i filmens mapp har musiken, ackorden och effekterna, och `bord/ljudmotor.py` renderar dem. `bord/mixa.py <från-till>` lägger ihop allt; tiderna är där musiken ska vara tyst. `UNDER=17.5` sänker musiken om den är ljus. Skriptet visar hur långt under rösten den ligger i det som hörs i en telefon (sikta på 20 dB).
- `bord/saker.py` har hjälpfunktionerna för Blender, och varje films `sprites.py` renderar sakerna (`pip install bpy`). Frisörens saker använder samma ljus och kamera som `cafe/sprites.py`.
- Rösten, sakernas bilder och ljudmotorn ligger inte här, eftersom repot är publikt.

### Det som är nytt i bageri3d

- Figurerna är träpinnar med ansikte. `huvud()` i `sprites.py` gör ansiktet, och `lut` vänder upp det mot kameran. Utan lutning syns bara hjässan, eftersom kameran ser snett uppifrån.
- `sprites.py` renderar bara det som nämns på raden (`python3 sprites.py bok`), och varje sak har sin egen skärpa i `LISTA`. Kör sedan `dimjs.py`, som skriver måtten till `dim.js`. Hela uppsättningen tar ungefär 25 minuter på två kärnor med `SPP=12`.
- Saker som rör sig i flera lägen (vågen, slaggan, bokens pärm) är en bild per läge. `film.js` väljer den närmaste.
- `flik()` ritar på en yta som vrids runt bokens rygg, till exempel stämpeln på pärmen och sidan som vänds.
- Hästen travar på musikens åttondelar (0,3 s), så att hovslagen i trummorna stämmer med bilden.
- Rubrikerna följer skärmen och inte bordet. Sätt därför `ut` på varje rubrik till strax före nästa kamerasvep, annars hänger de kvar i nästa scen.
- Typsnittet i lagboken är UnifrakturCook (`@fontsource/unifrakturcook`), omgjort till TTF.

### Det som är nytt i blom3d

- `bord/figurer.py` har figurerna och blommorna som delas av filmerna: `gubbe()`, `huvud()`, `arm()`, `skrift()` (upphöjd text), `blomma()` (nejlika, ros, tulpan, prästkrage och gerbera), `bukett()` och `hink()`. Utgå från den i nästa film.
- Kör `bord/kant.py sp` efter `sprites.py`. Det tonar ut skuggorna före bildens kant, annars syns svaga rektanglar runt sakerna på en slät yta.
- Vita blommor blir lätt överexponerade. Den stora nejlikan är därför ljusgrå i modellen och ser vit ut i bild.
- En figur som fyller halva bilden behöver skärpa 1,8–1,9 i `LISTA`. Det tar ett par minuter per figur, så provrendera först med `SKALA=.45 SPP=6`.
- I `film.js`: `kasta()` och `flyg()` får saker att flyga, studsa en gång och bli liggande. `bricka()` är en skylt på skärmen som hör till en punkt på bordet. `kall()` kan få en mörk platta bakom texten när blommor ligger under.
- Torsdagen är grå tack vare ett lager i läget `saturation`, och färgen kommer tillbaka på ordet "förgyller".
- `ljudmotor.py` behåller ljudnivåerna för de delar som inte körs om. Efter en ändring av effekterna räcker `python3 ljud.py alla fx`.

### Det som är nytt i naglar3d

- `bord/mer.js` har de hjälpfunktioner i JavaScript som bordsfilmerna delar (`rubrik()`, `kall()`, `bricka()`, `kasta()`, `damm()` med flera). Ladda den efter `dim.js` och före `film.js`, och definiera inte samma namn i `film.js`. De äldre filmerna har egna kopior.
- `lager(djup, funktion)` i `karna.js` ritar något för hand mellan sakernas bilder. Strecken på nageln, linjalen och texten på trappstegen ritas så, och figurerna framför täcker dem rätt.
- Läkarens tumme är gjord i skala 10:1. En centimeter på bordet är alltså en millimeter på nageln, så linjalen och strecket stämmer med varandra.
- Trappstegens höjd är andelen kunder som försvinner före besöket: 55, 30 och 21 %. Trappan är tre bilder (`tr1`–`tr3`) och två block som faller (`trB`, `trC`). Bilden byts när blocket landar, så ljuset och skuggorna är alltid riktiga.
- Musiken går upp två halvtoner för varje block. Det styrs av `halv()` i `ljud.py`, som ger varje halvtakt sitt ackord och sin del av melodin.
- De sju fingrarna (`fing0`–`fing6`) har olika stor glipa men samma skugga, så skuggan renderas bara en gång.
- Filmen börjar i närbild och zoomar ut på ordet "tumnagel". Då syns det först där vad läkaren filar på.
