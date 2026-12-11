"""Bostäder som Sculta-modell. Bygg om (se också models/CREDITS.md):

    python3 models/bostader.py | npx -y sculta-3d eval --strict --scene --out /tmp/bostader.glb
    npx -y gltfpack -i /tmp/bostader.glb -o models/bostader.glb -cc -kn

Samma kvarter som platshållaren: den förberedda villan och flerfamiljshuset har batteri (glaset lyser),
de fyra grannvillorna har inget (glaset släcks). Lekplatsen ligger mot ån i öster.
Batterierna står kvar i main.js vid x -1.2, y 5.2 och x 5.3, y 3.4, så där är fritt.
Allt håller sig innanför lyktringen på plattan (radie 8.75). Grannhusen i fram- och bakkant ligger
lite närmare mitten än i platshållaren, och det främre huset är något mindre, så att de får plats.
Boxen går från x -7.5 till 7.5 och y -7.48 till 7.48. Hjälpfunktioner och namnregler: sculta.py.
Egna namn här: *_hedge (häck och trädkronor) och *_plot (gräsmatta) får platshållarens färger.
"""
from math import atan, degrees
from sculta import put, box, pts, volume, emit

n = lambda v: f'{round(v, 3):g}'
p2 = lambda ps: '[' + ', '.join(f'({n(x)}, {n(y)})' for x, y in ps) + ']'


def prof(a, zb, f, s):
    """Takprofil tvärs taket: takfot med en rak kant f hög, nock mitt på. s = taklutningen."""
    return [(-a, zb), (a, zb), (a, zb + f), (0, zb + f + s * a), (-a, zb + f)]


def prism(p, length):  # profilen i x/z, utdragen längs y
    return f'extrude2d({p2(p)}, {n(-length / 2)}, {n(length / 2)}) | rot(90, 0, 0)'


def hedge(x0, y0, x1, y1, h=0.42):
    """Klippt häck med rundad topp, längs x eller y."""
    if x1 - x0 >= y1 - y0:
        r = (y1 - y0) / 2
        return box(x1 - x0, y1 - y0, h - r, (x0 + x1) / 2, (y0 + y1) / 2, 0) + f' | add(cyl({n(r)}, {n(x1 - x0)}, segs=16, axis=x, at=({n((x0 + x1) / 2)}, {n((y0 + y1) / 2)}, {n(h - r)})))'
    r = (x1 - x0) / 2
    return box(x1 - x0, y1 - y0, h - r, (x0 + x1) / 2, (y0 + y1) / 2, 0) + f' | add(cyl({n(r)}, {n(y1 - y0)}, segs=16, axis=y, at=({n((x0 + x1) / 2)}, {n((y0 + y1) / 2)}, {n(h - r)})))'


