import {
  AdaptiveLevel,
  AppProgressData,
  ExpressionLevel,
  LessonCompletionRecord,
  MathStrategy,
  ModuleAdaptiveState,
  ModuleId,
  ObservedStrategy,
  TaskAttemptRecord,
  TaskEngineType,
  ThinkingLabNote,
  TransferStatus
} from '../types/curriculum';
import {
  isGrowthLessonId,
  rebuildAdaptiveStatesFromHistory,
  replayModuleAdaptiveState
} from './adaptiveState';

export const STORAGE_KEY = 'math_adventure_island_v1';
/** V2.3.2：schema v4 新增成长世界独立自适应状态与「建议/实际策略」分离字段 */
export const CURRENT_SCHEMA_VERSION = 4;

const VALID_MODULES: ModuleId[] = ['number', 'pattern', 'logic', 'space', 'life', 'shanhai'];
const VALID_ENGINES: TaskEngineType[] = [
  'choice',
  'quantity',
  'sort-order',
  'shape-puzzle',
  'grid-path',
  'thinking-lab',
  'chase-maze',
  'make-ten',
  'number-jump',
  'code-lock'
];
const VALID_STRATEGIES: MathStrategy[] = ['direct-count', 'decompose', 'make-ten', 'inverse', 'mixed'];
const VALID_OBSERVED_STRATEGIES: ObservedStrategy[] = [
  'make-ten',
  'flat-ten',
  'break-ten',
  'mixed-split',
  'direct-count',
  'inverse',
  'unknown'
];
const VALID_TRANSFER_STATUSES: TransferStatus[] = ['passed', 'needs-practice', 'not-tested'];
const VALID_EXPRESSION_LEVELS: ExpressionLevel[] = ['explained', 'demonstrated', 'guided', 'skipped'];

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidIsoDateString(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim().length < 8) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

function isFiniteNonNeg(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function createDefaultModuleState(): ModuleAdaptiveState {
  return {
    level: 1,
    completedLessonIds: [],
    independentStreak: 0,
    transferPassedCount: 0,
    enginesMastered: [],
    needsConsolidation: false
  };
}

export function createDefaultProgress(): AppProgressData {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    stars: 0,
    unlockedDecorations: [],
    soundEnabled: true,
    speechEnabled: true,
    dailyGoalMinutes: 15,
    moduleStates: {
      number: createDefaultModuleState(),
      pattern: createDefaultModuleState(),
      logic: createDefaultModuleState(),
      space: createDefaultModuleState(),
      life: createDefaultModuleState(),
      shanhai: createDefaultModuleState()
    },
    lessonHistory: [],
    labNotes: [],
    lastPlayedDate: null,
    growthModuleStates: {
      number: createDefaultModuleState(),
      pattern: createDefaultModuleState(),
      logic: createDefaultModuleState(),
      space: createDefaultModuleState(),
      life: createDefaultModuleState(),
      shanhai: createDefaultModuleState()
    }
  };
}

function validateTaskAttempt(
  item: unknown,
  index: number
): { ok: true; value: TaskAttemptRecord } | { ok: false; error: string } {
  if (!isRecord(item)) return { ok: false, error: `任务记录第 ${index + 1} 项不是合法对象。` };
  if (typeof item.taskId !== 'string' || !item.taskId.trim()) {
    return { ok: false, error: `任务记录第 ${index + 1} 项缺少合法的 taskId。` };
  }
  if (typeof item.engine !== 'string' || !VALID_ENGINES.includes(item.engine as TaskEngineType)) {
    return { ok: false, error: `任务记录第 ${index + 1} 项包含未知的 engine 类型。` };
  }
  if (!isFiniteNonNeg(item.attempts) || item.attempts < 1) {
    return { ok: false, error: `任务记录第 ${index + 1} 项的 attempts 必须为正数。` };
  }
  if (!isValidIsoDateString(item.timestamp)) {
    return { ok: false, error: `任务记录第 ${index + 1} 项缺少合法的 timestamp 日期。` };
  }
  const strategy =
    typeof item.strategy === 'string' && VALID_STRATEGIES.includes(item.strategy as MathStrategy)
      ? (item.strategy as MathStrategy)
      : undefined;
  const plannedStrategy =
    typeof item.plannedStrategy === 'string' &&
    VALID_STRATEGIES.includes(item.plannedStrategy as MathStrategy)
      ? (item.plannedStrategy as MathStrategy)
      : strategy ?? null;
  const observedRaw =
    typeof item.observedStrategy === 'string' &&
    VALID_OBSERVED_STRATEGIES.includes(item.observedStrategy as ObservedStrategy)
      ? (item.observedStrategy as ObservedStrategy)
      : undefined;
  // 关键：只有显式 strategyObserved === true 且存在有效观察值（不能是 unknown），才算「真的观察到」
  const strategyObserved =
    item.strategyObserved === true && Boolean(observedRaw) && observedRaw !== 'unknown';
  const observedStrategy: ObservedStrategy = strategyObserved ? (observedRaw as ObservedStrategy) : 'unknown';
  return {
    ok: true,
    value: {
      taskId: item.taskId.trim(),
      engine: item.engine as TaskEngineType,
      attempts: Math.floor(item.attempts),
      usedHint: Boolean(item.usedHint),
      completedIndependently: Boolean(item.completedIndependently),
      isTransfer: Boolean(item.isTransfer),
      timestamp: item.timestamp,
      ...(strategy ? { strategy } : {}),
      plannedStrategy,
      observedStrategy,
      strategyObserved
    }
  };
}

