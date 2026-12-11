"""Militärbasen som Sculta-modell. Bygg om (se också models/CREDITS.md):

    python3 models/militarbas.py | npx -y sculta-3d eval --strict --scene --out /tmp/militarbas.glb
    npx -y gltfpack -i /tmp/militarbas.glb -o models/militarbas.glb -cc -kn

Samma innehåll som platshållaren: ledningscentralen har batteri (fönstren lyser), hangarerna har inget och inga fönster.
Stängslet (radie 7.5) bestämmer boxen: x och y från -7.5 till 7.5, så skalan blir 1. Grinden vetter mot vägen (x+, y-).
Kvar i main.js: batteriet vid x 3.8, y -4.4, reservaggregatet i jämförelsen vid x -4.6, y 5.2 (rök 1.8 upp),
och radarn som snurrar ovanpå masten vid x -6, y -2.5. Den står på LIFT + 7.25, modellen på LIFT + 0.22: plattformen slutar på z 7.03.
Hjälpfunktioner och namnregler: sculta.py. *_camo blir hangarernas grågröna färg.
"""
from math import cos, sin, radians, atan2, degrees, hypot
from sculta import parts, put, box, pts, volume, emit


def poly(name, ps, z0, z1):
    """En platta från en polygon [(x, y)] mellan z0 och z1."""
    put(name, 'extrude2d([' + ', '.join(f'({x:g}, {y:g})' for x, y in ps) + f'], {z0:g}, {z1:g})')


# ---------- Hangarerna: halvcylindrar längs x med ribbor, porten på ytterkortsidan. Inget batteri, inga fönster ----------
HY, HR, HL = 2.3, 1.45, 5.2
for cx, s in ((-3.0, -1), (3.0, 1)):  # s pekar mot porten
    end = cx + s * HL / 2
    put('hangars_camo', f'cyl({HR}, {HL}, segs=48, axis=x, at=({cx}, {HY}, 0))')
    put('base_plinth', box(HL + 0.1, 2 * HR + 0.1, 0.12, cx, HY, 0))
    # Porten: en nisch i gaveln med tre mörka skjutportar, skena ovanför
    put('hangars_camo', f'cut({box(0.16, 1.86, 1.12, end, HY, 0.08)})')
    put('hangar_doors_roof', 'box(0.06, 0.6, 1.06, at=' + pts([(end - s * 0.05, HY + dy, 0.61) for dy in (-0.61, 0, 0.61)]) + ')')
    put('hangar_doors_roof', box(0.12, 2.1, 0.1, end + s * 0.02, HY, 1.2))
    put('hangar_doors', 'box(0.03, 0.5, 0.04, at=' + pts([(end - s * 0.015, HY + dy, z) for dy in (-0.61, 0, 0.61) for z in (0.45, 0.85)]) + ')')
    # Gavelns kant och ribbor runt valvet
    for x in [cx - HL / 2 + 0.06 + i * (HL - 0.12) / 7 for i in range(8)]:
        put('hangar_ribs', f'torus({HR + 0.01:g}, 0.035, segs=32) | rot(0, 90, 0) | move({x:g}, {HY}, 0)')
    # Liten entré på långsidan mot plattan, med dörr och lampa
    put('hangars_camo', box(0.7, 0.55, 0.95, cx - s * 1.2, HY - HR + 0.1, 0))
    put('hangar_doors_roof', box(0.4, 0.04, 0.72, cx - s * 1.2, HY - HR - 0.19, 0.1))
    put('porch_roof', box(0.85, 0.66, 0.06, cx - s * 1.2, HY - HR + 0.07, 0.95))
    # Ventilationshuvar på krönet
    put('vents', 'cyl(0.09, 0.25, segs=12, at=' + pts([(cx + d, HY, HR + 0.08) for d in (-1.3, 1.3)]) + ')')
    put('vents', 'cyl(0.16, 0.05, segs=16, at=' + pts([(cx + d, HY, HR + 0.22) for d in (-1.3, 1.3)]) + ')')
put('hangars_camo', f'cut(box(12, 4, 2, at=(0, {HY}, -1)))')
put('hangar_ribs', f'cut(box(12, 4, 2, at=(0, {HY}, -1)))')
# Målade nummer ovanför portarna
for cx, s, t in ((-3.0, -1, '1'), (3.0, 1, '2')):
    put('hangar_doors', f'text3d("{t}", height=0.22, depth=0.02) | rot(90, 0, {s * 90 + 180}) | align(x, {"max" if s < 0 else "min"}, {cx + s * HL / 2:g}) | align(y, center, {HY}) | align(z, center, 1.32)')

