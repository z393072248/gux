import React, { useEffect } from 'react';
import { RichText } from './RichText';
import { EmojiGlyph } from './EmojiGlyph';
import { speechEngine } from '../../utils/speech';

interface MascotSpeechProps {
  mascot: string;
  message: string;
  tone?: 'neutral' | 'hint' | 'success' | 'nudge';
  speechEnabled?: boolean;
  speechSeq?: number;
  onSpeak?: () => void;
  /** English Voice Mode：吉祥物反馈对应的英文音频；为空时走中文语音 */
  englishVoice?: { audio: string; text: string } | null;
  /** V2.2.1-Family：用原创动画角色替换 Emoji 吉祥物头像 */
  avatar?: React.ReactNode;
}

export const MascotSpeech: React.FC<MascotSpeechProps> = ({
  mascot,
  message,
  tone = 'neutral',
  speechEnabled = false,
  speechSeq = 0,
  onSpeak,
  englishVoice = null,
  avatar = null
}) => {
  // 只自动朗读有实际内容的反馈；通过 speechSeq 确保连续两次触发相同提示也能重新播报。
  useEffect(() => {
    if (tone === 'neutral' || !speechEnabled) return;
    if (englishVoice) {
      speechEngine.playEnglish(englishVoice.audio, englishVoice.text);
      return;
    }
    speechEngine.speak(message);
  }, [message, tone, englishVoice, speechSeq, speechEnabled]);

  return (
    <div className={`mascot-speech tone-${tone}`} role="status" aria-live="polite">
      <div className="mascot-avatar" aria-hidden="true">
        {avatar ?? <EmojiGlyph emoji={mascot} />}
      </div>
      <div className="speech-bubble">
        <p><RichText text={message} /></p>
      </div>
      {speechEnabled && onSpeak && (
        <button
          type="button"
          className="btn-speak btn-speak-mascot"
          onClick={onSpeak}
          aria-label="再听一遍吉祥物的话"
        >
          🔊 再听一遍
        </button>
      )}
    </div>
  );
};
