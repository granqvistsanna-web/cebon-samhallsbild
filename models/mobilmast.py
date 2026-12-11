"""Mobilmasten som Sculta-modell. Bygg om:

    python3 models/mobilmast.py | npx -y sculta-3d eval --strict --scene --out /tmp/mobilmast.glb
    npx -y gltfpack -i /tmp/mobilmast.glb -o models/mobilmast.glb -cc -kn

En smalnande fackverksmast med tre ben och kryssförband, plattform med tre panelantenner,
två länkparaboler, åskledare i toppen och ett teknikskåp på en gjuten platta vid foten.
Skala 1, foten i origo (main.js ställer den där platshållarstolpen stod). Varningsljuset sitter i main.js på y 12,3, på åskledarens spets.
Delarna utan ändelse blir stål (stadens takgrå i main.js), *_cabinet stadens lera, *_ink mörkt.
"""
from math import cos, sin, radians, atan2, degrees, sqrt
from sculta import put, emit

f = lambda v: f'{round(v, 4):g}'
H, R0, R1, N = 10.6, 0.55, 0.2, 7  # fackverkets höjd, omkretsradie nere och uppe, antal sektioner
CORNERS = [90, 210, 330]  # en sida vänd mot -y (framsidan)
rad = lambda z: R0 + (R1 - R0) * z / H
T = 0.04  # stångtjocklek


def face_bar(r, z, length, tilt=0.0, face=0):
    """En stång i en av triangelns sidor: längs sidan, lutad tilt grader i sidans plan, mitt i sidan på höjden z."""
    a = radians(CORNERS[face] + 60)  # sidans mittpunkt ligger mitt emellan två hörn
    mx, my = r / 2 * cos(a), r / 2 * sin(a)
    return f'box({f(length)}, {T}, {T}) | rot(0, {f(tilt)}, 0) | rot(0, 0, {f(degrees(a) + 90)}) | move({f(mx)}, {f(my)}, {f(z)})'


steel = []
dz = H / N
for k in range(N):
    z0, z1 = k * dz, (k + 1) * dz
    r = rad((z0 + z1) / 2)
    for c in CORNERS:  # benen: raka inom sektionen, ett steg smalare för varje sektion
        steel.append(f'cyl({T + 0.015}, {f(dz + 0.02)}, segs=8) | move({f(r * cos(radians(c)))}, {f(r * sin(radians(c)))}, {f((z0 + z1) / 2)})')
    side = r * sqrt(3)
    brace = sqrt(side ** 2 + dz ** 2)
    th = degrees(atan2(dz, side))
    for face in range(3):
        steel.append(face_bar(r, z1, side))  # tvärslå överst i sektionen
        for s in (-1, 1):  # kryss
            steel.append(face_bar(r, (z0 + z1) / 2, brace - 0.06, s * th, face))
put('lattice', steel[0] + ''.join(f' | add({e})' for e in steel[1:]))

# Plattformen och panelantennerna
put('platform', f'cyl(0.62, 0.06, segs=3) | rot(0, 0, 90) | move(0, 0, {H + 0.03:g})')
panels = []
for c in CORNERS:
    a = radians(c + 60)
    panels.append(f'box(0.26, 0.09, 1.05) | rot(0, 0, {f(c + 60 + 90)}) | move({f(0.42 * cos(a))}, {f(0.42 * sin(a))}, {H + 0.65:g})')
put('panels', panels[0] + ''.join(f' | add({e})' for e in panels[1:]))
put('head', f'cyl(0.09, 1.3, segs=12) | move(0, 0, {H + 0.65:g})')
put('rod', f'cyl(0.03, 0.42, segs=8) | move(0, 0, {H + 1.49:g}) | add(cyl(0.045, 0.06, segs=8) | move(0, 0, {H + 1.3:g}))')
# Två länkparaboler, vända utåt åt var sitt håll
for c, z in [(210, 7.2), (330, 6.0)]:
    a, d = radians(c), rad(z) + 0.16
    put(f'dish{c}', f'cone(0.12, 0.26, 0.12, segs=20) | rot(-90, 0, 0) | rot(0, 0, {f(c - 90)}) | move({f(d * cos(a))}, {f(d * sin(a))}, {z})')
# Foten: gjuten platta och ett teknikskåp med reservbatteri
put('pad_ink', 'box(1.7, 1.7, 0.12) | move(0, 0, 0.06)')
put('box_cabinet', 'box(0.62, 0.42, 0.78) | bevel(vertical, 0.03, 2) | move(0.5, -0.62, 0.51)')
put('lid_cabinet', 'box(0.68, 0.48, 0.05) | move(0.5, -0.62, 0.925)')

emit()
