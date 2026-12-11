"""Bärbar powerstation med handtag, skärm och uttag. Bygg om: se form.py."""
from sculta import put, box, emit
from form import block, front, disc, bolt, rounded

W, D, H = 1.5, 0.95, 1.0
F = -D / 2
put('feet_ink', block(W - 0.16, D - 0.16, 0.08, 0, 0, 0, 0.1))
put('body', block(W, D, H - 0.06, 0, 0, 0.06, 0.16, 8))
put('band_accent', block(W + 0.02, D + 0.02, 0.07, 0, 0, 0.84, 0.17, 8))
put('lid_ink', block(W + 0.02, D + 0.02, 0.05, 0, 0, H, 0.17, 8))
# Handtaget: en båge tvärs över locket
outer = rounded([(-0.6, 0, 0.001), (0.6, 0, 0.001), (0.5, 0.36, 0.16), (-0.5, 0.36, 0.16)])
inner = rounded([(-0.46, -0.1, 0.001), (0.46, -0.1, 0.001), (0.39, 0.24, 0.09), (-0.39, 0.24, 0.09)])
put('handle', f'extrude2d({outer}, -0.12, 0.12) | cut(extrude2d({inner}, -1, 1)) | rot(90, 0, 0) | move(0, 0, {H + 0.04:g})')
# Skärmen, blixten och två uttag
put('panel_ink', front(0.56, 0.34, 0.04, -0.34, F - 0.01, 0.58, 0.05))
put('panel_light', front(0.46, 0.24, 0.03, -0.34, F - 0.025, 0.58, 0.025))
for x in (0.16, 0.5):
    put('sockets_ink', disc(0.145, 0.04, x, F - 0.01, 0.57))
    put('sockets', disc(0.105, 0.03, x, F - 0.025, 0.57))
    put('pins_ink', disc(0.02, 0.02, x - 0.045, F - 0.035, 0.57, segs=20)); put('pins_ink', disc(0.02, 0.02, x + 0.045, F - 0.035, 0.57, segs=20))
for i in range(3):
    put('usb_ink', front(0.13, 0.05, 0.03, -0.54 + i * 0.2, F - 0.005, 0.26, 0.022))
# Ventilation på gaveln
put('vents_ink', f'box(0.02, 0.5, 0.035, at=[{", ".join(f"({W / 2:g}, 0, {0.3 + i * 0.1:g})" for i in range(5))}])')
emit()
