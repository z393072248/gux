import React from 'react';
import { useEnglishAudio } from './useEnglishAudio';

interface EnglishAudioButtonProps {
  audioId: string;
  label?: string;
  className?: string;
  rate?: number;
  compact?: boolean;
  testId?: string;
}

export const EnglishAudioButton: React.FC<EnglishAudioButtonProps> = ({
  audioId,
  label = 'Listen',
  className = '',
  rate,
  compact = false,
  testId
}) => {
  const { play, isPlaying, failedId } = useEnglishAudio();
  const playing = isPlaying(audioId);
  const failed = failedId === audioId;

  return (
    <button
      type="button"
      className={`en-audio-btn ${compact ? 'en-audio-btn-compact' : ''} ${playing ? 'is-playing' : ''} ${failed ? 'is-failed' : ''} ${className}`}
      data-testid={testId}
      aria-label={failed ? `${label} again` : label}
      onClick={() => {
        void play(audioId);
      }}
    >
      <span className="en-audio-icon" aria-hidden="true">{failed ? '🔁' : '🔊'}</span>
      <span className="en-audio-label">{failed ? 'Try again' : label}</span>
    </button>
  );
};