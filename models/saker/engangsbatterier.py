"""Engångsbatterier: 9 V, AA och AAA stående och en AA som ligger framför. Bygg om: se form.py."""
from sculta import put, box, emit
from form import block, bolt


def cell(r, h, place):
    """Rund cell: mörk botten, lerkropp, orange band och pluspol. place flyttar den på plats."""
    put('bottoms_ink', f'cyl({r:g}, 0.16, 64, at=(0, 0, 0.08)){place}')
    put('cells', f'cyl({r:g}, {h - 0.16:g}, 64, at=(0, 0, {h / 2 + 0.08:g})) | bevel(top_rim, 0.04, 4){place}')
    put('bands_accent', f'cyl({r + 0.006:g}, 0.2, 64, at=(0, 0, {h - 0.3:g})){place}')
    put('poles_ink', f'cyl({r * 0.36:g}, 0.1, 40, at=(0, 0, {h + 0.04:g})){place}')


# 9 V-batteriet
W, D, H = 1.06, 0.68, 1.75
put('nine', block(W, D, H - 0.1, -0.62, 0, 0.1, 0.1))
put('bottoms_ink', block(W, D, 0.12, -0.62, 0, 0, 0.1))
put('nine_ink', block(W + 0.012, D + 0.012, 0.22, -0.62, 0, H - 0.2, 0.1))
put('bands_accent', block(W + 0.012, D + 0.012, 0.12, -0.62, 0, H - 0.42, 0.1))
put('snaps', f'cyl(0.14, 0.12, 40, at=(-0.36, 0, {H + 0.05:g}))')
put('snaps', f'cyl(0.17, 0.12, 6, at=(-0.88, 0, {H + 0.05:g}))')
put('bolt_accent', bolt(-0.62, -D / 2, 0.75, 0.62))
# De runda cellerna
cell(0.28, 2.0, ' | move(0.33, 0.1, 0)')
cell(0.21, 1.72, ' | move(0.93, 0.06, 0)')
cell(0.28, 2.0, ' | rot(0, 90, 0) | move(-0.85, -0.85, 0.28)')
emit()
