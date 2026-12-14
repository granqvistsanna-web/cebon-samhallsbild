# Samhället – Cebon

Ett interaktivt 3D-samhälle för kampanjen Batteriberedskap: dra för att utforska, klicka på en plats för att läsa mer och slå på **Strömavbrott** för att se hur batterier håller igång det viktigaste när elnätet går ner.

Live: _(läggs till när GitHub Pages är på)_

Statisk sida utan byggsteg: `index.html`, `main.js` och `content.js`. three.js laddas från jsDelivr med en fast version via `importmap`.

## Ändra texterna

Allt innehåll ligger i `content.js`:

- `PLACES`: de fem platserna i den ordning de visas (Föregående/Nästa). Varje plats har `title`, `kicker`, `lead`, `text` (2–3 korta stycken), `keeps` (det som hålls igång), `link` (ankare på huvudsajten, t.ex. `#kommuner`), `cta` (knapptext) och valfritt `image`/`imageAlt`.
- `SITE`: huvudsajtens adress. `link` läggs efter den.
- `IMAGE`: samhällsbilden som visas i reservläget (utan WebGL). Lägg bilden i `source/` och skriv sökvägen i `src`.

Ändra inte `id`: den används i länkarna (`#/omrade/<id>`) och kopplar texten till sin plats i 3D.

## Byta platshållare mot riktiga modeller

1. Exportera modellen som GLB, helst komprimerad med Meshopt (`gltfpack -cc` eller `gltf-transform meshopt`). Håll hela sidan under cirka 150 000 trianglar.
2. Namnge delar som ska lysa orange vid strömavbrott med slutet `_window` eller `_light` (t.ex. `fasad_window`). Allt annat får lermaterialet automatiskt, så färger och texturer i filen spelar ingen roll.
3. Lägg filen i `models/` och skriv in den i `MODELS` högst upp i `main.js`:
   ```js
   const MODELS = { sjukhus: './models/sjukhus.glb' };
   ```
4. Modellen skalas in på platsens platta (högst 15 bred och 14 hög) och ersätter platsens byggnader i kod. Plattan, ringen och batterienheten ligger kvar. Om filen inte går att ladda står platshållaren kvar och ett meddelande syns i konsolen.
5. Skriv källa och licens i `models/CREDITS.md`.

## Stillbilder till webben

`?render=<motiv>` visar en stillbild utan gränssnitt, med en knapp **Spara PNG**. Motiv:

- en plats (`skola`, `sjukhus`, `bostader`, `foretag`, `militarbas`): isometrisk, alla i samma skala och utsnitt
- `hero`: hela staden i perspektiv, staden till höger och luft till vänster (3840 × 2160, natt)
- ett löst föremål ur `models/`: `batteri`, `vattentorn`, `saker/<namn>`

Parametrar:

- `lage=dag|natt|avbrott`
- `bg=none` genomskinligt (standard), `bg=stad` med staden runt om, `bg=f5eae5` en färg (inte hero)
- `platta=nej` husen utan sockel, bara med sin skugga
- `w=2400` bredd i px, `h` höjd (bara hero), `vinkel=35.26` höjd i grader (isometri), `vrid=45` varvet runt
- `luft=0.06` marginal runt motivet (inte hero), större värde = mindre motiv
- `sken=nej` utan det stora ljusskenet på marken.
- `modell` sparar motivet som en 3D-modell till korten i `webb/` (bara via `render/kort.py`)

Alla bilder på en gång hamnar i `render/out/` (Chrome behövs):

```bash
python3 render/export.py
python3 render/export.py skola
python3 render/export.py 'render=skola&lage=natt&bg=f5eae5'
```

Byggnaderna på landningssidans två kort snurrar i 3D när man pekar på dem, och fönster tänds och släcks då och då (`webb/snurra.js`, three.js från samma CDN som samhället). Modellerna och stillbilderna görs om med `python3 render/kort.py` (Pillow behövs), efter ändringar i `models/skola.glb`, `models/sjukhus.glb` eller `webb/snurra.js`.

Skogen och kullarna runt staden i landningssidans sidfot, och den tända ficklampan, görs om med `python3 render/landskap.py`. De släckta fönstren, som tonas bort när logotypen laddas, görs om med `python3 render/stad_slackt.py`.

## Landningssidan i `webb/`

Landningssidan för Batteriberedskap. Statisk sida utan byggsteg, fristående från 3D-samhället: `index.html` (text och CSS), `fonts/` (Uni Sans Heavy) och `img/` (stillbilder ur samhället). Färger och typsnitt följer Figma. Orange används bara för ljus, laddning och knappen.

På GitHub Pages: `https://granqvistsanna-web.github.io/cebon-samhallsbild/webb/`

## Köra lokalt

```bash
npx serve .
```

Öppna adressen som visas. Sidan måste köras via en server (ES-moduler fungerar inte från `file://`).

Bra adresser för test:

- `#/omrade/skola` öppnar en plats direkt.
- `?fallback=1` visar reservläget (textversionen) som om WebGL saknades.
- `?debug=1` lägger `window.samhallet` i konsolen (renderare, scen, kamera).

## Publicera

GitHub Pages från grenen `main`, mappen `/` (root): Settings → Pages. `.nojekyll` gör att Pages serverar filerna som de är. Alla sökvägar är relativa, så sidan fungerar under `/<repo>/`.

## Bra att veta

- Ljudet skapas med Web Audio först när någon trycker på Ljud. Inga ljudfiler, inget spelas upp automatiskt.
- `prefers-reduced-motion`: inga kameraflygningar, ingen tomgångsrörelse, inga pulser. Strömavbrottet går direkt till slutläget.
- Introt visas en gång per besök och hoppas över vid djuplänkar.
