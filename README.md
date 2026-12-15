# Recruiter's visa decoder

**Live:** https://iseetpanja212.github.io/visa-decoder/

A free, browser-only tool that tells recruiters in plain English whether a candidate on any US visa or work permit can start, for how long, what the employer must do, and what sponsorship would cost. Built by Iseet Panja.

## Files
- `index.html`: the whole app (no build step). Everything runs in the browser; no candidate data leaves the page.
- `rules.js`: one entry per immigration status. Update here when rules change, and bump `CHECKED`.
- `wages.json`: DOL OFLC prevailing wages, wage year 7/2026 to 6/2027 (43 occupations, all areas).
- `employers.json`: DOL LCA disclosure data FY2026, certified H-1B LCAs aggregated by employer.
- `titles.json`: job title to SOC code mapping, from the same LCA data.
- `insights.json`: NY/NJ analyst-occupation sponsor summary.
- `extension/`: Chrome extension (Manifest V3). Load unpacked from chrome://extensions with Developer mode on.

## Hosting on GitHub Pages
1. Create a public repo, add these files, and enable Pages (Settings > Pages > Deploy from branch > main / root).
2. Put the new URL in `extension/config.js`.
3. Optional: add privacy-friendly analytics (e.g. GoatCounter or Plausible) by pasting their script tag before `</body>`, and a feedback form link in the "Tell me what's missing" section.

## Embedding on another site
Once hosted on GitHub Pages:
```html
<iframe src="https://iseetpanja212.github.io/visa-decoder/" width="100%" height="900" style="border:0" title="Recruiter's visa decoder"></iframe>
```

## Updating the data
- Wage levels: DOL publishes new tables each July (and for the Feb 9, 2027 rule change).
- LCA data: DOL publishes quarterly.
- Visa Bulletin: monthly (update `VB` in index.html).
- TPS countries: `TPS_TERMINATED` / `TPS_ACTIVE` in rules.js.

General information, not legal advice.
