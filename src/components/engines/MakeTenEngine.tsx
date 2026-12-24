import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MakeTenTask, ObservedStrategy } from '../../types/curriculum';
import { soundEngine } from '../../utils/sound';
import { EmojiGlyph } from '../common/EmojiGlyph';
import { OBSERVED_STRATEGY_LABELS } from '../../utils/strategyLabels';

interface MakeTenEngineProps {
  task: MakeTenTask;
  solved: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onComplete: () => void;
  /** V2.3.2：把「实际操作中观察到的策略」上报给 TaskRunner，仅在操作有证据时调用 */
  onStrategyObserved?: (strategy: ObservedStrategy) => void;
}

type DragMeta = {
  pointerId: number;
  source: 'left' | 'right';
  startX: number;
  startY: number;
  active: boolean;
};

const DRAG_THRESHOLD = 7;

/**
 * V2.3 凑十魔法屋核心交互：
 * - add（8+5）：孩子亲手把右组物品拖/点 2 个到左组，凑满 10 后锁定，再选最终答案；
 * - subtract（13-5）：把物品拖/点进“拿走”盘，拿满 5 个后显示分步算式，再选答案。
 * 支持触摸拖拽 + 点按双模、撤销、重置，全程不破坏数量守恒。
 */
export const MakeTenEngine: React.FC<MakeTenEngineProps> = ({
  task,
  solved,
  onAttemptWrong,
  onComplete,
  onStrategyObserved
}) => {
  const isAdd = task.mode === 'add';
  const [moved, setMoved] = useState(0);
  const [takeHistory, setTakeHistory] = useState<Array<'left' | 'right'>>([]);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [dragState, setDragState] = useState<{
    source: 'left' | 'right';
    x: number;
    y: number;
    overTarget: boolean;
  } | null>(null);
  const dragMetaRef = useRef<DragMeta | null>(null);
  const suppressClickRef = useRef(false);
  const leftBoxRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const suppressTimerRef = useRef<number | null>(null);

  // V2.3.1：takenRight / takenLeft 由 takeHistory 单一事实源派生，避免多份 state 不一致
  const takenRight = useMemo(() => takeHistory.filter((x) => x === 'right').length, [takeHistory]);
  const takenLeft = useMemo(() => takeHistory.filter((x) => x === 'left').length, [takeHistory]);

  const neededForTen = Math.max(0, 10 - task.leftCount);
  const addStepDone = moved >= neededForTen;
  const subtractCount = task.subtractCount ?? 0;
  const takenTotal = takeHistory.length;
  const subtractStepDone = takenTotal >= subtractCount;
  const stepDone = isAdd ? addStepDone : subtractStepDone;

  const leftNow = isAdd ? task.leftCount + moved : Math.max(0, task.leftCount - takenLeft);
  const rightNow = isAdd ? Math.max(0, task.rightCount - moved) : Math.max(0, task.rightCount - takenRight);
  const trayNow = takenTotal;

  const targetTotal = isAdd ? task.leftCount + task.rightCount : task.totalCount - subtractCount;
  // V2.3.1 去剧透：未答对前最终得数一律掩码为「?」，答对后才揭晓
  const answerSlot = solved ? targetTotal : '?';

  /**
   * V2.3.3：策略必须看「操作顺序」，不能只看两边最终拿了多少。
   * - 破十：所有拿走动作都发生在整十组；
   * - 平十：先把散数全部拿完，再拿整十组；
   * - 其余完成方式：混合拆分。
   */
  const isBreakTenSequence =
    subtractCount > 0 &&
    takeHistory.length === subtractCount &&
    takeHistory.every((side) => side === 'left');

  const isFlatTenSequence =
    subtractCount > 0 &&
    task.rightCount > 0 &&
    takeHistory.length === subtractCount &&
    takeHistory.slice(0, task.rightCount).every((side) => side === 'right') &&
    takeHistory.slice(task.rightCount).every((side) => side === 'left');

  const stepEquation = useMemo(() => {
    if (isAdd) {
      return `${task.leftCount} + ${neededForTen} = 10，10 + ${Math.max(0, task.rightCount - neededForTen)} = ${answerSlot}`;
    }
    // 退位减：算式严格跟随孩子刚才的拿取顺序
    if (isFlatTenSequence) {
      const fromTen = subtractCount - task.rightCount;
      return `${task.totalCount} - ${task.rightCount} - ${fromTen} = ${answerSlot}`;
    }
    if (isBreakTenSequence) {
      const leftAfter = 10 - subtractCount;
      return `10 - ${subtractCount} = ${leftAfter}，${leftAfter} + ${task.rightCount} = ${answerSlot}`;
    }
    // 其余混合拿法 → 直接数剩下
    return `剩余 ${leftNow} + ${rightNow} = ${answerSlot}`;
  }, [
    isAdd,
    task.leftCount,
    task.rightCount,
    task.totalCount,
    neededForTen,
    subtractCount,
    leftNow,
    rightNow,
    answerSlot,
    isFlatTenSequence,
    isBreakTenSequence
  ]);

  /**
   * V2.3.3 策略观察（只记录有操作证据的结论）：
   * - 加法：把右组刚好搬够 10-leftCount 个 → 凑十法；
   * - 退位减：全部从整十拿 → 破十法；先拿完散数再拿整十 → 平十法；其余交错 → 混合拆分；
   * - 步骤未完成 → 未知。
   * 本引擎的退位减题要求 subtractCount > rightCount，因此「只拿散数」不可达，不再产生 direct-count 分支。
   */
  const observedStrategy = useMemo<ObservedStrategy>(() => {
    if (isAdd) {
      return addStepDone ? 'make-ten' : 'unknown';
    }
    if (!subtractStepDone) return 'unknown';
    if (isBreakTenSequence) return 'break-ten';
    if (isFlatTenSequence) return 'flat-ten';
    return 'mixed-split';
  }, [isAdd, addStepDone, subtractStepDone, isBreakTenSequence, isFlatTenSequence]);

  useEffect(() => {
    // V2.3.4：撤销/未完成时也要上报 unknown，及时清空 TaskRunner 里的旧策略引用
    onStrategyObserved?.(observedStrategy);
    // 只在观察结论变化时上报，避免每次渲染重复回调
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [observedStrategy]);

  const blockSuppressClick = () => {
    suppressClickRef.current = true;
    if (suppressTimerRef.current) window.clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 80);
  };

  // V2.3.1：卸载时清理点击抑制定时器，避免组件切走后回调仍在跑
  useEffect(
    () => () => {
      if (suppressTimerRef.current) {
        window.clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = null;
      }
    },
    []
  );

  const moveAdd = () => {
    if (solved || moved >= neededForTen) return;
    soundEngine.playPop();
    setSelectedChoice(null);
    setMoved((m) => Math.min(neededForTen, m + 1));
  };

  const takeSubtract = (source: 'left' | 'right') => {
    if (solved || takenTotal >= subtractCount) return;
    if (source === 'left' && leftNow <= 0) return;
    if (source === 'right' && rightNow <= 0) return;
    soundEngine.playPop();
    setSelectedChoice(null);
    setTakeHistory((h) => [...h, source]);
  };

  const handleTokenMove = (source: 'left' | 'right') => {
    if (suppressClickRef.current) return;
    if (isAdd) {
      if (source === 'right') moveAdd();
      return;
    }
    takeSubtract(source);
  };

  const handleUndo = () => {
    if (solved) return;
    soundEngine.playTap();
    setSelectedChoice(null);
    if (isAdd) {
      if (moved > 0) setMoved((m) => m - 1);
      return;
    }
    // V2.3.1：撤销只改 takeHistory 这一处事实源，takenRight / takenLeft 自动跟着回退
    setTakeHistory((history) => (history.length === 0 ? history : history.slice(0, -1)));
  };

  const handleReset = () => {
    if (solved) return;
    soundEngine.playTap();
    setMoved(0);
    setTakeHistory([]);
    setSelectedChoice(null);
  };

  const isOverDropTarget = (clientX: number, clientY: number): boolean => {
    const el = isAdd ? leftBoxRef.current : trayRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const pad = 12;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  /**
   * V2.3.1：浮空幽灵的视觉中心在指针上方约 40px，
   * 命中判定同时接受「视觉中心」和「手指落点」，孩子看哪儿放哪儿都能成功。
   */
  const hitsDropTarget = (clientX: number, clientY: number): boolean =>
    isOverDropTarget(clientX, clientY - 40) || isOverDropTarget(clientX, clientY);

  const handlePointerDown = (source: 'left' | 'right', e: React.PointerEvent<HTMLButtonElement>) => {
    if (solved) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (isAdd && source === 'left') return;
    if (isAdd && moved >= neededForTen) return;
    if (!isAdd && takenTotal >= subtractCount) return;
    dragMetaRef.current = {
      pointerId: e.pointerId,
      source,
      startX: e.clientX,
      startY: e.clientY,
      active: false
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 旧版 WebKit 不支持指针捕获时仍可走点击模式
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const meta = dragMetaRef.current;
    if (!meta || meta.pointerId !== e.pointerId || solved) return;
    const dx = e.clientX - meta.startX;
    const dy = e.clientY - meta.startY;
    if (!meta.active) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      meta.active = true;
      soundEngine.playTap();
    }
    if (e.cancelable) e.preventDefault();
    setDragState({
      source: meta.source,
      x: e.clientX,
      y: e.clientY,
      overTarget: hitsDropTarget(e.clientX, e.clientY)
    });
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const meta = dragMetaRef.current;
    if (!meta || meta.pointerId !== e.pointerId) return;
    dragMetaRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (!meta.active) {
      setDragState(null);
      return;
    }
    blockSuppressClick();
    const dropped = !cancelled && hitsDropTarget(e.clientX, e.clientY);
    setDragState(null);
    if (!dropped) return;
    if (isAdd) {
      if (meta.source === 'right') moveAdd();
    } else {
      takeSubtract(meta.source);
    }
  };

  const chooseAnswer = (n: number) => {
    if (solved || !stepDone) return;
    setSelectedChoice(n);
    if (task.validAnswers.includes(String(n))) {
      soundEngine.playSuccess();
      onComplete();
    } else {
      soundEngine.playGentleNudge();
      onAttemptWrong('再数一数两边现在一共有多少个，答案就在你面前哦！');
    }
  };

  const renderTokenGroup = (
    side: 'left' | 'right',
    count: number,
    label: string,
    extraClass: string,
    refEl?: React.RefObject<HTMLDivElement>
  ) => (
    <div
      ref={refEl}
      className={`make-ten-group ${extraClass} ${dragState?.overTarget && ((isAdd && side === 'left') || (!isAdd && false)) ? 'make-ten-drop-target' : ''}`}
      data-testid={`make-ten-${side}`}
    >
      <div className="make-ten-group-head">
        <strong>{label}</strong>
        <span className="count-pill">{count} 个</span>
      </div>
      <div className="make-ten-items">
        {Array.from({ length: count }).map((_, idx) => {
          const clickable = isAdd
            ? side === 'right' && !addStepDone
            : !subtractStepDone && (side === 'left' ? leftNow > 0 : rightNow > 0);
          const isPlaceholder =
            Boolean(dragState) &&
            dragState?.source === side &&
            ((isAdd && side === 'right' && idx === count - 1) ||
              (!isAdd && side === dragState?.source && idx === count - 1));
          return (
            <button
              key={`${side}-${idx}`}
              type="button"
              className={`make-ten-token ${clickable ? 'make-ten-token-clickable' : ''} ${isPlaceholder ? 'token-placeholder' : ''}`}
              disabled={solved || !clickable}
              onClick={() => handleTokenMove(side)}
              onPointerDown={(e) => handlePointerDown(side, e)}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => finishPointerDrag(e, false)}
              onPointerCancel={(e) => finishPointerDrag(e, true)}
              aria-label={`${label}的${task.itemName}`}
              title={clickable ? '点一下移动，或按住拖过去' : label}
            >
              <EmojiGlyph emoji={task.itemEmoji} />
            </button>
          );
        })}
        {count === 0 && <span className="empty-hint">空空的</span>}
      </div>
    </div>
  );

  return (
    <div
      className="engine-stage make-ten-stage"
      data-testid="make-ten-engine"
      data-observed-strategy={observedStrategy}
      data-take-history={takeHistory.join(',')}
    >
      <div className="make-ten-board">
        {isAdd ? (
          <>
            {renderTokenGroup('left', leftNow, '左边（凑十组）', 'make-ten-left', leftBoxRef)}
            <div className="make-ten-plus">+</div>
            {renderTokenGroup('right', rightNow, '右边（待搬组）', 'make-ten-right')}
          </>
        ) : (
          <>
            {renderTokenGroup('left', leftNow, `整十一组（${task.leftCount} 个）`, 'make-ten-left')}
            {renderTokenGroup('right', rightNow, `散的（${task.rightCount} 个）`, 'make-ten-right')}
            <div
              ref={trayRef}
              className={`make-ten-tray ${dragState?.overTarget ? 'make-ten-drop-target' : ''}`}
              data-testid="make-ten-tray"
            >
              <div className="make-ten-group-head">
                <strong>拿走盘（要拿走 {subtractCount} 个）</strong>
                <span className="count-pill">{trayNow} 个</span>
              </div>
              <div className="make-ten-items">
                {Array.from({ length: trayNow }).map((_, i) => (
                  <span key={i} className="make-ten-token make-ten-token-removed" aria-hidden="true">
                    <EmojiGlyph emoji={task.itemEmoji} />
                  </span>
                ))}
                {trayNow === 0 && <span className="empty-hint">把要拿走的拖到这里</span>}
              </div>
            </div>
          </>
        )}
      </div>

      <p className="make-ten-tip" role="status">
        {isAdd
          ? addStepDone
            ? `🎉 左边凑成 10 啦！右边还剩 ${rightNow} 个，10 + ${rightNow} = ${answerSlot}`
            : `试着把右边 ${task.itemName} 拖 ${neededForTen - moved} 个到左边，让左边凑成 10。`
          : subtractStepDone
            ? `🎉 拿走 ${subtractCount} 个啦！${stepEquation}`
            : `把要拿走的 ${task.itemName} 拖到“拿走盘”，还差 ${subtractCount - takenTotal} 个。`}
      </p>

      {stepDone && (
        <div className="make-ten-equation" data-testid="make-ten-stepdone">
          <span className="equation-chip">{stepEquation}</span>
          <span className="equation-label">
            {isAdd ? '左边 10 个 + 右边剩下的 = 一共多少个？' : '那么还剩多少个？'}
          </span>
        </div>
      )}

      {stepDone && observedStrategy !== 'unknown' && (
        <p className="make-ten-observed" data-testid="make-ten-observed-strategy" role="status">
          🧠 你刚才用的是：<strong>{OBSERVED_STRATEGY_LABELS[observedStrategy]}</strong>
        </p>
      )}

      {stepDone && (
        <div className="make-ten-choices" role="group" aria-label="选择答案">
          {task.choices.map((n) => (
            <button
              key={n}
              type="button"
              className={`make-ten-choice ${selectedChoice === n ? 'make-ten-choice-selected' : ''} ${
                solved && task.validAnswers.includes(String(n)) ? 'opt-correct' : ''
              }`}
              data-testid={`make-ten-choice-${n}`}
              disabled={solved}
              onClick={() => chooseAnswer(n)}
            >
              {n}
            </button>
          ))}
        </div>
      )}

      {!solved && (
        <div className="engine-footer-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleUndo}
            disabled={isAdd ? moved === 0 : takeHistory.length === 0}
          >
            ↩ 撤回一步
          </button>
          <button type="button" className="btn-secondary" onClick={handleReset}>
            ↺ 全部重来
          </button>
        </div>
      )}

      {dragState && (
        <p className="drag-tip" role="status">
          ✋ 拖到{isAdd ? '左边凑十组' : '拿走盘'}上松手就放好啦！
        </p>
      )}

      {dragState &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="token-ghost"
            aria-hidden="true"
            style={{ left: dragState.x, top: dragState.y }}
          >
            <EmojiGlyph emoji={task.itemEmoji} />
          </div>,
          document.body
        )}
    </div>
  );
};