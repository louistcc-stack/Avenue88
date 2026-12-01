(function(){
 const opt={cache:'no-cache'};
 function json(url){return fetch(url,opt).then(function(r){if(!r.ok)throw 0;return r.json()})}
 function text(el,value){if(el){el.textContent=value;el.a88Final=value}}
 function fmt(n){return Number(n).toLocaleString('en-SG')}
 json('data/stats.json').then(function(d){
  const team=d.team||{};
  const n=typeof team.since_2017==='number'?team.since_2017:team.total;
  if(typeof n==='number')text(document.getElementById('stat-tx'),fmt(Math.floor(n/100)*100)+'+');
 }).catch(function(){});
 json('data/google.json').then(function(g){
  const b=document.getElementById('stat-google');
  const label=document.getElementById('stat-google-label');
  const link=document.getElementById('stat-google-link');
  if(b&&typeof g.rating==='number'){b.innerHTML=g.rating.toFixed(1)+'<i>★</i>';b.a88Final=g.rating.toFixed(1)}
  if(label)label.textContent='Positive reviews from our clients';
  if(link&&g.url)link.href=g.url;
 }).catch(function(){});
 json('data/podcasts.json').then(function(d){
  const shows={};
  (d.shows||[]).forEach(function(s){shows[s.id]=s.name});
  const eps=(d.episodes||[]).slice().sort(function(a,b){return (b.date||'').localeCompare(a.date||'')});
  const row=document.getElementById('watch-row');
  if(!row)return;
  row.replaceChildren();
  eps.slice(0,6).forEach(function(e){
   if(!/^[A-Za-z0-9_-]{6,20}$/.test(e.id||''))return;
   const a=document.createElement('a');
   a.className='ep';
   a.href='https://www.youtube.com/watch?v='+e.id;
   a.target='_blank';
   a.rel='noopener';
   const th=document.createElement('div');
   th.className='th';
   const img=document.createElement('img');
   img.loading='lazy';
   img.alt='';
   img.src=e.thumbnail||('https://i.ytimg.com/vi/'+e.id+'/hqdefault.jpg');
   const play=document.createElement('span');
   play.className='play';
   play.textContent='▶';
   th.append(img,play);
   const small=document.createElement('small');
   small.textContent=shows[e.show]||'';
   const h4=document.createElement('h4');
   h4.textContent=e.title||'';
   a.append(th,small,h4);
   row.append(a);
  });
 }).catch(function(){});
 function igShort(url){const m=String(url||'').match(/\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/);return m?m[1]:''}
 function igHref(url){try{const u=new URL(url);if(u.protocol==='https:'&&(u.hostname==='www.instagram.com'||u.hostname==='instagram.com'))return u.href}catch(e){}return ''}
 function igMark(type){
  if(type==='reel')return '<span class="ig-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 7.5v9l8-4.5-8-4.5z"/></svg></span>';
  if(type==='carousel')return '<span class="ig-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="7" y="7" width="12" height="12" rx="1.5"/><path d="M5 15V5.5A1.5 1.5 0 0 1 6.5 4H16"/></svg></span>';
  return '';
 }
 let igScript;
 function loadEmbed(){
  if(window.instgrm){window.instgrm.Embeds.process();return}
  if(igScript)return;
  igScript=document.createElement('script');
  igScript.src='https://www.instagram.com/embed.js';
  igScript.async=true;
  document.body.append(igScript);
 }
 function igEmbed(post,href){
  const wrap=document.createElement('div');
  wrap.className='ig-embed';
  const quote=document.createElement('blockquote');
  quote.className='instagram-media';
  quote.dataset.instgrmPermalink=href;
  quote.dataset.instgrmVersion='14';
  const link=document.createElement('a');
  link.href=href;
  link.textContent=(post.caption||'').trim()||'View on Instagram';
  quote.append(link);
  wrap.append(quote);
  return wrap;
 }
 json('data/instagram.json').then(function(d){
  const list=Array.isArray(d)?d:(d&&d.posts)||[];
  const sec=document.getElementById('instagram');
  const row=document.getElementById('ig-row');
  if(!sec||!row||!list.length)return;
  row.replaceChildren();
  let embeds=0;
  list.slice(0,9).forEach(function(post){
   const href=igHref(post.url);
   const code=igShort(href);
   if(!href||!code)return;
   const local='assets/instagram/'+code+'.jpg';
   if(post.image===local){
    const a=document.createElement('a');
    a.className='igc';
    a.href=href;
    a.target='_blank';
    a.rel='noopener';
    const img=document.createElement('img');
    img.alt='';
    img.src=local;
    img.addEventListener('error',function(){
     const embed=igEmbed(post,href);
     a.replaceWith(embed);
     embeds++;
     loadEmbed();
    });
    a.append(img);
    a.insertAdjacentHTML('beforeend', igMark(post.type)+'<span class="ig-cap"><small>'+(post.type||'Instagram')+'</small><h4></h4></span>');
    a.querySelector('h4').textContent=(post.caption||'').trim()||'View on Instagram';
    row.append(a);
   }else{
    row.append(igEmbed(post,href));
    embeds++;
   }
  });
  if(row.children.length)sec.hidden=false;
  if(embeds)loadEmbed();
 }).catch(function(){});
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 const trackHost=document.getElementById('track-row');
 if(trackHost&&Array.isArray(window.A88_TRACK)){
  trackHost.innerHTML=window.A88_TRACK.map(function(card){
   const photo=card.photo?'<img src="'+esc(card.photo)+'" alt="'+esc(card.project)+'" loading="lazy" style="object-position:'+esc(card.focus||'50% 50%')+'">':'<div class="tr-ph" aria-hidden="true"></div>';
   const sample=card.sample?'<span class="tr-sample">Sample, photo coming</span>':'';
   return '<article class="tr-card">'
    +'<div class="tr-photo">'+photo+sample+'<div class="tr-shade"></div>'
    +'<div class="tr-head"><p class="tr-sold">Sold</p><p class="tr-badge">'+esc(card.soldLine)+'</p></div>'
    +'<div class="tr-copy"><h3>'+esc(card.project)+'</h3>'
    +(card.details?'<p class="tr-place">'+esc(card.details)+'</p>':'')
    +(card.highlight?'<p class="tr-hl">'+esc(card.highlight)+'</p>':'')
    +'</div></div></article>';
  }).join('');
 }
 const revTrack=document.getElementById('rev-track');
 json('data/reviews.json').then(function(d){
  const list=(d&&d.reviews)||[];
  if(!revTrack)return;
  if(!list.length){
   revTrack.innerHTML='<article class="rev-card"><p>We only show reviews already on file. Read them on Google.</p><a href="https://www.google.com/maps/place/Avenue+88/@1.3497916,103.8492158,17z" target="_blank" rel="noopener">Open our Google reviews</a></article>';
   return;
  }
  const G='<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.7 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>';
  revTrack.innerHTML=list.map(function(r){
   const isG=/^https:\/\/(www\.)?(google\.[a-z.]+|maps\.app\.goo\.gl|g\.co)\//.test(r.url||'');
   const name=r.who||'A client';
   const n=typeof r.rating==='number'?Math.max(0,Math.min(5,Math.round(r.rating))):0;
   const stars=n?'<p class="rev-stars" aria-label="'+n+' out of 5 stars">'+'★'.repeat(n)+'</p>':'';
   const src=isG?'<a class="rev-src" href="'+esc(r.url)+'" target="_blank" rel="noopener">'+G+'<span><small>Posted on</small>Google</span></a>'
     :'<p class="rev-src plain"><span><small>Posted on</small>'+esc((r.source||'').replace(/^Published on (the )?/i,'')||'Avenue 88')+'</span></p>';
   return '<article class="rev-card g">'
    +'<header><span class="rev-av" aria-hidden="true">'+esc(name.trim().charAt(0).toUpperCase())+'</span><span><b>'+esc(name)+'</b>'+(r.date?'<small>'+esc(r.date)+'</small>':'')+'</span></header>'
    +stars+'<p class="rev-text">'+esc(r.text)+'</p>'
    +(isG?'<a class="rev-more" href="'+esc(r.url)+'" target="_blank" rel="noopener">Read more</a>':'')
    +src+'</article>';
  }).join('');
  const prev=document.getElementById('rev-prev'),next=document.getElementById('rev-next');
  function step(dir){revTrack.scrollBy({left:dir*(revTrack.clientWidth*0.86),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
  if(prev)prev.addEventListener('click',function(){step(-1)});
  if(next)next.addEventListener('click',function(){step(1)});
 }).catch(function(){});
})();
