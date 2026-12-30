import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_LESSONS,
  MODULES,
  THINKING_LAB_CHALLENGES,
  getLessonsByModule,
  getModuleMeta,
  getNextLesson
} from './data/curriculumIndex';
import {
  AppProgressData,
  Lesson,
  LessonCompletionRecord,
  ModuleId,
  ThinkingLabNote,
  ThinkingLabTask
} from './types/curriculum';
import {
  STORAGE_KEY,
  createDefaultProgress,
  getLocalDateString,
  loadProgress,
  loadStoredProgress,
  mergeProgressSnapshots,
  saveProgress
} from './utils/storage';
import { getAdaptiveStateForLesson, getRecommendedLesson, updateProgressAfterLesson } from './utils/adaptive';
import { soundEngine } from './utils/sound';
import { speechEngine } from './utils/speech';
import { getLabEnglishVoice } from './utils/voiceScript';
import { Header } from './components/common/Header';
import { UpdateBanner } from './components/common/UpdateBanner';
import { EmojiGlyph } from './components/common/EmojiGlyph';
import { IslandMap } from './components/home/IslandMap';
import { ParentGate } from './components/parent/ParentGate';
import { englishAudioManager } from './utils/englishIsland/englishAudio';

// 按需加载：数学引擎和英语岛都不进入首屏主包。
const LessonListModal = lazy(() => import('./components/home/LessonListModal').then((m) => ({ default: m.LessonListModal })));
const GrowthWorldModal = lazy(() => import('./components/home/GrowthWorldModal').then((m) => ({ default: m.GrowthWorldModal })));
const MythWorldModal = lazy(() => import('./components/home/MythWorldModal').then((m) => ({ default: m.MythWorldModal })));
const MathPlayground = lazy(() => import('./components/common/MathPlayground').then((m) => ({ default: m.MathPlayground })));
const TaskRunner = lazy(() => import('./components/engines/TaskRunner').then((m) => ({ default: m.TaskRunner })));
const ThinkingLabEngine = lazy(() => import('./components/engines/ThinkingLabEngine').then((m) => ({ default: m.ThinkingLabEngine })));
const ParentPanel = lazy(() => import('./components/parent/ParentPanel').then((m) => ({ default: m.ParentPanel })));
const EnglishIsland = lazy(() => import('./components/englishIsland/EnglishIsland'));

type ViewState =
  | { kind: 'home' }
  | { kind: 'lesson'; lesson: Lesson }
  | { kind: 'lab'; challenge: ThinkingLabTask }
  | { kind: 'playground' }
  | { kind: 'parent' }
  | { kind: 'english' };

interface LessonToastState {
  lessonTitle: string;
  starsEarned: number;
  decorationEmoji: string;
  decorationName: string;
}

function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /MicroMessenger|QQ\//i.test(navigator.userAgent);
}

