import { useEffect, useState } from 'react';

/**
 * V2.3.2 家庭专属角色素材系统（纯本地，绝不上传）
 *
 * 设计要点：
 * 1. 家长在「家长面板 → 家庭角色工作室」里从相册/拍照选择图片，浏览器内用 canvas 缩放到 ≤512px，
 *    以 data URL 存进 IndexedDB（`math_adventure_island_family_v1`），不写入 public/，不会进入
 *    GitHub Pages 构建，也不发任何网络请求。
 * 2. 每个角色可分别设置 portrait / idle / happy / surprised / think / celebrate；
 *    某状态缺失时按 mood → portrait → 原创 SVG 逐级回退，绝不会出现破图。
 * 3. 支持导出/导入「家庭角色包」JSON（含 data URL），换设备或重装时用文件迁移。
 * 4. 通过 subscribeFamilySkins 广播变更，FamilyCharacter / 猫鼠迷宫实时响应。
 */

export type FamilySkinState = 'portrait' | 'idle' | 'happy' | 'surprised' | 'think' | 'celebrate';

export const FAMILY_SKIN_STATES: Array<{ id: FamilySkinState; label: string; emoji: string }> = [
  { id: 'portrait', label: '头像（兜底）', emoji: '🖼️' },
  { id: 'idle', label: '待机', emoji: '🙂' },
  { id: 'happy', label: '开心', emoji: '😄' },
  { id: 'surprised', label: '惊讶', emoji: '😮' },
  { id: 'think', label: '思考', emoji: '🤔' },
  { id: 'celebrate', label: '庆祝', emoji: '🎉' }
];

export interface FamilySkin {
  characterId: string;
  worldId: string;
  images: Partial<Record<FamilySkinState, string>>;
  updatedAt: string;
}

export interface FamilySkinPack {
  app: 'math-adventure-island';
  kind: 'family-character-pack';
  version: 1;
  exportedAt: string;
  skins: FamilySkin[];
}

const DB_NAME = 'math_adventure_island_family_v1';
const DB_VERSION = 1;
const STORE = 'character_skins';
const ENABLED_KEY = 'math_adventure_island_family_skins_v1';
const MAX_EDGE = 512;
const MAX_PACK_BYTES = 12 * 1024 * 1024;

type Cache = Record<string, FamilySkin>;
let cache: Cache | null = null;
let loading: Promise<Cache> | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeFamilySkins(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'characterId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readAll(): Promise<Cache> {
  const db = await openDb();
  if (!db) return {};
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const store = tx.objectStore(STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const out: Cache = {};
        (req.result as FamilySkin[]).forEach((skin) => {
          if (skin && skin.characterId) out[skin.characterId] = skin;
        });
        resolve(out);
      };
      req.onerror = () => resolve({});
    } catch {
      resolve({});
    }
  });
}

export async function loadFamilySkins(force = false): Promise<Cache> {
  if (cache && !force) return cache;
  if (loading && !force) return loading;
  loading = readAll().then((all) => {
    cache = all;
    loading = null;
    return all;
  });
  return loading;
}

export function getCachedFamilySkins(): Cache {
  return cache ?? {};
}

