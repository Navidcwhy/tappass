# Cafefilmen (2026-12-28), den nya versionen

Ersätter `filmer/kaffe`. Ett cafébord i solljus, sett snett uppifrån.

- `sprites.py`: föremålen och 3D-siffrorna, renderade ett och ett i Blender (`pip install bpy`). Kameran är ortografisk och solen fast, så varje bild kan ligga var som helst på bordet.
- `film.js`: bordet, kameran, korten och alla scener. Allt mäts i centimeter.
- `tid.py`: lägger scenerna efter rösten. Manuset står där.
- `ljud.py` och `mixa.py`: musik, effekter och mix.
- `rita.mjs bild <tider> <mapp>` tar stillbilder, `rita.mjs film 0-1890 ut.mp4` renderar.

Rösten, bilderna och typsnitten ligger inte här. Typsnitten är Bricolage Grotesque och Spline Sans Mono från Fontsource.
