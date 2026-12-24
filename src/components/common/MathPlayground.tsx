import React, { useMemo, useState } from 'react';
import { soundEngine } from '../../utils/sound';
import { EmojiGlyph } from '../common/EmojiGlyph';

interface MathPlaygroundProps {
  onClose: () => void;
}

interface PlaygroundItem {
  emoji: string;
  name: string;
}

const PLAYGROUND_ITEMS: PlaygroundItem[] = [
  { emoji: '🍎', name: '苹果' },
  { emoji: '🧱', name: '积木' },
  { emoji: '🍬', name: '糖果' },
  { emoji: '🐟', name: '小鱼' }
];

interface QuizState {
  idx: number;
  answer: number;
  options: number[];
  wrongOptions: number[];
  solved: boolean;
}

function buildQuizOptions(answer: number, total: number): number[] {
  const candidates = [answer, answer - 1, answer + 1, answer - 2, answer + 2, Math.floor(total / 2)]
    .filter((n) => n >= 0 && n <= total);
  const unique = Array.from(new Set(candidates));
  for (let n = 0; n <= total && unique.length < 3; n++) {
    if (!unique.includes(n)) unique.push(n);
  }
  const picked = unique.slice(0, 3);
  // 打乱选项顺序，正确答案不总在第一位
  return picked.sort(() => Math.random() - 0.5);
}

/**
 * V2.3 自由数学游乐场：
 * 不计正式进度、不加星、不写 lessonHistory；孩子选总数/实物/份数，自己分一分，
 * 观察 `15 = 10 + 5` 与对应加减算式，还能点「考考我」把自己出的题变成填空。
 */
