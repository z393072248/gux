import React, { useMemo, useState } from 'react';
import { soundEngine } from '../../utils/sound';
import { EmojiGlyph } from '../common/EmojiGlyph';
import { FamilyCharacter } from './FamilyCharacter';
import { getWorldLeadCharacter } from '../../data/familyWorlds';
import {
  PART_WHOLE_CASES,
  TEN_COMPOSITIONS,
  TEEN_KEY_SPLITS,
  TEEN_SPLITS,
  getDecompositions
} from '../../data/decompositionTable';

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

type PlaygroundTab = 'explore' | 'create' | 'ask' | 'table';

interface QuizState {
  idx: number;
  answer: number;
  options: number[];
  wrongOptions: number[];
  solved: boolean;
}

interface AskQuestion {
  prompt: string;
  answer: number;
  hint: string;
  kind: 'split' | 'add' | 'sub' | 'half';
}

function buildQuizOptions(answer: number, total: number): number[] {
  const candidates = [answer, answer - 1, answer + 1, answer - 2, answer + 2, Math.floor(total / 2)]
    .filter((n) => n >= 0 && n <= total);
  const unique = Array.from(new Set(candidates));
  for (let n = 0; n <= total && unique.length < 3; n++) {
    if (!unique.includes(n)) unique.push(n);
  }
  const picked = unique.slice(0, 3);
  return picked.sort(() => Math.random() - 0.5);
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * V2.3.3：只有较小加数真的够补十时，才给凑十提示；
 * 否则 3+4 这类题会被错误地要求“拿出 7 个”，反而误导孩子。
 */
export function buildAdditionHint(a: number, b: number): string {
  const larger = Math.max(a, b);
  const smaller = Math.min(a, b);
  const needed = 10 - larger;
  const canMakeTen = larger < 10 && needed > 0 && smaller >= needed;
  return canMakeTen
    ? `先从 ${smaller} 个里面拿出 ${needed} 个，给 ${larger} 凑成 10，剩下的一起数。`
    : `从 ${larger} 开始，往后数 ${smaller} 个；也可以用小手指着数一数。`;
}

/**
 * V2.3.4：角色出题减法提示必须区分退位 / 不退位。
 * 18-3 个位够减，不应再说“先减到 10”；13-5 才需要先拿走散数再破十。
 */
export function buildSubtractionHint(total: number, b: number): string {
  const ones = total - 10;
  if (total <= 10) {
    return `从 ${total} 里直接拿走 ${b} 个，数一数还剩几个。`;
  }
  if (b > ones) {
    return `先从 ${total} 里拿走散的 ${ones} 个变成 10，再从 10 里拿走剩下的 ${b - ones} 个。`;
  }
  if (b === ones) {
    return `${total} 是 1 个十和 ${ones} 个一，正好拿走 ${b} 个，剩下整整 10！`;
  }
  return `十位上的 10 不动，直接用个位 ${ones} 减 ${b}，再合上 10。`;
}

/** 角色出题：随机从「分合 / 加法 / 减法 / 平均分」里出题，答案用输入而不是四选一 */
function buildAskQuestion(): AskQuestion {
  const kind = (['split', 'add', 'sub', 'half'] as const)[randomInt(0, 3)];
  if (kind === 'split') {
    const total = randomInt(6, 18);
    const known = randomInt(1, total - 1);
    return {
      kind,
      prompt: `${total} 可以分成 ${known} 和几？`,
      answer: total - known,
      hint: `从 ${total} 里拿走 ${known}，还剩几？`
    };
  }
  if (kind === 'add') {
    const a = randomInt(2, 9);
    const b = randomInt(2, 9);
    return {
      kind,
      prompt: `${a} + ${b} = 几？`,
      answer: a + b,
      hint: buildAdditionHint(a, b)
    };
  }
  if (kind === 'sub') {
    const total = randomInt(11, 18);
    const b = randomInt(2, 9);
    return {
      kind,
      prompt: `${total} - ${b} = 几？`,
      answer: total - b,
      hint: buildSubtractionHint(total, b)
    };
  }
  const half = randomInt(3, 10);
  return {
    kind,
    prompt: `${half * 2} 平均分成 2 份，每份是几？`,
    answer: half,
    hint: '想一想：2 个几合起来是这个数？'
  };
}

/**
 * V2.3.2 自由数学游乐场（升级版）：
 * - 分一分：自定总数 5—20、实物、分成 2/3 份，观察分合与加减算式；
 * - 我出题：自己选数字创造加法/减法题，输入答案，并看到多种解法；
 * - 角色出题：由家庭角色随机出题，孩子用数字输入回答（不做四选一）；
 * - 分合表：10 的全部组成、11—20 典型拆分、已知总数求部分、同一总数的多种拆法。
 * 整个游乐场不计入正式进度、不加星、不写本地存储。
 */
export const MathPlayground: React.FC<MathPlaygroundProps> = ({ onClose }) => {
  const [tab, setTab] = useState<PlaygroundTab>('explore');

  // ---------- 分一分 ----------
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

  // ---------- 我出题 ----------
  const [createOp, setCreateOp] = useState<'add' | 'sub'>('add');
  const [createA, setCreateA] = useState(8);
  const [createB, setCreateB] = useState(5);
  const [createAnswer, setCreateAnswer] = useState('');
  const [createChecked, setCreateChecked] = useState<null | 'ok' | 'wrong' | 'empty'>(null);

  const createResult = createOp === 'add' ? createA + createB : createA - createB;
  const createEquation =
    createOp === 'add' ? `${createA} + ${createB} = ?` : `${createA} - ${createB} = ?`;

  const checkCreate = () => {
    // V2.3.3：Number('') === 0，空答案必须先拦住，不能让 5-5 被判对
    if (createAnswer.trim() === '') {
      soundEngine.playTap();
      setCreateChecked('empty');
      return;
    }
    const n = Number(createAnswer);
    if (!Number.isFinite(n)) return;
    if (n === createResult) {
      soundEngine.playSuccess();
      setCreateChecked('ok');
    } else {
      soundEngine.playGentleNudge();
      setCreateChecked('wrong');
    }
  };

  /** V2.3.3：切换运算类型时同步修正数字，避免出现 4-7 或超过 20 的加法 */
  const switchCreateOp = (nextOp: 'add' | 'sub') => {
    let a = createA;
    let b = createB;
    if (nextOp === 'sub') {
      b = Math.min(b, a);
    } else {
      a = Math.min(a, 19);
      b = Math.max(1, Math.min(b, 20 - a));
    }
    setCreateA(a);
    setCreateB(b);
    setCreateOp(nextOp);
    setCreateAnswer('');
    setCreateChecked(null);
  };

  /** V2.3.3：数字调整也维持同一约束，且不在 setState updater 里调用其他 setState */
  const changeCreateA = (delta: number) => {
    const maxA = createOp === 'add' ? 20 - createB : 20;
    const nextA = Math.max(1, Math.min(maxA, createA + delta));
    const nextB = createOp === 'sub' ? Math.min(createB, nextA) : createB;
    setCreateA(nextA);
    setCreateB(nextB);
    setCreateAnswer('');
    setCreateChecked(null);
  };

  const changeCreateB = (delta: number) => {
    const maxB = createOp === 'add' ? 20 - createA : createA;
    const nextB = Math.max(1, Math.min(maxB, createB + delta));
    setCreateB(nextB);
    setCreateAnswer('');
    setCreateChecked(null);
  };

  const createMethods = useMemo(() => {
    if (createChecked !== 'ok') return [] as string[];
    if (createOp === 'add') {
      if (createResult === 10) {
        return [
          `凑十好朋友：${createA} 和 ${createB} 手拉手正好凑成 10！`,
          `数一数：从 ${Math.max(createA, createB)} 接着往后数 ${Math.min(createA, createB)} 个，得到 10。`
        ];
      }
      if (createResult > 10) {
        const larger = Math.max(createA, createB);
        const smaller = Math.min(createA, createB);
        const need = 10 - larger;
        if (need > 0 && smaller > need) {
          return [
            `看大数拆小数：把 ${smaller} 拆成 ${need} 和 ${smaller - need}，${larger} + ${need} = 10，10 + ${smaller - need} = ${createResult}`,
            `接着数：从 ${larger} 开始，往后数 ${smaller} 个，也能验证是 ${createResult}。`
          ];
        }
      }
      return [`数一数：从 ${Math.max(createA, createB)} 开始，往后数 ${Math.min(createA, createB)} 个，得到 ${createResult}。`];
    }
    return [
      `分步想：${buildSubtractionHint(createA, createB)}`,
      `想加法：${createResult} + ${createB} = ${createA}，所以 ${createA} - ${createB} = ${createResult}。`
    ];
  }, [createChecked, createOp, createA, createB, createResult]);

  // ---------- 角色出题 ----------
  const [askQuestion, setAskQuestion] = useState<AskQuestion>(() => buildAskQuestion());
  const [askAnswer, setAskAnswer] = useState('');
  const [askChecked, setAskChecked] = useState<null | 'ok' | 'wrong'>(null);
  const [askSolvedCount, setAskSolvedCount] = useState(0);
  const [askCurrentSolved, setAskCurrentSolved] = useState(false);
  const askCharacter = getWorldLeadCharacter('number');

  const checkAsk = () => {
    const n = Number(askAnswer);
    if (!Number.isFinite(n) || askAnswer.trim() === '') return;
    if (n === askQuestion.answer) {
      soundEngine.playSuccess();
      setAskChecked('ok');
      if (!askCurrentSolved) {
        setAskCurrentSolved(true);
        setAskSolvedCount((c) => c + 1);
      }
    } else {
      soundEngine.playGentleNudge();
      setAskChecked('wrong');
    }
  };

  const nextAsk = () => {
    soundEngine.playTap();
    setAskQuestion(buildAskQuestion());
    setAskAnswer('');
    setAskChecked(null);
    setAskCurrentSolved(false);
  };

  // ---------- 分合表 ----------
  const [tableTotal, setTableTotal] = useState(12);
  const tableSplits = useMemo(() => getDecompositions(tableTotal), [tableTotal]);

  return (
    <main className="playground-shell" data-testid="math-playground">
      <section className="playground-header">
        <div>
          <span className="playground-pill">🎨 自由数学游乐场 · 不计入正式进度</span>
          <h2>我来出题，我来分一分！</h2>
          <p>分一分、自己出题、让角色考考你，还能查分合表。同一道题可以有好几种想法，不用只选一个答案。</p>
        </div>
        <button type="button" className="btn-secondary" onClick={onClose} data-testid="playground-close">
          ✕ 回到海岛地图
        </button>
      </section>

      <div className="playground-tabs" role="tablist">
        {(
          [
            ['explore', '🧺 分一分'],
            ['create', '✍️ 我出题'],
            ['ask', '🤖 角色出题'],
            ['table', '📋 分合表']
          ] as Array<[PlaygroundTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`playground-tab ${tab === id ? 'is-active' : ''}`}
            data-testid={`playground-tab-${id}`}
            onClick={() => {
              soundEngine.playTap();
              setTab(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'explore' && (
        <>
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
        </>
      )}

      {tab === 'create' && (
        <section className="playground-create" data-testid="playground-create">
          <div className="playground-create-controls">
            <div className="playground-control-group">
              <strong>1. 我想出一道什么题？</strong>
              <div className="playground-chip-row">
                <button
                  type="button"
                  className={`playground-chip ${createOp === 'add' ? 'playground-chip-active' : ''}`}
                  data-testid="playground-op-add"
                  onClick={() => {
                    soundEngine.playTap();
                    switchCreateOp('add');
                  }}
                >
                  ➕ 加法题
                </button>
                <button
                  type="button"
                  className={`playground-chip ${createOp === 'sub' ? 'playground-chip-active' : ''}`}
                  data-testid="playground-op-sub"
                  onClick={() => {
                    soundEngine.playTap();
                    switchCreateOp('sub');
                  }}
                >
                  ➖ 减法题
                </button>
              </div>
            </div>
            <div className="playground-control-group">
              <strong>2. 自己决定两个数字</strong>
              <div className="playground-number-pickers">
                <div className="playground-stepper">
                  <button
                    type="button"
                    className="btn-icon-pill"
                    data-testid="create-a-minus"
                    onClick={() => changeCreateA(-1)}
                  >
                    －
                  </button>
                  <span className="playground-total" data-testid="create-a">{createA}</span>
                  <button
                    type="button"
                    className="btn-icon-pill"
                    data-testid="create-a-plus"
                    onClick={() => changeCreateA(1)}
                  >
                    ＋
                  </button>
                </div>
                <span className="playground-op-symbol">{createOp === 'add' ? '＋' : '－'}</span>
                <div className="playground-stepper">
                  <button
                    type="button"
                    className="btn-icon-pill"
                    data-testid="create-b-minus"
                    onClick={() => changeCreateB(-1)}
                  >
                    －
                  </button>
                  <span className="playground-total" data-testid="create-b">{createB}</span>
                  <button
                    type="button"
                    className="btn-icon-pill"
                    data-testid="create-b-plus"
                    onClick={() => changeCreateB(1)}
                  >
                    ＋
                  </button>
                </div>
              </div>
              <small>{createOp === 'add' ? '两数相加控制在 20 以内，先试着自己算一算' : '减法要保证第一个数不小于第二个数'}</small>
            </div>
          </div>

          <div className="playground-create-board">
            <div className="playground-create-equation" data-testid="create-equation">
              {createOp === 'add' ? `${createA} + ${createB} = ?` : `${createA} - ${createB} = ?`}
            </div>
            <div className="playground-create-visual" data-testid="create-visual">
              <div className="create-visual-group">
                <span className="count-pill">第一组 {createA} 个</span>
                <div className="create-visual-items">
                  {Array.from({ length: createA }).map((_, i) => (
                    <span key={i} className="playground-token-static"><EmojiGlyph emoji={item.emoji} /></span>
                  ))}
                </div>
              </div>
              {createOp === 'add' ? (
                <div className="create-visual-group">
                  <span className="count-pill">第二组 {createB} 个</span>
                  <div className="create-visual-items">
                    {Array.from({ length: createB }).map((_, i) => (
                      <span key={i} className="playground-token-static"><EmojiGlyph emoji={item.emoji} /></span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="create-visual-group">
                  <span className="count-pill">要拿走 {createB} 个</span>
                  <div className="create-visual-items">
                    {Array.from({ length: createB }).map((_, i) => (
                      <span key={i} className="playground-token-static create-token-removed"><EmojiGlyph emoji={item.emoji} /></span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="playground-answer-row">
              <label htmlFor="create-answer-input">我的答案：</label>
              <input
                id="create-answer-input"
                type="number"
                inputMode="numeric"
                className="playground-answer-input"
                data-testid="create-answer"
                value={createAnswer}
                onChange={(e) => {
                  setCreateAnswer(e.target.value);
                  setCreateChecked(null);
                }}
              />
              <button type="button" className="btn-primary btn-check" data-testid="create-check" onClick={checkCreate}>
                ✅ 检查一下
              </button>
            </div>
            {createChecked === 'ok' && (
              <div className="playground-answer-ok" data-testid="create-feedback">
                🎉 对啦！{createA} {createOp === 'add' ? '+' : '-'} {createB} = {createResult}
                {createMethods.length > 0 && (
                  <ul className="create-methods" data-testid="create-methods">
                    {createMethods.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {createChecked === 'wrong' && (
              <div className="playground-answer-wrong" data-testid="create-feedback">
                🌱 再想一想：{createOp === 'add' ? buildAdditionHint(createA, createB) : buildSubtractionHint(createA, createB)}
              </div>
            )}
            {createChecked === 'empty' && (
              <div className="playground-answer-wrong" data-testid="create-feedback">
                ✏️ 先写下你的答案，再点“检查一下”。
              </div>
            )}
          </div>
        </section>
      )}

      {tab === 'ask' && (
        <section className="playground-ask" data-testid="playground-ask">
          <div className="playground-ask-character">
            <FamilyCharacter character={askCharacter} mood={askChecked === 'ok' ? 'celebrate' : 'think'} size={96} animated />
            <div className="playground-ask-bubble">
              <strong>🐷 数字王国的小考官出题啦：</strong>
              <p data-testid="ask-question">{askQuestion.prompt}</p>
              <small data-testid="ask-hint">{askQuestion.hint}</small>
            </div>
          </div>
          <div className="playground-answer-row">
            <label htmlFor="ask-answer-input">我的答案：</label>
            <input
              id="ask-answer-input"
              type="number"
              inputMode="numeric"
              className="playground-answer-input"
              data-testid="ask-answer"
              value={askAnswer}
              onChange={(e) => {
                setAskAnswer(e.target.value);
                setAskChecked(null);
              }}
            />
            <button type="button" className="btn-primary btn-check" data-testid="ask-check" onClick={checkAsk}>
              ✅ 回答
            </button>
            <button type="button" className="btn-secondary" data-testid="ask-next" onClick={nextAsk}>
              🔄 换一题
            </button>
          </div>
          {askChecked === 'ok' && (
            <p className="playground-answer-ok" data-testid="ask-feedback">
              🎉 答对啦！{askQuestion.prompt.replace('几', String(askQuestion.answer))} 你已经答对 {askSolvedCount} 题。
            </p>
          )}
          {askChecked === 'wrong' && (
            <p className="playground-answer-wrong" data-testid="ask-feedback">
              🌱 没关系，提示：{askQuestion.hint}
            </p>
          )}
        </section>
      )}

      {tab === 'table' && (
        <section className="playground-table" data-testid="playground-table">
          <div className="playground-table-block">
            <h3>🔟 10 的全部组成</h3>
            <div className="decomp-grid" data-testid="table-ten">
              {TEN_COMPOSITIONS.map((p) => (
                <span key={`${p.left}-${p.right}`} className="decomp-chip">
                  {p.left} + {p.right} = 10
                </span>
              ))}
            </div>
          </div>

          <div className="playground-table-block">
            <h3>🧱 11—20 的典型拆分（整十 + 几）</h3>
            <div className="decomp-grid" data-testid="table-teen">
              {TEEN_SPLITS.map((p) => (
                <span key={p.total} className="decomp-chip">
                  {p.total} = {p.left} + {p.right}
                </span>
              ))}
            </div>
            <p className="muted-small">常用凑十/拆数组合：</p>
            <div className="decomp-grid">
              {TEEN_KEY_SPLITS.map((p) => (
                <span key={`${p.total}-${p.left}`} className="decomp-chip decomp-chip-soft">
                  {p.total} = {p.left} + {p.right}
                </span>
              ))}
            </div>
          </div>

          <div className="playground-table-block">
            <h3>🧩 已知总数求部分 / 已知部分求另一部分</h3>
            <div className="decomp-grid" data-testid="table-partwhole">
              {PART_WHOLE_CASES.map((c) => (
                <span key={c.prompt} className="decomp-chip">
                  {c.prompt} → {c.missing}
                </span>
              ))}
            </div>
          </div>

          <div className="playground-table-block">
            <h3>🔀 同一个数，有几种拆法？</h3>
            <div className="playground-stepper">
              <button
                type="button"
                className="btn-icon-pill"
                data-testid="table-total-minus"
                onClick={() => setTableTotal((v) => Math.max(5, v - 1))}
              >
                －
              </button>
              <span className="playground-total" data-testid="table-total">{tableTotal}</span>
              <button
                type="button"
                className="btn-icon-pill"
                data-testid="table-total-plus"
                onClick={() => setTableTotal((v) => Math.min(20, v + 1))}
              >
                ＋
              </button>
            </div>
            <div className="decomp-grid" data-testid="table-all-splits">
              {tableSplits.map((p) => (
                <span key={p.left} className="decomp-chip decomp-chip-soft">
                  {p.total} = {p.left} + {p.right}
                </span>
              ))}
            </div>
            <p className="muted-small">一共有 {tableSplits.length} 种两份拆法（不把 0 和它自己算进去）。</p>
          </div>
        </section>
      )}
    </main>
  );
};