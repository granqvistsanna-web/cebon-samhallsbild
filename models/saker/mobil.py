"""Mobil som laddas från en powerbank. Båda ligger ner, sladden går i en båge framför. Bygg om: se form.py."""
from sculta import put, box, emit
from form import block, tube, smooth

put('phone', block(0.86, 1.7, 0.11, -0.5, 0, 0, 0.14, 8))
put('phone_ink', block(0.78, 1.62, 0.02, -0.5, 0, 0.1, 0.11, 8))
put('screen_light', block(0.68, 1.5, 0.02, -0.5, 0, 0.11, 0.07, 8))
# Batterisymbolen på skärmen: ram, pol och tre staplar
put('icon_ink', block(0.34, 0.6, 0.02, -0.5, 0, 0.12, 0.06) + f' | cut({block(0.26, 0.52, 1, -0.5, 0, -0.4, 0.03)})')
put('icon_ink', block(0.14, 0.07, 0.02, -0.5, 0.33, 0.12, 0.02))
for y in (-0.16, 0, 0.16):
    put('icon_ink', box(0.18, 0.11, 0.02, -0.5, y, 0.12))
# Powerbanken
put('bank', block(0.72, 1.2, 0.26, 0.56, 0.1, 0, 0.14, 8))
put('bank_ink', block(0.5, 0.94, 0.02, 0.56, 0.14, 0.25, 0.07, 8))
bolt = '[(0.05, 0.26), (-0.14, -0.03), (-0.015, -0.03), (-0.05, -0.26), (0.14, 0.04), (0.015, 0.04)]'
put('bolt_accent', f'extrude2d({bolt}, 0, 0.02) | move(0.56, 0.2, 0.265)')
for i in range(4):
    put('leds_light', f'cyl(0.026, 0.02, 24, at=({0.41 + i * 0.1:g}, -0.23, 0.275))')
# Sladden
put('plugs_ink', box(0.16, 0.14, 0.07, -0.5, -0.9, 0.02)); put('plugs_ink', box(0.16, 0.14, 0.09, 0.56, -0.55, 0.08))
put('cable_ink', tube(smooth([(-0.5, -0.95, 0.055), (-0.47, -1.12, 0.04), (-0.25, -1.25, 0.035), (0.1, -1.18, 0.035), (0.4, -1.0, 0.04), (0.55, -0.8, 0.08), (0.56, -0.6, 0.125)]), 0.032))
emit()
