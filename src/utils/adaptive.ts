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

export const LEVEL_LABELS: Record<AdaptiveLevel, { name: string; desc: string }> = {
  1: { name: 'L1 感知', desc: '通过动手操作和直观画面建立感受' },
  2: { name: 'L2 理解', desc: '能说出原因，并在熟悉场景中灵活运用' },
  3: { name: 'L3 推理', desc: '结合多条信息思考，完成迁移任务' },
  4: { name: 'L4 挑战', desc: '主动尝试多种方法，并自己创造问题' }
};

export function updateProgressAfterLesson(
  prev: AppProgressData,
  lesson: Lesson,
  record: LessonCompletionRecord
): AppProgressData {
  const modState = { ...prev.moduleStates[lesson.moduleId] };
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
    moduleStates: {
      ...prev.moduleStates,
      [lesson.moduleId]: modState
    },
    lessonHistory: [record, ...prev.lessonHistory].slice(0, 200)
  };
}

export interface AdaptiveTaskPlan {
  orderedTasks: LessonTask[];
  autoConcreteScaffold: boolean;
  modeLabel: string;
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

export function buildAdaptiveTaskPlan(
  lesson: Lesson,
  modState: ModuleAdaptiveState
): AdaptiveTaskPlan {
  const tasks = [...lesson.tasks];
  const nonTransfer = tasks.filter((t) => !t.isTransfer);
  const transfer = tasks.filter((t) => t.isTransfer);

  if (modState.needsConsolidation) {
    const concreteFirst = [...nonTransfer].sort((a, b) => {
      const aConcrete = CONCRETE_ENGINES.includes(a.engine) ? 0 : 1;
      const bConcrete = CONCRETE_ENGINES.includes(b.engine) ? 0 : 1;
      if (aConcrete !== bConcrete) return aConcrete - bConcrete;
      return a.difficulty - b.difficulty;
    });
    return {
      orderedTasks: [...concreteFirst, ...transfer],
      autoConcreteScaffold: true,
      modeLabel: '🌱 具象巩固模式（优先动手操作，自动展示辅助思路）'
    };
  }

  if (modState.level >= 3) {
    return {
      orderedTasks: tasks,
      autoConcreteScaffold: false,
      modeLabel: `🚀 ${LEVEL_LABELS[modState.level].name}模式（重点观察迁移与表达思路）`
    };
  }

  return {
    orderedTasks: tasks,
    autoConcreteScaffold: false,
    modeLabel: `✨ ${LEVEL_LABELS[modState.level].name}模式（由浅入深探索）`
  };
}

export interface RecommendationResult {
  lesson: Lesson;
  reason: string;
  strategy: 'consolidation' | 'level-matched' | 'cross-context-transfer' | 'revisit';
}

export function getRecommendedLesson(
  lessons: Lesson[],
  progress: AppProgressData
): RecommendationResult {
  const ordered = [...lessons].sort((a, b) => a.week - b.week || a.order - b.order);
  const completedIds = new Set<string>();
  (Object.keys(progress.moduleStates) as ModuleId[]).forEach((m) => {
    progress.moduleStates[m].completedLessonIds.forEach((id) => completedIds.add(id));
  });

  const latest = progress.lessonHistory[0];
  if (latest) {
    const latestModState = progress.moduleStates[latest.moduleId];
    if (latestModState.needsConsolidation) {
      const modLessons = ordered.filter((l) => l.moduleId === latest.moduleId);
      const concreteUnfinished = modLessons.find(
        (l) =>
          !completedIds.has(l.id) &&
          l.recommendedLevel <= latestModState.level &&
          l.tasks.some((t) => CONCRETE_ENGINES.includes(t.engine))
      );
      if (concreteUnfinished) {
        return {
          lesson: concreteUnfinished,
          strategy: 'consolidation',
          reason: `巩固推荐：先通过动手操作课《${concreteUnfinished.title}》（匹配当前 ${LEVEL_LABELS[latestModState.level].name}）稳固思路。`
        };
      }
      const concreteRevisit =
        modLessons.find((l) => l.id !== latest.lessonId && l.recommendedLevel === 1) ||
        modLessons.find((l) => l.id === latest.lessonId);
      if (concreteRevisit) {
        return {
          lesson: concreteRevisit,
          strategy: 'consolidation',
          reason: `巩固推荐：回到具象操作课《${concreteRevisit.title}》，借助实物摆一摆加深理解（已开启具象辅助）。`
        };
      }
    }

    const latestLessonObj = ordered.find((l) => l.id === latest.lessonId);
    if (latestLessonObj && latestLessonObj.moduleId !== 'life') {
      const sameWeekCoreDone = ordered.filter(
        (l) => l.week === latestLessonObj.week && l.moduleId !== 'life' && completedIds.has(l.id)
      ).length;
      const weekLifeLesson = ordered.find(
        (l) => l.week === latestLessonObj.week && l.moduleId === 'life' && !completedIds.has(l.id)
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

  const levelMatched = ordered.find((l) => {
    if (completedIds.has(l.id)) return false;
    const modLvl = progress.moduleStates[l.moduleId].level;
    return l.recommendedLevel <= modLvl + 1;
  });
  if (levelMatched) {
    const modLvl = progress.moduleStates[levelMatched.moduleId].level;
    return {
      lesson: levelMatched,
      strategy: 'level-matched',
      reason: `按第 ${levelMatched.week} 周计划及当前 ${LEVEL_LABELS[modLvl].name} 推荐：${levelMatched.learningGoal}`
    };
  }

  const anyUnfinished = ordered.find((l) => !completedIds.has(l.id));
  if (anyUnfinished) {
    return {
      lesson: anyUnfinished,
      strategy: 'level-matched',
      reason: `按第 ${anyUnfinished.week} 周计划推荐：${anyUnfinished.learningGoal}`
    };
  }

  const recentSet = new Set(progress.lessonHistory.slice(0, 6).map((h) => h.lessonId));
  const revisit = ordered.find((l) => !recentSet.has(l.id)) || ordered[0];
  return {
    lesson: revisit,
    strategy: 'revisit',
    reason: `全部 ${ordered.length} 节课程都完成啦！可以重新挑战《${revisit.title}》，试试用不同方法并讲出思路。`
  };
}