def house(lit, cx, cy, w, d, h, deg, R, hip=False, door=(('y', -1), 0.0), yard=None, hedges=(), solar=False):
    """En villa byggd kring origo (bredd w längs x, djup d längs y, nocken längs y), sedan vriden och flyttad.
    lit: har batteri (fönstren lyser). door: (sida, läge längs sidan). yard: tomten (x0, x1, y0, y1). hedges: häckar (x0, y0, x1, y1)."""
    wall = 'villa' if lit else 'houses'
    glass = 'villa_window' if lit else 'houses_glass'
    L = {}

    def lput(name, e):
        L.setdefault(name, []).append(e)

    def fb(face, t, ln, n0, n1, z0, z1):  # låda på en vägg: t längs väggen, n0..n1 utåt från väggen
        ax, s = face
        if ax == 'x':
            return box(n1 - n0, ln, z1 - z0, s * (w / 2 + (n0 + n1) / 2), t, z0)
        return box(ln, n1 - n0, z1 - z0, t, s * (d / 2 + (n0 + n1) / 2), z0)

    ov, ovg, t, f = 0.28, 0.16, 0.1, 0.09  # takutsprång på långsidor och gavlar, takets tjocklek, takfotens kant
    zb, a, b = h - 0.1, w / 2 + ov, d / 2 + (ov if hip else ovg)
    s = (h + R - zb - f) / a
    lput('base_plinth', box(w + 0.08, d + 0.08, 0.22, 0, 0, 0))
    lput(wall, box(w, d, h, 0, 0, 0))

    # Tak
    if hip:  # valmat tak: två sadeltak som skär varandra
        lput('roofs_roof', prism(prof(a, zb, f, s), 2 * b + 0.4)
             + f' | intersect({prism(prof(b, zb, f, s), 2 * a + 0.4)} | rot(0, 0, 90))')
        lput('trim', box(2 * a + 0.06, 2 * b + 0.06, f + 0.02, 0, 0, zb - 0.01) + ' | cut(' + box(2 * a - 0.1, 2 * b - 0.1, 1, 0, 0, zb - 0.5) + ')')
    else:  # sadeltak som ett tunt skal, så gaveln syns under det, och ljusa vindskivor runt gavlarna
        lput('roofs_roof', prism(prof(a, zb, f, s), 2 * b) + f' | cut({prism(prof(a, zb - t, f, s), 2 * b + 0.4)})')
        inner = lambda x: zb - t + f + s * (a - abs(x)) - 0.03
        lput(wall, prism([(-w / 2, h - 0.05), (w / 2, h - 0.05), (w / 2, inner(w / 2)), (0, inner(0)), (-w / 2, inner(w / 2))], d))
        for e in (-1, 1):
            lput('trim', prism(prof(a + 0.02, zb - 0.01, f + 0.03, s), 0.06) + f' | cut({prism(prof(a + 0.02, zb - 0.15, f + 0.03, s), 0.4)}) | move(0, {n(e * (b + 0.03))}, 0)')
            lput('trim', box(0.06, 2 * b, f + 0.02, e * (a + 0.01), 0, zb - 0.01))
    # Skorsten genom ena takfallet, med mörk huv
    top = h + R + 0.3
    lput(wall, box(0.3, 0.3, top - h + 0.3, w * 0.2, d * 0.22, h - 0.3))
    lput('roofs_roof', box(0.4, 0.4, 0.06, w * 0.2, d * 0.22, top))

    # Fönster: tre eller två på långsidorna, två på gavlarna, ett litet vindsfönster i gaveln. Inga där dörren sitter.
    (dface, dt) = door
    ww, wh, sill, ins = 0.5, 0.72, 0.62, 0.08
    holes = []
    ny = max(2, int((d - 0.6) / 1.05))
    for sx in (-1, 1):
        holes += [(('x', sx), (k - (ny - 1) / 2) * d / ny, sill, ww, wh) for k in range(ny)]
    for sy in (-1, 1):
        holes += [(('y', sy), u * w * 0.26, sill, ww, wh) for u in (-1, 1)]
        if not hip:
            holes.append((('y', sy), 0, h + 0.3, 0.4, 0.42))
    holes = [hl for hl in holes if not (hl[0] == dface and abs(hl[1] - dt) < 0.8 and hl[2] < 1)]
    for face, tt, z0, hw, hh in holes:
        lput(wall, 'cut(' + fb(face, tt, hw, -ins, 0.05, z0, z0 + hh) + ')')
        lput(glass, fb(face, tt, hw - 0.04, -ins, -ins + 0.04, z0 + 0.02, z0 + hh - 0.02))
        lput('trim', fb(face, tt, hw + 0.1, -0.02, 0.06, z0 - 0.05, z0 - 0.005))  # fönsterbleck
    # Ytterdörr i en nisch, trappsteg, litet skärmtak och en lampa bredvid
    lput(wall, 'cut(' + fb(dface, dt, 0.62, -0.1, 0.05, 0.22, 1.45) + ')')
    lput('doors_roof', fb(dface, dt, 0.6, -0.1, -0.06, 0.22, 1.43))
    lput('trim', fb(dface, dt, 1.0, 0, 0.42, 0, 0.14))
    lput('trim', fb(dface, dt, 1.0, 0, 0.5, 1.62, 1.69))
    lput('villa_light' if lit else glass, fb(dface, dt + 0.5, 0.1, 0, 0.06, 1.2, 1.36))

    if solar:  # solpaneler på takfallet mot +x
        z = lambda x: zb + f + s * (a - x) + 0.04
        for y in (-1.05, 0, 1.05):
            lput('villa_solar', f'box(0.95, 0.98, 0.04) | rot(0, {n(degrees(atan(s)))}, 0) | move({n(w * 0.27)}, {n(y)}, {n(z(w * 0.27))})')
    if yard:
        x0, x1, y0, y1 = yard
        lput('yards_plot', box(x1 - x0, y1 - y0, 0.03, (x0 + x1) / 2, (y0 + y1) / 2, 0))
    for hg in hedges:
        lput('yards_hedge', hedge(*hg))

    for name, (first, *rest) in L.items():
        chain = first + ''.join(f' | {e}' if e.startswith('cut(') else f' | add({e})' for e in rest)
        put(name, f'{chain} | rot(0, 0, {n(deg)}) | move({n(cx)}, {n(cy)}, 0)')


