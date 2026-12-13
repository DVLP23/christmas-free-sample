// © 2026 rldomondon. All rights reserved.
// Emails the seller each time someone accepts the free sample's Terms and Conditions.
// Netlify environment variables used:
//   RESEND_API_KEY    (from resend.com: API Keys)
//   TERMS_FROM_EMAIL  (a sender on a domain you verified in Resend, e.g. "Holiday Games <terms@yourdomain.com>")
//   OWNER_EMAIL       (the seller's address: receives every acceptance)
// Only the seller receives these emails, so the form can't be used to send mail to other people.
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
import { addLog } from "../lib/log.mjs";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  if (b.hp) return json({ emailed: false });               // filled-in hidden field: a bot
  const name = String(b.name || "").trim().slice(0, 100), email = String(b.email || "").trim().slice(0, 120);
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "details" }, 400);
  const version = String(b.version || "").slice(0, 40), text = String(b.text || "").slice(0, 12000), news = !!b.news;
  await addLog(req, context, { event: "terms accepted", page: "sample", name, email, visitor: String(b.visitor || ""), detail: news ? "wants full-version news" : "" });
  const env = k => Netlify.env.get(k), KEY = env("RESEND_API_KEY"), FROM = env("TERMS_FROM_EMAIL"), OWNER = env("OWNER_EMAIL");
  if (!KEY || !FROM || !OWNER) return json({ emailed: false, error: "email not set up" });
  const when = new Date().toISOString();
  const ip = req.headers.get("x-nf-client-connection-ip") || "", ua = (req.headers.get("user-agent") || "").slice(0, 300);
  const record = `Name: ${name}\nEmail: ${email}\nWants full-version news: ${news ? "yes" : "no"}\nAccepted: ${when} (UTC)\nTerms version: ${version}\nIP: ${ip}\nDevice: ${ua}`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [OWNER], reply_to: email, subject: `Free sample terms accepted: ${name}`,
      text: `${record}\n\n${text}\n`, html: `<pre style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${esc(record)}</pre><hr><pre style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${esc(text)}</pre>` }),
  }).catch(() => null);
  return json({ emailed: !!(r && r.ok) });
};
export const config = { path: "/api/sample-terms" };
