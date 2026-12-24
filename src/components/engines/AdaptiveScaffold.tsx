import React, { useEffect, useState } from 'react';
import { LessonTask } from '../../types/curriculum';
import { EmojiGlyph } from '../common/EmojiGlyph';

type ScaffoldLevel = 'concrete' | 'visual' | 'symbolic';

interface AdaptiveScaffoldProps {
  task: LessonTask;
  scaffold: ScaffoldLevel;
}

function makeTenGroups(task: LessonTask): { left: number; right: number; emoji: string } | null {
  if (task.engine !== 'make-ten') return null;
  return {
    left: task.mode === 'add' ? task.leftCount : task.leftCount,
    right: task.rightCount,
    emoji: task.itemEmoji
  };
}

/**
 * V2.3.3：L1/L2/L3 真正改变辅助方式，而不是只改一行模式文字。
 * - L1 实物：默认展开，先动手、点数、说思路；
 * - L2 图形：默认展开十格框/分组图，减少直接指令；
 * - L3 符号：默认收起，只留“需要时看图”，孩子主动展开。
 * 核心操作对象始终保留在引擎里，支架只减少/增加辅助，不破坏游戏机制。
 */
export const AdaptiveScaffold: React.FC<AdaptiveScaffoldProps> = ({ task, scaffold }) => {
  const [open, setOpen] = useState(scaffold !== 'symbolic');

  useEffect(() => {
    setOpen(scaffold !== 'symbolic');
  }, [task.id, scaffold]);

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
        ? '看十格框和分组图，先用手比一比，再把想法写成算式。'
        : '先读数字和条件，自己列式或说思路；卡住了再点开图示。';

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
          <p>{intro}</p>
          {groups ? (
            <div className="adaptive-scaffold-groups" aria-label="分组图示">
              <div className="adaptive-group adaptive-group-ten">
                <span className="adaptive-group-label">整十组 · {groups.left} 个</span>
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
                  <span className="adaptive-group-label">散数 · {groups.right} 个</span>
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