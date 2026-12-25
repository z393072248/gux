import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BuildTalkGame, EnglishLine } from '../../../types/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
import { soundEngine } from '../../../utils/sound';

interface BuildTalkGameProps {
  game: BuildTalkGame;
  onComplete: () => void;
}

export const BuildTalkGameView: React.FC<BuildTalkGameProps> = ({ game, onComplete }) => {
  const sorted = useMemo(() => [...game.lines].sort((a, b) => a.order - b.order), [game.lines]);
  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const completedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const { play } = useEnglishAudio();

  // 固定错位展示，保证顺序题不是“按原顺序直接点”
  const shuffled = useMemo(() => {
    if (sorted.length < 3) return sorted;
    return [sorted[1], sorted[2], ...sorted.slice(3), sorted[0]];
  }, [sorted]);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const remaining = shuffled.filter((line) => !placedIds.includes(line.id));
  const nextExpected = sorted[placedIds.length];

  const place = (line: EnglishLine) => {
    if (finished || !nextExpected) return;
    if (line.id !== nextExpected.id) {
      setWrongId(line.id);
      soundEngine.playGentleNudge();
      void play(game.retryAudioId);
      window.setTimeout(() => setWrongId(null), 650);
      return;
    }

    const nextPlaced = [...placedIds, line.id];
    setPlacedIds(nextPlaced);
    setWrongId(null);
    soundEngine.playSuccess();
    void play(line.audioId);

    if (nextPlaced.length === sorted.length) {
      timerRef.current = window.setTimeout(() => {
        setFinished(true);
        void play(game.successAudioId);
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
      }, 700);
    }
  };

  return (
    <EnglishGameFrame game={game} gameNumber={4} totalGames={6} hint="Listen, then tap the lines in the right order. You can also drag on a computer.">
      <div className="en-build-panel">
        <div className="en-build-slots" data-testid="english-build-slots">
          {sorted.map((line, index) => {
            const placed = placedIds[index] === line.id;
            const placedLine = placed ? line : null;
            return (
              <div
                key={line.id}
                className={`en-build-slot ${placed ? 'is-filled' : ''}`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const id = event.dataTransfer.getData('text/plain') || dragId;
                  const dropped = shuffled.find((item) => item.id === id);
                  if (dropped) place(dropped);
                }}
              >
                <span className="en-build-number">{index + 1}</span>
                {placedLine ? (
                  <div className="en-build-line is-placed">
                    <EnglishCharacter id={placedLine.speakerId} mood="happy" size={48} />
                    <span>{placedLine.text}</span>
                    <EnglishAudioButton audioId={placedLine.audioId} label="Hear" compact />
                  </div>
                ) : (
                  <span className="en-build-placeholder">Drop or tap a line here</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="en-build-bank">
          <div className="en-bank-title">Tap in order</div>
          <div className="en-build-lines">
            {remaining.map((line) => (
              <div
                key={line.id}
                className={`en-build-line ${wrongId === line.id ? 'is-wrong' : ''}`}
                draggable
                onDragStart={(event) => {
                  setDragId(line.id);
                  event.dataTransfer.setData('text/plain', line.id);
                  event.dataTransfer.effectAllowed = 'move';
                }}
                onDragEnd={() => setDragId(null)}
              >
                <EnglishCharacter id={line.speakerId} mood="idle" size={46} />
                <button type="button" className="en-build-text" onClick={() => place(line)} data-testid={`build-line-${line.id}`}>
                  {line.text}
                </button>
                <EnglishAudioButton audioId={line.audioId} label="Hear" compact />
              </div>
            ))}
          </div>
          {placedIds.length > 0 && placedIds.length < sorted.length && (
            <p className="en-small-note">Good! What comes next?</p>
          )}
          {finished && <p className="en-success-text">The conversation is complete!</p>}
        </div>
      </div>
    </EnglishGameFrame>
  );
};