export const MathPlayground: React.FC<MathPlaygroundProps> = ({ onClose }) => {
  const [total, setTotal] = useState(15);
  const [itemIdx, setItemIdx] = useState(0);
  const [parts, setParts] = useState(2);
  const [counts, setCounts] = useState<number[]>([0, 0]);
  const [activeBasket, setActiveBasket] = useState(0);
  const [quiz, setQuiz] = useState<QuizState | null>(null);

  const item = PLAYGROUND_ITEMS[itemIdx];
  const placed = counts.reduce((a, b) => a + b, 0);
  const remaining = Math.max(0, total - placed);
  const allPlaced = placed === total;

  /**
   * V2.3.1 去剧透：「考考我」未答对前，被提问的那一份在算式里显示为「?」，
   * 答对后才换回真实数量，孩子没法直接从算式里读到答案。
   */
  const quizActive = Boolean(quiz && !quiz.solved);
  const askedIdx = quizActive && quiz ? quiz.idx : -1;
  const displayCounts = counts.map((c, i) => (i === askedIdx ? '?' : String(c)));
  const equationMainLeft = `${total} = ${displayCounts.join(' + ')}`;
  const equationMainRight = `${displayCounts.join(' + ')} = ${total}`;

  const subtractionEquations = useMemo(() => {
    if (!allPlaced) return [] as string[];
    if (parts === 2) {
      return [`${total} - ${counts[0]} = ${counts[1]}`, `${total} - ${counts[1]} = ${counts[0]}`];
    }
    return counts.map((c, i) => {
      const rest = total - c;
      const restExpr = counts.filter((_, j) => j !== i).join(' + ');
      return `${total} - ${c} = ${rest}（${restExpr}）`;
    });
  }, [allPlaced, counts, parts, total]);

  const resetAll = (nextTotal = total, nextParts = parts) => {
    setTotal(nextTotal);
    setParts(nextParts);
    setCounts(Array.from({ length: nextParts }, () => 0));
    setActiveBasket(0);
    setQuiz(null);
  };

  const addOne = (idx: number) => {
    if (remaining <= 0) return;
    soundEngine.playPop();
    setCounts((prev) => prev.map((c, i) => (i === idx ? c + 1 : c)));
    setQuiz(null);
  };

  const removeOne = (idx: number) => {
    soundEngine.playTap();
    setCounts((prev) => prev.map((c, i) => (i === idx ? Math.max(0, c - 1) : c)));
    setQuiz(null);
  };

  const changeTotal = (delta: number) => {
    const next = Math.min(20, Math.max(5, total + delta));
    if (next === total) return;
    soundEngine.playTap();
    resetAll(next, parts);
  };

  const changeParts = (nextParts: number) => {
    if (nextParts === parts) return;
    soundEngine.playTap();
    resetAll(total, nextParts);
  };

  const startQuiz = () => {
    if (!allPlaced) return;
    const candidates = counts.map((c, i) => ({ c, i })).filter((entry) => entry.c > 0);
    if (candidates.length === 0) return;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    soundEngine.playTap();
    setQuiz({
      idx: chosen.i,
      answer: chosen.c,
      options: buildQuizOptions(chosen.c, total),
      wrongOptions: [],
      solved: false
    });
  };

  const answerQuiz = (n: number) => {
    if (!quiz || quiz.solved) return;
    if (n === quiz.answer) {
      soundEngine.playSuccess();
      setQuiz({ ...quiz, solved: true });
    } else {
      soundEngine.playGentleNudge();
      setQuiz({ ...quiz, wrongOptions: Array.from(new Set([...quiz.wrongOptions, n])) });
    }
  };

  return (
    <main className="playground-shell" data-testid="math-playground">
      <section className="playground-header">
        <div>
          <span className="playground-pill">🎨 自由数学游乐场 · 不计入正式进度</span>
          <h2>我来出题，我来分一分！</h2>
          <p>选一个总数，挑喜欢的实物，想分成几份就分成几份。分法越多越好，还可以点「考考我」。</p>
        </div>
        <button type="button" className="btn-secondary" onClick={onClose} data-testid="playground-close">
          ✕ 回到海岛地图
        </button>
      </section>

      <section className="playground-controls">
        <div className="playground-control-group">
          <strong>1. 选总数</strong>
          <div className="playground-stepper">
            <button
              type="button"
              className="btn-icon-pill"
              onClick={() => changeTotal(-1)}
              disabled={total <= 5}
              aria-label="总数减一"
            >
              －
            </button>
            <span className="playground-total" data-testid="playground-total">{total}</span>
            <button
              type="button"
              className="btn-icon-pill"
              onClick={() => changeTotal(1)}
              disabled={total >= 20}
              aria-label="总数加一"
            >
              ＋
            </button>
          </div>
          <small>可以选 5—20</small>
        </div>

        <div className="playground-control-group">
          <strong>2. 选实物</strong>
          <div className="playground-chip-row">
            {PLAYGROUND_ITEMS.map((it, idx) => (
              <button
                key={it.emoji}
                type="button"
                className={`playground-chip ${idx === itemIdx ? 'playground-chip-active' : ''}`}
                data-testid={`playground-item-${idx}`}
                onClick={() => {
                  soundEngine.playTap();
                  setItemIdx(idx);
                }}
              >
                <EmojiGlyph emoji={it.emoji} /> {it.name}
              </button>
            ))}
          </div>
        </div>

        <div className="playground-control-group">
          <strong>3. 分成几份</strong>
          <div className="playground-chip-row">
            {[2, 3].map((p) => (
              <button
                key={p}
                type="button"
                className={`playground-chip ${parts === p ? 'playground-chip-active' : ''}`}
                data-testid={`playground-parts-${p}`}
                onClick={() => changeParts(p)}
              >
                分成 {p} 份
              </button>
            ))}
          </div>
        </div>

        <div className="playground-control-group playground-control-actions">
          <button type="button" className="btn-secondary" onClick={() => resetAll()} data-testid="playground-reset">
            ↺ 重新分
          </button>
        </div>
      </section>

      <section className="playground-stage">
        <div className="playground-pool">
          <div className="playground-pool-head">
            <strong>还没分完的{item.name}</strong>
            <span className="count-pill">还剩 {remaining} 个</span>
          </div>
          <div className="playground-pool-items">
            {Array.from({ length: remaining }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                className="playground-token"
                onClick={() => addOne(activeBasket)}
                title={`点一下放进「第 ${activeBasket + 1} 份」`}
                aria-label={`把${item.name}放进第 ${activeBasket + 1} 份`}
              >
                <EmojiGlyph emoji={item.emoji} />
              </button>
            ))}
            {remaining === 0 && <span className="all-placed-tag">🎉 全部分完啦！</span>}
          </div>
        </div>

        <div className={`playground-baskets cols-${parts}`}>
          {counts.map((cnt, idx) => {
            const isAsked = quiz && quiz.idx === idx;
            const hideValue = isAsked && !quiz?.solved;
            return (
              <div
                key={idx}
                className={`playground-basket ${activeBasket === idx ? 'playground-basket-active' : ''}`}
                data-testid={`playground-basket-${idx}`}
                onClick={() => setActiveBasket(idx)}
              >
                <div className="playground-basket-head">
                  <strong>第 {idx + 1} 份</strong>
                  <span className="count-pill" data-testid={`playground-basket-count-${idx}`}>
                    {hideValue ? '?' : cnt} 个
                  </span>
                </div>
                <div className="playground-basket-items">
                  {hideValue ? (
                    <span className="playground-mystery" data-testid={`playground-basket-hidden-${idx}`}>
                      <span className="playground-mystery-emoji" aria-hidden="true">🎁</span>
                      藏起来啦！猜猜有几个？
                    </span>
                  ) : (
                    <>
                      {Array.from({ length: cnt }).map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          className="playground-token"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeOne(idx);
                          }}
                          title="点一下放回桌面"
                          aria-label={`把${item.name}放回桌面`}
                        >
                          <EmojiGlyph emoji={item.emoji} />
                        </button>
                      ))}
                      {cnt === 0 && <span className="empty-hint">点这里选中，再点左边{item.name}</span>}
                    </>
                  )}
                </div>
                <div className="bucket-mini-btns">
                  <button
                    type="button"
                    className="mini-btn"
                    disabled={hideValue || cnt <= 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeOne(idx);
                    }}
                  >
                    －1
                  </button>
                  <button
                    type="button"
                    className="mini-btn mini-btn-add"
                    disabled={hideValue || remaining <= 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      addOne(idx);
                    }}
                  >
                    ＋1
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="playground-equations">
        {!allPlaced ? (
          <p className="playground-hint">
            ✋ 还有 {remaining} 个{item.name}没分完。点一个{item.name}放到选中的篮子里，或者用篮子下面的 ＋1 / －1。
          </p>
        ) : (
          <>
            <div className="playground-equation-main" data-testid="playground-equation">
              <span>{equationMainLeft}</span>
              <span>{equationMainRight}</span>
            </div>
            {!quizActive && (
              <div className="playground-equation-sub">
                {subtractionEquations.map((eq) => (
                  <span key={eq} className="equation-chip">{eq}</span>
                ))}
              </div>
            )}
            <div className="playground-equation-actions">
              {!quiz ? (
                <button
                  type="button"
                  className="btn-primary btn-check"
                  data-testid="playground-quiz-start"
                  onClick={startQuiz}
                >
                  🧠 考考我
                </button>
              ) : (
                <button type="button" className="btn-secondary" onClick={() => setQuiz(null)}>
                  ↺ 结束这道题
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {quiz && allPlaced && (
        <section className="playground-quiz" data-testid="playground-quiz">
          <div className="playground-quiz-head">
            <strong>🧠 考考你：第 {quiz.idx + 1} 份藏起了几个{item.name}？</strong>
            <span>看看总数 {total} 和另外几份，想一想。</span>
          </div>
          <div className="playground-quiz-options">
            {quiz.options.map((n) => {
              const isWrong = quiz.wrongOptions.includes(n);
              const isCorrect = quiz.solved && n === quiz.answer;
              return (
                <button
                  key={n}
                  type="button"
                  className={`make-ten-choice ${isWrong ? 'opt-rethink' : ''} ${isCorrect ? 'opt-correct' : ''}`}
                  data-testid={`playground-quiz-option-${n}`}
                  disabled={quiz.solved}
                  onClick={() => answerQuiz(n)}
                >
                  {n}
                </button>
              );
            })}
          </div>
          {quiz.solved && (
            <p className="playground-quiz-success">
              🎉 答对啦！第 {quiz.idx + 1} 份有 {quiz.answer} 个{item.name}，{counts.join(' + ')} = {total}。
            </p>
          )}
        </section>
      )}
    </main>
  );
};