async function putSkin(skin: FamilySkin): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(skin);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function deleteSkinRow(characterId: string): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(characterId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/** 浏览器内缩放图片，返回压缩后的 data URL（不上传、不落 public/） */
export function resizeImageFile(file: File, maxEdge = MAX_EDGE): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('请选择图片文件（JPG / PNG / WebP）'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('图片超过 12MB，请先压缩后再选'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败，请重试'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('这张图片无法识别，请换一张'));
      img.onload = () => {
        try {
          const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('当前浏览器不支持图片处理'));
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const preferPng = /png|webp/i.test(file.type);
          resolve(canvas.toDataURL(preferPng ? 'image/png' : 'image/jpeg', 0.88));
        } catch {
          reject(new Error('图片处理失败，请换一张试试'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function saveFamilySkinImage(
  characterId: string,
  worldId: string,
  state: FamilySkinState,
  dataUrl: string
): Promise<void> {
  const all = await loadFamilySkins();
  const prev = all[characterId];
  const skin: FamilySkin = {
    characterId,
    worldId,
    images: { ...(prev?.images || {}), [state]: dataUrl },
    updatedAt: new Date().toISOString()
  };
  const ok = await putSkin(skin);
  if (ok) {
    cache = { ...(cache || {}), [characterId]: skin };
    setFamilySkinsEnabled(true);
    notify();
  }
}

export async function removeFamilySkinImage(
  characterId: string,
  worldId: string,
  state: FamilySkinState
): Promise<void> {
  const all = await loadFamilySkins();
  const prev = all[characterId];
  if (!prev) return;
  const nextImages = { ...prev.images };
  delete nextImages[state];
  const remaining = Object.keys(nextImages).length;
  if (remaining === 0) {
    await resetFamilySkin(characterId);
    return;
  }
  const skin: FamilySkin = {
    ...prev,
    worldId,
    images: nextImages,
    updatedAt: new Date().toISOString()
  };
  const ok = await putSkin(skin);
  if (ok) {
    cache = { ...(cache || {}), [characterId]: skin };
    notify();
  }
}

/** 恢复该角色的原创 SVG 角色（删除全部家庭素材） */
export async function resetFamilySkin(characterId: string): Promise<void> {
  await deleteSkinRow(characterId);
  if (cache) {
    const next = { ...cache };
    delete next[characterId];
    cache = next;
  }
  notify();
}

export async function resetAllFamilySkins(): Promise<void> {
  const all = await loadFamilySkins();
  await Promise.all(Object.keys(all).map((id) => deleteSkinRow(id)));
  cache = {};
  setFamilySkinsEnabled(false);
  notify();
}

export function isFamilySkinsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ENABLED_KEY) === '1';
  } catch {
    return false;
  }
}

export function setFamilySkinsEnabled(on: boolean): void {
  try {
    window.localStorage.setItem(ENABLED_KEY, on ? '1' : '0');
  } catch {
    // ignore private mode
  }
}

/** mood → 图片的兜底链：对应状态 → 待机 → 头像；都没有返回 null（走原创 SVG） */
/**
 * 状态图缺失时的回退链：当前状态 → portrait（头像兜底）→ idle（待机）→ 原创 SVG。
 * 按评审要求，portrait 是首选兜底，保证任何状态都不会出现破图。
 */
export function resolveFamilySkinSrc(
  skin: FamilySkin | undefined,
  mood: FamilySkinState
): string | null {
  if (!skin) return null;
  return skin.images[mood] || skin.images.portrait || skin.images.idle || null;
}

export async function exportFamilySkinPack(): Promise<FamilySkinPack> {
  const all = await loadFamilySkins();
  return {
    app: 'math-adventure-island',
    kind: 'family-character-pack',
    version: 1,
    exportedAt: new Date().toISOString(),
    skins: Object.values(all)
  };
}

export function parseFamilySkinPack(jsonText: string): { ok: true; pack: FamilySkinPack } | { ok: false; error: string } {
  if (jsonText.length > MAX_PACK_BYTES) {
    return { ok: false, error: '角色包超过 12MB，请减少图片数量或先压缩。' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: '文件不是合法的 JSON，请确认选的是导出的角色包。' };
  }
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: '角色包格式不正确。' };
  const pack = parsed as Partial<FamilySkinPack>;
  if (pack.app !== 'math-adventure-island' || pack.kind !== 'family-character-pack') {
    return { ok: false, error: '这不是《数学探险岛》的家庭角色包。' };
  }
  if (!Array.isArray(pack.skins)) return { ok: false, error: '角色包缺少 skins 数据。' };
  const validStates = new Set(FAMILY_SKIN_STATES.map((s) => s.id));
  const skins: FamilySkin[] = [];
  for (const raw of pack.skins) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<FamilySkin>;
    if (typeof item.characterId !== 'string' || !item.characterId.trim()) continue;
    const images: Partial<Record<FamilySkinState, string>> = {};
    const rawImages = (item.images || {}) as Record<string, unknown>;
    for (const [key, val] of Object.entries(rawImages)) {
      if (!validStates.has(key as FamilySkinState)) continue;
      if (typeof val === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(val)) {
        images[key as FamilySkinState] = val;
      }
    }
    if (Object.keys(images).length === 0) continue;
    skins.push({
      characterId: item.characterId.trim(),
      worldId: typeof item.worldId === 'string' ? item.worldId : 'number',
      images,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString()
    });
  }
  if (skins.length === 0) return { ok: false, error: '角色包里没有可用的图片。' };
  return {
    ok: true,
    pack: {
      app: 'math-adventure-island',
      kind: 'family-character-pack',
      version: 1,
      exportedAt: typeof pack.exportedAt === 'string' ? pack.exportedAt : new Date().toISOString(),
      skins
    }
  };
}

export async function importFamilySkinPack(pack: FamilySkinPack): Promise<number> {
  let count = 0;
  for (const skin of pack.skins) {
    const ok = await putSkin(skin);
    if (ok) {
      cache = { ...(cache || {}), [skin.characterId]: skin };
      count += 1;
    }
  }
  if (count > 0) {
    setFamilySkinsEnabled(true);
    notify();
  }
  return count;
}

/** React hook：订阅某个角色的家庭素材（异步从 IndexedDB 载入） */
export function useFamilySkin(characterId: string): FamilySkin | null {
  const [skin, setSkin] = useState<FamilySkin | null>(() => getCachedFamilySkins()[characterId] || null);
  useEffect(() => {
    let alive = true;
    const sync = () => {
      if (!alive) return;
      setSkin(getCachedFamilySkins()[characterId] || null);
    };
    void loadFamilySkins().then(sync);
    const unsubscribe = subscribeFamilySkins(sync);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [characterId]);
  return skin;
}