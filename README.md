# Kibali: the recruiter's visa decoder

Kibali is Swahili for permit.

A free, browser-only tool that tells recruiters in plain English whether a candidate on any US visa or work permit can start, for how long, what the employer must do, and what sponsorship would cost. Built by Iseet Panja.

## Files
- `index.html`: the landing page. `app.html`: the decoder itself (no build step). Everything runs in the browser; no candidate data leaves the page.
- `vendor/`: Tesseract.js 5.1.1 and pdf.js 4.10.38, served from this site so the card scanner works without any outside service.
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
3. Visitor counts: sign up at goatcounter.com, turn on "Allow adding visitor counts on your website" in its settings, and put the site code in `const GC=''` in both index.html and app.html. The home page then shows visits and candidates decoded.

## Embedding on another site
Once hosted on GitHub Pages:
```html
<iframe src="https://iseetpanja212.github.io/visa-decoder/app.html" width="100%" height="900" style="border:0" title="Kibali"></iframe>
```

## Testing
Run `npm install` once, then `npm test` before every push. It syntax-checks every script and decodes every status in `rules.js` in a simulated browser. The Pages workflow runs the same test and won't deploy if it fails.

## Updating the data
- Wage levels: DOL publishes new tables each July (and for the Feb 9, 2027 rule change).
- LCA data: DOL publishes quarterly.
- Visa Bulletin: monthly (update `VB` in app.html).
- TPS countries: `TPS_TERMINATED` / `TPS_ACTIVE` in rules.js.

General information, not legal advice.
