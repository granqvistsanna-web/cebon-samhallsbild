"""Pannlampa: lampan fram på ett band, som det sitter runt huvudet. Bygg om: se form.py."""
from sculta import put, emit
from form import front, disc, tube, arc


def oval(a, b, n=72):
    return '[' + ', '.join(f'({x:.4g}, {y:.4g})' for x, y in arc(lambda c, s: (a * c, b * s), 0, 360, n)[:-1]) + ']'


A, B = 0.78, 0.92
def ring(a, b, z0, z1, t=0.05): return f'extrude2d({oval(a, b)}, {z0}, {z1}) | cut(extrude2d({oval(A - t, B - t)}, -1, 2))'


put('strap', ring(A, B, 0.1, 0.42))
put('strap_accent', ring(A + 0.012, B + 0.012, 0.22, 0.3, 0.02))
# Spännen på sidan
put('buckle_ink', f'box(0.07, 0.2, 0.4, at=({A - 0.02:g}, 0.1, 0.26)) | bevel(all, 0.02)')
# Lampan: platta, hus, ring och lins
put('plate_ink', front(0.62, 0.46, 0.1, 0, -B - 0.02, 0.29, 0.1))
put('house', front(0.56, 0.5, 0.2, 0, -B - 0.15, 0.31, 0.14))
put('bezel_ink', disc(0.215, 0.1, 0, -B - 0.28, 0.31))
put('lens_light', disc(0.165, 0.04, 0, -B - 0.325, 0.31))
put('button_accent', f'box(0.2, 0.09, 0.05) | bevel(vertical, 0.04, 6) | move(0, {-B - 0.15:g}, 0.575)')
emit()
