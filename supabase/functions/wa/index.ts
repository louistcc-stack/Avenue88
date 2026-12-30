// Avenue 88 WhatsApp service.
// GET /functions/v1/wa?agent=jackie&text=...&project=...&unit=...&btn=...&page=...
//   Looks up the agent's WhatsApp in the private agents table, records the lead, emails the team,
//   and sends the visitor on to WhatsApp. Unknown or switched-off agents go to the team line.
// GET /functions/v1/wa?ping=1  -> keeps the project awake (used by a GitHub Action twice a week).
import { createClient } from "jsr:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const TEAM = "6580830688";
const MAIL = "https://formsubmit.co/ajax/avenue88property@gmail.com";
const cut = (v: string | null, n: number) => (v ?? "").slice(0, n);

Deno.serve(async (req) => {
  const u = new URL(req.url);
  if (u.searchParams.get("ping")) {
    const { count, error } = await sb.from("agents").select("id", { count: "exact", head: true });
    return Response.json({ ok: !error, agents: count ?? null }, { headers: { "Cache-Control": "no-store" } });
  }
  const id = cut(u.searchParams.get("agent"), 20).toLowerCase();
  const text = cut(u.searchParams.get("text"), 1000);
  const lead = {
    project: cut(u.searchParams.get("project"), 120), unit: cut(u.searchParams.get("unit"), 60),
    button: cut(u.searchParams.get("btn"), 80), page: cut(u.searchParams.get("page"), 300),
  };
  let num = TEAM, name = "";
  if (/^[a-z0-9-]{2,20}$/.test(id)) {
    const { data } = await sb.from("agents").select("name, whatsapp, active").eq("id", id).maybeSingle();
    if (data) {
      name = data.name;
      const d = String(data.whatsapp ?? "").replace(/\D/g, "");
      if (data.active && /^(65)?[89]\d{7}$/.test(d)) num = d.length === 8 ? "65" + d : d;
    }
  }
  const work = (async () => {
    // one record and one email per agent + project + unit + button every 10 minutes
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await sb.from("lead_clicks").select("id", { count: "exact", head: true })
      .eq("agent", id).eq("project", lead.project).eq("unit", lead.unit).eq("button", lead.button).gte("at", since);
    if (count) return;
    await sb.from("lead_clicks").insert({ agent: id, agent_name: name || null, sent_to_team: num === TEAM, ...lead });
    await fetch(MAIL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", Referer: "https://louistcc-stack.github.io/Avenue88/" },
      body: JSON.stringify({
        _subject: `Website lead: ${lead.project}${lead.unit ? " " + lead.unit : ""} (${name || id}'s link)`,
        _template: "table", _captcha: "false",
        "Agent link": name || id, "Went to": num === TEAM ? "Team line (agent off or no number)" : (name || id) + "'s WhatsApp",
        Project: lead.project, Unit: lead.unit, Button: lead.button, Page: lead.page,
      }),
    }).catch(() => {});
  })().catch(() => {});
  // @ts-ignore EdgeRuntime is provided by Supabase
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(work); else await work;
  return new Response(null, {
    status: 302,
    headers: { Location: `https://wa.me/${num}?text=${encodeURIComponent(text)}`, "Cache-Control": "no-store" },
  });
});
