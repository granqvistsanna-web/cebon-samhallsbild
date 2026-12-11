"""Kyrkan som Sculta-modell. Bygg om:

    python3 models/kyrka.py | npx -y sculta-3d eval --strict --scene --out /tmp/kyrka.glb
    npx -y gltfpack -i /tmp/kyrka.glb -o models/kyrka.glb -cc -kn

En vitputsad landsortskyrka: långhus med sadeltak och höga rundbågefönster, rund absid mot torget (+y),
västtorn mot -y med ljudluckor, urtavlor och en hög mörk spira med kula och kors.
Samma mått och läge som platshållaren: långhuset 3,2 brett och 6 långt kring origo, tornet 1,7 i fyrkant
med mitten 3,6 ut mot -y (blir +z i GLB, main.js vrider kyrkan som platshållaren).
*_glass blir stearinljus vid avbrott (main.js), *_roof stadens tak, *_ink mörkt (spira, luckor), resten vit lera.
"""
from sculta import put, box, pts, emit

f = lambda v: f'{round(v, 4):g}'
W, L, H = 3.2, 6.0, 3.6  # långhuset
TY, TS, TH = -3.6, 1.7, 6.5  # tornets mitt, sida och höjd


def prism(prof, a, b):
    """Ett tvärsnitt [(x, z)] draget längs y från a till b."""
    p = '[' + ', '.join(f'({f(u)}, {f(z)})' for u, z in prof) + ']'
    return f'extrude2d({p}, {f(-b)}, {f(-a)}) | rot(90, 0, 0)'


def arch(w, h, x, y, z, axis):
    """Rundbåge: ett rakt stycke och en halv cylinder ovanpå, att skära ur väggen (axis = väggens normal, x eller y)."""
    bx = (0.4, w, h) if axis == 'x' else (w, 0.4, h)
    return (f'box({f(bx[0])}, {f(bx[1])}, {f(bx[2])}, at=({f(x)}, {f(y)}, {f(z + h / 2)}))'
            f' | add(cyl({f(w / 2)}, 0.4, segs=16, axis={axis}, at=({f(x)}, {f(y)}, {f(z + h)})))')


# ---------- Långhuset ----------
wx = [-1.6, 0.0, 1.6]  # tre fönster per långsida, längs y
nave = box(W, L, H, 0, 0, 0)
for s in (-1, 1):
    for y in wx:
        nave += f' | cut({arch(0.5, 1.3, s * W / 2, y, 1.2, "x")})'
put('nave', nave)
put('nave_glass', ' | add('.join([f'box(0.04, 0.5, 1.5, at=({f(s * (W / 2 - 0.12))}, {f(y)}, 1.95))' for s in (-1, 1) for y in wx]) + ')' * 5)
put('base_plinth', box(W + 0.08, L + 0.08, 0.25, 0, 0, 0))
# Sadeltak med takfot, och en vit gavelspets under taket i båda ändar
k = 2.0 / (W / 2 + 0.25)
put('nave_roof', prism([(-W / 2 - 0.25, -0.12), (W / 2 + 0.25, -0.12), (W / 2 + 0.25, 0), (0, 2.0), (-W / 2 - 0.25, 0)], -L / 2 - 0.2, L / 2 + 0.2) + f' | move(0, 0, {H:g})')
put('gables', prism([(-W / 2, -0.01), (W / 2, -0.01), (0, 2.0 - 0.1 - k * 0.25)], -L / 2, L / 2) + f' | move(0, 0, {H:g})')
# Rund absid mot torget, med eget koniskt tak och ett fönster
put('apse', f'cyl(1.2, {H - 0.6:g}, segs=24) | move(0, {L / 2:g}, {(H - 0.6) / 2:g})' + f' | cut({arch(0.4, 1.1, 0, L / 2 + 1.2, 1.1, "y")})')
put('apse_glass', f'box(0.4, 0.04, 1.25, at=(0, {L / 2 + 1.08:g}, 1.75))')
put('apse_roof', f'cone(1.35, 0.15, 1.1, segs=24) | move(0, {L / 2:g}, {H - 0.6 + 0.55:g})')
# Sidoingång mot torgets sida (+x), med ett litet vapenhus
put('porch', box(1.1, 1.2, 1.9, W / 2 + 0.5, 1.6, 0) + f' | cut({box(0.4, 0.5, 1.1, W / 2 + 1.05, 1.6, 0.25)})')
put('porch_roof', prism([(-0.7, -0.08), (0.7, -0.08), (0.7, 0), (0, 0.6), (-0.7, 0)], -0.7, 0.7) + f' | rot(0, 0, 90) | move({W / 2 + 0.5:g}, 1.6, 1.9)')
put('door_ink', box(0.04, 0.42, 1.0, W / 2 + 1.03, 1.6, 0.25))

# ---------- Tornet ----------
tower = box(TS, TS, TH, 0, TY, 0)
for sx, sy, ax in [(1, 0, 'x'), (-1, 0, 'x'), (0, 1, 'y'), (0, -1, 'y')]:  # ljudluckor högst upp, en per sida
    tower += f' | cut({arch(0.46, 0.8, sx * TS / 2, TY + sy * TS / 2, TH - 1.6, ax)})'
tower += f' | cut({arch(0.6, 1.2, 0, TY - TS / 2, 0.25, "y")})'  # portalen
put('tower', tower)
put('louvres_ink', ' | add('.join([f'box({f(0.04 if ax == "x" else 0.46)}, {f(0.46 if ax == "x" else 0.04)}, 1.0, at=({f(sx * (TS / 2 - 0.14))}, {f(TY + sy * (TS / 2 - 0.14))}, {f(TH - 1.15)}))'
                                    for sx, sy, ax in [(1, 0, 'x'), (-1, 0, 'x'), (0, 1, 'y'), (0, -1, 'y')]]) + ')' * 3)
put('portal_ink', box(0.6, 0.04, 1.45, 0, TY - TS / 2 + 0.14, 0.25))
put('cornice', box(TS + 0.16, TS + 0.16, 0.12, 0, TY, TH - 0.06))
put('band', box(TS + 0.08, TS + 0.08, 0.08, 0, TY, H))
# Urtavlor på tre sidor, under ljudluckorna
put('clocks_ink', f'cyl(0.28, 0.04, segs=24, axis=x, at=[({f(TS / 2 + 0.02)}, {TY}, {TH - 2.35}), ({f(-TS / 2 - 0.02)}, {TY}, {TH - 2.35})])'
    f' | add(cyl(0.28, 0.04, segs=24, axis=y, at=(0, {f(TY - TS / 2 - 0.02)}, {TH - 2.35})))')
put('clockfaces', f'cyl(0.22, 0.05, segs=24, axis=x, at=[({f(TS / 2 + 0.03)}, {TY}, {TH - 2.35}), ({f(-TS / 2 - 0.03)}, {TY}, {TH - 2.35})])'
    f' | add(cyl(0.22, 0.05, segs=24, axis=y, at=(0, {f(TY - TS / 2 - 0.03)}, {TH - 2.35})))')
# Spiran: åttkantig, smal och hög, med kula och kors
put('spire_ink', f'cone(1.0, 0.03, 3.4, segs=8) | rot(0, 0, 22.5) | move(0, {TY}, {TH + 1.7:g})')
put('orb', f'sphere(0.12, segs=12, at=(0, {TY}, {TH + 3.45:g}))')
put('cross', box(0.05, 0.05, 0.55, 0, TY, TH + 3.5) + f' | add({box(0.3, 0.05, 0.05, 0, TY, TH + 3.85)})')

emit()
