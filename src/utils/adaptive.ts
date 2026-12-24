import {
  AdaptiveLevel,
  AppProgressData,
  Lesson,
  LessonCompletionRecord,
  LessonTask,
  ModuleAdaptiveState,
  ModuleId,
  TaskEngineType
} from '../types/curriculum';
import { getLocalDateString } from './storage';
import { GROWTH_LESSONS, isGrowthLesson } from '../data/growthWorld';

export const LEVEL_LABELS: Record<AdaptiveLevel, { name: string; desc: string }> = {
  1: { name: 'L1 感知', desc: '通过动手操作和直观画面建立感受' },
  2: { name: 'L2 理解', desc: '能说出原因，并在熟悉场景中灵活运用' },
  3: { name: 'L3 推理', desc: '结合多条信息思考，完成迁移任务' },
  4: { name: 'L4 挑战', desc: '主动尝试多种方法，并自己创造问题' }
};

/** 经典课 / 成长课两套独立的自适应状态（V2.3.2） */
export function getAdaptiveStateForLesson(
  progress: AppProgressData,
  lesson: Lesson
): ModuleAdaptiveState {
  const bucket = isGrowthLesson(lesson) ? progress.growthModuleStates : progress.moduleStates;
  return bucket?.[lesson.moduleId] ?? progress.moduleStates[lesson.moduleId];
}

export function getClassicModuleState(
  progress: AppProgressData,
  moduleId: ModuleId
): ModuleAdaptiveState {
  return progress.moduleStates[moduleId];
}

export function getGrowthModuleState(
  progress: AppProgressData,
  moduleId: ModuleId
): ModuleAdaptiveState {
  return progress.growthModuleStates?.[moduleId] ?? progress.moduleStates[moduleId];
}

export function updateProgressAfterLesson(
  prev: AppProgressData,
  lesson: Lesson,
  record: LessonCompletionRecord
): AppProgressData {
  const growth = isGrowthLesson(lesson);
  const sourceState = growth
    ? prev.growthModuleStates?.[lesson.moduleId] ?? prev.moduleStates[lesson.moduleId]
    : prev.moduleStates[lesson.moduleId];
  const modState = { ...sourceState };
  const completedSet = new Set(modState.completedLessonIds);
  completedSet.add(lesson.id);
  modState.completedLessonIds = Array.from(completedSet);

  const engineSet = new Set<TaskEngineType>(modState.enginesMastered);
  record.taskRecords.forEach((tr) => {
    if (tr.completedIndependently) {
      engineSet.add(tr.engine);
    }
  });
  modState.enginesMastered = Array.from(engineSet);

  const independenceRatio = record.totalTasks > 0 ? record.independentTasks / record.totalTasks : 0;
  const heavySupportNeeded =
    record.hintedTasks >= Math.ceil(record.totalTasks * 0.5) ||
    record.multiAttemptTasks >= Math.ceil(record.totalTasks * 0.5) ||
    record.transferStatus === 'needs-practice';

  if (record.transferStatus === 'passed') {
    modState.transferPassedCount += 1;
  }

  const qualifiesForStreak =
    independenceRatio >= 0.75 && record.transferStatus === 'passed';

  if (qualifiesForStreak) {
    modState.independentStreak += 1;
    modState.needsConsolidation = false;
  } else {
    modState.independentStreak = 0;
    modState.needsConsolidation = heavySupportNeeded;
  }

  let nextLevel = modState.level;
  if (
    modState.level < 4 &&
    modState.independentStreak >= 2 &&
    modState.transferPassedCount >= modState.level &&
    (modState.enginesMastered.length >= 2 || modState.completedLessonIds.length >= modState.level + 1)
  ) {
    nextLevel = (modState.level + 1) as AdaptiveLevel;
    modState.independentStreak = 0;
  }
  modState.level = nextLevel;

  const nextDecorations = Array.from(
    new Set([...prev.unlockedDecorations, lesson.rewardDecoration.id])
  );

  return {
    ...prev,
    stars: prev.stars + record.starsEarned,
    unlockedDecorations: nextDecorations,
    lastPlayedDate: getLocalDateString(),
    moduleStates: growth
      ? prev.moduleStates
      : {
          ...prev.moduleStates,
          [lesson.moduleId]: modState
        },
    growthModuleStates: growth
      ? {
          ...(prev.growthModuleStates ?? {}),
          [lesson.moduleId]: modState
        }
      : prev.growthModuleStates,
    lessonHistory: [record, ...prev.lessonHistory].slice(0, 200)
  };
}

