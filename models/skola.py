"""Skolan som Sculta-modell. Bygg om (se också models/CREDITS.md):

    python3 models/skola.py | npx -y sculta-3d eval --strict --scene --out /tmp/skola.glb
    npx -y gltfpack -i /tmp/skola.glb -o models/skola.glb -cc -kn

Samma hus som platshållaren: huvudbyggnaden har batteri och blir trygghetspunkt (glaset lyser),
idrottshallen har inget (glaset släcks). Batteriet står kvar i main.js vid x 4.9, y 3.2, så där är fritt.
Flaggan vajar i main.js från x -1.4, y -6.5, z 4.95: stången här står på samma ställe.
Boxen går från x -7.5 till 7.5 och y -6.75 till 6.75. Hjälpfunktioner och namnregler: sculta.py.
"""
from sculta import parts, put, box, pts, floors, volume, emit


def prism(prof, a, b, along):
    """Ett tvärsnitt [(u, z)] draget längs x (along='x', u = y) eller längs y (along='y', u = x), från a till b."""
    p = '[' + ', '.join(f'({u:g}, {z:g})' for u, z in prof) + ']'
    return f'extrude2d({p}, {a:g}, {b:g}) | rot(90, 0, 90)' if along == 'x' else f'extrude2d({p}, {-b:g}, {-a:g}) | rot(90, 0, 0)'


def gable(name, c, hw, h, z0, a, b, along, wall_hw, t=0.14, e=0.1):
    """Sadeltak kring u = c: ett mörkt takskal med rak takfot och en ljus gavel under som fyller upp till taket.
    hw: halva bredden med takfot, h: höjden över z0, wall_hw: halva väggbredden, a till b: gavlarnas läge."""
    k = h / hw
    w = (h - t + e + 1) / k
    shell = prism([(c - hw, -e), (c + hw, -e), (c + hw, 0), (c, h), (c - hw, 0)], a, b, along)
    shell += ' | cut(' + prism([(c - w, -e - 1), (c + w, -e - 1), (c, h - t)], a - 1, b + 1, along) + ')'
    put(name + '_roof', f'{shell} | move(0, 0, {z0:g})')
    zw = h - t - k * wall_hw - 0.01
    return [(c - wall_hw, -0.06), (c + wall_hw, -0.06), (c + wall_hw, zw), (c, h - t - 0.01), (c - wall_hw, zw)]


# ---------- Huvudbyggnaden: två våningar, sadeltak, mittrisalit med klocka mot skolgården ----------
MX, MY, MW, MD, MH = -1, 3, 9, 3.2, 3.2
EAVE = MH + 0.05
cols = [-5.0, -4.2, -3.4, -2.6, 0.6, 1.4, 2.2, 3.0]  # symmetriskt kring risaliten vid x -1
front = floors(range(2), cols, sides=(-1,), skip={(-5.0, -1, 0), (-4.2, -1, 0)})  # gången till hallen täcker två
back = floors(range(2), cols, sides=(1,)) + [(-1.45, 1, 1), (-0.55, 1, 1)]
volume('main', MW, MD, MH, MX, MY, front + back, floors(range(2), [MY - 0.65, MY + 0.65]),
       fl=1.4, ww=0.56, wh=0.82, sill=0.4)
parts['roofs_roof'].pop(); parts['parapet'].pop()  # sadeltak i stället för platt tak med takkant
# Takets skal och gavlarna under det. Takfoten sticker ut 0.3 på långsidorna och 0.25 på gavlarna.
prof = gable('main', MY, 1.9, 1.45, EAVE, MX - MW / 2 - 0.25, MX + MW / 2 + 0.25, 'x', MD / 2)
put('main', prism(prof, MX - MW / 2, MX + MW / 2, 'x') + f' | move(0, 0, {EAVE:g})')
# Runda gavelfönster
put('main', f'cut(cyl(0.2, 0.2, segs=24, axis=x, at=[({MX - MW / 2:g}, {MY}, 3.95), ({MX + MW / 2:g}, {MY}, 3.95)]))')
put('main_window', f'cyl(0.17, 0.04, segs=24, axis=x, at=[({MX - MW / 2 + 0.08:g}, {MY}, 3.95), ({MX + MW / 2 - 0.08:g}, {MY}, 3.95)])')
# Hängrännor längs takfoten och stuprör i hörnen
put('gutters', f'cyl(0.06, {MW + 0.5:g}, segs=12, axis=x, at=[({MX}, {MY - 1.95:g}, {EAVE - 0.08:g}), ({MX}, {MY + 1.95:g}, {EAVE - 0.08:g})])')
down = [(x, MY + s * 1.72) for x in (MX - MW / 2 + 0.15, MX + MW / 2 - 0.15) for s in (-1, 1)]
put('gutters', 'cyl(0.04, ' + f'{EAVE - 0.08:g}' + ', segs=8, at=' + pts([(x, y, (EAVE - 0.08) / 2) for x, y in down]) + ')')
put('gutters', 'box(0.07, 0.26, 0.07, at=' + pts([(x, MY + (1.84 if y > MY else -1.84), EAVE - 0.1) for x, y in down]) + ')')
# Takfönster på framsidans takfall (lyser), ventilationshuvar på nocken
for x in (-4.2, -2.9, 0.9, 2.2):
    put('skylight', f'box(0.62, 0.72, 0.08) | rot(37.4, 0, 0) | move({x}, {MY - 0.95:g}, {EAVE + 0.79:g})')
    put('skylight_window', f'box(0.5, 0.6, 0.04) | rot(37.4, 0, 0) | move({x}, {MY - 0.97:g}, {EAVE + 0.83:g})')
