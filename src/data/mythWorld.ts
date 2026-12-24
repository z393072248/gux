import mythLessonsJson from './lessons/myth_world.json';
import { Lesson, MythRegionId } from '../types/curriculum';

/**
 * V2.3.2 万国山海经 · 世界神话生物探索地图
 *
 * 保留 SH01–SH06 原样，另外新增 5 个文化区域 × 2 节 = 10 节探索课，
 * 单独成图，不并入 72 节经典课程，也不改动成长世界 48 课。
 * 每节课都标注文化来源，并明确区分「传说」与「现实」。
 */
export interface MythRegionMeta {
  id: MythRegionId;
  name: string;
  emoji: string;
  culture: string;
  goal: string;
}

export const MYTH_REGIONS: MythRegionMeta[] = [
  {
    id: 'greek',
    name: '希腊神话海湾',
    emoji: '🏛️',
    culture: '古希腊神话（公元前 8 世纪起，《神谱》《伊利亚特》）',
    goal: '按身体特征分类、比较腿数与翅膀数，练习平均分与规律。'
  },
  {
    id: 'norse',
    name: '北欧神话雪原',
    emoji: '🌲',
    culture: '北欧神话（《诗体埃达》《散文埃达》）',
    goal: '在数序上前后移动，理解倍数与步长。'
  },
  {
    id: 'egypt',
    name: '埃及神话沙丘',
    emoji: '🐈',
    culture: '古埃及神话（金字塔铭文与神庙浮雕）',
    goal: '按特征分类、比较大小，体会传说与现实的联系。'
  },
  {
    id: 'japan',
    name: '日本妖怪森林',
    emoji: '⛩️',
    culture: '日本民间传说（《古事记》《今昔物语集》与各地妖怪故事）',
    goal: '用倍数与平均分解决妖怪们的小问题。'
  },
  {
    id: 'world-sea',
    name: '世界传说海域',
    emoji: '🌊',
    culture: '世界各地航海传说（苏格兰、欧洲沿海与太平洋岛国口述传统）',
    goal: '在传说情境中练习 20 以内加减与除法，并区分传说和科学证据。'
  }
];

export const MYTH_LESSONS = mythLessonsJson as unknown as Lesson[];
export const MYTH_REGION_COUNT = MYTH_REGIONS.length;

export function isMythLesson(lesson: Pick<Lesson, 'mythRegionId'> | string): boolean {
  if (typeof lesson === 'string') return MYTH_LESSONS.some((l) => l.id === lesson);
  return Boolean(lesson.mythRegionId);
}

export function getMythRegion(regionId: MythRegionId): MythRegionMeta {
  return MYTH_REGIONS.find((r) => r.id === regionId) || MYTH_REGIONS[0];
}

export function getMythRegionLessons(regionId: MythRegionId): Lesson[] {
  return MYTH_LESSONS.filter((l) => l.mythRegionId === regionId).sort(
    (a, b) => a.order - b.order
  );
}

export function getMythLessonDisplayCode(lesson: Lesson): string {
  return lesson.code;
}