import { createAdminClient } from "@/lib/supabase/admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// One-click unsubscribe from the reminder email (sent by 4f-ops). The key is
// the lead's own random id, only ever written in the email sent to that
// address.
async function unsubscribe(request: Request) {
  const lead = new URL(request.url).searchParams.get("l") ?? "";
  let ok = false;
  if (UUID_RE.test(lead)) {
    const admin = createAdminClient();
    const { data } = await admin.from("marketing_leads").select("email").eq("id", lead).maybeSingle();
    if (data) {
      const { error } = await admin.from("marketing_leads").update({ consent: false }).eq("email", data.email);
      ok = !error;
    }
  }
  const msg = ok ? "Tu es bien désinscrit·e des emails Profilia." : "Lien invalide ou expiré.";
  return new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><body style="font-family:system-ui;max-width:480px;margin:80px auto;padding:0 20px"><p>${msg}</p><p><a href="/">Retour à Profilia</a></p>`,
    { status: ok ? 200 : 400, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

export const GET = unsubscribe;
// One-click "List-Unsubscribe" from mail clients.
export const POST = unsubscribe;
