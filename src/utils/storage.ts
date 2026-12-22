import {
  AdaptiveLevel,
  AppProgressData,
  ExpressionLevel,
  LessonCompletionRecord,
  ModuleAdaptiveState,
  ModuleId,
  TaskAttemptRecord,
  TaskEngineType,
  ThinkingLabNote,
  TransferStatus
} from '../types/curriculum';

const STORAGE_KEY = 'math_adventure_island_v1';
export const CURRENT_SCHEMA_VERSION = 3;

const VALID_MODULES: ModuleId[] = ['number', 'pattern', 'logic', 'space', 'life', 'shanhai'];
const VALID_ENGINES: TaskEngineType[] = [
  'choice',
  'quantity',
  'sort-order',
  'shape-puzzle',
  'grid-path',
  'thinking-lab',
  'chase-maze'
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
    lastPlayedDate: null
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
  return {
    ok: true,
    value: {
      taskId: item.taskId.trim(),
      engine: item.engine as TaskEngineType,
      attempts: Math.floor(item.attempts),
      usedHint: Boolean(item.usedHint),
      completedIndependently: Boolean(item.completedIndependently),
      isTransfer: Boolean(item.isTransfer),
      timestamp: item.timestamp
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
      taskRecords: parsedTasks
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
      lessonHistory: validHistory.slice(0, 200),
      labNotes: validLabNotes.slice(0, 100),
      lastPlayedDate: isValidIsoDateString(input.lastPlayedDate) ? input.lastPlayedDate : null
    }
  };
}

export function loadProgress(): AppProgressData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed: unknown = JSON.parse(raw);
    const res = validateAndMigrateProgress(parsed, false);
    return res.ok ? res.data : createDefaultProgress();
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(data: AppProgressData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors in private browsing
  }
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
