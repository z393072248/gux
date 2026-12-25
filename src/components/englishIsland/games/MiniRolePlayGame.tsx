import React, { useEffect, useRef, useState } from 'react';
import { EnglishOption, MiniRolePlayGame } from '../../../types/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishOptionCard } from '../EnglishOptionCard';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
import { soundEngine } from '../../../utils/sound';

interface MiniRolePlayGameProps {
  game: MiniRolePlayGame;
  onComplete: () => void;
}

interface TranscriptLine {
  id: string;
  speaker: 'ollie' | 'mia';
  text: string;
}

export const MiniRolePlayGameView: React.FC<MiniRolePlayGameProps> = ({ game, onComplete }) => {
  const [turnIndex, setTurnIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [mood, setMood] = useState<'idle' | 'happy' | 'surprised' | 'think'>('idle');
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const { play } = useEnglishAudio();
  const turn = game.turns[turnIndex];

  useEffect(() => {
    setSelectedId(null);
    setWrongIds([]);
    setLocked(false);
    setMood('idle');
    if (!turn) return;
    const timer = window.setTimeout(() => {
      void play(turn.audioId, { silentError: true });
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [turn?.id, play]);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  if (!turn) return null;

  const choose = (option: EnglishOption) => {
    if (locked || finished) return;
    setSelectedId(option.id);
    if (option.isCorrect) {
      setLocked(true);
      setMood('happy');
      setTranscript((lines) => [
        ...lines,
        { id: `${turn.id}-npc`, speaker: turn.speakerId === 'mia' ? 'mia' : 'ollie', text: turn.text },
        { id: `${turn.id}-child`, speaker: 'mia', text: option.label ?? '…' }
      ]);
      soundEngine.playSuccess();
      void play(option.audioId ?? game.successAudioId);
      timerRef.current = window.setTimeout(() => {
        if (turnIndex >= game.turns.length - 1) {
          setFinished(true);
          void play(game.successAudioId);
          if (!completedRef.current) {
            completedRef.current = true;
            onComplete();
          }
        } else {
          setTurnIndex((index) => index + 1);
        }
      }, 1000);
      return;
    }
    setMood('surprised');
    setWrongIds((ids) => (ids.includes(option.id) ? ids : [...ids, option.id]));
    soundEngine.playGentleNudge();
    void play(game.retryAudioId);
    setSelectedId(null);
  };

  return (
    <EnglishGameFrame game={game} gameNumber={6} totalGames={6} hint="Help the friends act out a little story. Choose what to say next.">
      <div className="en-role-panel">
        <div className="en-role-stage">
          <EnglishCharacter id="ollie" mood={turn.speakerId === 'ollie' ? mood : 'idle'} size={120} speaking={turn.speakerId === 'ollie' && !locked} />
          <div className="en-speech-bubble en-speech-bubble-large">{turn.text}</div>
          <EnglishCharacter id="mia" mood={turn.speakerId === 'mia' ? mood : 'happy'} size={120} speaking={turn.speakerId === 'mia' && !locked} />
        </div>

        <div className="en-role-transcript" aria-live="polite">
          {transcript.slice(-4).map((line) => (
            <div key={line.id} className={`en-transcript-line is-${line.speaker}`}>
              <strong>{line.speaker === 'mia' ? 'Mia' : 'Ollie'}:</strong> {line.text}
            </div>
          ))}
        </div>

        <div className="en-role-audio-row">
          <EnglishAudioButton audioId={turn.audioId} label="Hear again" testId={`english-prompt-${game.id}`} />
          <span className="en-small-note">Turn {turnIndex + 1} of {game.turns.length}</span>
        </div>

        <div className="en-options-grid en-options-grid-reply" data-testid="english-role-options">
          {turn.options.map((option) => (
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
              testId={`role-option-${turn.id}-${option.id}`}
            />
          ))}
        </div>

        {finished && <p className="en-success-text">What a lovely hello! 🌻</p>}
      </div>
    </EnglishGameFrame>
  );
};