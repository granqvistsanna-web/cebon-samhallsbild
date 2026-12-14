"""Skogen och kullarna bakom och framför staden i landningssidans sidfot (webb/img/landskap-*.svg) och den tända ficklampan. Kör från repots rot:

    python3 render/landskap.py

Samma bredd som webb/img/stad-tat-natt.webp (3600), så att lagren passar ihop. Ficklampan tas ur render/out/ (se render/export.py).
"""
import math, random
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
B, TOPP, BOTTEN = 3600, 260, 1400

def as_linje(y, vagor, hojd, fro):
    r = random.Random(fro)
    delar = [(r.uniform(.6, 1.4) * vagor * (i + 1) ** .9, r.uniform(0, 6.3), hojd / (i + 1) ** 1.2) for i in range(5)]
    return lambda x: y + sum(a * math.sin(x / B * 6.283 * v + p) for v, p, a in delar)

def mark(linje, farg):
    return f'<path fill="{farg}" d="M0 {BOTTEN}' + ''.join(f'L{x} {linje(x):.0f}' for x in range(0, B + 1, 30)) + f'V{BOTTEN}z"/>'

def gran(x, y, h):
    b, topp = h * .2, y - h
    sida = [(b * i / 4 * k, topp + h * i / 4.4) for i in range(1, 5) for k in (1, .5)] + [(3, y + 12)]
    punkter = [(x, topp)] + [(x + a, c) for a, c in sida] + [(x - a, c) for a, c in reversed(sida)]
    return 'M' + 'L'.join(f'{a:.0f} {c:.0f}' for a, c in punkter) + 'z'

def skog(linje, farg, antal, lag, hog, fro, zoner=((0, B),)):
    r, d = random.Random(fro), ''
    for _ in range(antal):
        x = r.uniform(*r.choice(zoner))
        d += gran(x, linje(x) + 8, r.uniform(lag, hog))
    return f'<path fill="{farg}" d="{d}"/>'

def spara(namn, *delar):
    (ROOT / f'webb/img/landskap-{namn}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{B}" height="{BOTTEN - TOPP}" viewBox="0 {TOPP} {B} {BOTTEN - TOPP}">{"".join(delar)}</svg>\n')

langst, bortre, hitre, plan, fram = as_linje(430, 1.3, 110, 33), as_linje(640, 1.5, 80, 12), as_linje(830, 1.2, 50, 17), as_linje(970, 1.4, 14, 5), as_linje(1250, .9, 70, 23)
spara('langst', mark(langst, '#164F66'), skog(langst, '#164F66', 90, 30, 70, 1))
spara('bakom', skog(bortre, '#134759', 150, 50, 110, 2), mark(bortre, '#134759'), skog(hitre, '#103C4D', 150, 60, 140, 3), mark(hitre, '#103C4D'), mark(plan, '#0D3444'))
spara('framfor', skog(fram, '#061E29', 60, 120, 300, 4, [(0, 700), (1500, 1900), (2850, B)]), mark(fram, '#061E29'))

# Utan skugga och vriden så att den pekar rakt åt höger, som ljuset på sidan
lampa = Image.open(ROOT / 'render/out/ficklampa-avbrott-none.png').convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT)
lampa.putalpha(lampa.getchannel('A').point(lambda a: a if a > 235 else 0))
lampa = lampa.rotate(26, Image.BICUBIC, expand=True)
lampa = lampa.crop(lampa.getbbox())
lampa.thumbnail((760, 760))
# Linsen glöder: ljus i mitten, orange ut mot kanten
bild, linsen = lampa.load(), (648, 176, 83, 139) # mitt och radier
for x in range(560, 735):
    for y in range(34, 318):
        r, g, b, a = bild[x, y]
        if r > 225 and 100 < g < 190 and b < 90:
            t = max(0, 1 - math.hypot((x - linsen[0]) / linsen[2], (y - linsen[1]) / linsen[3])) ** .55
            bild[x, y] = tuple(round(f + (l - f) * t) for f, l in zip((253, 146, 21), (255, 244, 220))) + (a,)
lampa.save(ROOT / 'webb/img/ficklampa-natt.webp', quality=85, method=6)
print(lampa.size)
