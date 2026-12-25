import React from 'react';
import { EnglishOption } from '../../types/englishIsland';
import { EnglishCardArt } from './EnglishCardArt';

interface EnglishOptionCardProps {
  option: EnglishOption;
  selected?: boolean;
  correct?: boolean;
  wrong?: boolean;
  disabled?: boolean;
  showLabel?: boolean;
  onSelect: (option: EnglishOption) => void;
  onPreview?: (option: EnglishOption) => void;
  testId?: string;
}

export const EnglishOptionCard: React.FC<EnglishOptionCardProps> = ({
  option,
  selected = false,
  correct = false,
  wrong = false,
  disabled = false,
  showLabel = true,
  onSelect,
  onPreview,
  testId
}) => {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!disabled) onSelect(option);
    }
  };

  return (
    <div
      className={`en-option-card ${selected ? 'is-selected' : ''} ${correct ? 'is-correct' : ''} ${wrong ? 'is-wrong' : ''} ${disabled ? 'is-disabled' : ''}`}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-pressed={selected}
      aria-label={option.label ?? option.id}
      data-testid={testId}
      onClick={() => {
        if (!disabled) onSelect(option);
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="en-option-art">
        <EnglishCardArt art={option.art} emoji={option.emoji} />
        {correct && <span className="en-option-badge is-correct">✓</span>}
        {wrong && <span className="en-option-badge is-wrong">↻</span>}
      </div>
      {showLabel && option.label && (
        <div className="en-option-label">{option.label}</div>
      )}
      {option.audioId && onPreview && (
        <button
          type="button"
          className="en-option-preview"
          aria-label={`Play ${option.label ?? 'this choice'}`}
          onClick={(event) => {
            event.stopPropagation();
            onPreview(option);
          }}
        >
          🔊
        </button>
      )}
    </div>
  );
};