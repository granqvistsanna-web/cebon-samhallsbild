# Modeller: källor och licenser

En rad per fil i `models/`. Skriv in källan och licensen innan en modell publiceras.

| Fil | Plats | Källa | Licens | Ändringar |
|---|---|---|---|---|
| `sjukhus.glb` | Sjukhus | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `sjukhus.py` | Egen | – |
| `foretag.glb` | Företag | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `foretag.py` | Egen | – |
| `skola.glb` | Skola | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `skola.py` | Egen | – |
| `bostader.glb` | Bostäder | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `bostader.py` | Egen | – |
| `militarbas.glb` | Militärbas | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `militarbas.py` | Egen | – |
| `batteri.glb` | Batterienheten vid alla platser | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `batteri.py` | Egen | – |
| `vattentorn.glb` | Vattentornet i staden | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `vattentorn.py` | Egen | – |
| `torgbatteri.glb` | Mittbatteriet på torget | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `torgbatteri.py` | Egen | – |
| `mobilmast.glb` | Mobilmasten i staden | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `mobilmast.py` | Egen | – |
| `kyrka.glb` | Kyrkan vid torget | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `kyrka.py` | Egen | – |
| `bro.glb` | Bron över ån | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `bro.py` | Egen | – |
| `rondell.glb` | Rondellens mittö och refuger | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `rondell.py` | Egen | – |
| `stadshus.glb` | Takrännor, stuprör, vindskivor, skorstenshuvar och farstukvistar på stadens hus | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `stadshus.py` | Egen | – |

Bygg om en modell efter en ändring i skriptet (skriptet skriver Sculta-koden, `sculta.py` har det gemensamma). Byt `sjukhus` mot `foretag`, `skola`, `bostader` eller `militarbas` för de andra:

```bash
python3 models/sjukhus.py | npx -y sculta-3d eval --strict --scene --out /tmp/sjukhus.glb
npx -y gltfpack -i /tmp/sjukhus.glb -o models/sjukhus.glb -cc -kn
```

Delarnas namn väljer material: `_window`/`_light` lyser orange vid strömavbrott (har batteri), `_glass` släcks (inget batteri), `_roof`, `_solar`, `_plinth` och `_helipad` får platsernas tak-, solpanel-, sockel- och plattfärg, `_hedge` och `_plot` häckens och tomtens färg, `_camo` militärbasens grågröna, `_accent` Cebons orange och `_ink` det mörka. Resten blir lera.

`batteri.glb`, `torgbatteri.glb` och `stadshus.glb` packas med `-noq` i stället för `-cc` (se `batteri.py`): main.js räknar om dess geometri till enhetslådan, och det går inte med kvantiserade hörn.
