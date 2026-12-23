/* The home page: one sentence to fill in, one answer, and a sample card that shows where to look. */
(() => {
const $ = (id) => document.getElementById(id);
// how each status reads after "My candidate"
const SAY = {
  usc: 'is a US citizen', lpr: 'has a green card', cr: 'has a 2-year green card', ref: 'is a refugee or asylee',
  opt: 'has OPT', stem: 'has STEM OPT', optp: 'is waiting for their OPT card', stemp: 'is waiting for STEM OPT', cpt: 'is a student on CPT',
  h4: 'has an H-4 work permit', l2: 'is an L-2 spouse', e2s: 'is an E visa spouse', j2: 'has a J-2 work permit', c9: 'has a green card pending',
  c8: 'has applied for asylum', tps: 'has TPS', daca: 'has DACA', c11: 'is here on parole', oead: 'has another work permit',
  h1b: 'has an H-1B', h1bx: 'has a university H-1B', tn: 'has a TN', e3: 'has an E-3', h1b1: 'has an H-1B1', o1: 'has an O-1', l1: 'has an L-1',
  e12: 'works on an E-1 or E-2', j1: 'is a J-1 exchange visitor', j1s: 'is a J-1 student', b: 'is here as a visitor',
};
const COMMON = ['opt', 'stem', 'h1b', 'h4', 'c9', 'lpr'];
const CODE = { opt: 'C03B', stem: 'C03C', stemp: 'C03B', h4: 'C26', j2: 'C05', c9: 'C09', c8: 'C08', tps: 'A12', daca: 'C33', c11: 'C11' };
const MEANS = { opt: 'OPT', stem: 'STEM OPT', stemp: 'OPT', h4: 'an H-4 spouse', j2: 'a J-2 spouse', c9: 'a pending green card', c8: 'an asylum applicant', tps: 'TPS. C19 does too', daca: 'DACA', c11: 'parole' };
const KEY = 'visadecoder';                                  // shared with the detailed page, so answers carry over
const sample = { st: 'opt', tc: TPS_ACTIVE[0], hy: '2', hi: 'n', ea: iso(addM(today, -6)), eb: iso(addD(addM(today, 6), -1)), sd: iso(addD(today, 28)), dg: 'y', ev: 'y', sz: 'm2', cx: 'n' };

let S = { ...sample }, known = false;
const keep = (o) => o && readLink('#c=' + ids.filter((k) => o[k] != null && o[k] !== '').map((k) => k + '.' + encodeURIComponent(o[k])).join('_'));
function begin() {
  let o = readLink(location.hash);
  if (o) S = { ...sample, ea: '', eb: '', ...o };
  else { try { o = keep(JSON.parse(localStorage.getItem(KEY))); } catch { o = null; } if (o) S = { ...sample, ea: '', eb: '', ...o }; }
  known = !!o;
}
const rule = () => RULES.find((r) => r.id === S.st);
const hasDates = () => { const r = rule(); return (r.kind === 'f1' && r.id !== 'h1b') || r.kind === 'ead' || r.kind === 'i94'; };
const hasCard = () => S.st === 'oead' || S.st in CODE;
const asksDegree = () => ['opt', 'optp', 'cpt'].includes(S.st);
const asksEVerify = () => ['stem', 'stemp'].includes(S.st) || (['opt', 'optp'].includes(S.st) && S.dg !== 'n');

const pick = (k, label, list) => `<select data-k="${k}" id="${k}" aria-label="${label}">${list.map(([v, t]) => `<option value="${esc(v)}"${S[k] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const day = (k, label) => `<input type="date" data-k="${k}" id="${k}" aria-label="${label}" min="2000-01-01" max="2050-12-31" value="${esc(S[k])}">`;
function statusBox() {
  const opt = (id) => `<option value="${id}"${S.st === id ? ' selected' : ''}>${esc(SAY[id])}</option>`;
  const groups = [...new Set(RULES.map((r) => r.g))].map((g) => [g, RULES.filter((r) => r.g === g && !COMMON.includes(r.id)).map((r) => r.id)]);
  return `<select data-k="st" id="st" aria-label="Their status"><optgroup label="Most common">${COMMON.map(opt).join('')}</optgroup>${groups.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(opt).join('')}</optgroup>`).join('')}</select>`;
}
function sentence() {
  const r = rule(), dates = hasDates(), t = [];
  t.push(`My candidate ${statusBox()}`);
  if (r.tps) t.push(` from <span class="k">${pick('tc', 'Their country', [...TPS_ACTIVE, ...TPS_TERMINATED].sort().map((c) => [c, c]))}.</span>`);
  if (S.st === 'h1b') t.push(` and has used <span class="k"><input type="number" data-k="hy" id="hy" min="0" max="6" step="0.5" value="${esc(S.hy)}" aria-label="Years already used on H-1B"> years</span> of it.`);
  if (dates) {
    const what = { optp: 'They asked for', cpt: 'Their school approved', j1s: 'Their approval letter runs' }[S.st] || (r.kind === 'i94' ? 'Their I-94 runs' : 'Their card runs');
    t.push(`${r.tps ? '' : '.'} ${what} ${day('ea', 'First day')} to <span class="k">${day('eb', 'Last day')}.</span>`);
  } else if (S.st !== 'h1b' && !r.tps) t.push('.');
  if (r.kind !== 'none') t.push(` I'd like them to start <span class="k">${day('sd', 'Planned start date')}.</span>`);
  if (asksDegree()) t.push(` Their degree ${pick('dg', 'STEM degree', [['y', 'is'], ['n', 'is not'], ['u', 'might be']])} in STEM.`);
  if (asksEVerify()) t.push(` My company ${pick('ev', 'E-Verify', [['y', 'uses'], ['n', "doesn't use"], ['u', 'might use']])} E&#8209;Verify.`);
  if (S.st === 'h1b') t.push(` A green card petition ${pick('hi', 'Approved I-140', [['n', 'has not'], ['y', 'has']])} been approved.`);
  return t.join('');
}

/* Firefox and older browsers size a box to its longest option, so size it to the chosen one. */
const pen = CSS.supports('field-sizing', 'content') ? null : document.createElement('canvas').getContext('2d');
function fit() {
  if (!pen) return;
  for (const e of $('say').querySelectorAll('select')) {
    const c = getComputedStyle(e), size = parseFloat(c.fontSize);
    pen.font = `${c.fontWeight} ${size}px ${c.fontFamily}`;
    e.style.width = Math.ceil(pen.measureText(e.selectedOptions[0].text).width + size * 2.2 + 6) + 'px';
  }
}

let now_ = null;
const real = (d) => (/^20[0-4]\d-/.test(d) ? d : '');       // a year that is still being typed, such as 0202, isn't a date yet
function answer() {
  const v = { ...S, ea: real(S.ea), eb: real(S.eb), sd: real(S.sd), dg: S.st === 'stem' || S.st === 'stemp' ? 'y' : S.dg };
  const d = decide(v), ends = d.runEnd && !d.needDates && !d.noRun;
  now_ = { v, d };
  $('ans').className = 'ans ' + d.cls;
  $('head').textContent = d.head.replace(/([A-Z][a-z]{2}) (\d+), (\d{4})/g, '$1\u00a0$2,\u00a0$3');   // keep a date on one line
  $('body').textContent = d.body;
  $('steps').innerHTML = d.todo.map((x) => `<li>${esc(x)}</li>`).join('');
  $('todo').hidden = !d.todo.length;
  $('full').href = 'app.html#c=' + shareQ(v);
  $('full').textContent = ends && d.lots.length ? `See the timeline, ${d.lots.length} H-1B ${d.lots.length === 1 ? 'chance' : 'chances'} and costs` : 'See the full details and costs';
  $('eg').hidden = known;
  $('said').textContent = '';
}
function draw(focus) {
  $('say').innerHTML = `<p>${sentence()}</p>`;
  $('show').hidden = !hasCard();
  fit(); answer(); fillCard();
  if (focus) $(focus)?.focus();
}
$('say').addEventListener('change', (e) => {
  const k = e.target.dataset.k; if (!k) return;
  S[k] = e.target.value; known = true;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  if (e.target.tagName === 'SELECT') draw(k); else { answer(); fillCard(); }   // redrawing would interrupt someone typing a date
});

/* ---- the note, and saving ---- */
function note() {
  const { v, d } = now_, name = (rule().label).replace(/\s*\([^)]*\)\s*$/, '');
  return [`Visa check. ${name}: ${d.head}`, d.body, d.todo.length ? `Our next step: ${d.todo[0]}` : '', `Checked with ${location.origin + location.pathname}#c=${shareQ(v)}`, 'General information, not legal advice.'].filter(Boolean).join('\n');
}
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(note()); $('said').textContent = 'Copied. Paste it into Slack or an email. It has no names in it.'; }
  catch { $('said').textContent = "Your browser blocked copying. Allow it in the address bar and try again."; }
};
$('saveb').onclick = () => { $('savef').hidden = false; $('who').focus(); };
$('savef').onsubmit = (e) => {
  e.preventDefault();
  let list = []; try { list = JSON.parse(localStorage.getItem('vd-watch') || '[]'); } catch {}
  if (!Array.isArray(list)) list = [];
  const { v } = now_;
  list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: $('who').value.trim() || 'Candidate', st: v.st, ea: hasDates() ? v.ea : '', eb: hasDates() ? v.eb : '', sd: v.sd, dg: v.dg });
  try { localStorage.setItem('vd-watch', JSON.stringify(list)); } catch { $('said').textContent = "Your browser won't let this page save. Private windows often do that."; return; }
  $('savef').hidden = true; $('who').value = '';
  $('said').innerHTML = 'Saved in this browser. <a href="app.html#watch">See your saved candidates</a>';
};

