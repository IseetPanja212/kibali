"""Opens Kibali in a real browser and tries to break in through links, CSV files and exports.

  pip install playwright && playwright install chromium && python tests/test_safety.py
"""
import functools
import http.server
import threading
import unittest
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
EVIL = "<img src=x onerror=window.pwn=1>"
CSV = ('name,status,card_start,card_end,start_date,stem_degree\n'
       f'"{EVIL}",opt,2026-01-01,2099-05-01,2026-12-30,yes\n'
       '"=HYPERLINK(""http://evil"",""x"")",opt,2026-01-01,2099-05-01,2026-12-30,yes\n'
       '"Bob\nBEGIN:VALARM",opt,2026-01-01,2099-05-01,2026-12-30,yes')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Safety(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.server.server_port}/"
        cls.play = sync_playwright().start()
        cls.browser = cls.play.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.play.stop()
        cls.server.shutdown()

    def open(self, where):
        page = self.browser.new_context().new_page()
        page.problems = []
        page.on("pageerror", lambda e: page.problems.append(str(e)))
        page.on("console", lambda m: page.problems.append(m.text) if "Content Security Policy" in m.text else None)
        page.on("request", lambda r: page.problems.append(r.url) if "zgo.at" in r.url else None)
        page.goto(self.url + where)
        page.wait_for_timeout(900)
        return page

    def test_pages_run_under_their_own_rules(self):
        for where in ("index.html", "app.html", "app.html#watch", "app.html#emp", "app.html?panel=1#jd"):
            p = self.open(where)
            self.assertEqual(p.problems, [], where)

    def test_links_cannot_run_code_or_break_the_page(self):
        bad = quote(EVIL)
        for link in (f"c=st.{bad}", f"c=st.h1b_tc.{bad}_hy.{bad}_sz.{bad}", "c=st.%E0%A4%A", "c=st.opt_ea.9999999-99-99_eb.x", f'"{EVIL}'):
            p = self.open("app.html#" + link)
            self.assertFalse(p.evaluate("!!window.pwn"), link)
            self.assertEqual(p.problems, [], link)
            self.assertGreater(len(p.evaluate("document.getElementById('res').textContent")), 50, link)

    def test_good_link_still_works(self):
        p = self.open("app.html#c=st.stem_ea.2026-03-01_eb.2028-02-28_sd.2027-01-04_dg.y")
        self.assertEqual(p.evaluate("[st.value, ea.value, eb.value, sd.value].join()"), "stem,2026-03-01,2028-02-28,2027-01-04")

    def test_injected_script_is_blocked(self):
        p = self.open("app.html")
        p.evaluate("h => { const d = document.createElement('div'); d.innerHTML = h; document.body.append(d); }", EVIL)
        p.wait_for_timeout(300)
        self.assertFalse(p.evaluate("!!window.pwn"))

    def test_card_scan_still_works(self):
        """The card reader runs in workers and WebAssembly, which strict page rules can break."""
        art = self.browser.new_page(viewport={"width": 900, "height": 560})
        art.set_content("""<body style="font:bold 34px Arial;margin:40px"><p>EMPLOYMENT AUTHORIZATION CARD</p><p>Category C03C</p>
          <p>Valid From: 03/01/2026</p><p>Card Expires: 02/28/2028</p>""")
        shot = art.screenshot()
        p = self.open("app.html")
        with p.expect_file_chooser() as pick:
            p.evaluate("document.querySelector('#scan input[type=file]').click()")
        pick.value.set_files({"name": "card.png", "mimeType": "image/png", "buffer": shot})
        p.locator("#scanm", has_text="Filled in").wait_for(timeout=60000)
        self.assertEqual(p.evaluate("[st.value, eb.value].join()"), "stem,2028-02-28")
        self.assertEqual(p.problems, [])

    def test_hostile_csv(self):
        p = self.open("app.html#bulk")
        p.evaluate("t => { navigator.clipboard.writeText = async x => { window.clip = x; }; document.getElementById('bx').value = t; bulkRun(); }", CSV)
        for button in ("bc", "wlcsv"):
            p.evaluate("document.getElementById('wlimp').click()")
            p.evaluate("b => document.getElementById(b).click()", button)
            p.wait_for_timeout(150)
            clip = p.evaluate("window.clip")
            self.assertIn("\"'=HYPERLINK", clip, button)
            self.assertNotIn('"=HYPERLINK', clip, button)
        p.evaluate("const real = URL.createObjectURL; URL.createObjectURL = b => { if (b) b.text().then(t => { window.ics = t; }); return b ? real.call(URL, b) : ''; }")
        p.evaluate("document.getElementById('wlics').click()")
        p.wait_for_timeout(300)
        self.assertIn("Bob BEGIN:VALARM", p.evaluate("window.ics"))
        self.assertNotIn("\nBEGIN:VALARM", p.evaluate("window.ics"))
        self.assertFalse(p.evaluate("!!window.pwn"))


if __name__ == "__main__":
    unittest.main()
