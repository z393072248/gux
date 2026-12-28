import { useCallback, useEffect, useState } from 'react';

/**
 * 英语岛家长设置独立存储，不与数学存档、英语学习进度混在一起。
 * 默认关闭字幕辅助；即使 localStorage 不可用，也保持内存态可玩。
 */
export const ENGLISH_SETTINGS_KEY = 'math_adventure_island_english_settings_v1';
export const ENGLISH_SETTINGS_EVENT = 'math-adventure-island-english-settings';

export interface EnglishSettings {
  captionMode: boolean;
}

export const DEFAULT_ENGLISH_SETTINGS: EnglishSettings = {
  captionMode: false
};

function normalize(raw: unknown): EnglishSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...DEFAULT_ENGLISH_SETTINGS };
  const value = raw as Record<string, unknown>;
  return {
    captionMode: value.captionMode === true
  };
}

export function loadEnglishSettings(): EnglishSettings {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_ENGLISH_SETTINGS };
    const raw = window.localStorage.getItem(ENGLISH_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_ENGLISH_SETTINGS };
    return normalize(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_ENGLISH_SETTINGS };
  }
}

export function saveEnglishSettings(next: EnglishSettings): EnglishSettings {
  const normalized = normalize(next);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ENGLISH_SETTINGS_KEY, JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent(ENGLISH_SETTINGS_EVENT, { detail: normalized }));
    }
  } catch {
    // 隐私模式或存储已满时只保留内存态，不阻塞游戏。
  }
  return normalized;
}

export function useEnglishSettings(): [EnglishSettings, (patch: Partial<EnglishSettings>) => void] {
  const [settings, setSettings] = useState<EnglishSettings>(() => loadEnglishSettings());

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const refresh = () => setSettings(loadEnglishSettings());
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== ENGLISH_SETTINGS_KEY) return;
      refresh();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener(ENGLISH_SETTINGS_EVENT, refresh);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(ENGLISH_SETTINGS_EVENT, refresh);
    };
  }, []);

  const update = useCallback((patch: Partial<EnglishSettings>) => {
    setSettings((current) => saveEnglishSettings({ ...current, ...patch }));
  }, []);

  return [settings, update];
}