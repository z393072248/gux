import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { QuantityTask } from '../../types/curriculum';
import { soundEngine } from '../../utils/sound';
import { EmojiGlyph } from '../common/EmojiGlyph';

interface QuantityEngineProps {
  task: QuantityTask;
  solved: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onMilestone: (msg: string) => void;
  onComplete: () => void;
}

interface TokenDragState {
  source: 'pool' | 'bucket';
  bucketId: string | null;
  tokenIndex: number;
  emoji: string;
  pointerX: number;
  pointerY: number;
  overBucketId: string | null;
}

interface TokenDragMeta {
  pointerId: number;
  source: 'pool' | 'bucket';
  bucketId: string | null;
  tokenIndex: number;
  startX: number;
  startY: number;
  active: boolean;
  overBucketId: string | null;
}

/** 拖动判定阈值（与 SortOrderEngine 一致：移动超过 7px 才进入拖动，轻点仍按点击处理） */
const DRAG_THRESHOLD = 7;

export const QuantityEngine: React.FC<QuantityEngineProps> = ({
  task,
  solved,
  onAttemptWrong,
  onMilestone,
  onComplete
}) => {
  // Adjust-count mode state
  const [currentCount, setCurrentCount] = useState<number>(task.initialCount ?? 0);

  // Distribute / Decompose mode state: counts per bucket
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    task.buckets.forEach((b) => {
      init[b.id] = 0;
    });
    return init;
  });
  const [activeBucketId, setActiveBucketId] = useState<string>(task.buckets[0]?.id || '');
  const [discovered, setDiscovered] = useState<string[]>([]);

  // V2.1 Pointer Events 触控跟手拖拽（与点击双模兼容）
  const [dragState, setDragState] = useState<TokenDragState | null>(null);
  const bucketRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const dragMetaRef = useRef<TokenDragMeta | null>(null);
  const suppressClickRef = useRef(false);

  const placedTotal = useMemo(
    () => Object.values(counts).reduce((sum, v) => sum + v, 0),
    [counts]
  );
  const remaining = Math.max(0, task.totalItems - placedTotal);

  const addToBucket = (bucketId: string) => {
    if (solved || remaining <= 0) return;
    soundEngine.playPop();
    setCounts((prev) => ({ ...prev, [bucketId]: (prev[bucketId] || 0) + 1 }));
  };

  const removeFromBucket = (bucketId: string) => {
    if (solved || (counts[bucketId] || 0) <= 0) return;
    soundEngine.playTap();
    setCounts((prev) => ({ ...prev, [bucketId]: Math.max(0, (prev[bucketId] || 0) - 1) }));
  };

  const resetBuckets = () => {
    soundEngine.playTap();
    const zeroed: Record<string, number> = {};
    task.buckets.forEach((b) => {
      zeroed[b.id] = 0;
    });
    setCounts(zeroed);
  };

  // Mode: adjust-count
  if (task.mode === 'adjust-count') {
    const target = task.targetTotal ?? task.totalItems;
    const handleCheckAdjust = () => {
      if (solved) return;
      if (currentCount === target) {
        soundEngine.playSuccess();
        onComplete();
      } else if (currentCount < target) {
        soundEngine.playGentleNudge();
        onAttemptWrong(`现在有 ${currentCount} 个${task.itemName}，还差一点点，试着多添几个看看！`);
      } else {
        soundEngine.playGentleNudge();
        onAttemptWrong(`现在有 ${currentCount} 个${task.itemName}，比目标多了一点点，试着拿走几个看看！`);
      }
    };

    return (
      <div className="engine-stage quantity-stage">
        <div className="adjust-plate">
          <div className="plate-header">
            <span><EmojiGlyph emoji={task.buckets[0]?.emoji || ''} /> {task.buckets[0]?.label}</span>
            <span className="count-pill">现在：{currentCount} 个</span>
          </div>
          <div className="plate-items">
            {Array.from({ length: currentCount }).map((_, idx) => (
              <span key={idx} className="manip-item pop-in"><EmojiGlyph emoji={task.itemEmoji} /></span>
            ))}
            {currentCount === 0 && <span className="empty-hint">盘子空空的</span>}
          </div>
          <div className="adjust-controls">
            <button
              className="btn-circle-ctrl"
              disabled={solved || currentCount <= 0}
              onClick={() => {
                soundEngine.playTap();
                setCurrentCount((c) => Math.max(0, c - 1));
              }}
              aria-label="拿走一个"
            >
              － 拿走 1 个
            </button>
            <button
              className="btn-circle-ctrl ctrl-add"
              disabled={solved || currentCount >= task.totalItems}
              onClick={() => {
                soundEngine.playPop();
                setCurrentCount((c) => Math.min(task.totalItems, c + 1));
              }}
              aria-label="添上一个"
            >
              ＋ 添上 1 个
            </button>
          </div>
        </div>

        {!solved && (
          <button className="btn-primary btn-check" onClick={handleCheckAdjust}>
            ✅ 我摆好啦，检查一下
          </button>
        )}
      </div>
    );
  }

  // Mode: distribute-exact or decompose-discover
  const handleCheckBuckets = () => {
    if (solved) return;
    if (remaining > 0) {
      soundEngine.playGentleNudge();
      onAttemptWrong(`桌子上还有 ${remaining} 个${task.itemName}没放进篮子里哦，全部放完再检查吧！`);
      return;
    }

    if (task.mode === 'distribute-exact') {
      const allMatch = task.buckets.every(
        (b) => b.targetCount === undefined || counts[b.id] === b.targetCount
      );
      if (allMatch) {
        soundEngine.playSuccess();
        onComplete();
      } else {
        soundEngine.playGentleNudge();
        onAttemptWrong('再核对一下每个篮子上面写的数字，点篮子里的物品可以拿出来重新放哦！');
      }
      return;
    }

    // decompose-discover
    if (task.forbidZero && task.buckets.some((b) => (counts[b.id] || 0) === 0)) {
      soundEngine.playGentleNudge();
      onAttemptWrong('让每个篮子里至少都有 1 个，再试试看吧！');
      return;
    }

    const comboKey = task.buckets.map((b) => counts[b.id]).join(' 和 ');
    if (discovered.includes(comboKey)) {
      soundEngine.playGentleNudge();
      onAttemptWrong(`“${comboKey}” 刚才已经记录过啦！试着从一边移 1 个到另一边，马上变成新分法！`);
      return;
    }

    const nextDiscovered = [...discovered, comboKey];
    setDiscovered(nextDiscovered);
    const needed = task.requiredUniqueSolutions ?? 1;
    if (nextDiscovered.length >= needed) {
      soundEngine.playSuccess();
      onComplete();
    } else {
      soundEngine.playPop();
      onMilestone(`✨ 太棒了！你已经找到 ${nextDiscovered.length}/${needed} 种分法（${comboKey}）！再移动一下找出新的分法吧！`);
    }
  };

  // ---------- V2.1 Pointer Events 拖拽（松手落到目标篮子 / 拖回桌面） ----------
  const findBucketAt = (clientX: number, clientY: number): string | null => {
    const pad = 10; // 宽容命中范围，方便 6 岁孩子松手
    for (const b of task.buckets) {
      const el = bucketRefs.current[b.id];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        return b.id;
      }
    }
    return null;
  };

  const handleTokenPointerDown = (
    source: 'pool' | 'bucket',
    bucketId: string | null,
    tokenIndex: number,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (solved) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragMetaRef.current = {
      pointerId: e.pointerId,
      source,
      bucketId,
      tokenIndex,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      overBucketId: null
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 某些旧版 WebKit 不支持指针捕获时仍可依赖冒泡事件
    }
  };

  const handleTokenPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const meta = dragMetaRef.current;
    if (!meta || meta.pointerId !== e.pointerId || solved) return;
    if (!meta.active) {
      const dx = e.clientX - meta.startX;
      const dy = e.clientY - meta.startY;
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      meta.active = true;
      soundEngine.playTap();
    }
    if (e.cancelable) e.preventDefault();
    const over = findBucketAt(e.clientX, e.clientY);
    meta.overBucketId = over;
    setDragState({
      source: meta.source,
      bucketId: meta.bucketId,
      tokenIndex: meta.tokenIndex,
      emoji: task.itemEmoji,
      pointerX: e.clientX,
      pointerY: e.clientY,
      overBucketId: over
    });
  };

  const finishTokenDrag = (e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const meta = dragMetaRef.current;
    if (!meta || meta.pointerId !== e.pointerId) return;
    dragMetaRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    if (!meta.active) {
      setDragState(null);
      return;
    }
    // 拖动结束后浏览器还会补发一次 click，短时间忽略避免误触发放下 / 拿回
    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 80);
    const over = cancelled ? null : meta.overBucketId;
    setDragState(null);
    if (cancelled) return; // 被系统手势打断：物品弹回原位

    if (meta.source === 'pool') {
      if (over) {
        setActiveBucketId(over);
        addToBucket(over); // 从待分配区拖进任意篮子
      }
      // 拖到篮子外面：弹回待分配区，不打扰
      return;
    }

    // 从篮子里拖出
    const from = meta.bucketId;
    if (!from) return;
    if (over && over !== from) {
      // 拖到另一个篮子：移动 1 个过去
      if ((counts[from] || 0) <= 0) return;
      soundEngine.playPop();
      setCounts((prev) => ({
        ...prev,
        [from]: Math.max(0, (prev[from] || 0) - 1),
        [over]: (prev[over] || 0) + 1
      }));
    } else if (!over) {
      // 拖到篮子外面（桌面 / 空白处）：放回待分配区
      removeFromBucket(from);
    }
  };

  const draggingFromBucket = dragState?.source === 'bucket';
  const poolDropActive = Boolean(draggingFromBucket && !dragState?.overBucketId);

  return (
    <div className="engine-stage quantity-stage">
      {/* Pool of remaining items */}
      <div className={`item-pool ${poolDropActive ? 'pool-drop-target' : ''}`}>
        <div className="pool-head">
          <span>待分配的{task.itemName}（点一下放进选中篮子，或按住拖进任意篮子）：</span>
          <strong>还剩 {remaining} 个</strong>
        </div>
        <div className="pool-items">
          {Array.from({ length: remaining }).map((_, idx) => (
            <button
              key={idx}
              className={`pool-token ${
                dragState?.source === 'pool' && dragState.bucketId === null && dragState.tokenIndex === idx
                  ? 'token-placeholder'
                  : ''
              }`}
              disabled={solved}
              onClick={() => {
                if (suppressClickRef.current) return;
                addToBucket(activeBucketId);
              }}
              onPointerDown={(e) => handleTokenPointerDown('pool', null, idx, e)}
              onPointerMove={handleTokenPointerMove}
              onPointerUp={(e) => finishTokenDrag(e, false)}
              onPointerCancel={(e) => finishTokenDrag(e, true)}
              title="点一下放进选中篮子，或按住拖进任意篮子"
            >
              <EmojiGlyph emoji={task.itemEmoji} />
            </button>
          ))}
          {remaining === 0 && <span className="all-placed-tag">🎉 全部放进篮子啦！</span>}
        </div>
      </div>

      {/* Buckets */}
      <div className={`buckets-grid cols-${task.buckets.length}`}>
        {task.buckets.map((b) => {
          const isSelected = activeBucketId === b.id;
          const cnt = counts[b.id] || 0;
          const isDropOver = dragState?.overBucketId === b.id && !(draggingFromBucket && dragState?.bucketId === b.id);
          return (
            <div
              key={b.id}
              ref={(el) => {
                bucketRefs.current[b.id] = el;
              }}
              className={`bucket-box ${isSelected ? 'bucket-active' : ''} ${isDropOver ? 'bucket-drop-target' : ''}`}
              onClick={() => {
                if (suppressClickRef.current) return;
                setActiveBucketId(b.id);
              }}
            >
              <div className="bucket-top">
                <span className="bucket-title"><EmojiGlyph emoji={b.emoji} /> {b.label}</span>
                <span className="bucket-count">{cnt}</span>
              </div>
              <div className="bucket-items">
                {Array.from({ length: cnt }).map((_, i) => (
                  <button
                    key={i}
                    className={`bucket-token ${
                      draggingFromBucket && dragState?.bucketId === b.id && dragState.tokenIndex === i
                        ? 'token-placeholder'
                        : ''
                    }`}
                    disabled={solved}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (suppressClickRef.current) return;
                      removeFromBucket(b.id);
                    }}
                    onPointerDown={(e) => handleTokenPointerDown('bucket', b.id, i, e)}
                    onPointerMove={handleTokenPointerMove}
                    onPointerUp={(e) => finishTokenDrag(e, false)}
                    onPointerCancel={(e) => finishTokenDrag(e, true)}
                    title="点一下拿回桌面，或拖到别的篮子 / 拖到外面放回桌面"
                  >
                    <EmojiGlyph emoji={task.itemEmoji} />
                  </button>
                ))}
                {cnt === 0 && <span className="empty-hint">点这里选中后放入</span>}
              </div>
              <div className="bucket-mini-btns">
                <button
                  type="button"
                  className="mini-btn"
                  disabled={solved || cnt <= 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromBucket(b.id);
                  }}
                >
                  －1
                </button>
                <button
                  type="button"
                  className="mini-btn mini-btn-add"
                  disabled={solved || remaining <= 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveBucketId(b.id);
                    addToBucket(b.id);
                  }}
                >
                  ＋1
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* V2.1.1：拖拽提示放到篮子下方，避免开始拖拽瞬间上方插入元素导致所有目标篮子纵向跳动 */}
      {dragState && (
        <p className="drag-tip">
          ✋ 拖到想放的篮子上松手就放好啦！{draggingFromBucket ? '拖到篮子外面就是放回桌面。' : ''}
        </p>
      )}

      {/* Discovered combinations gallery */}
      {task.mode === 'decompose-discover' && (
        <div className="discovered-bar">
          <span>已发现的分法（目标 {task.requiredUniqueSolutions ?? 1} 种）：</span>
          {discovered.length === 0 ? (
            <span className="muted-small">还没有记录，摆好后点下方按钮</span>
          ) : (
            <div className="discovered-chips">
              {discovered.map((c, idx) => (
                <span key={idx} className="disc-chip">⭐ {c}</span>
              ))}
            </div>
          )}
        </div>
      )}

      {!solved && (
        <div className="engine-footer-actions">
          <button className="btn-secondary" onClick={resetBuckets}>↺ 全部放回重分</button>
          <button className="btn-primary btn-check" onClick={handleCheckBuckets}>
            {task.mode === 'decompose-discover' ? '📝 记录我的分法' : '✅ 分好了，检查一下'}
          </button>
        </div>
      )}

      {/* 浮空幽灵元素：跟随手指 / 鼠标（位于手指上方，不遮挡目标篮子） */}
      {dragState &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="token-ghost"
            aria-hidden="true"
            style={{ left: dragState.pointerX, top: dragState.pointerY }}
          >
            <EmojiGlyph emoji={dragState.emoji} />
          </div>,
          document.body
        )}
    </div>
  );
};