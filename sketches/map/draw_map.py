"""Skissad karta över Samhället: isometrisk, enkel, i Cebons färger.
Platser, torget, ån och vägarna följer stadsplanen i main.js (planens x åt höger, z mot betraktaren).
Kör: python3 draw_map.py [day|night] [plats|-] [ui]
  plats: zooma in på en plats (t.ex. skola), '-' = hela samhället. ui: lägg sidans gränssnitt ovanpå som wireframe.
  → map-<läge>[-<plats>][-ui].svg bredvid."""
import math, random, sys
from pathlib import Path

MODE = sys.argv[1] if len(sys.argv) > 1 else 'day'
NIGHT = MODE == 'night'
FOCUS = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '-' else None
UI = len(sys.argv) > 3 and sys.argv[3] == 'ui'
INK, PAPER, ACC = '#0F3E51', '#F5EAE5', '#FD9215'
if NIGHT:
    BG, LINE, TOP, LEFT, RIGHT, WATER, ROAD, TREE, TINT = '#0B2430', '#9DB3BC', '#123342', '#0F2C39', '#0C2632', '#16404F', '#143847', '#123342', 'rgba(253,146,21,.16)'
else:
    BG, LINE, TOP, LEFT, RIGHT, WATER, ROAD, TREE, TINT = PAPER, INK, '#FBF6F2', '#EADCD5', '#DCCAC2', '#BFE0E0', '#FBF6F2', '#DCE5D9', 'rgba(253,146,21,.14)'

W, H, S = 1600, 1000, 6.4
CX, CY = W / 2 + 30, H / 2 - 10
PH = math.radians(48)  # kamerans lutning: 90° vore rakt uppifrån
SP, CP, R2 = math.sin(PH), math.cos(PH), 1 / math.sqrt(2)
def iso(x, z, y=0.0):
    # samma vridning som PLAN i main.js (45°), sedan sett snett framifrån
    x, z = x - 6, z - 2
    u, v = (x + z) * R2, (z - x) * R2
    return CX + u * S, CY + v * S * SP - y * S * CP
def pts(ps): return ' '.join(f'{a:.1f},{b:.1f}' for a, b in ps)

PLACES = {  # stadsplanens koordinater (LAYOUT i main.js)
    'bostader': (22, 23), 'skola': (-30, 18), 'sjukhus': (30, -19), 'foretag': (60, -14), 'militarbas': (-54, -14)}
SQUARE = (6, 0)
if FOCUS:  # zooma: platsen hamnar till höger om kortet
    S = 19
    CX = CY = 0; fx, fy = iso(*PLACES[FOCUS], 4)
    CX, CY = W * .66 - fx, H * .56 - fy
K = S / 6.4  # skala för det som ritas i pixlar
RIVER = [(-130, -78), (-84, -52), (-54, -36), (-31, -22), (-18, -9), (-13, 4), (-9, 18), (1, 33), (22, 47), (52, 60), (100, 78)]
ROADS = [
    [(-140, 4), (-95, 3), (-70, 2), (-45, 3), (-20, 1), (-3, 0)],
    [(15, 0), (38, -3), (48, -4), (75, -2), (140, 8)],
    [(6, 9), (8, 16), (14, 20)],                       # till bostäder
    [(-20, 1), (-26, 9)],                              # till skolan
    [(12, -7), (22, -13)],                             # till sjukhuset
    [(48, -4), (54, -8)],                              # till företagen
    [(-45, 3), (-50, -5)],                             # till militärbasen
]

def seg_d(p, a, b):
    ax, az = a; bx, bz = b; px, pz = p
    dx, dz = bx - ax, bz - az; L = dx * dx + dz * dz or 1
    t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / L))
    return math.hypot(px - ax - t * dx, pz - az - t * dz)
def poly_d(p, line): return min(seg_d(p, line[i], line[i + 1]) for i in range(len(line) - 1))

def smooth(line, n=8):
    out = []
    P = [line[0]] + line + [line[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(2)))
    out.append(line[-1]); return out