# Den förberedda villan: batteri, solpaneler mot öster, dörren mot batteriet och flerfamiljshuset
house(True, -3.6, 3.0, 3.2, 4, 2.3, 17.19, 1.15, door=(('x', 1), 0.0), solar=True,
      yard=(-2.6, 2.1, -2.6, 2.5), hedges=[(-2.6, -2.6, -2.3, 2.5), (-2.3, 2.2, 2.1, 2.5), (-2.3, -2.6, -0.4, -2.3)])
# Grannarna, utan batteri. Valmat tak på de två bakre, sadeltak på de två främre. Dörrarna vetter in mot kvarteret.
house(False, -5.2, -2.6, 2.6, 3.4, 2.1, 90, 0.95, hip=True, door=(('y', -1), 0.0),
      yard=(-1.3, 1.3, -1.9, 2.3), hedges=[(-1.3, 2.0, 1.3, 2.3)])
house(False, -1.6, -5.34, 2.6, 3.4, 2.1, 171.89, 0.95, door=(('y', -1), -0.45),
      yard=(-1.9, 1.9, -2.2, 1.85), hedges=[(-1.9, -1.2, -1.6, 1.85), (1.6, -1.2, 1.9, 1.85)])
house(False, 3.5, -5.55, 2.2, 2.6, 2.0, 183.35, 0.9, door=(('y', -1), -0.4),
      yard=(-1.6, 1.5, -1.45, 1.5), hedges=[(-1.6, -1.1, -1.35, 1.5)])
house(False, 1.4, 5.35, 2.4, 3.0, 2.0, 0, 0.9, hip=True, door=(('y', -1), 0.35),
      yard=(-1.5, 1.6, -1.9, 2.12), hedges=[(-1.2, 1.82, 1.6, 2.12), (1.3, -0.4, 1.6, 1.82)])

# Flerfamiljshuset: fyra våningar med batteri. Loggior mot framsidan, balkonger mot öster, uteplatser med häck på marken.
BX, BY, BW, BD, BH, FL = 2.6, -0.3, 3.4, 6.6, 6.6, 1.65
WY = [BY + 1.05 * (k - 2.5) for k in range(6)]  # fönster på västra långsidan
BAL = [BY + 1.65, BY - 1.65]  # balkongernas mitt på östra långsidan
EY = [c + 0.55 for c in BAL] + [BY]  # fönster bredvid balkongdörrarna och ett i mitten
volume('block', BW, BD, BH, BX, BY,
       [(1.5, -1, f) for f in (1, 2, 3)] + [(x, -1, 0) for x in (2.9, 3.75)] + [(x, s, f) for x in (1.5, 2.6, 3.7) for s in (1,) for f in range(4)],
       [(y, -1, f) for y in WY for f in range(4)] + [(y, 1, f) for y in EY for f in range(4)],
       fl=FL, ww=0.52, wh=0.85, sill=0.5)
