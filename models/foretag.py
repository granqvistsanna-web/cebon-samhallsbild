"""Företag som Sculta-modell. Bygg om (se också models/CREDITS.md):

    python3 models/foretag.py | npx -y sculta-3d eval --strict --scene --out /tmp/foretag.glb
    npx -y gltfpack -i /tmp/foretag.glb -o models/foretag.glb -cc -kn

Samma hus som platshållaren: kontorstornet har inget batteri (glaset släcks), det lilla kontoret,
butiken och kylrummet har batteri (glaset lyser). Batteriet står kvar i main.js vid x 0.4, y 0.2, så där är fritt.
Boxen går från x -7.5 till 7.5 och y -5.8 till 5.8. Hjälpfunktioner och namnregler: sculta.py.
"""
from sculta import put, box, pts, floors, volume, emit

# Kontorstornet: nio våningar glas mellan smala lisener, indragen takvåning och en mast. Högst 14 högt.
TX, TY, TW, TH = -3, 2.6, 3.6, 12.6
cols = [TX - 1.2, TX - 0.4, TX + 0.4, TX + 1.2]
rows = [TY - 1.2, TY - 0.4, TY + 0.4, TY + 1.2]
volume('tower', TW, TW, TH, TX, TY,
       floors(range(9), cols, skip={(TX - 0.4, -1, 0), (TX + 0.4, -1, 0)}), floors(range(9), rows),
       lit=False, ww=0.62, wh=1.0, sill=0.22, inset=0.1)
fins = [(x, TY - TW / 2 - 0.06) for x in (TX - 0.8, TX, TX + 0.8)] + [(x, TY + TW / 2 + 0.06) for x in (TX - 0.8, TX, TX + 0.8)]
put('tower', 'box(0.08, 0.14, 12.2, at=' + pts([(x, y, 0.2 + 6.1) for x, y in fins]) + ')')
fins = [(TX + s * (TW / 2 + 0.06), y) for s in (-1, 1) for y in (TY - 0.8, TY, TY + 0.8)]
put('tower', 'box(0.14, 0.08, 12.2, at=' + pts([(x, y, 0.2 + 6.1) for x, y in fins]) + ')')
# Entré: dubbel glasdörr och ett tunt skärmtak
put('tower_glass', box(1.2, 0.04, 1.2, TX, TY - TW / 2 + 0.1, 0.05))
put('tower', 'cut(' + box(1.3, 0.2, 1.3, TX, TY - TW / 2, 0) + ')')
put('tower', box(1.8, 0.7, 0.1, TX, TY - TW / 2 - 0.35, 1.45))
# Takvåning, maskinrum och mast
put('crown', box(2.6, 2.6, 0.9, TX, TY + 0.2, TH))
put('roofs_roof', box(2.58, 2.58, 0.06, TX, TY + 0.2, TH + 0.9))
put('crown', box(2.7, 2.7, 0.16, TX, TY + 0.2, TH + 0.88) + ' | cut(' + box(2.5, 2.5, 1, TX, TY + 0.2, TH + 0.9) + ')')
put('crown', 'box(2.3, 0.05, 0.06, at=' + pts([(TX, TY + 0.2 - 1.32, TH + z) for z in (0.25, 0.45, 0.65)]) + ')')  # galler
put('crown', f'cyl(0.05, 0.36, segs=8, at=({TX + 0.8}, {TY + 1.0}, {TH + 0.9 + 0.18}))')
put('mast_light', f'cyl(0.08, 0.08, segs=8, at=({TX + 0.8}, {TY + 1.0}, {TH + 1.3}))')

# Lilla kontoret: tre våningar med batteri och solpaneler på taket
OX, OY = 3, 3.6
volume('office', 3, 3.4, 4.2, OX, OY,
       floors(range(3), [2.1, 2.7, 3.3, 3.9], skip={(2.7, -1, 0), (3.3, -1, 0)}),
       floors(range(3), [2.5, 3.2, 3.9, 4.6]))
put('office', 'cut(' + box(1.0, 0.2, 1.15, OX, OY - 1.7, 0) + ')')
put('office_window', box(0.9, 0.04, 1.05, OX, OY - 1.6, 0.05))
put('office', box(1.5, 0.6, 0.09, OX, OY - 2.0, 1.3))
for x, y in [(2.45, 3.05), (3.5, 3.05), (2.45, 4.05), (3.5, 4.05)]:
    put('office_solar', f'box(0.95, 0.7, 0.05) | rot(-18, 0, 0) | move({x}, {y}, 4.45)')
# Cykeltak bakom kontoret
put('bikes', box(2.0, 0.36, 0.06, 3, 5.62, 0.9) + ' | add(box(0.06, 0.06, 0.9, at=' + pts([(x, 5.62, 0.45) for x in (2.1, 3, 3.9)]) + '))')

# Butiken: ett plan, stort skyltfönster mot torget, markis och skylt
SX, SY = -2.6, -3.6
put('shop', box(5, 3, 2.6, SX, SY, 0) + ' | cut(' + box(4.4, 0.3, 1.75, SX, SY - 1.5, 0.25) + ')'
    + ' | cut(box(0.08, 0.6, 0.8, at=' + pts([(-0.1, y, 1.0) for y in (-4.3, -3.4)]) + '))')
