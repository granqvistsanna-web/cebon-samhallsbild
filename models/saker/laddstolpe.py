"""Laddstolpe för elbil, med skärm och sladd. Bygg om: se form.py."""
from sculta import put, box, emit
from form import block, front, disc, tube, smooth

W, D, H = 0.56, 0.4, 1.8
F, X = -D / 2, W / 2
put('foot_ink', block(0.78, 0.62, 0.07, 0, 0, 0, 0.1))
put('post', block(W, D, H, 0, 0, 0.07, 0.11, 8))
put('band_accent', block(W + 0.02, D + 0.02, 0.09, 0, 0, 1.6, 0.12, 8))
put('lid_ink', block(W + 0.02, D + 0.02, 0.05, 0, 0, H + 0.07, 0.12, 8))
# Skärmen
put('screen_ink', front(0.4, 0.5, 0.04, 0, F - 0.01, 1.24, 0.05))
put('screen_light', front(0.32, 0.42, 0.03, 0, F - 0.025, 1.24, 0.025))
bolt = '[(0.04, 0.15), (-0.085, -0.015), (-0.01, -0.015), (-0.04, -0.15), (0.085, 0.02), (0.01, 0.02)]'
put('bolt_ink', f'extrude2d({bolt}, 0, 0.02) | rot(90, 0, 0) | move(0, {F - 0.035:g}, 1.24)')
# Hållaren på sidan, handtaget i den och sladden ner i en ögla
put('holster_ink', f'box(0.26, 0.22, 0.08) | bevel(vertical, 0.07, 6) | rot(0, 90, 0) | move({X + 0.03:g}, 0, 1.2)')
put('plug_ink', disc(0.085, 0.16, X + 0.13, 0, 1.2, 'x', 40))
put('plug_ink', tube([(X + 0.17, 0, 1.23), (X + 0.22, 0, 1.12), (X + 0.22, 0, 0.94)], 0.052))
put('cable_ink', tube(smooth([(X + 0.22, 0, 0.96), (X + 0.23, -0.01, 0.7), (X + 0.26, -0.05, 0.42), (X + 0.22, -0.08, 0.26), (X + 0.12, -0.08, 0.27), (X + 0.07, -0.04, 0.42), (X + 0.06, -0.02, 0.56)]), 0.03))
put('inlet_ink', box(0.12, 0.14, 0.14, X + 0.05, -0.02, 0.54) + ' | bevel(all, 0.02)')
emit()
