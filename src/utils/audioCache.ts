/**
 * 独立英文语音离线缓存管理工具（对应 sw.js 中的 math-adventure-island-audio-v1 缓存桶）。
 * 音频不再写入 SW install-time precache，避免弱网安装失败或发版重下几十 MB 音频；
 * 孩子边玩会自动按需缓存，家长也可以在家长端一键预缓存全部英文语音以便飞行模式/无网使用。
 */
import { getAllEnglishAudioUrls } from './voiceScript';

export const AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1';

export interface AudioCacheProgress {
  total: number;
  cached: number;
  failed: number;
  done: boolean;
}

export function isAudioCacheSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'caches' in window &&
    /^https?:$/.test(window.location.protocol)
  );
}

export async function getAudioCacheStats(): Promise<{ cached: number; total: number }> {
  const urls = getAllEnglishAudioUrls();
  if (!isAudioCacheSupported()) {
    return { cached: 0, total: urls.length };
  }
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    return { cached: Math.min(keys.length, urls.length), total: urls.length };
  } catch {
    return { cached: 0, total: urls.length };
  }
}

export async function precacheAllEnglishAudio(
  onProgress?: (progress: AudioCacheProgress) => void
): Promise<AudioCacheProgress> {
  const urls = getAllEnglishAudioUrls();
  const total = urls.length;

  if (!isAudioCacheSupported()) {
    const unsupported: AudioCacheProgress = { total, cached: 0, failed: total, done: true };
    onProgress?.(unsupported);
    return unsupported;
  }

  const cache = await caches.open(AUDIO_CACHE_NAME);
  let cached = 0;
  let failed = 0;
  let cursor = 0;
  const CONCURRENCY = 4;

  const emit = (done: boolean) => {
    onProgress?.({ total, cached, failed, done });
  };

  emit(false);

  const worker = async () => {
    while (cursor < total) {
      const idx = cursor++;
      const url = urls[idx];
      try {
        const existing = await cache.match(url, { ignoreVary: true });
        if (existing) {
          cached += 1;
        } else {
          const resp = await fetch(url);
          if (resp.ok) {
            await cache.put(url, resp);
            cached += 1;
          } else {
            failed += 1;
          }
        }
      } catch {
        failed += 1;
      }
      if ((cached + failed) % 8 === 0 || cached + failed === total) {
        emit(false);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, () => worker()));
  const finalState: AudioCacheProgress = { total, cached, failed, done: true };
  emit(true);
  return finalState;
}
