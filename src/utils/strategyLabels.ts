import { MathStrategy, ObservedStrategy } from '../types/curriculum';

/** 题目设计中「建议策略」的中文名（不代表孩子真的用了） */
export const PLANNED_STRATEGY_LABELS: Record<MathStrategy, string> = {
  'direct-count': '直接数',
  decompose: '拆分',
  'make-ten': '凑十',
  inverse: '逆推',
  mixed: '综合'
};

/** 孩子操作中「实际观察到」的策略中文名 */
export const OBSERVED_STRATEGY_LABELS: Record<ObservedStrategy, string> = {
  'make-ten': '凑十法',
  'flat-ten': '平十法',
  'break-ten': '破十法',
  'mixed-split': '混合拆分',
  'direct-count': '直接数',
  inverse: '加减互逆',
  unknown: '未观察到'
};

export const OBSERVED_STRATEGY_DESCRIPTIONS: Record<ObservedStrategy, string> = {
  'make-ten': '先把一个数拆开，和另一个数凑成 10，再加剩下的部分。',
  'flat-ten': '先把散的拿走，再从整十里拿，分两步减。',
  'break-ten': '先把整十拆开，从 10 里减，再把剩下的合起来。',
  'mixed-split': '两边都拿了，没有固定顺序，需要家长下次观察是否更有条理。',
  'direct-count': '没有拆数，直接数出结果。',
  inverse: '用加减互逆关系倒推答案。',
  unknown: '操作证据不足，无法判断用了哪种方法。'
};