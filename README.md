# Kibali: the recruiter's visa decoder

Kibali is Swahili for permit.

A free, browser-only tool that tells recruiters in plain English whether a candidate on any US visa or work permit can start, for how long, what the employer must do, and what sponsorship would cost. Built by Iseet Panja.

## Files
- `index.html` and `home.js`: the quick check. One sentence to fill in ("My candidate has OPT..."), one answer, and a sample card showing where to look.
- `app.html`: the detailed page with the timeline and every other tool.
- `decide.js`: the logic that turns a visa type and dates into an answer. Both pages use it, so they can't disagree. `scan.js`: reads a photo of a work permit card.
- No build step. Everything runs in the browser; no candidate data leaves the page.
- `vendor/`: Tesseract.js 5.1.1 and pdf.js 4.10.38, served from this site so the card scanner works without any outside service. `vendor/fonts/` is Sora, for the same reason.
- `rules.js`: one entry per immigration status. Update here when rules change, and bump `CHECKED`.
- `wages.json`: DOL OFLC prevailing wages, wage year 7/2026 to 6/2027 (43 occupations, all areas).
- `employers.json`: DOL LCA disclosure data FY2026, certified H-1B LCAs aggregated by employer.
- `titles.json`: job title to SOC code mapping, from the same LCA data.
- `insights.json`: H-1B sponsor summary for every state (top employers, top jobs, pay), from the same LCA data.
- `extension/`: Chrome side panel add-on (Manifest V3) for use beside an ATS. Load unpacked from chrome://extensions with Developer mode on.

## Chrome side panel add-on
Keeps the decoder open beside Greenhouse, Lever, Workday, LinkedIn Recruiter or any other ATS page.
- Click the toolbar icon to open the side panel (Decode, Watchlist, Employer, Job post, Wait times).
- Select a candidate's visa line, such as "F-1 STEM OPT, EAD valid 03/01/2026 to 02/28/2028", right-click and pick "Decode this candidate's work permit". Only the visa type and dates are passed; names are ignored.
- Select a company name and pick "Check ... for H-1B history", or select a job description and pick "Check this job posting for risky visa wording".
- Needs Chrome 116 or newer. The add-on reads nothing on its own; it only sees text you select and right-click.
- The side panel keeps its own watchlist, separate from the one on the website.

## Hosting on GitHub Pages
1. Create a public repo, add these files, and enable Pages (Settings > Pages > Deploy from branch > main / root).
2. Put the new URL in `extension/config.js`.
3. Visitor counts: sign up at goatcounter.com, turn on "Allow adding visitor counts on your website" in its settings, and put the site code in `count.js`, then run `python tools/csp.py`.

## Embedding on another site
Once hosted on GitHub Pages:
```html
<iframe src="https://iseetpanja212.github.io/kibali/app.html" width="100%" height="900" style="border:0" title="Kibali"></iframe>
```

## Tests
`pip install playwright && playwright install chromium`, then:
- `python tests/test_home.py` fills in the sentence for every status and checks both pages give the same answer.
- `python tests/test_safety.py` tries to break in through links, CSV files and exports.

## Updating the data
- Wage levels: DOL publishes new tables each July (and for the Feb 9, 2027 rule change).
- LCA data: DOL publishes quarterly.
- Visa Bulletin: monthly (update `VB` in app.html).
- TPS countries: `TPS_TERMINATED` / `TPS_ACTIVE` in rules.js.

General information, not legal advice.
