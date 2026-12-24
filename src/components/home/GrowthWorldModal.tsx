import React, { useMemo, useState } from 'react';
import { AppProgressData, GrowthRegionId, Lesson } from '../../types/curriculum';
import {
  GROWTH_LESSONS,
  GROWTH_REGIONS,
  getGrowthLessonDisplayCode,
  getGrowthRegion,
  getRegionLessons,
  GrowthRegionMeta
} from '../../data/growthWorld';
import { soundEngine } from '../../utils/sound';
import { EmojiGlyph } from '../common/EmojiGlyph';

interface GrowthWorldModalProps {
  progress: AppProgressData;
  onClose: () => void;
  onStartLesson: (lesson: Lesson) => void;
  onOpenPlayground?: () => void;
}

/**
 * V2.3 数字王国 · 20 以内计算成长世界入口：
 * 8 大主题区域卡片 + 点区域展开 6 关 + 点课直接开始。
 * V2.3.3：成长课完成状态统一读取 growthModuleStates，不再读经典 moduleStates。
 */
export const GrowthWorldModal: React.FC<GrowthWorldModalProps> = ({
  progress,
  onClose,
  onStartLesson,
  onOpenPlayground
}) => {
  const growthCompletedIds =
    progress.growthModuleStates?.number?.completedLessonIds ?? [];
  const completedSet = useMemo(
    () => new Set(growthCompletedIds),
    [growthCompletedIds]
  );
  const initialRegion = useMemo<GrowthRegionId>(() => {
    const firstIncomplete = GROWTH_REGIONS.find((region) =>
      getRegionLessons(region.id).some((lesson) => !completedSet.has(lesson.id))
    );
    return firstIncomplete?.id || GROWTH_REGIONS[0].id;
  }, [completedSet]);
  const [selectedRegionId, setSelectedRegionId] = useState<GrowthRegionId>(initialRegion);

  const selectedRegion = getGrowthRegion(selectedRegionId);
  const selectedLessons = getRegionLessons(selectedRegionId);
  const doneTotal = GROWTH_LESSONS.filter((l) => completedSet.has(l.id)).length;

  const regionDoneCount = (region: GrowthRegionMeta): number =>
    getRegionLessons(region.id).filter((l) => completedSet.has(l.id)).length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet growth-world-modal"
        data-testid="growth-world-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="growth-modal-icon" aria-hidden="true">
              <EmojiGlyph emoji="🌱" />
            </span>
            <div>
              <h2>20 以内计算成长世界</h2>
              <p>
                数字王国扩建 · 8 大区域 × 6 关 = 48 关 · 已完成 {doneTotal} / {GROWTH_LESSONS.length} 关
              </p>
            </div>
          </div>
          <button type="button" className="btn-icon-pill" onClick={onClose}>
            ✕ 关闭
          </button>
        </div>

        <div className="growth-world-intro">
          <span>🌱 从认识 11—20 到凑十、进退位和生活应用，一步一步动手玩懂 20 以内加减法。</span>
          {onOpenPlayground && (
            <button
              type="button"
              className="btn-secondary growth-playground-link"
              data-testid="growth-open-playground"
              onClick={() => {
                soundEngine.playTap();
                onOpenPlayground();
              }}
            >
              🎨 去自由数学游乐场
            </button>
          )}
        </div>

        <div className="growth-region-grid">
          {GROWTH_REGIONS.map((region) => {
            const done = regionDoneCount(region);
            const isActive = region.id === selectedRegionId;
            return (
              <button
                key={region.id}
                type="button"
                className={`growth-region-card ${isActive ? 'growth-region-card-active' : ''}`}
                data-testid={`growth-region-${region.id}`}
                style={{
                  backgroundColor: region.color,
                  borderColor: isActive ? region.accent : 'rgba(255,255,255,0.7)'
                }}
                onClick={() => {
                  soundEngine.playTap();
                  setSelectedRegionId(region.id);
                }}
              >
                <span className="growth-region-code" style={{ color: region.accent }}>
                  {region.code}
                </span>
                <span className="growth-region-emoji" aria-hidden="true">
                  <EmojiGlyph emoji={region.emoji} />
                </span>
                <strong>{region.name}</strong>
                <small>{region.subtitle}</small>
                <span className="growth-region-progress">
                  {done === 6 ? '⭐ 全部通关' : `已完成 ${done} / 6 关`}
                </span>
              </button>
            );
          })}
        </div>

        <div className="growth-region-detail" style={{ borderColor: `${selectedRegion.accent}55` }}>
          <div className="growth-region-detail-head">
            <div>
              <h3>
                <EmojiGlyph emoji={selectedRegion.emoji} /> {selectedRegion.code} · {selectedRegion.name}
                <span className="growth-region-mascot">
                  <EmojiGlyph emoji={selectedRegion.mascot} />
                </span>
              </h3>
              <p>{selectedRegion.goal}</p>
            </div>
            <span className="growth-interaction-note">✋ {selectedRegion.interactionNote}</span>
          </div>

          <div className="growth-lesson-path">
            {selectedLessons.map((lesson, idx) => {
              const done = completedSet.has(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  className={`growth-lesson-row ${done ? 'growth-lesson-done' : ''}`}
                  data-testid={`growth-lesson-${lesson.code}`}
                  onClick={() => {
                    soundEngine.playPop();
                    onStartLesson(lesson);
                  }}
                >
                  <span className="growth-lesson-code" style={{ backgroundColor: selectedRegion.color, color: selectedRegion.accent }}>
                    {getGrowthLessonDisplayCode(lesson)}
                  </span>
                  <span className="growth-lesson-info">
                    <strong>{idx + 1}. {lesson.title}</strong>
                    <small>{lesson.subtitle} · {lesson.tasks.length} 个小挑战 · 约 {lesson.estimatedMinutes} 分钟</small>
                  </span>
                  <span className="lesson-status">
                    {done ? <span className="done-pill">⭐ 已完成</span> : <span className="go-pill">去探险 →</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};