import React, { useEffect, useRef, useState } from 'react';
import { ChooseReplyGame, EnglishOption } from '../../../types/englishIsland';
import { phraseIdForAudio } from '../../../data/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishOptionCard } from '../EnglishOptionCard';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
import { useEnglishPhraseAudio } from '../useEnglishPhraseAudio';
import { useEnglishLearning } from '../EnglishLearningContext';
import { soundEngine } from '../../../utils/sound';

interface ChooseReplyGameProps {
  game: ChooseReplyGame;
  onComplete: () => void;
}

export const ChooseReplyGameView: React.FC<ChooseReplyGameProps> = ({ game, onComplete }) => {
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [mood, setMood] = useState<'idle' | 'happy' | 'surprised' | 'think'>('idle');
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
    setMood('idle');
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

  const choose = (option: EnglishOption) => {
    if (locked || finished) return;
    setSelectedId(option.id);
    if (option.isCorrect) {
      setLocked(true);
      setMood('happy');
      recordPhrase(
        option.phraseId || phraseIdForAudio(option.audioId, `${round.id}_${option.id}`),
        'selected',
        option.label,
        option.audioId
      );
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
      }, 950);
      return;
    }
    setMood('surprised');
    setWrongIds((ids) => (ids.includes(option.id) ? ids : [...ids, option.id]));
    soundEngine.playGentleNudge();
    void play(game.retryAudioId);
    setSelectedId(null);
  };

  return (
    <EnglishGameFrame game={game} gameNumber={3} totalGames={6} hint="Listen to your friend, then choose a kind reply.">
      <div className="en-round-bar">
        {game.rounds.map((item, index) => (
          <span key={item.id} className={`en-round-dot ${index === roundIndex ? 'is-current' : ''} ${index < roundIndex ? 'is-done' : ''}`} />
        ))}
      </div>

      <div className="en-reply-panel">
        <EnglishCharacter id={round.speakerId ?? 'mia'} mood={mood} size={126} speaking={!locked} />
        <div className="en-reply-copy">
          <div className="en-speech-bubble en-speech-bubble-large">{round.lineText ?? 'Listen…'}</div>
          <div className="en-reply-actions">
            <EnglishAudioButton audioId={round.audioId} label="Hear it again" testId={`english-prompt-${game.id}`} />
            <span className="en-small-note">Tap a reply. You can replay each one.</span>
          </div>
        </div>
      </div>

      <div className="en-options-grid en-options-grid-reply" data-testid="english-reply-options">
        {round.options.map((option) => (
          <EnglishOptionCard
            key={option.id}
            option={option}
            selected={selectedId === option.id}
            correct={selectedId === option.id && Boolean(option.isCorrect)}
            wrong={wrongIds.includes(option.id)}
            disabled={locked}
            onSelect={choose}
            onPreview={(item) => {
              if (item.audioId) void play(item.audioId);
            }}
            testId={`reply-option-${round.id}-${option.id}`}
          />
        ))}
      </div>
    </EnglishGameFrame>
  );
};