const CACHE = "skillup-pwa-v11";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      // cache: "reload" → 브라우저 HTTP 캐시를 건너뛰고 항상 새 파일을 받아 둔다
      c.addAll(ASSETS.map((a) => new Request(a, { cache: "reload" })))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// HTML 문서인지 판별 (아이폰 홈 화면 앱은 항상 mode: "navigate" 로 연다)
function isHTMLRequest(request) {
  if (request.mode === "navigate") return true;
  const url = new URL(request.url);
  return url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
}

// HTML은 네트워크 우선: 새 배포를 바로 받고, 오프라인일 때만 캐시로 폴백
function networkFirst(request) {
  return fetch(request, { cache: "reload" })
    .then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put("./index.html", copy)).catch(() => {});
      }
      return res;
    })
    .catch(() =>
      caches.match("./index.html").then((cached) => cached || caches.match("./"))
    );
}

// 그 외 정적 파일은 캐시 우선
function cacheFirst(request) {
  return caches.match(request).then((cached) => cached || fetch(request));
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    isHTMLRequest(e.request) ? networkFirst(e.request) : cacheFirst(e.request)
  );
});
