/* BlinkDrop production service worker. No application keys or plaintext are cached. */
const VERSION = "blinkdrop-v1.0.0";
const STATIC = `${VERSION}-static`;
const PAGES = `${VERSION}-pages`;
const SHARE = `${VERSION}-share`;
self.addEventListener("install", (event) => { event.waitUntil(caches.open(PAGES).then((cache) => cache.addAll(["/offline","/open"]))); });
self.addEventListener("activate", (event) => { event.waitUntil(Promise.all([caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("blinkdrop-") && ![STATIC,PAGES,SHARE].includes(key)).map((key) => caches.delete(key)))), self.clients.claim()])); });
self.addEventListener("message", (event) => { if (event.data?.type === "SKIP_WAITING") self.skipWaiting(); });
async function shareTarget(request) {
  const form = await request.formData(); const id = crypto.randomUUID(); const cache = await caches.open(SHARE); const files = form.getAll("files").filter((item) => typeof item !== "string" && item.size > 0);
  const manifest = { id, title: String(form.get("title") || ""), text: String(form.get("text") || form.get("url") || ""), files: files.map((file,index) => ({ index, name: file.name, type: file.type, size: file.size })) };
  await cache.put(new Request(`${new URL(request.url).origin}/_shared/${id}/manifest`), new Response(JSON.stringify(manifest), { headers: { "Content-Type": "application/json" } }));
  for (const file of files) await cache.put(new Request(`${new URL(request.url).origin}/_shared/${id}/${manifest.files[files.indexOf(file)].index}`), new Response(file, { headers: { "Content-Type": file.type || "application/octet-stream", "X-Shared-Name": encodeURIComponent(file.name) } }));
  return Response.redirect(`/share-target?id=${id}`, 303);
}
self.addEventListener("fetch", (event) => {
  const request = event.request; const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/share-target" && request.method === "POST") { event.respondWith(shareTarget(request)); return; }
  if (url.pathname.startsWith("/_shared/")) { event.respondWith(caches.open(SHARE).then((cache) => cache.match(request)).then((response) => response || new Response("Shared item expired",{status:404}))); return; }
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_shared/")) return;
  if (request.method !== "GET") return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.includes("font")) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => { if (response.ok) void caches.open(STATIC).then((cache) => cache.put(request,response.clone())); return response; }))); return;
  }
  if (request.mode === "navigate") {
    event.respondWith(Promise.race([fetch(request).then((response) => { if (response.ok && !url.pathname.startsWith("/open")) void caches.open(PAGES).then((cache) => cache.put(request,response.clone())); return response; }), new Promise((_,reject) => setTimeout(reject,3500))]).catch(async () => (await caches.match(request)) || (await caches.match("/offline"))));
  }
});
