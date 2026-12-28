import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EnglishGame, EnglishIslandProgress, EnglishLevel, EnglishPhraseBehavior } from '../../types/englishIsland';
import { getLevelGameIds } from '../../data/englishIsland';
import {
  countCompletedGames,
  ENGLISH_LEVEL_COMPLETE_GAMES,
  markEnglishGameCompleted,
  recordEnglishPhraseExposure,
  saveEnglishProgress
} from '../../utils/englishIsland/englishProgress';
import { englishAudioManager } from '../../utils/englishIsland/englishAudio';
import { cacheEnglishLevel, getEnglishLevelCacheStats, isEnglishCacheSupported } from '../../utils/englishIsland/englishCache';
import { EnglishAudioButton } from './EnglishAudioButton';
import { EnglishLearningProvider } from './EnglishLearningContext';
import { ListenFindGameView } from './games/ListenFindGame';
import { WatchDoGameView } from './games/WatchDoGame';
import { ChooseReplyGameView } from './games/ChooseReplyGame';
import { BuildTalkGameView } from './games/BuildTalkGame';
import { SpeakPlayGameView } from './games/SpeakPlayGame';
import { MiniRolePlayGameView } from './games/MiniRolePlayGame';
import { CafeOrderGameView } from './games/CafeOrderGame';
import { soundEngine } from '../../utils/sound';

interface EnglishLevelRunnerProps {
  level: EnglishLevel;
  progress: EnglishIslandProgress;
  captionMode: boolean;
  onProgress: (next: EnglishIslandProgress) => void;
  onExit: () => void;
}

function renderGame(game: EnglishGame, onComplete: () => void) {
  switch (game.type) {
    case 'listen-find':
      // EN06 咖啡馆先做场景专属点单原型；其余关卡继续使用 Listen & Find。
      return game.id === 'EN06-G1'
        ? <CafeOrderGameView key={game.id} game={game} onComplete={onComplete} />
        : <ListenFindGameView key={game.id} game={game} onComplete={onComplete} />;
    case 'watch-do':
      return <WatchDoGameView key={game.id} game={game} onComplete={onComplete} />;
    case 'choose-reply':
      return <ChooseReplyGameView key={game.id} game={game} onComplete={onComplete} />;
    case 'build-talk':
      return <BuildTalkGameView key={game.id} game={game} onComplete={onComplete} />;
    case 'speak-play':
      return <SpeakPlayGameView key={game.id} game={game} onComplete={onComplete} />;
    case 'mini-role-play':
      return <MiniRolePlayGameView key={game.id} game={game} onComplete={onComplete} />;
    default:
      return null;
  }
}

