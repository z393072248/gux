import React, { useState } from 'react';
import { CodeLockTask } from '../../types/curriculum';
import { soundEngine } from '../../utils/sound';
import { EmojiGlyph } from '../common/EmojiGlyph';
import { SvgVisual } from '../common/SvgVisual';

interface CodeLockEngineProps {
  task: CodeLockTask;
  solved: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onComplete: () => void;
}

function digitLabels(count: number): string[] {
  if (count === 1) return ['个位'];
  if (count === 2) return ['十位', '个位'];
  if (count === 3) return ['百位', '十位', '个位'];
  return Array.from({ length: count }, (_, i) => `第 ${i + 1} 位`);
}

function normalizeInitial(task: CodeLockTask): number[] {
  const digits = Math.max(1, task.digits);
  const raw = (task.initialDigits || '').replace(/\D/g, '');
  const padded = raw.padStart(digits, '0').slice(-digits);
  return padded.split('').map((ch) => Number(ch) || 0);
}

/** V2.3 数字密码锁：每一位数字用 ▲ / ▼ 调整 0—9，点检查解锁。 */
export const CodeLockEngine: React.FC<CodeLockEngineProps> = ({
  task,
  solved,
  onAttemptWrong,
  onComplete
}) => {
  const [values, setValues] = useState<number[]>(() => normalizeInitial(task));
  const labels = digitLabels(Math.max(1, task.digits));
  const lockEmoji = task.lockEmoji || '🔒';

  const bump = (idx: number, delta: number) => {
    if (solved) return;
    soundEngine.playTap();
    setValues((prev) => prev.map((v, i) => (i === idx ? (v + delta + 10) % 10 : v)));
  };

  const handleCheck = () => {
    if (solved) return;
    const answer = values.join('');
    if (task.validAnswers.includes(answer)) {
      soundEngine.playSuccess();
      onComplete();
    } else {
      soundEngine.playGentleNudge();
      onAttemptWrong('密码还不对哦，再检查一下每一位数字，慢慢拨一拨。');
    }
  };

  return (
    <div className="engine-stage code-lock-stage" data-testid="code-lock-engine">
      {/* V2.3.1：题干图示（小棒捆 / 苹果组 / 商店价签等）必须看得见，否则孩子无从推理密码 */}
      <SvgVisual visual={task.visual} />
      <div className="code-lock-visual">
        <span className="code-lock-shackle" aria-hidden="true" />
        <div className="code-lock-body">
          <span className="code-lock-emoji" aria-hidden="true"><EmojiGlyph emoji={lockEmoji} /></span>
          <div className="code-lock-digits">
            {values.map((v, idx) => (
              <div key={idx} className="code-digit-column">
                <button
                  type="button"
                  className="code-digit-btn"
                  disabled={solved}
                  onClick={() => bump(idx, 1)}
                  data-testid={`code-digit-up-${idx}`}
                  aria-label={`${labels[idx]}加 1`}
                >
                  ▲
                </button>
                <span className="code-digit-value" data-testid={`code-digit-${idx}`}>{v}</span>
                <button
                  type="button"
                  className="code-digit-btn"
                  disabled={solved}
                  onClick={() => bump(idx, -1)}
                  data-testid={`code-digit-down-${idx}`}
                  aria-label={`${labels[idx]}减 1`}
                >
                  ▼
                </button>
                <span className="code-digit-label">{labels[idx]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="code-lock-tip">拨动 ▲ ▼ 调整每一位数字，再点「检查密码」打开锁。</p>
      {!solved && (
        <div className="engine-footer-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              soundEngine.playTap();
              setValues(normalizeInitial(task));
            }}
          >
            ↺ 重新拨
          </button>
          <button type="button" className="btn-primary btn-check" onClick={handleCheck} data-testid="code-lock-check">
            🔓 检查密码
          </button>
        </div>
      )}
    </div>
  );
};