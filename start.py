#!/usr/bin/env python3
"""Starter Kode GP på din egen computer. Kræver kun Python 3.8 eller nyere."""
import json, os, sys, threading, urllib.request, webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", 4321))
ROD = os.path.dirname(os.path.abspath(__file__))
FIL = os.path.join(ROD, "fremgang.json")
URL = f"http://localhost:{PORT}/"
VAERTER = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}
laas = threading.Lock()


class Server(ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"  # på Windows ville to servere ellers kunne dele porten
    daemon_threads = True


class Svar(SimpleHTTPRequestHandler):
    # Skrives direkte, for nogle Windows-maskiner har forkerte typer i registreringsdatabasen.
    extensions_map = {"": "application/octet-stream", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
                      ".css": "text/css; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".png": "image/png"}

    def __init__(self, *a):
        super().__init__(*a, directory=ROD)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # så "git pull" slår igennem med det samme
        super().end_headers()

    def log_message(self, *a):
        pass

    def svar(self, kode, data=b""):
        self.send_response(kode)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def fremmed(self):
        # Kun siden selv må læse og gemme fremgang, ikke andre hjemmesider i browseren.
        o = self.headers.get("Origin")
        return self.headers.get("Host") not in VAERTER or (o and o.split("://")[-1] not in VAERTER)

    def do_GET(self):
        if self.fremmed():
            return self.svar(403)
        if self.path == "/api/fremgang":
            with laas:
                if not os.path.exists(FIL):
                    return self.svar(200, b"{}")
                with open(FIL, "rb") as f:
                    return self.svar(200, f.read())
        super().do_GET()

    def do_PUT(self):
        n = int(self.headers.get("Content-Length") or 0)
        if self.fremmed() or self.path != "/api/fremgang" or not 0 < n < 10_000_000:
            return self.svar(403)
        try:
            data = json.loads(self.rfile.read(n))
            assert isinstance(data, dict)
        except (ValueError, AssertionError):
            return self.svar(400)
        with laas:  # skriv til en ny fil først, så et strømsvigt ikke ødelægger den gamle
            with open(FIL + ".ny", "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=1)
            os.replace(FIL + ".ny", FIL)
        self.svar(204)


def aabn():
    if "--uden-browser" not in sys.argv:
        webbrowser.open(URL)


try:
    server = Server(("127.0.0.1", PORT), Svar)
except OSError:
    try:
        koerer = b"<title>Kode GP</title>" in urllib.request.urlopen(URL, timeout=3).read()
    except OSError:
        koerer = False
    if koerer:
        print(f"Kode GP kører allerede på {URL}")
        aabn()
        sys.exit()
    sys.exit(f"Port {PORT} er optaget af et andet program. Vælg en anden ved at sætte miljøvariablen PORT.")
print(f"Kode GP kører på {URL}\nLad vinduet være åbent, mens du lærer. Stop med Ctrl+C.")
aabn()
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\nFarvel. Din fremgang er gemt i fremgang.json")
