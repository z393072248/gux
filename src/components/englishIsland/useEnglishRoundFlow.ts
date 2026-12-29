import { useCallback, useMemo, useRef, useState } from 'react';
import {
  EnglishRoundCursor,
  EnglishRoundLike,
  nextRoundCursor,
  roundAtCursor,
  splitEnglishRounds
} from '../../utils/englishIsland/roundPlan';

export interface AdvanceResult {
  /** 本次推进刚刚完成了最后一个核心回合（调用方应触发 onComplete）。 */
  coreCompleted: boolean;
  /** 已经没有任何题（复习也做完，或本来就没有复习）。 */
  ended: boolean;
}

export interface EnglishRoundFlow<T extends EnglishRoundLike> {
  plan: ReturnType<typeof splitEnglishRounds<T>>;
  cursor: EnglishRoundCursor;
  /** 当前要显示的题；全部结束后仍保留最后一道题用于定格画面。 */
  round: T | null;
  /** 核心+复习全部结束，或复习被跳过。 */
  finished: boolean;
  /** 正处于可选复习彩蛋阶段（此时核心回合已完成、Next 已解锁）。 */
  isReviewPhase: boolean;
  /** 家长/测试可以确认：孩子是主动跳过了复习。 */
  skippedReview: boolean;
  /** 当前题答对后调用：推进到下一题/复习/结束，并告知是否刚完成核心回合。 */
  advance: () => AdvanceResult;
  /** 跳过剩余复习彩蛋（不阻塞通关）。 */
  skipReview: () => void;
  /** 触发一次 onComplete（最多一次）。 */
  notifyCoreComplete: () => void;
}

/**
 * 英语游戏回合流程：核心回合完成后立即通关；跨关复习题只在核心完成后出现，
 * 可以做完也可以一键跳过，不参与通关判定。
 */
export function useEnglishRoundFlow<T extends EnglishRoundLike>(
  rounds: T[],
  onComplete: () => void
): EnglishRoundFlow<T> {
  const plan = useMemo(() => splitEnglishRounds(rounds), [rounds]);
  const [cursor, setCursor] = useState<EnglishRoundCursor>(() => ({
    phase: plan.core.length > 0 ? 'core' : 'review',
    index: 0
  }));
  const [finished, setFinished] = useState(false);
  const [skippedReview, setSkippedReview] = useState(false);
  const completedRef = useRef(false);
  const lastRoundRef = useRef<T | null>(null);

  const activeRound = roundAtCursor(plan, cursor);
  if (activeRound) lastRoundRef.current = activeRound;
  const round = activeRound ?? lastRoundRef.current ?? plan.core[plan.core.length - 1] ?? plan.review[0] ?? null;
  const isReviewPhase = cursor.phase === 'review';

  const notifyCoreComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  }, [onComplete]);

  const advance = useCallback((): AdvanceResult => {
    if (cursor.phase === 'done') return { coreCompleted: false, ended: true };
    if (cursor.phase === 'core') {
      if (cursor.index < plan.core.length - 1) {
        setCursor({ phase: 'core', index: cursor.index + 1 });
        return { coreCompleted: false, ended: false };
      }
      // 最后一个核心回合完成：立即通关；复习彩蛋可选。
      if (plan.review.length > 0) {
        setCursor({ phase: 'review', index: 0 });
        return { coreCompleted: true, ended: false };
      }
      setFinished(true);
      setCursor({ phase: 'done', index: 0 });
      return { coreCompleted: true, ended: true };
    }
    // review phase
    const next = nextRoundCursor(plan, cursor);
    if (next) {
      setCursor(next);
      return { coreCompleted: false, ended: false };
    }
    setFinished(true);
    setCursor({ phase: 'done', index: 0 });
    return { coreCompleted: false, ended: true };
  }, [cursor, plan]);

  const skipReview = useCallback(() => {
    if (cursor.phase !== 'review') return;
    setSkippedReview(true);
    setFinished(true);
    setCursor({ phase: 'done', index: 0 });
  }, [cursor.phase]);

  return {
    plan,
    cursor,
    round,
    finished,
    isReviewPhase,
    skippedReview,
    advance,
    skipReview,
    notifyCoreComplete
  };
}