import React, { useCallback, useEffect, useState } from 'react';
import { ENGLISH_LEVELS } from '../../data/englishIsland';
import {
  clearAllEnglishAudioCache,
  clearEnglishLevelCache,
  getEnglishCacheOverview,
  isEnglishCacheSupported,
  type EnglishCacheOverview
} from '../../utils/englishIsland/englishCache';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '约 0 MB';
  return `约 ${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

/**
 * 家长面板：只管理英语奇遇岛的独立音频缓存。
 * 不删除学习进度、课程数据或数学岛音频缓存。
 */
export const EnglishAudioCachePanel: React.FC = () => {
  const [overview, setOverview] = useState<EnglishCacheOverview | null>(null);
  const [confirmLevel, setConfirmLevel] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const supported = isEnglishCacheSupported();

  const refresh = useCallback(async () => {
    const next = await getEnglishCacheOverview();
    setOverview(next);
    return next;
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const clearLevel = async (levelId: string) => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    const removed = await clearEnglishLevelCache(levelId);
    await refresh();
    setBusy(false);
    setConfirmLevel(null);
    setNotice(removed > 0 ? `已清理 ${levelId} 的 ${removed} 条英语音频。` : `${levelId} 没有可清理的英语音频。`);
  };

  const clearAll = async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    const removed = await clearAllEnglishAudioCache();
    await refresh();
    setBusy(false);
    setConfirmAll(false);
    setNotice(removed ? '已清理全部英语音频缓存；学习进度和数学岛音频不受影响。' : '没有可清理的英语音频缓存。');
  };

  return (
    <div className="setting-card" data-testid="english-cache-panel">
      <h3>🎧 英语奇遇岛音频缓存</h3>
      <p className="muted-text">
        英语语音默认在线按需播放。这里只查看和清理英语岛的独立缓存桶
        `math-adventure-island-english-audio-v1`，不会改动数学岛 972 条音频、学习进度或课程数据。
      </p>

      {!supported ? (
        <p className="muted-text" data-testid="english-cache-unsupported">
          当前浏览器不支持 Cache API 或不是 http(s) 页面；英语音频会直接联网播放，无法在此查看缓存占用。
        </p>
      ) : (
        <>
          <p className="muted-text" data-testid="english-cache-summary">
            {overview
              ? `已缓存 ${overview.cached} / ${overview.total} 条，估算占用 ${formatBytes(overview.estimatedBytes)}（估算值，浏览器可能无法提供精确容量）。`
              : '正在读取英语音频缓存状态…'}
          </p>

          <div className="english-cache-levels">
            {ENGLISH_LEVELS.map((level) => {
              const stats = overview?.levels[level.id] ?? { cached: 0, total: 0, estimatedBytes: 0 };
              const confirming = confirmLevel === level.id;
              return (
                <div className="english-cache-row" key={level.id} data-testid={`english-cache-row-${level.id}`}>
                  <span>
                    <strong>{level.id}</strong> {level.chineseTitle}
                  </span>
                  <span className="muted-small">
                    {stats.cached}/{stats.total} · {formatBytes(stats.estimatedBytes)}
                  </span>
                  {confirming ? (
                    <span className="english-cache-confirm">
                      确认清理本关？
                      <button
                        type="button"
                        className="btn-danger-soft"
                        disabled={busy}
                        onClick={() => void clearLevel(level.id)}
                        data-testid={`english-cache-confirm-${level.id}`}
                      >
                        确认
                      </button>
                      <button type="button" className="btn-secondary" onClick={() => setConfirmLevel(null)}>
                        取消
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={busy || stats.cached === 0}
                      onClick={() => setConfirmLevel(level.id)}
                      data-testid={`english-cache-clear-${level.id}`}
                    >
                      清理本关
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="data-actions">
            {confirmAll ? (
              <>
                <span className="muted-small">确认清理全部英语音频缓存？</span>
                <button type="button" className="btn-danger-soft" disabled={busy} onClick={() => void clearAll()} data-testid="english-cache-confirm-all">
                  确认清理全部
                </button>
                <button type="button" className="btn-secondary" onClick={() => setConfirmAll(false)}>取消</button>
              </>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                disabled={busy || !overview || overview.cached === 0}
                onClick={() => setConfirmAll(true)}
                data-testid="english-cache-clear-all"
              >
                清理全部英语音频
              </button>
            )}
          </div>
        </>
      )}

      {notice && <p className="import-notice" role="status" data-testid="english-cache-notice">{notice}</p>}
    </div>
  );
};