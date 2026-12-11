"""Vattentornet som Sculta-modell. Bygg om:

    python3 models/vattentorn.py | npx -y sculta-3d eval --strict --scene --out /tmp/vattentorn.glb
    npx -y gltfpack -i /tmp/vattentorn.glb -o models/vattentorn.glb -cc -kn

Ett svamptorn: smalnande skaft som vidgar sig i en kon upp mot en rund cistern med plåttak.
Skalan är 1 (main.js ställer det där platshållaren stod, med foten i origo). Platshållaren var 8,8 hög
med cisternen 1,9 i radie; varningsljuset sitter i main.js på y 9,1, ovanpå toppluckan här.
Inget batteri: glaset (*_glass) släcks vid strömavbrott. *_roof får stadens tak, *_ink mörkt, resten stadens lera (main.js).
"""
from sculta import put, pts, emit

# Sockel och skaft
put('foot_plinth', 'cyl(1.1, 0.3, segs=32) | move(0, 0, 0.15)')
put('shaft', 'cone(0.78, 0.6, 5.8, segs=32) | move(0, 0, 3.2)')
# Svampen: konen ut till cisternen
put('flare', 'cone(0.6, 1.95, 1.0, segs=40) | move(0, 0, 6.6)')
# Cisternen med två smala band
put('tank', 'cyl(1.95, 1.4, segs=40) | move(0, 0, 7.8)')
put('bands', 'cyl(1.99, 0.07, segs=40) | move(0, 0, 7.35) | add(cyl(1.99, 0.07, segs=40) | move(0, 0, 8.25))')
# Ett glasat band runt cisternen, mellan de två banden (släcks vid avbrott)
put('tank_glass', 'cyl(1.97, 0.26, segs=40) | move(0, 0, 7.8)')
# Plåttaket: flack kon och en topplucka där varningsljuset sitter
put('cap_roof', 'cone(2.08, 0.32, 0.45, segs=40) | move(0, 0, 8.72)')
put('hatch_roof', 'cyl(0.3, 0.18, segs=20) | move(0, 0, 9.0)')
# Dörr och trappfönster längs skaftet, mot kameran (-y)
put('door_ink', 'box(0.4, 0.12, 0.75, at=(0, -0.75, 0.68))')
put('shaft_glass', 'box(0.14, 0.12, 0.34, at=' + pts([(0, -(0.78 - 0.18 * (z - 0.3) / 5.8 - 0.02), z) for z in (1.8, 3.0, 4.2, 5.4)]) + ')')

emit()
