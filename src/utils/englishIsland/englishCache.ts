import { ENGLISH_LEVELS, getLevelAudioEntries } from '../../data/englishIsland';
import { ENGLISH_AUDIO_CACHE_NAME } from './englishAudio';

export interface EnglishCacheProgress {
  total: number;
  cached: number;
  failed: number;
  done: boolean;
}

export interface EnglishLevelCacheStats {
  total: number;
  cached: number;
  estimatedBytes: number;
}

export interface EnglishCacheOverview {
  supported: boolean;
  total: number;
  cached: number;
  estimatedBytes: number;
  levels: Record<string, EnglishLevelCacheStats>;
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
export async function getEnglishLevelCacheStats(levelId: string): Promise<EnglishLevelCacheStats> {
  const entries = getLevelAudioEntries(levelId);
  const total = entries.length;
  if (!isEnglishCacheSupported()) return { cached: 0, total, estimatedBytes: 0 };
  try {
    const cache = await caches.open(ENGLISH_AUDIO_CACHE_NAME);
    let cached = 0;
    let estimatedBytes = 0;
    for (const entry of entries) {
      const match = await cache.match(entry.src, { ignoreVary: true });
      if (match) {
        cached += 1;
        try {
          estimatedBytes += (await match.clone().blob()).size;
        } catch {
          // 浏览器无法估算单条大小时保持 0，不伪造精确容量。
        }
      }
    }
    return { cached, total, estimatedBytes };
  } catch {
    return { cached: 0, total, estimatedBytes: 0 };
  }
}

/**
 * 一次性扫描英语独立缓存桶，给家长面板显示估算占用。
 * 只读英语缓存，不触碰数学音频缓存。
 */
export async function getEnglishCacheOverview(): Promise<EnglishCacheOverview> {
  const levels: Record<string, EnglishLevelCacheStats> = {};
  let total = 0;
  let cached = 0;
  let estimatedBytes = 0;

  if (!isEnglishCacheSupported()) {
    for (const level of ENGLISH_LEVELS) {
      const entries = getLevelAudioEntries(level.id);
      levels[level.id] = { total: entries.length, cached: 0, estimatedBytes: 0 };
      total += entries.length;
    }
    return { supported: false, total, cached, estimatedBytes, levels };
  }

  try {
    const cache = await caches.open(ENGLISH_AUDIO_CACHE_NAME);
    for (const level of ENGLISH_LEVELS) {
      const entries = getLevelAudioEntries(level.id);
      let levelCached = 0;
      let levelBytes = 0;
      for (const entry of entries) {
        const match = await cache.match(entry.src, { ignoreVary: true });
        if (!match) continue;
        levelCached += 1;
        try {
          levelBytes += (await match.clone().blob()).size;
        } catch {
          // 忽略单条大小估算失败。
        }
      }
      levels[level.id] = { total: entries.length, cached: levelCached, estimatedBytes: levelBytes };
      total += entries.length;
      cached += levelCached;
      estimatedBytes += levelBytes;
    }
    return { supported: true, total, cached, estimatedBytes, levels };
  } catch {
    for (const level of ENGLISH_LEVELS) {
      const entries = getLevelAudioEntries(level.id);
      levels[level.id] = { total: entries.length, cached: 0, estimatedBytes: 0 };
      total += entries.length;
    }
    return { supported: true, total, cached, estimatedBytes, levels };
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

export async function clearEnglishLevelCache(levelId: string): Promise<number> {
  if (!isEnglishCacheSupported()) return 0;
  try {
    const cache = await caches.open(ENGLISH_AUDIO_CACHE_NAME);
    const entries = getLevelAudioEntries(levelId);
    const results = await Promise.all(entries.map((entry) => cache.delete(entry.src, { ignoreVary: true })));
    return results.filter(Boolean).length;
  } catch {
    return 0;
  }
}

/** 只删除英语独立缓存桶，不碰数学音频缓存、学习进度或课程数据。 */
export async function clearAllEnglishAudioCache(): Promise<boolean> {
  if (!isEnglishCacheSupported()) return false;
  try {
    return await caches.delete(ENGLISH_AUDIO_CACHE_NAME);
  } catch {
    return false;
  }
}