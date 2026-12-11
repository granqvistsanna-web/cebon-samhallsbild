"""Sjukhuset som Sculta-skript. Skriver Sculta-Pipe till stdout:

    python3 models/sjukhus.py | npx -y sculta-3d eval --strict --scene --out models/sjukhus.glb

Varför Python: Sculta-Pipe har bara en `for` och inget `if` i listor, och en lista blir ingen del.
Sculta är Z upp och -y är framsidan mot kameran (blir +z i GLB).
Boxen går från x -7.5 till 7.5 och y -4.95 till 4.95, så sidan skalar modellen 1:1 och centrerar den.
Delarnas namn styr materialet i main.js: *_window/*_light lyser vid strömavbrott, *_roof mörkt tak,
*_solar solpanel, *_plinth sockel, *_helipad helikopterplatta, allt annat lera.
"""
parts = {}


def put(name, expr):
    parts.setdefault(name, []).append(expr)


def box(sx, sy, sz, x, y, z):  # z = underkant, inte mitt
    return f'box({sx:g}, {sy:g}, {sz:g}, at=({x:g}, {y:g}, {z + sz / 2:g}))'


def pts(ps):
    return '[' + ', '.join(f'({x:g}, {y:g}, {z:g})' for x, y, z in ps) + ']'


FL, WW, WH, SILL, INSET = 1.4, 0.52, 0.78, 0.42, 0.09  # våning, fönster bredd/höjd, bröstning, djup


def volume(name, w, d, h, x, y, holes_x, holes_y):
    """En husvolym med sockel, inskurna fönster, mörkt tak och låg takkant.
    holes_x: fönster på fram/baksidan [(x, sida, våning)], holes_y: på gavlarna [(y, sida, våning)]."""
    v = box(w, d, h, x, y, 0)
    if holes_x:
        v += f' | cut(box({WW}, {2 * INSET}, {WH}, at={pts([(hx, y + s * d / 2, f * FL + SILL + WH / 2) for hx, s, f in holes_x])}))'
    if holes_y:
        v += f' | cut(box({2 * INSET}, {WW}, {WH}, at={pts([(x + s * w / 2, hy, f * FL + SILL + WH / 2) for hy, s, f in holes_y])}))'
    put(name, v)
    # Glas längst in i nischen. Lyser orange när batteriet tar över (hela sjukhuset har batteri).
    if holes_x:
        put(name + '_window', f'box({WW - 0.04}, 0.04, {WH - 0.04}, at={pts([(hx, y + s * (d / 2 - INSET), f * FL + SILL + WH / 2) for hx, s, f in holes_x])})')
    if holes_y:
        put(name + '_window', f'box(0.04, {WW - 0.04}, {WH - 0.04}, at={pts([(x + s * (w / 2 - INSET), hy, f * FL + SILL + WH / 2) for hy, s, f in holes_y])})')
    put('base_plinth', box(w + 0.06, d + 0.06, 0.22, x, y, 0))
    put('roofs_roof', box(w - 0.02, d - 0.02, 0.06, x, y, h))
    put('parapet', box(w + 0.16, d + 0.16, 0.3, x, y, h - 0.04) + f' | cut({box(w - 0.04, d - 0.04, 1, x, y, h)})')


def floors(fs, xs, sides=(-1, 1), skip=()):
    return [(a, s, f) for f in fs for s in sides for a in xs if (a, s, f) not in skip]


# Huvudkropp: tre våningar, tornet korsar mitten. Entrén sitter till vänster på framsidan.
mx = [-4.5, -3.7, -2.9, -2.1, 2.1, 2.9, 3.7, 4.5]
volume('main', 10, 3.4, 4.2, 0, 0,
       floors(range(3), mx, skip={(-3.7, -1, 0), (-2.9, -1, 0)}),
       floors(range(3), [-0.85, 0, 0.85], sides=(-1,)) + floors([2], [-0.85, 0, 0.85], sides=(1,)))
