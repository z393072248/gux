import React, { useMemo, useState } from 'react';
import { AppProgressData, Lesson, MythRegionId } from '../../types/curriculum';
import {
  MYTH_LESSONS,
  MYTH_REGIONS,
  getMythRegion,
  getMythRegionLessons
} from '../../data/mythWorld';
import { soundEngine } from '../../utils/sound';
import { EmojiGlyph } from '../common/EmojiGlyph';

interface MythWorldModalProps {
  progress: AppProgressData;
  onClose: () => void;
  onStartLesson: (lesson: Lesson) => void;
}

/**
 * V2.3.2 万国山海经 · 世界神话生物探索地图
 * 5 个文化区域 × 2 节 = 10 节；每节标注文化来源与「传说 / 现实」说明。
 * 进度沿用山海经模块的 completedLessonIds（神话课 id 不在经典 72 课列表里，不会影响 SH 岛 x/6 统计）。
 */
export const MythWorldModal: React.FC<MythWorldModalProps> = ({ progress, onClose, onStartLesson }) => {
  const completedSet = useMemo(
    () => new Set(progress.moduleStates.shanhai.completedLessonIds),
    [progress.moduleStates.shanhai.completedLessonIds]
  );
  const initialRegion = useMemo<MythRegionId>(() => {
    const firstIncomplete = MYTH_REGIONS.find((region) =>
      getMythRegionLessons(region.id).some((lesson) => !completedSet.has(lesson.id))
    );
    return firstIncomplete?.id || MYTH_REGIONS[0].id;
  }, [completedSet]);
  const [selectedRegionId, setSelectedRegionId] = useState<MythRegionId>(initialRegion);
  const region = getMythRegion(selectedRegionId);
  const lessons = getMythRegionLessons(selectedRegionId);
  const doneTotal = MYTH_LESSONS.filter((l) => completedSet.has(l.id)).length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet myth-world-modal"
        data-testid="myth-world-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="myth-modal-icon" aria-hidden="true">
              <EmojiGlyph emoji="🌍" />
            </span>
            <div>
              <h2>万国山海经 · 世界神话探索</h2>
              <p>
                5 个文化区域 × 2 节 = 10 节探索课 · 已完成 {doneTotal} / {MYTH_LESSONS.length} 节 ·
                原有 SH01–SH06 保持不变
              </p>
            </div>
          </div>
          <button type="button" className="btn-icon-pill" onClick={onClose}>
            ✕ 关闭
          </button>
        </div>

        <div className="myth-world-intro">
          <span>
            🧭 不是为了背神话知识，而是借神话生物练分类、比较、规律、数量、方向和推理。
            每节课都会标注文化来源，并说明哪些是传说、哪些在现实中有原型。
          </span>
        </div>

        <div className="myth-region-tabs">
          {MYTH_REGIONS.map((r) => {
            const done = getMythRegionLessons(r.id).filter((l) => completedSet.has(l.id)).length;
            const total = getMythRegionLessons(r.id).length;
            return (
              <button
                key={r.id}
                type="button"
                className={`myth-region-tab ${r.id === selectedRegionId ? 'is-active' : ''}`}
                onClick={() => {
                  soundEngine.playTap();
                  setSelectedRegionId(r.id);
                }}
                data-testid={`myth-region-${r.id}`}
              >
                <span className="myth-region-emoji" aria-hidden="true">
                  <EmojiGlyph emoji={r.emoji} />
                </span>
                <span className="myth-region-name">{r.name}</span>
                <span className="myth-region-progress">{done}/{total}</span>
              </button>
            );
          })}
        </div>

        <div className="myth-region-detail" data-testid={`myth-region-detail-${region.id}`}>
          <h3>
            <span className="myth-region-emoji" aria-hidden="true">
              <EmojiGlyph emoji={region.emoji} />
            </span>{' '}
            {region.name}
          </h3>
          <p className="myth-region-culture">📚 文化来源：{region.culture}</p>
          <p className="muted-small">🎯 {region.goal}</p>
          <div className="myth-lesson-grid">
            {lessons.map((lesson) => {
              const done = completedSet.has(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  className={`myth-lesson-card ${done ? 'is-done' : ''}`}
                  onClick={() => {
                    soundEngine.playPop();
                    onStartLesson(lesson);
                  }}
                  data-testid={`myth-lesson-${lesson.id}`}
                >
                  <span className="myth-lesson-code">{lesson.code}</span>
                  <strong>{lesson.title}</strong>
                  <small>{lesson.subtitle}</small>
                  <span className="myth-lesson-meta">
                    {done ? '⭐ 已完成（可重玩）' : `${lesson.tasks.length} 关 · 约 ${lesson.estimatedMinutes} 分钟`}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="myth-legend-note">
            <strong>🔍 传说与现实：</strong>
            <ul className="myth-legend-list">
              {lessons.map((lesson) => (
                <li key={lesson.id}>
                  <strong>{lesson.code}</strong> {lesson.legendNote}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="myth-world-footer">
          <span className="muted-small">
            神话课程使用中文读题（不新增 MP3），英文鼓励句沿用已有 shared 语音。
          </span>
          <button type="button" className="btn-secondary" onClick={onClose}>
            回到海岛地图
          </button>
        </div>
      </div>
    </div>
  );
};