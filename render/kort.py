"""Byggnaderna på korten i webb/: en 3D-modell och en stillbild per kort. Kör från repots rot:

    python3 render/kort.py

Modellen (webb/img/<plats>.modell, gzip) tas ur 3D-samhället med ?modell. Stillbilden (webb/img/<plats>-kort.webp) ritas av webb/snurra.js,
samma kod som snurrar huset på sidan, så att bytet från stillbild till 3D inte syns.
"""
import gzip, subprocess, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT, IMG = ROOT / 'render' / 'out', ROOT / 'webb' / 'img'
export = lambda *q: subprocess.run([sys.executable, ROOT / 'render' / 'export.py', *q], check=True)

for p in ['skola', 'sjukhus']:
    export(f'render={p}&lage=avbrott&platta=nej&sken=nej&modell')
    (IMG / f'{p}.modell').write_bytes(gzip.compress((OUT / f'{p}.modell').read_bytes(), 9, mtime=0))
    export(f'render/kort.html?render={p}')
    Image.open(OUT / f'{p}-kort-0.png').convert('RGB').resize((1200, 880), Image.LANCZOS).save(IMG / f'{p}-kort.webp', quality=85, method=6)
