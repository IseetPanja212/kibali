// Turns a selected line such as "Work authorization: F-1 STEM OPT, EAD valid 03/01/2026 to 02/28/2028"
// into the decoder's share-link hash. Only the visa type and dates are used; names are ignored.
(function (g) {
  const TYPES = [
    [/\bc\s*0?3\s*c\b|stem[\s-]*opt|24[\s-]*month/i, 'stem'],
    [/\bc\s*0?3\s*[ab]\b|\bopt\b/i, 'opt'],
    [/\bcpt\b/i, 'cpt'],
    [/h[\s-]*1[\s-]*b[\s-]*1\b/i, 'h1b1'],
    [/h[\s-]*1[\s-]*b/i, 'h1b'],
    [/\bc\s*26\b|h[\s-]*4/i, 'h4'],
    [/\ba\s*18\b|\bl[\s-]*2\b/i, 'l2'],
    [/\bl[\s-]*1\b/i, 'l1'],
    [/\btn\b/i, 'tn'],
    [/\be[\s-]*3\b/i, 'e3'],
    [/\bo[\s-]*1\b/i, 'o1'],
    [/\bc\s*33\b|daca/i, 'daca'],
    [/\btps\b|\ba\s*12\b|\bc\s*19\b/i, 'tps'],
    [/green\s*card|permanent\s*resident|\blpr\b/i, 'lpr'],
    [/u\.?s\.?\s*citizen/i, 'usc'],
    [/\bead\b|work\s*permit/i, 'oead']
  ];
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const pad = n => String(n).padStart(2, '0');
  function dates(t) {
    const out = [];
    const re = /(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})\/(\d{1,2})\/(\d{4})|\b([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})|\b(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})/gi;
    let m;
    while ((m = re.exec(t))) {
      let y, mo, d;
      if (m[1]) [y, mo, d] = [+m[1], +m[2], +m[3]];
      else if (m[4]) [y, mo, d] = [+m[6], +m[4], +m[5]];
      else if (m[7]) [y, mo, d] = [+m[9], MON[m[7].toLowerCase()], +m[8]];
      else [y, mo, d] = [+m[12], MON[m[11].toLowerCase()], +m[10]];
      if (mo && d >= 1 && d <= 31 && y >= 2000 && y <= 2050) out.push(`${y}-${pad(mo)}-${pad(d)}`);
    }
    return [...new Set(out)].sort();
  }
  g.vdHash = function (text) {
    const t = String(text).slice(0, 2000);
    const hit = TYPES.find(([re]) => re.test(t));
    const ds = dates(t);
    const parts = [];
    if (hit) parts.push('st.' + hit[1]);
    if (ds.length >= 2) parts.push('ea.' + ds[0], 'eb.' + ds[ds.length - 1]);
    else if (ds.length === 1) parts.push('eb.' + ds[0]);
    return parts.length ? 'c=' + parts.join('_') : 'decode';
  };
})(self);
