import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BuildTalkGame, EnglishLine } from '../../../types/englishIsland';
import { phraseIdForAudio } from '../../../data/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
import { useEnglishLearning } from '../EnglishLearningContext';
import { makeBuildTalkOrder } from '../../../utils/englishIsland/shuffle';
import { soundEngine } from '../../../utils/sound';

interface BuildTalkGameProps {
  game: BuildTalkGame;
  onComplete: () => void;
}

export const BuildTalkGameView: React.FC<BuildTalkGameProps> = ({ game, onComplete }) => {
  const sorted = useMemo(() => [...game.lines].sort((a, b) => a.order - b.order), [game.lines]);
  // 只在组件初始化时洗牌一次；普通重渲染不会改变顺序。
  const [shuffled, setShuffled] = useState(() => makeBuildTalkOrder(sorted));
  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const completedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const { play } = useEnglishAudio();
  const { recordPhrase } = useEnglishLearning();

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
  }, []);

  const remaining = shuffled.filter((line) => !placedIds.includes(line.id));
  const nextExpected = sorted[placedIds.length];

  const resetRound = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    setShuffled(makeBuildTalkOrder(sorted));
    setPlacedIds([]);
    setWrongId(null);
    setFinished(false);
    setDragId(null);
    completedRef.current = false;
  };

  const place = (line: EnglishLine) => {
    if (finished || !nextExpected) return;
    if (line.id !== nextExpected.id) {
      setWrongId(line.id);
      soundEngine.playGentleNudge();
      void play(game.retryAudioId);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => setWrongId(null), 650);
      return;
    }

    const nextPlaced = [...placedIds, line.id];
    setPlacedIds(nextPlaced);
    setWrongId(null);
    recordPhrase(
      line.phraseId || phraseIdForAudio(line.audioId, line.id),
      'used',
      line.text,
      line.audioId
    );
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
                    <EnglishAudioButton
                      audioId={placedLine.audioId}
                      phraseId={placedLine.phraseId || phraseIdForAudio(placedLine.audioId, placedLine.id)}
                      label="Hear"
                      compact
                    />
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
                <EnglishAudioButton
                  audioId={line.audioId}
                  phraseId={line.phraseId || phraseIdForAudio(line.audioId, line.id)}
                  label="Hear"
                  compact
                />
              </div>
            ))}
          </div>
          {placedIds.length > 0 && placedIds.length < sorted.length && (
            <p className="en-small-note">Good! What comes next?</p>
          )}
          {finished && (
            <div className="en-build-finished">
              <p className="en-success-text">The conversation is complete!</p>
              <button type="button" className="en-secondary-btn" onClick={resetRound} data-testid="build-restart">
                Try another order
              </button>
            </div>
          )}
        </div>
      </div>
    </EnglishGameFrame>
  );
};