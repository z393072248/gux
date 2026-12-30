import React, { useEffect, useRef, useState } from 'react';
import { AppProgressData, CurriculumStage, Lesson, ModuleMeta, ThinkingLabTask } from '../../types/curriculum';
import { LEVEL_LABELS, RecommendationResult } from '../../utils/adaptive';
import { exportProgressJson, parseImportedProgress } from '../../utils/storage';
import {
  AudioCacheProgress,
  getAudioCacheStats,
  isAudioCacheSupported,
  precacheAllEnglishAudio
} from '../../utils/audioCache';
import { getGrowthLessonDisplayCode, isGrowthLesson } from '../../data/growthWorld';
import { MYTH_LESSONS, MYTH_REGIONS } from '../../data/mythWorld';
import { OBSERVED_STRATEGY_LABELS, PLANNED_STRATEGY_LABELS } from '../../utils/strategyLabels';
import { useEnglishSettings } from '../../utils/englishIsland/englishSettings';
import { FamilyCharacterStudio } from './FamilyCharacterStudio';
import { EnglishAudioCachePanel } from './EnglishAudioCachePanel';

interface ParentPanelProps {
  modules: ModuleMeta[];
  allLessons: Lesson[];
  labChallenges: ThinkingLabTask[];
  progress: AppProgressData;
  recommendation: RecommendationResult;
  onUpdateDailyMinutes: (mins: number) => void;
  onSelectLesson: (lesson: Lesson) => void;
  onSelectLab: (challenge: ThinkingLabTask) => void;
  onImportProgress: (data: AppProgressData) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

const STAGE_META: Array<{ id: CurriculumStage; label: string; weeks: number[]; desc: string }> = [
  { id: 1, label: '第 1 阶段 · 启蒙（第 1–4 周）', weeks: [1, 2, 3, 4], desc: '10以内数感、一维规律、双条件逻辑、方向对称与整点' },
  { id: 2, label: '第 2 阶段 · 进阶（第 5–8 周）', weeks: [5, 6, 7, 8], desc: '20以内凑十数位、二维规律、逻辑表格、旋转拼图与立体方块' },
  { id: 3, label: '第 3 阶段 · 跃升（第 9–12 周）', weeks: [9, 10, 11, 12], desc: '百数表未知数、4×4数独、重叠计数、图形分割与周期余数' },
  { id: 4, label: '第 4 阶段 · 成长世界（第 13–20 周）', weeks: [13, 14, 15, 16, 17, 18, 19, 20], desc: '数字王国扩建：11—20 认识、分合、20 以内加减、凑十策略、进退位与生活应用（8 区域 48 关）' }
];

export const ParentPanel: React.FC<ParentPanelProps> = ({
  modules,
  allLessons,
  labChallenges,
  progress,
  recommendation,
  onUpdateDailyMinutes,
  onSelectLesson,
  onSelectLab,
  onImportProgress,
  onResetProgress,
  onClose
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [resetStep, setResetStep] = useState<0 | 1>(0);
  const [activeTab, setActiveTab] = useState<'overview' | 'lessons' | 'history' | 'data'>('overview');
  const [selectedStage, setSelectedStage] = useState<CurriculumStage>(1);
  const [audioStats, setAudioStats] = useState<{ cached: number; total: number } | null>(null);
  const [cachingProgress, setCachingProgress] = useState<AudioCacheProgress | null>(null);
  const [isCachingAudio, setIsCachingAudio] = useState(false);
  const [englishSettings, updateEnglishSettings] = useEnglishSettings();

  useEffect(() => {
    if (activeTab === 'data') {
      void getAudioCacheStats().then((st) => setAudioStats(st));
    }
  }, [activeTab]);

  const totalIndependent = progress.lessonHistory.reduce((acc, h) => acc + h.independentTasks, 0);
  const totalHinted = progress.lessonHistory.reduce((acc, h) => acc + h.hintedTasks, 0);
  const totalMulti = progress.lessonHistory.reduce((acc, h) => acc + h.multiAttemptTasks, 0);
  const totalCompletedTasks = progress.lessonHistory.reduce((acc, h) => acc + h.totalTasks, 0);

  // V2.1 🌱 近期思维观察小结：只做温和的观察描述，不打分、不评级
  const recentHistory = progress.lessonHistory.slice(0, 12);
  const moduleCounts = new Map<string, number>();
  recentHistory.forEach((h) => {
    moduleCounts.set(h.moduleId, (moduleCounts.get(h.moduleId) || 0) + 1);
  });
  const topModuleEntry = [...moduleCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const topModule = topModuleEntry ? modules.find((m) => m.id === topModuleEntry[0]) || null : null;
  const topModuleCount = topModuleEntry ? topModuleEntry[1] : 0;
  const recentTasks = recentHistory.reduce((s, h) => s + h.totalTasks, 0);
  const recentIndependent = recentHistory.reduce((s, h) => s + h.independentTasks, 0);
  const independentPct = recentTasks > 0 ? Math.round((recentIndependent / recentTasks) * 100) : null;
  const recentTransfers = recentHistory.filter((h) => h.transferStatus !== 'not-tested');
  const transferPassed = recentTransfers.filter((h) => h.transferStatus === 'passed').length;
  const transferGrowing = recentTransfers.length - transferPassed;
  const labMethodTotal = progress.labNotes.reduce((s, n) => s + (n.methodsTried || 0), 0);
  const recentExpressions = [
    ...progress.lessonHistory
      .filter((h) => h.expressionNote && h.expressionNote.trim())
      .slice(0, 2)
      .map((h) => ({ text: h.expressionNote!.trim(), from: h.lessonTitle })),
    ...progress.labNotes
      .filter((n) => n.childSummary && n.childSummary.trim())
      .slice(0, 1)
      .map((n) => ({ text: n.childSummary.trim(), from: n.challengeTitle }))
  ].slice(0, 2);
  const hasAnyObservation = progress.lessonHistory.length > 0 || progress.labNotes.length > 0;

  // V2.3.2：建议策略 vs 实际观察策略（严格区分，未观察不推断）
  const strategySummary = (() => {
    const planned = new Map<string, number>();
    const observed = new Map<string, number>();
    let observedTasks = 0;
    let totalTasksWithEngine = 0;
    progress.lessonHistory.forEach((h) => {
      h.taskRecords.forEach((r) => {
        totalTasksWithEngine += 1;
        if (r.plannedStrategy) planned.set(r.plannedStrategy, (planned.get(r.plannedStrategy) || 0) + 1);
        if (r.strategyObserved && r.observedStrategy && r.observedStrategy !== 'unknown') {
          observed.set(r.observedStrategy, (observed.get(r.observedStrategy) || 0) + 1);
          observedTasks += 1;
        }
      });
    });
    return { planned, observed, observedTasks, totalTasksWithEngine };
  })();

  const growthDone = allLessons.filter((l) => isGrowthLesson(l) && progress.growthModuleStates.number.completedLessonIds.includes(l.id)).length;
  const growthTotal = allLessons.filter((l) => isGrowthLesson(l)).length;
  const growthLevel = progress.growthModuleStates.number.level;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseImportedProgress(String(reader.result || ''));
      if (res.ok) {
        onImportProgress(res.data);
        setImportNotice('✅ 学习记录已成功导入并恢复！');
      } else {
        setImportNotice(`⚠️ ${res.error}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePrecacheAudio = async () => {
    if (isCachingAudio) return;
    setIsCachingAudio(true);
    const result = await precacheAllEnglishAudio((p) => {
      setCachingProgress(p);
    });
    setIsCachingAudio(false);
    setAudioStats({ cached: result.cached, total: result.total });
  };

  const stageInfo = STAGE_META.find((s) => s.id === selectedStage) || STAGE_META[0];

  return (
    <section className="parent-panel">
      <div className="parent-head">
        <div>
          <h2>👨‍👧 家长观察与课程面板</h2>
          <p className="muted-text">
            本面板仅用于记录日常游戏观察，不代表专业教育或智力测评。重点关注孩子是否敢于尝试与表达思路。
          </p>
        </div>
        <button className="btn-secondary" onClick={onClose}>← 返回探险地图</button>
      </div>

      <div className="parent-tabs">
        <button className={activeTab === 'overview' ? 'tab-active' : ''} onClick={() => setActiveTab('overview')}>
          📊 模块进度与推荐
        </button>
        <button className={activeTab === 'lessons' ? 'tab-active' : ''} onClick={() => setActiveTab('lessons')}>
          📚 手动选择课程（{allLessons.length}课）
        </button>
        <button className={activeTab === 'history' ? 'tab-active' : ''} onClick={() => setActiveTab('history')}>
          📝 学习与思考记录
        </button>
        <button className={activeTab === 'data' ? 'tab-active' : ''} onClick={() => setActiveTab('data')}>
          💾 语音缓存与数据管理
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="parent-section">
          <div className="recommend-box">
            <div>
              <span className="rec-tag">系统推荐下一节</span>
              <h3>{recommendation.lesson.code} · {recommendation.lesson.title}</h3>
              <p>{recommendation.reason}</p>
            </div>
            <button className="btn-primary" onClick={() => onSelectLesson(recommendation.lesson)}>
              直接开始此课 →
            </button>
          </div>

          <div className="summary-cards">
            <div className="sum-card">
              <strong>{progress.lessonHistory.length}</strong>
              <span>完成课次</span>
            </div>
            <div className="sum-card">
              <strong>{totalIndependent} / {totalCompletedTasks}</strong>
              <span>独立完成题数</span>
            </div>
            <div className="sum-card">
              <strong>{totalHinted}</strong>
              <span>使用提示次数</span>
            </div>
            <div className="sum-card">
              <strong>{totalMulti}</strong>
              <span>多次尝试题数</span>
            </div>
          </div>

          {/* V2.1 🌱 近期思维观察小结（纯观察描述，不打分、不评级） */}
          <div className="observation-card">
            <h3>🌱 近期思维观察小结</h3>
            {!hasAnyObservation ? (
              <p className="observation-empty">
                还没有探索记录。等孩子完成第一节探险课或思考实验室后，这里会慢慢积累一些温和的观察线索。
              </p>
            ) : (
              <ul className="observation-list">
                <li>
                  <span className="observation-emoji">🏝️</span>
                  <span>
                    最近探索最活跃的模块：
                    {topModule
                      ? <><strong>{topModule.emoji} {topModule.name}</strong>（最近 {recentHistory.length} 次探险中有 {topModuleCount} 次来到这里）</>
                      : '最近还没有完成正式课时，可以先去思考实验室自由探索。'}
                  </span>
                </li>
                <li>
                  <span className="observation-emoji">🙌</span>
                  <span>
                    独立完成比例：
                    {independentPct !== null
                      ? `最近 ${recentHistory.length} 次探险中，约 ${independentPct}% 的小挑战是孩子独立完成的（${recentIndependent}/${recentTasks}），其余是在提示或多次尝试中慢慢想出来的。`
                      : '还没有正式课记录，完成课程后这里会记录独立完成的观察。'}
                  </span>
                </li>
                <li>
                  <span className="observation-emoji">🌟</span>
                  <span>
                    迁移任务进展：
                    {recentTransfers.length === 0
                      ? '最近还没有遇到迁移小挑战，后续课程会自然出现。'
                      : `最近遇到 ${recentTransfers.length} 次迁移小挑战，其中 ${transferPassed} 次顺利理解，${transferGrowing} 次正在慢慢巩固。`}
                  </span>
                </li>
                <li>
                  <span className="observation-emoji">🧪</span>
                  <span>
                    思考实验室：共留下 {progress.labNotes.length} 篇观察笔记，累计尝试了 {labMethodTotal} 种方法。
                  </span>
                </li>
                <li>
                  <span className="observation-emoji">💬</span>
                  <span>
                    表达记录摘录：
                    {recentExpressions.length > 0 ? (
                      recentExpressions.map((ex, idx) => (
                        <span key={idx} className="observation-quote">“{ex.text}” —— {ex.from}</span>
                      ))
                    ) : (
                      '还没有留下孩子的原话摘录，可在「思考实验室」笔记里随手记一句。'
                    )}
                  </span>
                </li>
              </ul>
            )}
          </div>

          <h3>六大模块探索进度</h3>
          <div className="module-progress-grid">
            {modules.map((mod) => {
              const state = progress.moduleStates[mod.id];
              // V2.3.4：六大模块卡与首页 IslandMap 保持 12 节经典口径；
              // 成长世界 48 关由下方独立的「🌱 成长世界自适应」行展示。
              const modLessons = allLessons.filter(
                (l) => l.moduleId === mod.id && !isGrowthLesson(l)
              );
              const done = state.completedLessonIds.filter((id) => modLessons.some((l) => l.id === id)).length;
              return (
                <div key={mod.id} className="mod-stat-card">
                  <div className="mod-stat-top">
                    <span>{mod.emoji} <strong>{mod.name}</strong></span>
                    <span className="level-pill">{LEVEL_LABELS[state.level].name}</span>
                  </div>
                  <p className="muted-small">{LEVEL_LABELS[state.level].desc}</p>
                  <div className="island-progress-bar">
                    <i style={{ width: `${modLessons.length ? (done / modLessons.length) * 100 : 0}%`, backgroundColor: mod.accent }} />
                  </div>
                  <div className="mod-stat-meta">
                    <span>已完成 {done}/{modLessons.length} 节</span>
                    <span>{state.needsConsolidation ? '建议多用动手操作巩固' : `迁移题通过 ${state.transferPassedCount} 次`}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="strategy-observe-card" data-testid="strategy-observe-summary">
            <h3>🧠 策略观察（建议 vs 实际）</h3>
            <p className="muted-small">
              「建议策略」是题目设计时想引导的方法；「实际观察到」只记录孩子操作里看得见的证据。
              没看出方法时写“未观察到”，这不代表孩子不会，也不影响星星。
            </p>
            <div className="strategy-observe-cols">
              <div>
                <strong>建议策略（题目设计）</strong>
                <div className="strategy-chip-row">
                  {strategySummary.planned.size === 0 ? (
                    <span className="muted-small">还没有记录</span>
                  ) : (
                    [...strategySummary.planned.entries()].map(([key, count]) => (
                      <span key={key} className="strategy-chip">
                        {PLANNED_STRATEGY_LABELS[key as keyof typeof PLANNED_STRATEGY_LABELS] || key} · {count}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <div>
                <strong>实际观察到</strong>
                <div className="strategy-chip-row">
                  {strategySummary.observed.size === 0 ? (
                    <span className="muted-small">尚未观察到明确的操作方法</span>
                  ) : (
                    [...strategySummary.observed.entries()].map(([key, count]) => (
                      <span key={key} className="strategy-chip strategy-chip-observed">
                        {OBSERVED_STRATEGY_LABELS[key as keyof typeof OBSERVED_STRATEGY_LABELS] || key} · {count}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
            <p className="muted-small">
              已有操作证据 {strategySummary.observedTasks} / {strategySummary.totalTasksWithEngine} 题；
              其余题目按“未知”记录，绝不根据答对反推方法。
            </p>
            <p className="muted-small" data-testid="growth-adaptive-line">
              🌱 成长世界自适应：已完成 {growthDone}/{growthTotal} 关，独立等级 {LEVEL_LABELS[growthLevel].name}（与经典 72 课分开计算）。
            </p>
          </div>
        </div>
      )}

      {activeTab === 'lessons' && (
        <div className="parent-section">
          <h3>全四阶段完整课程（共 {allLessons.length} 节正式课 · 含 48 节 20 以内成长世界）</h3>
          <div className="stage-filter-tabs">
            {STAGE_META.map((st) => (
              <button
                key={st.id}
                type="button"
                className={`stage-tab ${selectedStage === st.id ? 'stage-tab-active' : ''}`}
                onClick={() => setSelectedStage(st.id)}
              >
                {st.label}
              </button>
            ))}
          </div>
          <p className="muted-small" style={{ marginBottom: 14 }}>{stageInfo.desc}</p>

          {stageInfo.weeks.map((wk) => {
            const wkLessons = allLessons
              .filter((l) => l.week === wk)
              .sort((a, b) => a.order - b.order);
            if (wkLessons.length === 0) return null;
            return (
              <div key={wk} className="week-group">
                <h4>第 {wk} 周课程</h4>
                <div className="manual-lesson-grid">
                  {wkLessons.map((lesson) => {
                    // V2.3.4：成长世界 NG 课必须读 growthModuleStates，旧档缺失时再回退经典线
                    const lessonState = isGrowthLesson(lesson)
                      ? progress.growthModuleStates?.[lesson.moduleId] ?? progress.moduleStates[lesson.moduleId]
                      : progress.moduleStates[lesson.moduleId];
                    const done = lessonState?.completedLessonIds.includes(lesson.id) ?? false;
                    return (
                      <button
                        key={lesson.id}
                        className={`manual-lesson-btn ${done ? 'is-done' : ''}`}
                        onClick={() => onSelectLesson(lesson)}
                      >
                        <span><strong>{isGrowthLesson(lesson) ? getGrowthLessonDisplayCode(lesson) : lesson.code}</strong> {lesson.title}</span>
                        <small>{done ? '⭐ 已完成（可重玩）' : `${lesson.tasks.length} 关 · ${lesson.subtitle}`}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="week-group" data-testid="parent-myth-lessons">
            <h3>🌍 世界神话探索课（5 大文化区 · 共 {MYTH_LESSONS.length} 节探索课）</h3>
            <p className="muted-small" style={{ marginBottom: 10 }}>
              借希腊、北欧、埃及、日本与世界传说海域的神话生物练习分类、规律、方向与推理（中文读题 + 英文鼓励句）。
            </p>
            <div className="manual-lesson-grid">
              {MYTH_LESSONS.map((lesson) => {
                const regionMeta = MYTH_REGIONS.find((r) => r.id === lesson.mythRegionId);
                const done = progress.moduleStates.shanhai.completedLessonIds.includes(lesson.id);
                return (
                  <button
                    key={lesson.id}
                    className={`manual-lesson-btn ${done ? 'is-done' : ''}`}
                    onClick={() => onSelectLesson(lesson)}
                  >
                    <span>
                      <strong>{lesson.code}</strong> {lesson.title}
                    </span>
                    <small>
                      {done
                        ? `⭐ 已完成（可重玩）· ${regionMeta?.name ?? '世界神话'}`
                        : `${lesson.tasks.length} 关 · ${regionMeta?.name ?? lesson.subtitle}`}
                    </small>
                  </button>
                );
              })}
            </div>
          </div>

          <h3>🧪 思考实验室（共 {labChallenges.length} 项开放挑战，每周建议 1–2 次）</h3>
          <div className="manual-lesson-grid">
            {labChallenges.map((ch) => (
              <button key={ch.id} className="manual-lesson-btn" onClick={() => onSelectLab(ch)}>
                <span><strong>{ch.id}</strong> {ch.title}</span>
                <small>开放式探索 · 无唯一标准答案</small>
              </button>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="parent-section">
          <h3>最近课程完成情况</h3>
          {progress.lessonHistory.length === 0 ? (
            <p className="muted-text">还没有课程记录，完成一节探险课后这里会自动记录孩子独立完成、使用提示和尝试次数。</p>
          ) : (
            <div className="history-list">
              {progress.lessonHistory.slice(0, 25).map((h, idx) => (
                <div key={idx} className="history-card">
                  <div className="history-top">
                    <strong>{h.lessonId} · {h.lessonTitle}</strong>
                    <span>{new Date(h.completedAt).toLocaleString('zh-CN')}</span>
                  </div>
                  <div className="history-metrics">
                    <span>独立完成：{h.independentTasks}/{h.totalTasks}</span>
                    <span>使用提示：{h.hintedTasks} 次</span>
                    <span>多次尝试：{h.multiAttemptTasks} 题</span>
                    <span>迁移题：{h.transferStatus === 'passed' ? '✅ 顺利理解' : h.transferStatus === 'needs-practice' ? '🌱 持续巩固中' : '— 本课未测迁移'}</span>
                    {h.expressionLevel && h.expressionLevel !== 'skipped' && (
                      <span>表达：{h.expressionLevel === 'explained' ? '🌟 能讲出思路' : h.expressionLevel === 'demonstrated' ? '🖐️ 能边操作边展示' : '🌱 引导下表达'}</span>
                    )}
                    <span>用时：{Math.max(1, Math.round(h.durationSeconds / 60))} 分钟</span>
                    {h.strategiesUsed && h.strategiesUsed.length > 0 && (
                      <span>
                        建议策略（题目设计）：{h.strategiesUsed.map((s) => PLANNED_STRATEGY_LABELS[s] || s).join(' / ')}
                      </span>
                    )}
                    <span data-testid="observed-strategy-line">
                      实际观察到：
                      {h.observedStrategies && h.observedStrategies.length > 0
                        ? h.observedStrategies.map((s) => OBSERVED_STRATEGY_LABELS[s] || s).join(' / ')
                        : '未观察到（操作证据不足，不代表孩子不会）'}
                    </span>
                  </div>
                  {h.expressionNote && <p className="muted-small" style={{ marginTop: 6 }}>💬 孩子思路记录：{h.expressionNote}</p>}
                </div>
              ))}
            </div>
          )}

          <h3>🧪 思考实验室观察笔记</h3>
          {progress.labNotes.length === 0 ? (
            <p className="muted-text">还没有思考实验室笔记。玩开放挑战时，家长可以记录孩子说出的想法。</p>
          ) : (
            <div className="history-list">
              {progress.labNotes.map((note) => (
                <div key={note.id} className="history-card">
                  <div className="history-top">
                    <strong>{note.challengeTitle}</strong>
                    <span>尝试了 {note.methodsTried} 种方法 · {new Date(note.createdAt).toLocaleDateString('zh-CN')}</span>
                  </div>
                  {note.childSummary && <p><strong>探索记录：</strong>{note.childSummary}</p>}
                  {note.expressionLevel && note.expressionLevel !== 'skipped' && (
                    <p><strong>表达情况：</strong>{note.expressionLevel === 'explained' ? '🌟 能说出规律/思路' : note.expressionLevel === 'demonstrated' ? '🖐️ 能边操作边展示' : '🌱 还需要引导'}</p>
                  )}
                  {note.parentNote && <p><strong>家长观察：</strong>{note.parentNote}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'data' && (
        <div className="parent-section">
          <div className="setting-card">
            <h3>⏰ 每日建议探险时长</h3>
            <p className="muted-text">仅作为温和的护眼提醒，不会出现倒计时惩罚或强制打断。</p>
            <div className="duration-pills">
              {[10, 15, 20].map((m) => (
                <button
                  key={m}
                  className={progress.dailyGoalMinutes === m ? 'btn-primary' : 'btn-secondary'}
                  onClick={() => onUpdateDailyMinutes(m)}
                >
                  每天约 {m} 分钟
                </button>
              ))}
            </div>
          </div>

          <FamilyCharacterStudio />

          <div className="setting-card" data-testid="english-caption-setting">
            <h3>👀 英语岛字幕辅助</h3>
            <p className="muted-text">
              默认关闭：Listen &amp; Find 先只听声音，作答后才显示本轮英文字幕。开启后可在作答前看到英文句子，
              方便需要视觉辅助的孩子；不提供默认中文逐句翻译，也不影响答案判定。设置会保存在本机。
            </p>
            <div className="data-actions">
              <button
                type="button"
                className={englishSettings.captionMode ? 'btn-primary' : 'btn-secondary'}
                onClick={() => updateEnglishSettings({ captionMode: !englishSettings.captionMode })}
                data-testid="english-caption-toggle"
              >
                {englishSettings.captionMode ? '字幕辅助：已开启' : '字幕辅助：已关闭'}
              </button>
              <span className="muted-small" data-testid="english-caption-state">
                {englishSettings.captionMode ? '作答前显示英文字幕' : '声音优先，作答后显示字幕'}
              </span>
            </div>
          </div>

          <EnglishAudioCachePanel />

          <div className="setting-card">
            <h3>🎧 英文语音陪伴与离线缓存（V2.4.4 数学选择题无障碍 + V2.4.3 英语岛 12 关）</h3>
            <p className="muted-text">
              原有六座主题岛（72 节正式课 + 12 项思考实验室）均已配备小甜豆 Ana 英文神经语音，帮助孩子在游戏画面和操作中自然建立英文声音与思维的链接。V2.1 新增「🐢 慢一点」0.85 倍速重听按钮（不改动原 MP3 文件）；答题页右上角保留家长可控的「🀄 中文帮助」（默认收起），孩子卡住时可随时展开并用中文朗读。V2.2 新增智慧生活岛「猫和老鼠欢乐世界」TJ01–TJ06 六节原创关卡；V2.2.1 新增万国山海经 SH01–SH06 六节原创关卡与六世界原创角色/主题场景（原创 SVG 角色，无第三方版权素材）。V2.2.2 进一步修复多标签页学习记录并发覆盖、拖拽监听性能与线上按需音频缓存问题；V2.2.3 新增微信/QQ 内置浏览器引导，并修复 iPad Safari 缓存音频重播与思考实验室重复笔记问题；V2.2.4 精简收口：完成大关卡后移除「说说想法」环节，直接结算星星/装饰并前往下一关；V2.2.5 修复课程弹窗标题图标在部分 Windows 设备上显示为方框的问题，统一改为原创角色 SVG；V2.2.6 全局扫描并替换 Emoji 13+ 缺字风险符号（石头、羽毛、金币、罐子、荷花、木柴、镜子等），统一改用内置原创 SVG 图标；V2.2.7 补齐思考实验室迷宫石头与提示卡片兜底，新增果汁盒图标与海图纯 SVG 装饰渲染，修复 Safari Range 切片异常兜底并打磨直达下一关的回顶与轻喜报衔接；V2.3.0 在数字王国下新增「20 以内计算成长世界」8 大区域 48 关与自由数学游乐场，新增凑十搬运、数轴跳跃、密码锁三种交互引擎，保留原有 72 节课与全部学习记录，新增课程采用中文读题 + 既有 shared 英文鼓励语音；V2.3.1 精修：凑十/退位减选答案前不再剧透得数、游乐场「考考我」藏起实物与算式、密码锁补齐题干图示、经典线与成长线不再串跳、成长课「听题目/慢一点」不再触发 404 并支持 0.72 倍速中文慢读、数轴反向跳改用温和提示。V2.3.2 评审整改：学习记录把「建议策略」与「实际观察到的策略」分开记录（凑十 / 平十 / 破十 / 混合拆分 / 未知，绝不因答对反推方法）；经典线与成长世界各自独立的自适应状态，推荐不再越级；家长面板新增「家庭角色工作室」，可本地导入家庭照片并设置五种表情，素材只存本机 IndexedDB、不进公开构建；万国山海经新增希腊 / 北欧 / 埃及 / 日本 / 世界传说海域 5 区域 10 节世界神话探索课；自由数学游乐场新增自创加减题、角色出题与分合表。V2.3.3 评审收口：首页与成长世界统一读取成长线完成记录；凑十 / 平十 / 破十 / 混合拆分按孩子真实拿取顺序识别，撤回后回到未知；自由游乐场拦住空答案并限制加减数字范围；L1/L2/L3 实物 / 图形 / 算式支架真正显示在题目上方；旧档按学习历史回放重建双线自适应，多标签合并不再取连续次数最大值；家庭角色包导入严格校验并显示失败原因；万国山海经 10 节神话课各自绑定专属原创角色（半人马、狮鹫、世界树松鼠、八足马、狮身人面像、圣甲虫、九尾狐、河童、尼斯湖水怪、美人鱼）。V2.3.4 评审整改：补全首页、家长面板模块卡与手动选课三处成长进度读取；成长线与经典线自适应状态按各自历史回放合并，避免跨线串级；L1/L2/L3 支架按具象、图形、算式分层显示，L3 默认收起图示；角色减法题按不退位、个位拿完、退位平十给出不同提示；山海经顶部角色区限制 4 位并自适应换行；神话装饰并入收藏馆；神话课使用专属语音标记；凑十策略在未完成或撤回时回到未知；山海经角色库补齐鲲鹏、当康、毕方。V2.3.5 全量白盒走读精修：修复 NG03-T4 与 NG05-T5 固定数字积木漏配导致题板显示为空问号格的问题；补齐排序引擎、选择题文字与吉祥物头像的缺字 Emoji 原创 SVG 兜底；修正自由游乐场角色出题跳过时的答对计数与自创减法题提示语；家长面板手动选课新增 10 节世界神话探索课直达入口，并补全神话课后的巩固推荐与弹窗清理；猫和老鼠拖拽虚影保持家庭角色头像一致。V2.4 新增完全独立的「英语奇遇岛」：EN01 六种听说小游戏、独立进度存档、统一 Ana 声线与独立按需音频缓存，不改变六座数学岛的课程、星星、装饰和已有学习记录。V2.4.1 将英语岛扩展为 12 关 × 6 游戏共 72 个听说小游戏；全部沿用同一套六种机制、统一声线和按需联网播放，仍使用独立存档与独立缓存，数学岛数据完全不动。V2.4.2 评审整改：Listen &amp; Find 默认先听声音、作答后才显示英文字幕（家长可开启字幕辅助）；短语接触记录区分真实听到/选择/使用，并增加跨关复现；EN12 补成走散求助安全小剧场；Build the Talk 每次重新开始随机排序；英语音频缓存可在家长面板按关/全部清理；EN06 咖啡馆场景专属点单原型；英语岛与数学重组件按需加载。V2.4.3 评审整改：跨关复习彩蛋改为核心 3 题完成即通关、复习可做可跳过，旧表达自然融进新场景对话（Hello! What would you like? 等）；EN12 走散求助改为穿制服的 👮 Police Officer 自报身份、请孩子原地等待、由警察联系妈妈，移除“Take my hand. / Let's find her together. / Is this your mum?”等不严谨桥段；校验统一为 validate / validate:source / validate:full 一个入口。V2.4.4 数学选择题无障碍整改：为 7 道 P0 必改 + 10 道 P1 建议改 + 1 道伪图逻辑题补充选项视觉锚点（色块 / 动物图标 / 小钟面 / 小棒捆 / 组合图标），选择题新增「🔊 读选项」中文朗读；数学 130 课 / 529 任务 / 正确答案 / 972 条数学 MP3 与英语岛均不变。
            </p>
            <p className="muted-small">
              音频采用独立持久化缓存桶（升级应用版本不重复下载）。孩子玩过的关卡会自动缓存；如需在飞机或完全无网环境下畅玩全部课程，可在连网时点击下方按钮一键离线缓存。
            </p>
            <div className="data-actions">
              <button
                className="btn-primary"
                disabled={isCachingAudio || !isAudioCacheSupported()}
                onClick={handlePrecacheAudio}
              >
                {isCachingAudio
                  ? '⏳ 正在缓存英文语音…'
                  : '📥 一键离线缓存全部英文语音'}
              </button>
              {audioStats && (
                <span className="muted-small">
                  当前已离线缓存：{audioStats.cached} / {audioStats.total} 条
                </span>
              )}
            </div>
            {cachingProgress && (
              <div className="audio-cache-progress">
                <div className="island-progress-bar">
                  <i
                    style={{
                      width: `${cachingProgress.total ? Math.round(((cachingProgress.cached + cachingProgress.failed) / cachingProgress.total) * 100) : 0}%`,
                      backgroundColor: '#53b584'
                    }}
                  />
                </div>
                <small className="muted-small">
                  {cachingProgress.done
                    ? cachingProgress.failed === 0
                      ? `✅ 全部 ${cachingProgress.cached} 条英文语音已离线就绪！`
                      : `已完成：成功缓存 ${cachingProgress.cached} 条，未找到/跳过 ${cachingProgress.failed} 条（若尚未运行 generate_voice_en.py 生成 MP3 属正常现象）。`
                    : `正在缓存 ${cachingProgress.cached + cachingProgress.failed} / ${cachingProgress.total}…`}
                </small>
              </div>
            )}
          </div>

          <div className="setting-card">
            <h3>💾 学习数据备份与恢复 (JSON)</h3>
            <p className="muted-text">所有记录仅保存在当前浏览器本地。更换平板或清理缓存前，可先导出 JSON 备份。</p>
            <div className="data-actions">
              <button className="btn-primary" onClick={() => exportProgressJson(progress)}>
                📤 导出 JSON 学习记录
              </button>
              <button className="btn-secondary" onClick={() => fileInputRef.current?.click()}>
                📥 导入历史 JSON 记录
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden-input"
                onChange={handleFileChange}
              />
            </div>
            {importNotice && <p className="import-notice">{importNotice}</p>}
          </div>

          <div className="setting-card danger-soft">
            <h3>🗑️ 清空本机学习记录</h3>
            <p className="muted-text">清空后无法自动恢复，建议先导出备份。</p>
            {resetStep === 0 ? (
              <button className="btn-secondary" onClick={() => setResetStep(1)}>
                我要清空学习记录…
              </button>
            ) : (
              <div className="confirm-reset-row">
                <span>请再次确认：确定要清空所有星星、徽章和历史记录吗？</span>
                <button
                  className="btn-danger-soft"
                  onClick={() => {
                    onResetProgress();
                    setResetStep(0);
                  }}
                >
                  确认清空
                </button>
                <button className="btn-secondary" onClick={() => setResetStep(0)}>
                  取消
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
