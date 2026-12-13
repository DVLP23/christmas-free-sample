// © 2026 rldomondon. All rights reserved.
// Emails the seller each time someone accepts the free sample's Terms and Conditions.
// Netlify environment variables used:
//   GMAIL_USER, GMAIL_APP_PASSWORD   (the Gmail account that sends; the app password is secret, scope Functions)
//   OWNER_EMAIL       (the seller's address: receives every acceptance)
//   (optional instead of Gmail: RESEND_API_KEY + TERMS_FROM_EMAIL)
// Only the seller receives these emails, so the form can't be used to send mail to other people.
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
import { addLog } from "../lib/log.mjs";
// ---- Send email through Gmail (no extra packages) ----
// Netlify environment variables: GMAIL_USER (the Gmail address) and GMAIL_APP_PASSWORD (a Google app password, secret).
import tls from "node:tls";
const b64 = s => Buffer.from(String(s), "utf8").toString("base64");
const hdr = s => /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`;
const wrap = s => s.replace(/.{1,76}/g, "$&\r\n");
async function sendGmail({ user, pass, fromName, to, bcc = [], replyTo, subject, text, html }) {
  const host = Netlify.env.get("SMTP_HOST") || "smtp.gmail.com", port = +(Netlify.env.get("SMTP_PORT") || 465);
  const sock = tls.connect({ host, port, servername: host, rejectUnauthorized: Netlify.env.get("SMTP_TEST_INSECURE") !== "1" });
  sock.setEncoding("utf8"); sock.setTimeout(15000, () => sock.destroy(new Error("SMTP timeout")));
  let buf = "", waiters = [];
  sock.on("data", d => { buf += d; let m; while ((m = buf.match(/^(\d{3})[ ](.*)\r?\n/m))) { const i = buf.indexOf(m[0]) + m[0].length, block = buf.slice(0, i); buf = buf.slice(i); const w = waiters.shift(); if (w) w.res({ code: +m[1], text: block }) } });
  sock.on("error", e => waiters.splice(0).forEach(w => w.rej(e)));
  const read = () => new Promise((res, rej) => waiters.push({ res, rej }));
  const cmd = async (line, ok) => { if (line != null) sock.write(line + "\r\n"); const r = await read(); if (!ok.includes(r.code)) throw new Error(`SMTP ${r.code}: ${r.text.trim().slice(0, 200)}`); return r };
  try {
    await cmd(null, [220]); await cmd("EHLO netlify", [250]);
    await cmd("AUTH LOGIN", [334]); await cmd(b64(user), [334]); await cmd(b64(pass), [235]);
    await cmd(`MAIL FROM:<${user}>`, [250]);
    for (const r of [...to, ...bcc]) await cmd(`RCPT TO:<${r}>`, [250, 251]);
    await cmd("DATA", [354]);
    const bd = "b" + Math.random().toString(36).slice(2);
    const msg = [`From: ${hdr(fromName)} <${user}>`, `To: ${to.join(", ")}`, ...(replyTo ? [`Reply-To: ${replyTo}`] : []), `Subject: ${hdr(subject)}`,
      `Date: ${new Date().toUTCString()}`, `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@${user.split("@")[1]}>`, "MIME-Version: 1.0",
      `Content-Type: multipart/alternative; boundary="${bd}"`, "", `--${bd}`, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap(b64(text)),
      `--${bd}`, "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap(b64(html)), `--${bd}--`, ""].join("\r\n");
    await cmd(msg + "\r\n.", [250]); await cmd("QUIT", [221]).catch(() => {});
    return true;
  } finally { sock.end() }
}
// ---- end of Gmail sender ----
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  if (b.hp) return json({ emailed: false });               // filled-in hidden field: a bot
  const name = String(b.name || "").trim().slice(0, 100), email = String(b.email || "").trim().slice(0, 120);
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "details" }, 400);
  const version = String(b.version || "").slice(0, 40), text = String(b.text || "").slice(0, 12000), news = !!b.news;
  await addLog(req, context, { event: "terms accepted", page: "sample", name, email, visitor: String(b.visitor || ""), detail: news ? "wants full-version news" : "" });
  const env = k => Netlify.env.get(k), GU = env("GMAIL_USER"), GP = env("GMAIL_APP_PASSWORD"), KEY = env("RESEND_API_KEY"), FROM = env("TERMS_FROM_EMAIL"), OWNER = env("OWNER_EMAIL") || GU;
  if (!OWNER || !((GU && GP) || (KEY && FROM))) return json({ emailed: false, error: "email not set up" });
  const when = new Date().toISOString();
  const ip = req.headers.get("x-nf-client-connection-ip") || "", ua = (req.headers.get("user-agent") || "").slice(0, 300);
  const record = `Name: ${name}\nEmail: ${email}\nWants full-version news: ${news ? "yes" : "no"}\nAccepted: ${when} (UTC)\nTerms version: ${version}\nIP: ${ip}\nDevice: ${ua}`;
  const subject = `Free sample terms accepted: ${name}`, textBody = `${record}\n\n${text}\n`,
    htmlBody = `<pre style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${esc(record)}</pre><hr><pre style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${esc(text)}</pre>`;
  let emailed = false;
  try {
    if (GU && GP) emailed = await sendGmail({ user: GU, pass: GP.replace(/\s+/g, ""), fromName: "Holiday Games Free Sample", to: [OWNER], replyTo: email, subject, text: textBody, html: htmlBody });
    else emailed = !!((await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [OWNER], reply_to: email, subject, text: textBody, html: htmlBody }),
    }).catch(() => null))?.ok);
  } catch (e) { console.log("sample terms email failed:", String(e && e.message || e)); }
  return json({ emailed });
};
export const config = { path: "/api/sample-terms" };