put('shop', 'box(0.06, 0.12, 1.75, at=' + pts([(SX - 2.2 + 0.73 * i, SY - 1.42, 0.25 + 0.875) for i in range(1, 6)]) + ')')  # spröjsar
put('shop_window', box(4.4, 0.04, 1.75, SX, SY - 1.4, 0.25))
put('shop_window', 'box(0.04, 0.52, 0.72, at=' + pts([(-0.14, y, 1.0) for y in (-4.3, -3.4)]) + ')')
put('shop', box(4.8, 0.75, 0.08, SX, SY - 1.85, 2.08))  # markis
put('shop', box(4.8, 0.06, 0.22, SX, SY - 2.2, 1.88))  # markisens framkant
put('shop_light', box(2.4, 0.06, 0.26, SX, SY - 1.53, 2.22))  # skylten ovanför markisen
put('base_plinth', box(5.06, 3.06, 0.22, SX, SY, 0))
put('roofs_roof', box(4.98, 2.98, 0.06, SX, SY, 2.6))
put('parapet', box(5.16, 3.16, 0.3, SX, SY, 2.56) + ' | cut(' + box(4.96, 2.96, 1, SX, SY, 2.6) + ')')
put('shop_plant', box(1.0, 0.8, 0.5, SX - 1.2, SY + 0.4, 2.6) + ' | add(cyl(0.25, 0.06, segs=24, at=(' + f'{SX - 1.2}, {SY + 0.4}, 3.13)))')
# Pylonskylt vid vägen
put('pylon', box(0.5, 0.3, 2.8, -7.25, -5.0, 0))
put('pylon_light', box(0.4, 0.04, 0.9, -7.25, -5.17, 1.7))

# Kylrummet: sandwichpaneler med vertikala fogar, lastport med lastbil på östra sidan, kylaggregat på taket
KX, KY, KW, KD, KH = 3.6, -2.6, 3.4, 4.4, 2.6
grooves_y = [(x, KY - KD / 2, 1.3) for x in [KX - 1.5 + 0.5 * i for i in range(7)]]
grooves_x = [(KX - KW / 2, y, 1.3) for y in [KY - 2.0 + 0.5 * i for i in range(9)]]
put('cold', box(KW, KD, KH, KX, KY, 0)
    + f' | cut(box(0.05, 0.08, 2.3, at={pts(grooves_y)}))'
    + f' | cut(box(0.08, 0.05, 2.3, at={pts(grooves_x)}))'
    + ' | cut(box(0.2, 1.1, 1.7, at=' + pts([(KX + KW / 2, y, 0.85 + 0.3) for y in (KY - 1.0, KY + 1.0)]) + '))'
    + ' | cut(' + box(0.7, 0.2, 1.2, KX - 0.8, KY - KD / 2, 0.22) + ')')
put('cold', 'box(0.06, 1.0, 0.04, at=' + pts([(KX + KW / 2 - 0.08, y, z) for y in (KY - 1.0, KY + 1.0) for z in (0.5, 0.75, 1.0, 1.25, 1.5, 1.75)]) + ')')  # rullportarnas lameller
put('cold', box(0.5, 3.2, 0.45, KX + KW / 2 + 0.25, KY, 0))  # lastkaj
put('cold_light', box(0.5, 0.06, 0.12, KX - 0.8, KY - KD / 2 - 0.03, 1.55))  # lampa över personaldörren
put('cold_light', 'box(0.04, 0.3, 0.1, at=' + pts([(KX + KW / 2 + 0.02, y, 2.15) for y in (KY - 1.0, KY + 1.0)]) + ')')  # lampor över portarna
put('base_plinth', box(KW + 0.06, KD + 0.06, 0.22, KX, KY, 0))
put('roofs_roof', box(KW - 0.02, KD - 0.02, 0.06, KX, KY, KH))
put('parapet', box(KW + 0.16, KD + 0.16, 0.3, KX, KY, KH - 0.04) + ' | cut(' + box(KW - 0.04, KD - 0.04, 1, KX, KY, KH) + ')')
put('cold_plant', box(1.2, 0.9, 0.55, KX, KY - 1.1, KH) + ' | add(' + box(1.2, 0.9, 0.55, KX, KY + 1.1, KH) + ')')
put('cold_plant', 'cyl(0.28, 0.06, segs=24, at=' + pts([(KX + dx, KY + dy, KH + 0.58) for dx in (-0.3, 0.3) for dy in (-1.1, 1.1)]) + ')')
# Lastbil backad mot främre porten: kylsläp och hytt
put('truck', box(1.45, 0.82, 1.0, 6.33, KY - 1.0, 0.28) + ' | add(' + box(0.5, 0.78, 0.8, 7.25, KY - 1.0, 0.18) + ')'
    + ' | add(' + box(0.4, 0.74, 0.3, 7.25, KY - 1.0, 0.98) + ')')
put('truck', 'cyl(0.15, 0.86, segs=12, axis=y, at=' + pts([(x, KY - 1.0, 0.15) for x in (5.9, 6.3, 7.25)]) + ')')

# Parkering: två bilar framför kylrummet
for x in (0.55, 1.35):
    put('cars', box(0.5, 1.0, 0.3, x, -4.0, 0.08) + ' | add(' + box(0.44, 0.55, 0.22, x, -3.95, 0.38) + ')')
    put('cars', f'cyl(0.09, 0.54, segs=10, axis=x, at=[({x}, -4.33, 0.09), ({x}, -3.67, 0.09)])')

emit()
