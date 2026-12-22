// Page counts for GoatCounter, sent as a tiny image request. This replaces GoatCounter's own script, so no code from
// another company runs on a page where recruiters type candidate details. Shared result links (#c=...) are never sent.
(function () {
  var CODE = 'ipanja';
  if (!CODE || !/github\.io$/.test(location.hostname)) return;
  function count(o) {
    var q = { p: o.path, t: o.title || document.title, r: o.event ? '' : document.referrer, rnd: Math.random().toString(36).slice(2, 7) };
    if (o.event) q.e = 'true';
    new Image().src = 'https://' + CODE + '.goatcounter.com/count?' + Object.keys(q).filter(function (k) { return q[k]; })
      .map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&');
  }
  window.goatcounter = { count: count };
  count({ path: location.pathname + location.search });
})();
