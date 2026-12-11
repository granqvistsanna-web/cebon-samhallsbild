"""Detaljer till stadens hus som Sculta-modell: takrännor, stuprör, vindskivor, skorstenshuvar och farstukvistar. Bygg om:

    python3 models/stadshus.py | npx -y sculta-3d eval --strict --scene --out /tmp/stadshus.glb
    npx -y gltfpack -i /tmp/stadshus.glb -o models/stadshus.glb -noq -kn

Husen själva (väggar, tak, fönster) ligger kvar i main.js: fönstren släcks och tänds med elnätet där.
Varje del här står i sin egen origo, och main.js ritar den i många lägen (en InstancedMesh per del och material),
så första ordet i namnet väljer vilka lägen: gutter, pipe, barge, cap eller porch.
-noq: main.js räknar om hörnen, de får inte vara kvantiserade.

Ram (efter export): x åt sidan, y upp, z ut från väggen. I Sculta är -y ut från väggen (blir +z).
- gutter: takränna längs z, längd 1 (main.js sträcker den till husets längd), mitt i origo.
- pipe: stuprör från 0 till 1 i höjd (sträcks till takfoten).
- barge: vindskiva längs en gavels två takfall, för ett tak 1 brett och 1 högt (sträcks som taket).
- cap: skorstenshuv, sätts ovanpå skorstenen (0,26 i fyrkant).
- porch: farstukvist med trappsteg, stolpar och ett litet sadeltak, dörren i origo och väggen i z 0.
*_roof stadens takgrå, *_plinth sten, resten vit snickerilera.
"""
from sculta import put, box, emit

f = lambda v: f'{round(v, 4):g}'

# Takränna: halvrör med öppningen uppåt
put('gutter_roof', 'pipe(0.06, 0.042, 1, segs=12) | rot(90, 0, 0) | cut(box(0.2, 1.2, 0.1, at=(0, 0, 0.05)))')
# Stuprör med en liten utkastare nertill
put('pipe_roof', 'cyl(0.03, 1, segs=8) | move(0, 0, 0.5) | add(box(0.06, 0.1, 0.03, at=(0, -0.04, 0.015)))')
# Vindskiva: ett omvänt V längs takfallen, en aning över takytan, 0,05 tjock
v = [(-0.52, 0.0), (0, 1.035), (0.52, 0.0), (0.52, -0.09), (0, 0.945), (-0.52, -0.09)]
put('barge', f'extrude2d([{", ".join(f"({f(x)}, {f(z)})" for x, z in v)}], -0.025, 0.025) | rot(90, 0, 0)')
# Skorstenshuv: list strax under toppen, en täckplatta och två rökrör
put('cap_band', box(0.32, 0.32, 0.05, 0, 0, -0.12))
put('cap_roof', box(0.38, 0.38, 0.06, 0, 0, 0))
put('cap_plinth', 'cyl(0.045, 0.14, segs=10, at=[(-0.07, 0.04, 0.13), (0.07, -0.04, 0.12)])')
# Farstukvist: två trappsteg, två stolpar, en takplatta och ett litet sadeltak med nocken ut från väggen
put('porch_plinth', box(0.98, 0.46, 0.08, 0, -0.23, 0) + ' | add(' + box(0.78, 0.26, 0.07, 0, -0.13, 0.08) + ')')
put('porch', 'cyl(0.028, 0.85, segs=8, at=[(-0.42, -0.5, 0.505), (0.42, -0.5, 0.505)])'
    + ' | add(' + box(0.92, 0.56, 0.04, 0, -0.28, 0.93) + ')'
    + ' | add(' + box(0.06, 0.06, 0.12, 0, -0.03, 0.88) + ')')  # konsol mot väggen
put('porch_roof', 'extrude2d([(-0.5, 0), (0.5, 0), (0.5, 0.03), (0, 0.3), (-0.5, 0.03)], 0, 0.6) | rot(90, 0, 0) | move(0, 0, 0.97)')

emit()
