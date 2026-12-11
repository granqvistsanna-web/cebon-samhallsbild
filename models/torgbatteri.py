"""Mittbatteriet på torget (Energilager för orten) som Sculta-modell. Bygg om:

    python3 models/torgbatteri.py | npx -y sculta-3d eval --strict --scene --out /tmp/torgbatteri.glb
    npx -y gltfpack -i /tmp/torgbatteri.glb -o models/torgbatteri.glb -noq -kn

Samma siluett och mått som platshållaren i main.js (radie 1,6, drygt 6,4 högt), i gruppens egna enheter:
main.js lägger modellen i gruppen `hub`, som skalar den till drygt 10 högt. Blixten sitter mot -y,
main.js vrider modellen 45° så att den vänder sig mot översiktskameran.
Namn: charge1–3 är laddningsringarna (var sitt material i main.js, tänds nerifrån vid avbrott),
*_trunk sockelns mörka list, *_pad torgets platta, *_accent orange, *_ink mörkt. Resten blir lera.
"""
from sculta import put, emit

R = 1.6  # kroppens radie


def cyl(name, r, z0, z1, segs=48, extra=''):
    put(name, f'cyl({r:g}, {z1 - z0:g}, segs={segs}){extra} | move(0, 0, {(z0 + z1) / 2:g})')


# Sockel: mörk list, platta och ett trappsteg upp mot batteriets fot
cyl('base_trunk', 3.1, 0, 0.14)
cyl('slab_pad', 3.0, 0.1, 0.35)
cyl('step_pad', 2.3, 0.35, 0.47)
cyl('foot', 1.82, 0.47, 0.78, extra=' | bevel(top_rim, 0.06, 2)')  # minuspolens fot
# Kroppen i bläck, med de tre laddningscellerna en aning utanpå och mörka fogar emellan
cyl('body_ink', R, 0.75, 5.62)
for i in range(3):
    z = 1.0 + i * 0.85
    cyl(f'charge{i + 1}', R + 0.035, z, z + 0.62, extra=' | bevel(top_rim, 0.02, 1) | bevel(bottom_rim, 0.02, 1)')
# Papperslappen med en orange rand upptill och nedtill och blixten mot -y
cyl('label', R + 0.03, 3.85, 5.15)
cyl('trim_accent', R + 0.05, 3.85, 3.93)
cyl('trim2_accent', R + 0.05, 5.07, 5.15)
bolt = '[(0.12, 0.52), (-0.3, -0.04), (-0.03, -0.04), (-0.14, -0.52), (0.3, 0.06), (0.03, 0.06)]'
put('bolt_accent', f'extrude2d({bolt}, 0, 0.14) | rot(90, 0, 0) | move(0, {-(R - 0.02):g}, 4.5)')
# Axeln rundas av mot pluspolen, som på ett riktigt batteri
cyl('shoulder', R + 0.06, 5.6, 5.86, extra=' | bevel(top_rim, 0.12, 3)')
cyl('neck_ink', 0.7, 5.84, 5.92)
cyl('terminal', 0.62, 5.9, 6.4, segs=32, extra=' | bevel(top_rim, 0.08, 3)')

emit()
