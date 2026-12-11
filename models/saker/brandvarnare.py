"""Brandvarnare, liggande med framsidan upp. Bygg om: se form.py."""
from sculta import put, box, emit
from math import cos, sin, radians

put('base', 'revolve([(0, 0), (0.94, 0), (1, 0.05), (1, 0.15), (0.96, 0.2), (0, 0.2)], 96)')
put('gap_ink', 'cyl(0.8, 0.2, 96, at=(0, 0, 0.28))')  # springan där röken går in
for a in range(0, 360, 20):
    put('ribs', f'box(0.14, 0.05, 0.16, at=(0.82, 0, 0.27)) | rot(0, 0, {a})')
put('cap', 'revolve([(0, 0.34), (0.9, 0.34), (0.93, 0.37), (0.92, 0.42), (0.84, 0.49), (0.66, 0.54), (0, 0.56)], 96)')
put('ring_ink', 'cyl(0.3, 0.03, 64, at=(0, 0, 0.565))')
put('button_accent', 'cyl(0.24, 0.05, 64, at=(0, 0, 0.58))')
# Lampan och ljudhålen
x, y = 0.52 * cos(radians(-90)), 0.52 * sin(radians(-90))
put('led_light', f'cyl(0.06, 0.04, 32, at=({x:.4g}, {y:.4g}, 0.56))')
for a in (-20, 0, 20):
    for r in (0.46, 0.58):
        put('holes_ink', f'cyl(0.035, 0.03, 24, at=({r * cos(radians(a)):.4g}, {r * sin(radians(a)):.4g}, 0.552))')
emit()
