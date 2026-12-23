import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ExpressionLevel,
  Lesson,
  LessonCompletionRecord,
  ModuleAdaptiveState,
  TaskAttemptRecord,
  TransferStatus
} from '../../types/curriculum';
import { buildAdaptiveTaskPlan } from '../../utils/adaptive';
import { getLessonEnglishVoice, getSharedVoice, VoiceLine } from '../../utils/voiceScript';
import { MascotSpeech } from '../common/MascotSpeech';
import { ConfettiBurst } from '../common/ConfettiBurst';
import { RichText } from '../common/RichText';
import { VoiceCaption } from '../common/VoiceCaption';
import { ChoiceEngine } from './ChoiceEngine';
import { QuantityEngine } from './QuantityEngine';
import { SortOrderEngine } from './SortOrderEngine';
import { ShapePuzzleEngine } from './ShapePuzzleEngine';
import { GridPathEngine } from './GridPathEngine';
import { ChaseMazeEngine } from './ChaseMazeEngine';
import { soundEngine } from '../../utils/sound';
import { speechEngine } from '../../utils/speech';
import { getFamilyWorld, getLessonCompanion } from '../../data/familyWorlds';
import { FamilyCharacter } from '../common/FamilyCharacter';

interface TaskRunnerProps {
  lesson: Lesson;
  moduleState: ModuleAdaptiveState;
  speechEnabled: boolean;
  onCompleteLesson: (record: LessonCompletionRecord) => void;
  onExit: () => void;
}

const EXPRESSION_OPTIONS: Array<{ id: ExpressionLevel; label: string; emoji: string }> = [
  { id: 'explained', label: '能用自己的话讲出思路', emoji: '🌟' },
  { id: 'demonstrated', label: '能边指着图/操作边展示', emoji: '🖐️' },
  { id: 'guided', label: '在提示下能慢慢说出来', emoji: '🌱' }
];