function validateHistoryItem(
  item: unknown,
  index: number
): { ok: true; value: LessonCompletionRecord } | { ok: false; error: string } {
  if (!isRecord(item)) return { ok: false, error: `学习历史第 ${index + 1} 条不是合法对象。` };
  if (typeof item.lessonId !== 'string' || !item.lessonId.trim()) {
    return { ok: false, error: `学习历史第 ${index + 1} 条缺少合法的 lessonId。` };
  }
  if (typeof item.moduleId !== 'string' || !VALID_MODULES.includes(item.moduleId as ModuleId)) {
    return { ok: false, error: `学习历史第 ${index + 1} 条包含无效的 moduleId。` };
  }
  if (!isValidIsoDateString(item.completedAt)) {
    return { ok: false, error: `学习历史第 ${index + 1} 条缺少可解析的 completedAt 日期。` };
  }
  if (!isFiniteNonNeg(item.durationSeconds)) {
    return { ok: false, error: `学习历史第 ${index + 1} 条的 durationSeconds 必须为有限非负数字。` };
  }
  if (!Array.isArray(item.taskRecords)) {
    return { ok: false, error: `学习历史第 ${index + 1} 条的 taskRecords 必须是数组。` };
  }

  const parsedTasks: TaskAttemptRecord[] = [];
  for (let i = 0; i < item.taskRecords.length; i++) {
    const res = validateTaskAttempt(item.taskRecords[i], i);
    if (!res.ok) return { ok: false, error: `学习历史第 ${index + 1} 条：${res.error}` };
    parsedTasks.push(res.value);
  }

  let transferStatus: TransferStatus = 'not-tested';
  if (
    typeof item.transferStatus === 'string' &&
    VALID_TRANSFER_STATUSES.includes(item.transferStatus as TransferStatus)
  ) {
    transferStatus = item.transferStatus as TransferStatus;
  } else if (typeof item.transferPassed === 'boolean') {
    const hasTransferTask = parsedTasks.some((t) => t.isTransfer);
    transferStatus = hasTransferTask ? (item.transferPassed ? 'passed' : 'needs-practice') : 'not-tested';
  }

  const expressionLevel: ExpressionLevel | undefined =
    typeof item.expressionLevel === 'string' &&
    VALID_EXPRESSION_LEVELS.includes(item.expressionLevel as ExpressionLevel)
      ? (item.expressionLevel as ExpressionLevel)
      : undefined;

  const totalTasks = isFiniteNonNeg(item.totalTasks) ? Math.floor(item.totalTasks) : parsedTasks.length;
  const strategiesUsed = Array.isArray(item.strategiesUsed)
    ? Array.from(
        new Set(
          item.strategiesUsed.filter(
            (s): s is MathStrategy => typeof s === 'string' && VALID_STRATEGIES.includes(s as MathStrategy)
          )
        )
      )
    : undefined;
  const parsedObserved = parsedTasks
    .filter((t) => t.strategyObserved)
    .map((t) => t.observedStrategy)
    .filter((s): s is ObservedStrategy => Boolean(s) && s !== 'unknown');
  const observedStrategies =
    parsedObserved.length > 0
      ? Array.from(new Set(parsedObserved))
      : Array.isArray(item.observedStrategies)
        ? Array.from(
            new Set(
              item.observedStrategies.filter(
                (s): s is ObservedStrategy =>
                  typeof s === 'string' && VALID_OBSERVED_STRATEGIES.includes(s as ObservedStrategy) && s !== 'unknown'
              )
            )
          )
        : undefined;

  return {
    ok: true,
    value: {
      lessonId: item.lessonId.trim(),
      lessonTitle:
        typeof item.lessonTitle === 'string' && item.lessonTitle.trim()
          ? item.lessonTitle.trim()
          : item.lessonId.trim(),
      moduleId: item.moduleId as ModuleId,
      completedAt: item.completedAt,
      durationSeconds: Math.round(item.durationSeconds),
      starsEarned: isFiniteNonNeg(item.starsEarned) ? Math.floor(item.starsEarned) : totalTasks,
      independentTasks: isFiniteNonNeg(item.independentTasks) ? Math.floor(item.independentTasks) : 0,
      hintedTasks: isFiniteNonNeg(item.hintedTasks) ? Math.floor(item.hintedTasks) : 0,
      multiAttemptTasks: isFiniteNonNeg(item.multiAttemptTasks) ? Math.floor(item.multiAttemptTasks) : 0,
      transferStatus,
      transferPassed: transferStatus === 'passed',
      expressionLevel,
      expressionNote: typeof item.expressionNote === 'string' ? item.expressionNote.slice(0, 500) : undefined,
      totalTasks,
      taskRecords: parsedTasks,
      ...(strategiesUsed && strategiesUsed.length > 0 ? { strategiesUsed } : {}),
      ...(observedStrategies && observedStrategies.length > 0 ? { observedStrategies } : {})
    }
  };
}

