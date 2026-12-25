import React, { useEffect, useState } from 'react';
import { LessonTask } from '../../types/curriculum';
import { EmojiGlyph } from '../common/EmojiGlyph';
import { RichText } from '../common/RichText';

type ScaffoldLevel = 'concrete' | 'visual' | 'symbolic';

interface AdaptiveScaffoldProps {
  task: LessonTask;
  scaffold: ScaffoldLevel;
}

interface MakeTenGroups {
  mode: 'add' | 'subtract';
  left: number;
  right: number;
  emoji: string;
}

function makeTenGroups(task: LessonTask): MakeTenGroups | null {
  if (task.engine !== 'make-ten') return null;
  return {
    mode: task.mode,
    left: task.leftCount,
    right: task.rightCount,
    emoji: task.itemEmoji
  };
}

/** 这三类引擎是空间/图形操作，不适用“找到数量、分一分、写答案”的计算支架。 */
function isSpatialEngine(task: LessonTask): boolean {
  return (
    task.engine === 'grid-path' ||
    task.engine === 'shape-puzzle' ||
    task.engine === 'chase-maze'
  );
}

/**
 * V2.3.4：让 L1/L2/L3 真正改变辅助方式，并修正加法题的概念标签。
 * - L1 实物：具体动手步骤 + 十格框，默认展开；
 * - L2 图形：只保留图形/分组模型与简短数量关系，减少文字；
 * - L3 符号：默认收起，只留“看看图示”；
 * - 迷宫/拼图/追捕只在 L1 显示题干自带的 concreteTip，L2/L3 不占高。
 * 核心操作对象始终保留在引擎里，支架只增减辅助，不破坏游戏机制。
 */
export const AdaptiveScaffold: React.FC<AdaptiveScaffoldProps> = ({ task, scaffold }) => {
  const [open, setOpen] = useState(scaffold !== 'symbolic');

  useEffect(() => {
    setOpen(scaffold !== 'symbolic');
  }, [task.id, scaffold]);

  if (isSpatialEngine(task)) {
    if (scaffold !== 'concrete' || !task.concreteTip) return null;
    return (
      <section
        className="adaptive-scaffold adaptive-scaffold-concrete adaptive-scaffold-compact"
        data-testid="adaptive-scaffold"
        data-scaffold={scaffold}
      >
        <div className="adaptive-scaffold-head">
          <strong>🧱 先动手试试</strong>
        </div>
        <div className="adaptive-scaffold-body">
          <p><RichText text={task.concreteTip} /></p>
        </div>
      </section>
    );
  }

  const groups = makeTenGroups(task);
  const title =
    scaffold === 'concrete'
      ? '🧱 先动手摆一摆'
      : scaffold === 'visual'
        ? '🖼️ 先看图想一想'
        : '🚀 先自己试一试';

  const intro =
    scaffold === 'concrete'
      ? task.concreteTip || '用桌上的小物件摆一摆，手口一致点数，再说是怎么想的。'
      : scaffold === 'visual'
        ? groups
          ? '看十格框和分组图，先用手比一比，再把想法写成算式。'
          : '先看图，找一找数量关系。'
        : '先读数字和条件，自己列式或说思路；卡住了再点开图示。';

  const showIntro = scaffold !== 'visual' || !groups;

  return (
    <section
      className={`adaptive-scaffold adaptive-scaffold-${scaffold}`}
      data-testid="adaptive-scaffold"
      data-scaffold={scaffold}
    >
      <div className="adaptive-scaffold-head">
        <strong>{title}</strong>
        {scaffold === 'symbolic' && (
          <button
            type="button"
            className="btn-secondary adaptive-scaffold-toggle"
            data-testid="adaptive-scaffold-toggle"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? '收起图示' : '看看图示'}
          </button>
        )}
      </div>
      {open && (
        <div className="adaptive-scaffold-body" data-testid="adaptive-scaffold-body">
          {showIntro && <p><RichText text={intro} /></p>}
          {groups ? (
            <div className="adaptive-scaffold-groups" aria-label="分组图示">
              <div className="adaptive-group adaptive-group-ten">
                <span className="adaptive-group-label">
                  {groups.mode === 'add'
                    ? `第一组（离 10 还差 ${Math.max(0, 10 - groups.left)} 个）· ${groups.left} 个`
                    : `整十组 · ${groups.left} 个`}
                </span>
                <div className="adaptive-ten-frame">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <span key={i} className={`adaptive-cell ${i < groups.left ? 'is-filled' : ''}`}>
                      {i < groups.left ? <EmojiGlyph emoji={groups.emoji} /> : null}
                    </span>
                  ))}
                </div>
              </div>
              {groups.right > 0 && (
                <div className="adaptive-group">
                  <span className="adaptive-group-label">
                    {groups.mode === 'add'
                      ? `第二组 · ${groups.right} 个`
                      : `散数 · ${groups.right} 个`}
                  </span>
                  <div className="adaptive-ten-frame adaptive-ten-frame-small">
                    {Array.from({ length: Math.min(10, groups.right) }).map((_, i) => (
                      <span key={i} className="adaptive-cell is-filled">
                        <EmojiGlyph emoji={groups.emoji} />
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="adaptive-scaffold-steps">
              <span>1. 找到题目里的数量</span>
              <span>2. 用手指或画圈分一分</span>
              <span>3. 说出你的方法，再写答案</span>
            </div>
          )}
          {scaffold !== 'concrete' && (
            <p className="adaptive-scaffold-note">图示只帮你想，不直接给答案。</p>
          )}
        </div>
      )}
      {!open && (
        <p className="adaptive-scaffold-collapsed" data-testid="adaptive-scaffold-collapsed">
          图示已收起，先自己试试；需要时再点“看看图示”。
        </p>
      )}
    </section>
  );
};