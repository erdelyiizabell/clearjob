// ClearJob – értesítő e-mail küldése Resenddel
// Indítás: Supabase Database Webhook a public.notifications INSERT eseményére.
// Szükséges secretek: RESEND_API_KEY, (opcionális) EMAIL_FROM, WEBHOOK_SECRET
// A SUPABASE_URL és a SUPABASE_SERVICE_ROLE_KEY automatikusan elérhető.
import { createClient } from "npm:@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") ?? "ClearJob <noreply@clearjob.hu>";
const APP_URL = Deno.env.get("APP_URL") ?? "https://clearjob.hu";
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
    <div style="font-family:Inter,Arial,sans-serif;max-width:580px;margin:auto;background:#F3F6F4;padding:24px;border-radius:16px;color:#1C352D">
      <div style="background:#1C352D;color:#ffffff;padding:16px 20px;border-radius:12px 12px 0 0">
        <strong style="font-size:18px;letter-spacing:-0.02em">ClearJob</strong>
        <span style="margin-left:8px;background:#D1E2DC;color:#1C352D;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px">Transparent ATS</span>
      </div>
      <div style="background:#ffffff;padding:24px 20px;border:1px solid #DCE7E2;border-top:none;border-radius:0 0 12px 12px;line-height:1.6;font-size:14px">
        <p style="margin:0 0 20px 0">${body}</p>
        <p style="margin:0"><a href="${escapeHtml(APP_URL)}" style="display:inline-block;background:#1C352D;color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:600;font-size:13px">ClearJob →</a></p>
        <p style="font-size:12px;color:#64748B;margin-top:24px;border-top:1px solid #F3F6F4;padding-top:12px">ClearJob Transparent Job Platform · Automated notification</p>
      </div>
    </div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to: [profile.email], subject: n.subject, html }),
  });

  const text = await res.text();
  return new Response(text, { status: res.ok ? 200 : 502 });
});

