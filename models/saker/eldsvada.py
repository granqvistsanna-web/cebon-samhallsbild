"""Eldsvåda: ett batteri som brinner, med tre enkla lågor. Bygg om: se form.py."""
from sculta import put, emit
from form import block, front, flame

W, D, H = 1.3, 0.8, 0.62
F = -D / 2
put('base_ink', block(W - 0.08, D - 0.08, 0.08, 0, 0, 0, 0.1))
put('body', block(W, D, H - 0.06, 0, 0, 0.06, 0.12, 8))
put('top_ink', block(W + 0.012, D + 0.012, 0.14, 0, 0, H - 0.1, 0.12, 8))  # sotad överdel
put('symbol_ink', front(0.56, 0.26, 0.03, 0, F - 0.005, 0.27, 0.05))
put('symbol_ink', front(0.06, 0.12, 0.03, 0.31, F - 0.005, 0.27, 0.02))
put('symbol_accent', front(0.12, 0.17, 0.03, -0.17, F - 0.015, 0.27, 0.02))  # en stapel kvar

# Lågorna står på locket. Kärnan är ljus lera med en lampa i: lera mot orange på dagen, orange mot mörkt vid avbrott.
Z = H + 0.03
put('flames_accent', flame(1.2, 0.04, 0, 0.1, Z, tilt=35))
put('flames_accent', flame(0.68, 0.04, -0.4, -0.08, Z, -1, tilt=35))
put('flames_accent', flame(0.56, 0.04, 0.4, 0.16, Z, tilt=35))
put('core', flame(0.7, 0.04, 0.07, 0.03, Z + 0.02, tilt=35))
put('core_light', flame(0.42, 0.04, 0.12, -0.02, Z + 0.04, tilt=35))
emit()
