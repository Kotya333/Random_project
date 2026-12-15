/* ВсОШ Дневник — Service Worker.
   - Статика _next/static и иконки: cache-first.
   - Страницы: network-first с офлайн-фолбэком на кэшированную оболочку.
   - Supabase REST (GET): stale-while-revalidate — списки задач и заметки
     доступны в метро без интернета, если хоть раз открывались. */

const CACHE = "vsosh-diary-v1";
const SHELL = "/";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([SHELL, "/manifest.webmanifest"]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // API Codeforces — всегда сеть (это одноразовые справочные данные).
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) return;

  // Данные пользователя (Supabase REST): сеть, но кэшируем ответ для офлайна.
  if (url.hostname.endsWith(".supabase.co") && url.pathname.includes("/rest/v1/")) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (!url.origin.includes(self.location.origin)) return;

  // Статика сборки: cache-first (хэши в именах).
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Навигация: network-first, офлайн — оболочка из кэша.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(SHELL, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(SHELL).then((r) => r || Response.error()))
    );
  }
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
  return res;
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const network = fetch(request)
    .then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
      }
      return res;
    })
    .catch(() => null);

  if (cached) return cached;
  const res = await network;
  if (res) return res;
  return new Response(JSON.stringify({ error: "offline" }), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
}
