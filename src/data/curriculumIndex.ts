import modulesJson from './modules.json';
import week1Json from './lessons/week1_number.json';
import week2Json from './lessons/week2_pattern.json';
import week3Json from './lessons/week3_logic.json';
import week4Json from './lessons/week4_space_mix.json';
import stage2NumberJson from './lessons/stage2_number.json';
import stage2PatternJson from './lessons/stage2_pattern.json';
import stage2LogicJson from './lessons/stage2_logic.json';
import stage2SpaceLifeJson from './lessons/stage2_space_life.json';
import stage3AdvancedJson from './lessons/stage3_advanced.json';
import lifeAndLabJson from './lessons/life_and_lab.json';
import tjWorldJson from './lessons/tj_world.json';
import shanhaiWorldJson from './lessons/shanhai_world.json';
import { GROWTH_LESSONS, isGrowthLesson } from './growthWorld';
import { MYTH_LESSONS } from './mythWorld';
import { Lesson, ModuleId, ModuleMeta, ThinkingLabTask } from '../types/curriculum';

export const MODULES: ModuleMeta[] = modulesJson as unknown as ModuleMeta[];

export const ALL_LESSONS: Lesson[] = [
  ...(week1Json as unknown as Lesson[]),
  ...(week2Json as unknown as Lesson[]),
  ...(week3Json as unknown as Lesson[]),
  ...(week4Json as unknown as Lesson[]),
  ...(lifeAndLabJson.lifeLessons as unknown as Lesson[]),
  ...(stage2NumberJson as unknown as Lesson[]),
  ...(stage2PatternJson as unknown as Lesson[]),
  ...(stage2LogicJson as unknown as Lesson[]),
  ...(stage2SpaceLifeJson as unknown as Lesson[]),
  ...(stage3AdvancedJson as unknown as Lesson[]),
  ...(tjWorldJson as unknown as Lesson[]),
  ...(shanhaiWorldJson as unknown as Lesson[]),
  ...GROWTH_LESSONS
];

export const THINKING_LAB_CHALLENGES: ThinkingLabTask[] =
  lifeAndLabJson.thinkingLab as unknown as ThinkingLabTask[];

export function getLessonsByModule(moduleId: ModuleId): Lesson[] {
  return ALL_LESSONS.filter((l) => l.moduleId === moduleId).sort(
    (a, b) => a.week - b.week || a.order - b.order
  );
}

export function getModuleMeta(moduleId: ModuleId): ModuleMeta {
  return MODULES.find((m) => m.id === moduleId) || MODULES[0];
}

/**
 * V2.2.4 全局「去往下一关」：按岛屿内课程顺序取下一课；
 * 若已是本岛最后一课，则顺延到下一座有课程的岛屿第一课；全部结束返回 null。
 * V2.3.1：经典 72 课与成长世界 48 课两条线彻底隔离，绝不互相串跳：
 * - 成长课只在 GROWTH_LESSONS 内推进（NG01 → … → NG48），NG48 之后返回 null（进入成长世界通关庆祝页）；
 * - 经典课只在非成长课中按岛屿顺序推进（D12 → P01、SH06 → null）。
 */
export function getNextLesson(currentLessonId: string): Lesson | null {
  const mythIndex = MYTH_LESSONS.findIndex((l) => l.id === currentLessonId);
  if (mythIndex >= 0) {
    // V2.3.2 世界神话探索线：区域顺序 → 下一节；全部走完回到神话地图（null）
    const ordered = [...MYTH_LESSONS].sort((a, b) => a.week - b.week || a.order - b.order);
    const idx = ordered.findIndex((l) => l.id === currentLessonId);
    return idx >= 0 && idx + 1 < ordered.length ? ordered[idx + 1] : null;
  }

  const current = ALL_LESSONS.find((l) => l.id === currentLessonId);
  if (!current) return null;

  if (isGrowthLesson(current)) {
    const growthIndex = GROWTH_LESSONS.findIndex((l) => l.id === currentLessonId);
    if (growthIndex >= 0 && growthIndex + 1 < GROWTH_LESSONS.length) {
      return GROWTH_LESSONS[growthIndex + 1];
    }
    return null;
  }

  const classicInModule = getLessonsByModule(current.moduleId).filter((l) => !isGrowthLesson(l));
  const index = classicInModule.findIndex((l) => l.id === currentLessonId);
  if (index >= 0 && index + 1 < classicInModule.length) {
    return classicInModule[index + 1];
  }
  const moduleIndex = MODULES.findIndex((m) => m.id === current.moduleId);
  for (let i = moduleIndex + 1; i < MODULES.length; i++) {
    const firstLesson = getLessonsByModule(MODULES[i].id).find((l) => !isGrowthLesson(l));
    if (firstLesson) return firstLesson;
  }
  return null;
}
