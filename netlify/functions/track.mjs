// © 2026 rldomondon. All rights reserved.
// Records visits and finished games from the free sample in the private visitor log.
import { addLog } from "../lib/log.mjs";
const EVENTS = new Set(["visit", "game finished", "photo made", "message sent"]);
export default async (req, context) => {
  if (req.method !== "POST") return new Response("", { status: 405 });
  let b; try { b = await req.json(); } catch { return new Response("", { status: 400 }); }
  if (!EVENTS.has(b.event)) return new Response("", { status: 400 });
  await addLog(req, context, b);
  return new Response(null, { status: 204 });
};
export const config = { path: "/api/track" };