def ribbon(line, w):
    L = smooth(line); left, right = [], []
    for i, (x, z) in enumerate(L):
        a, b = L[max(0, i - 1)], L[min(len(L) - 1, i + 1)]
        dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz) or 1
        nx, nz = -dz / l, dx / l
        ww = w(i) if callable(w) else w
        left.append(iso(x + nx * ww, z + nz * ww)); right.append(iso(x - nx * ww, z - nz * ww))
    return left + right[::-1]

svg = []
def add(s): svg.append(s)
SW = 1.3 * K ** .5  # linjebredd

# --- mark: kullar som svaga höjdkurvor bakom staden
add(f'<rect width="{W}" height="{H}" fill="{BG}"/>')
for k, (cx, cz, rx, rz) in enumerate([(-40, -95, 70, 26), (50, -100, 80, 28), (-110, -60, 40, 18), (120, -70, 46, 20)]):
    for r in (1, .72, .45):
        ring = [iso(cx + rx * r * math.cos(t), cz + rz * r * math.sin(t)) for t in [i / 48 * 2 * math.pi for i in range(48)]]
        add(f'<polygon points="{pts(ring)}" fill="none" stroke="{LINE}" stroke-opacity=".16" stroke-width="1"/>')

# --- ån
add(f'<polygon points="{pts(ribbon(RIVER, lambda i: 3.4 + .6 * math.sin(i * .35)))}" fill="{WATER}" stroke="{LINE}" stroke-width="{SW}" stroke-linejoin="round"/>')

# --- vägar: ljus yta med tunn kant, streckad mittlinje på de långa
for r in ROADS:
    add(f'<polygon points="{pts(ribbon(r, 1.6))}" fill="{ROAD}" stroke="{LINE}" stroke-width="{SW * .9}" stroke-linejoin="round"/>')
for r in ROADS[:2]:
    add(f'<polyline points="{pts([iso(x, z) for x, z in smooth(r)])}" fill="none" stroke="{LINE}" stroke-opacity=".45" stroke-width="1" stroke-dasharray="5 7"/>')
# rondellen runt torget
ring = lambda r: [iso(SQUARE[0] + r * math.cos(t), SQUARE[1] + r * math.sin(t)) for t in [i / 64 * 2 * math.pi for i in range(64)]]
add(f'<polygon points="{pts(ring(10))}" fill="{ROAD}" stroke="{LINE}" stroke-width="{SW * .9}"/>')
add(f'<polygon points="{pts(ring(6.6))}" fill="{TINT}" stroke="{ACC}" stroke-width="1.6"/>')

# --- platsernas plattor: orange ring och svag ton
for pid, (x, z) in PLACES.items():
    add(f'<polygon points="{pts(ring_at := [iso(x + 11 * math.cos(t), z + 11 * math.sin(t)) for t in [i / 72 * 2 * math.pi for i in range(72)]])}" fill="{TINT}" stroke="{ACC}" stroke-width="2"/>')
    add(f'<polygon points="{pts([iso(x + 12.4 * math.cos(t), z + 12.4 * math.sin(t)) for t in [i / 72 * 2 * math.pi for i in range(72)]])}" fill="none" stroke="{ACC}" stroke-width="1.2" stroke-dasharray="2 6" stroke-linecap="round"/>')

# --- föremål: samlas och ritas bakifrån och fram
items = []  # (djup, svg)

