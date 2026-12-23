import React, { useState } from 'react';
import { EmojiGlyph } from '../common/EmojiGlyph';
import { ChoiceTask } from '../../types/curriculum';
import { SvgVisual } from '../common/SvgVisual';
import { soundEngine } from '../../utils/sound';

interface ChoiceEngineProps {
  task: ChoiceTask;
  solved: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onComplete: () => void;
}

export const ChoiceEngine: React.FC<ChoiceEngineProps> = ({
  task,
  solved,
  onAttemptWrong,
  onComplete
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [triedWrongIds, setTriedWrongIds] = useState<string[]>([]);

  const handleSelect = (optId: string) => {
    if (solved) return;
    setSelectedId(optId);
    if (task.validAnswers.includes(optId)) {
      soundEngine.playSuccess();
      onComplete();
    } else {
      soundEngine.playGentleNudge();
      setTriedWrongIds((prev) => (prev.includes(optId) ? prev : [...prev, optId]));
      onAttemptWrong('再仔细观察一下图画和线索，我们换一个选项试试看！');
    }
  };

  const gridCols = task.options.length === 4 || task.options.length === 2 ? 2 : Math.min(task.options.length, 3);

  return (
    <div className="engine-stage">
      <SvgVisual visual={task.visual} />

      <div className={`choice-grid cols-${gridCols}`}>
        {task.options.map((opt) => {
          const isValid = task.validAnswers.includes(opt.id);
          const isSelected = selectedId === opt.id;
          const isSoftTried = triedWrongIds.includes(opt.id);

          let stateClass = '';
          if (solved && isValid) {
            stateClass = isSelected ? 'opt-correct' : 'opt-also-valid';
          } else if (isSoftTried) {
            stateClass = 'opt-rethink';
          }

          return (
            <button
              key={opt.id}
              className={`choice-card ${stateClass}`}
              disabled={solved}
              onClick={() => handleSelect(opt.id)}
            >
              {opt.emoji && <span className="choice-emoji" aria-hidden="true"><EmojiGlyph emoji={opt.emoji} /></span>}
              <span className="choice-label">{opt.label}</span>
              {solved && isValid && !isSelected && (
                <span className="also-badge">也对哦</span>
              )}
            </button>
          );
        })}
      </div>

      {solved && task.allowAnyValidNote && (
        <div className="multi-answer-note">💡 {task.allowAnyValidNote}</div>
      )}
    </div>
  );
};
