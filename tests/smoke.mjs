// Smoke test for Kibali. Run: npm test
// 1. Syntax-checks every inline <script> in index.html and app.html, plus rules.js and extension JS.
// 2. Loads app.html in jsdom and decodes every status in rules.js with sample dates,
//    checking the result renders a verdict and no script errors are thrown.
import {readFileSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {JSDOM, VirtualConsole, ResourceLoader} from 'jsdom';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0;
const fail = m => { fails++; console.error('FAIL', m); };

// --- 1. syntax ---
const check = (name, code) => { try { new vm.Script(code, {filename: name}); } catch (e) { fail(`${name}: ${e.message}`); } };
for (const f of ['index.html', 'app.html']) {
  const html = readFileSync(join(root, f), 'utf8');
  [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].forEach((m, i) => check(`${f} inline #${i + 1}`, m[1]));
}
check('rules.js', readFileSync(join(root, 'rules.js'), 'utf8'));
for (const f of readdirSync(join(root, 'extension')).filter(f => f.endsWith('.js')))
  check(`extension/${f}`, readFileSync(join(root, 'extension', f), 'utf8'));

// --- 2. decode every status ---
class Local extends ResourceLoader {
  fetch(url, opts) { return url.startsWith('file:') ? super.fetch(url, opts) : null; }
}
const vc = new VirtualConsole();
vc.on('jsdomError', e => fail('page error: ' + (e.detail?.message || e.message)));
const dom = await JSDOM.fromFile(join(root, 'app.html'), {
  runScripts: 'dangerously', resources: new Local(), virtualConsole: vc, pretendToBeVisual: true,
  beforeParse(w) {
    w.fetch = () => Promise.reject(new Error('no network in tests'));
    w.matchMedia = () => ({matches: true, addEventListener() {}, removeEventListener() {}});
    w.scrollTo = () => {};
  }
});
const w = dom.window, d = w.document;
await new Promise(r => w.addEventListener('load', r));

const iso = dt => dt.toISOString().slice(0, 10);
const t = new Date(), add = m => { const x = new Date(t); x.setMonth(x.getMonth() + m); return x; };
const set = (id, v) => { const el = d.getElementById(id); el.value = v; el.dispatchEvent(new w.Event('change')); };

for (const R of w.RULES.concat([{id: 'h1b'}])) {
  if (![...d.getElementById('st').options].some(o => o.value === R.id)) { fail(`status ${R.id} missing from dropdown`); continue; }
  for (const cx of ['n', 'y']) {
    set('cx', cx); set('st', R.id); set('ea', iso(add(-6))); set('eb', iso(add(8))); set('sd', iso(add(1)));
    const res = d.getElementById('res');
    const h = res.querySelector('.verdict h2');
    if (!h || !h.textContent.trim()) fail(`${R.id} (cap-exempt ${cx}): no verdict`);
    if (/undefined|NaN|Invalid Date/.test(res.textContent)) fail(`${R.id} (cap-exempt ${cx}): bad value in result`);
    const how = res.querySelector('details.how');
    if (R.kind !== 'none' && R.kind !== 'petition' && !how) fail(`${R.id}: no "How we calculate this" section`);
    if (how && !how.querySelectorAll('dt').length) fail(`${R.id}: empty "How we calculate this"`);
    if (R.kind !== 'f1' && R.id !== 'h1b' && /Cap-gap keeps/.test(res.textContent)) fail(`${R.id}: cap-gap shown for a non-F-1 status`);
  }
}

if (fails) { console.error(`\n${fails} check(s) failed`); process.exit(1); }
console.log('All checks passed');
