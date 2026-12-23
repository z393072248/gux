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
import { GROWTH_LESSONS } from './growthWorld';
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
 */
export function getNextLesson(currentLessonId: string): Lesson | null {
  const current = ALL_LESSONS.find((l) => l.id === currentLessonId);
  if (!current) return null;
  const moduleLessons = getLessonsByModule(current.moduleId);
  const index = moduleLessons.findIndex((l) => l.id === currentLessonId);
  if (index >= 0 && index + 1 < moduleLessons.length) {
    return moduleLessons[index + 1];
  }
  const moduleIndex = MODULES.findIndex((m) => m.id === current.moduleId);
  for (let i = moduleIndex + 1; i < MODULES.length; i++) {
    const firstLesson = getLessonsByModule(MODULES[i].id)[0];
    if (firstLesson) return firstLesson;
  }
  return null;
}