# Tornet: sex våningar. Nedre tre våningarna på gavlarna döljs av huvudkroppen. Korset tar översta våningen fram.
ty = [-4.4, -3.52, -2.64, -1.76, -0.88, 0, 0.88, 1.76, 2.64, 3.52, 4.4]
volume('tower', 3.4, 9.6, 8.4, 0, 0,
       floors(range(6), [-0.95, 0, 0.95], skip={(a, -1, 5) for a in (-0.95, 0, 0.95)}),
       [(a, s, f) for a, s, f in floors(range(6), ty) if f >= 3 or abs(a) > 2.1])
# Rundad dagvårdsflygel österut med ett glasband runt gaveln
put('wing', box(1.0, 3, 2.1, 5.38, 0, 0) + ' | add(cyl(1.5, 2.1, segs=48, at=(5.88, 0, 1.05)))')
put('wing_window', 'pipe(1.52, 1.42, 0.62, segs=48, at=(5.88, 0, 1.0)) | cut(box(3.2, 3.2, 2, at=(4.28, 0, 1)))')
put('wing_window', box(0.9, 0.04, 0.62, 5.45, -1.52, 0.69))
put('wing_window', box(0.9, 0.04, 0.62, 5.45, 1.52, 0.69))
put('base_plinth', 'cyl(1.53, 0.22, segs=48, at=(5.88, 0, 0.11))')
put('roofs_roof', 'cyl(1.48, 0.06, segs=48, at=(5.88, 0, 2.13))')
put('parapet', box(0.9, 3.16, 0.3, 5.43, 0, 2.06) + ' | add(cyl(1.62, 0.3, segs=48, at=(5.88, 0, 2.21))) | cut(cyl(1.47, 1, segs=48, at=(5.88, 0, 2.6))) | cut(' + box(1.2, 2.94, 1, 5.3, 0, 2.1) + ')')
# Mullioner i glasbandet
put('wing', 'box(0.06, 0.06, 0.62, at=[' + ', '.join(f'({5.88 + 1.52 * c:.3f}, {1.52 * s:.3f}, 1.0)' for c, s in [(0.5, -0.866), (0.866, -0.5), (1, 0), (0.866, 0.5), (0.5, 0.866)]) + '])')

# Entré: djup nisch med glasdörrar, tjockt skärmtak på två runda pelare, kors på framkanten
put('main', 'cut(' + box(1.5, 1.0, 1.3, -3.3, -1.7, 0) + ')')  # läggs på huvudkroppen nedan
put('entrance_window', box(1.3, 0.05, 1.15, -3.3, -1.25, 0.05))
put('canopy', box(2.6, 2.0, 0.2, -3.3, -2.6, 1.45))
put('canopy', 'cyl(0.09, 1.45, segs=16, at=[(-4.35, -3.3, 0.725), (-2.25, -3.3, 0.725)])')
put('cross_light', box(0.16, 0.06, 0.5, -3.3, -3.62, 1.68) + ' | add(' + box(0.5, 0.06, 0.16, -3.3, -3.62, 1.85) + ')')
put('canopy', box(0.7, 0.08, 0.7, -3.3, -3.56, 1.58))  # skylten bakom korset
# Ambulans under skärmtaket, nosen ut
put('ambulance', box(0.56, 1.05, 0.56, -3.3, -2.75, 0.12) + ' | add(' + box(0.56, 0.32, 0.36, -3.3, -3.42, 0.12) + ')')
put('ambulance', 'cyl(0.1, 0.62, segs=12, axis=x, at=[(-3.3, -2.45, 0.12), (-3.3, -3.35, 0.12)])')
put('ambulance_light', box(0.4, 0.12, 0.06, -3.3, -3.12, 0.68))
# Planteringar längs framsidan till höger
put('planters', 'box(1.4, 0.45, 0.32, at=[(2.5, -2.15, 0.16), (4.2, -2.15, 0.16)])')
put('planters', 'sphere(0.3, segs=12, at=[(2.15, -2.15, 0.46), (2.8, -2.15, 0.44), (3.9, -2.15, 0.46), (4.5, -2.15, 0.43)])')

