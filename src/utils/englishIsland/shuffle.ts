/**
 * Build the Talk 的随机排序工具。
 * - 随机源可注入，便于单元测试固定种子；
 * - 初始顺序不得等于正确顺序（句子数 > 1）；
 * - 只在组件初始化/重新开始时调用，不在 render 中直接调用。
 */
export function shuffledCopy<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function sameOrder<T extends { order: number }>(left: readonly T[], right: readonly T[]): boolean {
  return left.length === right.length && left.every((item, index) => item.order === right[index]?.order);
}

export function makeBuildTalkOrder<T extends { order: number }>(
  lines: readonly T[],
  random: () => number = Math.random
): T[] {
  const sorted = [...lines].sort((a, b) => a.order - b.order);
  if (sorted.length <= 1) return sorted;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = shuffledCopy(sorted, random);
    if (!sameOrder(candidate, sorted)) return candidate;
  }

  // 极端随机源（例如测试里固定返回 0/1）时，用确定性的错位兜底。
  return [...sorted.slice(1), sorted[0]];
}