import React, { useEffect, useRef, useState } from 'react';
import { ListenFindGame } from '../../../types/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishOptionCard } from '../EnglishOptionCard';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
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
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const { play } = useEnglishAudio();
  const round = game.rounds[roundIndex];
  const firstWrongId = wrongIds[0];

  useEffect(() => {
    setSelectedId(null);
    setWrongIds([]);
    setLocked(false);
    if (!round) return;
    const timer = window.setTimeout(() => {
      void play(round.audioId, { silentError: true });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [round?.id, play]);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  if (!round) return null;

  const choose = (optionId: string, isCorrect?: boolean) => {
    if (locked || finished) return;
    setSelectedId(optionId);

    if (isCorrect) {
      setLocked(true);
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
      }, 900);
      return;
    }

    setWrongIds((ids) => (ids.includes(optionId) ? ids : [...ids, optionId]));
    soundEngine.playGentleNudge();
    void play(game.retryAudioId);
    setSelectedId(null);
  };

  return (
    <EnglishGameFrame game={game} gameNumber={1} totalGames={6} hint="Tap the picture that matches what you hear.">
      <div className="en-round-bar" aria-label={`Round ${roundIndex + 1} of ${game.rounds.length}`}>
        {game.rounds.map((item, index) => (
          <span key={item.id} className={`en-round-dot ${index === roundIndex ? 'is-current' : ''} ${index < roundIndex ? 'is-done' : ''}`} />
        ))}
      </div>

      <div className="en-prompt-panel">
        <div className="en-prompt-character">
          <EnglishCharacter id={round.speakerId ?? 'mia'} mood={selectedId ? 'happy' : 'idle'} size={104} speaking={!locked} />
        </div>
        <div className="en-prompt-copy">
          <div className="en-speech-bubble">{round.lineText ?? 'Listen…'}</div>
          <EnglishAudioButton audioId={round.audioId} label="Listen again" testId={`english-prompt-${game.id}`} />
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
    </EnglishGameFrame>
  );
};