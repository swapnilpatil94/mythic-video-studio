/* The live Ramlila: one telling every half hour, the same moment for everyone on earth.
   The clock alone decides what is playing, so it works even when nobody can be counted. */
export const PERIOD = 1800, LEAD = 2.6, TAIL = 4.4;
export function plan(ids, timing) {
  let t = 0; return ids.map(id => { const from = t; t += LEAD + Math.max(...Object.values(timing[id]).map(b => b.at(-1)[1])) + TAIL; return { id, from, to: t }; });
}
/* now in seconds -> the chapter i and the second t of its narration, or how long until the next telling */
export function where(slots, now) {
  const show = Math.floor(now / PERIOD), t = now - show * PERIOD, i = slots.findIndex(s => t < s.to);
  return i < 0 ? { show: show + 1, i: -1, wait: PERIOD - t } : { show, i, t: t - slots[i].from - LEAD };
}
let ahead = 0; export const clock = () => (Date.now() + ahead) / 1000;
/* do: "" to look, "join" once, "lamp" once. Only two numbers are kept for each telling, nothing about anyone */
export async function tell(show, act = "") {
  const t0 = Date.now(), r = await fetch(`/api/ramlila?show=${show}&do=${act}`, { method: act ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout?.(8000) });
  if (!r.ok) throw new Error("live"); const j = await r.json(), t1 = Date.now(); if (t1 - t0 < 4000 && j.now) ahead = j.now - (t0 + t1) / 2; return j;
}
