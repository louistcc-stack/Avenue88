/* Avenue 88 agents for the 3D models and project pages.
   A link ending in ?agent=<id> (e.g. ?agent=jackie) sends that visitor's enquiries to that agent and
   remembers them for 30 days. With no agent, enquiries go to the team line.
   To give an agent their own WhatsApp, fill in their whatsapp below (e.g. "+65 9123 4567").
   This file is ours: the weekly Navis sync never changes it. */
(function(){
 var TEAM_WA = "+65 8083 0688";
 var BASE = {brand: "Avenue 88 Property", agency: "Huttons Asia Pte Ltd", agencyLicence: "L3008899K"};
 var ROSTER = {
  louis:   {name: "Louis Tay",   cea: "R000567G", whatsapp: "+65 8166 8767"},
  jackie:  {name: "Jackie Mang", cea: "R008878E", whatsapp: "+65 9733 6584"},
  benny:   {name: "Benny Poh",   cea: "R008885H", whatsapp: "+65 9835 8724"},
  chantel: {name: "Chantel Teo", cea: "R013641J", whatsapp: "+65 9656 6824"},
  phoebe:  {name: "Phoebe Goh",  cea: "R051932H", whatsapp: "+65 8318 0714"},
  brent:   {name: "Brent Wang",  cea: "R057382I", whatsapp: "+65 9222 0822"},
  jason:   {name: "Jason Ang",   cea: "R008889J", whatsapp: "+65 9688 0751"}
 };
 var DEFAULT = "louis", KEY = "a88-agent", DAYS = 30, id = null;
 try{
  var q = new URLSearchParams(location.search), p = (q.get("agent") || q.get("a") || "").toLowerCase();
  if(ROSTER[p]){ id = p; localStorage.setItem(KEY, JSON.stringify({id: p, t: Date.now()})); }
  else { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if(s && ROSTER[s.id] && Date.now() - s.t < DAYS * 864e5) id = s.id; }
 }catch(e){}
 var a = ROSTER[id || DEFAULT];
 window.A88_ROSTER = ROSTER;
 window.A88_AGENT_ID = id;                      /* null = no agent link used */
 window.AGENT = {name: a.name, cea: a.cea, brand: BASE.brand, agency: BASE.agency, agencyLicence: BASE.agencyLicence,
  whatsapp: (id && a.whatsapp) || TEAM_WA};   /* no agent link: always the team line */
 /* keep the agent on links to other project pages */
 window.a88AgentLink = function(url){ if(!id) return url; return url + (url.indexOf("?") < 0 ? "?" : "&") + "agent=" + id; };
 /* tell the team which agent's link brought an enquiry (3D model buttons) */
 var MAIL = "https://formsubmit.co/ajax/avenue88property@gmail.com", sent = {};
 document.addEventListener("click", function(e){
  var t = e.target.closest && e.target.closest("#cta-a,#cta-b,#ag-wa,#pa-open,[data-lead]"); if(!t) return;
  var g = function(i){ var x = document.getElementById(i); return x ? x.textContent.trim() : ""; };
  var project = g("pname") || t.getAttribute("data-project") || (document.querySelector("h1") || {}).textContent || "", unit = g("card-title");
  var what = t.getAttribute("data-lead") || t.textContent.trim(), k = what + "|" + project + "|" + unit; if(sent[k]) return; sent[k] = 1;
  var body = {_subject: "Website lead: " + project + (unit ? " " + unit : "") + " (" + (id ? ROSTER[id].name + "'s link" : "no agent link") + ")",
   _template: "table", _captcha: "false", "Agent link": id ? ROSTER[id].name : "None (team line)", "Sent to WhatsApp": window.AGENT.whatsapp,
   "Project": project, "Unit": unit, "Button": what, "Page": location.pathname + location.search};
  try{ fetch(MAIL, {method: "POST", keepalive: true, headers: {"Content-Type": "application/json", Accept: "application/json"}, body: JSON.stringify(body)}).catch(function(){}); }catch(err){}
 }, true);
})();