# ---------- Ledningscentralen: har batteri, fönsterband som lyser, solpaneler på taket ----------
CX, CY, CW, CD, CH = -1, -4.4, 6.4, 2.6, 2.6
fx = [-3.6, -2.85, -2.1, 0.1, 0.85, 1.6]
bx = [-3.6, -2.85, -2.1, -1.35, -0.6, 0.15, 0.9, 1.65]
volume('hq', CW, CD, CH, CX, CY, [(x, -1, 0) for x in fx] + [(x, 1, 0) for x in bx],
       [(CY + d, s, 0) for d in (-0.55, 0.55) for s in (-1, 1)], ww=0.6, wh=0.6, sill=1.0)
put('bands', box(CW + 0.1, CD + 0.1, 0.06, CX, CY, 0.92))  # fönsterbleck runt huset
# Entré mitt på framsidan: nisch med glasdörr, tjockt skärmtak på två pelare med skylt som lyser
EY = CY - CD / 2
put('hq', 'cut(' + box(1.1, 0.4, 1.5, CX, EY, 0.12) + ')')
put('entrance_window', box(1.0, 0.04, 1.44, CX, EY + 0.18, 0.12))
put('canopy', box(2.0, 1.0, 0.22, CX, EY - 0.4, 1.65))
put('canopy', 'cyl(0.06, 1.65, segs=12, at=' + pts([(CX + d, EY - 0.78, 0.825) for d in (-0.85, 0.85)]) + ')')
put('sign_light', f'text3d("LEDNINGSCENTRAL", height=0.11, depth=0.02) | rot(90, 0, 0) | align(x, center, {CX}) | align(y, max, {EY - 0.9:g}) | align(z, center, 1.76)')
put('steps', box(1.5, 0.5, 0.06, CX, EY - 0.25, 0) + ' | add(' + box(1.3, 0.3, 0.06, CX, EY - 0.15, 0.06) + ')')
put('path_plinth', box(4.25, 0.5, 0.025, 0.625, EY - 0.5, 0))  # gång längs framsidan och upp på östra sidan till plattan
put('path_plinth', box(0.45, 3.9, 0.025, 2.55, -4.5, 0))
# Taket: solpaneler i två rader, aggregat, antennmast och en liten parabol
for x in (-3.5, -2.35, 0.5, 1.65):
    for y in (CY - 0.6, CY + 0.35):
        put('roof_solar', f'box(1.0, 0.7, 0.05) | rot(-18, 0, 0) | move({x}, {y:g}, {CH + 0.3:g})')
put('roof_plant', box(1.0, 0.8, 0.5, -1.0, CY + 0.6, CH))
put('roof_plant', 'cyl(0.2, 0.05, segs=20, at=' + pts([(-1.25, CY + 0.6, CH + 0.52), (-0.75, CY + 0.6, CH + 0.52)]) + ')')
put('antenna', box(0.3, 0.3, 0.12, 1.85, CY + 0.95, CH) + f' | add(cyl(0.04, 2.4, segs=8, at=(1.85, {CY + 0.95:g}, {CH + 1.25:g})))')
put('antenna', 'box(0.7, 0.03, 0.03, at=' + pts([(1.85, CY + 0.95, CH + z) for z in (1.6, 2.0, 2.4)]) + ')')
put('antenna', f'cyl(0.025, 1.6, segs=6, at=(-3.9, {CY + 1.0:g}, {CH + 0.8:g}))')  # spröt i andra hörnet
put('dish', f'cyl(0.05, 0.4, segs=8, at=(-1.0, {CY - 0.55:g}, {CH + 0.2:g}))')
put('dish', f'cone(0.05, 0.36, 0.14, segs=24) | rot(-50, 0, 0) | move(-1.0, {CY - 0.65:g}, {CH + 0.55:g})')
# Flaggstång vid entrén, flaggan i takets mörka färg
put('flagpole', box(0.36, 0.36, 0.1, -3.4, -6.35, 0) + ' | add(cyl(0.035, 4.0, segs=10, at=(-3.4, -6.35, 2.05)))'
    + ' | add(sphere(0.06, segs=10, at=(-3.4, -6.35, 4.08)))')
put('flag_roof', box(0.66, 0.025, 0.42, -3.05, -6.35, 3.55))

