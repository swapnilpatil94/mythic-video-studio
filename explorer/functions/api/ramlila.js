// Counts for the live Ramlila: how many joined a telling and how many lamps were lit. Nothing personal is stored.
const PERIOD = 1800;
export async function onRequest({ request, env }) {
  const q = new URL(request.url).searchParams, now = Date.now(), cur = Math.floor(now / 1000 / PERIOD), show = Number(q.get("show")), act = q.get("do");
  const reply = (o, status = 200) => new Response(JSON.stringify({ now: Date.now(), joined: 0, lamps: 0, ...o }), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (!["GET", "POST"].includes(request.method)) return reply({}, 405);
  if (!Number.isInteger(show) || Math.abs(show - cur) > 1) return reply({});
  try {
    if (request.method === "GET") return reply(await env.DB.prepare("SELECT joined, lamps FROM tellings WHERE id = ?").bind(show).first() || {});
    if (!["join", "lamp"].includes(act) || !["same-origin", null].includes(request.headers.get("Sec-Fetch-Site"))) return reply({}, 400);
    return reply(await env.DB.prepare("INSERT INTO tellings (id, joined, lamps) VALUES (?1, ?2, ?3) ON CONFLICT (id) DO UPDATE SET joined = joined + ?2, lamps = lamps + ?3 RETURNING joined, lamps").bind(show, act === "join" ? 1 : 0, act === "lamp" ? 1 : 0).first() || {});
  } catch { return reply({}); }
}