# Huvudkroppens tak: solpaneler i två rader och två fläktaggregat
for x in (-4.2, -3.0, 2.95, 4.15):
    for y in (-0.75, 0.6):
        put('roof_solar', f'box(1.05, 0.72, 0.05) | rot(-18, 0, 0) | move({x}, {y}, 4.5)')
put('roof_plant', box(1.1, 0.8, 0.55, -2.4, 0.95, 4.26) + ' | add(' + box(1.1, 0.8, 0.55, 2.4, 0.95, 4.26) + ')')
put('roof_plant', 'cyl(0.22, 0.06, segs=24, at=[(-2.65, 0.95, 4.84), (-2.15, 0.95, 4.84), (2.15, 0.95, 4.84), (2.65, 0.95, 4.84)])')
# Tornets tak: maskinrum och hisstopp, helikopterplatta i mitten
put('roof_plant', box(2.4, 1.8, 1.0, 0, 3.4, 8.4) + ' | add(' + box(1.0, 1.1, 0.7, 0, -3.6, 8.4) + ')')
put('roof_plant', 'box(2.44, 0.05, 0.06, at=[(0, 2.48, 8.65), (0, 2.48, 8.85), (0, 2.48, 9.05), (0, 2.48, 9.25)])')  # galler
put('heli_legs', 'box(0.16, 0.16, 0.45, at=[(-0.9, -0.9, 8.62), (-0.9, 0.9, 8.62), (0.9, -0.9, 8.62), (0.9, 0.9, 8.62)])')
put('pad_helipad', 'cyl(1.55, 0.12, segs=64, at=(0, 0, 8.9))')
put('heli_mark', 'pipe(1.24, 1.1, 0.03, segs=64, at=(0, 0, 8.975))')
put('heli_mark', 'box(0.16, 0.95, 0.03, at=[(-0.32, 0, 8.975), (0.32, 0, 8.975)])')
put('heli_mark', 'box(0.5, 0.15, 0.03, at=(0, 0, 8.975))')
put('helipad_light', 'cyl(0.06, 0.1, segs=8, at=[(1.45 * cos(i * pi / 4), 1.45 * sin(i * pi / 4), 9.01) for i in range(8)])')
# Stort kors högst upp på tornets framsida
put('cross_light', box(0.38, 0.07, 1.15, 0, -4.83, 7.1) + ' | add(' + box(1.15, 0.07, 0.38, 0, -4.83, 7.48) + ')')

# Reservaggregat med galler och avgasrör (röken i main.js sitter vid x -6.9, y 1.9), dieseltank framför
put('generator', box(1.4, 2.2, 1.3, -6.8, 1.2, 0) + ' | cut(box(1.0, 0.12, 0.06, at=[(-6.8, 0.1, 0.5), (-6.8, 0.1, 0.65), (-6.8, 0.1, 0.8), (-6.8, 0.1, 0.95)]))')
put('generator', box(1.5, 2.3, 0.1, -6.8, 1.2, 1.3))
put('exhaust', 'cyl(0.09, 0.85, segs=12, at=(-6.9, 1.9, 1.82))')
put('tank', 'cyl(0.32, 1.0, segs=24, axis=y, at=(-6.8, -0.55, 0.52))')
put('tank', box(0.6, 0.12, 0.22, -6.8, -0.9, 0) + ' | add(' + box(0.6, 0.12, 0.22, -6.8, -0.2, 0) + ')')

for name, exprs in parts.items():
    first, rest = exprs[0], exprs[1:]
    if name == 'main':  # huvudkroppen: entrénischen skärs ur
        print(f'{name} = {first} | ' + ' | '.join(rest))
    else:
        print(f'{name} = {first}' + ''.join(f' | add({e})' for e in rest))
