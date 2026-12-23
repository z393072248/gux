import growthLessonsJson from './lessons/v23_growth_world.json';
import { GrowthRegionId, Lesson } from '../types/curriculum';

/**
 * V2.3 数字王国 · 20以内计算成长世界
 * 8 大主题区域 × 6 关 = 48 节正式课；全部作为「数字王国」的扩建区域，
 * 原有 72 节课程、星星、装饰与难度体系保持不变。
 */
export interface GrowthRegionMeta {
  id: GrowthRegionId;
  /** 01 - 08 */
  code: string;
  name: string;
  subtitle: string;
  emoji: string;
  color: string;
  accent: string;
  mascot: string;
  goal: string;
  skills: string[];
  interactionNote: string;
}

export const GROWTH_REGIONS: GrowthRegionMeta[] = [
  {
    id: 'garden',
    code: '01',
    name: '数字花园',
    subtitle: '认识 11—20',
    emoji: '🌱',
    color: '#eaf8e4',
    accent: '#4f9a45',
    mascot: '🐰',
    goal: '在果园和停车场里认识 11—20：一个十和几个一，会数、会比、会排数序。',
    skills: ['11—20 数与量对应', '1 个十和几个一', '20 以内数序与比较'],
    interactionNote: '数一数、拖一拖、排排队'
  },
  {
    id: 'split',
    code: '02',
    name: '分合城堡',
    subtitle: '20 以内分与合',
    emoji: '🧩',
    color: '#fff2df',
    accent: '#d9822b',
    mascot: '🐻',
    goal: '动手把积木和小动物分进城堡房间，理解“整体”和“两个部分”，发现同一种数量有多种拆法。',
    skills: ['部分—整体关系', '5—10 的组成分解', '11—20 的多种拆分'],
    interactionNote: '分一分、拆一拆、开宝箱'
  },
  {
    id: 'add',
    code: '03',
    name: '加法乐园',
    subtitle: '20 以内加法',
    emoji: '🍎',
    color: '#ffe9ef',
    accent: '#df5f86',
    mascot: '🐰',
    goal: '在水果、萝卜和小火车里练习 10 以内复习与 20 以内不进位、进位加法，会用数轴往前跳。',
    skills: ['合起来求总数', '10 以内加法复习', '数轴跳一跳与缺加数'],
    interactionNote: '合水果、装火车、数轴跳'
  },
  {
    id: 'sub',
    code: '04',
    name: '减法海湾',
    subtitle: '20 以内减法',
    emoji: '🐟',
    color: '#e4f4ff',
    accent: '#3f86cf',
    mascot: '🐱',
    goal: '用糖果消失、小鱼回家和小队比较理解“拿走、还剩、相差、补足”，练习不退位与退位减法。',
    skills: ['拿走与剩余', '比多少和补足', '数轴倒退与退位减'],
    interactionNote: '拿一拿、比一比、倒退跳'
  },
  {
    id: 'maketen',
    code: '05',
    name: '凑十魔法屋',
    subtitle: '凑十策略',
    emoji: '🔟',
    color: '#fff6d9',
    accent: '#cc8a17',
    mascot: '🐇',
    goal: '孩子亲手把 8+5 里的 2 个苹果搬到 8 那边凑成 10，再数剩下的 3 个，自己发现“凑十法”。',
    skills: ['10 的好朋友', '拆一个数去凑十', '用凑十法迁移到新题'],
    interactionNote: '拖苹果凑十、找好朋友'
  },
  {
    id: 'bridge',
    code: '06',
    name: '进退位冒险桥',
    subtitle: '进位加与退位减',
    emoji: '🌉',
    color: '#ece7ff',
    accent: '#7059cd',
    mascot: '🦊',
    goal: '先动手拆一拆、补一补，再走向符号算式：练习进位加、退位减、加减互逆和两步混合。',
    skills: ['进位加法（9+3、8+7）', '退位减法（13-5、15-8）', '加减互逆与混合运算'],
    interactionNote: '过桥搬运、拆补验证'
  },
  {
    id: 'shop',
    code: '07',
    name: '数字购物街',
    subtitle: '生活里的计算',
    emoji: '🛒',
    color: '#e6f7ee',
    accent: '#248f7c',
    mascot: '🐼',
    goal: '在买苹果、买玩具、生日派对和送货任务里，把 20 以内加减法用到真实生活情境中。',
    skills: ['购物付款与找零', '“又来几个”求总数', '平均分与多步生活题'],
    interactionNote: '买东西、分糖果、送快递'
  },
  {
    id: 'challenge',
    code: '08',
    name: '数字挑战岛',
    subtitle: '综合与开放挑战',
    emoji: '🏆',
    color: '#ffe8dd',
    accent: '#cf563f',
    mascot: '🦉',
    goal: '用宝箱密码、神秘数字、迷宫和多种解法挑战综合思考：会缺数填空，也敢创造自己的答案。',
    skills: ['缺数与逆向思考', '一题多解与表达', '综合应用与开放创造'],
    interactionNote: '解密码、走迷宫、多种解法'
  }
];

export const GROWTH_LESSONS = growthLessonsJson as unknown as Lesson[];
export const GROWTH_LESSON_COUNT = GROWTH_LESSONS.length;
export const GROWTH_REGION_COUNT = GROWTH_REGIONS.length;

export function isGrowthLesson(lesson: Lesson): boolean {
  return Boolean(lesson.regionId);
}

export function getGrowthRegion(regionId: GrowthRegionId): GrowthRegionMeta {
  return GROWTH_REGIONS.find((r) => r.id === regionId) || GROWTH_REGIONS[0];
}

export function getRegionLessons(regionId: GrowthRegionId): Lesson[] {
  return GROWTH_LESSONS.filter((l) => l.regionId === regionId).sort(
    (a, b) => (a.regionOrder || a.order) - (b.regionOrder || b.order)
  );
}

export function getRegionLessonNumber(lesson: Lesson): number {
  if (!lesson.regionId) return 0;
  return getRegionLessons(lesson.regionId).findIndex((l) => l.id === lesson.id) + 1;
}

export function getGrowthLessonDisplayCode(lesson: Lesson): string {
  if (!lesson.regionId) return lesson.code;
  const region = getGrowthRegion(lesson.regionId);
  const num = getRegionLessonNumber(lesson);
  return `N${region.code}-${String(num).padStart(2, '0')}`;
}