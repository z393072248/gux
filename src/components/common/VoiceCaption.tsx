import React, { useSyncExternalStore } from 'react';
import { speechEngine } from '../../utils/speech';

/** 显示当前正在播放的英文语音台词（仅 English Voice Mode 播放本地 MP3 时出现） */
export const VoiceCaption: React.FC = () => {
  const caption = useSyncExternalStore(speechEngine.subscribe, speechEngine.getCaptionSnapshot);
  if (!caption) return null;
  return (
    <div className="voice-caption" role="status" aria-live="polite">
      <span className="voice-caption-icon" aria-hidden="true">🎧</span>
      <span className="voice-caption-text">{caption}</span>
    </div>
  );
};