function validateLabNote(
  item: unknown,
  index: number
): { ok: true; value: ThinkingLabNote } | { ok: false; error: string } {
  if (!isRecord(item)) return { ok: false, error: `思考实验室记录第 ${index + 1} 条不是合法对象。` };
  if (
    typeof item.id !== 'string' ||
    !item.id.trim() ||
    typeof item.challengeId !== 'string' ||
    !item.challengeId.trim()
  ) {
    return { ok: false, error: `思考实验室记录第 ${index + 1} 条缺少 id 或 challengeId。` };
  }
  if (!isValidIsoDateString(item.createdAt)) {
    return { ok: false, error: `思考实验室记录第 ${index + 1} 条缺少合法的 createdAt 日期。` };
  }
  if (!isFiniteNonNeg(item.methodsTried)) {
    return { ok: false, error: `思考实验室记录第 ${index + 1} 条的 methodsTried 必须为有限数字。` };
  }
  const expressionLevel: ExpressionLevel | undefined =
    typeof item.expressionLevel === 'string' &&
    VALID_EXPRESSION_LEVELS.includes(item.expressionLevel as ExpressionLevel)
      ? (item.expressionLevel as ExpressionLevel)
      : undefined;

  return {
    ok: true,
    value: {
      id: item.id.trim(),
      challengeId: item.challengeId.trim(),
      challengeTitle:
        typeof item.challengeTitle === 'string' ? item.challengeTitle.trim() : item.challengeId.trim(),
      createdAt: item.createdAt,
      methodsTried: Math.floor(item.methodsTried),
      childSummary: typeof item.childSummary === 'string' ? item.childSummary.slice(0, 600) : '',
      expressionLevel,
      parentNote: typeof item.parentNote === 'string' ? item.parentNote.slice(0, 600) : ''
    }
  };
}

