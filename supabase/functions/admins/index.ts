// Avenue 88 admin management. Called only from admin.html by a logged-in admin.
// POST {action: "list"} | {action: "invite", email} | {action: "reset", email} | {action: "remove", user_id}
import { createClient } from "jsr:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ADMIN_PAGE = "https://louistcc-stack.github.io/Avenue88/admin.html";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply({ error: "POST only" }, 405);
  // who is asking, and are they an admin?
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: who } = await sb.auth.getUser(token);
  if (!who?.user) return reply({ error: "Please log in again." }, 401);
  const { data: me } = await sb.from("admins").select("user_id").eq("user_id", who.user.id).maybeSingle();
  if (!me) return reply({ error: "This account is not an admin." }, 403);

  const body = await req.json().catch(() => ({}));
  const list = async () => (await sb.from("admins").select("user_id, email, created_at").order("created_at")).data ?? [];

  if (body.action === "list") return reply({ admins: await list(), me: who.user.id });

  // invite (new person) or reset (existing admin forgot password): returns a one-time link to send by WhatsApp
  if (body.action === "invite" || body.action === "reset") {
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply({ error: "That email address does not look right." }, 400);
    if (body.action === "reset" && !(await list()).some((a) => (a.email ?? "").toLowerCase() === email))
      return reply({ error: "That email is not an admin." }, 400);
    let gl = await sb.auth.admin.generateLink({ type: body.action === "invite" ? "invite" : "recovery", email });
    if (gl.error && body.action === "invite") gl = await sb.auth.admin.generateLink({ type: "recovery", email }); // already has an account
    if (gl.error || !gl.data?.user) return reply({ error: gl.error?.message ?? "Could not make the link." }, 400);
    const type = gl.data.properties.verification_type;
    await sb.from("admins").upsert({ user_id: gl.data.user.id, email });
    const link = `${ADMIN_PAGE}?token_hash=${encodeURIComponent(gl.data.properties.hashed_token)}&type=${type}`;
    return reply({ ok: true, link, admins: await list() });
  }

  if (body.action === "remove") {
    const all = await list();
    if (all.length <= 1) return reply({ error: "You can't remove the last admin." }, 400);
    await sb.from("admins").delete().eq("user_id", String(body.user_id ?? ""));
    return reply({ ok: true, admins: await list() });
  }
  return reply({ error: "Unknown action" }, 400);
});
