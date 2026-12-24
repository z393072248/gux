import {
  AdaptiveLevel,
  LessonCompletionRecord,
  ModuleAdaptiveState,
  ModuleId,
  TaskEngineType
} from '../types/curriculum';

/** 与课程数据解耦：NG 前缀即成长世界课程 */
export function isGrowthLessonId(lessonId: string): boolean {
  return lessonId.startsWith('NG');
}

/**
 * V2.3.3：把「一节课结束后如何推进自适应状态」抽成纯函数。
 * 只处理完成列表、掌握引擎、连续独立、迁移通过与巩固标记；
 * 绝不增加星星、装饰品或写入学习历史，便于旧档回放时不重复发奖励。
 */
export function advanceAdaptiveState(
  state: ModuleAdaptiveState,
  record: LessonCompletionRecord
): ModuleAdaptiveState {
  const next: ModuleAdaptiveState = { ...state };

  const completedSet = new Set(next.completedLessonIds);
  completedSet.add(record.lessonId);
  next.completedLessonIds = Array.from(completedSet);

  const engineSet = new Set<TaskEngineType>(next.enginesMastered);
  record.taskRecords.forEach((tr) => {
    if (tr.completedIndependently) engineSet.add(tr.engine);
  });
  next.enginesMastered = Array.from(engineSet);

  const independenceRatio =
    record.totalTasks > 0 ? record.independentTasks / record.totalTasks : 0;
  const heavySupportNeeded =
    record.hintedTasks >= Math.ceil(record.totalTasks * 0.5) ||
    record.multiAttemptTasks >= Math.ceil(record.totalTasks * 0.5) ||
    record.transferStatus === 'needs-practice';

  if (record.transferStatus === 'passed') {
    next.transferPassedCount += 1;
  }

  const qualifiesForStreak =
    independenceRatio >= 0.75 && record.transferStatus === 'passed';

  if (qualifiesForStreak) {
    next.independentStreak += 1;
    next.needsConsolidation = false;
  } else {
    next.independentStreak = 0;
    next.needsConsolidation = heavySupportNeeded;
  }

  let nextLevel = next.level;
  if (
    next.level < 4 &&
    next.independentStreak >= 2 &&
    next.transferPassedCount >= next.level &&
    (next.enginesMastered.length >= 2 ||
      next.completedLessonIds.length >= next.level + 1)
  ) {
    nextLevel = (next.level + 1) as AdaptiveLevel;
    next.independentStreak = 0;
  }
  next.level = nextLevel;

  return next;
}

export function qualifiesForIndependentStreak(
  record: LessonCompletionRecord
): boolean {
  const ratio =
    record.totalTasks > 0 ? record.independentTasks / record.totalTasks : 0;
  return ratio >= 0.75 && record.transferStatus === 'passed';
}

/**
 * 合并多标签快照后重算连续独立次数：从最新记录往回数，
 * 遇到第一节未达「独立 + 迁移通过」的课就停止。
 * 不再对两个快照取 max，避免旧快照的 3 次覆盖新快照已重置的 0 次。
 */
export function computeIndependentStreak(
  history: LessonCompletionRecord[],
  moduleId: string,
  growth: boolean
): number {
  const ordered = [...history]
    .filter(
      (h) =>
        h.moduleId === moduleId &&
        isGrowthLessonId(h.lessonId) === growth
    )
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  let streak = 0;
  for (const record of ordered) {
    if (!qualifiesForIndependentStreak(record)) break;
    streak += 1;
  }
  return streak;
}

/**
 * V2.3.4：按某一条线（经典 / 成长）的历史记录，从保守起点重放自适应状态。
 * 只重放 advanceAdaptiveState，不增加星星、装饰品或重复课程奖励。
 * completedFallbackIds / enginesFallback 用于历史被截断时保留已完成事实，
 * 但不会伪造独立连胜或等级。
 */
export function replayModuleAdaptiveState(
  history: LessonCompletionRecord[],
  moduleId: ModuleId,
  growth: boolean,
  completedFallbackIds: string[],
  enginesFallback: TaskEngineType[]
): ModuleAdaptiveState {
  let state: ModuleAdaptiveState = {
    level: 1,
    completedLessonIds: [...new Set(completedFallbackIds)],
    independentStreak: 0,
    transferPassedCount: 0,
    enginesMastered: [...new Set(enginesFallback)],
    needsConsolidation: false
  };

  const ordered = history
    .filter(
      (h) =>
        h.moduleId === moduleId &&
        isGrowthLessonId(h.lessonId) === growth
    )
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt));

  for (const record of ordered) {
    state = advanceAdaptiveState(state, record);
  }
  return state;
}

const MODULE_IDS: ModuleId[] = ['number', 'pattern', 'logic', 'space', 'life', 'shanhai'];

function createConservativeSeed(base: ModuleAdaptiveState): ModuleAdaptiveState {
  // 保留已经落盘的完成记录，但自适应指标从保守起点重建：
  // 历史不足时不伪造等级，宁可回到 L1，也不虚报孩子已掌握。
  return {
    level: 1,
    completedLessonIds: [...base.completedLessonIds],
    independentStreak: 0,
    transferPassedCount: 0,
    enginesMastered: [],
    needsConsolidation: false
  };
}

/**
 * V2.3.3：用 lessonHistory 回放重建经典 / 成长两套自适应状态。
 * 只调用纯函数 advanceAdaptiveState，不增加星星和装饰品，不重复发课程奖励。
 */
export function rebuildAdaptiveStatesFromHistory(
  history: LessonCompletionRecord[],
  classicBase: Record<ModuleId, ModuleAdaptiveState>,
  growthBase: Record<ModuleId, ModuleAdaptiveState>
): {
  classic: Record<ModuleId, ModuleAdaptiveState>;
  growth: Record<ModuleId, ModuleAdaptiveState>;
} {
  const classic = {} as Record<ModuleId, ModuleAdaptiveState>;
  const growth = {} as Record<ModuleId, ModuleAdaptiveState>;
  for (const modId of MODULE_IDS) {
    classic[modId] = createConservativeSeed(classicBase[modId]);
    growth[modId] = createConservativeSeed(growthBase[modId]);
  }

  const ordered = [...history].sort(
    (a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt)
  );
  for (const record of ordered) {
    const moduleId = record.moduleId;
    if (!MODULE_IDS.includes(moduleId)) continue;
    if (isGrowthLessonId(record.lessonId)) {
      growth[moduleId] = advanceAdaptiveState(growth[moduleId], record);
    } else {
      classic[moduleId] = advanceAdaptiveState(classic[moduleId], record);
    }
  }

  return { classic, growth };
}