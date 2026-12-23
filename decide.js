/* Kibali's decision logic: who can start, when, and until when. Used by both the home page and the detailed page,
   so they always give the same answer. The rules themselves are in rules.js. */
const ids=['st','tc','hy','hi','ea','eb','sd','dg','ev','sz','cx'];
const pd=s=>{if(!s)return null;const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fmt=d=>d?d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
const addM=(d,m)=>{const r=new Date(d);r.setMonth(r.getMonth()+m);return r};
const addD=(d,n)=>{const r=new Date(d);r.setDate(r.getDate()+n);return r};
const now=new Date();const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function lotteries(start,end,cx){
  if(cx==='y'||!end)return [];
  const out=[];let y=today.getFullYear();
  if(today>new Date(y,2,20))y++;
  for(const last=y+10;y<last;y++){
    const fileBy=new Date(y,3,1);
    if(fileBy>end)break;
    const capgap=end<new Date(y,9,1);
    out.push({y,capgap});
    if(out.length>5)break;
  }
  return out;
}

function generic(R,v){
  const a=pd(v.ea),b=pd(v.eb),sd=pd(v.sd)||addD(today,14),cx=v.cx;
  let cls=R.cls||(R.kind==='none'?'no':R.kind==='petition'?'warn':'ok'),head=R.head||'',body=R.body||'',todo=[...(R.steps||[])],runEnd=null,segs=[],needDates=false,noRun=true;
  if(R.kind==='ead'||R.kind==='i94'){
    noRun=false;
    if(!a||!b){needDates=true;cls='warn';head='Enter the dates from their '+(R.kind==='i94'?'I-94 or approval letter':'work card');}
    else if(R.tps&&TPS_TERMINATED.includes(v.tc)){cls='no';head=`TPS for ${v.tc} has been terminated`;body=`As of ${CHECKED}, TPS for ${v.tc} is terminated, so work authorization based on it ends. Check the USCIS TPS page for the exact end date, and ask whether they have another basis to work.`}
    else if(sd<a){cls='warn';head='Not until '+fmt(a);body+=` Their authorization starts ${fmt(a)}.`}
    else if(sd>b){cls='no';head='Their authorization ends before your start date';body+=` It ends ${fmt(b)}. Only a renewal approved before your start date would work.`}
    else{cls=R.volatile?'warn':'ok';head=`Yes. They can start ${fmt(sd)} with no sponsorship.`;body+=` Authorized through ${fmt(b)}.`+(R.volatile?' This category changes often, so recheck right before the start date.':'')}
    runEnd=b;if(a&&b)segs.push({l:R.kind==='i94'?'Authorized':'EAD',a,b,c:'var(--blue)'});
  }
  const lots=(!needDates&&runEnd&&R.needH1b)?lotteries(sd,runEnd,cx):[];
  return {a,b,sd,cx,cls,head,body,todo,runEnd,segs,needDates,lots,noRun,kind:R.kind};
}
function decide(v){
  const RR=RULES.find(r=>r.id===v.st);if(RR&&RR.kind!=='f1')return generic(RR,v);
  const a=pd(v.ea),b=pd(v.eb),sd=pd(v.sd)||addD(today,14);
  const ev=v.ev,dg=v.dg,cx=v.cx;
  let cls='ok',head='',body='',todo=[],runEnd=null,segs=[],extra='';
  const i9='Complete Form I-9 on day one. Their unexpired EAD card is a List A document by itself. Set a reminder to reverify before the card expires.';
  const needDates=['opt','stem','stemp','cpt','optp'].includes(v.st)&&(!a||!b);
  if(needDates){cls='warn';head='Enter the dates from their work card';body='The start and end dates on the candidate\'s EAD (or CPT approval) drive everything below.';}
  else if(v.st==='opt'){
    const stemOK=dg==='y';const stemEnd=addM(b,24);
    if(sd<a){cls='warn';head=`Not until ${fmt(a)}`;body=`Their OPT card starts ${fmt(a)}. Move your start date to on or after that day and they can start with no sponsorship.`}
    else if(sd>b){cls=stemOK&&ev!=='n'?'warn':'no';head=stemOK?'Only with a STEM OPT extension':'No, their OPT ends before your start date';body=stemOK?`Their OPT card ends ${fmt(b)}, before your start date. They'd need a STEM OPT extension that names your company, which means you must use E-Verify and sign a training plan (Form I-983).`:`Their card ends ${fmt(b)} and their degree doesn't qualify for the STEM extension. Hiring would need an H-1B or another status.`}
    else{head=`Yes. They can start ${fmt(sd)} with no sponsorship.`;body=`They're authorized to work through ${fmt(b)} on OPT.`;
      if(stemOK&&ev==='y')body+=` Because their degree is STEM and you use E-Verify, they can extend for 24 more months, to about ${fmt(stemEnd)}.`;
      else if(stemOK&&ev==='n')body+=` Their degree qualifies for 24 more months on STEM OPT, but only with an E-Verify employer. Enrolling is free and would extend them to about ${fmt(stemEnd)}.`;
      else if(stemOK)body+=` If you're in E-Verify, a STEM extension could take them to about ${fmt(stemEnd)}. Check with HR.`;}
    runEnd=stemOK&&ev!=='n'?stemEnd:b;
    segs.push({l:'OPT',a,b,c:'var(--blue)'});
    if(stemOK)segs.push({l:'STEM OPT'+(ev==='y'?'':' (if E-Verify)'),a:addD(b,1),b:stemEnd,c:ev==='y'?'var(--green)':'var(--gray)'});
    todo=[i9,'No E-Verify or extra forms are needed for regular OPT. The role should relate to their degree, and they report you as their employer to their school.'];
    if(stemOK)todo.push(`Before ${fmt(b)}: if you want to keep them, they apply for STEM OPT (up to 90 days early). You sign Form I-983, a training plan with goals and supervision, and must be in E-Verify.`);
  }
  else if(v.st==='stem'){
    runEnd=b;
    if(sd<a||sd>b){cls='no';head='Dates don\'t line up';body=`Their STEM OPT card runs ${fmt(a)} to ${fmt(b)}. Your start date falls outside it.`}
    else if(ev==='n'){cls='no';head='Not until you enroll in E-Verify';body=`STEM OPT employers must use E-Verify. Enrollment is free and online. Once you're in, they can work for you through ${fmt(b)}.`}
    else{cls=ev==='y'?'ok':'warn';head=ev==='y'?`Yes. They can start ${fmt(sd)} with no sponsorship.`:'Yes, if your company uses E-Verify';body=`They're authorized through ${fmt(b)}. For STEM OPT the job must be paid, at least 20 hours a week, related to their degree, and paid like comparable US workers.`}
    segs.push({l:'STEM OPT',a,b,c:'var(--green)'});
    todo=[i9,'Be enrolled in E-Verify and in good standing.','Sign a new Form I-983 training plan. The candidate must send it to their school within 10 days of starting with you.','Tell their school within 5 business days if they leave or are let go. Complete I-983 self-evaluations at 12 months and at the end.','DHS may schedule a site visit, usually with 48 hours\' notice.'];
  }
  else if(v.st==='optp'){
    cls='warn';head='Not yet. Wait for the card.';body=`They can't work until the EAD arrives and its start date is reached. If approved as requested, they'd be authorized ${fmt(a)} to ${fmt(b)}. You can still make the offer now.`;
    runEnd=dg==='y'&&ev!=='n'?addM(b,24):b;
    segs.push({l:'OPT (requested)',a,b,c:'var(--gray)'});
    if(dg==='y')segs.push({l:'STEM OPT',a:addD(b,1),b:addM(b,24),c:'var(--gray)'});
    todo=['Make the offer contingent on work authorization, the same as for anyone.',i9+' Do this once the card is in hand.','Students graduating after the new F-1 rule (effective Sept 15, 2026) may also need a Form I-539 approved first, which can push start dates. Build in buffer.'];
  }
  else if(v.st==='stemp'){
    cls='warn';const ext=addD(b,180);runEnd=ext;
    head='Likely yes, if you\'re the employer on their pending STEM application';
    body=`A STEM OPT extension filed on time lets them keep working up to 180 days past ${fmt(b)}, to ${fmt(ext)}, for the employer named on that application. If you're a new employer, have them confirm with their school official before they start.`;
    segs.push({l:'Old OPT card',a,b,c:'var(--blue)'},{l:'180-day bridge',a:addD(b,1),b:ext,c:'var(--amber)'});
    todo=[i9+' During the 180 days they show the expired card plus the I-797 receipt for the STEM application.','Be enrolled in E-Verify and sign Form I-983.'];
  }
  else if(v.st==='cpt'){
    cls='warn';head='Only on the terms their school approved';body=`CPT is authorized by the school for a specific employer, dates and hours. It's printed on their I-20, not an EAD card. After they graduate they can apply for OPT${dg==='y'?' and later the STEM extension':''}.`;
    runEnd=b;segs.push({l:'CPT',a,b,c:'var(--gray)'});
    todo=['Ask to see page 2 of their I-20 showing CPT for your company and these dates.','Keep the role within the approved dates and hours.'];
  }
  else if(v.st==='h1b'){
    const used=Math.min(6,Math.max(0,+v.hy||0)),left=6-used;
    head='Yes, after you file an H-1B transfer';body=`They already counted against the cap, so there's no lottery. Once USCIS receives your petition they can start with you while it's pending (H-1B portability). With about ${left} of their 6 H-1B years left, `+(v.hi==='y'?'their approved I-140 lets you extend past 6 years in 3-year steps, as long as the green card petition stays approved (your company may need to restart PERM to own it).':(left<2?'time is short: a green card process (PERM) would need to start soon to extend past 6 years.':'you\'d need to start a green card process (PERM) at least a year before they hit 6 years to extend beyond it.'));
    todo=['File a new H-1B petition (Form I-129) with a certified Labor Condition Application for your role.','They can start after USCIS receives it. Complete Form I-9 with their I-94 and your receipt notice.'];
  }
  const lots=v.st==='h1b'||needDates?[]:lotteries(sd,runEnd,cx);
  return {a,b,sd,cx,cls,head,body,todo,runEnd,segs,needDates,lots};
}
function shareQ(v){const R=RULES.find(r=>r.id===v.st)||{};return ids.filter(k=>!(k==='tc'&&!R.tps)&&!((k==='hy'||k==='hi')&&v.st!=='h1b')&&v[k]!=='').map(k=>k+'.'+encodeURIComponent(v[k])).join('_')}
/* Reads a shared link (#c=st.opt_eb.2027-06-22). Anything that isn't a known answer is dropped. */
function readLink(hash){
  const m=/^#c=(.+)$/.exec(hash||'');if(!m)return null;
  const yn=/^[ynu]$/,day=/^(\d{4}-\d\d-\d\d)?$/,good={st:x=>RULES.some(r=>r.id===x),tc:x=>[...TPS_ACTIVE,...TPS_TERMINATED].includes(x),hy:x=>/^[0-6](\.5)?$/.test(x),hi:x=>/^[yn]$/.test(x),ea:x=>day.test(x),eb:x=>day.test(x),sd:x=>day.test(x),dg:x=>yn.test(x),ev:x=>yn.test(x),sz:x=>/^(s|l|m[1-6])$/.test(x),cx:x=>/^[yn]$/.test(x)};
  const o={};for(const p of m[1].split('_')){const i=p.indexOf('.'),k=p.slice(0,i);let x;try{x=decodeURIComponent(p.slice(i+1))}catch{continue}if(i>0&&Object.hasOwn(good,k)&&good[k](x))o[k]=x}
  return o.st?o:null;
}
