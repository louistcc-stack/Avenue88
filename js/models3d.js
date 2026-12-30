/* New Launches: the 3D project cards (data from 3d/projects.json, synced weekly from Navis). */
(()=>{
const grid=document.getElementById('m3-grid');if(!grid)return;
const REG={CCR:'Core Central Region',RCR:'Rest of Central Region',OCR:'Outside Central Region',EC:'Executive condominium'};
const st={q:'',region:''};let all=[];
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function draw(){
 const q=st.q.trim().toLowerCase();let n=0;grid.textContent='';
 all.forEach(p=>{
  const hay=[p.name,p.area,'district '+p.district,'d'+p.district,p.region,REG[p.region]||''].join(' ').toLowerCase();
  if((q&&!hay.includes(q))||(st.region&&p.region!==st.region))return;n++;
  const L=window.a88AgentLink||(u=>u),slug=p.link.replace(/\/$/,'').split('/').pop();const li=el('li'),a=el('a','m3-card');a.href=L(p.link);
  const shot=el('div','m3-shot');if(p.image){const img=el('img');img.src=p.image;img.alt='';img.loading='lazy';shot.append(img)}else shot.textContent=p.name;a.append(shot);
  const b=el('div','m3-body'),tags=el('div','m3-tags');tags.append(el('span',null,p.region),el('span',null,'District '+p.district));if(p.status)tags.append(el('span','st'+(/now/i.test(p.status)?' now':''),p.status));
  b.append(tags,el('h3',null,p.name),el('p',null,[p.area,p.units?Number(p.units).toLocaleString('en-SG')+' homes':'',p.tenure].filter(Boolean).join(' · ')),el('p','m3-tools',p.tools||''),el('span','m3-go','Open the 3D model →'));
  a.append(b);const fx=el('a','m3-facts','Project facts');fx.href=L('project-'+slug+'.html');li.append(a,fx);grid.append(li);
 });
 document.getElementById('m3-none').hidden=n>0;
 document.getElementById('m3-count').textContent=n+(n===1?' project':' projects')+(n<all.length?' of '+all.length:'');
}
function chips(){
 const box=document.getElementById('m3-chips'),have={};all.forEach(p=>{have[p.region]=1});
 [''].concat(['CCR','RCR','OCR','EC'].filter(r=>have[r])).forEach(r=>{
  const b=el('button','m3-chip',r||'All');b.type='button';b.setAttribute('aria-pressed',String(r===st.region));if(r)b.title=REG[r];
  b.addEventListener('click',()=>{st.region=r;[...box.children].forEach(c=>c.setAttribute('aria-pressed',String(c===b)));draw()});
  box.append(b);
 });
}
document.getElementById('m3-q').addEventListener('input',e=>{st.q=e.target.value;draw()});
fetch('3d/projects.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{all=d.slice().sort((a,b)=>a.name.localeCompare(b.name));chips();draw()})
 .catch(()=>{document.getElementById('m3-count').textContent='The 3D projects could not be loaded. Please refresh.'});
})();
