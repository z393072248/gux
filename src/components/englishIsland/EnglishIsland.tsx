import React, { useEffect, useMemo, useState } from 'react';
import { EnglishIslandProgress, EnglishLevel } from '../../types/englishIsland';
import { ENGLISH_LEVELS, getLevelGameIds } from '../../data/englishIsland';
import {
  ENGLISH_STORAGE_KEY,
  countCompletedGames,
  loadEnglishProgress
} from '../../utils/englishIsland/englishProgress';
import { englishAudioManager } from '../../utils/englishIsland/englishAudio';
import { EnglishScene } from './EnglishScene';
import { EnglishAudioButton } from './EnglishAudioButton';
import { EnglishLevelRunner } from './EnglishLevelRunner';
import { useEnglishSettings } from '../../utils/englishIsland/englishSettings';
import { soundEngine } from '../../utils/sound';

interface EnglishIslandProps {
  onBack: () => void;
}

function levelProgressLabel(progress: EnglishIslandProgress, level: EnglishLevel): string {
  if (level.status !== 'playable') return 'Coming soon';
  const total = getLevelGameIds(level).length;
  return `${countCompletedGames(progress, getLevelGameIds(level))} of ${total} games played`;
}

export const EnglishIsland: React.FC<EnglishIslandProps> = ({ onBack }) => {
  const [progress, setProgress] = useState<EnglishIslandProgress>(() => loadEnglishProgress());
  const [englishSettings] = useEnglishSettings();
  const [activeLevelId, setActiveLevelId] = useState<string | null>(null);
  const activeLevel = useMemo(
    () => ENGLISH_LEVELS.find((level) => level.id === activeLevelId) ?? null,
    [activeLevelId]
  );

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== ENGLISH_STORAGE_KEY) return;
      setProgress(loadEnglishProgress());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => () => englishAudioManager.stop(), []);

  if (activeLevel?.status === 'playable') {
    return (
      <EnglishLevelRunner
        level={activeLevel}
        progress={progress}
        captionMode={englishSettings.captionMode}
        onProgress={setProgress}
        onExit={() => {
          englishAudioManager.stop();
          setActiveLevelId(null);
        }}
      />
    );
  }

  const completedLevels = progress.completedLevelIds.length;
  const en01 = ENGLISH_LEVELS.find((level) => level.id === 'EN01');
  const en01Ids = en01 ? getLevelGameIds(en01) : [];
  const en01Done = en01 ? countCompletedGames(progress, en01Ids) : 0;

  return (
    <main className="en-island" data-testid="english-island">
      <header className="en-topbar">
        <button type="button" className="en-back-btn" onClick={onBack} data-testid="english-back-home">← Math island</button>
        <div className="en-brand">
          <span className="en-brand-badge">EN</span>
          <div>
            <div className="en-brand-kicker">V2.4.2 · 12 levels · 72 games</div>
            <h1>English Adventure Island</h1>
            <p>英语奇遇岛 · 听见、看见、回应</p>
          </div>
        </div>
        <div className="en-top-progress">
          <span>{completedLevels}/12</span>
          <small>levels complete</small>
        </div>
      </header>

      <section className="en-hero-panel">
        <div className="en-hero-scene">
          <EnglishScene
            scene="plaza"
            characters={[
              { id: 'ollie', mood: 'happy', side: 'left', size: 152 },
              { id: 'mia', mood: 'happy', side: 'right', size: 152 }
            ]}
            speech="Hello! Let's explore together."
          />
        </div>
        <div className="en-hero-copy">
          <div className="en-hero-tag">A little island. Twelve little adventures.</div>
          <h2>Hello, new friend!</h2>
          <p>
            Twelve short levels, six playful games in each. Listen to the English,
            look at the picture, and choose what happens next. You can replay every
            line. No timer. No score. No need to speak.
          </p>
          <div className="en-hero-actions">
            <button
              type="button"
              className="en-primary-btn en-primary-large"
              onClick={() => {
                soundEngine.playPop();
                setActiveLevelId('EN01');
              }}
              data-testid="english-start-en01"
            >
              {en01Done > 0 ? `Continue EN01 · ${en01Done}/6 →` : 'Start EN01 →'}
            </button>
            <EnglishAudioButton audioId="l01_hello" label="Hear a hello" testId="english-hero-audio" />
          </div>
          <div className="en-voice-note">
            <span>🔊</span> One friendly voice, used consistently across the island.
          </div>
        </div>
      </section>

      <section className="en-level-section" aria-labelledby="en-level-heading">
        <div className="en-section-heading">
          <div>
            <div className="en-section-kicker">The island map</div>
            <h2 id="en-level-heading">12 little places to explore</h2>
          </div>
          <div className="en-map-legend">
            <span className="en-legend-dot is-open" /> 12 levels open
          </div>
        </div>

        <div className="en-level-grid">
          {ENGLISH_LEVELS.map((level) => {
            const playable = level.status === 'playable';
            const isComplete = progress.completedLevelIds.includes(level.id);
            const levelTotal = playable ? getLevelGameIds(level).length : 0;
            const done = playable ? countCompletedGames(progress, getLevelGameIds(level)) : 0;
            return (
              <article
                key={level.id}
                className={`en-level-card ${playable ? 'is-playable' : 'is-coming'} ${isComplete ? 'is-complete' : ''}`}
                style={{ '--en-scene-color': level.sceneColor } as React.CSSProperties}
              >
                <div className="en-level-card-top">
                  <span className="en-level-emoji" aria-hidden="true">{level.sceneEmoji}</span>
                  <span className="en-level-order">{level.id}</span>
                  {isComplete && <span className="en-level-sticker" aria-label={`Sticker ${level.sticker.name}`}>{level.sticker.emoji}</span>}
                  {!playable && <span className="en-level-lock" aria-label="Coming soon">🔒</span>}
                </div>
                <h3>{level.title}</h3>
                <p className="en-level-cn">{level.chineseTitle}</p>
                <div className="en-level-card-progress">
                  {playable ? (
                    <>
                      <div className="en-level-mini-track"><i style={{ width: `${levelTotal ? Math.round((done / levelTotal) * 100) : 0}%` }} /></div>
                      <span>{levelProgressLabel(progress, level)}</span>
                    </>
                  ) : (
                    <span className="en-level-soon-label">Preview · not open yet</span>
                  )}
                </div>
                {playable ? (
                  <button
                    type="button"
                    className="en-level-open-btn"
                    onClick={() => {
                      soundEngine.playTap();
                      setActiveLevelId(level.id);
                    }}
                    data-testid={`english-open-${level.id}`}
                  >
                    {isComplete ? 'Play again' : 'Open level'} →
                  </button>
                ) : (
                  <div className="en-level-soon-footer">More listening adventures are on the way.</div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="en-parent-note">
        <div>
          <strong>给家长的一句话</strong>
          <p>
            这一版 12 关全部可玩，每关 6 个小游戏，共 72 个。孩子可以按地图顺序走，
            也可以反复进入任何一关；英语岛使用独立进度和独立语音，不写入数学岛的星星、
            装饰或学习记录。
          </p>
        </div>
        <div>
          <strong>关于声音与缓存</strong>
          <p>
            全岛先用一个统一声线。语音默认联网按需播放，不强制整岛下载；只有在关卡里点
            “Download this level”才会把本关音频存到本机。断网时已下载的关可玩，未下载的关不会影响数学岛。
          </p>
        </div>
      </section>

      <footer className="en-footer">
        <span>English Adventure Island · 12 levels · 72 games</span>
        <span>Independent progress · one voice · audio streams on demand</span>
      </footer>
    </main>
  );
};

export default EnglishIsland;