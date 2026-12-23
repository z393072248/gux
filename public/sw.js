const CACHE_PREFIX = 'math-adventure-island-';
const AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1';
const CACHE_NAME = '__BUILD_CACHE_NAME__';
const audioBackfillPending = new Set();

const PRECACHE_ASSETS = /* __PRECACHE_MANIFEST__ */ [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192.svg',
  './icons/icon-512.svg'
];

const RESOLVED_CACHE_NAME = CACHE_NAME.startsWith('__')
  ? 'math-adventure-island-dev-v2.2.2'
  : CACHE_NAME;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(RESOLVED_CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith(CACHE_PREFIX) &&
                key !== RESOLVED_CACHE_NAME &&
                key !== AUDIO_CACHE_NAME
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // 1. Audio MP3s: independent persistent Cache-First bucket (survives app shell updates)
  if (url.pathname.includes('/audio/')) {
    event.respondWith(
      caches.open(AUDIO_CACHE_NAME).then((audioCache) =>
        audioCache.match(event.request, { ignoreVary: true }).then((cached) => {
          if (cached) return cached;
          return fetch(event.request).then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const clone = response.clone();
              event.waitUntil(audioCache.put(event.request, clone));
            } else if (response && response.status === 206) {
              // V2.2.2：<audio> 在 GitHub Pages 上发 Range 请求会得到 206 局部响应，不能直接缓存；
              // 后台补拉同一 URL 的完整 200 音频写入 Persistent Audio Bucket，保证“听过即离线可用”。
              const audioUrl = event.request.url;
              if (!audioBackfillPending.has(audioUrl)) {
                audioBackfillPending.add(audioUrl);
                event.waitUntil(
                  fetch(audioUrl, { cache: 'reload' })
                    .then((full) => {
                      if (full && full.status === 200 && full.type === 'basic') {
                        return audioCache.put(audioUrl, full);
                      }
                      return undefined;
                    })
                    .catch(() => undefined)
                    .finally(() => audioBackfillPending.delete(audioUrl))
                );
              }
            }
            return response;
          });
        })
      )
    );
    return;
  }

  // 2. Navigation requests (cold offline launch)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html', { ignoreVary: true }).then((cachedIndex) => {
        const netPromise = fetch(event.request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const clone = response.clone();
              event.waitUntil(
                caches.open(RESOLVED_CACHE_NAME).then((cache) => cache.put('./index.html', clone))
              );
            }
            return response;
          })
          .catch(() => cachedIndex);
        return cachedIndex || netPromise;
      })
    );
    return;
  }

  // 3. Static shell assets (JS/CSS/icons/manifest)
  event.respondWith(
    caches.match(event.request, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          event.waitUntil(
            caches.open(RESOLVED_CACHE_NAME).then((cache) => cache.put(event.request, clone))
          );
        }
        return response;
      });
    })
  );
});
