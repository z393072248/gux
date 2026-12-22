import React, { useEffect, useMemo, useState } from 'react';
import {
  ALL_LESSONS,
  MODULES,
  THINKING_LAB_CHALLENGES,
  getLessonsByModule,
  getModuleMeta
} from './data/curriculumIndex';
import {
  AppProgressData,
  Lesson,
  LessonCompletionRecord,
  ModuleId,
  ThinkingLabNote,
  ThinkingLabTask
} from './types/curriculum';
import { createDefaultProgress, getLocalDateString, loadProgress, saveProgress } from './utils/storage';
import { getRecommendedLesson, updateProgressAfterLesson } from './utils/adaptive';
import { soundEngine } from './utils/sound';
import { speechEngine } from './utils/speech';
import { getLabEnglishVoice } from './utils/voiceScript';
import { Header } from './components/common/Header';
import { UpdateBanner } from './components/common/UpdateBanner';
import { IslandMap } from './components/home/IslandMap';
import { LessonListModal } from './components/home/LessonListModal';
import { TaskRunner } from './components/engines/TaskRunner';
import { ThinkingLabEngine } from './components/engines/ThinkingLabEngine';
import { ParentGate } from './components/parent/ParentGate';
import { ParentPanel } from './components/parent/ParentPanel';

type ViewState =
  | { kind: 'home' }
  | { kind: 'lesson'; lesson: Lesson }
  | { kind: 'lab'; challenge: ThinkingLabTask }
  | { kind: 'parent' };

export const App: React.FC = () => {
  const [progress, setProgress] = useState<AppProgressData>(() => loadProgress());
  const [view, setView] = useState<ViewState>({ kind: 'home' });
  const [selectedIsland, setSelectedIsland] = useState<ModuleId | null>(null);
  const [showParentGate, setShowParentGate] = useState(false);
  const [preplayedLabAudio, setPreplayedLabAudio] = useState<string | null>(null);

  useEffect(() => {
    soundEngine.enabled = progress.soundEnabled;
    speechEngine.enabled = progress.speechEnabled;
    saveProgress(progress);
  }, [progress]);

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
    setProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const handleOpenLab = (challenge: ThinkingLabTask) => {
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
    setProgress((prev) => ({ ...prev, speechEnabled: next }));
  };

  const handleCompleteLesson = (record: LessonCompletionRecord) => {
    if (view.kind !== 'lesson') return;
    setProgress((prev) => updateProgressAfterLesson(prev, view.lesson, record));
  };

  const handleSaveLabNote = (note: ThinkingLabNote, awardStars: boolean) => {
    setProgress((prev) => {
      // 同一项思考实验室只在第一次保存笔记时奖励 +2 星，重进/刷新后不再重复发星
      const alreadyAwarded = prev.labNotes.some((n) => n.challengeId === note.challengeId);
      return {
        ...prev,
        stars: prev.stars + (awardStars && !alreadyAwarded ? 2 : 0),
        lastPlayedDate: getLocalDateString(),
        labNotes: [
          note,
          ...prev.labNotes.filter((n) => !(n.challengeId === note.challengeId && !awardStars))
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
        showHomeButton={view.kind !== 'home'}
        onGoHome={() => {
          speechEngine.stop();
          setView({ kind: 'home' });
        }}
      />

      <UpdateBanner />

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
          onStartLesson={(lesson) => setView({ kind: 'lesson', lesson })}
          onSelectIsland={(modId) => setSelectedIsland(modId)}
          onOpenLab={handleOpenLab}
        />
      )}

      {view.kind === 'lesson' && (
        <TaskRunner
          key={view.lesson.id}
          lesson={view.lesson}
          moduleState={progress.moduleStates[view.lesson.moduleId]}
          speechEnabled={progress.speechEnabled}
          onCompleteLesson={handleCompleteLesson}
          onExit={() => setView({ kind: 'home' })}
        />
      )}

      {view.kind === 'lab' && (
        <ThinkingLabEngine
          key={view.challenge.id}
          challenge={view.challenge}
          speechEnabled={progress.speechEnabled}
          hasExistingNote={progress.labNotes.some((n) => n.challengeId === view.challenge.id)}
          preplayedAudio={preplayedLabAudio}
          onSaveNote={handleSaveLabNote}
          onBack={() => setView({ kind: 'home' })}
        />
      )}

      {view.kind === 'parent' && (
        <ParentPanel
          modules={MODULES}
          allLessons={ALL_LESSONS}
          labChallenges={THINKING_LAB_CHALLENGES}
          progress={progress}
          recommendation={recommendation}
          onUpdateDailyMinutes={(mins) =>
            setProgress((prev) => ({ ...prev, dailyGoalMinutes: mins }))
          }
          onSelectLesson={(lesson) => setView({ kind: 'lesson', lesson })}
          onSelectLab={handleOpenLab}
          onImportProgress={(imported) => setProgress(imported)}
          onResetProgress={() => setProgress(createDefaultProgress())}
          onClose={() => setView({ kind: 'home' })}
        />
      )}

      {selectedIsland && (
        <LessonListModal
          moduleMeta={getModuleMeta(selectedIsland)}
          lessons={getLessonsByModule(selectedIsland)}
          progress={progress}
          onClose={() => setSelectedIsland(null)}
          onStartLesson={(lesson) => {
            setSelectedIsland(null);
            setView({ kind: 'lesson', lesson });
          }}
        />
      )}

      {showParentGate && (
        <ParentGate
          onPass={() => {
            setShowParentGate(false);
            setView({ kind: 'parent' });
          }}
          onCancel={() => setShowParentGate(false)}
        />
      )}

      <footer className="app-footer">
        数学探险岛 · 小小思维家 V2.1.1 完整版（English Voice Mode）· 支持离线 PWA · 数据仅保存在本机
      </footer>
    </div>
  );
};

export default App;
