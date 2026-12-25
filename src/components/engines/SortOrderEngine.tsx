import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SortOrderTask, SortToken } from '../../types/curriculum';
import { guessChildPattern, PatternGuessResult } from '../../utils/patternGuesser';
import { soundEngine } from '../../utils/sound';
import { EmojiGlyph } from '../common/EmojiGlyph';

interface SortOrderEngineProps {
  task: SortOrderTask;
  solved: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onComplete: () => void;
}

export const SortOrderEngine: React.FC<SortOrderEngineProps> = ({
  task,
  solved,
  onAttemptWrong,
  onComplete
}) => {
  const tokenMap = new Map<string, SortToken>(task.tokens.map((t) => [t.id, t]));

  // Mode 1: order-all (tap-to-swap OR pointer-events drag, works with touch / mouse / pen)
  const [orderList, setOrderList] = useState<string[]>(() => task.tokens.map((t) => t.id));
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [dragState, setDragState] = useState<{
    fromIdx: number;
    overIdx: number;
    pointerX: number;
    pointerY: number;
  } | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dragMetaRef = useRef<{
    pointerId: number;
    fromIdx: number;
    startX: number;
    startY: number;
    active: boolean;
    targetIdx: number;
  } | null>(null);
  const suppressClickRef = useRef(false);

  // Mode 2: fill-blanks
  const [filledMap, setFilledMap] = useState<Record<string, string>>({});
  const blankSlots = (task.slots || []).filter((s) => !s.fixedTokenId);
  const [activeSlotId, setActiveSlotId] = useState<string>(blankSlots[0]?.id || '');

  // Mode 3: fix-one
  const [seqState, setSeqState] = useState<string[]>(() => [...(task.sequence || [])]);
  const [pickedFixIdx, setPickedFixIdx] = useState<number | null>(null);

  // Mode 4: create-pattern (child creates, owl guesses!)
  const [createdSeq, setCreatedSeq] = useState<string[]>([]);
  const [guessResult, setGuessResult] = useState<PatternGuessResult | null>(null);

  // Mode 5: matrix-fill (2D pattern matrix, 3x3 logic table, 4x4 color/shape Sudoku)
  const matrixBlanks = (task.matrixCells || []).filter((cell) => !cell.fixedTokenId);
  const [matrixFilled, setMatrixFilled] = useState<Record<string, string>>({});
  const [activeMatrixKey, setActiveMatrixKey] = useState<string>(() =>
    matrixBlanks[0] ? `${matrixBlanks[0].r}-${matrixBlanks[0].c}` : ''
  );

  // --- Mode: order-all ---
  if (task.mode === 'order-all') {
    const swapItems = (i: number, j: number) => {
      if (solved || i === j) return;
      soundEngine.playPop();
      setOrderList((prev) => {
        const next = [...prev];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
      });
    };

    const handleCardTap = (idx: number) => {
      if (solved || suppressClickRef.current) return;
      if (selectedIdx === null) {
        soundEngine.playTap();
        setSelectedIdx(idx);
      } else if (selectedIdx === idx) {
        setSelectedIdx(null);
      } else {
        swapItems(selectedIdx, idx);
        setSelectedIdx(null);
      }
    };

    /** 找到离指针最近的卡片下标（兼容卡片换行后的 2D 布局） */
    const findNearestCardIndex = (clientX: number, clientY: number): number => {
      let bestIdx = 0;
      let bestDist = Infinity;
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dist = (clientX - cx) ** 2 + (clientY - cy) ** 2;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      });
      return bestIdx;
    };

    const handlePointerDown = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
      if (solved) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragMetaRef.current = {
        pointerId: e.pointerId,
        fromIdx: idx,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        targetIdx: idx
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // 某些浏览器在指针已释放时可能抛错，忽略即可
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const meta = dragMetaRef.current;
      if (!meta || meta.pointerId !== e.pointerId || solved) return;
      const dx = e.clientX - meta.startX;
      const dy = e.clientY - meta.startY;
      if (!meta.active) {
        // 移动超过 7px 才判定为“拖动”，否则保持为“点击”
        if (Math.hypot(dx, dy) < 7) return;
        meta.active = true;
        soundEngine.playTap();
        setSelectedIdx(null);
      }
      if (e.cancelable) e.preventDefault();
      const overIdx = findNearestCardIndex(e.clientX, e.clientY);
      meta.targetIdx = overIdx;
      setDragState({
        fromIdx: meta.fromIdx,
        overIdx,
        pointerX: e.clientX,
        pointerY: e.clientY
      });
    };

    const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
      const meta = dragMetaRef.current;
      if (!meta || meta.pointerId !== e.pointerId) return;
      dragMetaRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // 忽略已释放的指针
      }
      if (!meta.active) {
        setDragState(null);
        return;
      }
      // 拖动结束后浏览器可能补发一次 click，短暂屏蔽以免误触发“点击交换”
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
      setDragState(null);
      if (!cancelled && meta.targetIdx !== meta.fromIdx) {
        soundEngine.playPop();
        setOrderList((prev) => {
          const next = [...prev];
          const [moved] = next.splice(meta.fromIdx, 1);
          next.splice(meta.targetIdx, 0, moved);
          return next;
        });
      }
    };

    const handleCheckOrder = () => {
      if (solved) return;
      const isValid = (task.validOrders || []).some(
        (valid) => valid.length === orderList.length && valid.every((id, i) => id === orderList[i])
      );
      if (isValid) {
        soundEngine.playSuccess();
        onComplete();
      } else {
        soundEngine.playGentleNudge();
        onAttemptWrong('顺序还差一点点！点两张卡片就能交换位置，也可以拖动它们哦。');
      }
    };

    return (
      <div className="engine-stage">
        <p className="interact-tip">
          👆 先后点两张卡片交换位置，或按住卡片拖到目标位置松手（手指、触控笔、鼠标都可以）
        </p>
        <div className={`sort-row ${dragState ? 'sort-row-dragging' : ''}`}>
          {orderList.map((id, idx) => {
            const tok = tokenMap.get(id);
            if (!tok) return null;
            const isDraggingOrigin = dragState?.fromIdx === idx;
            const isDropTarget = Boolean(dragState && dragState.overIdx === idx && dragState.fromIdx !== idx);
            return (
              <div
                key={id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                role="button"
                tabIndex={solved ? -1 : 0}
                aria-pressed={selectedIdx === idx}
                aria-label={`第 ${idx + 1} 位：${tok.label}。点击选中后可与其他卡片交换，也可以拖动排序`}
                onPointerDown={(e) => handlePointerDown(idx, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => finishPointerDrag(e, false)}
                onPointerCancel={(e) => finishPointerDrag(e, true)}
                onClick={() => handleCardTap(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCardTap(idx);
                  }
                }}
                className={`sort-card ${selectedIdx === idx ? 'sort-selected' : ''} ${isDraggingOrigin ? 'sort-placeholder' : ''} ${isDropTarget ? 'sort-drop-target' : ''} ${solved ? 'opt-correct' : ''}`}
              >
                <span className="sort-pos">{isDropTarget ? '放到这里' : `第 ${idx + 1}`}</span>
                <span className="sort-emoji">{isDraggingOrigin ? '✋' : <EmojiGlyph emoji={tok.emoji} />}</span>
                <span className="sort-label">{tok.label}</span>
              </div>
            );
          })}
        </div>
        {dragState && (() => {
          const draggingTok = tokenMap.get(orderList[dragState.fromIdx]);
          if (!draggingTok) return null;
          return createPortal(
            <div
              className="sort-card sort-ghost"
              aria-hidden="true"
              style={{ left: dragState.pointerX, top: dragState.pointerY }}
            >
              <span className="sort-emoji"><EmojiGlyph emoji={draggingTok.emoji} /></span>
              <span className="sort-label">{draggingTok.label}</span>
            </div>,
            document.body
          );
        })()}
        {dragState && (
          <p className="drag-tip" role="status">
            ✋ 拖到想放的位置，松手就排好啦！
          </p>
        )}
        {!solved && (
          <button className="btn-primary btn-check" onClick={handleCheckOrder}>
            ✅ 排好队啦，检查一下
          </button>
        )}
      </div>
    );
  }

  // --- Mode: fill-blanks ---
  if (task.mode === 'fill-blanks') {
    const slots = task.slots || [];

    const placeToken = (tokenId: string) => {
      if (solved || !activeSlotId) return;
      soundEngine.playPop();
      const next = { ...filledMap, [activeSlotId]: tokenId };
      setFilledMap(next);
      // Auto-advance to next empty slot
      const nextEmpty = blankSlots.find((s) => s.id !== activeSlotId && !next[s.id]);
      if (nextEmpty) setActiveSlotId(nextEmpty.id);
    };

    const handleCheckBlanks = () => {
      if (solved) return;
      const missing = blankSlots.some((s) => !filledMap[s.id]);
      if (missing) {
        soundEngine.playGentleNudge();
        onAttemptWrong('还有带问号的空格没填完哦，点一下下面的选项放进去吧！');
        return;
      }
      const allCorrect = blankSlots.every((s) =>
        (s.expectedTokenIds || []).includes(filledMap[s.id])
      );
      if (allCorrect) {
        soundEngine.playSuccess();
        onComplete();
      } else {
        soundEngine.playGentleNudge();
        onAttemptWrong('再念一遍前面的规律，点问号格子可以换一个试试看！');
      }
    };

    return (
      <div className="engine-stage">
        <div className="slot-track">
          {slots.map((slot) => {
            const fixed = slot.fixedTokenId
              ? tokenMap.get(slot.fixedTokenId) ?? {
                  id: slot.fixedTokenId,
                  label: slot.fixedTokenId,
                  emoji: '🔢'
                }
              : null;
            const filled = filledMap[slot.id] ? tokenMap.get(filledMap[slot.id]) : null;
            const isActive = !fixed && activeSlotId === slot.id;
            return (
              <button
                key={slot.id}
                type="button"
                disabled={Boolean(fixed) || solved}
                onClick={() => {
                  soundEngine.playTap();
                  setActiveSlotId(slot.id);
                }}
                className={`track-cell ${fixed ? 'cell-fixed' : 'cell-blank'} ${isActive ? 'cell-active' : ''} ${solved ? 'opt-correct' : ''}`}
              >
                <span className="track-emoji">
                  {fixed ? <EmojiGlyph emoji={fixed.emoji} /> : filled ? <EmojiGlyph emoji={filled.emoji} /> : '❓'}
                </span>
                <small>{fixed ? fixed.label : filled ? filled.label : '点这里填'}</small>
              </button>
            );
          })}
        </div>

        {!solved && (
          <>
            <p className="interact-tip">👇 点选下面合适的积木，放进亮起来的问号格子里</p>
            <div className="token-tray">
              {task.tokens.map((tok) => (
                <button
                  key={tok.id}
                  className="tray-token"
                  onClick={() => placeToken(tok.id)}
                >
                  <span><EmojiGlyph emoji={tok.emoji} /></span>
                  <small>{tok.label}</small>
                </button>
              ))}
            </div>
            <button className="btn-primary btn-check" onClick={handleCheckBlanks}>
              ✅ 填好了，检查一下
            </button>
          </>
        )}
      </div>
    );
  }

  // --- Mode: fix-one ---
  if (task.mode === 'fix-one') {
    const replaceSelectedWith = (tokenId: string) => {
      if (solved || pickedFixIdx === null) return;
      soundEngine.playPop();
      setSeqState((prev) => {
        const next = [...prev];
        next[pickedFixIdx] = tokenId;
        return next;
      });
    };

    const handleCheckFix = () => {
      if (solved) return;
      const bIdx = task.brokenIndex ?? 0;
      const orig = task.sequence || [];
      const untouchedOthers = seqState.every((val, i) => i === bIdx || val === orig[i]);
      const fixedTarget = (task.expectedReplacementIds || []).includes(seqState[bIdx]);
      if (untouchedOthers && fixedTarget) {
        soundEngine.playSuccess();
        onComplete();
      } else {
        soundEngine.playGentleNudge();
        onAttemptWrong('先从左到右把规律分组念一念，只把坏掉的那一块换回正确的图案哦！（点“恢复原状”可重来）');
      }
    };

    return (
      <div className="engine-stage">
        <p className="interact-tip">🔍 第一步：点出放错的那一块；第二步：点下面的正确积木替换它</p>
        <div className="slot-track">
          {seqState.map((tid, idx) => {
            const tok = tokenMap.get(tid);
            const isPicked = pickedFixIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={solved}
                onClick={() => {
                  soundEngine.playTap();
                  setPickedFixIdx(idx);
                }}
                className={`track-cell cell-editable ${isPicked ? 'cell-active' : ''} ${solved ? 'opt-correct' : ''}`}
              >
                <span className="track-emoji">{tok ? <EmojiGlyph emoji={tok.emoji} /> : null}</span>
                <small>第 {idx + 1} 块</small>
              </button>
            );
          })}
        </div>

        {!solved && (
          <>
            <div className="token-tray">
              {task.tokens.map((tok) => (
                <button
                  key={tok.id}
                  className="tray-token"
                  disabled={pickedFixIdx === null}
                  onClick={() => replaceSelectedWith(tok.id)}
                >
                  <span><EmojiGlyph emoji={tok.emoji} /></span>
                  <small>换成{tok.label}</small>
                </button>
              ))}
            </div>
            <div className="engine-footer-actions">
              <button
                className="btn-secondary"
                onClick={() => {
                  soundEngine.playTap();
                  setSeqState([...(task.sequence || [])]);
                  setPickedFixIdx(null);
                }}
              >
                ↺ 恢复原状
              </button>
              <button className="btn-primary btn-check" onClick={handleCheckFix}>
                ✅ 修好了，检查一下
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  // --- Mode: matrix-fill (2D matrix / logic grid / 4x4 Sudoku) ---
  if (task.mode === 'matrix-fill') {
    const gRows = task.gridRows || 3;
    const gCols = task.gridCols || 3;
    const cellMap = new Map((task.matrixCells || []).map((c) => [`${c.r}-${c.c}`, c]));

    const placeMatrixToken = (tokenId: string) => {
      if (solved || !activeMatrixKey) return;
      soundEngine.playPop();
      const next = { ...matrixFilled, [activeMatrixKey]: tokenId };
      setMatrixFilled(next);
      const nextEmpty = matrixBlanks.find(
        (b) => `${b.r}-${b.c}` !== activeMatrixKey && !next[`${b.r}-${b.c}`]
      );
      if (nextEmpty) setActiveMatrixKey(`${nextEmpty.r}-${nextEmpty.c}`);
    };

    const handleCheckMatrix = () => {
      if (solved) return;
      const missing = matrixBlanks.some((b) => !matrixFilled[`${b.r}-${b.c}`]);
      if (missing) {
        soundEngine.playGentleNudge();
        onAttemptWrong('还有带问号的格子没填完哦，点选问号格子再点下面的图案放进去！');
        return;
      }

      if (task.sudokuCheck) {
        // Validate every row and every column has all unique tokens!
        const grid: string[][] = [];
        for (let r = 0; r < gRows; r++) {
          const rowVals: string[] = [];
          for (let c = 0; c < gCols; c++) {
            const spec = cellMap.get(`${r}-${c}`);
            const val = spec?.fixedTokenId || matrixFilled[`${r}-${c}`] || '';
            rowVals.push(val);
          }
          grid.push(rowVals);
        }
        const rowsOk = grid.every((row) => new Set(row).size === gCols);
        let colsOk = true;
        for (let c = 0; c < gCols; c++) {
          const colSet = new Set(grid.map((row) => row[c]));
          if (colSet.size !== gRows) colsOk = false;
        }
        if (rowsOk && colsOk) {
          soundEngine.playSuccess();
          onComplete();
        } else {
          soundEngine.playGentleNudge();
          onAttemptWrong('检查一下每一横排和每一竖排：有没有出现重复的图案？点一下格子就可以换掉哦！');
        }
        return;
      }

      const allMatch = matrixBlanks.every((b) =>
        (b.expectedTokenIds || []).includes(matrixFilled[`${b.r}-${b.c}`])
      );
      if (allMatch) {
        soundEngine.playSuccess();
        onComplete();
      } else {
        soundEngine.playGentleNudge();
        onAttemptWrong('再横着看看、竖着看看线索和规律，点一下问号格子就可以换别的图案试试！');
      }
    };

    const hasColHeaders = Boolean(task.colHeaders && task.colHeaders.length === gCols);
    const hasRowHeaders = Boolean(task.rowHeaders && task.rowHeaders.length === gRows);

    return (
      <div className="engine-stage matrix-stage">
        <div
          className="matrix-board"
          style={{
            gridTemplateColumns: `${hasRowHeaders ? '82px ' : ''}repeat(${gCols}, minmax(60px, 76px))`
          }}
        >
          {hasColHeaders && hasRowHeaders && <div className="matrix-corner" />}
          {hasColHeaders &&
            task.colHeaders!.map((ch, i) => (
              <div key={`ch-${i}`} className="matrix-header">
                {ch}
              </div>
            ))}

          {Array.from({ length: gRows }).map((_, r) => (
            <React.Fragment key={`mr-${r}`}>
              {hasRowHeaders && <div className="matrix-header matrix-row-header">{task.rowHeaders![r]}</div>}
              {Array.from({ length: gCols }).map((__, c) => {
                const key = `${r}-${c}`;
                const spec = cellMap.get(key);
                const fixed = spec?.fixedTokenId
                  ? tokenMap.get(spec.fixedTokenId) ?? {
                      id: spec.fixedTokenId,
                      label: spec.fixedTokenId,
                      emoji: '🔢'
                    }
                  : null;
                const filled = matrixFilled[key] ? tokenMap.get(matrixFilled[key]) : null;
                const isActive = !fixed && activeMatrixKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={Boolean(fixed) || solved}
                    onClick={() => {
                      soundEngine.playTap();
                      setActiveMatrixKey(key);
                    }}
                    className={`matrix-cell ${fixed ? 'cell-fixed' : 'cell-blank'} ${isActive ? 'cell-active' : ''} ${solved ? 'opt-correct' : ''}`}
                    aria-label={`第${r + 1}行第${c + 1}列`}
                  >
                    <span className="matrix-emoji">
                      {fixed ? <EmojiGlyph emoji={fixed.emoji} /> : filled ? <EmojiGlyph emoji={filled.emoji} /> : '❓'}
                    </span>
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>

        {!solved && (
          <>
            <p className="interact-tip">👇 先点亮一个问号格子，再点下面对应的图案放进去</p>
            <div className="token-tray">
              {task.tokens.map((tok) => (
                <button
                  key={tok.id}
                  className="tray-token"
                  onClick={() => placeMatrixToken(tok.id)}
                >
                  <span><EmojiGlyph emoji={tok.emoji} /></span>
                  <small>{tok.label}</small>
                </button>
              ))}
            </div>
            <div className="engine-footer-actions">
              <button
                className="btn-secondary"
                onClick={() => {
                  soundEngine.playTap();
                  setMatrixFilled({});
                  if (matrixBlanks[0]) setActiveMatrixKey(`${matrixBlanks[0].r}-${matrixBlanks[0].c}`);
                }}
              >
                ↺ 清空重填
              </button>
              <button className="btn-primary btn-check" onClick={handleCheckMatrix}>
                ✅ 填好了，检查一下
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  // --- Mode: create-pattern (Kid creates, Owl guesses!) ---
  const minLen = task.minPatternLength ?? 6;
  const handleAskOwl = () => {
    if (createdSeq.length < minLen) {
      soundEngine.playGentleNudge();
      onAttemptWrong(`请再多放几颗宝石，至少摆满 ${minLen} 颗，小猫头鹰才能猜你的秘密规律哦！`);
      return;
    }
    soundEngine.playPop();
    setGuessResult(guessChildPattern(createdSeq));
  };

  return (
    <div className="engine-stage">
      <div className="creator-strip">
        {createdSeq.length === 0 ? (
          <span className="empty-hint">点下面的彩色积木，开始摆出你的秘密规律（至少 {minLen} 个）</span>
        ) : (
          createdSeq.map((sym, idx) => (
            <span key={idx} className="creator-bead pop-in"><EmojiGlyph emoji={sym} /></span>
          ))
        )}
      </div>

      {!solved && (
        <div className="token-tray">
          {task.tokens.map((tok) => (
            <button
              key={tok.id}
              className="tray-token"
              disabled={createdSeq.length >= 12}
              onClick={() => {
                soundEngine.playPop();
                setCreatedSeq((prev) => [...prev, tok.emoji]);
                setGuessResult(null);
              }}
            >
              <span><EmojiGlyph emoji={tok.emoji} /></span>
              <small>{tok.label}</small>
            </button>
          ))}
        </div>
      )}

      {!solved && (
        <div className="engine-footer-actions">
          <button
            className="btn-secondary"
            disabled={createdSeq.length === 0}
            onClick={() => {
              soundEngine.playTap();
              setCreatedSeq((prev) => prev.slice(0, -1));
              setGuessResult(null);
            }}
          >
            ⌫ 撤回一个
          </button>
          <button
            className="btn-secondary"
            disabled={createdSeq.length === 0}
            onClick={() => {
              soundEngine.playTap();
              setCreatedSeq([]);
              setGuessResult(null);
            }}
          >
            ↺ 清空重摆
          </button>
          <button className="btn-primary" onClick={handleAskOwl}>
            🦉 让小猫头鹰猜规律！
          </button>
        </div>
      )}

      {guessResult && (
        <div className="owl-guess-box">
          <p><strong>🦉 小猫头鹰说：</strong>{guessResult.message}</p>
          {!solved && (
            <div className="owl-confirm-row">
              <button
                className="btn-primary"
                onClick={() => {
                  soundEngine.playSuccess();
                  onComplete();
                }}
              >
                🎉 猜对啦！我也讲清楚规律了
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  soundEngine.playSuccess();
                  onComplete();
                }}
              >
                😄 哈哈我考住小猫头鹰啦（完成）
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
