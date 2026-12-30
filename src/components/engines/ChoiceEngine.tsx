import React, { useEffect, useState } from 'react';
import { EmojiGlyph } from '../common/EmojiGlyph';
import { RichText } from '../common/RichText';
import { ChoiceTask } from '../../types/curriculum';
import { SvgVisual } from '../common/SvgVisual';
import { ChoiceOptionCue } from './ChoiceOptionCue';
import { soundEngine } from '../../utils/sound';

interface ChoiceEngineProps {
  task: ChoiceTask;
  solved: boolean;
  /** V2.3.4：L3 符号支架默认折叠题干图示，由孩子按需展开 */
  hideVisualInitially?: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onComplete: () => void;
}

export const ChoiceEngine: React.FC<ChoiceEngineProps> = ({
  task,
  solved,
  hideVisualInitially = false,
  onAttemptWrong,
  onComplete
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [triedWrongIds, setTriedWrongIds] = useState<string[]>([]);
  const [showVisual, setShowVisual] = useState(!hideVisualInitially);

  useEffect(() => {
    setShowVisual(!hideVisualInitially);
  }, [hideVisualInitially, task.id]);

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
  const hasVisual = Boolean(task.visual);

  return (
    <div className="engine-stage">
      {hasVisual && !showVisual ? (
        <button
          type="button"
          className="btn-secondary choice-visual-toggle"
          data-testid="choice-visual-toggle"
          onClick={() => setShowVisual(true)}
        >
          🖼️ 查看辅助图示
        </button>
      ) : (
        <SvgVisual visual={task.visual} />
      )}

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
              data-testid={`choice-option-${opt.id}`}
              data-cue-kind={opt.visualCue?.kind ?? (opt.emoji ? 'emoji' : 'none')}
              onClick={() => handleSelect(opt.id)}
            >
              {opt.visualCue ? (
                <ChoiceOptionCue cue={opt.visualCue} />
              ) : (
                opt.emoji && <span className="choice-emoji" aria-hidden="true"><EmojiGlyph emoji={opt.emoji} /></span>
              )}
              <span className="choice-label"><RichText text={opt.label} /></span>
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