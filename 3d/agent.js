/* Avenue 88 agents for the 3D models and project pages.
   A link ending in ?agent=<id> (e.g. ?agent=jackie) makes that visitor's WhatsApp taps go to that agent,
   and is remembered for 30 days. Agents' own numbers are NOT in this file: they are kept in the
   Avenue 88 admin (Supabase), and the WA service below looks them up and opens WhatsApp.
   With no agent link, taps go straight to the team line. The weekly Navis sync never changes this file. */
(function(){
 var TEAM_WA = "+65 8083 0688";
 var WA_SERVICE = "https://atrzoroghjelsdcpsmos.supabase.co/functions/v1/wa";
 var BASE = {brand: "Avenue 88 Property", agency: "Huttons Asia Pte Ltd", agencyLicence: "L3008899K"};
 /* names and CEA numbers shown to clients (public information) */
 var ROSTER = {
  louis:   {name: "Louis Tay",   cea: "R000567G"},
  jackie:  {name: "Jackie Mang", cea: "R008878E"},
  benny:   {name: "Benny Poh",   cea: "R008885H"},
  chantel: {name: "Chantel Teo", cea: "R013641J"},
  phoebe:  {name: "Phoebe Goh",  cea: "R051932H"},
  brent:   {name: "Brent Wang",  cea: "R057382I"},
  jason:   {name: "Jason Ang",   cea: "R008889J"}
 };
 var DEFAULT = "louis", KEY = "a88-agent", DAYS = 30, id = null;
 try{
  var q = new URLSearchParams(location.search), p = (q.get("agent") || q.get("a") || "").toLowerCase();
  if(/^[a-z0-9-]{2,20}$/.test(p)){ id = p; localStorage.setItem(KEY, JSON.stringify({id: p, t: Date.now()})); }
  else { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if(s && /^[a-z0-9-]{2,20}$/.test(s.id) && Date.now() - s.t < DAYS * 864e5) id = s.id; }
 }catch(e){}
 var a = ROSTER[id] || ROSTER[DEFAULT], known = !!ROSTER[id];
 window.A88_ROSTER = ROSTER;
 window.A88_AGENT_ID = id;                      /* null = no agent link used */
 window.AGENT = {name: id && !known ? "Avenue 88 team" : a.name, cea: a.cea, brand: BASE.brand, agency: BASE.agency,
  agencyLicence: BASE.agencyLicence, whatsapp: TEAM_WA};
 window.a88AgentLink = function(url){ if(!id) return url; return url + (url.indexOf("?") < 0 ? "?" : "&") + "agent=" + id; };

 var MAIL = "https://formsubmit.co/ajax/avenue88property@gmail.com", sent = {};
 function info(t){
  var g = function(i){ var x = document.getElementById(i); return x ? x.textContent.trim() : ""; };
  return {project: g("pname") || t.getAttribute("data-project") || ((document.querySelector("h1") || {}).textContent || "").trim(),
   unit: g("card-title"), btn: t.getAttribute("data-lead") || t.textContent.trim(), page: location.pathname + location.search};
 }
 /* every WhatsApp link: with an agent link, send it through the WA service; without, tell the team by email */
 document.addEventListener("click", function(e){
  var t = e.target.closest && e.target.closest('a[href^="https://wa.me/"]'); if(!t) return;
  var i = info(t);
  if(id){
   var text = ""; try{ text = new URL(t.href).searchParams.get("text") || ""; }catch(err){}
   t.href = WA_SERVICE + "?agent=" + encodeURIComponent(id) + "&text=" + encodeURIComponent(text)
    + "&project=" + encodeURIComponent(i.project) + "&unit=" + encodeURIComponent(i.unit)
    + "&btn=" + encodeURIComponent(i.btn) + "&page=" + encodeURIComponent(i.page);
   return;                                     /* the service emails the team */
  }
  var k = i.btn + "|" + i.project + "|" + i.unit; if(sent[k]) return; sent[k] = 1;
  var body = {_subject: "Website lead: " + i.project + (i.unit ? " " + i.unit : "") + " (no agent link)", _template: "table", _captcha: "false",
   "Agent link": "None (team line)", "Project": i.project, "Unit": i.unit, "Button": i.btn, "Page": i.page};
  try{ fetch(MAIL, {method: "POST", keepalive: true, headers: {"Content-Type": "application/json", Accept: "application/json"}, body: JSON.stringify(body)}).catch(function(){}); }catch(err){}
 }, true);
})();