/* ---- fill in from a photo ---- */
$('scanb').onclick = () => $('scanf').click();
async function read(file) {
  const m = $('scanm'), r = await scanEAD(file, m); if (!r) return;
  if (!r.ea && !r.eb && !r.st) { m.className = 'scan-msg err'; m.textContent = "Couldn't find the category or dates on that card. Pick them in the sentence instead."; return; }
  if (r.st) S.st = r.st; S.ea = r.ea || ''; S.eb = r.eb || ''; known = true; draw();
  const miss = [!r.st && 'category', !r.ea && 'start date', !r.eb && 'end date'].filter(Boolean);
  m.textContent = `Filled in from the card.${miss.length ? ` The ${miss.join(' and ')} ${miss.length > 1 ? 'were' : 'was'} hard to read, so please add ${miss.length > 1 ? 'them' : 'it'}.` : ''} Check it against the card before you rely on it.`;
}
$('scanf').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) read(f); };
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) read(f); });

/* ---- the sample card: shows what was typed, and comes apart as it scrolls into view ---- */
const calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width:940px)'), where = $('where'), rig = $('rig');
const part = (k, q = '') => rig.querySelector(`.pc3[data-k="${k}"] ${q}`);
const us = (s) => (real(s) ? `${s.slice(5, 7)}/${s.slice(8)}/${s.slice(2, 4)}` : 'MM/DD/YY');
for (const k of ['cat', 'vf', 'ce']) part(k).classList.add('key');
const hot = (k) => rig.querySelectorAll('.pc3').forEach((e) => e.classList.toggle('hot', e.dataset.k === k));
function fillCard() {
  where.hidden = !hasCard(); if (where.hidden) return;
  part('cat', 'b').textContent = CODE[S.st] || '?';
  $('l-cat').textContent = CODE[S.st] ? `${CODE[S.st]} means ${MEANS[S.st]}. It tells you which status to pick.` : 'A letter and two numbers. It tells you which status to pick.';
  part('vf', 'b').textContent = us(S.ea); part('ce', 'b').textContent = us(S.eb);
  move();
}
function move() {
  if (where.hidden) return;
  const w = where.clientWidth, slim = narrow.matches, k = slim ? Math.min(1, (w - 16) / 750) : Math.min(.94, (w - 20) / 1160);
  where.style.setProperty('--k', k.toFixed(3));
  const r = rig.getBoundingClientRect(), h = innerHeight; if (r.top > h * 1.5 || r.bottom < -h) return;
  let t = calm.matches ? .85 : Math.min(1, Math.max(0, (h * .8 - r.top) / (h * .55))); t = t * t * (3 - 2 * t);
  where.style.setProperty('--p', t.toFixed(3));
  if (slim) { rig.querySelectorAll('.lb').forEach((l) => { l.style.cssText = ''; }); return; }
  const o = Math.max(0, (t - .4) / .6); let d = '';
  for (const [key, side] of [['cat', 'R'], ['ce', 'R'], ['vf', 'L']]) {
    const R = side === 'R', a = part(key, R ? '.mk.mr' : '.mk.ml').getBoundingClientRect(), x = a.left - r.left, y = a.top - r.top, lx = R ? r.width - 226 : 216;
    rig.querySelector(`.lb[data-k="${key}"]`).style.cssText = `top:${y - 14}px;${R ? `left:${lx + 10}px` : 'left:0;text-align:right'};opacity:${o}`;
    d += `<path d="M${lx} ${y}H${x + (R ? 6 : -6)}" opacity="${o}"/>`;
  }
  $('wires').innerHTML = d;
}
let tick = 0; const soon = () => { tick ||= requestAnimationFrame(() => { tick = 0; move(); }); };
addEventListener('scroll', soon, { passive: true }); addEventListener('resize', () => { fit(); soon(); });
document.fonts?.ready.then(() => { fit(); soon(); });
$('say').addEventListener('focusin', (e) => hot({ st: 'cat', ea: 'vf', eb: 'ce' }[e.target.id]));
$('show').onclick = () => where.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });

/* ---- day and night ---- */
const root = document.documentElement, thm = $('thm'), label = () => thm.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to day mode' : 'Switch to night mode');
label(); thm.onclick = () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('vd-theme', root.dataset.theme); } catch {} label(); };

$('checked').textContent = CHECKED;
addEventListener('hashchange', () => { if (readLink(location.hash)) { begin(); draw(); } });
begin(); draw();
})();