for x in (-3.6, 1.6):
    put('vents', box(0.34, 0.34, 0.45, x, MY + 0.05, EAVE + 1.2) + ' | add(' + box(0.46, 0.46, 0.06, x, MY + 0.05, EAVE + 1.65) + ')')

# Mittrisaliten: sticker fram 0.4, egen gavel med klocka, entré med glasdörrar och skärmtak
BX, BW, BY = MX, 2.2, MY - MD / 2 - 0.4
put('bay', box(BW, 0.5, MH, BX, BY + 0.25, 0) + ' | cut(' + box(1.2, 0.2, 1.3, BX, BY, 0.12) + ')'
    + ' | cut(box(0.56, 0.2, 0.82, at=' + pts([(BX + dx, BY, 1.4 + 0.4 + 0.41) for dx in (-0.5, 0.5)]) + '))')
put('entrance_window', box(1.12, 0.04, 1.24, BX, BY + 0.09, 0.12))
put('bay_window', 'box(0.52, 0.04, 0.78, at=' + pts([(BX + dx, BY + 0.09, 2.21) for dx in (-0.5, 0.5)]) + ')')
put('base_plinth', box(BW + 0.06, 0.56, 0.22, BX, BY + 0.25, 0))
prof = gable('bay', BX, BW / 2 + 0.25, 1.03, EAVE, BY - 0.25, MY - 0.2, 'y', BW / 2)
put('bay', prism(prof, BY, MY - 0.6, 'y') + f' | move(0, 0, {EAVE:g})')
put('clock_roof', f'cyl(0.3, 0.05, segs=32, axis=y, at=({BX}, {BY - 0.02:g}, {EAVE + 0.42:g}))')
put('clock', f'cyl(0.24, 0.04, segs=32, axis=y, at=({BX}, {BY - 0.05:g}, {EAVE + 0.42:g}))')
put('clockhands_roof', box(0.035, 0.03, 0.2, BX, BY - 0.08, EAVE + 0.42) + f' | add(box(0.15, 0.03, 0.035) | rot(0, -30, 0) | move({BX + 0.06:g}, {BY - 0.08:g}, {EAVE + 0.45:g}))')
put('canopy', box(1.9, 0.8, 0.1, BX, BY - 0.38, 1.5))
put('steps', box(1.7, 0.5, 0.1, BX, BY - 0.25, 0) + ' | add(' + box(1.5, 0.3, 0.1, BX, BY - 0.15, 0.1) + ')')
put('entrance_light', 'box(0.22, 0.06, 0.08, at=' + pts([(BX + dx, BY - 0.03, 1.47) for dx in (-0.85, 0.85)]) + ')')

# Baksidans entré dit grannarna går (dörren i main.js sitter vid x -1, y 4.75): nisch, glasdörr, skärmtak på stolpar
put('main', 'cut(' + box(1.2, 0.2, 1.3, MX, MY + MD / 2, 0.12) + ')')
put('backdoor_window', box(1.12, 0.04, 1.24, MX, MY + MD / 2 - 0.09, 0.12))
put('canopy', box(2.0, 1.1, 0.1, MX, MY + MD / 2 + 0.55, 1.5))
put('canopy', 'cyl(0.05, 1.5, segs=12, at=' + pts([(MX + dx, MY + MD / 2 + 1.0, 0.75) for dx in (-0.9, 0.9)]) + ')')
put('backdoor_light', box(1.6, 0.06, 0.05, MX, MY + MD / 2 + 0.55, 1.46))
put('steps', box(1.6, 0.6, 0.1, MX, MY + MD / 2 + 0.3, 0))

# ---------- Idrottshallen: hög, band av höga fönster, ribbad fasad, takljuslanterna. Inget batteri ----------
HX, HY, HW, HD, HH = -4.4, -2.2, 3.4, 5, 3.6
volume('hall', HW, HD, HH, HX, HY,
       [(x, -1, 0) for x in (-5.35, -4.4, -3.45)],
       [(y, s, 0) for y in (-3.95, -2.75, -1.55) for s in (-1, 1)] + [(-0.35, -1, 0)],
       lit=False, ww=0.82, wh=0.6, sill=2.55)
