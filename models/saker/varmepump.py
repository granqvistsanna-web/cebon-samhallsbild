"""Värmepumpens utedel: fläkt i en mörk brunn. Bygg om: se form.py."""
from sculta import put, box, pts, emit
from form import block, front, disc

W, D, H = 1.7, 0.66, 1.2
Z = 0.14
F, X = -D / 2, W / 2
FX, FZ, R = -0.25, Z + H / 2 - 0.02, 0.45  # fläktens mitt och radie
put('feet_ink', box(0.16, D + 0.1, 0.16, -0.58, 0, 0)); put('feet_ink', box(0.16, D + 0.1, 0.16, 0.58, 0, 0))
slots = pts([(X, 0, Z + 0.24 + i * 0.12) for i in range(7)])
put('body', block(W, D, H, 0, 0, Z, 0.08) + f' | cut({disc(R, 0.3, FX, F, FZ)}) | cut(box(0.05, 0.42, 0.04, at={slots}))')
put('lid', block(W + 0.05, D + 0.05, 0.06, 0, 0, Z + H, 0.1))
# Fläkten i den mörka brunnen: fem blad och nav
put('well_ink', disc(R + 0.01, 0.02, FX, F + 0.12, FZ))
for i in range(5):
    put('blades', f'box(0.17, 0.02, 0.34) | bevel(all, 0.005) | move(0.035, 0, 0.24) | rot(0, {i * 72 + 10}, 0) | move({FX}, {F + 0.1:g}, {FZ:g})')
put('hub_accent', disc(0.1, 0.06, FX, F + 0.07, FZ, segs=48))
# Ringen runt fläkten
put('ring_ink', disc(R + 0.02, 0.04, FX, F - 0.01, FZ) + f' | cut({disc(R - 0.04, 1, FX, F, FZ)})')
# Panelen till höger: statuslampa
put('panel_ink', front(0.3, 0.16, 0.03, 0.55, F - 0.008, Z + H - 0.24, 0.04))
put('status_light', front(0.2, 0.06, 0.03, 0.55, F - 0.018, Z + H - 0.24, 0.025))
emit()
