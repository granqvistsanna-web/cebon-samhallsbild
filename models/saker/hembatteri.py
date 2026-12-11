"""Hembatteri: tre staplade moduler på golvet med styrdel överst. Bygg om: se form.py."""
from sculta import put, box, emit
from form import block, front, bolt

W, D, M = 1.1, 0.46, 0.44  # M = en moduls höjd
F = -D / 2
put('foot_ink', block(W - 0.08, D - 0.06, 0.1, 0, 0, 0, 0.08))
for i in range(3):
    put('modules', block(W, D, M - 0.045, 0, 0, 0.1 + i * M, 0.1, 8))
put('seams_ink', block(W - 0.05, D - 0.05, 3 * M, 0, 0, 0.1, 0.08, 8))
T = 0.1 + 3 * M
put('band_accent', block(W + 0.012, D + 0.012, 0.07, 0, 0, T - 0.01, 0.1, 8))
put('head', block(W, D, 0.42, 0, 0, T + 0.06, 0.1, 8))
put('lid_ink', block(W + 0.02, D + 0.02, 0.04, 0, 0, T + 0.48, 0.11, 8))
# Styrdelen: skärm
put('panel_ink', front(0.6, 0.24, 0.04, 0, F - 0.01, T + 0.27, 0.06))
put('panel_light', front(0.48, 0.12, 0.03, 0, F - 0.025, T + 0.27, 0.04))
put('bolt_accent', bolt(0, F, 0.1 + 1.5 * M - 0.02, 0.36))
emit()
