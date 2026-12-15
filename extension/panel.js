const f = document.getElementById('f');
const tabs = [...document.querySelectorAll('nav a')];
const base = self.DECODER_URL;
const origin = new URL(base).origin;
function mark(h) { const k = h.startsWith('c=') ? 'decode' : h; tabs.forEach(a => a.classList.toggle('on', a.dataset.h === k)); }
function go(h, fill) {
  mark(h);
  const loaded = f.src.split('#')[0] === base + '?panel=1';
  f.src = base + '?panel=1#' + h;
  if (!fill) return;
  const post = () => f.contentWindow.postMessage(Object.assign({ type: 'vd-fill' }, fill), origin);
  if (loaded) post(); else f.onload = () => { f.onload = null; post(); };
}
tabs.forEach(a => a.addEventListener('click', () => go(a.dataset.h)));
function take(job) { if (job) { go(job.hash, job.fill); chrome.storage.session.remove('job'); } }
chrome.storage.session.get('job').then(r => { if (r.job) take(r.job); else go('decode'); });
chrome.storage.session.onChanged.addListener(c => { if (c.job && c.job.newValue) take(c.job.newValue); });
