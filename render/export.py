"""Stillbilder ur samhället till webben. Kör från repots rot:

    python3 render/export.py            # alla bilder i SHOTS
    python3 render/export.py skola      # bara de som innehåller "skola"
    python3 render/export.py 'render=skola&lage=natt&bg=f5eae5'   # en egen adress

Startar en lokal server, öppnar varje ?render-adress i Chrome utan fönster och sparar PNG:en som sidan skickar tillbaka i render/out/.
Parametrarna står i main.js under "Stillbild".
"""
import http.server, subprocess, sys, tempfile, threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'render' / 'out'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
PLACES = ['skola', 'sjukhus', 'bostader', 'foretag', 'militarbas']
ITEMS = ['batteri'] + [f'saker/{f.stem}' for f in sorted((ROOT / 'models' / 'saker').glob('*.glb'))]  # lösa föremål
SHOTS = [f'render={p}&lage={l}' for p in PLACES + ITEMS for l in ['dag', 'avbrott']]
SHOTS += [f'render={p}&lage=dag&platta=nej' for p in ['bostader', 'sjukhus']] + ['render=hero&lage=natt', 'render=hero&lage=natt&w=1440&h=2560',
          'render=hero&stil=minimal&lage=natt', 'render=hero&stil=minimal&lage=natt&w=1440&h=2560']

PROFILE = tempfile.mkdtemp()  # egen Chrome-profil per körning, så att flera exporter kan gå samtidigt

got = threading.Event()

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
    def do_POST(self):
        name = Path(self.headers['x-name']).name  # bara filnamnet
        (OUT / name).write_bytes(self.rfile.read(int(self.headers['content-length'])))
        print('  sparad', OUT.relative_to(ROOT) / name)
        self.send_response(204); self.end_headers(); got.set()

OUT.mkdir(exist_ok=True)
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
port = server.server_address[1]
# En egen adress (render=…&bg=f5eae5) renderas som den är, annars filtrerar orden SHOTS.
shots = [a for a in sys.argv[1:] if 'render=' in a] or [s for s in SHOTS if all(a in s for a in sys.argv[1:])]
for q in shots:
    got.clear()
    print(q)
    chrome = subprocess.Popen([CHROME, '--headless=new', '--hide-scrollbars', '--window-size=1400,1000', '--enable-unsafe-swiftshader',
                               f'--user-data-dir={PROFILE}', f'http://127.0.0.1:{port}/{q if ".html" in q else "?" + q}&spara'],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if not got.wait(90): print('  ingen bild efter 90 s')
    chrome.terminate(); chrome.wait()
server.shutdown()