def box(x, z, w, d, h, y0=0, lit=None, roof=None, top=None):
    """Låda med valfritt sadeltak längs x ('x') eller z ('z'). lit: andel fönster som lyser (natt) / visas."""
    x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2
    y1 = y0 + h
    out = []
    poly = lambda P, f: out.append(f'<polygon points="{pts([iso(*p) for p in P])}" fill="{f}" stroke="{LINE}" stroke-width="{SW}" stroke-linejoin="round"/>')
    poly([(x0, z0, y0), (x0, z1, y0), (x0, z1, y1), (x0, z0, y1)], LEFT)    # -x
    poly([(x0, z1, y0), (x1, z1, y0), (x1, z1, y1), (x0, z1, y1)], RIGHT)   # +z
    if roof == 'x':
        rh = min(w, d) * .55
        poly([(x0, z0, y1), (x1, z0, y1), (x1, (z0 + z1) / 2, y1 + rh), (x0, (z0 + z1) / 2, y1 + rh)], TOP)
        poly([(x0, z1, y1), (x1, z1, y1), (x1, (z0 + z1) / 2, y1 + rh), (x0, (z0 + z1) / 2, y1 + rh)], RIGHT)
        poly([(x0, z0, y1), (x0, z1, y1), (x0, (z0 + z1) / 2, y1 + rh)], LEFT)
    elif roof == 'z':
        rh = min(w, d) * .55
        poly([(x1, z0, y1), (x1, z1, y1), ((x0 + x1) / 2, z1, y1 + rh), ((x0 + x1) / 2, z0, y1 + rh)], TOP)
        poly([(x0, z0, y1), (x0, z1, y1), ((x0 + x1) / 2, z1, y1 + rh), ((x0 + x1) / 2, z0, y1 + rh)], LEFT)
        poly([(x0, z1, y1), (x1, z1, y1), ((x0 + x1) / 2, z1, y1 + rh)], RIGHT)
    else:
        poly([(x0, z0, y1), (x1, z0, y1), (x1, z1, y1), (x0, z1, y1)], top or TOP)
    if lit is not None:  # fönsterrader på de två synliga sidorna
        col, op = (ACC, 1) if (lit and NIGHT) or (lit and not NIGHT) else (LINE, .35)
        floors = max(1, int(h / 2.6))
        for f in range(floors):
            yy = y0 + (f + .45) * h / floors
            for side in ('x', 'z'):
                n = max(1, int((d if side == 'x' else w) / 2.2))
                for k in range(n):
                    t = (k + .5) / n
                    if side == 'x':
                        zz = z0 + t * d; P = [(x0, zz - .45, yy), (x0, zz + .45, yy), (x0, zz + .45, yy + .9), (x0, zz - .45, yy + .9)]
                    else:
                        xx = x0 + t * w; P = [(xx - .45, z1, yy), (xx + .45, z1, yy), (xx + .45, z1, yy + .9), (xx - .45, z1, yy + .9)]
                    out.append(f'<polygon points="{pts([iso(*p) for p in P])}" fill="{col}" fill-opacity="{op}"/>')
    items.append((z - x + (w + d) / 4, ''.join(out)))

def cyl(x, z, r, h, y0=0, fill=TOP, side=LEFT, stroke=LINE, bands=0, bolt=False):
    n = 40; ring = lambda y: [(x + r * math.cos(t), z + r * math.sin(t), y) for t in [i / n * 2 * math.pi for i in range(n)]]
    lo, hi = ring(y0), ring(y0 + h)
    # sidoyta: halvcirkeln närmast betraktaren
    tmin = math.pi / 4; arc = [tmin + k / 30 * math.pi for k in range(31)]
    body = [iso(x + r * math.cos(t), z + r * math.sin(t), y0) for t in arc] + [iso(x + r * math.cos(t), z + r * math.sin(t), y0 + h) for t in arc[::-1]]
    out = [f'<polygon points="{pts(body)}" fill="{side}" stroke="{stroke}" stroke-width="{SW}" stroke-linejoin="round"/>']
    for b in range(bands):
        yy = y0 + h * (b + 1) / (bands + 1)
        out.append(f'<polyline points="{pts([iso(x + r * math.cos(t), z + r * math.sin(t), yy) for t in arc])}" fill="none" stroke="{ACC}" stroke-width="3"/>')
    out.append(f'<polygon points="{pts([iso(*p) for p in hi])}" fill="{fill}" stroke="{stroke}" stroke-width="{SW}"/>')
    if bolt:
        bx, by = iso(x - r * .7, z + r * .7, y0 + h * .55)
        out.append(f'<path transform="translate({bx:.1f},{by:.1f}) scale({K:.2f})" d="M3,-14 l-8,13 h6 l-3,11 l9,-14 h-6 z" fill="{ACC}" stroke="{ACC}" stroke-width="1" stroke-linejoin="round"/>')
    items.append((z - x, ''.join(out)))

