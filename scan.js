/* ---- EAD card scanner (runs fully in the browser) ---- */
const CATMAP={C03B:'opt',C03A:'opt',C03C:'stem',C26:'h4',A18:'l2',A17:'e2s',C05:'j2',C09:'c9',C08:'c8',A12:'tps',C19:'tps',C33:'daca',C11:'c11',A03:'ref',A05:'ref'};
let TW=null;
function loadScript(src){return new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>no(new Error('load '+src));document.head.appendChild(e)})}
async function ocrCanvasOrFile(src,prog){
  if(!window.Tesseract)await loadScript('vendor/tesseract/tesseract.min.js');
  if(!TW){TW=await Tesseract.createWorker('eng',1,{workerPath:'vendor/tesseract/worker.min.js',corePath:'vendor/tesseract/core',langPath:'vendor/tesseract/lang',logger:m=>{if(m.status==='recognizing text')prog(Math.round(m.progress*100))}})}
  if(src instanceof Blob){const bmp=await createImageBitmap(src);const k=Math.min(3,Math.max(1,1800/bmp.width));const cv=document.createElement('canvas');cv.width=Math.round(bmp.width*k);cv.height=Math.round(bmp.height*k);const x=cv.getContext('2d');x.filter='grayscale(1) contrast(1.35)';x.drawImage(bmp,0,0,cv.width,cv.height);src=cv}
  const r=await TW.recognize(src);window._ocr=r.data.text;return r.data.text;
}
async function pdfText(file,prog){
  const pdfjs=await import('./vendor/pdfjs/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='vendor/pdfjs/pdf.worker.min.mjs';
  const doc=await pdfjs.getDocument({isEvalSupported:false,enableXfa:false,data:await file.arrayBuffer()}).promise;const pg=await doc.getPage(1);
  const tc=await pg.getTextContent();const txt=tc.items.map(i=>i.str+(i.hasEOL?'\n':' ')).join('');
  if(/\d{2}\/\d{2}\/\d{2,4}/.test(txt)&&/[AC]\s?\d{2}/.test(txt))return txt;
  const vp=pg.getViewport({scale:2.5});const cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
  return ocrCanvasOrFile(cv,prog);
}
function parseEAD(t){
  const T=t.replace(/[|]/g,' ').replace(/\r/g,'');const U=T.toUpperCase().replace(/\b([AC])\1(?=[0-9OIL]{2})/g,'$1');
  const toISO=(m,d,y)=>{y=+y;if(y<100)y+=2000;if(y<1900||y>2050)return null;const dt=new Date(y,+m-1,+d);return isNaN(dt)||dt.getMonth()!==+m-1?null:iso(dt)};
  const after=(re)=>{const m=U.match(re);if(!m)return null;const rest=U.slice(m.index+m[0].length,m.index+m[0].length+40).replace(/O/g,'0');const d=rest.match(/(\d{2})\s?[\/.\-]?\s?(\d{2})\s?[\/.\-]?\s?(\d{4})/)||rest.match(/(\d{1,2})\s?\/\s?(\d{1,2})\s?\/\s?(\d{2,4})/);return d?toISO(d[1],d[2],d[3]):null};
  let ea=after(/VALID\s*FR\w*:?/)||after(/V\w{3,4}\s*FROM:?/),eb=after(/CARD\s*EXP\w*:?/)||after(/C\w{1,3}\s*EXP\w*:?/);
  const all=[...U.matchAll(/(\d{1,2})\s?\/\s?(\d{1,2})\s?\/\s?(\d{2,4})/g)].map(m=>toISO(m[1],m[2],m[3])).filter(Boolean).filter(d=>new Date(d)>addM(today,-12*12)).sort();
  if(!ea&&all.length>=2)ea=all[all.length-2];if(!eb&&all.length)eb=all[all.length-1];if(ea&&eb&&eb<=ea){if(all.length&&all[all.length-1]>ea)eb=all[all.length-1];else eb=null}
  let cat=null;const toks=[...U.matchAll(/\b([AC])\s?([0-9OIL]{2})\s?([A-C])?\b/g)].map(m=>m[1]+m[2].replace(/O/g,'0').replace(/[IL]/g,'1')+(m[3]||'')).filter(x=>/^[AC]\d{2}[A-C]?$/.test(x));
  cat=toks.find(x=>CATMAP[x])||toks.find(x=>CATMAP[x.slice(0,3)])||toks[0]||null;
  if(cat&&!CATMAP[cat]&&CATMAP[cat.slice(0,3)])cat=cat.slice(0,3);
  const st=cat?(CATMAP[cat]||CATMAP[cat.slice(0,3)]||'oead'):null;
  let name=null;const sm=T.match(/Surname[^\n]*\n\s*([A-Z][A-Z' -]{1,40})/i),gm=T.match(/Given\s*Name[^\n]*\n\s*([A-Z][A-Z' -]{1,40})/i);
  if(sm)name=[gm?gm[1].trim():'',sm[1].trim()].filter(Boolean).join(' ').replace(/\s+/g,' ');
  return {cat,st,ea,eb,name};
}
window.scanEAD=async function(file,msgEl){
  const prog=p=>{msgEl.innerHTML=`<span class="scan-bar"><i style="width:${p}%"></i></span> Squinting at the card... ${p}%`};
  msgEl.className='scan-msg busy';prog(0);
  try{const txt=/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name)?await pdfText(file,prog):await ocrCanvasOrFile(file,prog);
    const r=parseEAD(txt);msgEl.className='scan-msg';return r}
  catch(e){msgEl.className='scan-msg err';msgEl.textContent='Couldn\'t read that one. Try a sharper, straight-on photo, or type the dates in the old-fashioned way.';return null}
};
