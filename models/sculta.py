"""Gemensamt för platsernas Sculta-modeller (sjukhus.py, foretag.py). Skripten skriver Sculta-Pipe till stdout.

Varför Python: Sculta-Pipe har bara en `for` och inget `if` i listor, och en lista blir ingen del.
Sculta är Z upp och -y är framsidan mot kameran (blir +z i GLB).
Sidan skalar modellen så att den största av bredd och djup blir 15, och centrerar boxen på plattan.
Gör därför boxen 15 bred och centrerad, så blir skalan 1 och allt hamnar där platshållaren stod.
Delarnas namn styr materialet i main.js: *_window/*_light lyser orange vid strömavbrott (har batteri),
*_glass är fönster utan batteri (släcks), *_roof mörkt tak, *_solar, *_plinth, *_helipad. Resten blir lera.
"""
parts = {}


def put(name, expr):
    parts.setdefault(name, []).append(expr)


def box(sx, sy, sz, x, y, z):  # z = underkant, inte mitt
    return f'box({sx:g}, {sy:g}, {sz:g}, at=({x:g}, {y:g}, {z + sz / 2:g}))'


def pts(ps):
    return '[' + ', '.join(f'({x:g}, {y:g}, {z:g})' for x, y, z in ps) + ']'


def floors(fs, xs, sides=(-1, 1), skip=()):
    return [(a, s, f) for f in fs for s in sides for a in xs if (a, s, f) not in skip]


def volume(name, w, d, h, x, y, holes_x, holes_y, lit=True, fl=1.4, ww=0.52, wh=0.78, sill=0.42, inset=0.09):
    """En husvolym med sockel, inskurna fönster, mörkt tak och låg takkant.
    holes_x: fönster på fram/baksidan [(x, sida, våning)], holes_y: på gavlarna [(y, sida, våning)].
    lit: glaset lyser vid strömavbrott (huset har batteri), annars släcks det."""
    zc = lambda f: f * fl + sill + wh / 2
    v = box(w, d, h, x, y, 0)
    if holes_x:
        v += f' | cut(box({ww:g}, {2 * inset:g}, {wh:g}, at={pts([(hx, y + s * d / 2, zc(f)) for hx, s, f in holes_x])}))'
    if holes_y:
        v += f' | cut(box({2 * inset:g}, {ww:g}, {wh:g}, at={pts([(x + s * w / 2, hy, zc(f)) for hy, s, f in holes_y])}))'
    put(name, v)
    glass = name + ('_window' if lit else '_glass')  # glaset längst in i nischen
    if holes_x:
        put(glass, f'box({ww - 0.04:g}, 0.04, {wh - 0.04:g}, at={pts([(hx, y + s * (d / 2 - inset), zc(f)) for hx, s, f in holes_x])})')
    if holes_y:
        put(glass, f'box(0.04, {ww - 0.04:g}, {wh - 0.04:g}, at={pts([(x + s * (w / 2 - inset), hy, zc(f)) for hy, s, f in holes_y])})')
    put('base_plinth', box(w + 0.06, d + 0.06, 0.22, x, y, 0))
    put('roofs_roof', box(w - 0.02, d - 0.02, 0.06, x, y, h))
    put('parapet', box(w + 0.16, d + 0.16, 0.3, x, y, h - 0.04) + f' | cut({box(w - 0.04, d - 0.04, 1, x, y, h)})')


def emit():
    """Skriver delarna. Uttryck som börjar med cut( skär ur delen, resten läggs till."""
    for name, (first, *rest) in parts.items():
        print(f'{name} = {first}' + ''.join(f' | {e}' if e.startswith('cut(') else f' | add({e})' for e in rest))
