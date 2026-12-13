// © 2026 rldomondon. All rights reserved.
// Shared helper: writes one entry to the private visitor log (Netlify Blobs store "sample-log").
import { getStore } from "@netlify/blobs";

export async function addLog(req, context, entry) {
  try {
    const store = getStore("sample-log");
    const geo = (context && context.geo) || {};
    const at = new Date().toISOString();
    const rec = {
      at,
      event: String(entry.event || "").slice(0, 40),
      page: String(entry.page || "").slice(0, 60),
      detail: String(entry.detail || "").slice(0, 200),
      name: String(entry.name || "").slice(0, 100),
      email: String(entry.email || "").slice(0, 120),
      visitor: String(entry.visitor || "").slice(0, 40),
      city: geo.city || "",
      region: (geo.subdivision && geo.subdivision.code) || "",
      country: (geo.country && geo.country.code) || "",
      ip: (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "",
      device: (req.headers.get("user-agent") || "").slice(0, 300),
    };
    await store.setJSON(`${at}-${Math.random().toString(36).slice(2, 8)}`, rec);
  } catch (_) { /* logging must never break the sample */ }
}
