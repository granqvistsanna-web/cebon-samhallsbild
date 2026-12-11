"""Brandsläckare med slang, handtag och manometer. Bygg om: se form.py."""
from sculta import put, box, emit
from form import disc, flame, tube, smooth

put('foot_ink', 'cyl(0.4, 0.12, 64, at=(0, 0, 0.06))')
put('tank_accent', 'revolve([(0, 0.1), (0.38, 0.1), (0.38, 1.2), (0.36, 1.32), (0.29, 1.42), (0.18, 1.48), (0, 1.49)], 64)')
put('label', 'cyl(0.386, 0.52, 64, at=(0, 0, 0.72))')
# Lågan på etiketten, vriden mot kameran
put('flame_ink', flame(0.42, 0.06, 0.258, -0.258, 0.52))
# Ventilen med manometer, två handtag och slang
put('valve_ink', 'cyl(0.11, 0.22, 40, at=(0, 0, 1.56))')
put('valve_ink', box(0.2, 0.2, 0.14, 0, 0, 1.62))
put('levers_ink', 'box(0.62, 0.13, 0.05) | bevel(vertical, 0.05, 6) | move(-0.22, 0, 1.69)')
put('levers', 'box(0.66, 0.13, 0.05) | bevel(vertical, 0.05, 6) | move(-0.3, 0, 0) | rot(0, 20, 0) | move(0.04, 0, 1.79)')
put('gauge_ink', disc(0.1, 0.08, 0, -0.13, 1.6, segs=48))
put('gauge_light', disc(0.07, 0.03, 0, -0.17, 1.6, segs=48))
put('hose_ink', tube(smooth([(0.06, 0, 1.69), (0.24, 0, 1.7), (0.43, 0, 1.56), (0.5, 0, 1.25), (0.49, 0, 0.85)]), 0.042))
put('nozzle_ink', 'cone(0.085, 0.05, 0.34) | move(0.49, 0, 0.66)')
put('clip_ink', box(0.2, 0.06, 0.05, 0.42, 0, 0.95))
emit()