# Trapphusets entré på framsidan, längst till vänster
put('block', 'cut(' + box(0.9, 0.36, 1.45, 1.5, BY - BD / 2, 0.22) + ')')
put('block_window', box(0.84, 0.04, 1.4, 1.5, BY - BD / 2 + 0.14, 0.22))
put('block', box(1.3, 0.7, 0.09, 1.5, BY - BD / 2 - 0.35, 1.78))
put('block_light', box(0.5, 0.05, 0.12, 1.5, BY - BD / 2 - 0.03, 1.62))
put('trim', box(1.3, 0.5, 0.12, 1.5, BY - BD / 2 - 0.25, 0))
# Loggior mot framsidan på våning 1–3: nisch, balkongfront, dörr och fönster längst in
LX, LW, LD = 3.2, 1.6, 0.6
for fl in (1, 2, 3):
    z = fl * FL
    put('block', 'cut(' + box(LW, LD + 0.1, 1.42, LX, BY - BD / 2 + LD / 2 - 0.05, z + 0.08) + ')')
    put('block_window', box(0.55, 0.04, 1.15, LX - 0.4, BY - BD / 2 + LD - 0.01, z + 0.1))
    put('block_window', box(0.5, 0.04, 0.72, LX + 0.4, BY - BD / 2 + LD - 0.01, z + 0.5))
    put('balcony', box(LW, 0.08, 0.62, LX, BY - BD / 2 + 0.04, z + 0.08))
    put('balcony', box(LW + 0.04, 0.12, 0.04, LX, BY - BD / 2 + 0.04, z + 0.92))
    put('balcony', 'box(0.04, 0.04, 0.22, at=' + pts([(LX + u * 0.5, BY - BD / 2 + 0.04, z + 0.81) for u in (-1, 1)]) + ')')
# Balkonger mot öster: platta, front med ledstång, och balkongdörr. På marken uteplatser med däck och häck.
for c in BAL:
    for fl in (1, 2, 3):
        z = fl * FL
        put('block', 'cut(' + box(0.2, 0.62, 1.3, BX + BW / 2, c - 0.55, z + 0.12) + ')')
        put('block_window', box(0.04, 0.58, 1.26, BX + BW / 2 - 0.08, c - 0.55, z + 0.14))
        put('balcony', box(0.66, 2.4, 0.12, BX + BW / 2 + 0.33, c, z - 0.06))
        put('balcony', box(0.06, 2.4, 0.58, BX + BW / 2 + 0.63, c, z + 0.06))
        put('balcony', 'box(0.66, 0.06, 0.58, at=' + pts([(BX + BW / 2 + 0.33, c + u * 1.17, z + 0.35) for u in (-1, 1)]) + ')')
        put('balcony', box(0.1, 2.44, 0.05, BX + BW / 2 + 0.63, c, z + 0.86))
        put('balcony', 'box(0.04, 0.04, 0.24, at=' + pts([(BX + BW / 2 + 0.63, c + u * 1.17, z + 0.74) for u in (-1, 0, 1)]) + ')')
    put('block', 'cut(' + box(0.2, 0.62, 1.3, BX + BW / 2, c - 0.55, 0.22) + ')')
    put('block_window', box(0.04, 0.58, 1.26, BX + BW / 2 - 0.08, c - 0.55, 0.24))
    put('trim', box(0.85, 2.4, 0.1, BX + BW / 2 + 0.425, c, 0))
    put('yards_hedge', hedge(BX + BW / 2 + 0.82, c - 1.2, BX + BW / 2 + 1.12, c + 1.2, 0.5))
# Tak: solpaneler mot söder, trapphus med hissmaskin och två ventilationshuvar
for x in (1.55, 2.5, 3.45):
    for y in (BY - 2.7, BY - 1.85, BY - 1.0, BY - 0.15):
        put('block_solar', f'box(0.85, 0.62, 0.04) | rot(-20, 0, 0) | move({n(x)}, {n(y)}, {n(BH + 0.3)})')
put('roof_plant', box(1.1, 1.4, 0.95, BX + 0.8, BY + 2.1, BH))
put('roofs_roof', box(1.2, 1.5, 0.06, BX + 0.8, BY + 2.1, BH + 0.95))
put('roof_plant', 'cyl(0.12, 0.45, segs=12, at=' + pts([(BX - 0.9, BY + 1.6, BH + 0.22), (BX - 0.9, BY + 2.4, BH + 0.22)]) + ')')