grooves = [(HX - HW / 2 + 0.25 + 0.42 * i, HY - HD / 2, 1.25) for i in range(8)]
put('hall', f'cut(box(0.05, 0.08, 2.1, at={pts(grooves)}))')
grooves = [(HX + HW / 2, HY - HD / 2 + 0.3 + 0.42 * i, 1.25) for i in range(12) if not 6 <= i <= 8]
put('hall', f'cut(box(0.08, 0.05, 2.1, at={pts(grooves)}))')
# Dörr mot skolgården med skärmtak och lampa (lampan har ingen ström heller)
put('hall', 'cut(' + box(0.2, 1.0, 1.25, HX + HW / 2, HY + 1.3, 0.12) + ')')
put('hall_glass', box(0.04, 0.92, 1.2, HX + HW / 2 - 0.09, HY + 1.3, 0.12))
put('hall', box(0.7, 1.5, 0.09, HX + HW / 2 + 0.35, HY + 1.3, 1.5))
# Takljuslanterna längs nocken: glas på långsidorna, mörkt lock
put('lantern', box(1.0, 3.4, 0.5, HX, HY, HH) + f' | cut(box(0.2, 0.7, 0.3, at={pts([(HX + s * 0.5, HY + dy, HH + 0.27) for s in (-1, 1) for dy in (-1.2, -0.4, 0.4, 1.2)])}))')
put('lantern_glass', f'box(0.04, 0.66, 0.28, at={pts([(HX + s * 0.42, HY + dy, HH + 0.27) for s in (-1, 1) for dy in (-1.2, -0.4, 0.4, 1.2)])})')
put('lantern_roof', box(1.16, 3.56, 0.07, HX, HY, HH + 0.5))
put('hall_plant', box(0.8, 0.6, 0.45, HX + 0.95, HY + 2.0, HH) + f' | add(cyl(0.17, 0.05, segs=20, at=({HX + 0.95:g}, {HY + 2.0:g}, {HH + 0.47:g})))')
# Låg gång mellan hallen och skolan
LX = -4.4
put('link', box(1.4, 1.3, 2.4, LX, 0.2, 0) + ' | cut(box(0.2, 0.32, 1.1, at=' + pts([(LX + 0.7, y, 1.1) for y in (0.55, 0.95)]) + '))')
put('link_glass', 'box(0.04, 0.28, 1.06, at=' + pts([(LX + 0.62, y, 1.1) for y in (0.55, 0.95)]) + ')')
put('link_roof', box(1.46, 1.2, 0.06, LX, 0.85, 2.4))
put('base_plinth', box(1.46, 1.3, 0.22, LX, 0.2, 0))

# ---------- Skolgården: asfalt, fotbollsplan med linjer, två mål och ett lågt staket med öppning mot skolan ----------
PX, PY = 2.6, -3
put('yard', box(6.2, 5.2, 0.03, PX, PY, 0))
put('pitch_plinth', box(5.0, 4.6, 0.045, PX, PY, 0))
L, T = 0.06, 0.06  # linjebredd, linjehöjd (överkant)
x0, x1, y0, y1 = PX - 2.3, PX + 2.3, PY - 2.1, PY + 2.1
lines = [box(x1 - x0 + L, L, T, PX, y, 0) for y in (y0, y1)] + [box(L, y1 - y0, T, x, PY, 0) for x in (x0, PX, x1)]
lines += [box(0.7, L, T, x + s * 0.35, PY + d, 0) for x, s in ((x0, 1), (x1, -1)) for d in (-0.9, 0.9)]
lines += [box(L, 1.8 + L, T, x + s * 0.7, PY, 0) for x, s in ((x0, 1), (x1, -1))]
put('lines', ' | add('.join(lines) + ')' * (len(lines) - 1))
put('lines', f'pipe(0.6, 0.54, {T:g}, segs=40, at=({PX}, {PY}, {T / 2:g}))')
for x, s in ((x0, -1), (x1, 1)):  # s pekar bakåt, ut från planen
    put('goals', f'box(0.07, 0.07, 0.72, at=[({x}, {PY - 0.7:g}, 0.36), ({x}, {PY + 0.7:g}, 0.36)])')
    put('goals', box(0.07, 1.47, 0.07, x, PY, 0.69))
    put('goals', f'box(0.5, 0.05, 0.05, at=[({x + s * 0.25:g}, {PY - 0.7:g}, 0.025), ({x + s * 0.25:g}, {PY + 0.7:g}, 0.025)])')
    put('goals', box(0.05, 1.45, 0.05, x + s * 0.5, PY, 0))
    put('goals', f'box(0.04, 0.04, 0.86) | rot(0, {-s * 35:g}, 0) | move({x + s * 0.25:g}, {PY - 0.7:g}, 0.36)')
    put('goals', f'box(0.04, 0.04, 0.86) | rot(0, {-s * 35:g}, 0) | move({x + s * 0.25:g}, {PY + 0.7:g}, 0.36)')
