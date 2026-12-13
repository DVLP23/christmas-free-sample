// © 2026 rldomondon. All rights reserved.
// Admin only: returns (or clears) the private visitor log when the right password is sent.
// The password lives only in the Netlify environment variable ADMIN_PASSWORD, never in these files.
// After 5 wrong tries from one address, that address is locked out for 15 minutes.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual, createHash } from "node:crypto";

const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
const same = (a, b) => { const h = s => createHash("sha256").update(String(s)).digest(); return timingSafeEqual(h(a), h(b)); };

export default async (req, context) => {
  const PASS = Netlify.env.get("ADMIN_PASSWORD");
  if (!PASS || PASS.length < 10) return json({ error: "Set an ADMIN_PASSWORD of at least 10 characters in Netlify first." }, 503);
  const ip = (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "unknown";
  const guard = getStore("sample-admin-guard"), key = "fails-" + ip.replace(/[^\w.:-]/g, "_");
  const now = Date.now();
  const f = (await guard.get(key, { type: "json" })) || { n: 0, until: 0, first: now };
  if (f.until > now) return json({ error: "Too many wrong passwords. Try again in 15 minutes." }, 429);
  if (!same(req.headers.get("x-admin-password") || "", PASS)) {
    const fresh = now - f.first > 15 * 60 * 1000 ? { n: 0, first: now, until: 0 } : f;
    fresh.n++; if (fresh.n >= 5) { fresh.until = now + 15 * 60 * 1000; fresh.n = 0; fresh.first = now; }
    await guard.setJSON(key, fresh);
    return json({ error: "Wrong password." }, 401);
  }
  await guard.delete(key);
  const store = getStore("sample-log");
  const { blobs } = await store.list();
  if (req.method === "DELETE") {
    for (const b of blobs) await store.delete(b.key);
    return json({ cleared: blobs.length });
  }
  const keys = blobs.map(b => b.key).sort().reverse().slice(0, 2000);
  const entries = [];
  for (let i = 0; i < keys.length; i += 50) {
    const part = await Promise.all(keys.slice(i, i + 50).map(k => store.get(k, { type: "json" }).catch(() => null)));
    entries.push(...part.filter(Boolean));
  }
  return json({ total: blobs.length, entries });
};
export const config = { path: "/api/admin-log" };
