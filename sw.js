// ── {короче} · Service Worker ───────────────────────────────────
// Стратегия: Cache First для статики, Network First для HTML страниц

// Единственное число, которое нужно поднимать при правке. Раньше
// ?v=N на страницах и CACHE_NAME здесь жили порознь и расходились —
// CACHE_NAME завис на koroche-v1, пока ?v= на страницах дошёл до 15.
// С koroche-v22 — один источник (см. _tools/bump_version.py: он
// поднимает число здесь и переписывает ?v=N везде разом).
const SITE_VERSION = 43;
const STATIC_CACHE = `koroche-static-v${SITE_VERSION}-download11-ai-orgculture-credit-legal1230-reader2`;

// Страницы и ресурсы для предварительного кэширования при установке
const PRECACHE_URLS = [
  '/page-reader.js',
  '/legal.html', '/legal-en.html',
  '/',
  '/tickets/',
  '/shows/',
  '/en/',
  '/en/tickets/',
  '/en/shows/',
  '/yulia-bychkova/',
  '/contacts/',
  '/offline.html',
  '/manifest.json',
  '/favicon.ico',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  `/assets/payments.js?v=${SITE_VERSION}`,
  `/assets/stage.js?v=${SITE_VERSION}`,
  '/assets/img/gender.webp',
  `/assets/style.css?v=${SITE_VERSION}`,
  `/assets/main.js?v=${SITE_VERSION}`,
  `/assets/analytics-events.js?v=${SITE_VERSION}`,
];

// ── Установка: кэшируем ключевые страницы ───────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(PRECACHE_URLS.map(path =>
        // The two recordings are embedded in this HTML, including on upgrade.
        path === '/offline.html' ? new Request(path, {cache:'reload', credentials:'omit'}) : path
      )))
      .then(() => self.skipWaiting())
  );
});

// ── Активация: удаляем старые кэши ──────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => /^koroche-(?:static-)?v\d+$/.test(key) && key !== STATIC_CACHE)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Служебные документы, администрация и запросы к внешним API не кэшируются.
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const privatePage = /^\/admin(?:\/|$)/.test(url.pathname);
  const adminAsset = /^\/assets\/(?:admin|crm)\.(?:js|css)$/.test(url.pathname);
  if (privatePage || adminAsset || url.pathname==='/mini.html' || /^\/assets\/mini(?:-programme|-afisha)?\.(?:js|css)$/.test(url.pathname)) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }
  if (request.headers.has('Range')) return;

  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(pageResponse(request, url));
    return;
  }
  if (!/^\/(?:assets|icons)\//.test(url.pathname) && !['/favicon.ico', '/manifest.json'].includes(url.pathname)) return;
  event.respondWith(staticResponse(request));
});

async function cacheResponse(request, response) {
  if (!response.ok || response.redirected || response.status === 206) return;
  if (/(?:no-store|private)/i.test(response.headers.get('Cache-Control') || '')) return;
  try {
    const cache = await caches.open(STATIC_CACHE);
    await cache.put(request, response.clone());
  } catch (err) { /* Ошибка кэша не мешает ответить из сети. */ }
}

async function pageResponse(request, url) {
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    // Запрос со служебными query-параметрами не создаёт отдельную копию страницы.
    if (!url.search && response.headers.get('Content-Type')?.includes('text/html')) {
      await cacheResponse(request, response);
    }
    return response;
  } catch (err) {
    const cache = await caches.open(STATIC_CACHE);
    const page = await cache.match(request, { ignoreSearch: true });
    return page || await cache.match('/offline.html') ||
      new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

async function staticResponse(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  await cacheResponse(request, response);
  return response;
}