FX0, FX1, FY0, FY1 = -0.5, 5.7, -5.6, -0.4
posts = [(x, y) for x in [FX0 + 1.033 * i for i in range(7)] for y in (FY0, FY1) if y == FY0 or x > 1.5]
posts += [(x, FY0 + 1.04 * i) for i in range(1, 5) for x in (FX0, FX1)]
put('fence', 'box(0.06, 0.06, 0.62, at=' + pts([(x, y, 0.31) for x, y in posts]) + ')')
for z in (0.3, 0.58):  # två ribbor runt, öppningen vid skolan
    put('fence', box(FX1 - FX0, 0.04, 0.04, (FX0 + FX1) / 2, FY0, z - 0.02) + ' | add(' + box(FX1 - 1.566, 0.04, 0.04, (FX1 + 1.566) / 2, FY1, z - 0.02) + ')'
        + ' | add(' + box(0.04, FY1 - FY0, 0.04, FX0, (FY0 + FY1) / 2, z - 0.02) + ')' + ' | add(' + box(0.04, FY1 - FY0, 0.04, FX1, (FY0 + FY1) / 2, z - 0.02) + ')')

# ---------- Cykeltak framför skolan med fyra cyklar ----------
CX, CY = 1.6, 0.6
put('bikeshed', 'box(0.07, 0.07, 1.05, at=' + pts([(CX + dx, CY - 0.35, 0.525) for dx in (-1.0, 0, 1.0)]) + ')')
put('bikeshed', 'box(0.07, 0.07, 1.2, at=' + pts([(CX + dx, CY + 0.35, 0.6) for dx in (-1.0, 0, 1.0)]) + ')')
put('bikeshed_roof', f'box(2.3, 0.95, 0.06) | rot(12, 0, 0) | move({CX}, {CY:g}, 1.14)')
put('bikeshed', box(2.0, 0.04, 0.04, CX, CY - 0.15, 0.3))  # ställets ribba
for i in range(4):
    x = CX - 0.75 + 0.5 * i
    put('bikes', f'torus(0.17, 0.025, segs=24) | rot(0, 90, 0) | move({x:g}, {CY - 0.2:g}, 0.19)')
    put('bikes', f'torus(0.17, 0.025, segs=24) | rot(0, 90, 0) | move({x:g}, {CY + 0.2:g}, 0.19)')
    put('bikes', box(0.03, 0.42, 0.03, x, CY, 0.34) + ' | add(' + box(0.03, 0.03, 0.2, x, CY + 0.06, 0.32) + ')'
        + ' | add(' + box(0.05, 0.12, 0.03, x, CY + 0.06, 0.52) + ')' + ' | add(' + box(0.26, 0.03, 0.03, x, CY - 0.2, 0.52) + ')')

# ---------- Flaggstång, gång, bänkar och träd ----------
put('flagpole', box(0.5, 0.5, 0.15, -1.4, -6.5, 0) + ' | add(cyl(0.045, 4.9, segs=12, at=(-1.4, -6.5, 2.6)))'
    + ' | add(sphere(0.08, segs=12, at=(-1.4, -6.5, 5.07)))')
put('path', box(1.0, 6.4, 0.025, -1.2, -2.6, 0))
put('path', box(1.4, 1.0, 0.025, -1.4, -6.2, 0))
for x, y, r in [(-2.25, -2.8, 90), (-2.25, -4.6, 90), (-3.5, 5.6, 0)]:  # sits och rygg, två ben
    put('benches', f'box(1.0, 0.3, 0.05) | add(box(1.0, 0.05, 0.28, at=(0, 0.15, 0.25))) | add(box(0.06, 0.3, 0.38, at=[(-0.42, 0, -0.19), (0.42, 0, -0.19)])) | rot(0, 0, {r}) | move({x}, {y}, 0.4)')
trees = [(-6.95, 1.35, 0.55), (-6.6, 2.6, 0.45), (6.95, -1.4, 0.55), (6.5, -2.7, 0.45), (-4.6, 6.2, 0.55), (-2.4, 6.0, 0.45)]
put('trees', 'cyl(0.07, 0.7, segs=10, at=' + pts([(x, y, 0.35) for x, y, r in trees]) + ')')
for x, y, r in trees:
    put('trees', f'sphere({r}, segs=20, at=({x}, {y}, {0.55 + r:g}))')

emit()
