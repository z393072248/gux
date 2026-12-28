import {
  EnglishIslandProgress,
  EnglishPhraseBehavior,
  EnglishPhraseEvent,
  EnglishPhraseExposure
} from '../../types/englishIsland';

/**
 * 英语岛独立存档。
 *
 * 关键边界：
 * - 绝不写入数学存档 STORAGE_KEY ('math_adventure_island_v1')；
 * - 不读取、不迁移、不重置数学课程记录、星星、装饰和自适应状态；
 * - schemaVersion 独立为 2；V2.4.1 的 schema 1 存档会原样迁移，不丢进度。
 */
export const ENGLISH_STORAGE_KEY = 'math_adventure_island_english_v1';
export const ENGLISH_SCHEMA_VERSION = 2;
export const ENGLISH_LEVEL_COMPLETE_GAMES = 4;
const MAX_PHRASE_EVENTS = 12;

export function createDefaultEnglishProgress(): EnglishIslandProgress {
  return {
    schemaVersion: ENGLISH_SCHEMA_VERSION,
    completedLevelIds: [],
    gameStates: {},
    phraseExposure: {}
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function safeCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : 0;
}

function sanitizeGameStates(raw: unknown): EnglishIslandProgress['gameStates'] {
  if (!isRecord(raw)) return {};
  const out: EnglishIslandProgress['gameStates'] = {};
  Object.entries(raw).forEach(([gameId, value]) => {
    if (!gameId || !isRecord(value)) return;
    const playCount = safeCount(value.playCount);
    const completed = value.completed === true;
    const lastPlayedAt = typeof value.lastPlayedAt === 'string' ? value.lastPlayedAt : undefined;
    if (!completed && playCount === 0) return;
    out[gameId] = {
      playCount,
      completed,
      ...(lastPlayedAt ? { lastPlayedAt } : {})
    };
  });
  return out;
}

function sanitizeBehavior(value: unknown): EnglishPhraseBehavior | undefined {
  return value === 'heard' || value === 'selected' || value === 'used' ? value : undefined;
}

function sanitizeEvents(raw: unknown): EnglishPhraseEvent[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .map((event) => {
      const behavior = sanitizeBehavior(event.behavior);
      if (
        typeof event.phraseId !== 'string' ||
        typeof event.levelId !== 'string' ||
        typeof event.gameId !== 'string' ||
        typeof event.at !== 'string' ||
        !behavior
      ) {
        return null;
      }
      return {
        phraseId: event.phraseId,
        levelId: event.levelId,
        gameId: event.gameId,
        behavior,
        at: event.at,
        count: safeCount(event.count)
      } satisfies EnglishPhraseEvent;
    })
    .filter((event): event is EnglishPhraseEvent => Boolean(event))
    .slice(-MAX_PHRASE_EVENTS);
}

function sanitizePhraseExposure(raw: unknown): EnglishIslandProgress['phraseExposure'] {
  if (!isRecord(raw)) return {};
  const out: EnglishIslandProgress['phraseExposure'] = {};
  Object.entries(raw).forEach(([phraseId, value]) => {
    if (!phraseId || !isRecord(value)) return;

    // V2.4.1 只有 listenCount / choiceCount / rolePlayCount；
    // V2.4.2 增加 heardCount / selectedCount / usedCount，旧字段继续保留。
    const listenCount = safeCount(value.listenCount);
    const choiceCount = safeCount(value.choiceCount);
    const rolePlayCount = safeCount(value.rolePlayCount);
    const next: EnglishPhraseExposure = {
      listenCount,
      choiceCount,
      rolePlayCount,
      heardCount: Math.max(safeCount(value.heardCount), listenCount),
      selectedCount: Math.max(safeCount(value.selectedCount), choiceCount),
      usedCount: Math.max(safeCount(value.usedCount), rolePlayCount)
    };
    if (typeof value.lastSeenAt === 'string') next.lastSeenAt = value.lastSeenAt;
    if (typeof value.lastLevelId === 'string') next.lastLevelId = value.lastLevelId;
    if (typeof value.lastGameId === 'string') next.lastGameId = value.lastGameId;
    const lastBehavior = sanitizeBehavior(value.lastBehavior);
    if (lastBehavior) next.lastBehavior = lastBehavior;
    const events = sanitizeEvents(value.events);
    if (events.length > 0) next.events = events;
    out[phraseId] = next;
  });
  return out;
}

/** 只解析英语岛自己的存档；任何异常都回到空白英语岛进度，不影响数学岛。 */
export function normalizeEnglishProgress(raw: unknown): EnglishIslandProgress {
  const fallback = createDefaultEnglishProgress();
  if (!isRecord(raw) || (raw.schemaVersion !== 1 && raw.schemaVersion !== 2)) return fallback;

  const completedLevelIds = Array.isArray(raw.completedLevelIds)
    ? Array.from(new Set(raw.completedLevelIds.filter((id): id is string => typeof id === 'string' && id.length > 0)))
    : [];
  const lastPlayedLevelId = typeof raw.lastPlayedLevelId === 'string' && raw.lastPlayedLevelId.length > 0
    ? raw.lastPlayedLevelId
    : undefined;

  return {
    schemaVersion: ENGLISH_SCHEMA_VERSION,
    completedLevelIds,
    gameStates: sanitizeGameStates(raw.gameStates),
    phraseExposure: sanitizePhraseExposure(raw.phraseExposure),
    ...(lastPlayedLevelId ? { lastPlayedLevelId } : {})
  };
}

export function loadEnglishProgress(): EnglishIslandProgress {
  try {
    if (typeof window === 'undefined') return createDefaultEnglishProgress();
    const raw = window.localStorage.getItem(ENGLISH_STORAGE_KEY);
    if (!raw) return createDefaultEnglishProgress();
    return normalizeEnglishProgress(JSON.parse(raw));
  } catch {
    return createDefaultEnglishProgress();
  }
}

export function saveEnglishProgress(progress: EnglishIslandProgress): EnglishIslandProgress {
  const normalized = normalizeEnglishProgress(progress);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ENGLISH_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // 隐私模式或存储已满时保持内存态可玩，绝不触碰数学存档。
  }
  return normalized;
}

