import React, { useEffect } from 'react';
import { EnglishGame } from '../../types/englishIsland';
import { EnglishAudioButton } from './EnglishAudioButton';
import { useEnglishAudio } from './useEnglishAudio';

interface EnglishGameFrameProps {
  game: EnglishGame;
  gameNumber: number;
  totalGames: number;
  children: React.ReactNode;
  hint?: string;
}

export const EnglishGameFrame: React.FC<EnglishGameFrameProps> = ({
  game,
  gameNumber,
  totalGames,
  children,
  hint
}) => {
  const { play } = useEnglishAudio();

  useEffect(() => {
    // 首次进入由上一个“开始/下一关”点击带来用户手势；被 Safari 拦截时，
    // 页面上的 Listen 按钮仍可重播，不阻断游戏。
    void play(game.instructionAudioId, { silentError: true });
  }, [game.id, game.instructionAudioId, play]);

  return (
    <section className="en-game-frame" data-testid={`english-game-${game.id}`}>
      <div className="en-game-frame-head">
        <div>
          <div className="en-game-kicker">Game {gameNumber} of {totalGames}</div>
          <h2>{game.title}</h2>
        </div>
        <EnglishAudioButton
          audioId={game.instructionAudioId}
          label="Listen"
          compact
          testId={`english-instruction-${game.id}`}
        />
      </div>
      {hint && <p className="en-game-hint">{hint}</p>}
      <div className="en-game-body">{children}</div>
    </section>
  );
};