function validateModuleState(
  raw: unknown,
  modId: ModuleId,
  strict: boolean
): { ok: true; value: ModuleAdaptiveState } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    if (strict) return { ok: false, error: `模块 ${modId} 的状态结构缺失或不是对象。` };
    return { ok: true, value: createDefaultModuleState() };
  }
  const lvl = raw.level;
  if (strict && (typeof lvl !== 'number' || !Number.isInteger(lvl) || lvl < 1 || lvl > 4)) {
    return { ok: false, error: `模块 ${modId} 的 level 必须是 1 到 4 的整数。` };
  }
  const safeLevel = (typeof lvl === 'number' && Number.isFinite(lvl)
    ? Math.min(4, Math.max(1, Math.round(lvl)))
    : 1) as AdaptiveLevel;

  if (strict && !Array.isArray(raw.completedLessonIds)) {
    return { ok: false, error: `模块 ${modId} 的 completedLessonIds 必须是数组。` };
  }
  const completedLessonIds = Array.isArray(raw.completedLessonIds)
    ? Array.from(
        new Set(raw.completedLessonIds.filter((x): x is string => typeof x === 'string' && x.trim().length > 0))
      )
    : [];

  if (strict && raw.independentStreak !== undefined && !isFiniteNonNeg(raw.independentStreak)) {
    return { ok: false, error: `模块 ${modId} 的 independentStreak 必须为非负有限数字。` };
  }
  if (strict && raw.transferPassedCount !== undefined && !isFiniteNonNeg(raw.transferPassedCount)) {
    return { ok: false, error: `模块 ${modId} 的 transferPassedCount 必须为非负有限数字。` };
  }

  const enginesMastered = Array.isArray(raw.enginesMastered)
    ? Array.from(
        new Set(
          raw.enginesMastered.filter(
            (e): e is TaskEngineType => typeof e === 'string' && VALID_ENGINES.includes(e as TaskEngineType)
          )
        )
      )
    : [];

  return {
    ok: true,
    value: {
      level: safeLevel,
      completedLessonIds,
      independentStreak: isFiniteNonNeg(raw.independentStreak) ? Math.floor(raw.independentStreak) : 0,
      transferPassedCount: isFiniteNonNeg(raw.transferPassedCount) ? Math.floor(raw.transferPassedCount) : 0,
      enginesMastered,
      needsConsolidation: Boolean(raw.needsConsolidation)
    }
  };
}

