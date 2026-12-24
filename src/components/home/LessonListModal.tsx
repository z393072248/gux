import React, { useState } from 'react';
import { AppProgressData, CurriculumStage, Lesson, ModuleMeta } from '../../types/curriculum';
import { LEVEL_LABELS } from '../../utils/adaptive';
import { soundEngine } from '../../utils/sound';
import { WorldStage } from '../common/WorldStage';
import { FamilyCharacter } from '../common/FamilyCharacter';
import { getWorldLeadCharacter } from '../../data/familyWorlds';
import { isGrowthLesson } from '../../data/growthWorld';
import { EmojiGlyph } from '../common/EmojiGlyph';

interface LessonListModalProps {
  moduleMeta: ModuleMeta;
  lessons: Lesson[];
  progress: AppProgressData;
  onClose: () => void;
  onStartLesson: (lesson: Lesson) => void;
  /** V2.3 数字王国：打开 20 以内计算成长世界弹窗 */
  onOpenGrowthWorld?: () => void;
  onOpenPlayground?: () => void;
  /** V2.3.2 万国山海经：打开世界神话探索地图（仅 shanhai 岛显示） */
  onOpenMythWorld?: () => void;
}

function getLessonStage(l: Lesson): CurriculumStage {
  if (l.stage) return l.stage;
  if (l.week <= 4) return 1;
  if (l.week <= 8) return 2;
  return 3;
}

const STAGE_TABS: Array<{ id: 0 | CurriculumStage; label: string }> = [
  { id: 0, label: '全部课程' },
  { id: 1, label: '第1阶段·启蒙' },
  { id: 2, label: '第2阶段·进阶' },
  { id: 3, label: '第3阶段·跃升' }
];

export const LessonListModal: React.FC<LessonListModalProps> = ({
  moduleMeta,
  lessons,
  progress,
  onClose,
  onStartLesson,
  onOpenGrowthWorld,
  onOpenPlayground,
  onOpenMythWorld
}) => {
  const modState = progress.moduleStates[moduleMeta.id];
  const completedSet = new Set(modState.completedLessonIds);
  // V2.3.4：成长世界 48 关的完成记录在 growthModuleStates，不能再用经典线集合统计
  const growthCompletedSet = new Set(
    progress.growthModuleStates?.[moduleMeta.id]?.completedLessonIds ?? []
  );
  const regularLessons = lessons.filter((l) => !isGrowthLesson(l));
  const growthLessons = lessons.filter((l) => isGrowthLesson(l));
  const completedCount = regularLessons.filter((l) => completedSet.has(l.id)).length;
  const growthDone = growthLessons.filter((l) => growthCompletedSet.has(l.id)).length;
  const leadCharacter = getWorldLeadCharacter(moduleMeta.id);
  const [stageFilter, setStageFilter] = useState<0 | CurriculumStage>(0);

  const visibleLessons =
    stageFilter === 0 ? regularLessons : regularLessons.filter((l) => getLessonStage(l) === stageFilter);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-emoji" aria-hidden="true">
              <FamilyCharacter character={leadCharacter} size={48} animated={false} />
            </span>
            <div>
              <h2>{moduleMeta.name}</h2>
              <p>{moduleMeta.tagline} · 当前阶段：{LEVEL_LABELS[modState.level].name}</p>
            </div>
          </div>
          <button className="btn-icon-pill" onClick={onClose}>✕ 关闭</button>
        </div>

        <WorldStage
          moduleMeta={moduleMeta}
          completedCount={completedCount}
          totalCount={regularLessons.length}
        />

        {growthLessons.length > 0 && onOpenGrowthWorld && (
          <div className="growth-world-banner" data-testid="growth-world-banner">
            <div className="growth-world-banner-head">
              <span className="growth-world-banner-icon" aria-hidden="true">
                <EmojiGlyph emoji="🌱" />
              </span>
              <div>
                <strong>20 以内计算成长世界 · 数字王国扩建</strong>
                <p>8 大主题区域 · {growthLessons.length} 关 · 已完成 {growthDone} / {growthLessons.length} 关</p>
              </div>
            </div>
            <div className="growth-world-banner-actions">
              <button
                type="button"
                className="btn-primary growth-world-banner-btn"
                data-testid="open-growth-world-btn"
                onClick={() => {
                  soundEngine.playPop();
                  onOpenGrowthWorld();
                }}
              >
                🌱 进入成长世界 →
              </button>
              {onOpenPlayground && (
                <button
                  type="button"
                  className="btn-secondary"
                  data-testid="modal-playground-btn"
                  onClick={() => {
                    soundEngine.playTap();
                    onOpenPlayground();
                  }}
                >
                  🎨 自由数学游乐场
                </button>
              )}
            </div>
          </div>
        )}

        {moduleMeta.id === 'shanhai' && onOpenMythWorld && (
          <div className="myth-world-banner" data-testid="myth-world-banner">
            <div className="myth-world-banner-head">
              <span className="myth-world-banner-icon" aria-hidden="true">
                <EmojiGlyph emoji="🌍" />
              </span>
              <div>
                <strong>世界神话生物探索地图 · 万国山海经扩建</strong>
                <p>希腊 / 北欧 / 埃及 / 日本 / 世界传说海域 · 5 区域 × 2 节 · 保留 SH01–SH06 原样</p>
              </div>
            </div>
            <button
              type="button"
              className="btn-primary"
              data-testid="open-myth-world-btn"
              onClick={() => {
                soundEngine.playPop();
                onOpenMythWorld();
              }}
            >
              🌍 进入世界神话探索 →
            </button>
          </div>
        )}

        <div className="stage-filter-tabs">
          {STAGE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`stage-tab ${stageFilter === tab.id ? 'stage-tab-active' : ''}`}
              onClick={() => {
                soundEngine.playTap();
                setStageFilter(tab.id);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="lesson-path-list">
          {visibleLessons.length === 0 && (
            <div className="lesson-empty-state">
              <div className="lesson-empty-icon" aria-hidden="true">{moduleMeta.emoji}</div>
              <strong>{regularLessons.length === 0 ? '新世界正在筹备中' : '这个阶段暂时没有课程'}</strong>
              <p>
                {regularLessons.length === 0
                  ? `${moduleMeta.name}的新探险关卡正在准备中，先去其他小岛探险吧！`
                  : '切换到「全部课程」看看其他阶段的精彩挑战。'}
              </p>
            </div>
          )}
          {visibleLessons.map((lesson, idx) => {
            const done = completedSet.has(lesson.id);
            const st = getLessonStage(lesson);
            return (
              <button
                key={lesson.id}
                className={`lesson-row ${done ? 'lesson-done' : ''}`}
                onClick={() => {
                  soundEngine.playPop();
                  onStartLesson(lesson);
                }}
              >
                <div className="lesson-code-badge" style={{ backgroundColor: moduleMeta.color, color: moduleMeta.accent }}>
                  {lesson.code}
                </div>
                <div className="lesson-info">
                  <strong>{idx + 1}. {lesson.title}</strong>
                  <small>第{st}阶段 · {lesson.subtitle} · {lesson.tasks.length} 关 · 约 {lesson.estimatedMinutes} 分钟</small>
                </div>
                <div className="lesson-status">
                  {done ? (
                    <span className="done-pill">⭐ 已完成</span>
                  ) : (
                    <span className="go-pill">去探险 →</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
