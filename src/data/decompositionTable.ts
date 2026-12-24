/**
 * V2.3.2 数的组成与分解覆盖表
 *
 * 覆盖：
 * 1. 10 的全部组成（1+9 … 9+1，含 0+10 作为边界）；
 * 2. 11—20 的典型拆分（整十 + 几，以及常用凑十拆法）；
 * 3. 已知总数求部分 / 已知部分求另一部分；
 * 4. 同一总数的不同拆分方法。
 */

export interface DecompositionPair {
  total: number;
  left: number;
  right: number;
}

export interface PartWholeCase {
  total: number;
  known: number;
  missing: number;
  prompt: string;
}

export const TEN_COMPOSITIONS: DecompositionPair[] = [
  { total: 10, left: 0, right: 10 },
  { total: 10, left: 1, right: 9 },
  { total: 10, left: 2, right: 8 },
  { total: 10, left: 3, right: 7 },
  { total: 10, left: 4, right: 6 },
  { total: 10, left: 5, right: 5 },
  { total: 10, left: 6, right: 4 },
  { total: 10, left: 7, right: 3 },
  { total: 10, left: 8, right: 2 },
  { total: 10, left: 9, right: 1 },
  { total: 10, left: 10, right: 0 }
];

/** 11—20 的典型拆分：整十 + 几 */
export const TEEN_SPLITS: DecompositionPair[] = Array.from({ length: 10 }, (_, i) => ({
  total: 11 + i,
  left: 10,
  right: 1 + i
}));

/** 11—20 的常用「凑十 / 拆数」组合（覆盖进位加与退位减会用到的拆分） */
export const TEEN_KEY_SPLITS: DecompositionPair[] = [
  { total: 11, left: 5, right: 6 },
  { total: 12, left: 6, right: 6 },
  { total: 13, left: 5, right: 8 },
  { total: 13, left: 6, right: 7 },
  { total: 14, left: 5, right: 9 },
  { total: 15, left: 6, right: 9 },
  { total: 15, left: 7, right: 8 },
  { total: 16, left: 7, right: 9 },
  { total: 17, left: 8, right: 9 },
  { total: 18, left: 9, right: 9 },
  { total: 19, left: 9, right: 10 },
  { total: 20, left: 10, right: 10 }
];

export const PART_WHOLE_CASES: PartWholeCase[] = [
  { total: 15, known: 10, missing: 5, prompt: '15 可以分成 10 和几？' },
  { total: 15, known: 5, missing: 10, prompt: '15 可以分成 5 和几？' },
  { total: 13, known: 8, missing: 5, prompt: '8 和几合起来是 13？' },
  { total: 18, known: 9, missing: 9, prompt: '18 拿走 9 还剩几？' },
  { total: 12, known: 4, missing: 8, prompt: '12 拿走 4 还剩几？' },
  { total: 17, known: 8, missing: 9, prompt: '8 和几合起来是 17？' }
];

/** 返回某个总数的全部两份拆分（0 与自身除外，便于儿童操作） */
export function getDecompositions(total: number): DecompositionPair[] {
  const out: DecompositionPair[] = [];
  for (let left = 1; left < total; left++) {
    out.push({ total, left, right: total - left });
  }
  return out;
}

/** 是否是「10 的组成」 */
export function isTenPair(a: number, b: number): boolean {
  return a + b === 10 && a >= 0 && b >= 0;
}

/** 是否是「整十 + 几」的十几拆分 */
export function isTeenSplit(total: number, left: number, right: number): boolean {
  return total >= 11 && total <= 20 && ((left === 10 && right === total - 10) || (right === 10 && left === total - 10));
}