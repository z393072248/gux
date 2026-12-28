import { getLevelAudioEntries } from '../../data/englishIsland';
import { ENGLISH_AUDIO_CACHE_NAME } from './englishAudio';

export interface EnglishCacheProgress {
  total: number;
  cached: number;
  failed: number;
  done: boolean;
}

export function isEnglishCacheSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'caches' in window &&
    /^https?:$/.test(window.location.protocol)
  );
}

/**
 * 只缓存“当前关卡”的音频；默认不自动缓存，避免英语岛越玩越大。
 * 家长/孩子主动点“下载本关语音”时才写入独立缓存桶。
 */
export async function getEnglishLevelCacheStats(levelId: string): Promise<{ cached: number; total: number }> {
  const entries = getLevelAudioEntries(levelId);
  const total = entries.length;
  if (!isEnglishCacheSupported()) return { cached: 0, total };
  try {
    const cache = await caches.open(ENGLISH_AUDIO_CACHE_NAME);
    let cached = 0;
    for (const entry of entries) {
      const match = await cache.match(entry.src, { ignoreVary: true });
      if (match) cached += 1;
    }
    return { cached, total };
  } catch {
    return { cached: 0, total };
  }
}

export async function cacheEnglishLevel(
  levelId: string,
  onProgress?: (progress: EnglishCacheProgress) => void
): Promise<EnglishCacheProgress> {
  const entries = getLevelAudioEntries(levelId);
  const total = entries.length;

  if (!isEnglishCacheSupported()) {
    const unsupported: EnglishCacheProgress = { total, cached: 0, failed: total, done: true };
    onProgress?.(unsupported);
    return unsupported;
  }

  const cache = await caches.open(ENGLISH_AUDIO_CACHE_NAME);
  let cached = 0;
  let failed = 0;
  const emit = (done: boolean) => onProgress?.({ total, cached, failed, done });

  const fetchAudio = async (src: string): Promise<Response> => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const response = await fetch(src, { cache: 'reload' });
        if (response.ok) return response;
        lastError = new Error(`HTTP ${response.status}`);
      } catch (error) {
        lastError = error;
      }
      if (attempt < 2) {
        await new Promise((resolve) => window.setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
    throw lastError instanceof Error ? lastError : new Error('audio fetch failed');
  };

  emit(false);
  for (const entry of entries) {
    try {
      const existing = await cache.match(entry.src, { ignoreVary: true });
      if (existing) {
        cached += 1;
        continue;
      }
      const response = await fetchAudio(entry.src);
      await cache.put(entry.src, response.clone());
      cached += 1;
    } catch {
      failed += 1;
    }
    emit(false);
  }

  const finalState: EnglishCacheProgress = { total, cached, failed, done: true };
  emit(true);
  return finalState;
}

export async function clearEnglishLevelCache(levelId: string): Promise<void> {
  if (!isEnglishCacheSupported()) return;
  try {
    const cache = await caches.open(ENGLISH_AUDIO_CACHE_NAME);
    const entries = getLevelAudioEntries(levelId);
    await Promise.all(entries.map((entry) => cache.delete(entry.src, { ignoreVary: true })));
  } catch {
    // 清理失败不影响在线游玩
  }
}