"""Ficklampa som ligger ner, med linsen mot betraktaren. Bygg om: se form.py."""
from sculta import put, emit
from math import asin, degrees

# Ritas stående (linsen uppåt) och läggs ner. Huvudet är tjockare än skaftet, så lampan lutar en aning uppåt.
tilt = degrees(asin((0.42 - 0.25) / 1.75))
lay = f' | rot({90 - tilt:.5g}, 0, 0) | move(0, 0.9, 0.25)'
def rev(ps): return 'revolve([' + ', '.join(f'({r:g}, {z:g})' for r, z in ps) + '], 64)'

put('tail_ink', rev([(0, -0.04), (0.2, -0.04), (0.25, 0.01), (0.25, 0.2), (0, 0.2)]) + lay)
put('body', rev([(0, 0.2), (0.235, 0.2), (0.235, 1.15), (0.4, 1.45), (0.4, 1.62), (0, 1.62)]) + lay)
put('grip_ink', ' | add('.join([f'cyl(0.25, 0.05, 64, at=(0, 0, {z:g}))' + (')' if i else '') for i, z in enumerate((0.36, 0.46, 0.56))]) + lay)
put('switch_accent', 'box(0.13, 0.24, 0.07) | bevel(vertical, 0.06, 6) | rot(-90, 0, 0) | move(0, 0.25, 0.86)' + lay)
put('bezel_ink', rev([(0, 1.6), (0.42, 1.6), (0.42, 1.8), (0.4, 1.82), (0, 1.82)]) + ' | cut(cyl(0.335, 0.2, 64, at=(0, 0, 1.84)))' + lay)
put('lens_light', 'cyl(0.33, 0.06, 64, at=(0, 0, 1.76))' + lay)
emit()
