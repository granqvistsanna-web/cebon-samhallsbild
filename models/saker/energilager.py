"""Energilager: battericontainer med skåpdörrar och kylfläktar på taket. Bygg om: se form.py."""
from sculta import put, box, pts, emit
from form import front, bolt

W, D, H = 2.7, 1.1, 1.15
B = 0.1  # fundamentets höjd
F, X = -D / 2, W / 2
for x in (-X + 0.2, 0, X - 0.2):
    put('base_plinth', box(0.3, D + 0.06, B, x, 0, 0))
put('body', box(W - 0.06, D - 0.06, H, 0, 0, B))
# Container: ram av balkar och hörnlådor
for z in (B, B + H - 0.09):
    put('beams_ink', box(W, D, 0.09, 0, 0, z))
for x in (-1, 1):
    for y in (-1, 1):
        put('beams_ink', box(0.1, 0.1, H, x * (X - 0.05), y * (D / 2 - 0.05), B))
put('roof', box(W - 0.16, D - 0.16, 0.03, 0, 0, B + H - 0.01))
# Fyra skåpdörrar med galler och handtag
w = (W - 0.2) / 4
for i in range(4):
    x = (i - 1.5) * w
    put('doors', box(w - 0.04, 0.03, H - 0.32, x, F + 0.02, B + 0.12))
    if i != 1:
        put('vents_ink', f'box({w - 0.22:g}, 0.02, 0.03, at={pts([(x, F, B + 0.58 + k * 0.08) for k in range(4)])})')
    put('handles_ink', box(0.03, 0.04, 0.2, x + w / 2 - 0.08, F - 0.01, B + 0.3))
put('bolt_accent', bolt(-0.5 * w, F + 0.005, B + 0.63, 0.46))
put('status_light', f'box(0.2, 0.02, 0.05, at={pts([((i - 1.5) * w, F, B + 0.24) for i in range(4)])})')
# Orange band runt containern, strax under taket
put('band_accent', box(W + 0.01, D + 0.01, 0.08, 0, 0, B + H - 0.19))
# Gaveln: dubbeldörr med låsstänger
for y in (-0.22, 0.22):
    put('gable', box(0.03, 0.4, H - 0.33, X - 0.02, y, B + 0.12))
    put('rods_ink', box(0.03, 0.03, H - 0.35, X, y, B + 0.14))
# Kylaggregat på taket
for x in (-0.72, 0.72):
    put('coolers', f'box(0.9, 0.7, 0.2) | bevel(vertical, 0.06, 6) | move({x:g}, 0, {B + H + 0.1:g})')
    for dx in (-0.21, 0.21):
        put('fans_ink', f'cyl(0.17, 0.03, 48, at=({x + dx:g}, 0, {B + H + 0.205:g}))')
        put('hubs', f'cyl(0.06, 0.03, 32, at=({x + dx:g}, 0, {B + H + 0.22:g}))')
emit()
