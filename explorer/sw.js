// Raise the number in MEDIA whenever a picture or narration file changes, so returning visitors get the new one.
// Visited places keep working offline. Code is always fetched fresh when there is a connection.
const SHELL = "kathaaya-shell-6", MEDIA = "kathaaya-media-10";
const CORE = ["./", "styles.css", "app.js", "engine.js", "live.js", "sound.js", "journey.json", "looks.json", "map.json", "audio/timing.json", "manifest.webmanifest", "icon-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SHELL && x !== MEDIA).map(x => caches.delete(x)))).then(() => self.clients.claim())));
async function media(req) {
  const url = req.url, cache = await caches.open(MEDIA); let hit = await cache.match(url);
  if (!hit) { hit = await fetch(url); if (hit.status === 200 && !(hit.headers.get("Content-Type") || "").includes("html")) await cache.put(url, hit.clone()).catch(() => {}); else return hit; }
  const range = req.headers.get("range"); if (!range) return hit;
  // audio players ask for slices, so cut the slice from the stored file
  const buf = await hit.arrayBuffer(), m = /bytes=(\d*)-(\d*)/.exec(range), start = m[1] ? +m[1] : buf.byteLength - +m[2], end = m[1] && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), { status: 206, headers: { "Content-Type": hit.headers.get("Content-Type") || "audio/mpeg", "Content-Range": `bytes ${start}-${end}/${buf.byteLength}`, "Content-Length": end - start + 1, "Accept-Ranges": "bytes" } });
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (/\.(webp|mp3|woff2)$/.test(u.pathname)) { e.respondWith(media(e.request)); return; }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(SHELL).then(x => x.put(u.pathname === "/" || e.request.mode === "navigate" ? "./" : e.request, c)); } return r; }).catch(() => caches.match(e.request.mode === "navigate" ? "./" : e.request)));
});
