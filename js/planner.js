/* Upgrade date planner: lays out the HDB sale and the next purchase on one timeline,
   in the order that avoids paying ABSD by mistake. Dates marked "est." are typical, not promised. */
(()=>{
const box=document.getElementById('planner');if(!box)return;
const out=document.getElementById('plan-out'),sum=document.getElementById('plan-sum');
const $=n=>box.querySelector('[name="'+n+'"]');
const val=n=>{const r=box.querySelector('[name="'+n+'"]:checked');return r?r.value:($(n)?$(n).value:'')};
const day=864e5;
const add=(d,n)=>new Date(d.getTime()+n*day);
const addM=(d,n)=>{const x=new Date(d);const t=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);x.setDate(Math.min(t,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));return x};
const fmt=d=>d.toLocaleDateString('en-SG',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const parseD=s=>{if(!s)return null;const [y,m,dd]=s.split('-').map(Number);return new Date(y,m-1,dd||1)};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=new Date();today.setHours(0,0,0,0);

/* sensible defaults */
$('hdbOtp').value=iso(add(today,30));$('condoEx').value=iso(add(today,30));
$('booking').value=iso(add(today,14));
const top=addM(today,40);$('top').value=top.getFullYear()+'-'+String(top.getMonth()+1).padStart(2,'0');

function sync(){
 const next=val('next'),route=val('route');
 box.querySelectorAll('[data-show]').forEach(el=>{
  el.hidden=!el.dataset.show.split(' ').some(k=>k===next||k===next+':'+route)});
 render();
}
function hdbSale(D,ext,lbl){ /* returns milestones for selling the HDB from option date D */
 const ex=add(D,21),sub=add(ex,7),acc=add(sub,14),done=add(acc,56);
 const L=[
  {d:add(D,-7),k:'sell',t:'Register your Intent to Sell',n:'On the HDB Flat Portal, at least 7 days before you grant the option. Start marketing around now.',by:true},
  {d:D,k:'sell',t:'Grant the Option to Purchase to your buyer',n:'Option fee up to $1,000.'},
  {d:ex,k:'deadline',t:"Your buyer's last day to exercise the option (4pm)",n:'21 days after the option date.'+(lbl||'')},
  {d:sub,k:'sell',t:'Resale application submitted to HDB',n:'Within the time you both agreed in the option.',est:true},
  {d:acc,k:'sell',t:'HDB accepts the resale application',n:'Usually a few weeks after submission.',est:true},
  {d:done,k:'sell',t:'Your HDB sale completes',n:'About 8 weeks after HDB accepts the application. Sale proceeds and CPF refund come through.',est:true}];
 if(ext>0)L.push({d:addM(done,ext),k:'sell',t:'Hand over the flat (extension of stay ends)',n:'Up to 3 months after completion, if your buyer agrees and your next home is already completed.',est:true});
 return {L,ex,done};
}
function render(){
 const next=val('next'),route=val('route'),ext=+val('ext')||0;let L=[],S=[];
 if(next==='resale'&&route==='sell'){
  const D=parseD($('hdbOtp').value);if(!D)return;
  const h=hdbSale(D,ext,' Exercise your condo option only after this happens.');L=h.L;
  const C=add(D,8),cEx=add(h.ex,1),cDone=add(cEx,70);
  L.push({d:C,k:'buy',t:'Get the Option to Purchase on your condo',n:'Ask for an option dated on or after this day, so its usual 14-day window ends after your buyer\'s deadline. Option fee is usually 1%.',by:false});
  L.push({d:cEx,k:'buy',t:'Exercise the condo option, after your buyer has exercised',n:'Your flat now counts as sold, so the condo is your first property: no ABSD for Singapore Citizens. Usually a further 4% is paid now.'});
  L.push({d:add(cEx,14),k:'money',t:"Buyer's Stamp Duty due",n:'Within 14 days of exercising the option.'});
  L.push({d:cDone,k:'buy',t:'Condo purchase completes',n:'Usually 8 to 12 weeks after you exercise. If this comes before your HDB money arrives, a short bridging loan covers the gap.',est:true});
  S=['ABSD: $0 if you keep this order',ext>0?'One move: you stay '+ext+' month'+(ext>1?'s':'')+' after the sale':'Tip: ask your buyer for an extension of stay so you move only once'];
 }
 else if(next==='resale'&&route==='buy'){
  const P=parseD($('condoEx').value);if(!P)return;const dl=addM(P,6);
  L=[{d:P,k:'buy',t:'Exercise the condo option while you still own your flat',n:'The condo is your second property. If your HDB loan is still outstanding, the bank can lend at most 45%, with at least 25% in cash.'},
   {d:add(P,14),k:'money',t:'Stamp duties due, including 20% ABSD',n:'Paid upfront. A married couple with at least one Singapore Citizen, buying in both names, can get it refunded if the flat is sold in time.'},
   {d:addM(P,-0),k:'sell',t:'Start marketing your flat now',n:'Six months is short. Register your Intent to Sell straight away.'},
   {d:add(dl,-21-7),k:'sell',t:'Latest day to register your Intent to Sell',n:'7 days before you can grant an option.',by:true},
   {d:add(dl,-21),k:'sell',t:'Latest day to grant the option on your flat',n:'Your buyer then has 21 days to exercise.',by:true},
   {d:dl,k:'deadline',t:'Deadline: your flat must be sold (buyer exercises the option)',n:'6 months after you bought the condo. IRAS does not extend this.'},
   {d:addM(dl,6),k:'money',t:'Latest day to claim the ABSD refund',n:'Within 6 months after your flat is sold.'}];
  S=['ABSD: 20% upfront, refundable if the flat sells by '+fmt(dl),'Bank loan limit drops to 45% while the HDB loan is outstanding'];
 }
 else if(next==='launch'){
  const B=parseD($('booking').value),T=parseD($('top').value);if(!B||!T)return;const dl=addM(T,6);
  L=[{d:B,k:'buy',t:'Book the unit: 5% booking fee',n:'Cash only.'},
   {d:add(B,49),k:'money',t:'Stamp duties due, including 20% ABSD',n:'Within 14 days of signing the Sale and Purchase Agreement. ABSD is refundable for married couples who sell the flat in time.',est:true},
   {d:add(B,56),k:'money',t:'15% downpayment at the Sale and Purchase Agreement',n:'Cash and/or CPF, within about 8 weeks of booking.'},
   {d:addM(B,9),k:'money',t:'Progressive payments start (foundation stage)',n:'Your bank loan starts drawing down; instalments rise at each construction stage. You keep living in your flat.',est:true},
   {d:addM(T,-3),k:'sell',t:'Register your Intent to Sell and start marketing',n:'Starting before TOP gives you time to sell well within the 6 months.'},
   {d:T,k:'buy',t:'TOP: collect your keys (25% payment)',n:'The 6-month clock to sell your flat starts at TOP or CSC, whichever is earlier.',est:true},
   {d:add(dl,-21),k:'sell',t:'Latest day to grant the option on your flat',n:'Your buyer then has 21 days to exercise.',by:true},
   {d:dl,k:'deadline',t:'Deadline: your flat must be sold (buyer exercises the option)',n:'6 months after TOP. IRAS does not extend this.'},
   {d:addM(dl,6),k:'money',t:'Latest day to claim the ABSD refund',n:'Within 6 months after your flat is sold.'}];
  S=['ABSD: 20% upfront, refundable if the flat sells by '+fmt(dl),'You stay in your flat while the condo is built'];
 }
 else if(next==='ec'){
  const B=parseD($('booking').value),K=parseD($('top').value);if(!B||!K)return;const dl=addM(K,6);
  L=[{d:B,k:'buy',t:'Book the EC unit',n:'For EC sites sold from 8 May 2026, payments follow the normal progressive schedule; there is no deferred payment. First-timers get priority on 90% of units for two years, so check how many units are open to upgraders.'},
   {d:addM(K,-3),k:'sell',t:'Register your Intent to Sell and start marketing',n:'Plan the sale so it completes in time.'},
   {d:K,k:'buy',t:'Collect your EC keys',n:'The 6-month clock to dispose of your flat starts here.',est:true},
   {d:add(dl,-21-7-14-56),k:'sell',t:'Latest day to grant the option on your flat',n:'Leaves time for the buyer to exercise, HDB to accept and the 8-week completion.',by:true,est:true},
   {d:dl,k:'deadline',t:'Deadline: your HDB sale must legally complete',n:'Within 6 months of collecting your EC keys (HDB rule). A resale levy may also apply to second-timers.'}];
  S=['HDB sale must complete within 6 months of EC key collection','Ask us about stamp duty and the resale levy for your case'];
 }
 else if(next==='hdb'){
  const D=parseD($('hdbOtp').value);if(!D)return;const h=hdbSale(D,0);h.L=h.L.filter(m=>!/sale completes/.test(m.t));
  L=[{d:add(D,-30),k:'buy',t:'Apply for your HDB Flat Eligibility (HFE) letter',n:'You need it before a seller can grant you an option on the next flat. It can take a few weeks.',by:true}].concat(h.L);
  L.push({d:add(D,3),k:'buy',t:'Get the option on your next flat',n:'Line it up with your own sale so both can be submitted together.',est:true});
  L.push({d:h.done,k:'buy',t:'Both sale and purchase complete on the same day',n:'Under the Enhanced Contra Facility, your sale proceeds and CPF refund go straight into the next flat.',est:true});
  S=['Sale and purchase complete together (Enhanced Contra Facility)','One move, no bridging needed'];
 }
 L.sort((a,b)=>a.d-b.d);
 sum.innerHTML=S.map(s=>'<li>'+s+'</li>').join('');
 out.innerHTML=L.map(m=>'<li class="pl-'+m.k+(m.d<today?' pl-past':'')+'"><time>'+(m.by?'By ':'')+fmt(m.d)+(m.est?'<small>est.</small>':'')+'</time><div><b>'+m.t+'</b><p>'+m.n+'</p></div></li>').join('');
}
box.addEventListener('change',sync);box.addEventListener('input',render);
sync();
})();