export interface AdaptiveTaskPlan {
  orderedTasks: LessonTask[];
  autoConcreteScaffold: boolean;
  modeLabel: string;
  /** V2.3.2：当前计划使用的支架层级（L1 实物 / L2 图形 / L3 算式） */
  scaffold: 'concrete' | 'visual' | 'symbolic';
}

const CONCRETE_ENGINES: TaskEngineType[] = [
  'quantity',
  'grid-path',
  'shape-puzzle',
  'sort-order',
  'chase-maze',
  'make-ten',
  'number-jump',
  'code-lock'
];

/**
 * V2.3.2 自适应任务计划：
 * - L1 / 巩固模式：实物与动手任务优先，自动展开具象小帮手；
 * - L2：带图示（visual）的任务优先，逐步过渡到符号；
 * - L3+：保持原顺序，重点观察迁移与表达。
 * 只调整同一节课内的任务顺序与支架，不跨课程难度。
 */
export function buildAdaptiveTaskPlan(
  lesson: Lesson,
  modState: ModuleAdaptiveState
): AdaptiveTaskPlan {
  const tasks = [...lesson.tasks];
  const level = modState.level;

  if (modState.needsConsolidation || level === 1) {
    // 保持课内原有顺序：同一节课的小关卡常常前后依赖（如先搬再问剩余），
    // 强行把「动手题」提前会打乱题意。具象优先通过支架与提示实现，而不是改顺序。
    return {
      orderedTasks: tasks,
      autoConcreteScaffold: true,
      scaffold: 'concrete',
      modeLabel: modState.needsConsolidation
        ? '🌱 具象巩固模式（保持原关卡顺序，自动展示实物与辅助思路）'
        : '🧱 L1 实物操作模式（保持原关卡顺序，先摆一摆、数一数，再写算式）'
    };
  }

  if (level === 2) {
    return {
      orderedTasks: tasks,
      autoConcreteScaffold: false,
      scaffold: 'visual',
      modeLabel: '🖼️ L2 图形理解模式（保持原关卡顺序，先看图说想法，再慢慢过渡到算式）'
    };
  }

  if (level >= 3) {
    return {
      orderedTasks: tasks,
      autoConcreteScaffold: false,
      scaffold: 'symbolic',
      modeLabel: `🚀 ${LEVEL_LABELS[level].name}模式（重点观察迁移与表达思路）`
    };
  }

  return {
    orderedTasks: tasks,
    autoConcreteScaffold: false,
    scaffold: 'symbolic',
    modeLabel: `✨ ${LEVEL_LABELS[level].name}模式（由浅入深探索）`
  };
}

export interface RecommendationResult {
  lesson: Lesson;
  reason: string;
  strategy: 'consolidation' | 'level-matched' | 'cross-context-transfer' | 'revisit';
}

/**
 * V2.3.2 推荐规则（防跨难度）：
 * 1. 只推荐 recommendedLevel <= 当前模块等级 + 1 的课程，绝不通过「任意未完成」直跳更高等级；
 * 2. 巩固模式优先推荐具象任务，且难度不超过当前等级；
 * 3. 经典课与成长课分别用各自的自适应状态推荐（scope 指定，默认经典线）；
 * 4. 全部完成时在同一难度带内复习，不靠速度，也不越级。
 */
