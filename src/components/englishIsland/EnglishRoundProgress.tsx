import React from 'react';
import { EnglishRoundCursor, EnglishRoundLike, EnglishRoundPlan } from '../../utils/englishIsland/roundPlan';

interface RoundProgressProps<T extends EnglishRoundLike> {
  plan: EnglishRoundPlan<T>;
  cursor: EnglishRoundCursor;
}

/** 回合圆点：核心回合在前（通关看它们），跨关复习彩蛋在后（可跳过）。 */
export function EnglishRoundProgress<T extends EnglishRoundLike>({ plan, cursor }: RoundProgressProps<T>) {
  const total = plan.core.length + plan.review.length;
  const currentNumber =
    cursor.phase === 'core'
      ? cursor.index + 1
      : cursor.phase === 'review'
        ? plan.core.length + cursor.index + 1
        : total;
  return (
    <div
      className="en-round-bar"
      aria-label={`Round ${Math.min(currentNumber, total)} of ${total}${cursor.phase === 'review' ? ' (bonus review)' : ''}`}
      data-testid="english-round-bar"
      data-round-phase={cursor.phase}
    >
      {plan.core.map((item, index) => {
        const done = cursor.phase !== 'core' || index < cursor.index;
        const current = cursor.phase === 'core' && index === cursor.index;
        return (
          <span
            key={item.id}
            className={`en-round-dot ${current ? 'is-current' : ''} ${done ? 'is-done' : ''}`}
            data-round-kind="core"
          />
        );
      })}
      {plan.review.length > 0 && (
        <>
          <span className="en-round-sep" aria-hidden="true">+</span>
          {plan.review.map((item, index) => {
            const done = cursor.phase === 'done' || (cursor.phase === 'review' && index < cursor.index);
            const current = cursor.phase === 'review' && index === cursor.index;
            return (
              <span
                key={item.id}
                className={`en-round-dot en-round-dot-review ${current ? 'is-current' : ''} ${done ? 'is-done' : ''}`}
                data-round-kind="review"
              />
            );
          })}
        </>
      )}
    </div>
  );
}

interface ReviewBannerProps {
  hasReview: boolean;
  isReviewPhase: boolean;
  finished: boolean;
  skippedReview: boolean;
  onSkip: () => void;
}

/** 核心回合完成后的可选复习条：明确告诉孩子“已经过关，可以跳过”。 */
export const EnglishReviewBanner: React.FC<ReviewBannerProps> = ({
  hasReview,
  isReviewPhase,
  finished,
  skippedReview,
  onSkip
}) => {
  if (!hasReview) return null;
  if (isReviewPhase) {
    return (
      <div className="en-review-banner" role="status" data-testid="english-review-banner">
        <span className="en-review-banner-copy">
          <strong>⭐ Bonus review</strong>
          <span>You cleared this game! Try an old phrase again, or skip it.</span>
        </span>
        <button
          type="button"
          className="en-secondary-btn en-review-skip"
          onClick={onSkip}
          data-testid="english-skip-review"
        >
          Skip review
        </button>
      </div>
    );
  }
  if (finished) {
    return (
      <p className="en-review-closed" role="status" data-testid="english-review-closed" data-skipped={skippedReview ? 'true' : 'false'}>
        {skippedReview ? 'Bonus review skipped — you already cleared this game!' : 'Bonus review complete — you already cleared this game!'}
      </p>
    );
  }
  return null;
};