import React, { useSyncExternalStore } from 'react';
import { pwaUpdater } from '../../utils/pwaUpdate';

/**
 * 新版本更新提示条：只有用户点击“立即更新”才会切换到新版本并刷新页面。
 * 学习记录保存在本机 localStorage，更新缓存不会清空记录。
 */
export const UpdateBanner: React.FC = () => {
  const updateAvailable = useSyncExternalStore(pwaUpdater.subscribe, pwaUpdater.getSnapshot);

  if (!updateAvailable) return null;

  return (
    <div className="update-banner" role="status" aria-live="polite">
      <span className="update-banner-text">✨ 新版本准备好啦！更新后学习记录会完整保留。</span>
      <button type="button" className="btn-primary update-banner-btn" onClick={() => pwaUpdater.applyUpdate()}>
        🔄 立即更新
      </button>
    </div>
  );
};