export const App: React.FC = () => {
  const [progress, setProgress] = useState<AppProgressData>(() => loadProgress());
  const [view, setView] = useState<ViewState>({ kind: 'home' });
  const [selectedIsland, setSelectedIsland] = useState<ModuleId | null>(null);
  const [growthWorldOpen, setGrowthWorldOpen] = useState(false);
  const [mythWorldOpen, setMythWorldOpen] = useState(false);
  const [showParentGate, setShowParentGate] = useState(false);
  const [preplayedLabAudio, setPreplayedLabAudio] = useState<string | null>(null);
  const [showInAppBrowserBanner, setShowInAppBrowserBanner] = useState(isInAppBrowser);
  const [lessonToast, setLessonToast] = useState<LessonToastState | null>(null);
  // 导入 / 重置需要真正覆盖本机存档；其余增量更新一律与最新存档合并，避免多标签页互相覆盖
  const replaceNextSaveRef = useRef(false);
  // 收到其它标签页的 storage 事件后，本次状态更新不再回写一次，避免多余回声
  const skipNextSaveRef = useRef(false);
  // V2.2.7：首次挂载只同步声音开关，跳过无变化的首次 saveProgress
  const didMountRef = useRef(false);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== STORAGE_KEY) return;
      if (event.storageArea && event.storageArea !== window.localStorage) return;
      skipNextSaveRef.current = true;
      setProgress(loadProgress());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    soundEngine.enabled = progress.soundEnabled;
    speechEngine.enabled = progress.speechEnabled;
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    const replace = replaceNextSaveRef.current;
    replaceNextSaveRef.current = false;
    const persisted = saveProgress(progress, replace);
    if (!replace && JSON.stringify(persisted) !== JSON.stringify(progress)) {
      // 若本标签页基于旧内存态写入，保存时已与其它标签页记录合并，立刻回填 React 状态
      skipNextSaveRef.current = true;
      setProgress(persisted);
    }
  }, [progress]);

  // V2.2.7：切换首页 / 课程 / 实验室 / 家长面板后自动回到顶部
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view]);

  useEffect(() => {
    if (view.kind !== 'english') englishAudioManager.stop();
  }, [view.kind]);

  // V2.2.7：通关轻喜报约 3.5 秒自动消失
  useEffect(() => {
    if (!lessonToast) return;
    const timer = window.setTimeout(() => setLessonToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [lessonToast]);

  const updateProgress = (updater: (prev: AppProgressData) => AppProgressData) => {
    setProgress((prev) => {
      const latest = loadStoredProgress();
      const base = latest ? mergeProgressSnapshots(latest, prev) : prev;
      return updater(base);
    });
  };

  const recommendation = useMemo(
    () => getRecommendedLesson(ALL_LESSONS, progress),
    [progress]
  );

  // Use device LOCAL date instead of UTC to accurately track daily play minutes
  const todayMinutes = useMemo(() => {
    const todayLocal = getLocalDateString();
    const secs = progress.lessonHistory
      .filter((h) => {
        const dt = new Date(h.completedAt);
        return Number.isFinite(dt.getTime()) && getLocalDateString(dt) === todayLocal;
      })
      .reduce((acc, h) => acc + h.durationSeconds, 0);
    return Math.round(secs / 60);
  }, [progress.lessonHistory]);

  const handleToggleSound = () => {
    updateProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const handleOpenLab = (challenge: ThinkingLabTask) => {
    setLessonToast(null);
    setSelectedIsland(null);
    setGrowthWorldOpen(false);
    setMythWorldOpen(false);
    const lv = getLabEnglishVoice(challenge.id);
    if (lv && progress.speechEnabled) {
      speechEngine.playEnglish(lv.prompt.audio, lv.prompt.text);
      setPreplayedLabAudio(lv.prompt.audio);
    } else {
      setPreplayedLabAudio(null);
    }
    setView({ kind: 'lab', challenge });
  };

  const handleToggleSpeech = () => {
    // 同步更新语音引擎开关，确保子组件在同一轮渲染的 effect 中立即读到最新状态
    const next = !progress.speechEnabled;
    speechEngine.enabled = next;
    if (!next) speechEngine.stop();
    updateProgress((prev) => ({ ...prev, speechEnabled: next }));
  };

  const handleCompleteLesson = (record: LessonCompletionRecord) => {
    if (view.kind !== 'lesson') return;
    updateProgress((prev) => updateProgressAfterLesson(prev, view.lesson, record));
  };

  const handleSaveLabNote = (note: ThinkingLabNote, awardStars: boolean) => {
    updateProgress((prev) => {
      // 同一项思考实验室只在第一次保存笔记时奖励 +2 星，重进/刷新后不再重复发星
      const alreadyAwarded = prev.labNotes.some((n) => n.challengeId === note.challengeId);
      return {
        ...prev,
        stars: prev.stars + (awardStars && !alreadyAwarded ? 2 : 0),
        lastPlayedDate: getLocalDateString(),
        labNotes: [
          note,
          ...prev.labNotes.filter((n) => n.challengeId !== note.challengeId)
        ].slice(0, 100)
      };
    });
  };

  return (
    <div className="app-shell">
      <Header
        stars={progress.stars}
        decorationsCount={progress.unlockedDecorations.length}
        soundEnabled={progress.soundEnabled}
        speechEnabled={progress.speechEnabled}
        onToggleSound={handleToggleSound}
        onToggleSpeech={handleToggleSpeech}
        onOpenParent={() => {
          if (view.kind === 'parent') return;
          setShowParentGate(true);
        }}
        showHomeButton={view.kind !== 'home' && view.kind !== 'english'}
        showMathStats={view.kind !== 'english'}
        subtitle={view.kind === 'english' ? '英语奇遇岛 · Listen · Look · Play' : undefined}
        onGoHome={() => {
          speechEngine.stop();
          englishAudioManager.stop();
          setLessonToast(null);
          setSelectedIsland(null);
          setGrowthWorldOpen(false);
          setMythWorldOpen(false);
          setView({ kind: 'home' });
        }}
      />

      <UpdateBanner />

      {lessonToast && view.kind === 'lesson' && (
        <div className="lesson-toast" role="status" data-testid="lesson-next-toast">
          <span className="lesson-toast-text">
            🎉 《{lessonToast.lessonTitle}》通关！获得 +{lessonToast.starsEarned} ⭐，解锁装饰：
            <EmojiGlyph emoji={lessonToast.decorationEmoji} /> {lessonToast.decorationName}
          </span>
          <button
            type="button"
            className="lesson-toast-close"
            data-testid="lesson-next-toast-close"
            aria-label="关闭通关提示"
            onClick={() => setLessonToast(null)}
          >
            ✕
          </button>
        </div>
      )}

      {showInAppBrowserBanner && (
        <div className="inapp-browser-banner" data-testid="inapp-browser-banner" role="status">
          <span className="inapp-browser-banner-text">
            💡 当前在微信/QQ 内置浏览器中，建议点右上角「···」用 Safari 或系统浏览器打开，体验更流畅。
          </span>
          <button
            type="button"
            className="inapp-browser-banner-close"
            data-testid="inapp-browser-banner-close"
            aria-label="关闭内置浏览器提示"
            onClick={() => setShowInAppBrowserBanner(false)}
          >
            ✕
          </button>
        </div>
      )}

      {view.kind === 'home' && todayMinutes >= progress.dailyGoalMinutes && (
        <div className="eye-rest-banner" role="status">
          🌿 今天已经快乐探险约 {todayMinutes} 分钟啦！小眼睛可以远眺休息一会儿，明天再来玩哦（想继续玩也完全可以）。
        </div>
      )}

      {view.kind === 'home' && (
        <IslandMap
          modules={MODULES}
          allLessons={ALL_LESSONS}
          labChallenges={THINKING_LAB_CHALLENGES}
          progress={progress}
          recommendation={recommendation}
          onStartLesson={(lesson) => {
            setLessonToast(null);
            setGrowthWorldOpen(false);
            setMythWorldOpen(false);
            setView({ kind: 'lesson', lesson });
          }}
          onSelectIsland={(modId) => {
            setGrowthWorldOpen(false);
            setMythWorldOpen(false);
            setSelectedIsland(modId);
          }}
          onOpenLab={handleOpenLab}
          onOpenGrowthWorld={() => {
            setMythWorldOpen(false);
            setGrowthWorldOpen(true);
          }}
          onOpenPlayground={() => {
            setLessonToast(null);
            setGrowthWorldOpen(false);
            setMythWorldOpen(false);
            setView({ kind: 'playground' });
          }}
          onOpenEnglishIsland={() => {
            speechEngine.stop();
            englishAudioManager.stop();
            setLessonToast(null);
            setGrowthWorldOpen(false);
            setMythWorldOpen(false);
            setSelectedIsland(null);
            setView({ kind: 'english' });
          }}
        />
      )}

      {view.kind === 'english' && (
        <Suspense fallback={<div className="lazy-view-fallback" role="status">Loading English Island…</div>}>
          <EnglishIsland onBack={() => {
            englishAudioManager.stop();
            setView({ kind: 'home' });
          }} />
        </Suspense>
      )}

      {view.kind === 'playground' && (
        <Suspense fallback={<div className="lazy-view-fallback" role="status">Loading math playground…</div>}>
          <MathPlayground onClose={() => setView({ kind: 'home' })} />
        </Suspense>
      )}

      {view.kind === 'lesson' && (
        <Suspense fallback={<div className="lazy-view-fallback" role="status">Loading lesson…</div>}>
          <TaskRunner
          key={view.lesson.id}
          lesson={view.lesson}
          moduleState={getAdaptiveStateForLesson(progress, view.lesson)}
          speechEnabled={progress.speechEnabled}
          nextLesson={getNextLesson(view.lesson.id)}
          onCompleteLesson={handleCompleteLesson}
          onNextLesson={(next, starsEarned) => {
            const prev = view.lesson;
            setLessonToast({
              lessonTitle: prev.title,
              starsEarned,
              decorationEmoji: prev.rewardDecoration.emoji,
              decorationName: prev.rewardDecoration.name
            });
            speechEngine.stop();
            setView({ kind: 'lesson', lesson: next });
          }}
          onExit={() => {
            setLessonToast(null);
            setView({ kind: 'home' });
          }}
        />
        </Suspense>
      )}

      {view.kind === 'lab' && (
        <Suspense fallback={<div className="lazy-view-fallback" role="status">Loading thinking lab…</div>}>
          <ThinkingLabEngine
          key={view.challenge.id}
          challenge={view.challenge}
          speechEnabled={progress.speechEnabled}
          hasExistingNote={progress.labNotes.some((n) => n.challengeId === view.challenge.id)}
          preplayedAudio={preplayedLabAudio}
          onSaveNote={handleSaveLabNote}
          onBack={() => setView({ kind: 'home' })}
        />
        </Suspense>
      )}

      {view.kind === 'parent' && (
        <Suspense fallback={<div className="lazy-view-fallback" role="status">Loading parent panel…</div>}>
          <ParentPanel
          modules={MODULES}
          allLessons={ALL_LESSONS}
          labChallenges={THINKING_LAB_CHALLENGES}
          progress={progress}
          recommendation={recommendation}
          onUpdateDailyMinutes={(mins) =>
            updateProgress((prev) => ({ ...prev, dailyGoalMinutes: mins }))
          }
          onSelectLesson={(lesson) => {
            setLessonToast(null);
            setView({ kind: 'lesson', lesson });
          }}
          onSelectLab={handleOpenLab}
          onImportProgress={(imported) => {
            replaceNextSaveRef.current = true;
            setProgress(imported);
          }}
          onResetProgress={() => {
            replaceNextSaveRef.current = true;
            setProgress(createDefaultProgress());
          }}
          onClose={() => setView({ kind: 'home' })}
        />
        </Suspense>
      )}

      {selectedIsland && (
        <Suspense fallback={<div className="lazy-view-fallback" role="status">Loading lessons…</div>}>
          <LessonListModal
          moduleMeta={getModuleMeta(selectedIsland)}
          lessons={getLessonsByModule(selectedIsland)}
          progress={progress}
          onClose={() => setSelectedIsland(null)}
          onStartLesson={(lesson) => {
            setSelectedIsland(null);
            setLessonToast(null);
            setView({ kind: 'lesson', lesson });
          }}
          onOpenGrowthWorld={() => {
            setSelectedIsland(null);
            setGrowthWorldOpen(true);
          }}
          onOpenMythWorld={() => {
            setSelectedIsland(null);
            setMythWorldOpen(true);
          }}
          onOpenPlayground={() => {
            setSelectedIsland(null);
            setLessonToast(null);
            setView({ kind: 'playground' });
          }}
        />
        </Suspense>
      )}

      {mythWorldOpen && view.kind === 'home' && (
        <Suspense fallback={<div className="lazy-view-fallback" role="status">Loading myth world…</div>}>
          <MythWorldModal
          progress={progress}
          onClose={() => setMythWorldOpen(false)}
          onStartLesson={(lesson) => {
            setMythWorldOpen(false);
            setLessonToast(null);
            setView({ kind: 'lesson', lesson });
          }}
        />
        </Suspense>
      )}

      {growthWorldOpen && view.kind === 'home' && (
        <Suspense fallback={<div className="lazy-view-fallback" role="status">Loading growth world…</div>}>
          <GrowthWorldModal
          progress={progress}
          onClose={() => setGrowthWorldOpen(false)}
          onStartLesson={(lesson) => {
            setGrowthWorldOpen(false);
            setLessonToast(null);
            setView({ kind: 'lesson', lesson });
          }}
          onOpenPlayground={() => {
            setGrowthWorldOpen(false);
            setLessonToast(null);
            setView({ kind: 'playground' });
          }}
        />
        </Suspense>
      )}

      {showParentGate && (
        <ParentGate
          onPass={() => {
            setShowParentGate(false);
            setLessonToast(null);
            setSelectedIsland(null);
            setGrowthWorldOpen(false);
            setMythWorldOpen(false);
            setView({ kind: 'parent' });
          }}
          onCancel={() => setShowParentGate(false)}
        />
      )}

      <footer className="app-footer">
        数学探险岛 · 小小思维家 V2.4.4 英语奇遇岛（12 关 / 72 游戏 / 声音优先 / 跨关复习可选 / 安全求助 / 独立进度 / 统一声线 / 按需联网播放）· 数学选择题图示与读选项 · 双岛独立
      </footer>
    </div>
  );
};

export default App;
