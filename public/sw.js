const CACHE_PREFIX = 'math-adventure-island-';
const AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1';
// V2.4：英语岛独立按需缓存；默认不自动缓存，只有页面点“Download this level”才写入。
const ENGLISH_AUDIO_CACHE_NAME = 'math-adventure-island-english-audio-v1';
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
  ? 'math-adventure-island-dev-v2.4.0-en01.1'
  : CACHE_NAME;

function rangeNotSatisfiable(total) {
  return new Response(null, {
    status: 416,
    statusText: 'Range Not Satisfiable',
    headers: {
      'Content-Range': `bytes */${total}`,
      'Accept-Ranges': 'bytes'
    }
  });
}

// V2.2.3：缓存命中时按 Range 返回标准 206 切片，避免 iPad Safari 重播已缓存 MP3 静音
async function buildRangeResponse(cachedResponse, rangeHeader) {
  const buffer = await cachedResponse.arrayBuffer();
  const total = buffer.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/i.exec((rangeHeader || '').trim());
  if (!total || !match || (match[1] === '' && match[2] === '')) {
    return rangeNotSatisfiable(total);
  }

  let start;
  let end;
  if (match[1] === '') {
    // 后缀范围：bytes=-N
    const suffixLength = Number(match[2]);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return rangeNotSatisfiable(total);
    start = Math.max(0, total - suffixLength);
    end = total - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === '' ? total - 1 : Math.min(Number(match[2]), total - 1);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= total || start > end) {
      return rangeNotSatisfiable(total);
    }
  }

  const chunk = buffer.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(chunk.byteLength),
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes'
    }
  });
}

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
                key !== AUDIO_CACHE_NAME &&
                key !== ENGLISH_AUDIO_CACHE_NAME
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

  // 1a. English Island audio: optional cache-first, otherwise network stream.
  // Default is NOT cached automatically; this keeps the English island from growing forever.
  if (url.pathname.includes('/audio/en-island/')) {
    event.respondWith(
      caches.open(ENGLISH_AUDIO_CACHE_NAME).then((englishCache) =>
        englishCache.match(event.request, { ignoreVary: true }).then((cached) => {
          if (cached) {
            const rangeHeader = event.request.headers.get('range');
            if (rangeHeader) {
              return buildRangeResponse(cached.clone(), rangeHeader).catch(() => cached);
            }
            return cached;
          }
          return fetch(event.request);
        })
      )
    );
    return;
  }

  // 1. Audio MP3s: independent persistent Cache-First bucket (survives app shell updates)
  if (url.pathname.includes('/audio/')) {
    event.respondWith(
      caches.open(AUDIO_CACHE_NAME).then((audioCache) =>
        audioCache.match(event.request, { ignoreVary: true }).then((cached) => {
          if (cached) {
            const rangeHeader = event.request.headers.get('range');
            if (rangeHeader) {
              return buildRangeResponse(cached.clone(), rangeHeader).catch(() => cached);
            }
            return cached;
          }
          return fetch(event.request).then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const clone = response.clone();
              event.waitUntil(audioCache.put(event.request, clone));
            } else if (response && response.status === 206) {
              // V2.2.2：<audio> 在 GitHub Pages 上发 Range 请求会得到 206 局部响应，不能直接缓存；
              // 后台补拉同一 URL 的完整 200 音频写入 Persistent Audio Bucket，保证“听过即可复用”。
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
        if (cachedIndex) {
          event.waitUntil(netPromise);
        }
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
