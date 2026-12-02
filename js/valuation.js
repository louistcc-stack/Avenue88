/* Valuation report form: three steps (property, details, contact), MOP check for HDB/EC,
   a tagged email to the team, and, for HDB, recent resale prices near the block. */
(()=>{
const f=document.getElementById('vr');if(!f)return;
const MAIL='https://formsubmit.co/ajax/avenue88property@gmail.com',WA='6580830688';
const steps=[...f.querySelectorAll('.vr-step')],dots=[...document.querySelectorAll('.vr-dots li')];
const back=f.querySelector('.vr-back'),next=f.querySelector('.vr-next'),send=f.querySelector('.vr-send'),err=f.querySelector('.vr-err');
let cur=1,addr=null;
const v=n=>{const el=f.elements[n];if(!el)return'';if(el instanceof RadioNodeList)return el.value||'';return String(el.value||'').trim()};
const ptype=()=>v('ptype');
function oops(t){const tm=f.querySelector('.tel-msg.bad');if(t&&tm&&tm.textContent===t){err.hidden=true;f.elements.phone.focus();return}err.textContent=t;err.hidden=!t}
function sync(){
 const t=ptype();
 f.querySelectorAll('[data-for]').forEach(el=>{el.hidden=!el.dataset.for.split(' ').includes(t)});
 const mop=v('mop');f.querySelector('.vr-mopnote').hidden=!(mop==='no'&&(t==='hdb'||t==='ec'));
 const ft=f.elements.flatType;if(ft)ft.required=t==='hdb';
}
function show(n){
 cur=n;steps.forEach(s=>{s.hidden=+s.dataset.step!==n});
 dots.forEach((d,i)=>{d.classList.toggle('on',i+1===n);d.classList.toggle('done',i+1<n)});
 back.hidden=n===1;next.hidden=n===3;send.hidden=n!==3;oops('');sync();
 const first=steps[n-1].querySelector('input:not([type=radio]):not([hidden]),select');
 if(n>1&&first)first.focus({preventScroll:true});
 f.scrollIntoView({behavior:'smooth',block:'start'});
}
function check(n){
 const t=ptype();
 if(n===1){
  if(!t)return 'Choose what kind of home it is.';
  if(!/^\d{6}$/.test(v('postal')))return 'Please enter a 6-digit postal code.';
  if((t==='hdb'||t==='ec')&&!v('mop'))return 'Let us know if it has met its Minimum Occupation Period.';
  if(t==='condo'&&!v('recent'))return 'Let us know if you bought it in the last 4 years.';
 }
 if(n===2&&t==='hdb'&&!v('flatType'))return 'Please choose your flat type.';
 if(n===3){
  if(!v('name'))return 'Please add your name.';
  {const ph=window.a88Phone(v('phone'));if(!ph.ok)return ph.msg;}
  const em=v('email');if(em&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em))return 'That email address does not look right.';
  if(!f.elements.consent.checked)return 'Please tick the consent box so we can contact you.';
 }
 return '';
}
next.addEventListener('click',()=>{const e=check(cur);if(e){oops(e);return}if(cur===1)lookup();show(cur+1)});
back.addEventListener('click',()=>show(cur-1));
f.addEventListener('change',e=>{sync();if(!err.hidden)oops('');if(e.target.name==='postal')lookup()});
f.addEventListener('input',()=>{if(!err.hidden)oops('')});
f.querySelectorAll('.vr-unit button').forEach(b=>b.addEventListener('click',()=>{
 f.querySelectorAll('.vr-unit button').forEach(x=>x.setAttribute('aria-pressed',x===b));f.elements.sizeUnit.value=b.dataset.u}));

/* Postal code -> block and street, via OneMap (Singapore Land Authority). Falls back to what they type. */
let lastPostal='';
function lookup(){
 const pc=v('postal');if(!/^\d{6}$/.test(pc)||pc===lastPostal)return;lastPostal=pc;addr=null;
 const out=f.querySelector('.vr-addr');out.textContent='';
 fetch('https://www.onemap.gov.sg/api/common/elastic/search?searchVal='+pc+'&returnGeom=N&getAddrDetails=Y&pageNum=1')
  .then(r=>r.ok?r.json():Promise.reject()).then(d=>{
   const r=(d.results||[]).find(x=>x.POSTAL===pc)||(d.results||[])[0];if(!r)return;
   addr={block:(r.BLK_NO||'').toUpperCase(),road:(r.ROAD_NAME||'').toUpperCase(),building:r.BUILDING&&r.BUILDING!=='NIL'?r.BUILDING:''};
   out.textContent=[addr.block&&('Blk '+addr.block),titleCase(addr.road),addr.building&&titleCase(addr.building)].filter(Boolean).join(' · ');
  }).catch(()=>{});
}
const titleCase=s=>s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());