def tree(x, z, s=1.0):
    bx, by = iso(x, z); h = 9 * s * K; w = 3.4 * s * K
    d = f'M{bx - w:.1f},{by:.1f} L{bx:.1f},{by - h * 1.8:.1f} L{bx + w:.1f},{by:.1f} Z'
    items.append((z - x - .5, f'<path d="{d}" fill="{TREE}" stroke="{LINE}" stroke-opacity=".7" stroke-width="1.1" stroke-linejoin="round"/>'))

# torget: stora batteriet
cyl(*SQUARE, 3.2, 9, fill=ACC if NIGHT else TOP, bands=2, bolt=True)

# platserna, förenklade
x, z = PLACES['sjukhus']; box(x - 1, z, 9, 7, 12, lit=True); box(x + 5.5, z + 2, 4, 6, 6, lit=True)
cx, cy = iso(x - 1, z, 12)
items.append((z - x + 9, f'<g transform="translate({cx:.1f},{cy - 2:.1f}) scale({K:.2f})"><rect x="-2.2" y="-7" width="4.4" height="14" fill="{ACC}"/><rect x="-7" y="-2.2" width="14" height="4.4" fill="{ACC}"/></g>'))
x, z = PLACES['skola']; box(x - 2, z - 1, 12, 5, 5, lit=True, roof='x'); box(x + 4.5, z + 3, 5, 6, 7, lit=True)
x, z = PLACES['foretag']; box(x, z - 1, 5, 5, 22, lit=True); box(x + 4.5, z + 4, 7, 4, 4, lit=True)
x, z = PLACES['bostader']; box(x, z - 2, 6, 5, 10, lit=True); box(x - 5, z + 4, 4, 4, 3, lit=True, roof='z'); box(x + 5, z + 4, 4, 4, 3, lit=True, roof='x')
x, z = PLACES['militarbas']
for k in range(3):
    xx = x - 5 + k * 4.2
    arc = [(xx - 1.7 + 3.4 * (1 - math.cos(t)) / 2, z - 3, 3.2 * math.sin(t)) for t in [i / 16 * math.pi for i in range(17)]]
    face = [iso(a, b + 7, c) for a, b, c in arc]; back = [iso(a, b, c) for a, b, c in arc]
    roofp = back + face[::-1]
    items.append((z - xx - 2, f'<polygon points="{pts(roofp)}" fill="{RIGHT}" stroke="{LINE}" stroke-width="{SW}" stroke-linejoin="round"/><polygon points="{pts(face)}" fill="{LEFT}" stroke="{LINE}" stroke-width="{SW}"/>'))
