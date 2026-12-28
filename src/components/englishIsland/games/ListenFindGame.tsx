import React, { useEffect, useRef, useState } from 'react';
import { ListenFindGame } from '../../../types/englishIsland';
import { phraseIdForAudio } from '../../../data/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishOptionCard } from '../EnglishOptionCard';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
import { useEnglishPhraseAudio } from '../useEnglishPhraseAudio';
import { useEnglishLearning } from '../EnglishLearningContext';
import { soundEngine } from '../../../utils/sound';

interface ListenFindGameProps {
  game: ListenFindGame;
  onComplete: () => void;
}

export const ListenFindGameView: React.FC<ListenFindGameProps> = ({ game, onComplete }) => {
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [revealedRoundId, setRevealedRoundId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState(false);
  const [gentleNote, setGentleNote] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const { play } = useEnglishAudio();
  const { playPhrase } = useEnglishPhraseAudio();
  const { captionMode, recordPhrase } = useEnglishLearning();
  const round = game.rounds[roundIndex];
  const firstWrongId = wrongIds[0];
  const promptPhraseId = round ? phraseIdForAudio(round.audioId, round.id) : '';

  useEffect(() => {
    setSelectedId(null);
    setWrongIds([]);
    setLocked(false);
    setRevealedRoundId(null);
    setAudioError(false);
    setGentleNote(null);
    if (!round) return undefined;
    const timer = window.setTimeout(() => {
      void playPhrase(round.audioId, phraseIdForAudio(round.audioId, round.id), 'heard', { silentError: true })
        .then((ok) => {
          if (!ok && typeof navigator !== 'undefined' && !navigator.onLine) setAudioError(true);
        });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [round?.id, round?.audioId, playPhrase]);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  if (!round) return null;

  const choose = (optionId: string, isCorrect?: boolean) => {
    if (locked || finished) return;
    const option = round.options.find((item) => item.id === optionId);
    setSelectedId(optionId);

    if (isCorrect) {
      setLocked(true);
      setRevealedRoundId(round.id);
      setGentleNote(null);
      if (option) {
        recordPhrase(
          option.phraseId || phraseIdForAudio(option.audioId, `${round.id}_${option.id}`),
          'selected',
          option.label,
          option.audioId
        );
      }
      soundEngine.playSuccess();
      void play(game.successAudioId);
      timerRef.current = window.setTimeout(() => {
        if (roundIndex >= game.rounds.length - 1) {
          setFinished(true);
          if (!completedRef.current) {
            completedRef.current = true;
            onComplete();
          }
        } else {
          setRoundIndex((index) => index + 1);
        }
      }, 1200);
      return;
    }

    setWrongIds((ids) => (ids.includes(optionId) ? ids : [...ids, optionId]));
    setGentleNote(option?.gentleFeedback || "It's okay. Listen once more and try again.");
    soundEngine.playGentleNudge();
    void play(game.retryAudioId);
    setSelectedId(null);
  };

  const showCaption = captionMode || revealedRoundId === round.id;

  return (
    <EnglishGameFrame game={game} gameNumber={1} totalGames={6} hint="Listen first, then tap the picture that matches what you hear.">
      <div className="en-round-bar" aria-label={`Round ${roundIndex + 1} of ${game.rounds.length}`}>
        {game.rounds.map((item, index) => (
          <span key={item.id} className={`en-round-dot ${index === roundIndex ? 'is-current' : ''} ${index < roundIndex ? 'is-done' : ''}`} />
        ))}
      </div>

      <div className="en-prompt-panel en-prompt-sound-first" data-testid="english-listen-prompt">
        <div className="en-prompt-character">
          <EnglishCharacter id={round.speakerId ?? 'mia'} mood={selectedId ? 'happy' : 'idle'} size={104} speaking={!locked} />
        </div>
        <div className="en-prompt-copy">
          <div
            className={`en-speech-bubble ${showCaption ? 'is-caption-visible' : 'is-caption-hidden'}`}
            data-testid="english-listen-caption"
            data-caption-visible={showCaption ? 'true' : 'false'}
          >
            {showCaption ? (round.lineText ?? 'Listen…') : 'Listen…'}
          </div>
          <EnglishAudioButton
            audioId={round.audioId}
            phraseId={promptPhraseId}
            label="Listen again"
            testId={`english-prompt-${game.id}`}
            onPlayed={(ok) => setAudioError(!ok)}
          />
          {captionMode && (
            <span className="en-small-note" data-testid="english-caption-mode-note">
              Caption helper is on.
            </span>
          )}
          {audioError && (
            <span className="en-audio-error-note" role="status" data-testid="english-audio-error">
              The sound did not load. Tap “Listen again” to retry.
            </span>
          )}
        </div>
      </div>

      <div className="en-options-grid en-options-grid-three" data-testid="english-listen-options">
        {round.options.map((option) => {
          const hideAfterTwo = wrongIds.length >= 2 && option.id === firstWrongId;
          return (
            <EnglishOptionCard
              key={option.id}
              option={option}
              selected={selectedId === option.id}
              correct={selectedId === option.id && Boolean(option.isCorrect)}
              wrong={selectedId === option.id && !option.isCorrect}
              disabled={locked || hideAfterTwo}
              onSelect={() => choose(option.id, option.isCorrect)}
              testId={`listen-option-${round.id}-${option.id}`}
            />
          );
        })}
      </div>

      {gentleNote && (
        <p className="en-gentle-note" role="status" data-testid="english-gentle-note">
          {gentleNote}
        </p>
      )}
    </EnglishGameFrame>
  );
};