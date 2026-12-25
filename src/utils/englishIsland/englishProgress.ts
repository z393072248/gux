import {
  EnglishIslandProgress,
  EnglishPhraseExposure
} from '../../types/englishIsland';

/**
 * 英语岛独立存档。
 *
 * 关键边界：
 * - 绝不写入数学存档 STORAGE_KEY ('math_adventure_island_v1')；
 * - 不读取、不迁移、不重置数学课程记录、星星、装饰和自适应状态；
 * - schemaVersion 独立为 1，后续扩展英语岛时单独迁移。
 */
export const ENGLISH_STORAGE_KEY = 'math_adventure_island_english_v1';
export const ENGLISH_SCHEMA_VERSION = 1;
export const ENGLISH_LEVEL_COMPLETE_GAMES = 4;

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

function sanitizeGameStates(raw: unknown): EnglishIslandProgress['gameStates'] {
  if (!isRecord(raw)) return {};
  const out: EnglishIslandProgress['gameStates'] = {};
  Object.entries(raw).forEach(([gameId, value]) => {
    if (!gameId || !isRecord(value)) return;
    const playCount = typeof value.playCount === 'number' && Number.isFinite(value.playCount)
      ? Math.max(0, Math.floor(value.playCount))
      : 0;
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

function sanitizePhraseExposure(raw: unknown): EnglishIslandProgress['phraseExposure'] {
  if (!isRecord(raw)) return {};
  const out: EnglishIslandProgress['phraseExposure'] = {};
  Object.entries(raw).forEach(([phraseId, value]) => {
    if (!phraseId || !isRecord(value)) return;
    const next: EnglishPhraseExposure = {
      listenCount: typeof value.listenCount === 'number' && Number.isFinite(value.listenCount)
        ? Math.max(0, Math.floor(value.listenCount))
        : 0,
      choiceCount: typeof value.choiceCount === 'number' && Number.isFinite(value.choiceCount)
        ? Math.max(0, Math.floor(value.choiceCount))
        : 0,
      rolePlayCount: typeof value.rolePlayCount === 'number' && Number.isFinite(value.rolePlayCount)
        ? Math.max(0, Math.floor(value.rolePlayCount))
        : 0
    };
    if (typeof value.lastSeenAt === 'string') next.lastSeenAt = value.lastSeenAt;
    out[phraseId] = next;
  });
  return out;
}

/** 只解析英语岛自己的存档；任何异常都回到空白英语岛进度，不影响数学岛。 */
export function normalizeEnglishProgress(raw: unknown): EnglishIslandProgress {
  const fallback = createDefaultEnglishProgress();
  if (!isRecord(raw) || raw.schemaVersion !== ENGLISH_SCHEMA_VERSION) return fallback;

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

  const previous = progress.gameStates[gameId];
  const nextGameStates: EnglishIslandProgress['gameStates'] = {
    ...progress.gameStates,
    [gameId]: {
      playCount: (previous?.playCount ?? 0) + 1,
      completed: true,
      lastPlayedAt: now
    }
  };

  const completedCount = levelGameIds.filter((id) => nextGameStates[id]?.completed).length;
  const completedLevelIds = [...progress.completedLevelIds];
  if (completedCount >= ENGLISH_LEVEL_COMPLETE_GAMES && !completedLevelIds.includes(levelId)) {
    completedLevelIds.push(levelId);
  }

  return {
    ...progress,
    completedLevelIds,
    gameStates: nextGameStates,
    lastPlayedLevelId: levelId
  };
}

export function countCompletedGames(progress: EnglishIslandProgress, levelGameIds: string[]): number {
  return levelGameIds.filter((id) => progress.gameStates[id]?.completed).length;
}

export function recordEnglishPhraseExposure(
  progress: EnglishIslandProgress,
  phraseId: string,
  kind: 'listen' | 'choice' | 'role-play',
  now: string = new Date().toISOString()
): EnglishIslandProgress {
  if (!phraseId) return progress;
  const previous = progress.phraseExposure[phraseId] ?? {
    listenCount: 0,
    choiceCount: 0,
    rolePlayCount: 0
  };
  const next: EnglishPhraseExposure = { ...previous, lastSeenAt: now };
  if (kind === 'listen') next.listenCount += 1;
  if (kind === 'choice') next.choiceCount += 1;
  if (kind === 'role-play') next.rolePlayCount += 1;
  return {
    ...progress,
    phraseExposure: {
      ...progress.phraseExposure,
      [phraseId]: next
    }
  };
}