box(x + 6, z + 4, 4, 4, 3, lit=True)
mx, mz = x - 7, z + 6; a, b = iso(mx, mz), iso(mx, mz, 14)
items.append((mz - mx, f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{LINE}" stroke-width="2"/><rect x="{b[0] - 5:.1f}" y="{b[1] - 4:.1f}" width="10" height="5" fill="{TOP}" stroke="{LINE}" stroke-width="{SW}"/>'))

# småhus i kvarter, med frö så bilden blir densamma varje gång
rnd = random.Random(7)
def free(p, pad=0):
    if poly_d(p, RIVER) < 6 + pad: return False
    if any(poly_d(p, r) < 3.2 + pad for r in ROADS): return False
    if any(math.hypot(p[0] - a, p[1] - b) < 14.5 + pad for a, b in PLACES.values()): return False
    if math.hypot(p[0] - SQUARE[0], p[1] - SQUARE[1]) < 12 + pad: return False
    return True
houses = []
for cx, cz, n, spread in [(-8, -14, 9, 11), (10, 30, 6, 9), (34, 8, 8, 10), (-34, -4, 4, 7), (-16, 22, 5, 8), (20, -30, 5, 8), (44, 16, 4, 7)]:
    tries = 0
    while n and tries < 400:
        tries += 1
        p = (cx + rnd.uniform(-spread, spread), cz + rnd.uniform(-spread, spread))
        if free(p) and all(math.hypot(p[0] - a, p[1] - b) > 4.6 for a, b in houses):
            houses.append(p); n -= 1
for i, (x, z) in enumerate(houses):
    big = rnd.random() < .25
    box(x, z, 3.6 if big else 3, 3 if big else 2.6, 3.4 if big else 2.4, roof=rnd.choice('xz'), lit=False if NIGHT else None)

# träd: glesa dungar runt staden
for _ in range(900 if not FOCUS else 2500):
    p = (rnd.uniform(-130, 140), rnd.uniform(-110, 110))
    r = math.hypot(p[0] - 6, p[1] - 2)
    if (r < 50 and not FOCUS) or not free(p, 1.5): continue
    if any(math.hypot(p[0] - a, p[1] - b) < 3 for a, b in houses): continue
    sx, sy = iso(*p)
    if not (30 < sx < W - 30 and 40 < sy < H - 20): continue
    if rnd.random() < .5: continue
    tree(*p, rnd.uniform(.7, 1.15))

for _, s in sorted(items, key=lambda t: t[0]): add(s)

# nummer vid varje plats (ingen beskrivande text)
for n, (pid, (x, z)) in ([] if FOCUS or UI else enumerate([(k, PLACES[k]) for k in ('bostader', 'skola', 'sjukhus', 'foretag', 'militarbas')], 1)):
    tx, ty = iso(x, z, 26 if pid == 'foretag' else 18)
    add(f'<line x1="{tx:.1f}" y1="{ty + 12:.1f}" x2="{tx:.1f}" y2="{iso(x, z, 12 if pid != "foretag" else 23)[1]:.1f}" stroke="{LINE}" stroke-width="1" stroke-dasharray="2 3"/>')
    add(f'<circle cx="{tx:.1f}" cy="{ty:.1f}" r="12" fill="{INK if not NIGHT else ACC}"/><text x="{tx:.1f}" y="{ty + 4.5:.1f}" text-anchor="middle" font-family="Poppins, Helvetica, Arial, sans-serif" font-weight="600" font-size="13" fill="{PAPER if not NIGHT else INK}">{n}</text>')

# --- gränssnittet som wireframe: bara former, ingen text
def ui():
    fg = PAPER if NIGHT else INK
    panel = '#0E2C39' if NIGHT else '#FBF6F2'
    edge = f'stroke="{fg}" stroke-opacity=".28" stroke-width="1.2"'
    bar = lambda x, y, w, h=8, o=.22, c=None: add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h / 2}" fill="{c or fg}" fill-opacity="{o}"/>')
    # logga och huvudmeny
    add(f'<rect x="40" y="34" width="34" height="18" rx="4" fill="none" stroke="{ACC}" stroke-width="3"/><rect x="45" y="39" width="14" height="8" rx="1.5" fill="{ACC}"/>')
    bar(86, 34, 190, 16, .8); bar(86, 60, 120, 7, .35)
    add(f'<rect x="{W - 330}" y="30" width="290" height="46" rx="23" fill="{panel}" {edge}/>')
    for i, w in enumerate((56, 76, 60)):
        x = W - 314 + i * 92
        if i == 1: add(f'<rect x="{x - 10}" y="38" width="{w + 20}" height="30" rx="15" fill="{fg}" fill-opacity=".12"/>')
        bar(x, 49, w, 8, .55)
    # kontrollraden längst ner: vrid, översikt, strömavbrott, dag/natt, ljud
    bw, bx, by = 620, W / 2 - 310, H - 92
    add(f'<rect x="{bx}" y="{by}" width="{bw}" height="56" rx="28" fill="{panel}" {edge}/>')
    bar(bx + 26, by + 24, 36, 8, .5); add(f'<rect x="{bx + 74}" y="{by + 26}" width="120" height="4" rx="2" fill="{fg}" fill-opacity=".25"/><circle cx="{bx + 150}" cy="{by + 28}" r="9" fill="{PAPER}" stroke="{fg}" stroke-opacity=".5"/>')
    on = 1 if NIGHT else -1
    for i, w in enumerate((70, 100, 54, 52)):
        x = bx + 228 + sum((70, 100, 54, 52)[:i]) + i * 34
        if i == on: add(f'<rect x="{x - 14}" y="{by + 10}" width="{w + 28}" height="36" rx="18" fill="{ACC}" fill-opacity=".9"/>')
        bar(x, by + 24, w, 8, .9 if i == on else .5, INK if i == on else None)
    if NIGHT and not FOCUS:  # tidslinjen under avbrottet
        tx, ty, tw = W / 2 - 300, H - 170, 600
        add(f'<rect x="{tx - 24}" y="{ty - 26}" width="{tw + 48}" height="60" rx="18" fill="{panel}" {edge}/>')
        add(f'<line x1="{tx}" y1="{ty}" x2="{tx + tw}" y2="{ty}" stroke="{fg}" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/><line x1="{tx}" y1="{ty}" x2="{tx + tw * .45}" y2="{ty}" stroke="{ACC}" stroke-width="3" stroke-linecap="round"/>')
        for k in range(6):
            x = tx + tw * k / 5
            add(f'<circle cx="{x}" cy="{ty}" r="{7 if k == 2 else 5}" fill="{ACC if k <= 2 else BG}" stroke="{ACC if k <= 2 else fg}" stroke-opacity="{1 if k <= 2 else .4}" stroke-width="2"/>')
            bar(x - 14, ty + 14, 28, 6, .35)
    if not FOCUS:  # etiketter vid platserna
        for pid, (x, z) in list(PLACES.items()) + [('torget', SQUARE)]:
            px, py = iso(x, z, 30 if pid == 'foretag' else 22 if pid != 'torget' else 16)
            w = 90 if pid != 'torget' else 130
            add(f'<rect x="{px - w / 2 - 12}" y="{py - 15}" width="{w + 24}" height="30" rx="15" fill="{panel}" {edge}/>'); bar(px - w / 2, py - 4, w, 8, .6)
    else:  # kortet för platsen
        cx, cy, cw, ch = 48, 120, 470, H - 250
        add(f'<rect x="{cx}" y="{cy}" width="{cw}" height="{ch}" rx="22" fill="{panel}" {edge}/>')
        add(f'<rect x="{cx + 24}" y="{cy + 24}" width="{cw - 48}" height="190" rx="12" fill="{fg}" fill-opacity=".06" stroke="{fg}" stroke-opacity=".2"/>')
        add(f'<path d="M{cx + 24},{cy + 24} L{cx + cw - 24},{cy + 214} M{cx + cw - 24},{cy + 24} L{cx + 24},{cy + 214}" stroke="{fg}" stroke-opacity=".15"/>')
        y = cy + 244
        bar(cx + 28, y, 90, 8, .9, ACC); y += 26
        bar(cx + 28, y, 260, 22, .85); y += 46
        for w in (400, 380, 300): bar(cx + 28, y, w, 9, .3); y += 22
        y += 18
        for w in (110, 140, 90):  # det som hålls igång
            add(f'<circle cx="{cx + 34}" cy="{y + 5}" r="6" fill="{ACC}"/>'); bar(cx + 50, y, w, 9, .45); y += 26
        y += 12
        add(f'<rect x="{cx + 28}" y="{y}" width="{cw - 56}" height="70" rx="14" fill="{ACC}" fill-opacity=".1" stroke="{ACC}" stroke-opacity=".6"/>')
        bar(cx + 48, y + 20, 140, 9, .7); bar(cx + 48, y + 40, 300, 8, .3)
        yb = cy + ch - 64
        add(f'<rect x="{cx + 28}" y="{yb}" width="200" height="42" rx="21" fill="{ACC}"/>'); bar(cx + 58, yb + 17, 140, 8, .9, INK)
        for i in range(2): add(f'<circle cx="{cx + cw - 72 + i * 40}" cy="{yb + 21}" r="17" fill="none" stroke="{fg}" stroke-opacity=".35" stroke-width="1.5"/>')
        add(f'<circle cx="{cx + cw - 30}" cy="{cy + 30}" r="0"/>')
if UI: ui()

name = '-'.join(filter(None, ['map', MODE, FOCUS, 'ui' if UI else None]))
out = Path(__file__).with_name(f'{name}.svg')
out.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">' + ''.join(svg) + '</svg>')
print(out, len(houses), 'hus')
