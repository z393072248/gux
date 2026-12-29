import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ListenFindGame } from '../../../types/englishIsland';
import { phraseIdForAudio } from '../../../data/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishOptionCard } from '../EnglishOptionCard';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
import { useEnglishPhraseAudio } from '../useEnglishPhraseAudio';
import { useEnglishLearning } from '../EnglishLearningContext';
import { useEnglishRoundFlow } from '../useEnglishRoundFlow';
import { EnglishReviewBanner, EnglishRoundProgress } from '../EnglishRoundProgress';
import { soundEngine } from '../../../utils/sound';

interface CafeOrderGameProps {
  game: ListenFindGame;
  onComplete: () => void;
}

/**
 * EN06 At the Café 的场景专属原型：听订单，把正确食物放到托盘上。
 * 仍然是 Listen & Find 的“听懂后选择”机制，不改 6 个游戏的上层结构。
 */
export const CafeOrderGameView: React.FC<CafeOrderGameProps> = ({ game, onComplete }) => {
  const flow = useEnglishRoundFlow(game.rounds, onComplete);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [served, setServed] = useState<string[]>([]);
  const [gentleNote, setGentleNote] = useState<string | null>(null);
  const [revealedRoundId, setRevealedRoundId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const { play } = useEnglishAudio();
  const { playPhrase } = useEnglishPhraseAudio();
  const { captionMode, recordPhrase } = useEnglishLearning();
  const round = flow.round;
  const finished = flow.finished;
  const coreDone = flow.cursor.phase !== 'core';
  const tableNumber = useMemo(() => 3 + (flow.cursor.index % 3), [flow.cursor.index]);
  const ticketProgress = flow.cursor.phase === 'review'
    ? `Bonus ${flow.cursor.index + 1}/${flow.plan.review.length}`
    : `${Math.min(flow.cursor.index + 1, flow.plan.core.length)} / ${flow.plan.core.length}`;

  useEffect(() => {
    setSelectedId(null);
    setWrongIds([]);
    setLocked(false);
    setGentleNote(null);
    setRevealedRoundId(null);
    if (!round) return undefined;
    const timer = window.setTimeout(() => {
      void playPhrase(round.audioId, phraseIdForAudio(round.audioId, round.id), 'heard', { silentError: true });
    }, 1100);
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
        const phraseId = option.phraseId || phraseIdForAudio(option.audioId, `${round.id}_${option.id}`);
        recordPhrase(phraseId, 'selected', option.label, option.audioId);
        setServed((items) => [...items, option.label || option.emoji || 'Order']);
      }
      soundEngine.playSuccess();
      void play(game.successAudioId);
      timerRef.current = window.setTimeout(() => {
        const result = flow.advance();
        if (result.coreCompleted) flow.notifyCoreComplete();
      }, 1100);
      return;
    }

    setWrongIds((ids) => (ids.includes(optionId) ? ids : [...ids, optionId]));
    setGentleNote(option?.gentleFeedback || 'Look at the order again, then choose the matching food.');
    soundEngine.playGentleNudge();
    void play(game.retryAudioId);
    setSelectedId(null);
  };

  const showCaption = captionMode || revealedRoundId === round.id;

  return (
    <EnglishGameFrame game={game} gameNumber={1} totalGames={6} hint="Listen to the café order, then put the right food on the tray.">
      <div className="en-cafe-order" data-testid="cafe-order-game">
        <EnglishRoundProgress plan={flow.plan} cursor={flow.cursor} />
        <EnglishReviewBanner
          hasReview={flow.plan.hasReview}
          isReviewPhase={flow.isReviewPhase}
          finished={finished}
          skippedReview={flow.skippedReview}
          onSkip={flow.skipReview}
        />
        <div className="en-cafe-top">
          <div className="en-cafe-ticket">
            <span className="en-cafe-ticket-label">ORDER</span>
            <strong>Table {tableNumber}</strong>
            <span data-testid="cafe-order-progress">{ticketProgress}</span>
          </div>
          <div className="en-cafe-tray" data-testid="cafe-order-tray">
            <span className="en-cafe-tray-label">Tray</span>
            {served.length === 0 ? (
              <span className="en-cafe-tray-empty">Empty</span>
            ) : (
              served.map((item, index) => (
                <span key={`${item}-${index}`} className="en-cafe-tray-item">🍽️ {item}</span>
              ))
            )}
          </div>
        </div>

        <div className="en-cafe-counter">
          <div className="en-cafe-helper">
            <EnglishCharacter id={round.speakerId ?? 'ollie'} mood={selectedId ? 'happy' : 'idle'} size={112} speaking={!locked} />
            <div className="en-cafe-speech">
              <div className="en-speech-bubble" data-testid="cafe-order-caption" data-caption-visible={showCaption ? 'true' : 'false'}>
                {showCaption ? (round.lineText ?? 'Listen…') : 'What would you like?'}
              </div>
              <EnglishAudioButton
                audioId={round.audioId}
                phraseId={phraseIdForAudio(round.audioId, round.id)}
                label="Hear the order"
                testId={`english-prompt-${game.id}`}
              />
            </div>
          </div>

          <div className="en-cafe-menu" data-testid="english-listen-options">
            {round.options.map((option) => (
              <EnglishOptionCard
                key={option.id}
                option={option}
                selected={selectedId === option.id}
                correct={selectedId === option.id && Boolean(option.isCorrect)}
                wrong={selectedId === option.id && !option.isCorrect}
                disabled={locked || finished}
                onSelect={() => choose(option.id, option.isCorrect)}
                testId={`cafe-order-option-${round.id}-${option.id}`}
              />
            ))}
          </div>
        </div>

        {gentleNote && (
          <p className="en-gentle-note" role="status" data-testid="cafe-order-gentle-note">
            {gentleNote}
          </p>
        )}
        {coreDone && (
          <p className="en-success-text" data-testid="cafe-order-complete">
            Order complete! The tray is ready. 🍽️
          </p>
        )}
      </div>
    </EnglishGameFrame>
  );
};