"""Router med tre antenner och en rad lampor. Bygg om: se form.py."""
from sculta import put, box, emit
from form import block, front

put('foot_ink', block(1.5, 0.9, 0.06, 0, 0, 0, 0.14))
put('body', block(1.6, 1.0, 0.3, 0, 0, 0.06, 0.18, 8))
put('lid_ink', block(1.2, 0.5, 0.03, 0, -0.06, 0.35, 0.1))  # mörkt fält på locket
put('lid_accent', block(0.5, 0.07, 0.03, 0, -0.06, 0.365, 0.03))
for i in range(4):
    put('leds_light', front(0.12, 0.07, 0.04, -0.5 + i * 0.2, -0.5, 0.21, 0.03))
# Antennerna står i bakkanten, de yttre lutar utåt
for x, a in ((-0.6, -12), (0, 0), (0.6, 12)):
    put('joints_ink', f'cyl(0.085, 0.14, 32, axis=x, at=({x:g}, 0.46, 0.4))')
    put('antennas', f'box(0.12, 0.07, 0.95) | bevel(vertical, 0.03, 4) | move(0, 0, 0.475) | rot(0, {a}, 0) | move({x:g}, 0.46, 0.42)')
emit()
