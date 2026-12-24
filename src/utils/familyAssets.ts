import { useEffect, useState } from 'react';
import { FAMILY_WORLDS } from '../data/familyWorlds';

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
const MAX_PACK_SKINS = 40;
const MAX_IMAGES_PER_CHARACTER = FAMILY_SKIN_STATES.length;
const MAX_DATA_URL_CHARS = 900_000;

/** 角色 → 所属世界：角色包只能包含当前角色库里真实存在、且世界匹配的记录 */
const CHARACTER_WORLD = new Map<string, string>();
Object.values(FAMILY_WORLDS).forEach((world) => {
  world.characters.forEach((character) => CHARACTER_WORLD.set(character.id, world.id));
});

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
      let out: Cache = {};
      req.onsuccess = () => {
        (req.result as FamilySkin[]).forEach((skin) => {
          if (skin && skin.characterId) out[skin.characterId] = skin;
        });
      };
      tx.oncomplete = () => {
        db.close();
        resolve(out);
      };
      tx.onerror = () => {
        db.close();
        resolve({});
      };
      tx.onabort = () => {
        db.close();
        resolve({});
      };
    } catch {
      db.close();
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
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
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
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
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
  if (!ok) {
    throw new Error('图片没有保存成功，请检查设备存储空间或浏览器权限。');
  }
  cache = { ...(cache || {}), [characterId]: skin };
  setFamilySkinsEnabled(true);
  notify();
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
  if (!ok) {
    throw new Error('移除图片失败，原图片仍然保留，请重试。');
  }
  cache = { ...(cache || {}), [characterId]: skin };
  notify();
}

/** 恢复该角色的原创 SVG 角色（删除全部家庭素材） */
export async function resetFamilySkin(characterId: string): Promise<void> {
  const ok = await deleteSkinRow(characterId);
  if (!ok) {
    throw new Error('恢复默认角色失败，请重试。');
  }
  if (cache) {
    const next = { ...cache };
    delete next[characterId];
    cache = next;
  }
  notify();
}

export async function resetAllFamilySkins(): Promise<void> {
  const all = await loadFamilySkins();
  const results = await Promise.all(
    Object.keys(all).map(async (id) => ({ id, ok: await deleteSkinRow(id) }))
  );
  const failed = results.filter((r) => !r.ok);
  if (failed.length > 0) {
    // 不把缓存清空：删除失败的角色必须继续显示，避免“界面说恢复了、实际还在”。
    results
      .filter((r) => r.ok)
      .forEach(({ id }) => {
        if (cache) {
          const next = { ...cache };
          delete next[id];
          cache = next;
        }
      });
    notify();
    throw new Error(`有 ${failed.length} 个角色恢复失败，请重试。`);
  }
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
  if (pack.version !== 1) {
    return { ok: false, error: `不支持的角色包版本：${String(pack.version)}，请使用当前版本导出的文件。` };
  }
  if (!Array.isArray(pack.skins) || pack.skins.length === 0) {
    return { ok: false, error: '角色包缺少 skins 数据。' };
  }
  if (pack.skins.length > MAX_PACK_SKINS) {
    return { ok: false, error: `角色包角色数超过上限 ${MAX_PACK_SKINS}。` };
  }

  const validStates = new Set<string>(FAMILY_SKIN_STATES.map((s) => s.id));
  const skins: FamilySkin[] = [];
  const seenCharacters = new Set<string>();
  let totalImages = 0;

  for (const raw of pack.skins) {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: '角色包里有无法识别的角色记录。' };
    }
    const item = raw as Partial<FamilySkin>;
    const characterId = typeof item.characterId === 'string' ? item.characterId.trim() : '';
    if (!characterId || !CHARACTER_WORLD.has(characterId)) {
      return { ok: false, error: `角色包里包含未知角色：${characterId || '(空)'}。` };
    }
    if (seenCharacters.has(characterId)) {
      return { ok: false, error: `角色包里重复出现角色：${characterId}。` };
    }
    seenCharacters.add(characterId);

    const expectedWorld = CHARACTER_WORLD.get(characterId);
    if (typeof item.worldId !== 'string' || item.worldId !== expectedWorld) {
      return { ok: false, error: `角色 ${characterId} 的世界不匹配，应为 ${expectedWorld}。` };
    }
    if (!item.images || typeof item.images !== 'object' || Array.isArray(item.images)) {
      return { ok: false, error: `角色 ${characterId} 缺少 images 对象。` };
    }

    const images: Partial<Record<FamilySkinState, string>> = {};
    const entries = Object.entries(item.images as Record<string, unknown>);
    if (entries.length === 0) {
      return { ok: false, error: `角色 ${characterId} 没有任何图片。` };
    }
    if (entries.length > MAX_IMAGES_PER_CHARACTER) {
      return { ok: false, error: `角色 ${characterId} 的图片状态超过 ${MAX_IMAGES_PER_CHARACTER} 个。` };
    }
    for (const [key, val] of entries) {
      if (!validStates.has(key)) {
        return { ok: false, error: `角色 ${characterId} 包含未知状态：${key}。` };
      }
      if (typeof val !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) {
        return { ok: false, error: `角色 ${characterId} 的 ${key} 图片不是合法的 Data URL。` };
      }
      if (val.length > MAX_DATA_URL_CHARS) {
        return { ok: false, error: `角色 ${characterId} 的 ${key} 图片过大，请重新导入压缩后再导出。` };
      }
      images[key as FamilySkinState] = val;
      totalImages += 1;
    }

    skins.push({
      characterId,
      worldId: expectedWorld as string,
      images,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString()
    });
  }

  if (totalImages > MAX_PACK_SKINS * MAX_IMAGES_PER_CHARACTER) {
    return { ok: false, error: '角色包图片总数超过上限，请减少角色或状态数量。' };
  }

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
    if (!ok) {
      if (count > 0) {
        setFamilySkinsEnabled(true);
        notify();
      }
      throw new Error('角色包导入中断：有图片没有写入本机，请检查存储空间后重试。');
    }
    cache = { ...(cache || {}), [skin.characterId]: skin };
    count += 1;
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