export function validateAndMigrateProgress(
  input: unknown,
  strict: boolean
): { ok: true; data: AppProgressData } | { ok: false; error: string } {
  if (!isRecord(input)) {
    return { ok: false, error: '文件格式不正确，顶层必须是 JSON 对象。' };
  }

  if (strict) {
    if (!('moduleStates' in input) || !isRecord(input.moduleStates)) {
      return { ok: false, error: '缺少完整的 moduleStates 模块进度对象。' };
    }
    if (!('lessonHistory' in input) || !Array.isArray(input.lessonHistory)) {
      return { ok: false, error: '缺少合法的 lessonHistory 学习历史数组。' };
    }
    if (input.stars !== undefined && !isFiniteNonNeg(input.stars)) {
      return { ok: false, error: 'stars 字段必须为非负有限数字。' };
    }
    if (
      input.dailyGoalMinutes !== undefined &&
      (!isFiniteNonNeg(input.dailyGoalMinutes) || input.dailyGoalMinutes < 5 || input.dailyGoalMinutes > 60)
    ) {
      return { ok: false, error: 'dailyGoalMinutes 必须为 5 到 60 之间的有限数字。' };
    }
    if (input.labNotes !== undefined && !Array.isArray(input.labNotes)) {
      return { ok: false, error: 'labNotes 必须是数组。' };
    }
    if (
      input.lastPlayedDate !== undefined &&
      input.lastPlayedDate !== null &&
      !isValidIsoDateString(input.lastPlayedDate)
    ) {
      return { ok: false, error: 'lastPlayedDate 必须是合法日期字符串或 null。' };
    }
  }

  const base = createDefaultProgress();
  const rawModules = isRecord(input.moduleStates) ? input.moduleStates : {};
  const mergedModules = { ...base.moduleStates };
  for (const modId of VALID_MODULES) {
    // V2.2 存档迁移：旧版 v2（仅 5 模块）备份缺少 shanhai 时自动补齐默认空状态，
    // 不拒绝旧备份导入；其余模块缺失仍按严格模式报错，shanhai 若存在但结构非法也照常报错。
    if (modId === 'shanhai' && rawModules[modId] === undefined) {
      mergedModules[modId] = createDefaultModuleState();
      continue;
    }
    const res = validateModuleState(rawModules[modId], modId, strict);
    if (!res.ok) return res;
    mergedModules[modId] = res.value;
  }

  // V2.3.2：经典线 / 成长线自适应状态分桶。
  // 兼容 V2.3.0/2.3.1 存档：旧版把成长课（NGxx）完成记录混在 moduleStates 里，这里迁移到 growthModuleStates。
  const rawGrowthModules = isRecord(input.growthModuleStates) ? input.growthModuleStates : {};
  const mergedGrowthModules = { ...base.growthModuleStates };
  let legacyGrowthMigrated = false;
  for (const modId of VALID_MODULES) {
    const growthRes = validateModuleState(rawGrowthModules[modId], modId, false);
    let growthState = growthRes.ok ? growthRes.value : createDefaultModuleState();
    const legacyGrowthIds = mergedModules[modId].completedLessonIds.filter((id) => id.startsWith('NG'));
    if (legacyGrowthIds.length > 0) {
      legacyGrowthMigrated = true;
      mergedModules[modId] = {
        ...mergedModules[modId],
        completedLessonIds: mergedModules[modId].completedLessonIds.filter((id) => !id.startsWith('NG'))
      };
      growthState = {
        ...growthState,
        completedLessonIds: Array.from(new Set([...growthState.completedLessonIds, ...legacyGrowthIds]))
      };
    }
    mergedGrowthModules[modId] = growthState;
  }
  const hasLegacyGrowthShape = !isRecord(input.growthModuleStates);

  const validHistory: LessonCompletionRecord[] = [];
  if (Array.isArray(input.lessonHistory)) {
    for (let i = 0; i < input.lessonHistory.length; i++) {
      const res = validateHistoryItem(input.lessonHistory[i], i);
      if (!res.ok) {
        if (strict) return res;
        continue;
      }
      validHistory.push(res.value);
    }
  }

  const validLabNotes: ThinkingLabNote[] = [];
  if (Array.isArray(input.labNotes)) {
    for (let i = 0; i < input.labNotes.length; i++) {
      const res = validateLabNote(input.labNotes[i], i);
      if (!res.ok) {
        if (strict) return res;
        continue;
      }
      validLabNotes.push(res.value);
    }
  }

  // V2.3.3：V2.3.0/2.3.1 旧档把两条线的自适应指标混在一起。
  // 这里按 lessonHistory 按时间回放重建，只重建指标，不发星星/装饰；历史不足则保守回到 L1。
  if (legacyGrowthMigrated || hasLegacyGrowthShape) {
    const rebuilt = rebuildAdaptiveStatesFromHistory(validHistory, mergedModules, mergedGrowthModules);
    for (const modId of VALID_MODULES) {
      mergedModules[modId] = rebuilt.classic[modId];
      mergedGrowthModules[modId] = rebuilt.growth[modId];
    }
  }

  return {
    ok: true,
    data: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      stars: isFiniteNonNeg(input.stars) ? Math.floor(input.stars) : 0,
      unlockedDecorations: Array.isArray(input.unlockedDecorations)
        ? Array.from(
            new Set(
              input.unlockedDecorations.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            )
          )
        : [],
      soundEnabled: typeof input.soundEnabled === 'boolean' ? input.soundEnabled : true,
      speechEnabled: typeof input.speechEnabled === 'boolean' ? input.speechEnabled : true,
      dailyGoalMinutes: isFiniteNonNeg(input.dailyGoalMinutes)
        ? Math.min(60, Math.max(5, Math.round(input.dailyGoalMinutes)))
        : 15,
      moduleStates: mergedModules,
      growthModuleStates: mergedGrowthModules,
      lessonHistory: validHistory.slice(0, 200),
      labNotes: validLabNotes.slice(0, 100),
      lastPlayedDate: isValidIsoDateString(input.lastPlayedDate) ? input.lastPlayedDate : null
    }
  };
}

export function loadStoredProgress(): AppProgressData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const res = validateAndMigrateProgress(parsed, false);
    return res.ok ? res.data : null;
  } catch {
    return null;
  }
}

export function loadProgress(): AppProgressData {
  return loadStoredProgress() || createDefaultProgress();
}

