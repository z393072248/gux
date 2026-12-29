/**
 * V2.4.3 英语奇遇岛回合计划。
 *
 * 一个游戏里的 rounds 分成两类：
 * - core（核心回合，3 个）：全部完成才算通关，点亮关卡与解锁 Next 只看核心回合；
 * - review（跨关复习彩蛋，带 reviewOf）：核心回合完成后才出现，可以随时跳过，
 *   不参与通关判定，也不影响 `onComplete` 是否触发。
 *
 * 这样“复习”是额外练习，而不是必须完成的第四题。
 */
import type { EnglishPhraseLink } from '../../types/englishIsland';

export interface EnglishRoundLike {
  id: string;
  reviewOf?: EnglishPhraseLink;
}

export interface EnglishRoundPlan<T extends EnglishRoundLike> {
  core: T[];
  review: T[];
  hasReview: boolean;
}

export function isReviewRound(round: EnglishRoundLike): boolean {
  return Boolean(round.reviewOf);
}

export function splitEnglishRounds<T extends EnglishRoundLike>(rounds: T[]): EnglishRoundPlan<T> {
  const core: T[] = [];
  const review: T[] = [];
  for (const round of rounds) {
    if (isReviewRound(round)) review.push(round);
    else core.push(round);
  }
  return { core, review, hasReview: review.length > 0 };
}

export type EnglishRoundPhase = 'core' | 'review' | 'done';

export interface EnglishRoundCursor {
  phase: EnglishRoundPhase;
  index: number;
}

/** 当前指针是否处于复习彩蛋阶段（此时游戏已经通关）。 */
export function isReviewing(phase: EnglishRoundPhase): boolean {
  return phase === 'review';
}

/** 完成当前题后，下一个指针落点；null 表示无题可做（已结束）。 */
export function nextRoundCursor<T extends EnglishRoundLike>(
  plan: EnglishRoundPlan<T>,
  cursor: EnglishRoundCursor
): EnglishRoundCursor | null {
  if (cursor.phase === 'core') {
    if (cursor.index < plan.core.length - 1) return { phase: 'core', index: cursor.index + 1 };
    if (plan.review.length > 0) return { phase: 'review', index: 0 };
    return null;
  }
  if (cursor.phase === 'review') {
    if (cursor.index < plan.review.length - 1) return { phase: 'review', index: cursor.index + 1 };
    return null;
  }
  return null;
}

/** 当前指针指向的题目；已结束或空计划返回 undefined。 */
export function roundAtCursor<T extends EnglishRoundLike>(
  plan: EnglishRoundPlan<T>,
  cursor: EnglishRoundCursor
): T | undefined {
  if (cursor.phase === 'core') return plan.core[cursor.index];
  if (cursor.phase === 'review') return plan.review[cursor.index];
  return undefined;
}