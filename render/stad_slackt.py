"""De släckta fönstren i landningssidans sidfot (webb/img/stad-slackt.webp). Ligger ovanpå staden och tonas bort när logotypen laddas.
Görs om efter ändringar i webb/img/stad-tat-natt.webp. Kör från repots rot: python3 render/stad_slackt.py"""
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter

IMG = Path(__file__).resolve().parent.parent / 'webb/img'
stad = Image.open(IMG / 'stad-tat-natt.webp').convert('RGBA')
r, g, b, a = stad.split()
# Ljuset är det enda som är rött: allt annat i bilden är blågrönt. Masken går en pixel utanför, så att ingen orange kant syns.
ljus = ImageChops.subtract(r, b.point(lambda v: v // 2)).point(lambda v: min(255, max(0, v - 24) * 6))
slackt = Image.new('RGBA', stad.size, (11, 32, 43, 255))
slackt.putalpha(ImageChops.darker(ljus.filter(ImageFilter.MaxFilter(3)), a))
slackt.save(IMG / 'stad-slackt.webp', lossless=True, method=6)