function historyRecordKey(rec: LessonCompletionRecord): string {
  return [
    rec.lessonId,
    rec.moduleId,
    rec.completedAt,
    rec.starsEarned,
    rec.totalTasks,
    rec.taskRecords
      .map((t) => `${t.taskId}:${t.attempts}:${t.usedHint ? '1' : '0'}:${t.completedIndependently ? '1' : '0'}`)
      .join(',')
  ].join('|');
}

function latestHistoryTimestamp(
  history: LessonCompletionRecord[],
  moduleId: ModuleId,
  growth: boolean
): number {
  let latest = 0;
  for (const h of history) {
    if (h.moduleId !== moduleId || isGrowthLessonId(h.lessonId) !== growth) continue;
    const ts = Date.parse(h.completedAt);
    if (Number.isFinite(ts) && ts > latest) latest = ts;
  }
  return latest;
}

/**
 * V2.2.2 / V2.2.3 多标签页并发同步：把当前标签页的进度合并进最新本机存档。
 * 合并规则以“不丢记录 / 不重复加星”为核心：
 * - lessonHistory 按完成事件去重取并集，仅在 incoming 独有的事件上补加 starsEarned；
 * - 思考实验室笔记按 challengeId 去重，保留 createdAt 较新的一条（时间相同优先 incoming），
 *   只对 base 尚未出现的 challengeId 补 +2 星；
 * - moduleStates 合并 completedLessonIds / enginesMastered，并保留最近活跃一侧的自适应状态；
 * - unlockedDecorations 取并集，lastPlayedDate 取较新日期。
 */