export const TaskRunner: React.FC<TaskRunnerProps> = ({
  lesson,
  moduleState,
  speechEnabled,
  onCompleteLesson,
  onExit
}) => {
  // Capture the adaptive plan at lesson start so task order stays stable during the session
  const adaptivePlan = useMemo(
    () => buildAdaptiveTaskPlan(lesson, moduleState),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson.id]
  );
  const activeTasks = adaptivePlan.orderedTasks;
  // V1.3 English Voice Mode：全量 V2.0 课程（60 课 + 12 项思考实验室）使用随应用部署的英文神经语音 MP3
  const lessonVoice = useMemo(() => getLessonEnglishVoice(lesson.id), [lesson.id]);
  const isEnglishVoice = Boolean(lessonVoice);

  const [stage, setStage] = useState<'story' | 'play' | 'reflect' | 'celebrate'>('story');
  const [taskIdx, setTaskIdx] = useState(0);
  const [solved, setSolved] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [speechText, setSpeechText] = useState('慢慢观察，不着急，先说说你的想法吧！');
  const [speechTone, setSpeechTone] = useState<'neutral' | 'hint' | 'success' | 'nudge'>('neutral');
  // 与 speechText 对应的英文音频（English Voice Mode）；为空时 MascotSpeech 走中文语音
  const [speechVoice, setSpeechVoice] = useState<VoiceLine | null>(null);
  const [speechSeq, setSpeechSeq] = useState(0);
  const [showZhHelp, setShowZhHelp] = useState(false);
  // V2.1 3 级渐进式提示：第 2 次答错自动展示本节线索卡片；第 3 次及以上展开「🧱 具象操作小帮手」
  const [showHintCard, setShowHintCard] = useState(false);
  const [taskRecords, setTaskRecords] = useState<TaskAttemptRecord[]>([]);
  const [expressionLevel, setExpressionLevel] = useState<ExpressionLevel | undefined>(undefined);
  const [expressionNote, setExpressionNote] = useState('');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  // 点击事件里已预播放的英文音频路径（供紧随其后的 effect 跳过重复播放；手动重播不受影响）
  const preplayedRef = useRef<string | null>(null);
  // V2.2.2：防止触屏快速连点「领取探险星星」导致同一课重复入账
  const finalizedRef = useRef(false);
  // 盘活 27 条英文短句库：答错 / 里程碑时轮换使用 shared 音频（不打断题干朗读）
  const wrongCountRef = useRef(0);
  const milestoneCountRef = useRef(0);

  useEffect(() => {
    return () => {
      speechEngine.stop();
    };
  }, []);

  const currentTask = activeTasks[taskIdx];
  const taskVoice = lessonVoice?.tasks[currentTask.id] ?? null;
  const familyWorld = getFamilyWorld(lesson.moduleId);
  const companion = getLessonCompanion(lesson.moduleId, lesson.id);
  const companionMood = (() => {
    if (stage === 'celebrate') return 'celebrate' as const;
    if (stage === 'reflect') return 'think' as const;
    if (stage === 'story') return 'idle' as const;
    if (solved || speechTone === 'success') return 'happy' as const;
    if (speechTone === 'nudge') return 'surprised' as const;
    if (speechTone === 'hint') return 'think' as const;
    return 'idle' as const;
  })();
  const progressPct = useMemo(
    () => Math.round(((taskIdx + (solved ? 1 : 0)) / activeTasks.length) * 100),
    [taskIdx, solved, activeTasks.length]
  );

  // 进入新关卡自动朗读题干：V2.0 全部课程播放英文神经语音 MP3（未配置英文的新课程自动回退中文语音）
  useEffect(() => {
    if (stage !== 'play' || !speechEnabled) return;
    const task = activeTasks[taskIdx];
    if (!task) return;
    const line = lessonVoice?.tasks[task.id]?.prompt;
    if (line) {
      if (preplayedRef.current === line.audio) {
        preplayedRef.current = null;
        return;
      }
      speechEngine.playEnglish(line.audio, line.text);
      return;
    }
    speechEngine.speak(`第 ${taskIdx + 1} 关，${task.title}。${task.prompt}`);
  }, [stage, taskIdx, activeTasks, speechEnabled, lessonVoice]);

  // 进入「说说你是怎么想的」环节自动朗读本课反思问题（英文神经语音）
  useEffect(() => {
    if (stage !== 'reflect' || !speechEnabled) return;
    if (lessonVoice) {
      if (preplayedRef.current === lessonVoice.reflect.audio) {
        preplayedRef.current = null;
        return;
      }
      speechEngine.playEnglish(lessonVoice.reflect.audio, lessonVoice.reflect.text);
      return;
    }
    const promptQ =
      lesson.reflectionPrompt || '刚才这几关里，你最喜欢哪一道题？能给爸爸妈妈讲讲你是怎么想出来的吗？';
    speechEngine.speak(promptQ);
  }, [stage, speechEnabled, lesson.reflectionPrompt, lessonVoice]);

  const speakText = (text: string, audioKey?: string) => {
    if (!speechEnabled) {
      setSpeechNotice('请先点右上角「🗣️ 读题关」按钮开启语音读题。');
      return;
    }
    const ok = speechEngine.speak(text, audioKey);
    if (!ok) {
      setSpeechNotice('当前浏览器暂不支持离线语音朗读，可由家长伴读（iPad 请在系统设置中下载中文语音包）。');
    } else {
      setSpeechNotice(null);
    }
  };

  /** English Voice Mode：播放指定英文台词（本地 MP3）并显示英文字幕；rate=0.85 用于「🐢 慢一点」慢速重听 */
  const speakEnglishLine = (line: VoiceLine | null | undefined, playbackRate = 1) => {
    if (!speechEnabled) {
      setSpeechNotice('请先点右上角「🗣️ 读题关」按钮开启语音读题。');
      return;
    }
    if (!line) return;
    setSpeechNotice(null);
    const ok = speechEngine.playEnglish(
      line.audio,
      line.text,
      () => {
        setSpeechNotice('未找到本地英文语音 MP3（可运行 python3 scripts/generate_voice_en.py 生成），孩子可先看图探索或点「🀄 中文帮助」。');
      },
      playbackRate
    );
    if (!ok) setSpeechNotice('英文语音播放失败，请点“听题目”再试一次。');
  };

  /**
   * V2.1 3 级渐进式提示（绝不直接公布答案）：
   * - 第 1 次答错：温和鼓励继续观察（shared 短句 oops_try_again / look_carefully / try_again 轮换），不剧透思路
   * - 第 2 次答错：自动给出本题关键条件线索（展示 hint 文本 + 播放 taskVoice.hint 英文音频）
   * - 第 3 次及以上：展开「🧱 具象操作小帮手」卡片，展示 concreteTip 的具体动手做法
   */
  const handleAttemptWrong = (nudge?: string) => {
    const nextAttempts = attempts + 1;
    wrongCountRef.current += 1;
    setAttempts(nextAttempts);
    setSpeechSeq((s) => s + 1);

    if (nextAttempts === 1) {
      setSpeechTone('nudge');
      setSpeechText(`🌱 ${nudge || '没关系，不着急，再仔细看看图和线索，换一种想法试试看！'}`);
      const rotate = ['oops_try_again', 'look_carefully', 'try_again'];
      const key = rotate[(wrongCountRef.current - 1) % rotate.length];
      setSpeechVoice(lessonVoice ? getSharedVoice(key) ?? getSharedVoice('try_again') : null);
      return;
    }

    setShowHintCard(true);
    setSpeechTone('hint');

    if (nextAttempts === 2) {
      setSpeechText(`💡 小线索来啦：${currentTask.hint}`);
      setSpeechVoice(lessonVoice ? taskVoice?.hint ?? getSharedVoice('look_carefully') : null);
      return;
    }

    // 3 次及以上：具象操作小帮手卡片展开（逻辑题与数感题均生效）
    const concrete = currentTask.concreteTip || '用手指着图，一个一个数一数、摆一摆，把想到的办法说给爸爸妈妈听。';
    setSpeechText(`🧱 没关系，我们用小手来试一试：${concrete}`);
    // V2.1.1：第 4 / 5 次及以上答错也必须保持温和鼓励观察，绝不播放 another_way / well_done 等表扬语
    const rotateDeep = ['keep_going', 'look_carefully', 'try_again'];
    const keyDeep = rotateDeep[(nextAttempts - 3) % rotateDeep.length];
    setSpeechVoice(lessonVoice ? getSharedVoice(keyDeep) ?? taskVoice?.hint ?? null : null);
  };

  const handleMilestone = (msg: string) => {
    milestoneCountRef.current += 1;
    const rotate = ['another_way', 'keep_going', 'well_done'];
    const key = rotate[(milestoneCountRef.current - 1) % rotate.length];
    setSpeechTone('success');
    setSpeechText(msg);
    setSpeechSeq((s) => s + 1);
    setSpeechVoice(lessonVoice ? getSharedVoice(key) ?? getSharedVoice('well_done') : null);
  };

  const handleShowHint = () => {
    soundEngine.playTap();
    setUsedHint(true);
    setShowHintCard(true);
    setSpeechTone('hint');
    setSpeechSeq((s) => s + 1);
    // 只更新气泡文本与英文音频，由 MascotSpeech 自动朗读（避免与自动朗读重复入队）
    setSpeechText(`💡 小提示：${currentTask.hint}`);
    setSpeechVoice(lessonVoice ? taskVoice?.hint ?? null : null);
  };

  const handleTaskSolved = () => {
    setSolved(true);
    setSpeechTone('success');
    setSpeechSeq((s) => s + 1);
    setSpeechText(`✨ ${currentTask.successMessage} ${currentTask.explanation}`);
    setSpeechVoice(lessonVoice ? taskVoice?.success ?? null : null);

    const rec: TaskAttemptRecord = {
      taskId: currentTask.id,
      engine: currentTask.engine,
      attempts: attempts + 1,
      usedHint,
      completedIndependently: !usedHint && attempts === 0,
      isTransfer: Boolean(currentTask.isTransfer),
      timestamp: new Date().toISOString()
    };
    setTaskRecords((prev) => [...prev, rec]);
  };

  const handleNext = () => {
    speechEngine.stop();
    preplayedRef.current = null;
    soundEngine.playPop();
    setSpeechVoice(null);
    setShowZhHelp(false);
    setShowHintCard(false);
    if (taskIdx + 1 < activeTasks.length) {
      // 在点击事件里预播放下一关英文题干（iOS Safari 更稳妥）；下方 effect 会因同一句正在播放而跳过
      const nextTask = activeTasks[taskIdx + 1];
      const nextLine = lessonVoice?.tasks[nextTask.id]?.prompt;
      if (nextLine && speechEnabled) {
        preplayedRef.current = nextLine.audio;
        speechEngine.playEnglish(nextLine.audio, nextLine.text);
      }
      setTaskIdx((i) => i + 1);
      setSolved(false);
      setAttempts(0);
      setUsedHint(false);
      setSpeechNotice(null);
      setSpeechTone('neutral');
      setSpeechText('新挑战来啦！仔细看一看，动手试一试吧！');
    } else {
      if (lessonVoice && speechEnabled) {
        preplayedRef.current = lessonVoice.reflect.audio;
        speechEngine.playEnglish(lessonVoice.reflect.audio, lessonVoice.reflect.text);
      }
      // Transition to warm "说说你怎么想的" reflection step before finalizing stars
      setStage('reflect');
    }
  };

  const finalizeLesson = (chosenLevel: ExpressionLevel, noteText: string) => {
    if (finalizedRef.current) return;
    finalizedRef.current = true;
    speechEngine.stop();
    preplayedRef.current = null;
    setSpeechVoice(null);
    soundEngine.playCelebration();
    const durationSeconds = Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000));
    const independentTasks = taskRecords.filter((r) => r.completedIndependently).length;
    const hintedTasks = taskRecords.filter((r) => r.usedHint).length;
    const multiAttemptTasks = taskRecords.filter((r) => r.attempts > 1).length;

    // Strict 3-state transfer evaluation: never mark passed if lesson had no transfer task!
    const transferRecords = taskRecords.filter((r) => r.isTransfer);
    let transferStatus: TransferStatus = 'not-tested';
    if (transferRecords.length > 0) {
      const allTransferStrong = transferRecords.every((r) => r.attempts <= 2 && !r.usedHint);
      transferStatus = allTransferStrong ? 'passed' : 'needs-practice';
    }

    const completionRecord: LessonCompletionRecord = {
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      moduleId: lesson.moduleId,
      completedAt: new Date().toISOString(),
      durationSeconds,
      starsEarned: activeTasks.length,
      independentTasks,
      hintedTasks,
      multiAttemptTasks,
      transferStatus,
      transferPassed: transferStatus === 'passed',
      expressionLevel: chosenLevel,
      expressionNote: noteText.trim() || undefined,
      totalTasks: activeTasks.length,
      taskRecords
    };
    onCompleteLesson(completionRecord);
    setStage('celebrate');
  };

  if (stage === 'story') {
    return (
      <section
        className={`lesson-card story-card world-theme-${lesson.moduleId}`}
        data-testid={`story-scene-${lesson.moduleId}`}
      >
        <div className="story-mascot story-mascot-character" data-testid="story-companion">
          <FamilyCharacter character={companion} mood="idle" size={96} animated />
        </div>
        <span className="lesson-pill">{lesson.code} · {lesson.subtitle}</span>
        <span className="story-world-chip">{familyWorld.themeName}</span>
        {isEnglishVoice && (
          <div className="en-voice-badge">🎧 English Voice · 英文语音陪伴</div>
        )}
        <h2>{lesson.title}</h2>
        <div className="adaptive-mode-badge">{adaptivePlan.modeLabel}</div>
        <p className="story-text">{lesson.story}</p>
        <div className="speak-row">
          <button
            className="btn-speak"
            onClick={() =>
              lessonVoice ? speakEnglishLine(lessonVoice.story) : speakText(`${lesson.title}。${lesson.story}`)
            }
          >
            🔊 听一听故事
          </button>
          <button className="btn-speak-stop" onClick={() => speechEngine.stop()}>
            ⏹ 停止
          </button>
        </div>
        <VoiceCaption />
        {speechNotice && <p className="speech-notice">{speechNotice}</p>}
        <div className="goal-box">
          <strong>🎯 本次探险发现目标</strong>
          <p>{lesson.learningGoal}</p>
        </div>
        <div className="story-actions">
          <button className="btn-secondary" onClick={() => { speechEngine.stop(); onExit(); }}>
            先回地图
          </button>
          <button
            className="btn-primary btn-large"
            onClick={() => {
              speechEngine.stop();
              soundEngine.playPop();
              startTimeRef.current = Date.now();
              setSpeechNotice(null);
              // 在点击事件里预播放第一关英文题干（iOS Safari 更稳妥）
              const firstTask = activeTasks[0];
              const firstLine = lessonVoice && firstTask ? lessonVoice.tasks[firstTask.id]?.prompt : null;
              if (firstLine && speechEnabled) {
                preplayedRef.current = firstLine.audio;
                speechEngine.playEnglish(firstLine.audio, firstLine.text);
              }
              setStage('play');
            }}
          >
            🚀 出发！共 {activeTasks.length} 个小挑战
          </button>
        </div>
      </section>
    );
  }

  if (stage === 'reflect') {
    const promptQ =
      lesson.reflectionPrompt || '刚才这几关里，你最喜欢哪一道题？能给爸爸妈妈讲讲你是怎么想出来的吗？';
    return (
      <section className={`lesson-card reflect-card world-theme-${lesson.moduleId}`}>
        <div className="story-mascot story-mascot-character" data-testid="reflect-companion">
          <FamilyCharacter character={companion} mood="think" size={88} animated />
        </div>
        <span className="lesson-pill">第 4 步：语言表达与回顾</span>
        {isEnglishVoice && (
          <div className="en-voice-badge">🎧 English Voice · 英文语音陪伴</div>
        )}
        <h2>说说你是怎么想的！</h2>
        <p className="story-text">{promptQ}</p>
        <div className="speak-row">
          <button
            className="btn-speak"
            onClick={() =>
              lessonVoice
                ? speakEnglishLine(lessonVoice.reflect)
                : speakText(`说说你是怎么想的！${promptQ}`)
            }
          >
            🔊 听一听问题
          </button>
        </div>
        <VoiceCaption />
        {speechNotice && <p className="speech-notice">{speechNotice}</p>}

        <div className="reflect-parent-box">
          <strong>👨‍👧 家长观察记录（选填，不打分、不计对错）</strong>
          <div className="expr-chips">
            {EXPRESSION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`expr-chip ${expressionLevel === opt.id ? 'expr-chip-active' : ''}`}
                onClick={() => {
                  soundEngine.playTap();
                  setExpressionLevel(opt.id);
                }}
              >
                {opt.emoji} {opt.label}
              </button>
            ))}
          </div>
          <textarea
            className="reflect-textarea"
            rows={2}
            value={expressionNote}
            onChange={(e) => setExpressionNote(e.target.value)}
            placeholder="记录一句孩子刚才说出的精彩想法（可选）…"
          />
        </div>

        <div className="story-actions">
          <button
            className="btn-secondary"
            onClick={() => finalizeLesson('skipped', '')}
          >
            跳过，直接领星星 →
          </button>
          <button
            className="btn-primary btn-large"
            onClick={() => finalizeLesson(expressionLevel ?? 'skipped', expressionNote)}
          >
            🎉 讲完啦！领取探险星星
          </button>
        </div>
      </section>
    );
  }

  if (stage === 'celebrate') {
    return (
      <section className={`lesson-card celebrate-card world-theme-${lesson.moduleId}`}>
        <ConfettiBurst active />
        <div className="celebrate-icon" data-testid="celebrate-companion">
          <FamilyCharacter character={companion} mood="celebrate" size={104} animated />
        </div>
        <div className="world-story-chip">{familyWorld.themeName} · 通关庆祝</div>
        <h2>太棒了！《{lesson.title}》探险完成！</h2>
        <p className="story-text">你认真观察、积极动手尝试，真是一位闪闪发光的小小思维家！</p>
        <div className="reward-showcase">
          <div className="reward-pill">⭐ 获得 +{activeTasks.length} 颗探险星</div>
          <div className="reward-pill">
            {lesson.rewardDecoration.emoji} 解锁海岛装饰：{lesson.rewardDecoration.name}
          </div>
        </div>
        <button className="btn-primary btn-large" onClick={onExit}>
          🏝️ 回到海岛地图看新装饰
        </button>
      </section>
    );
  }

  const showConcreteScaffold =
    !solved && Boolean(currentTask.concreteTip) && (adaptivePlan.autoConcreteScaffold || attempts >= 3);

  return (
    <section className={`lesson-card play-card world-theme-${lesson.moduleId}`}>
      <ConfettiBurst active={solved} />
      <div className="play-top">
        <div className="play-meta">
          <span className="lesson-pill">{lesson.code} · 第 {taskIdx + 1} / {activeTasks.length} 关</span>
          {isEnglishVoice && <span className="en-voice-pill">🎧 English Voice</span>}
          {currentTask.isTransfer && <span className="transfer-pill">🌟 迁移小挑战</span>}
          {adaptivePlan.autoConcreteScaffold && (
            <span className="scaffold-pill">🧱 具象巩固模式</span>
          )}
        </div>
        <div className="task-progress-bar">
          <i style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div className="task-header-row">
        <h2 className="task-title">{currentTask.title}</h2>
        <div className="task-header-actions">
          {isEnglishVoice && (
            <button
              type="button"
              className={`btn-zh-help ${showZhHelp ? 'zh-help-active' : ''}`}
              onClick={() => setShowZhHelp((v) => !v)}
              aria-expanded={showZhHelp}
            >
              🀄 中文帮助
            </button>
          )}
          <button
            type="button"
            className="btn-speak"
            onClick={() =>
              lessonVoice
                ? speakEnglishLine(taskVoice?.prompt)
                : speakText(`${currentTask.title}。${currentTask.prompt}`, currentTask.id)
            }
            aria-label="朗读题目"
          >
            🔊 听题目
          </button>
          <button
            type="button"
            className="btn-speak btn-slow"
            onClick={() =>
              lessonVoice
                ? speakEnglishLine(taskVoice?.prompt, 0.85)
                : speakText(`${currentTask.title}。${currentTask.prompt}`, currentTask.id)
            }
            aria-label="慢速重听题目"
            title="用 0.85 倍速慢慢再听一遍题目"
          >
            🐢 慢一点
          </button>
        </div>
      </div>
      <p className="task-prompt"><RichText text={currentTask.prompt} /></p>
      {speechNotice && <p className="speech-notice">{speechNotice}</p>}

      {/* 第 2 次答错自动出现的关键条件线索（不直接公布答案） */}
      {!solved && showHintCard && (
        <div className="hint-card" role="status">
          <strong>💡 小提示：</strong>
          <span><RichText text={currentTask.hint} /></span>
        </div>
      )}

      {/* 家长可控的中文辅助入口：默认收起，不逐句附英文翻译；孩子卡住时家长再打开 */}
      {isEnglishVoice && showZhHelp && (
        <div className="zh-help-card">
          <div className="zh-help-head">
            <strong>🀄 中文帮助（家长辅助入口）</strong>
            <span>默认收起 · 英文语音仍会照常播放</span>
          </div>
          <p><strong>题目：</strong><RichText text={currentTask.prompt} /></p>
          <p><strong>提示：</strong>{currentTask.hint}</p>
          <p><strong>讲解：</strong>{currentTask.successMessage} {currentTask.explanation}</p>
          <button
            type="button"
            className="btn-speak"
            onClick={() => {
              if (!speechEnabled) {
                setSpeechNotice('请先点右上角「🗣️ 读题关」按钮开启语音读题。');
                return;
              }
              speechEngine.speak(`${currentTask.prompt}。${currentTask.hint}`);
              setSpeechNotice(null);
            }}
          >
            🔊 用中文读一遍
          </button>
        </div>
      )}

      {showConcreteScaffold && (
        <div className="concrete-scaffold-card">
          <strong>🧱 具象操作小帮手：</strong>
          <span>{currentTask.concreteTip}</span>
        </div>
      )}

      {/* Engine Dispatch */}
      {currentTask.engine === 'choice' && (
        <ChoiceEngine
          key={currentTask.id}
          task={currentTask}
          solved={solved}
          onAttemptWrong={handleAttemptWrong}
          onComplete={handleTaskSolved}
        />
      )}
      {currentTask.engine === 'quantity' && (
        <QuantityEngine
          key={currentTask.id}
          task={currentTask}
          solved={solved}
          onAttemptWrong={handleAttemptWrong}
          onMilestone={handleMilestone}
          onComplete={handleTaskSolved}
        />
      )}
      {currentTask.engine === 'sort-order' && (
        <SortOrderEngine
          key={currentTask.id}
          task={currentTask}
          solved={solved}
          onAttemptWrong={handleAttemptWrong}
          onComplete={handleTaskSolved}
        />
      )}
      {currentTask.engine === 'shape-puzzle' && (
        <ShapePuzzleEngine
          key={currentTask.id}
          task={currentTask}
          solved={solved}
          onAttemptWrong={handleAttemptWrong}
          onComplete={handleTaskSolved}
        />
      )}
      {currentTask.engine === 'grid-path' && (
        <GridPathEngine
          key={currentTask.id}
          task={currentTask}
          solved={solved}
          onAttemptWrong={handleAttemptWrong}
          onMilestone={handleMilestone}
          onComplete={handleTaskSolved}
        />
      )}
      {currentTask.engine === 'chase-maze' && (
        <ChaseMazeEngine
          key={currentTask.id}
          task={currentTask}
          solved={solved}
          onAttemptWrong={handleAttemptWrong}
          onMilestone={handleMilestone}
          onComplete={handleTaskSolved}
          onNext={handleNext}
          onHintUsed={() => setUsedHint(true)}
        />
      )}

      <MascotSpeech
        mascot={lesson.mascot}
        avatar={<FamilyCharacter character={companion} mood={companionMood} size={44} animated />}
        message={speechText}
        tone={speechTone}
        speechEnabled={speechEnabled}
        speechSeq={speechSeq}
        englishVoice={speechVoice}
        onSpeak={() => {
          if (lessonVoice && speechVoice) {
            speakEnglishLine(speechVoice);
          } else {
            speakText(speechText);
          }
        }}
      />
      <VoiceCaption />

      <div className="task-bottom-bar">
        {!solved ? (
          <div className="bottom-btn-row">
            {currentTask.engine !== 'chase-maze' && (
              <button className="btn-hint" onClick={handleShowHint}>
                💡 给我一点提示
              </button>
            )}
            <button
              className="btn-speak"
              onClick={() =>
                lessonVoice ? speakEnglishLine(taskVoice?.hint) : speakText(`小提示：${currentTask.hint}`)
              }
            >
              🔊 听提示
            </button>
          </div>
        ) : (
          <div className="bottom-btn-row">
            <button
              className="btn-speak"
              onClick={() =>
                lessonVoice
                  ? speakEnglishLine(taskVoice?.success)
                  : speakText(`${currentTask.successMessage} ${currentTask.explanation}`)
              }
            >
              🔊 听讲解
            </button>
            <button className="btn-primary btn-large" onClick={handleNext}>
              {taskIdx + 1 < activeTasks.length ? '继续下一关 →' : '💬 说说我的想法 →'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
