// ClearJob – értesítő e-mail küldése Resenddel
// Indítás: Supabase Database Webhook a public.notifications INSERT eseményére.
// Szükséges secretek: RESEND_API_KEY, (opcionális) EMAIL_FROM, WEBHOOK_SECRET
// A SUPABASE_URL és a SUPABASE_SERVICE_ROLE_KEY automatikusan elérhető.
import { createClient } from "npm:@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") ?? "ClearJob <noreply@clearjob.hu>";
const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET");

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

Deno.serve(async (req) => {
  if (WEBHOOK_SECRET && req.headers.get("x-webhook-secret") !== WEBHOOK_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }

  const payload = await req.json();
  const n = payload.record;
  if (payload.type !== "INSERT" || !n?.recipient_id) {
    return new Response("Ignored", { status: 200 });
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("email, name")
    .eq("id", n.recipient_id)
    .single();
  if (error || !profile?.email) {
    return new Response("Recipient not found", { status: 404 });
  }

  const body = escapeHtml(n.email_body || n.message || "").replace(/\n/g, "<br>");
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2937">
      <h2 style="color:#4f46e5">ClearJob</h2>
      <p>Kedves ${escapeHtml(profile.name || "Felhasználó")}!</p>
      <p>${body}</p>
      <p style="margin-top:24px"><a href="https://clearjob.hu" style="background:#4f46e5;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Megnyitás</a></p>
      <p style="font-size:12px;color:#6b7280;margin-top:32px">Ezt az e-mailt a ClearJob rendszere küldte.</p>
    </div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to: [profile.email], subject: n.subject, html }),
  });

  const text = await res.text();
  return new Response(text, { status: res.ok ? 200 : 502 });
});

