import React from 'react';
import { phraseIdForAudio } from '../../data/englishIsland';
import { useEnglishAudio } from './useEnglishAudio';
import { useEnglishPhraseAudio } from './useEnglishPhraseAudio';

interface EnglishAudioButtonProps {
  audioId: string;
  phraseId?: string;
  label?: string;
  className?: string;
  rate?: number;
  compact?: boolean;
  testId?: string;
  onPlayed?: (ok: boolean) => void;
}

export const EnglishAudioButton: React.FC<EnglishAudioButtonProps> = ({
  audioId,
  phraseId,
  label = 'Listen',
  className = '',
  rate,
  compact = false,
  testId,
  onPlayed
}) => {
  const { isPlaying, failedId } = useEnglishAudio();
  const { playPhrase } = useEnglishPhraseAudio();
  const playing = isPlaying(audioId);
  const failed = failedId === audioId;

  return (
    <button
      type="button"
      className={`en-audio-btn ${compact ? 'en-audio-btn-compact' : ''} ${playing ? 'is-playing' : ''} ${failed ? 'is-failed' : ''} ${className}`}
      data-testid={testId}
      aria-label={failed ? `${label} again` : label}
      onClick={() => {
        void playPhrase(audioId, phraseId || phraseIdForAudio(audioId), 'heard', { rate })
          .then((ok) => onPlayed?.(ok));
      }}
    >
      <span className="en-audio-icon" aria-hidden="true">{failed ? '🔁' : '🔊'}</span>
      <span className="en-audio-label">{failed ? 'Try again' : label}</span>
    </button>
  );
};