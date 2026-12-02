const CACHE = "bcs-choirs-v26";
const SHELL = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "choirmaster.jpg"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== "bcs-purchases").map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // sheet data handled by the app
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});

/* ---------- notifications ---------- */
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil((async () => {
    // Don't buzz for a chat room the person is looking at right now
    if (d.room) {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const want = "#room/" + encodeURIComponent(d.room);
      if (wins.some(w => w.visibilityState === "visible" && new URL(w.url).hash === want)) return;
    }
    await self.registration.showNotification(d.title || "BCS Choirs", {
      body: d.body || "", icon: "icon-192.png", badge: "icon-192.png",
      tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || "#home" }
    });
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const target = new URL("./" + ((e.notification.data && e.notification.data.url) || ""), self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) { await w.focus(); try { await w.navigate(target); } catch (err) {} return; }
    }
    await self.clients.openWindow(target);
  })());
});
