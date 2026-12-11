# Modeller: källor och licenser

En rad per fil i `models/`. Skriv in källan och licensen innan en modell publiceras.

| Fil | Plats | Källa | Licens | Ändringar |
|---|---|---|---|---|
| `sjukhus.glb` | Sjukhus | Egen, modellerad i [Sculta](https://github.com/wrong-nebula/sculta) med `sjukhus.py` | Egen | – |

Bygg om sjukhuset efter en ändring i `sjukhus.py` (skriptet skriver Sculta-koden):

```bash
python3 models/sjukhus.py | npx -y sculta-3d eval --strict --scene --out /tmp/sjukhus.glb
npx -y gltfpack -i /tmp/sjukhus.glb -o models/sjukhus.glb -cc -kn
```

Delarnas namn väljer material: `_window`/`_light` lyser orange vid strömavbrott, `_roof`, `_solar`, `_plinth` och `_helipad` får platsernas tak-, solpanel-, sockel- och plattfärg. Resten blir lera.