# ---------- Radarmasten: fackverk, plattform på z 7.03 under den snurrande radarn ----------
MX, MY, ML, MT = -6.0, -2.5, 0.2, 6.78  # benens halva avstånd, plattformens underkant
put('mast', box(0.9, 0.9, 0.2, MX, MY, 0))
put('mast', 'box(0.06, 0.06, ' + f'{MT - 0.1:g}' + ', at=' + pts([(MX + sx * ML, MY + sy * ML, (MT + 0.1) / 2) for sx in (-1, 1) for sy in (-1, 1)]) + ')')
bays = 7
bh = (MT - 0.2) / bays
put('mast', 'box(0.44, 0.04, 0.04, at=' + pts([(MX, MY + sy * ML, 0.2 + i * bh) for i in range(1, bays) for sy in (-1, 1)]) + ')')
put('mast', 'box(0.04, 0.44, 0.04, at=' + pts([(MX + sx * ML, MY, 0.2 + i * bh) for i in range(1, bays) for sx in (-1, 1)]) + ')')
ang, ln = degrees(atan2(2 * ML, bh)), hypot(2 * ML, bh)
for i in range(bays):
    z, d = 0.2 + (i + 0.5) * bh, (-1) ** i
    for sy in (-1, 1):
        put('mast', f'box(0.03, 0.03, {ln:g}) | rot(0, {d * ang:g}, 0) | move({MX}, {MY + sy * ML:g}, {z:g})')
    for sx in (-1, 1):
        put('mast', f'box(0.03, 0.03, {ln:g}) | rot({d * ang:g}, 0, 0) | move({MX + sx * ML:g}, {MY}, {z:g})')
# Stege på sidan mot kameran
put('mast', 'box(0.03, 0.03, ' + f'{MT - 0.2:g}' + ', at=' + pts([(MX + ML + 0.08, MY + d, (MT + 0.2) / 2) for d in (-0.12, 0.12)]) + ')')
put('mast', 'box(0.1, 0.25, 0.025, at=' + pts([(MX + ML + 0.06, MY, 0.5 + 0.3 * i) for i in range(21)]) + ')')
# Plattformen med räcke
put('platform_roof', box(1.6, 1.6, 0.25, MX, MY, MT))
put('platform', 'cyl(0.025, 0.28, segs=6, at=' + pts([(MX + sx * 0.76, MY + sy * 0.76, MT + 0.25 + 0.14) for sx in (-1, 0, 1) for sy in (-1, 0, 1) if (sx, sy) != (0, 0)]) + ')')
put('platform', box(1.56, 1.56, 0.035, MX, MY, MT + 0.5) + ' | cut(' + box(1.48, 1.48, 1, MX, MY, MT) + ')')

# ---------- Radarkupolen på rund sockel ----------
RX, RY = -5.25, -3.95
put('radome', f'cyl(0.85, 0.55, segs=40, at=({RX}, {RY}, 0.275))')
put('radome', f'sphere(0.8, segs=40) | scale(1, 1, 1.12) | move({RX}, {RY}, 0.55) | cut(box(2, 2, 1, at=({RX}, {RY}, 0.05)))')
put('radome', f'torus(0.82, 0.04, segs=40, at=({RX}, {RY}, 0.57))')
put('radome_door_roof', box(0.4, 0.06, 0.45, RX + 0.45, RY - 0.72, 0.05))

# ---------- Stängsel: stolpar, två trådar och taggtråd på inåtlutade armar. Grinden mot vägen ----------
FR, GATE, STEP = 7.45, -42, 6  # stolparnas radie, grindens mitt i grader, stolpavstånd i grader
angles = [a for a in range(-180, 180, STEP) if not GATE - 9 <= a <= GATE + 9]
put('fence', 'cyl(0.045, 0.95, segs=8, at=' + pts([(FR * cos(radians(a)), FR * sin(radians(a)), 0.475) for a in angles]) + ')')
for a in angles:
    put('fence', f'box(0.025, 0.025, 0.32, at=(0, 0, 0.16)) | rot(0, -32, 0) | rot(0, 0, {a}) | move({FR * cos(radians(a)):.3f}, {FR * sin(radians(a)):.3f}, 0.92)')
