// © 2026 rldomondon. All rights reserved.
// "Send a message" form on the free sample: emails the message to the seller.
// Netlify environment variables used: RESEND_API_KEY, TERMS_FROM_EMAIL, OWNER_EMAIL (the seller's address).
// Messages only ever go to the seller, so the form can't be used to email other people.
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
import { addLog } from "../lib/log.mjs";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  if (b.hp) return json({ sent: true });                   // filled-in hidden field: a bot
  const name = String(b.name || "").trim().slice(0, 100), email = String(b.email || "").trim().slice(0, 120);
  const message = String(b.message || "").trim().slice(0, 2000), page = String(b.page || "").slice(0, 60);
  if (name.length < 2 || message.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "details" }, 400);
  await addLog(req, context, { event: "message sent", page, name, email, visitor: String(b.visitor || ""), detail: message.slice(0, 200) });
  const env = k => Netlify.env.get(k), KEY = env("RESEND_API_KEY"), FROM = env("TERMS_FROM_EMAIL"), OWNER = env("OWNER_EMAIL");
  if (!KEY || !FROM || !OWNER) return json({ sent: false, error: "email not set up" }, 500);
  const body = `New message from the ${page || "Holiday Games"} page\n\nName: ${name}\nEmail: ${email}\nSent: ${new Date().toISOString()} (UTC)\n\n${message}`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [OWNER], reply_to: email, subject: `Holiday Games message from ${name}`,
      text: body, html: `<pre style="font-family:Arial,sans-serif;font-size:15px;white-space:pre-wrap">${esc(body)}</pre>` }),
  }).catch(() => null);
  return r && r.ok ? json({ sent: true }) : json({ sent: false }, 502);
};
export const config = { path: "/api/contact" };
