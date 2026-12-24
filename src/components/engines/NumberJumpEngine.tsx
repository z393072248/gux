import React, { useMemo, useState } from 'react';
import { NumberJumpTask } from '../../types/curriculum';
import { soundEngine } from '../../utils/sound';

interface NumberJumpEngineProps {
  task: NumberJumpTask;
  solved: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onComplete: () => void;
}

/**
 * V2.3 数轴跳一跳：
 * 孩子按「往左跳 1 格 / 往右跳 1 格」逐格移动，再点「确认落点」；
 * 支持撤回一步、重新开始，不直接限制错误方向（错了温和提示再数一数）。
 */
export const NumberJumpEngine: React.FC<NumberJumpEngineProps> = ({
  task,
  solved,
  onAttemptWrong,
  onComplete
}) => {
  const [pos, setPos] = useState(task.start);
  const [history, setHistory] = useState<number[]>([task.start]);
  const [moves, setMoves] = useState(0);

  const target = task.start + task.delta;
  const direction = task.delta >= 0 ? 'right' : 'left';
  const stepCount = Math.abs(task.delta);

  const { min, max, width, pad, xOf, nums } = useMemo(() => {
    const lo = Math.min(task.min, task.start, target);
    const hi = Math.max(task.max, task.start, target);
    const w = 660;
    const p = 42;
    const s = (w - p * 2) / Math.max(1, hi - lo);
    return {
      min: lo,
      max: hi,
      width: w,
      pad: p,
      xOf: (n: number) => p + (n - lo) * s,
      nums: Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
    };
  }, [task.min, task.max, task.start, target]);

  const jump = (dir: -1 | 1) => {
    if (solved) return;
    const next = pos + dir;
    if (next < min || next > max) {
      soundEngine.playGentleNudge();
      return;
    }
    soundEngine.playPop();
    setPos(next);
    setHistory((h) => [...h, next]);
    setMoves((m) => m + 1);
  };

  const undo = () => {
    if (solved || history.length <= 1) return;
    soundEngine.playTap();
    const nextHistory = history.slice(0, -1);
    setHistory(nextHistory);
    setPos(nextHistory[nextHistory.length - 1]);
    setMoves((m) => Math.max(0, m - 1));
  };

  const reset = () => {
    if (solved) return;
    soundEngine.playTap();
    setHistory([task.start]);
    setPos(task.start);
    setMoves(0);
  };

  const stepsOnWrongSide = (current: number) => {
    if (direction === 'right') return current < task.start;
    return current > task.start;
  };

  const confirm = () => {
    if (solved) return;
    if (pos === target) {
      soundEngine.playSuccess();
      onComplete();
    } else {
      soundEngine.playGentleNudge();
      const currentHint =
        stepsOnWrongSide(pos) ? '再看看箭头方向，别跳反啦！' : '数一数从起点跳了几格，还可以再调整一下。';
      onAttemptWrong(`现在停在 ${pos}，${currentHint}`);
    }
  };

  const movedFromStart = pos - task.start;

  return (
    <div className="engine-stage number-jump-stage" data-testid="number-jump-engine">
      <div className="jump-meta-bar">
        <span>起点：<strong>{task.start}</strong></span>
        <span>已跳：<strong>{moves}</strong> 格</span>
        <span data-testid="number-jump-pos">现在停在：<strong>{pos}</strong></span>
      </div>

      <div className="number-line-jump-wrap">
        <svg viewBox={`0 0 ${width} 168`} className="number-jump-svg" role="img" aria-label={`数轴，当前在 ${pos}`}>
          <defs>
            <linearGradient id="jumpTrack" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#cfe4ff" />
              <stop offset="100%" stopColor="#e8f4ff" />
            </linearGradient>
          </defs>
          <rect x="10" y="128" width={width - 20} height="30" rx="15" fill="url(#jumpTrack)" />
          <line
            x1={pad - 14}
            y1="112"
            x2={width - pad + 14}
            y2="112"
            stroke="#7d95be"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* 跳跃弧线轨迹 */}
          {history.slice(1).map((p, i) => {
            const prev = history[i];
            const x1 = xOf(prev);
            const x2 = xOf(p);
            const mid = (x1 + x2) / 2;
            const archY = 96 - 46 - (i % 2) * 12;
            return (
              <path
                key={`${i}-${prev}-${p}`}
                d={`M ${x1} 100 Q ${mid} ${archY} ${x2} 100`}
                fill="none"
                stroke="#557fe0"
                strokeWidth="3"
                strokeDasharray="5 3"
                opacity="0.8"
              />
            );
          })}

          {/* 刻度与数字 */}
          {nums.map((n) => {
            const x = xOf(n);
            const isCurrent = n === pos;
            const isStart = n === task.start;
            return (
              <g key={n}>
                <line x1={x} y1="104" x2={x} y2="120" stroke="#9fb3d6" strokeWidth="2" />
                <circle
                  cx={x}
                  cy="112"
                  r={isCurrent ? 15 : 11}
                  fill={isCurrent ? '#557fe0' : '#ffffff'}
                  stroke={isCurrent ? '#3d63c4' : isStart ? '#f3a655' : '#557fe0'}
                  strokeWidth={isCurrent || isStart ? 3 : 2}
                />
                <text
                  x={x}
                  y="117"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="800"
                  fill={isCurrent ? '#ffffff' : '#2b3d59'}
                >
                  {n}
                </text>
                <text
                  x={x}
                  y="146"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  fill={isCurrent ? '#365ec2' : '#6b7b94'}
                >
                  {isCurrent ? '在这' : isStart ? '起点' : ''}
                </text>
              </g>
            );
          })}

          {/* 小青蛙 / 小兔当前落点 */}
          <g transform={`translate(${xOf(pos)} 66)`} className="number-jump-spot">
            <circle cx="0" cy="14" r="20" fill="#ffffff" stroke="#f3b74c" strokeWidth="2.5" />
            <text x="0" y="22" textAnchor="middle" fontSize="24" aria-hidden="true">
              {task.jumperEmoji}
            </text>
          </g>
        </svg>
      </div>

      <p className="jump-tip" role="status" data-testid="jump-tip">
        {direction === 'right'
          ? movedFromStart < 0
            ? `现在跑到起点左边 ${Math.abs(movedFromStart)} 格啦，试试往右跳哦！`
            : `从 ${task.start} 向右跳 ${stepCount} 格，现在已经从起点走了 ${movedFromStart} 格。`
          : movedFromStart > 0
            ? `现在跑到起点右边 ${Math.abs(movedFromStart)} 格啦，试试往左跳哦！`
            : `从 ${task.start} 向左跳 ${stepCount} 格，现在已经从起点往回走了 ${Math.abs(movedFromStart)} 格。`}
      </p>

      <div className="jump-controls">
        <button
          type="button"
          className="btn-secondary jump-step-btn"
          disabled={solved || pos <= min}
          onClick={() => jump(-1)}
          data-testid="jump-left"
        >
          ← 往左跳 1 格
        </button>
        <button
          type="button"
          className="btn-secondary jump-step-btn"
          disabled={solved || pos >= max}
          onClick={() => jump(1)}
          data-testid="jump-right"
        >
          往右跳 1 格 →
        </button>
      </div>

      {!solved && (
        <div className="engine-footer-actions">
          <button type="button" className="btn-secondary" onClick={undo} disabled={history.length <= 1}>
            ↩ 撤回一步
          </button>
          <button type="button" className="btn-secondary" onClick={reset} disabled={moves === 0}>
            ↺ 重新开始
          </button>
          <button type="button" className="btn-primary btn-check" onClick={confirm} data-testid="jump-confirm">
            ✅ 确认落点
          </button>
        </div>
      )}
    </div>
  );
};