put('fence', 'pipe(7.5, 7.47, 0.03, segs=128, at=[(0, 0, 0.42), (0, 0, 0.8)])')
put('fence', 'pipe(7.3, 7.28, 0.025, segs=128, at=(0, 0, 1.17))')
put('fence', f'cut(box(1.2, 2.95, 3) | rot(0, 0, {GATE}) | move({7.4 * cos(radians(GATE)):.3f}, {7.4 * sin(radians(GATE)):.3f}, 0.5))')
gp = [(7.42 * cos(radians(a)), 7.42 * sin(radians(a))) for a in (GATE - 12, GATE + 12)]
put('gateposts', 'box(0.16, 0.16, 1.25, at=' + pts([(x, y, 0.625) for x, y in gp]) + ')')
put('gateposts_roof', 'box(0.22, 0.22, 0.06, at=' + pts([(x, y, 1.25) for x, y in gp]) + ')')

# ---------- Infart, vaktkur och bom ----------
g, gx, gy = radians(GATE), cos(radians(GATE)), sin(radians(GATE))
tx, ty = -gy, gx  # tvärs vägen
o = (8.45 * gx, 8.45 * gy)
poly('road_plinth', [(o[0] - 0.6 * tx, o[1] - 0.6 * ty), (o[0] + 0.6 * tx, o[1] + 0.6 * ty), (5.95, -4.55), (5.95, -2.6),
                     (4.75, -2.6), (4.75, -5.05)], 0, 0.03)
put('road_lines', 'box(0.05, 0.3, 0.012, at=' + pts([(5.35, y, 0.03) for y in (-4.4, -3.8, -3.2)]) + ')')
# Vaktkuren: fönster runt om (släcks, inget batteri), skärmtak, dörr mot vägen
KX, KY = 6.2, -2.85
put('booth', box(0.72, 0.72, 1.2, KX, KY, 0) + ' | cut(box(0.8, 0.5, 0.45, at=' + pts([(KX, KY, 0.92)]) + '))'
    + ' | cut(box(0.5, 0.8, 0.45, at=' + pts([(KX, KY, 0.92)]) + '))')
put('booth_glass', box(0.68, 0.46, 0.43, KX, KY, 0.7) + ' | add(' + box(0.46, 0.68, 0.43, KX, KY, 0.7) + ')')
put('booth_roof', box(0.95, 0.95, 0.07, KX, KY, 1.2))
put('booth', box(0.04, 0.34, 0.68, KX - 0.37, KY + 0.12, 0))
put('base_plinth', box(0.8, 0.8, 0.1, KX, KY, 0))
# Bommen: stolpe med motvikt, randig arm tvärs vägen och ett stöd på andra sidan
put('barrier', box(0.16, 0.16, 0.8, 6.08, -3.65, 0) + ' | add(' + box(0.3, 0.12, 0.14, 6.22, -3.65, 0.7) + ')')
put('barrier', box(1.3, 0.05, 0.06, 5.38, -3.65, 0.74))
put('barrier_roof', 'box(0.16, 0.06, 0.07, at=' + pts([(x, -3.65, 0.77) for x in (5.85, 5.5, 5.15, 4.8)]) + ')')
put('barrier', box(0.06, 0.06, 0.66, 4.75, -3.65, 0) + ' | add(' + box(0.06, 0.16, 0.06, 4.75, -3.65, 0.66) + ')')
# Sandsäckar framför kuren
put('sandbags', 'cyl(0.09, 0.34, segs=10, axis=y, at=' + pts([(6.7, KY + dy, z) for dy, z in ((-0.35, 0.09), (0, 0.09), (0.35, 0.09), (-0.17, 0.25), (0.17, 0.25))]) + ') | scale(1, 1, 0.9)')

# ---------- Plattan mellan husen: betong med linjer, ramper till portarna ----------
put('apron_plinth', box(10.0, 3.4, 0.03, 0.95, -0.95, 0))
put('apron_plinth', box(0.95, 2.9, 0.03, 6.08, 2.05, 0))
put('apron_plinth', box(0.95, 2.9, 0.03, -6.08, 2.05, 0))
L, T = 0.05, 0.045
put('apron_lines', box(9.8, L, T, 0.95, 0.55, 0) + ' | add(' + box(9.8, L, T, 0.95, -2.45, 0) + ')')
put('apron_lines', 'box(0.4, ' + f'{L:g}, {T:g}' + ', at=' + pts([(-3.4 + 0.7 * i, -1.0, T / 2) for i in range(13)]) + ')')  # streckad mittlinje
put('apron_lines', 'box(' + f'{L:g}' + ', 1.0, ' + f'{T:g}' + ', at=' + pts([(x, -1.85, T / 2) for x in (-3.7, -1.5, 0.7, 2.9)]) + ')')  # p-rutor
put('apron_lines', 'box(0.5, ' + f'{L:g}, {T:g}' + ', at=' + pts([(6.08, y, T / 2) for y in (1.2, 1.9, 2.6, 3.3)]) + ')')