export function mergeProgressSnapshots(
  base: AppProgressData,
  incoming: AppProgressData
): AppProgressData {
  const baseHistoryKeys = new Set(base.lessonHistory.map(historyRecordKey));
  const historyMap = new Map<string, LessonCompletionRecord>();
  let oldestBaseTs = Infinity;
  base.lessonHistory.forEach((rec) => {
    historyMap.set(historyRecordKey(rec), rec);
    const ts = Date.parse(rec.completedAt);
    if (Number.isFinite(ts) && ts < oldestBaseTs) oldestBaseTs = ts;
  });
  const baseAtCap = base.lessonHistory.length >= 200 && Number.isFinite(oldestBaseTs);
  let addedStars = 0;
  incoming.lessonHistory.forEach((rec) => {
    const key = historyRecordKey(rec);
    if (!baseHistoryKeys.has(key) && !historyMap.has(key)) {
      historyMap.set(key, rec);
      const recTs = Date.parse(rec.completedAt);
      const evictedFromTail = baseAtCap && Number.isFinite(recTs) && recTs < oldestBaseTs;
      if (!evictedFromTail) {
        addedStars += rec.starsEarned;
      }
    }
  });
  const lessonHistory = Array.from(historyMap.values())
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
    .slice(0, 200);

  const baseLabChallengeIds = new Set(base.labNotes.map((n) => n.challengeId));
  const incomingLabChallengeIds = new Set<string>();
  const labNotesByChallenge = new Map<string, ThinkingLabNote>();
  const putLabNote = (note: ThinkingLabNote, preferIncoming: boolean) => {
    const existing = labNotesByChallenge.get(note.challengeId);
    if (!existing) {
      labNotesByChallenge.set(note.challengeId, note);
      return;
    }
    const existingTs = Date.parse(existing.createdAt);
    const noteTs = Date.parse(note.createdAt);
    if (!Number.isFinite(noteTs)) return;
    if (!Number.isFinite(existingTs) || noteTs > existingTs || (noteTs === existingTs && preferIncoming)) {
      labNotesByChallenge.set(note.challengeId, note);
    }
  };
  base.labNotes.forEach((n) => putLabNote(n, false));
  let addedLabStars = 0;
  incoming.labNotes.forEach((n) => {
    if (!baseLabChallengeIds.has(n.challengeId) && !incomingLabChallengeIds.has(n.challengeId)) {
      addedLabStars += 2;
      incomingLabChallengeIds.add(n.challengeId);
    }
    putLabNote(n, true);
  });
  const labNotes = Array.from(labNotesByChallenge.values())
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 100);

  // V2.3.4：经典线 / 成长线统一按各自历史回放重算。
  // 关键点：
  // 1) 历史按 isGrowthLessonId 分桶，NG 课不能影响经典线的最新时间戳；
  // 2) 连续独立次数必须从回放结果取，不能取 max，也不能从升级清零前倒推；
  // 3) 无历史时才按该线最新时间戳选择快照，保留保守值。
  const mergeAdaptiveState = (modId: ModuleId, growth: boolean): ModuleAdaptiveState => {
    const baseMod = (growth ? base.growthModuleStates?.[modId] : base.moduleStates[modId])
      || createDefaultModuleState();
    const incMod = (growth ? incoming.growthModuleStates?.[modId] : incoming.moduleStates[modId])
      || createDefaultModuleState();
    const completedLessonIds = Array.from(
      new Set([...baseMod.completedLessonIds, ...incMod.completedLessonIds])
    );
    const enginesMastered = Array.from(
      new Set([...baseMod.enginesMastered, ...incMod.enginesMastered])
    );
    const baseTime = latestHistoryTimestamp(base.lessonHistory, modId, growth);
    const incTime = latestHistoryTimestamp(incoming.lessonHistory, modId, growth);
    const adaptiveSource = incTime > baseTime ? incMod : baseMod;
    const hasHistory = lessonHistory.some(
      (h) => h.moduleId === modId && isGrowthLessonId(h.lessonId) === growth
    );

    if (!hasHistory) {
      return {
        ...adaptiveSource,
        level: Math.max(baseMod.level, incMod.level) as AdaptiveLevel,
        completedLessonIds,
        enginesMastered
      };
    }

    const replayed = replayModuleAdaptiveState(
      lessonHistory,
      modId,
      growth,
      completedLessonIds,
      enginesMastered
    );
    const finalLevel = Math.max(
      replayed.level,
      baseMod.level,
      incMod.level
    ) as AdaptiveLevel;

    return {
      ...replayed,
      level: finalLevel,
      completedLessonIds,
      enginesMastered,
      // 只有回放等级就是最终等级时，才使用回放出的连续独立次数；
      // 若快照保留了更高等级，连胜一律归零，避免把升级清零前的旧连胜叠加回来。
      independentStreak:
        finalLevel === replayed.level ? replayed.independentStreak : 0,
      transferPassedCount: Math.max(
        replayed.transferPassedCount,
        baseMod.transferPassedCount,
        incMod.transferPassedCount
      ),
      needsConsolidation:
        finalLevel === replayed.level
          ? replayed.needsConsolidation
          : adaptiveSource.needsConsolidation
    };
  };

  const moduleStates = {} as Record<ModuleId, ModuleAdaptiveState>;
  const growthModuleStates = {} as Record<ModuleId, ModuleAdaptiveState>;
  for (const modId of VALID_MODULES) {
    moduleStates[modId] = mergeAdaptiveState(modId, false);
    growthModuleStates[modId] = mergeAdaptiveState(modId, true);
  }

  const dateCandidates = [base.lastPlayedDate, incoming.lastPlayedDate]
    .filter((d): d is string => Boolean(d))
    .sort();

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    stars: base.stars + addedStars + addedLabStars,
    unlockedDecorations: Array.from(new Set([...base.unlockedDecorations, ...incoming.unlockedDecorations])),
    soundEnabled: incoming.soundEnabled,
    speechEnabled: incoming.speechEnabled,
    dailyGoalMinutes: incoming.dailyGoalMinutes,
    moduleStates,
    growthModuleStates,
    lessonHistory,
    labNotes,
    lastPlayedDate: dateCandidates.length > 0 ? dateCandidates[dateCandidates.length - 1] : null
  };
}

/**
 * 保存进度并返回最终落盘数据（默认与最新本机存档合并；replace=true 用于导入/重置覆盖）。
 */
export function saveProgress(data: AppProgressData, replace = false): AppProgressData {
  let finalData = data;
  try {
    if (!replace) {
      const latest = loadStoredProgress();
      if (latest) finalData = mergeProgressSnapshots(latest, data);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(finalData));
  } catch {
    // Ignore quota errors in private browsing
  }
  return finalData;
}

export function exportProgressJson(data: AppProgressData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = getLocalDateString();
  a.href = url;
  a.download = `数学探险岛-学习记录-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function parseImportedProgress(
  jsonText: string
): { ok: true; data: AppProgressData } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    return validateAndMigrateProgress(parsed, true);
  } catch {
    return { ok: false, error: 'JSON 解析失败，请确认文件没有损坏。' };
  }
}
