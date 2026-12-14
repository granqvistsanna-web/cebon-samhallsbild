"""Bildserien till korten i webb/: byggnaden vrids 16° när man pekar på kortet. Kör från repots rot:

    python3 render/kort.py

Exporterar vinklarna med export.py (några minuter), beskär och sparar i webb/img/vrid/.
Bild 0 är stillbilden webb/img/<plats>-kort.webp. Vinklarna ligger tätare i början och slutet, så att rörelsen blir mjuk när bilderna spelas i jämn takt.
"""
import math, subprocess, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT, IMG = ROOT / 'render' / 'out', ROOT / 'webb' / 'img'
N, FROM, TO = 32, 45, 29  # N = antal steg, samma tal som STEG i webb/index.html
BOX, SIZE = (150, 880, 2250, 2420), (1200, 880)  # samma utsnitt för alla vinklar

angles = [f'{FROM + (TO - FROM) * (1 - math.cos(math.pi * i / N)) / 2:.3f}' for i in range(N + 1)]
places = ['skola', 'sjukhus']
subprocess.run([sys.executable, ROOT / 'render' / 'export.py',
                *[f'render={p}&lage=avbrott&platta=nej&sken=nej&bg=0b3242&w=2400&vrid={v}' for p in places for v in angles]], check=True)
(IMG / 'vrid').mkdir(exist_ok=True)
for p in places:
    for i, v in enumerate(angles):
        im = Image.open(OUT / f'{p}-fri-avbrott-0b3242-v{v}.png').convert('RGB').crop(BOX).resize(SIZE, Image.LANCZOS)
        if i == 0: im.save(IMG / f'{p}-kort.webp', quality=85, method=6)
        else: im.save(IMG / 'vrid' / f'{p}-{i}.avif', quality=58, speed=3)
