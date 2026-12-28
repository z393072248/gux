import React, { useEffect, useRef, useState } from 'react';
import { WatchDoGame } from '../../../types/englishIsland';
import { phraseIdForAudio } from '../../../data/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishOptionCard } from '../EnglishOptionCard';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
import { useEnglishPhraseAudio } from '../useEnglishPhraseAudio';
import { useEnglishLearning } from '../EnglishLearningContext';
import { soundEngine } from '../../../utils/sound';

interface WatchDoGameProps {
  game: WatchDoGame;
  onComplete: () => void;
}

export const WatchDoGameView: React.FC<WatchDoGameProps> = ({ game, onComplete }) => {
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [characterMood, setCharacterMood] = useState<'idle' | 'happy' | 'surprised'>('idle');
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const { play } = useEnglishAudio();
  const { playPhrase } = useEnglishPhraseAudio();
  const { recordPhrase } = useEnglishLearning();
  const round = game.rounds[roundIndex];

  useEffect(() => {
    setSelectedId(null);
    setWrongIds([]);
    setLocked(false);
    setCharacterMood('idle');
    if (!round) return undefined;
    const timer = window.setTimeout(() => {
      void playPhrase(round.audioId, phraseIdForAudio(round.audioId, round.id), 'heard', { silentError: true });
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
      setCharacterMood('happy');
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
      }, 1000);
      return;
    }
    setCharacterMood('surprised');
    setWrongIds((ids) => (ids.includes(optionId) ? ids : [...ids, optionId]));
    soundEngine.playGentleNudge();
    void play(game.retryAudioId);
    setSelectedId(null);
  };

  return (
    <EnglishGameFrame game={game} gameNumber={2} totalGames={6} hint="Watch the character, then tap the action you hear.">
      <div className="en-round-bar">
        {game.rounds.map((item, index) => (
          <span key={item.id} className={`en-round-dot ${index === roundIndex ? 'is-current' : ''} ${index < roundIndex ? 'is-done' : ''}`} />
        ))}
      </div>

      <div className="en-do-panel">
        <div className={`en-do-character ${characterMood}`}>
          <EnglishCharacter id={round.speakerId ?? 'ollie'} mood={characterMood} size={128} speaking={!locked} />
          <div className="en-do-action-bubble" aria-hidden="true">
            {selectedId && round.options.find((option) => option.id === selectedId)?.emoji}
          </div>
        </div>
        <div className="en-do-copy">
          <div className="en-speech-bubble">{round.lineText ?? 'Watch and listen…'}</div>
          <EnglishAudioButton audioId={round.audioId} label="Listen again" testId={`english-prompt-${game.id}`} />
          <p className="en-small-note">Tap the matching action card. You can try again.</p>
        </div>
      </div>

      <div className="en-options-grid en-options-grid-three" data-testid="english-watch-options">
        {round.options.map((option) => (
          <EnglishOptionCard
            key={option.id}
            option={option}
            selected={selectedId === option.id}
            correct={selectedId === option.id && Boolean(option.isCorrect)}
            wrong={selectedId === option.id && !option.isCorrect}
            disabled={locked}
            onSelect={() => choose(option.id, option.isCorrect)}
            testId={`watch-option-${round.id}-${option.id}`}
          />
        ))}
      </div>
    </EnglishGameFrame>
  );
};