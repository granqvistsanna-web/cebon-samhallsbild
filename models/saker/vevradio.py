"""Vevradio: högtalare, upplyst skala, vev på sidan och solcell på taket. Bygg om: se form.py."""
from sculta import put, box, emit
from form import front, disc, tube
from math import cos, sin, radians

W, D, H = 1.6, 0.56, 0.95
F = -D / 2
put('body', front(W, H, D, 0, 0, H / 2 + 0.05, 0.14))
put('feet_ink', box(0.22, 0.4, 0.06, -0.5, 0, 0)); put('feet_ink', box(0.22, 0.4, 0.06, 0.5, 0, 0))
# Högtalaren till vänster: mörk skiva med tre ljusa ribbor
put('speaker_ink', disc(0.32, 0.04, -0.37, F - 0.01, 0.52))
for z, w in ((0.36, 0.36), (0.47, 0.5), (0.58, 0.5), (0.69, 0.36)):
    put('bars', front(w, 0.035, 0.03, -0.37, F - 0.035, z, 0.016, 3))
# Skalan och vredet till höger
put('dial_ink', front(0.58, 0.28, 0.04, 0.39, F - 0.01, 0.7, 0.05))
put('dial_light', front(0.48, 0.18, 0.03, 0.39, F - 0.03, 0.7, 0.025))
put('knobs_ink', disc(0.1, 0.1, 0.25, F - 0.03, 0.34)); put('knobs_ink', disc(0.1, 0.1, 0.53, F - 0.03, 0.34))
# Solcellen på taket
put('panel_solar', box(0.9, 0.36, 0.03, 0.05, 0, H + 0.04))
# Veven på högra sidan: nav, arm snett bakåt uppåt och knopp
X, A, L = W / 2, 25, 0.46
put('hub_ink', disc(0.14, 0.1, X + 0.04, 0, 0.5, 'x'))
put('crank_accent', f'box(0.05, {L + 0.13:g}, 0.13, at=(0, {L / 2:g}, 0)) | bevel(all, 0.015) | rot({A}, 0, 0) | move({X + 0.11:g}, 0, 0.5)')
put('knob_ink', disc(0.085, 0.24, X + 0.24, L * cos(radians(A)), 0.5 + L * sin(radians(A)), 'x', 48))
# Antennen: rak, utdragen i två steg
put('antenna_ink', f'cyl(0.06, 0.08, 32, at=(-0.62, 0.16, {H + 0.07:g}))')
put('antenna_ink', tube([(-0.62, 0.16, H + 0.05), (-0.46, 0.16, 1.4)], 0.028)); put('antenna_ink', tube([(-0.46, 0.16, 1.4), (-0.3, 0.16, 1.8)], 0.017))
put('antenna_ink', 'sphere(0.04, at=(-0.3, 0.16, 1.8))')
emit()
