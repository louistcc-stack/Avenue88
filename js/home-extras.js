/* Homepage extras: key figures count up, live upgrade calculator, Octa demo reveal. */
(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen=(el,fn,threshold=.35)=>{
 if(!el)return;
 if(!('IntersectionObserver' in window)){fn();return}
 const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();fn()}},{threshold});
 io.observe(el);
};

/* 1. Key figures run up from zero when they come into view */
function countUp(b){
 const node=[...b.childNodes].find(n=>n.nodeType===3&&/\d/.test(n.nodeValue));
 if(!node)return;
 const m=node.nodeValue.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
 if(!m)return;
 const [,pre,num,post]=m;
 const target=parseFloat(num.replace(/,/g,'')),dec=(num.split('.')[1]||'').length,dur=1800,t0=performance.now();
 const fmt=v=>pre+v.toLocaleString('en-SG',{minimumFractionDigits:dec,maximumFractionDigits:dec})+post;
 (function tick(t){
  const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,4);
  node.nodeValue=fmt(target*e);
  if(p<1)requestAnimationFrame(tick);
  else node.nodeValue=b.a88Final||fmt(target); /* data that arrived mid-count wins */
 })(t0);
}
const nums=document.querySelector('.nums');
if(nums&&!RM){
 const bs=[...nums.querySelectorAll('b')];
 seen(nums,()=>bs.forEach(countUp));
}

/* 2. Live "Can I upgrade?" figure */
const form=document.getElementById('mini-calc');
if(form){
 const out=document.getElementById('mini-fig'),box=form.querySelector('.mini-out'),go=document.getElementById('mini-go');
 const val=n=>{const v=parseInt(String(n.value).replace(/[^\d]/g,''),10);return isFinite(v)?v:0};
 const money=v=>(v<0?'−':'')+'S$ '+Math.abs(Math.round(v)).toLocaleString('en-SG');
 form.addEventListener('input',e=>{
  const inp=e.target;
  if(inp.tagName==='INPUT'){
   const digits=inp.value.replace(/[^\d]/g,'').slice(0,9);
   inp.value=digits?Number(digits).toLocaleString('en-SG'):'';
  }
  const sale=val(form.sale),loan=val(form.loan),cash=val(form.savings);
  const live=sale>0;
  box.classList.toggle('live',live);
  out.textContent=live?money(sale-loan+cash):'S$ —';
  const q=new URLSearchParams();
  if(sale)q.set('sale',sale);if(loan)q.set('loan',loan);if(cash)q.set('savings',cash);
  go.href='hdb-upgrading.html'+(q.toString()?'?'+q:'')+'#calculator';
 });
 form.addEventListener('submit',e=>e.preventDefault());
}

/* 3. Octa demo shape grows in when seen */
const demo=document.querySelector('.octa-demo');
if(demo)RM?demo.classList.add('in'):seen(demo,()=>demo.classList.add('in'),.5);
})();

/* 4. Octa demo: the shape and score move between sample launches */
(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const demo=document.querySelector('.octa-demo');if(!demo||RM)return;
const shape=demo.querySelector('.oc-shape'),num=demo.querySelector('.octa-total b');if(!shape||!num)return;
const SETS=[[86,76,82,70,78,64,90,78],[80,94,72,90,98,76,80,82],[60,72,80,58,76,70,82,70],[92,86,94,80,90,88,84,90]];
const pt=(i,v)=>{const a=-Math.PI/2+i*Math.PI/4,r=78*v/100;return (110+r*Math.cos(a)).toFixed(1)+','+(110+r*Math.sin(a)).toFixed(1)};
let cur=SETS[0].slice(),k=0,timer=0,raf=0;
function draw(v){shape.setAttribute('points',v.map((x,i)=>pt(i,x)).join(' '));num.textContent=Math.round(v.reduce((a,b)=>a+b,0)/8)}
function go(){
 k=(k+1)%SETS.length;const from=cur.slice(),to=SETS[k],t0=performance.now(),D=1400;
 (function f(t){const p=Math.min(1,(t-t0)/D),e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;cur=from.map((x,i)=>x+(to[i]-x)*e);draw(cur);if(p<1)raf=requestAnimationFrame(f)})(t0);
}
const io=new IntersectionObserver(es=>{const on=es[0].isIntersecting;clearInterval(timer);if(on)timer=setInterval(()=>{if(!document.hidden)go()},3400)},{threshold:.4});
setTimeout(()=>io.observe(demo),1300); /* after the grow-in */
})();

/* 5. YouTube cards: muted preview on hover, desktop only */
(()=>{
const row=document.getElementById('watch-row');
if(!row||!matchMedia('(hover: hover) and (pointer: fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
let wait=0,live=null;
const stop=()=>{clearTimeout(wait);if(live){live.querySelector('.ep-prev')?.remove();live.classList.remove('previewing');live=null}};
row.addEventListener('mouseover',e=>{
 const card=e.target.closest('a.ep');if(!card||card===live)return;
 stop();
 const id=(card.href.match(/[?&]v=([A-Za-z0-9_-]{6,20})/)||[])[1];if(!id)return;
 wait=setTimeout(()=>{
  const th=card.querySelector('.th');if(!th)return;
  const f=document.createElement('iframe');
  f.className='ep-prev';f.title='';f.tabIndex=-1;f.setAttribute('aria-hidden','true');f.allow='autoplay; encrypted-media';
  f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&modestbranding=1&loop=1&playlist='+id;
  th.append(f);live=card;card.classList.add('previewing');
 },450);
});
row.addEventListener('mouseout',e=>{const card=e.target.closest('a.ep');if(card&&!card.contains(e.relatedTarget)){clearTimeout(wait);if(card===live)stop()}});
})();
