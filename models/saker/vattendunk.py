"""Vattendunk med handtag, orange lock och nivåfönster. Bygg om: se form.py."""
from sculta import put, emit
from form import front, arc, rounded

D = 0.62
F = -D / 2
# Kroppen: rundad framifrån, med avfasad axel mot pipen till vänster och ett hål för handen
shape = rounded([(-0.62, 0, 0.1), (0.62, 0, 0.1), (0.62, 1.48, 0.22), (-0.2, 1.48, 0.12), (-0.62, 1.13, 0.1)])
body = f'extrude2d({shape}, {-D / 2}, {D / 2}) | rot(90, 0, 0)'
body += f' | cut({front(0.56, 0.17, 2, 0.16, 0, 1.24, 0.08)})'
put('body', body)
# Pipen sitter vinkelrätt på den sneda axeln
put('neck', 'cyl(0.15, 0.14, 48) | rot(0, -40, 0) | move(-0.45, 0, 1.35)')
put('cap_accent', 'cyl(0.185, 0.15, 48) | bevel(top_rim, 0.03, 3) | rot(0, -40, 0) | move(-0.53, 0, 1.445)')
# Nivåfönstret till höger och droppen mitt på
put('level_ink', front(0.15, 0.78, 0.03, 0.42, F - 0.005, 0.58, 0.06))
put('level_glass', front(0.08, 0.5, 0.03, 0.42, F - 0.015, 0.475, 0.035))
drop = [(0, 0.3)] + [(-0.17 * s, -0.04 - 0.17 * c) for c, s in arc(lambda c, s: (c, s), 120, -120)][::-1]
put('drop_ink', 'extrude2d([' + ', '.join(f'({x:.4g}, {y:.4g})' for x, y in drop) + f'], 0, 0.02) | rot(90, 0, 0) | move(-0.12, {F + 0.005:g}, 0.55)')
emit()