export function getRecommendedLesson(
  lessons: Lesson[],
  progress: AppProgressData,
  scope: 'classic' | 'growth' = 'classic'
): RecommendationResult {
  const pool = scope === 'growth'
    ? lessons.filter((l) => isGrowthLesson(l))
    : lessons.filter((l) => !isGrowthLesson(l));
  const ordered = [...pool].sort((a, b) => a.week - b.week || a.order - b.order);
  const stateFor = (lesson: Lesson) =>
    scope === 'growth'
      ? getGrowthModuleState(progress, lesson.moduleId)
      : progress.moduleStates[lesson.moduleId];
  const completedIds = new Set<string>();
  ordered.forEach((l) => {
    const st = stateFor(l);
    if (st.completedLessonIds.includes(l.id)) completedIds.add(l.id);
  });

  const withinCeiling = (l: Lesson, extra = 1) =>
    l.recommendedLevel <= stateFor(l).level + extra;

  const latest = progress.lessonHistory.find((h) => {
    if (scope === 'growth') return h.lessonId.startsWith('NG');
    return !h.lessonId.startsWith('NG');
  });

  if (latest) {
    const latestLesson = ordered.find((l) => l.id === latest.lessonId);
    const latestState = latestLesson ? stateFor(latestLesson) : null;
    if (latestLesson && latestState?.needsConsolidation) {
      const concreteUnfinished = ordered.find(
        (l) =>
          !completedIds.has(l.id) &&
          l.recommendedLevel <= latestState.level &&
          l.tasks.some((t) => CONCRETE_ENGINES.includes(t.engine))
      );
      if (concreteUnfinished) {
        return {
          lesson: concreteUnfinished,
          strategy: 'consolidation',
          reason: `巩固推荐：先通过动手操作课《${concreteUnfinished.title}》（匹配当前 ${LEVEL_LABELS[latestState.level].name}）稳固思路。`
        };
      }
      const concreteRevisit =
        ordered.find(
          (l) => l.id !== latest.lessonId && l.recommendedLevel <= latestState.level
        ) || latestLesson;
      return {
        lesson: concreteRevisit,
        strategy: 'consolidation',
        reason: `巩固推荐：回到具象操作课《${concreteRevisit.title}》，借助实物摆一摆加深理解（已开启具象辅助）。`
      };
    }

    if (scope === 'classic' && latestLesson && latestLesson.moduleId !== 'life') {
      const sameWeekCoreDone = ordered.filter(
        (l) => l.week === latestLesson.week && l.moduleId !== 'life' && completedIds.has(l.id)
      ).length;
      const weekLifeLesson = ordered.find(
        (l) =>
          l.week === latestLesson.week &&
          l.moduleId === 'life' &&
          !completedIds.has(l.id) &&
          withinCeiling(l)
      );
      if (sameWeekCoreDone >= 3 && weekLifeLesson) {
        return {
          lesson: weekLifeLesson,
          strategy: 'cross-context-transfer',
          reason: `生活迁移推荐：本阶段核心思路很稳啦！去智慧生活岛《${weekLifeLesson.title}》把数学用到生活场景中。`
        };
      }
    }
  }

  const levelMatched = ordered
    .filter((l) => !completedIds.has(l.id) && withinCeiling(l))
    .sort((a, b) => {
      const gapA = Math.abs(a.recommendedLevel - stateFor(a).level);
      const gapB = Math.abs(b.recommendedLevel - stateFor(b).level);
      if (gapA !== gapB) return gapA - gapB;
      return a.week - b.week || a.order - b.order;
    })[0];
  if (levelMatched) {
    const modLvl = stateFor(levelMatched).level;
    return {
      lesson: levelMatched,
      strategy: 'level-matched',
      reason: `按第 ${levelMatched.week} 周计划及当前 ${LEVEL_LABELS[modLvl].name} 推荐：${levelMatched.learningGoal}`
    };
  }

  // 不再使用「任意未完成课程」兜底：没有同级可推荐时，只在当前难度带内复习
  const recentSet = new Set(progress.lessonHistory.slice(0, 6).map((h) => h.lessonId));
  const eligibleRevisit = ordered.filter((l) => withinCeiling(l));
  const revisit =
    eligibleRevisit.find((l) => !recentSet.has(l.id)) ||
    eligibleRevisit[0] ||
    [...ordered].sort((a, b) => a.recommendedLevel - b.recommendedLevel)[0];
  return {
    lesson: revisit,
    strategy: 'revisit',
    reason: `这一难度带的课程都完成啦！可以重新挑战《${revisit.title}》，试试用不同方法并讲出思路。`
  };
}