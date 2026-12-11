"""Bron över ån (Storgatan) som Sculta-modell. Bygg om:

    python3 models/bro.py | npx -y sculta-3d eval --strict --scene --out /tmp/bro.glb
    npx -y gltfpack -i /tmp/bro.glb -o models/bro.glb -cc -kn

Brobanan själv ligger kvar i main.js (bilarna kör på den, ovansidan på 0,3). Modellen är allt runt omkring:
kantbalk, trottoarkanter, öppna räcken med stolpar, stenpelare med lyktor i hörnen, landfästen och
spetsiga bropelare som syns i vattnet på båda sidor. Bredd längs x (brobanan är 4 bred), längd L längs y.
main.js vrider modellen som brobanan och sträcker den längs bron om bron blir en annan längd än L.
Ån ligger nästan i marknivå (0,12), så det finns ingen plats för en båge under.
*_plinth sten, *_ink mörkt (lyktor), resten lera.
"""
from sculta import put, box, pts, emit

L, B = 9.92, 2.0  # brons längd och halva bredd
D = 0.3  # brobanans ovansida
E = L / 2

# Kantbalk längs båda sidor, ner till vattnet, och en trottoarkant innanför räcket
put('fascia', ' | add('.join([box(0.14, L, D + 0.04, s * (B + 0.02), 0, 0) for s in (-1, 1)]) + ')')
put('kerbs', ' | add('.join([box(0.36, L - 0.7, 0.07, s * 1.8, 0, D) for s in (-1, 1)]) + ')')
# Räcken: stolpar var 0,55, ledstång och mellanribba
posts = [(s * (B - 0.05), y / 100, D + 0.07) for s in (-1, 1) for y in range(-int(E * 100) + 60, int(E * 100) - 59, 55)]
put('rails', f'box(0.07, 0.07, 0.5, at={pts([(x, y, z + 0.25) for x, y, z in posts])})'
    + ''.join(f' | add({box(0.12, L - 0.7, 0.06, s * (B - 0.05), 0, D + 0.57)}) | add({box(0.04, L - 0.7, 0.04, s * (B - 0.05), 0, D + 0.34)})' for s in (-1, 1)))
# Stenpelare i brons fyra hörn med lock och en lykta
corners = [(s * (B - 0.02), t * (E - 0.2)) for s in (-1, 1) for t in (-1, 1)]
put('pillars_plinth', f'box(0.4, 0.4, 0.95, at={pts([(x, y, 0.475) for x, y in corners])})')
put('caps', f'box(0.48, 0.48, 0.08, at={pts([(x, y, 0.99) for x, y in corners])})')
put('lanterns_ink', f'box(0.16, 0.16, 0.26, at={pts([(x, y, 1.16) for x, y in corners])})'
    + f' | add(cone(0.14, 0.02, 0.1, segs=4, at={pts([(x, y, 1.34) for x, y in corners])}))')
# Landfästen: stenblock utanför kantbalken vid båda ändarna
put('abutments_plinth', f'box(0.45, 1.1, 0.26, at={pts([(s * (B + 0.3), t * (E - 0.75), 0.13) for s in (-1, 1) for t in (-1, 1)])})')
# Bropelare i ån: spetsiga i båda ändar, sticker ut på båda sidor om bron
piers = ' | add('.join([f'cyl(0.24, 0.24, segs=16) | scale(12.5, 1, 1) | move(0, {y:g}, 0.12)' for y in (-L / 6, L / 6)]) + ')'
put('piers_plinth', piers)

emit()
