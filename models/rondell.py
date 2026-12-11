"""Rondellen runt torget som Sculta-modell. Bygg om:

    python3 models/rondell.py | npx -y sculta-3d eval --strict --scene --out /tmp/rondell.glb
    npx -y gltfpack -i /tmp/rondell.glb -o models/rondell.glb -cc -kn

Körbanan (radie 5,5–8,4), ytterkantstenen, lyktorna och mittbatteriet ligger kvar i main.js. Modellen lägger till
mittön: inre kantsten, en lätt upphöjd stensatt yta som lastbilar kan köra upp på, en gräsring med buskar
mellan lyktorna (lyktorna står på radie 4,8 var 45:e grad), och refuger med "håll höger"-skylt där Storgatan
kommer in (i 45° och 225° här, eftersom Scultas y är -z i main.js). Mitten i origo, skala 1.
Gräset slutar under 0,2, så mittbatteriets orange sken (y 0,215) syns över det vid avbrott.
*_plot gräs, *_hedge buskar, *_plinth sten, *_ink skylten, resten ljus kantsten.
"""
from math import cos, sin, radians, pi
from sculta import put, pts, emit

f = lambda v: f'{round(v, 4):g}'


def ring(r0, r1, z0, z1, segs=96):
    return f'pipe({f(r1)}, {f(r0)}, {f(z1 - z0)}, segs={segs}) | move(0, 0, {f((z0 + z1) / 2)})'


put('kerb_inner', ring(5.3, 5.55, 0, 0.21))
put('apron_plinth', ring(4.92, 5.3, 0, 0.16) + f' | cut({ring(5.09, 5.12, 0.1, 0.2)})')  # stensatt ring med en fog
put('lawn_plot', ring(3.98, 4.92, 0, 0.18))
# Buskar mellan lyktorna, två klot var
bush = []
for k in range(8):
    a = pi / 8 + k * pi / 4
    x, y = 4.45 * cos(a), 4.45 * sin(a)
    bush.append(f'sphere(0.3, segs=12, at=({f(x)}, {f(y)}, 0.32))')
    bush.append(f'sphere(0.22, segs=10, at=({f(x + 0.22 * cos(a + pi / 2))}, {f(y + 0.22 * sin(a + pi / 2))}, 0.28))')
put('bushes_hedge', bush[0] + ''.join(f' | add({b})' for b in bush[1:]))

# Refugerna: droppformade, mitt i Storgatan där den möter rondellen, med en blå skylt mot trafiken
drop = '[(8.6, 0), (9.0, 0.22), (9.8, 0.3), (10.7, 0.22), (11.0, 0), (10.7, -0.22), (9.8, -0.3), (9.0, -0.22)]'
for deg in (45, 225):
    put(f'island{deg}', f'extrude2d({drop}, 0, 0.26) | rot(0, 0, {deg})')
    put(f'island{deg}_plot', f'box(1.4, 0.3, 0.02) | move(9.85, 0, 0.27) | rot(0, 0, {deg})')  # gräs på refugen
    a = radians(deg)
    put(f'post{deg}', f'cyl(0.035, 1.0, segs=8) | move({f(10.3 * cos(a))}, {f(10.3 * sin(a))}, 0.76)')
    put(f'sign{deg}_ink', f'cyl(0.2, 0.03, segs=20, axis=x) | rot(0, 0, {deg}) | move({f(10.33 * cos(a))}, {f(10.33 * sin(a))}, 1.12)')
    put(f'arrow{deg}', f'box(0.03, 0.05, 0.22) | rot(0, 45, 0) | rot(0, 0, {deg}) | move({f(10.355 * cos(a))}, {f(10.355 * sin(a))}, 1.12)')

emit()
