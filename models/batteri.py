"""Batterienheten (Cebons batteri) som Sculta-modell. Samma modell står vid alla platser. Bygg om:

    python3 models/batteri.py | npx -y sculta-3d eval --strict --scene --out /tmp/batteri.glb
    npx -y gltfpack -i /tmp/batteri.glb -o models/batteri.glb -noq -kn  # -noq: main.js räknar om hörnen, de får inte vara kvantiserade

Ett skåp 1,3 brett (x), 0,9 djupt (y) och 1 högt (z), framsidan mot -y. main.js skalar det till samma mått som
platshållarlådan, så måtten här är bara proportioner. *_accent blir orange, *_ink mörkt, *_light lyser vid avbrott.
"""
from sculta import put, box, pts, emit

W, D, H = 1.3, 0.9, 1.0
FY = -D / 2  # framsidan

# Sockel: mörk, indragen, så skåpet ser ut att sväva en aning över marken
put('base_ink', box(W - 0.1, D - 0.1, 0.08, 0, 0, 0))
# Kroppen med rundade lodräta kanter, två dörrar med en fog emellan och en fog runt om
body = f'box({W - 0.04:g}, {D - 0.04:g}, 0.8) | bevel(vertical, 0.06, 3) | move(0, 0, 0.48)'
body += f' | cut({box(0.012, 0.04, 0.66, 0, FY + 0.02, 0.14)})'  # fogen mellan dörrarna
body += f' | cut({box(1.1, 0.04, 0.012, 0, FY + 0.02, 0.14)}) | cut({box(1.1, 0.04, 0.012, 0, FY + 0.02, 0.79)})'
body += f' | cut(box(0.012, 0.04, 0.66, at={pts([(-0.55, FY + 0.02, 0.47), (0.55, FY + 0.02, 0.47)])}))'
# Ventilationsgaller på gavlarna: fem slitsar per sida
slots = [(s * (W / 2 - 0.02), 0, 0.3 + i * 0.07) for s in (-1, 1) for i in range(5)]
body += f' | cut(box(0.04, 0.5, 0.025, at={pts(slots)}))'
put('cabinet', body)
# Locket: skjuter ut lite runt om, med en rundad kant
put('lid', f'box({W + 0.04:g}, {D + 0.04:g}, 0.08) | bevel(vertical, 0.08, 3) | move(0, 0, 0.92)')
# Orange rand på locket: det som syns uppifrån i översikten, som platshållarens
put('stripe_accent', box(1.0, 0.46, 0.015, 0, 0, 0.96))
# Det orange bandet under locket, runt hela skåpet (Cebons färg)
put('band_accent', f'box({W - 0.02:g}, {D - 0.02:g}, 0.07) | bevel(vertical, 0.06, 3) | move(0, 0, 0.845)')
# Handtag på dörrarna
put('handles_ink', f'box(0.03, 0.03, 0.2, at={pts([(-0.05, FY - 0.005, 0.5), (0.05, FY - 0.005, 0.5)])})')
# Statuspanel uppe till vänster: mörk ram och en ljusremsa som lyser vid avbrott
put('panel_ink', box(0.3, 0.02, 0.14, -0.33, FY - 0.005, 0.6))
put('status_light', box(0.22, 0.02, 0.05, -0.33, FY - 0.012, 0.645))
# Blixten på högra dörren, i orange
bolt = '[(0.03, 0.12), (-0.06, -0.01), (-0.005, -0.01), (-0.03, -0.12), (0.06, 0.015), (0.005, 0.015)]'
put('bolt_accent', f'extrude2d({bolt}, 0, 0.02) | rot(90, 0, 0) | move(0.33, {FY - 0.005:g}, 0.62)')

emit()
