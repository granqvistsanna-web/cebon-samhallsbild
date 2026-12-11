"""Campinglykta: ljuset sitter i en glob mellan fot och hatt. Bygg om: se form.py."""
from sculta import put, emit
from form import tube, arc
from math import cos, sin, radians

put('base_ink', 'cyl(0.5, 0.1, 64, at=(0, 0, 0.05))')
put('base', 'revolve([(0, 0.1), (0.47, 0.1), (0.47, 0.36), (0.45, 0.41), (0.4, 0.44), (0, 0.44)], 64)')
put('knob_accent', 'cyl(0.1, 0.07, 48, axis=y, at=(0, -0.48, 0.25))')  # vredet
put('globe_light', 'cyl(0.32, 0.86, 64, at=(0, 0, 0.85))')
# Fyra stolpar runt globen, en rakt mot kameran skulle dela ljuset i två
for a in (0, 90, 180, 270):
    x, y = 0.4 * cos(radians(a)), 0.4 * sin(radians(a))
    put('posts_ink', f'cyl(0.026, 0.88, 16, at=({x:.4g}, {y:.4g}, 0.85))')
put('hat', 'revolve([(0, 1.27), (0.47, 1.27), (0.5, 1.3), (0.5, 1.34), (0.47, 1.38), (0.38, 1.46), (0.26, 1.53), (0.2, 1.55), (0, 1.55)], 64)')
put('cap_ink', 'cyl(0.17, 0.09, 48, at=(0, 0, 1.585))')
# Bygeln
put('handle_ink', tube([(-0.5, 0, 1.32)] + arc(lambda c, s: (-0.5 * c, 0, 1.5 + 0.42 * s), 0, 180, 32) + [(0.5, 0, 1.32)], 0.028))
emit()