# Cykeltak väster om huset: bakvägg, två stolpar och ett lutande plåttak, med tre cyklar
SX, SY = -0.75, -1.4
put('shed', box(0.08, 2.2, 1.1, SX - 0.42, SY, 0))
put('shed', 'cyl(0.04, 1.1, segs=8, at=' + pts([(SX + 0.42, SY + u * 1.0, 0.55) for u in (-1, 1)]) + ')')
put('shed_roof', f'box(1.05, 2.4, 0.07) | rot(0, -8, 0) | move({n(SX)}, {n(SY)}, 1.16)')
for y in (SY - 0.6, SY, SY + 0.6):
    put('bikes', f'torus(0.17, 0.025, segs=16) | rot(90, 0, 0) | move({n(SX - 0.25)}, {n(y)}, 0.2)')
    put('bikes', f'torus(0.17, 0.025, segs=16) | rot(90, 0, 0) | move({n(SX + 0.27)}, {n(y)}, 0.2)')
    put('bikes', box(0.5, 0.04, 0.04, SX + 0.01, y, 0.3) + ' | add(' + box(0.04, 0.04, 0.32, SX + 0.2, y, 0.2) + ') | add(' + box(0.04, 0.3, 0.04, SX + 0.22, y, 0.5) + ')')
# Soptunnor med mörka lock vid västra gaveln
for y in (BY - 2.4, BY - 2.8, BY - 3.2):
    put('bins', box(0.34, 0.34, 0.5, BX - BW / 2 - 0.22, y, 0))
    put('bins_roof', box(0.38, 0.38, 0.05, BX - BW / 2 - 0.22, y, 0.5))

# Lekplatsen mot ån: gräsyta, sandlåda med hörnsitsar, gungställning med två gungor
put('yards_plot', box(1.95, 4.3, 0.03, 6.525, -0.7, 0))
put('play', box(1.15, 1.05, 0.18, 6.5, 0.7, 0) + ' | cut(' + box(0.95, 0.85, 1, 6.5, 0.7, 0.1) + ')')
put('play', box(0.95, 0.85, 0.1, 6.5, 0.7, 0) + ' | add(sphere(0.16, segs=10, at=(6.35, 0.8, 0.16)))')
put('play', 'box(0.3, 0.3, 0.04, at=' + pts([(6.5 + u * 0.44, 0.7 + v * 0.39, 0.2) for u, v in ((-1, -1), (1, 1))]) + ')')
for y in (-0.55, -2.55):
    for u in (-1, 1):
        put('swing', f'cyl(0.045, 1.72, segs=8) | rot(0, {n(-u * 17)}, 0) | move({n(6.8 + u * 0.25)}, {n(y)}, 0.85)')
put('swing', 'cyl(0.05, 2.1, segs=8, axis=y, at=(6.8, -1.55, 1.62))')
for y in (-1.1, -2.0):
    put('swing', 'cyl(0.012, 1.15, segs=6, at=' + pts([(6.8, y + u * 0.14, 1.04) for u in (-1, 1)]) + ')')
    put('swing', box(0.22, 0.4, 0.05, 6.8, y, 0.42))

# Träd med runda kronor i trädgårdarna och vid lekplatsen
for x, y, r in [(-5.95, 4.15, 0.62), (3.5, 6.4, 0.55), (6.9, 2.6, 0.55), (-6.3, -4.6, 0.55), (-3.0, 0.8, 0.45)]:
    put('trees', f'cyl(0.07, {n(r + 0.6)}, segs=8, at=({n(x)}, {n(y)}, {n((r + 0.6) / 2)}))')
    put('trees_hedge', f'sphere({n(r)}, segs=14, at=({n(x)}, {n(y)}, {n(r + 0.75)}))'
        + f' | add(sphere({n(r * 0.7)}, segs=12, at=({n(x + r * 0.3)}, {n(y - r * 0.2)}, {n(r * 1.75 + 0.6)})))')

emit()
