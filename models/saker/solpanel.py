"""Solpanel på ställning. Bygg om: se form.py."""
from sculta import put, box, emit
from form import tube
from math import cos, sin, radians

T = 38  # lutning
W, L = 1.9, 1.2
Z = 0.72  # panelens mitt över marken
at = f' | rot({T}, 0, 0) | move(0, 0, {Z})'
def p(x, v, n=-0.03):  # punkt på panelen: v längs lutningen, n utanför baksidan
    c, s = cos(radians(T)), sin(radians(T))
    return (x, v * c - n * s, Z + v * s + n * c)

put('frame', f'box({W}, {L}, 0.07) | bevel(vertical, 0.04, 4)' + at)
# Celler: 4 × 3, ramens lera syns som linjer emellan
cw, ch = (W - 0.1) / 4, (L - 0.1) / 3
cells = ', '.join(f'({(i - 1.5) * cw:.4g}, {(j - 1) * ch:.4g}, 0.035)' for i in range(4) for j in range(3))
put('cells_solar', f'box({cw - 0.035:.4g}, {ch - 0.035:.4g}, 0.02, at=[{cells}])' + at)
# Ställningen: två trianglar och ett tvärrör
for x in (-0.62, 0.62):
    a, b = p(x, -0.5, -0.05), p(x, 0.45, -0.05)
    put('stand_ink', tube([(x, a[1], 0.03), a], 0.035)); put('stand_ink', tube([(x, b[1], 0.03), b], 0.035))
    put('stand_ink', tube([(x, a[1] - 0.12, 0.035), (x, b[1] + 0.12, 0.035)], 0.035))
b = p(0, 0.45, -0.05)
put('stand_ink', tube([(-0.62, b[1], 0.35), (0.62, b[1], 0.35)], 0.03))
# Orange hörnskydd
for x in (-1, 1):
    for v in (-1, 1):
        put('corners_accent', f'box(0.17, 0.17, 0.1) | bevel(vertical, 0.04, 4) | move({x * (W / 2 - 0.07):g}, {v * (L / 2 - 0.07):g}, 0)' + at)
emit()