export const EnglishLevelRunner: React.FC<EnglishLevelRunnerProps> = ({
  level,
  progress: initialProgress,
  captionMode,
  onProgress,
  onExit
}) => {
  const [progress, setProgress] = useState<EnglishIslandProgress>(initialProgress);
  const progressRef = useRef(initialProgress);
  const [gameIndex, setGameIndex] = useState(0);
  const [gameDone, setGameDone] = useState(Boolean(initialProgress.gameStates[level.games[0]?.id]?.completed));
  const [justCompletedLevel, setJustCompletedLevel] = useState(false);
  const [cacheState, setCacheState] = useState<{ total: number; cached: number; busy: boolean; message?: string }>({
    total: 0,
    cached: 0,
    busy: false
  });
  const gameIds = useMemo(() => getLevelGameIds(level), [level]);
  const completedCount = countCompletedGames(progress, gameIds);
  const levelComplete = progress.completedLevelIds.includes(level.id);
  const game = level.games[gameIndex];

  useEffect(() => {
    progressRef.current = initialProgress;
    setProgress(initialProgress);
  }, [initialProgress]);

  useEffect(() => {
    void getEnglishLevelCacheStats(level.id).then((stats) => {
      setCacheState((current) => ({ ...current, total: stats.total, cached: stats.cached }));
    });
  }, [level.id]);

  useEffect(() => {
    // 切换小游戏 / 退出关卡时停止上一条英语语音。
    return () => englishAudioManager.stop();
  }, [gameIndex]);

  const commit = useCallback((next: EnglishIslandProgress) => {
    const saved = saveEnglishProgress(next);
    progressRef.current = saved;
    setProgress(saved);
    onProgress(saved);
  }, [onProgress]);

  const recordPhrase = useCallback((
    phraseId: string,
    behavior: EnglishPhraseBehavior,
    text?: string,
    audioId?: string
  ) => {
    const next = recordEnglishPhraseExposure(progressRef.current, phraseId, behavior, {
      levelId: level.id,
      gameId: game?.id,
      text,
      audioId
    });
    // 只有计数真的变化时才写盘，避免重复点击造成无意义保存。
    if (next !== progressRef.current) commit(next);
  }, [commit, game?.id, level.id]);

  const handleGameComplete = () => {
    if (!game) return;
    const next = markEnglishGameCompleted(progressRef.current, level.id, game.id, gameIds);
    const wasComplete = progressRef.current.completedLevelIds.includes(level.id);
    commit(next);
    setGameDone(true);
    soundEngine.playSuccess();
    if (!wasComplete && next.completedLevelIds.includes(level.id)) {
      setJustCompletedLevel(true);
      window.setTimeout(() => void englishAudioManager.play('en_feedback_sticker'), 500);
    }
  };

  const downloadLevel = async () => {
    if (cacheState.busy) return;
    setCacheState((current) => ({ ...current, busy: true, message: undefined }));
    const result = await cacheEnglishLevel(level.id, (update) => {
      setCacheState((current) => ({ ...current, total: update.total, cached: update.cached }));
    });
    setCacheState((current) => ({
      ...current,
      busy: false,
      cached: result.cached,
      message: result.failed > 0
        ? `Downloaded ${result.cached}/${result.total}. ${result.failed} could not be saved.`
        : `Saved ${result.cached}/${result.total} audio files on this device.`
    }));
  };

  if (!game) {
    return (
      <main className="en-island">
        <button type="button" className="en-back-btn" onClick={onExit}>← English Island</button>
        <div className="en-empty-state">This level is still being built.</div>
      </main>
    );
  }

  return (
    <main className="en-island en-level-runner" data-testid="english-level-runner">
      <header className="en-level-topbar">
        <button type="button" className="en-back-btn" onClick={onExit} data-testid="english-back-to-map">← Island map</button>
        <div className="en-level-title">
          <span className="en-level-code">{level.id}</span>
          <h1>{level.title}</h1>
        </div>
        <div className="en-level-progress-pill" data-testid="english-level-progress">
          {completedCount} of {gameIds.length} games played
        </div>
      </header>

      <div className="en-level-progress-track" aria-hidden="true">
        <i style={{ width: `${gameIds.length ? Math.round((completedCount / gameIds.length) * 100) : 0}%` }} />
      </div>

      <nav className="en-game-chips" aria-label="Level games">
        {level.games.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={`en-game-chip ${index === gameIndex ? 'is-current' : ''} ${progress.gameStates[item.id]?.completed ? 'is-done' : ''}`}
            onClick={() => {
              setGameIndex(index);
              setGameDone(Boolean(progress.gameStates[item.id]?.completed));
              englishAudioManager.stop();
            }}
            data-testid={`english-game-chip-${item.id}`}
          >
            <span className="en-game-chip-number">{index + 1}</span>
            <span className="en-game-chip-label">{item.title}</span>
            {progress.gameStates[item.id]?.completed && <span className="en-game-chip-check">✓</span>}
          </button>
        ))}
      </nav>

      {justCompletedLevel && (
        <div className="en-level-banner" role="status" data-testid="english-level-banner">
          <span className="en-sticker-big">{level.sticker.emoji}</span>
          <div>
            <strong>New sticker: {level.sticker.name}</strong>
            <p>You played {completedCount} of {gameIds.length} games. You can replay any game.</p>
          </div>
          <button type="button" className="en-banner-close" aria-label="Close sticker message" onClick={() => setJustCompletedLevel(false)}>×</button>
        </div>
      )}

      <EnglishLearningProvider
        value={{
          levelId: level.id,
          gameId: game.id,
          captionMode,
          recordPhrase
        }}
      >
        {renderGame(game, handleGameComplete)}
      </EnglishLearningProvider>

      <div className="en-runner-footer">
        <div className="en-cache-control">
          <span className="en-small-note">
            {isEnglishCacheSupported()
              ? `Audio: ${cacheState.cached}/${cacheState.total} saved on this device.`
              : 'Audio streams online in this browser.'}
          </span>
          {isEnglishCacheSupported() && (
            <button type="button" className="en-secondary-btn en-cache-btn" onClick={() => void downloadLevel()} disabled={cacheState.busy}>
              {cacheState.busy ? 'Saving…' : 'Download this level'}
            </button>
          )}
          {cacheState.message && <span className="en-small-note" role="status">{cacheState.message}</span>}
        </div>
        <div className="en-runner-actions">
          <EnglishAudioButton audioId={game.instructionAudioId} label="Hear the game" compact />
          {gameDone ? (
            <button
              type="button"
              className="en-primary-btn"
              onClick={() => {
                if (gameIndex >= level.games.length - 1) {
                  onExit();
                } else {
                  setGameIndex((index) => index + 1);
                  setGameDone(Boolean(progress.gameStates[level.games[gameIndex + 1]?.id]?.completed));
                }
              }}
              data-testid="english-next-game"
            >
              {gameIndex >= level.games.length - 1 ? 'Back to map ✓' : 'Next game →'}
            </button>
          ) : (
            <span className="en-small-note">Play the game to unlock Next.</span>
          )}
        </div>
      </div>

      {levelComplete && (
        <div className="en-level-complete-note" data-testid="english-level-complete">
          <span>{level.sticker.emoji}</span>
          <span>{level.sticker.name} collected · {ENGLISH_LEVEL_COMPLETE_GAMES}/{gameIds.length} needed to light the level</span>
        </div>
      )}
    </main>
  );
};