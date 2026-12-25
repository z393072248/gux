import React from 'react';
import { soundEngine } from '../../utils/sound';
import { speechEngine } from '../../utils/speech';

interface HeaderProps {
  stars: number;
  decorationsCount: number;
  soundEnabled: boolean;
  speechEnabled: boolean;
  onToggleSound: () => void;
  onToggleSpeech: () => void;
  onOpenParent: () => void;
  onGoHome?: () => void;
  showHomeButton?: boolean;
  showMathStats?: boolean;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  stars,
  decorationsCount,
  soundEnabled,
  speechEnabled,
  onToggleSound,
  onToggleSpeech,
  onOpenParent,
  onGoHome,
  showHomeButton,
  showMathStats = true,
  subtitle
}) => {
  return (
    <header className="top-bar">
      <div className="brand-group">
        {showHomeButton && onGoHome ? (
          <button
            className="btn-icon-pill"
            onClick={() => {
              speechEngine.stop();
              soundEngine.playTap();
              onGoHome();
            }}
            aria-label="返回探险地图"
          >
            ← 返回地图
          </button>
        ) : (
          <div className="brand-mark">
            <div className="brand-logo" aria-hidden="true">🧭</div>
            <div>
              <h1 className="brand-title">数学探险岛</h1>
              <div className="brand-sub">{subtitle ?? '小小思维家 · 观察 · 动手 · 发现'}</div>
            </div>
          </div>
        )}
      </div>

      <div className="status-pills">
        {showMathStats && (
          <>
            <div className="stat-pill star-pill" title="已获得星星">
              <span>⭐</span>
              <strong>{stars}</strong>
            </div>
            <div className="stat-pill deco-pill" title="已解锁岛屿装饰">
              <span>🏝️</span>
              <strong>{decorationsCount}</strong>
            </div>
            <button
              className="btn-icon-pill"
              onClick={onToggleSpeech}
              aria-label={speechEnabled ? '关闭语音读题' : '开启语音读题'}
              title={speechEnabled ? '语音读题已开启' : '语音读题已关闭'}
            >
              {speechEnabled ? '🗣️ 读题开' : '🗣️ 读题关'}
            </button>
          </>
        )}
        <button
          className="btn-icon-pill"
          onClick={onToggleSound}
          aria-label={soundEnabled ? '关闭音效' : '开启音效'}
          title={soundEnabled ? '音效已开启' : '音效已静音'}
        >
          {soundEnabled ? '🔊' : '🔇'}
        </button>
        <button
          className="btn-icon-pill parent-trigger"
          onClick={() => {
            speechEngine.stop();
            soundEngine.playTap();
            onOpenParent();
          }}
        >
          👨‍👧 家长
        </button>
      </div>
    </header>
  );
};
