"""Sjukhuset som Sculta-modell. Bygg om (se också models/CREDITS.md):

    python3 models/sjukhus.py | npx -y sculta-3d eval --strict --scene --out /tmp/sjukhus.glb
    npx -y gltfpack -i /tmp/sjukhus.glb -o models/sjukhus.glb -cc -kn

Boxen går från x -7.5 till 7.5 och y -4.88 till 4.88. Hjälpfunktioner och namnregler: sculta.py.
"""
from sculta import put, box, pts, floors, volume, emit

# Huvudkropp: tre våningar, tornet korsar mitten. Entrén sitter till vänster på framsidan.
mx = [-4.5, -3.7, -2.9, -2.1, 2.1, 2.9, 3.7, 4.5]
main_x = floors(range(3), mx, skip={(-3.7, -1, 0), (-2.9, -1, 0)})
main_y = floors(range(3), [-0.85, 0, 0.85], sides=(-1,)) + floors([2], [-0.85, 0, 0.85], sides=(1,))
volume('main', 10, 3.4, 4.2, 0, 0, main_x, main_y)
# Tornet: sex våningar. Nedre tre våningarna på gavlarna döljs av huvudkroppen. Korset tar översta våningen fram.
ty = [-4.4, -3.52, -2.64, -1.76, -0.88, 0, 0.88, 1.76, 2.64, 3.52, 4.4]
tower_x = floors(range(6), [-0.95, 0, 0.95], skip={(a, -1, 5) for a in (-0.95, 0, 0.95)})
tower_y = [(a, s, f) for a, s, f in floors(range(6), ty) if f >= 3 or abs(a) > 2.1]
volume('tower', 3.4, 9.6, 8.4, 0, 0, tower_x, tower_y)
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

# ---------- Detaljer ----------
# Fönsterbleck under varje fönster och våningsband runt tornet och huvudkroppen
def sills(w, d, holes_x, holes_y):
    z = lambda f: f * 1.4 + 0.42 - 0.025
    if holes_x:
        put('sills', 'box(0.62, 0.1, 0.05, at=' + pts([(hx, s * (d / 2 + 0.04), z(f)) for hx, s, f in holes_x]) + ')')
    if holes_y:
        put('sills', 'box(0.1, 0.62, 0.05, at=' + pts([(s * (w / 2 + 0.04), hy, z(f)) for hy, s, f in holes_y]) + ')')


sills(10, 3.4, main_x, main_y)
sills(3.4, 9.6, tower_x, tower_y)
put('bands', 'box(3.5, 9.7, 0.07, at=' + pts([(0, 0, f * 1.4) for f in range(1, 6)]) + ')')
put('bands', 'box(10.1, 3.5, 0.07, at=' + pts([(0, 0, f * 1.4) for f in (1, 2)]) + ')')
# Tornets hörn: lisener som går hela vägen upp
put('bands', 'box(0.22, 0.22, 8.3, at=' + pts([(sx * 1.7, sy * 4.8, 4.15) for sx in (-1, 1) for sy in (-1, 1)]) + ')')

# AKUT i ljus på skärmtakets framkant
put('akut_light', 'text3d("AKUT", height=0.15, depth=0.03) | rot(90, 0, 0) | align(x, center, -3.3) | align(y, max, -3.6) | align(z, center, 1.55)')
# Hytt med ruta och blåljus på ambulansen
put('ambulance_glass', box(0.5, 0.04, 0.18, -3.3, -3.59, 0.3))

# Helikopterplattan: räcke runt, trappa ner mot hisstoppet och en vindstrut
put('heli_rail', 'pipe(1.62, 1.58, 0.04, segs=64, at=(0, 0, 9.22))')
put('heli_rail', 'cyl(0.025, 0.28, segs=6, at=[(1.6 * cos(i * pi / 6), 1.6 * sin(i * pi / 6), 9.08) for i in range(12)])')
put('heli_rail', 'box(0.6, 0.3, 0.12, at=' + pts([(0, -1.7 - 0.3 * i, 8.82 - 0.14 * i) for i in range(3)]) + ')')
put('windsock', 'cyl(0.03, 1.1, segs=8, at=(1.35, -4.3, 8.95))')
put('windsock', 'cone(0.11, 0.05, 0.55, segs=12) | rot(0, 90, 0) | move(1.65, -4.3, 9.4)')
# Ventilationshuvar på maskinrummet
put('roof_plant', 'cyl(0.14, 0.5, segs=16, at=[(-0.7, 3.4, 9.65), (0.7, 3.4, 9.65)])')
put('roof_plant', 'cyl(0.2, 0.06, segs=16, at=[(-0.7, 3.4, 9.93), (0.7, 3.4, 9.93)])')

# Takfönster på flygeln
put('wing_light', 'sphere(0.26, segs=16, at=[(5.6, -0.7, 2.18), (5.6, 0.7, 2.18), (6.6, 0, 2.18)]) | cut(box(4, 4, 1, at=(5.9, 0, 1.68)))')

# Parkering bakom huvudkroppen, öster om tornet
def car(x, y):
    put('cars', box(0.5, 1.0, 0.3, x, y, 0.08) + ' | add(' + box(0.44, 0.55, 0.22, x, y + 0.05, 0.38) + ')')
    put('cars', f'cyl(0.09, 0.54, segs=10, axis=x, at=[({x}, {y - 0.33}, 0.09), ({x}, {y + 0.33}, 0.09)])')


for x in (2.55, 3.35, 4.45):
    car(x, 3.3)
put('cars', 'box(0.04, 1.2, 0.01, at=' + pts([(x, 3.3, 0) for x in (2.15, 2.95, 3.75, 4.05, 4.85)]) + ')')  # parkeringslinjer
# Trädgård bakom huvudkroppen, väster om tornet: häck runt, bänkar och buskar
put('garden', box(2.6, 0.18, 0.35, -3.4, 4.55, 0) + ' | add(' + box(0.18, 2.4, 0.35, -4.6, 3.4, 0) + ')')
put('garden', 'box(0.7, 0.24, 0.06, at=[(-3.9, 3.0, 0.32), (-2.7, 3.0, 0.32)])')
put('garden', 'box(0.06, 0.06, 0.3, at=[(-4.2, 3.0, 0.15), (-3.6, 3.0, 0.15), (-3.0, 3.0, 0.15), (-2.4, 3.0, 0.15)])')
put('garden', 'sphere(0.32, segs=12, at=[(-4.1, 4.0, 0.3), (-3.3, 4.1, 0.34), (-2.5, 3.9, 0.3)])')
# Staket mot vägen framför aggregatet och tanken
put('fence', 'box(0.05, 0.05, 0.7, at=' + pts([(-7.4 + 0.4 * i, -1.3, 0.35) for i in range(4)]) + ')')
put('fence', 'box(1.3, 0.04, 0.05, at=[(-6.8, -1.3, 0.35), (-6.8, -1.3, 0.62)])')

emit()