# ---------- Fordon ----------
def wheels(name, at, r=0.15, w=0.66, axis='y'):
    put(name, f'cyl({r}, {w}, segs=16, axis={axis}, at=' + pts(at) + ')')


def truck(x, y, fuel=False):
    """Lastbil mot +x: hytt med ruta fram, flak med kapell eller tank."""
    put('trucks', box(1.95, 0.6, 0.14, x, y, 0.2))
    put('trucks', box(0.52, 0.62, 0.5, x + 0.68, y, 0.3) + ' | add(' + box(0.2, 0.6, 0.22, x + 0.99, y, 0.3) + ')')
    put('trucks_glass', box(0.04, 0.5, 0.18, x + 0.94, y, 0.58))
    if fuel:
        put('trucks', f'cyl(0.3, 1.25, segs=24, axis=x, at=({x - 0.3:g}, {y}, 0.65))')
        put('trucks', box(0.3, 0.2, 0.08, x - 0.3, y, 0.92))
    else:
        put('trucks_camo', box(1.25, 0.64, 0.32, x - 0.3, y, 0.34) + f' | add(cyl(0.32, 1.25, segs=24, axis=x, at=({x - 0.3:g}, {y}, 0.66)) | cut(' + box(1.4, 0.8, 0.4, x - 0.3, y, 0.26) + '))')
    wheels('trucks_wheels', [(x + 0.68, y, 0.15), (x - 0.25, y, 0.15), (x - 0.62, y, 0.15)])


truck(-2.6, -1.85, fuel=True)
truck(1.8, -1.85)
# Terrängbil framför högra hangarens port, nosen mot plattan
JX, JY = 6.08, 1.65
put('jeep_camo', box(0.5, 0.95, 0.26, JX, JY, 0.14) + ' | add(' + box(0.48, 0.5, 0.2, JX, JY + 0.18, 0.4) + ')')
put('jeep', box(0.46, 0.03, 0.2, JX, JY - 0.07, 0.4) + ' | cut(' + box(0.38, 0.1, 0.13, JX, JY - 0.07, 0.43) + ')')  # vindrutans ram
put('jeep', f'cyl(0.12, 0.08, segs=14, axis=y, at=({JX}, {JY + 0.5:g}, 0.32))')  # reservhjul bak
wheels('jeep_wheels', [(JX, JY - 0.3, 0.12), (JX, JY + 0.3, 0.12)], r=0.12, w=0.56, axis='x')

# ---------- Lådor, bränsletankar och träd ----------
crates = [(-6.15, 1.35, 0, 0.42), (-6.15, 1.8, 0, 0.42), (-6.15, 1.57, 0.42, 0.4), (-6.0, 3.1, 0, 0.36), (1.4, 4.3, 0, 0.42), (1.85, 4.3, 0, 0.36)]
for x, y, z, s in crates:
    put('crates', box(s, s, s * 0.8, x, y, z) + ' | add(' + box(s + 0.04, s + 0.04, 0.05, x, y, z + s * 0.8 - 0.05) + ')')
put('crates', box(1.0, 0.8, 0.08, -6.15, 2.4, 0))  # pall
# Bränsletankar bakom högra hangaren, i en låg invallning
FX, FY = 3.4, 5.1
put('tanks', f'cyl(0.32, 1.5, segs=24, axis=x, at=[({FX}, {FY - 0.4:g}, 0.47), ({FX}, {FY + 0.4:g}, 0.47)])')
put('tanks', 'box(0.12, 1.5, 0.2, at=' + pts([(FX + d, FY, 0.1) for d in (-0.5, 0.5)]) + ')')
put('tanks', box(2.1, 1.75, 0.2, FX, FY, 0) + ' | cut(' + box(1.9, 1.55, 1, FX, FY, 0.05) + ')')
trees = [(0.3, 5.5, 0.5), (-0.7, 6.25, 0.42), (-1.9, 5.6, 0.46), (5.55, 4.2, 0.42), (-6.7, -0.4, 0.4)]
put('trees', 'cyl(0.06, 0.4, segs=8, at=' + pts([(x, y, 0.2) for x, y, r in trees]) + ')')
for x, y, r in trees:
    put('trees', f'cone({r}, 0.02, {r * 3.2:g}, segs=14, at=({x}, {y}, {0.3 + r * 1.6:g}))')

emit()