/**
 * 记录一次游戏完成。playCount 表示真实完成次数，不做“答对即掌握”的推断。
 * 同一关卡完成 4/6 即可点亮；重复完成不会重复加入 completedLevelIds。
 */
export function markEnglishGameCompleted(
  progress: EnglishIslandProgress,
  levelId: string,
  gameId: string,
  levelGameIds: string[],
  now: string = new Date().toISOString()
): EnglishIslandProgress {
  if (!levelId || !gameId || !levelGameIds.includes(gameId)) return progress;

  const base = normalizeEnglishProgress(progress);
  const previous = base.gameStates[gameId];
  const nextGameStates: EnglishIslandProgress['gameStates'] = {
    ...base.gameStates,
    [gameId]: {
      playCount: (previous?.playCount ?? 0) + 1,
      completed: true,
      lastPlayedAt: now
    }
  };

  const completedCount = levelGameIds.filter((id) => nextGameStates[id]?.completed).length;
  const completedLevelIds = [...base.completedLevelIds];
  if (completedCount >= ENGLISH_LEVEL_COMPLETE_GAMES && !completedLevelIds.includes(levelId)) {
    completedLevelIds.push(levelId);
  }

  return {
    ...base,
    completedLevelIds,
    gameStates: nextGameStates,
    lastPlayedLevelId: levelId
  };
}

export function countCompletedGames(progress: EnglishIslandProgress, levelGameIds: string[]): number {
  return levelGameIds.filter((id) => progress.gameStates[id]?.completed).length;
}

export interface EnglishPhraseContext {
  levelId?: string;
  gameId?: string;
  text?: string;
  audioId?: string;
}

type LegacyPhraseBehavior = 'listen' | 'choice' | 'role-play';

function normalizeBehavior(behavior: EnglishPhraseBehavior | LegacyPhraseBehavior): EnglishPhraseBehavior | null {
  if (behavior === 'heard' || behavior === 'listen') return 'heard';
  if (behavior === 'selected' || behavior === 'choice') return 'selected';
  if (behavior === 'used' || behavior === 'role-play') return 'used';
  return null;
}

/**
 * 只在真实学习行为发生后记录：
 * - heard：音频自然播放完成；
 * - selected：孩子在题目里作出选择；
 * - used：孩子在排序/角色扮演/表达任务里使用了该表达。
 *
 * 页面加载、音频预取、仅渲染题目都不会调用本函数。
 * 事件保留关卡、游戏、时间与累计次数，最多保留最近 12 条，避免存档无限增长。
 */
export function recordEnglishPhraseExposure(
  progress: EnglishIslandProgress,
  phraseId: string,
  behavior: EnglishPhraseBehavior | LegacyPhraseBehavior,
  context: EnglishPhraseContext | string = {},
  now: string = new Date().toISOString()
): EnglishIslandProgress {
  if (!phraseId) return progress;
  const normalizedBehavior = normalizeBehavior(behavior);
  if (!normalizedBehavior) return progress;

  // 兼容旧调用方式：第 4 个参数曾直接传时间字符串。
  const phraseContext: EnglishPhraseContext = typeof context === 'string' ? {} : context;
  const seenAt = typeof context === 'string' ? context : now;
  const base = normalizeEnglishProgress(progress);
  const previous = base.phraseExposure[phraseId] ?? {
    listenCount: 0,
    choiceCount: 0,
    rolePlayCount: 0,
    heardCount: 0,
    selectedCount: 0,
    usedCount: 0
  };

  const next: EnglishPhraseExposure = {
    ...previous,
    listenCount: previous.listenCount,
    choiceCount: previous.choiceCount,
    rolePlayCount: previous.rolePlayCount,
    heardCount: previous.heardCount ?? previous.listenCount,
    selectedCount: previous.selectedCount ?? previous.choiceCount,
    usedCount: previous.usedCount ?? previous.rolePlayCount,
    lastSeenAt: seenAt,
    lastBehavior: normalizedBehavior
  };

  let count = 0;
  if (normalizedBehavior === 'heard') {
    next.listenCount += 1;
    next.heardCount = (next.heardCount ?? 0) + 1;
    count = next.heardCount;
  } else if (normalizedBehavior === 'selected') {
    next.choiceCount += 1;
    next.selectedCount = (next.selectedCount ?? 0) + 1;
    count = next.selectedCount;
  } else {
    next.rolePlayCount += 1;
    next.usedCount = (next.usedCount ?? 0) + 1;
    count = next.usedCount;
  }

  if (phraseContext.levelId) next.lastLevelId = phraseContext.levelId;
  if (phraseContext.gameId) next.lastGameId = phraseContext.gameId;

  const event: EnglishPhraseEvent = {
    phraseId,
    levelId: phraseContext.levelId || '',
    gameId: phraseContext.gameId || '',
    behavior: normalizedBehavior,
    at: seenAt,
    count
  };
  next.events = [...(previous.events ?? []), event].slice(-MAX_PHRASE_EVENTS);

  return {
    ...base,
    phraseExposure: {
      ...base.phraseExposure,
      [phraseId]: next
    }
  };
}