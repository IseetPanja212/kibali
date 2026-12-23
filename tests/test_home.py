"""Uses the home page the way a recruiter would, and checks it always agrees with the detailed page.

  python tests/test_home.py
"""
import unittest
from urllib.parse import quote

import test_safety

EVIL = test_safety.EVIL
GO = """h => new Promise(done => { if (location.hash === '#' + h) return done();
  addEventListener('hashchange', () => setTimeout(done), { once: true }); location.hash = h; })"""


class Home(test_safety.Safety):
    # the attack tests run from test_safety.py; this file only borrows their browser setup
    for _n in [n for n in dir(test_safety.Safety) if n.startswith("test_")]:
        locals()[_n] = None

    def test_every_status_reads_as_a_sentence_and_matches_the_detailed_page(self):
        home, app = self.open("index.html"), self.open("app.html")
        rules = home.evaluate("RULES.map(r => r.id)")
        self.assertEqual(sorted(rules), sorted(home.evaluate("[...st.options].map(o => o.value)")))
        for st in rules:
            home.select_option("#st", st)
            self.assertNotIn("undefined", home.inner_text("#say"), st)
            for sd in ("2026-01-05", home.evaluate("iso(addD(today, 40))"), "2049-01-01"):
                if home.locator("#sd").count():
                    home.fill("#sd", sd)
                    home.dispatch_event("#sd", "change")
                link = home.get_attribute("#full", "href").split("#")[1]
                app.evaluate(GO, link)
                self.assertEqual(app.inner_text("#res .verdict h2").replace("\xa0", " "), home.inner_text("#head").replace("\xa0", " "), f"{st} {sd}")
                self.assertEqual(app.inner_text("#res .verdict p"), home.inner_text("#body"), f"{st} {sd}")
        self.assertEqual(home.problems + app.problems, [])

    def test_ended_tps_country_is_a_no(self):
        p = self.open("index.html")
        p.select_option("#st", "tps")
        p.select_option("#tc", "Haiti")
        self.assertIn("ans no", p.get_attribute("#ans", "class"))

    def test_dates_can_be_typed_without_losing_the_box(self):
        p = self.open("index.html")
        p.focus("#sd")
        p.keyboard.type("03152027")
        self.assertEqual(p.evaluate("[document.activeElement.id, sd.value].join()"), "sd,2027-03-15")
        self.assertIn("Mar 15, 2027", p.inner_text("#head").replace("\xa0", " "))

    def test_answers_and_saved_people_carry_over(self):
        p = self.open("index.html")
        p.select_option("#st", "h4")
        p.click("#saveb")
        p.fill("#who", EVIL)
        p.keyboard.press("Enter")
        p.click("#said a")
        p.wait_for_timeout(600)
        self.assertIn(EVIL, p.inner_text("#wltab"))
        self.assertFalse(p.evaluate("!!window.pwn"))
        p.goto(self.url)
        self.assertEqual(p.input_value("#st"), "h4")

    def test_shared_links(self):
        p = self.open("index.html#c=st.stem_ea.2026-03-01_eb.2028-02-28_sd.2027-01-04_ev.n")
        self.assertEqual(p.evaluate("[st.value, ea.value, eb.value, sd.value, ev.value].join()"), "stem,2026-03-01,2028-02-28,2027-01-04,n")
        bad = quote(EVIL)
        for link in (f"c=st.{bad}", f"c=st.tps_tc.{bad}_ea.{bad}_sz.{bad}", "c=st.%E0%A4%A", "c=st.opt_ea.9999999-99-99", "c=__proto__.x_st.opt"):
            p = self.open("index.html#" + link)
            self.assertFalse(p.evaluate("!!window.pwn"), link)
            self.assertEqual(p.problems, [], link)
            self.assertGreater(len(p.inner_text("#head")), 5, link)

    def test_note_holds_no_name(self):
        p = self.open("index.html")
        p.evaluate("navigator.clipboard.writeText = async x => { window.clip = x; }")
        p.click("#saveb")
        p.fill("#who", "Lucia Ferreira")
        p.click("#copy")
        note = p.evaluate("window.clip")
        self.assertNotIn("Lucia", note)
        self.assertRegex(note, r"#c=st\.opt_")

    def test_photo_fills_the_sentence(self):
        art = self.browser.new_page(viewport={"width": 900, "height": 560})
        art.set_content("""<body style="font:bold 34px Arial;margin:40px"><p>EMPLOYMENT AUTHORIZATION CARD</p><p>Category C03C</p>
          <p>Valid From: 03/01/2026</p><p>Card Expires: 02/28/2028</p>""")
        p = self.open("index.html")
        p.set_input_files("#scanf", {"name": "card.png", "mimeType": "image/png", "buffer": art.screenshot()})
        p.locator("#scanm", has_text="Filled in").wait_for(timeout=60000)
        self.assertEqual(p.evaluate("[st.value, ea.value, eb.value].join()"), "stem,2026-03-01,2028-02-28")
        self.assertEqual(p.problems, [])

    def test_card_shows_what_was_typed(self):
        p = self.open("index.html")
        p.click("#show")
        p.wait_for_timeout(1500)
        self.assertGreater(float(p.evaluate("document.getElementById('where').style.getPropertyValue('--p')")), .9)
        p.fill("#eb", "2028-04-09")
        p.dispatch_event("#eb", "change")
        self.assertEqual(p.inner_text('.pc3[data-k="ce"] b'), "04/09/28")
        p.select_option("#st", "h1b")
        self.assertFalse(p.is_visible("#where"))

    def test_every_tool_link_opens_its_tool_and_nothing_outside_is_contacted(self):
        p = self.open("index.html")
        outside = []
        p.on("request", lambda r: None if r.url.startswith((self.url, "data:", "blob:")) else outside.append(r.url))
        for href in p.evaluate("[...document.querySelectorAll('.groups a')].map(a => a.getAttribute('href'))"):
            p.goto(self.url + href)
            p.wait_for_timeout(250)
            self.assertTrue(p.is_visible("#" + href.split("#")[1]), href)
        self.assertEqual(outside, [])

    def test_fits_a_phone(self):
        p = self.open("index.html")
        p.set_viewport_size({"width": 360, "height": 740})
        for st in p.evaluate("RULES.map(r => r.id)"):
            p.select_option("#st", st)
            self.assertLessEqual(p.evaluate("Math.max(...[...document.querySelectorAll('main *')].map(e => e.getBoundingClientRect().right))"), 361, st)


if __name__ == "__main__":
    unittest.main()