f.addEventListener('submit',e=>{
 e.preventDefault();
 for(const n of [1,2,3]){const m=check(n);if(m){show(n);oops(m);return}}
 if(v('_honey'))return;
 const t=ptype(),T={hdb:'HDB',ec:'EC',condo:'Private condo'}[t];
 const size=v('size')?v('size')+' '+(v('sizeUnit')||'sq ft'):'';
 const fields={
  'Property type':T,'Postal code':v('postal'),'Unit no.':v('unit'),
  'Address (OneMap)':addr?[addr.block&&'Blk '+addr.block,addr.road,addr.building].filter(Boolean).join(', '):'',
  'MOP met':t==='condo'?'':(v('mop')==='yes'?'Yes':'Not yet'),
  'Bought in last 4 years (SSD)':t==='condo'?(v('recent')==='yes'?'Yes':'No'):'',
  'Flat type':t==='hdb'?(f.elements.flatType.selectedOptions[0]||{}).text:'','Unit size':size,
  'Last renovation':v('renoYear'),'Renovation amount':v('renoAmt')?'S$'+v('renoAmt'):'',
  'Reason':v('reason'),'Name':v('name'),'Mobile':window.a88Phone(v('phone')).num,'Email':v('email'),
  'Form':'Valuation report','Page':location.pathname
 };
 Object.keys(fields).forEach(k=>{if(!fields[k])delete fields[k]});
 send.disabled=true;send.textContent='Sending...';
 const done=ok=>{
  f.hidden=true;document.querySelector('.vr-dots').hidden=true;
  const th=document.getElementById('vr-thanks');th.hidden=false;
  th.querySelector('[data-name]').textContent=v('name').split(' ')[0];
  const msg='Hi Avenue 88! I just asked for a valuation report.\n'+Object.entries(fields).filter(([k])=>!['Form','Page'].includes(k)).map(([k,x])=>k+': '+x).join('\n');
  th.querySelector('.vr-wa').href='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);
  th.querySelector('.vr-fail').hidden=ok;
  th.scrollIntoView({behavior:'smooth',block:'start'});
  if(t==='hdb')nearby(v('flatType'));
 };
 fetch(MAIL,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
  body:JSON.stringify(Object.assign({_subject:'Valuation report request: '+T+' '+v('postal'),_template:'table',_captcha:'false'},fields))})
  .then(r=>done(r.ok)).catch(()=>done(false));
});

/* ---- Recent HDB resale prices near the block (data/hdb-resale, updated weekly) ---- */
const ABBR=[['AVENUE','AVE'],['STREET','ST'],['ROAD','RD'],['DRIVE','DR'],['CRESCENT','CRES'],['CENTRAL','CTRL'],['NORTH','NTH'],['SOUTH','STH'],
 ['LORONG','LOR'],['JALAN','JLN'],['BUKIT','BT'],['UPPER','UPP'],['TANJONG','TG'],['KAMPONG','KG'],['PLACE','PL'],['CLOSE','CL'],['TERRACE','TER'],
 ['HEIGHTS','HTS'],['MARKET','MKT'],['GARDENS','GDNS'],['PARK','PK'],['COMMONWEALTH','C\'WEALTH'],['SAINT','ST.'],['MOUNT','MT']];
const norm=s=>{let x=' '+s.toUpperCase().replace(/\s+/g,' ').trim()+' ';ABBR.forEach(([a,b])=>{x=x.split(' '+a+' ').join(' '+b+' ')});return x.trim()};
const money=n=>'S$'+Math.round(n).toLocaleString('en-SG');
const pct=(a,p)=>{const s=[...a].sort((x,y)=>x-y),i=(s.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo)};
const TYPE={'2R':'2-room','3R':'3-room','4R':'4-room','5R':'5-room','EX':'Executive','MG':'Multi-generation','1R':'1-room'};
function nearby(type){
 const box=document.getElementById('vr-near');if(!addr||!addr.road||!type)return;
 fetch('data/hdb-resale/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject()).then(ix=>{
  const want=norm(addr.road);let street=Object.keys(ix.streets).find(s=>norm(s)===want);
  if(!street){const w=want.split(' ');let best=0;Object.keys(ix.streets).forEach(s=>{const k=norm(s).split(' ');const sc=k.filter(x=>w.includes(x)).length/Math.max(k.length,w.length);if(sc>best&&sc>=.75){best=sc;street=s}})}
  if(!street)return;
  return fetch('data/hdb-resale/'+ix.streets[street][0]+'.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>render(d,ix,street,type,box));
 }).catch(()=>{});
}
function render(d,ix,street,type,box){
 const si=d.streets.indexOf(street),cut=(()=>{const [y,m]=ix.to.split('-').map(Number),t=y*12+m-1-11;return Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0')})();
 const same=d.rows.filter(r=>r[3]===type);
 const pick=[['in your block',r=>r[2]===si&&r[1]===addr.block],['on '+titleCase(street),r=>r[2]===si],['in '+titleCase(d.town),()=>true]];
 let label='',rows=[];
 for(const [l,fn] of pick){const a=same.filter(r=>fn(r)&&r[0]>=cut);if(a.length>=5){label=l;rows=a;break}}
 if(!rows.length)return;
 const prices=rows.map(r=>r[7]),psf=rows.map(r=>r[7]/(r[5]*10.7639));
 box.querySelector('[data-title]').textContent=TYPE[type]+' flats sold '+label+', last 12 months';
 box.querySelector('[data-count]').textContent=rows.length;
 box.querySelector('[data-range]').textContent=money(pct(prices,.25))+' – '+money(pct(prices,.75));
 box.querySelector('[data-median]').textContent=money(pct(prices,.5));
 box.querySelector('[data-psf]').textContent=money(pct(psf,.5))+' psf';
 box.querySelector('tbody').innerHTML=rows.slice(0,8).map(r=>{const [y,m]=r[0].split('-');
  return '<tr><td>'+new Date(+y,+m-1).toLocaleDateString('en-SG',{month:'short',year:'numeric'})+'</td><td>'+r[1]+'</td><td>'+r[4]+'</td><td>'+Math.round(r[5])+' sqm</td><td>'+r[6]+'</td><td>'+money(r[7])+'</td></tr>'}).join('');
 box.querySelector('[data-src]').textContent='Source: '+ix.source+', registered '+ix.from+' to '+ix.to+'. Updated '+ix.updated+'.';
 box.hidden=false;
}
sync();
})();
