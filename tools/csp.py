"""Lists the exact inline scripts each page may run, so nothing slipped into a page can run as well.

Run this after changing any <script> in index.html or app.html. "--check" only reports whether it's needed.
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
stale = False
for name in ("index.html", "app.html"):
    page = ROOT / name
    html = page.read_bytes().decode("utf-8").replace("\r\n", "\n")
    marks = [base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() for s in re.findall(r"<script>(.*?)</script>", html, re.S)]
    allowed = "script-src 'self' " + " ".join(f"'sha256-{m}'" for m in dict.fromkeys(marks)) + " 'wasm-unsafe-eval' blob:;"
    new = re.sub(r"script-src [^;]*;", lambda _: allowed, html, count=1)
    if new != html:
        stale = True
        if "--check" not in sys.argv:
            page.write_bytes(new.encode("utf-8"))
        print(f"{name}: script list {'is out of date' if '--check' in sys.argv else 'updated'}")
if stale and "--check" in sys.argv:
    sys.exit("Run python tools/csp.py and commit the result.")
