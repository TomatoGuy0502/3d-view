// Offline play. Network first, so an online visit always gets the newest build; whatever was
// fetched is kept and served when the network is gone.
const CACHE = "3d-view-1";

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      // the page and everything it links to, so one visit is enough to go offline
      const html = await (await fetch("./", { cache: "no-cache" })).text();
      const urls = [...html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)].map((m) => m[1]);
      await (await caches.open(CACHE)).addAll(["./", ...urls]);
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith("http")) return;
  e.respondWith(
    (async () => {
      try {
        const res = await fetch(e.request);
        // opaque: the fonts' stylesheet, fetched across origins
        if (res.ok || res.type === "opaque") {
          const copy = res.clone();
          // shortcut: files of old builds are never removed (about 50 kB a release); rename CACHE
          // and delete the old one on activate if that ever adds up
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
        }
        return res;
      } catch (err) {
        // ignoreVary: the page asks for its script with other headers than the install step did
        const kept = await caches.match(e.request, { ignoreSearch: true, ignoreVary: true });
        if (kept) return kept;
        throw err;
      }
    })(),
  );
});
