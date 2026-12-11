"""Kylskåp med öppen dörr och ljuset tänt, fryslådan nedtill. Bygg om: se form.py."""
from sculta import put, box, emit
from form import block

W, D, H = 0.95, 0.8, 1.95
F = -D / 2
Z0, Z1 = 0.62, H  # kyldelens under- och överkant
C = 0.3           # kylutrymmets djup, grunt så att ljuset i fonden syns snett uppifrån
put('base_ink', box(W - 0.08, D - 0.08, 0.1, 0, 0, 0))
put('body', block(W, D, H - 0.08, 0, 0, 0.08, 0.03) + f' | cut({box(W - 0.12, 2 * C, Z1 - Z0 - 0.12, 0, F, Z0 + 0.06)})')
# Ljuset: fonden och vänstra innerväggen
put('inside_light', box(W - 0.12, 0.02, Z1 - Z0 - 0.12, 0, F + C - 0.01, Z0 + 0.06))
put('inside_light', box(0.02, C, Z1 - Z0 - 0.12, -W / 2 + 0.07, F + C / 2 + 0.01, Z0 + 0.06))
for z in (1.02, 1.42):
    put('shelves', box(W - 0.12, C - 0.04, 0.035, 0, F + C / 2 + 0.02, z))
# Maten: kartong, burk och flaska
Y = F + 0.15
put('carton', box(0.17, 0.15, 0.25, -0.2, Y, 1.055))
put('jar_ink', f'cyl(0.085, 0.16, 40, at=(0.1, {Y:g}, 1.135))')
put('bottle_ink', f'cyl(0.065, 0.16, 40, at=(-0.1, {Y:g}, 1.535)) | add(cyl(0.028, 0.1, 24, at=(-0.1, {Y:g}, 1.65)))')
put('bowl', f'cyl(0.12, 0.12, 48, at=(0, {Y:g}, 0.74))')
# Fryslådan, stängd, med orange handtag
put('freezer', box(W, 0.07, Z0 - 0.1, 0, F - 0.045, 0.09) + ' | bevel(vertical, 0.025, 4)')
put('handle_accent', box(0.5, 0.06, 0.055, 0, F - 0.1, 0.45))
# Dörren, öppen åt vänster, med två fack på insidan
X = -W / 2
put('door', box(0.08, W, Z1 - Z0, X + 0.04, F - W / 2 - 0.01, Z0) + ' | bevel(vertical, 0.025, 4)')
for z in (0.74, 1.24):
    put('door_shelves', box(0.14, W - 0.18, 0.15, X + 0.14, F - W / 2 - 0.01, z))
emit()
