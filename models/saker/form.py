"""Formhjälpare för de lösa föremålen (models/saker/*.py). Z är upp, -y är framsidan, +x är sidan som syns till höger.

Bygg ett föremål, från repots rot:

    PYTHONPATH=models python3 models/saker/lykta.py | npx -y sculta-3d eval --strict --scene --out /tmp/lykta.glb
    npx -y gltfpack -i /tmp/lykta.glb -o models/saker/lykta.glb -cc -kn
    python3 render/export.py saker/lykta

main.js skalar föremålet så att största måttet blir 2, så måtten i skripten är bara proportioner.
"""
from math import cos, sin, radians


def block(w, d, h, x, y, z, r, segs=6):
    """Låda med rundade lodräta hörn. z = underkant."""
    return f'box({w:g}, {d:g}, {h:g}) | bevel(vertical, {r:g}, {segs}) | move({x:g}, {y:g}, {z + h / 2:g})'


def front(w, h, d, x, y, z, r, segs=6):
    """Skiva som står upp, med rundade hörn sedda framifrån. y och z = mitten."""
    return f'box({w:g}, {h:g}, {d:g}) | bevel(vertical, {r:g}, {segs}) | rot(90, 0, 0) | move({x:g}, {y:g}, {z:g})'


def disc(r, d, x, y, z, axis='y', segs=64):
    """Rund skiva, vänd framåt (axis y), åt sidan (x) eller uppåt (z). x, y, z = mitten."""
    return f'cyl({r:g}, {d:g}, {segs}, axis={axis}, at=({x:g}, {y:g}, {z:g}))'


def tube(ps, r):
    return 'tube([' + ', '.join(f'({x:.4g}, {y:.4g}, {z:.4g})' for x, y, z in ps) + f'], r={r:g})'


def arc(f, a0, a1, n=24):
    """Punkter längs en båge: f(cos, sin) ger punkten för varje vinkel i grader."""
    return [f(cos(radians(a0 + (a1 - a0) * i / n)), sin(radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def smooth(ps, n=8):
    """Mjuk kurva genom punkterna (Catmull-Rom), för sladdar."""
    q = [ps[0], *ps, ps[-1]]
    out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for i in range(n):
            t = i / n
            out.append(tuple(0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t ** 3)
                             for A, B, C, D in zip(a, b, c, d)))
    return out + [ps[-1]]


def rounded(corners, n=8):
    """Månghörning med rundade hörn: [(x, y, radie)] blir en lista för extrude2d."""
    out = []
    for i, (x, y, r) in enumerate(corners):
        (ax, ay, _), (bx, by, _) = corners[i - 1], corners[(i + 1) % len(corners)]
        la, lb = ((ax - x) ** 2 + (ay - y) ** 2) ** 0.5, ((bx - x) ** 2 + (by - y) ** 2) ** 0.5
        p, q = (x + (ax - x) / la * r, y + (ay - y) / la * r), (x + (bx - x) / lb * r, y + (by - y) / lb * r)
        for k in range(n + 1):  # kvadratisk kurva med hörnet som styrpunkt
            t = k / n
            out.append(tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b for a, c, b in zip(p, (x, y), q)))
    return '[' + ', '.join(f'({x:.4g}, {y:.4g})' for x, y in out) + ']'


def bolt(x, y, z, h, d=0.02):
    """Cebons blixt på framsidan, h hög. y = framsidans läge, blixten sticker ut en aning. Samma form som på batteri.py."""
    p = [(0.03, 0.12), (-0.06, -0.01), (-0.005, -0.01), (-0.03, -0.12), (0.06, 0.015), (0.005, 0.015)]
    k = h / 0.24
    return f'extrude2d([{", ".join(f"({a * k:.4g}, {b * k:.4g})" for a, b in p)}], 0, {d:g}) | rot(90, 0, 0) | move({x:g}, {y + 0.005:g}, {z:g})'


def flame(h, d, x, y, z, flip=1, tilt=0):
    """En låga, h hög, med två spetsar och rund botten. Platt och vriden så att den vänder sig mot kameran. z = underkant.
    tilt 35 lutar den bakåt så att den ligger rakt mot kameran och fångar solen."""
    side = smooth([(0.02, 1.5, 0), (-0.1, 1.12, 0), (-0.34, 0.78, 0), (-0.44, 0.44, 0), (-0.3, 0.14, 0), (0, 0, 0),
                   (0.3, 0.14, 0), (0.44, 0.42, 0), (0.43, 0.72, 0), (0.33, 1.02, 0)])
    notch = smooth([(0.33, 1.02, 0), (0.25, 0.86, 0), (0.2, 1.02, 0), (0.02, 1.5, 0)])[1:-1]
    k = h / 1.5
    ps = [(a * k * flip, b * k) for a, b, _ in side + notch][::flip]
    return (f'extrude2d([{", ".join(f"({a:.4g}, {b:.4g})" for a, b in ps)}], {-d / 2:g}, {d / 2:g})'
            f' | rot({90 - tilt}, 0, 0) | rot(0, 0, 45) | move({x:g}, {y:g}, {z:g})')
