import React from 'react';
import { ChoiceVisualCue } from '../../types/curriculum';
import { EmojiGlyph } from '../common/EmojiGlyph';

interface ChoiceOptionCueProps {
  cue: ChoiceVisualCue;
}

/** 选项视觉锚点里的迷你钟面：不用新图片，纯 SVG 绘制。 */
const MiniClock: React.FC<{ hour: number; minute: number }> = ({ hour, minute }) => {
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minAngle = minute * 6;
  return (
    <svg viewBox="0 0 90 90" className="choice-cue-clock" role="img" aria-label={`${hour} 点 ${minute} 分`}>
      <circle cx="45" cy="45" r="40" fill="#fffdf6" stroke="#557fe0" strokeWidth="5" />
      {Array.from({ length: 12 }, (_, i) => {
        const rad = ((i * 30 - 90) * Math.PI) / 180;
        const isMajor = i % 3 === 0;
        return (
          <line
            key={`tick-${i}`}
            x1={45 + Math.cos(rad) * (isMajor ? 33 : 35)}
            y1={45 + Math.sin(rad) * (isMajor ? 33 : 35)}
            x2={45 + Math.cos(rad) * 38}
            y2={45 + Math.sin(rad) * 38}
            stroke="#9fb3d6"
            strokeWidth={isMajor ? 2.2 : 1.2}
            strokeLinecap="round"
          />
        );
      })}
      <line
        x1="45"
        y1="45"
        x2="45"
        y2="18"
        stroke="#6c9df5"
        strokeWidth="3.4"
        strokeLinecap="round"
        transform={`rotate(${minAngle} 45 45)`}
      />
      <line
        x1="45"
        y1="45"
        x2="45"
        y2="26"
        stroke="#ef6f6c"
        strokeWidth="4.6"
        strokeLinecap="round"
        transform={`rotate(${hourAngle} 45 45)`}
      />
      <circle cx="45" cy="45" r="4" fill="#2b3d59" />
    </svg>
  );
};

/** 十格阵 / 小棒捆：十根一捆 + 散根，帮助不认字的孩子比较“几个十和几个一”。 */
const SticksCue: React.FC<{ tens: number; ones: number }> = ({ tens, ones }) => (
  <span className="choice-cue-sticks" role="img" aria-label={`${tens} 个十和 ${ones} 个一`}>
    {Array.from({ length: tens }, (_, i) => (
      <span key={`ten-${i}`} className="choice-cue-bundle">
        {Array.from({ length: 5 }, (__, j) => (
          <i key={j} />
        ))}
      </span>
    ))}
    <span className="choice-cue-ones">
      {Array.from({ length: ones }, (_, i) => (
        <i key={`one-${i}`} />
      ))}
    </span>
  </span>
);

/**
 * V2.4.4：选项视觉锚点。
 * 只负责告诉孩子“这个选项指的是哪个对象/数字/时间”，不直接画出比较结果或答案。
 */
export const ChoiceOptionCue: React.FC<ChoiceOptionCueProps> = ({ cue }) => {
  if (cue.kind === 'color') {
    return (
      <span className="choice-cue color" data-cue-kind="color">
        <span className="choice-cue-swatch" style={{ background: cue.color }} />
      </span>
    );
  }

  if (cue.kind === 'emoji') {
    return (
      <span className="choice-cue emoji" data-cue-kind="emoji">
        <span className="choice-cue-emoji"><EmojiGlyph emoji={cue.emoji} /></span>
      </span>
    );
  }

  if (cue.kind === 'symbol') {
    return (
      <span className={`choice-cue symbol ${cue.tone ? `tone-${cue.tone}` : ''}`} data-cue-kind="symbol">
        <span className="choice-cue-symbol">{cue.symbol}</span>
      </span>
    );
  }

  if (cue.kind === 'combo') {
    return (
      <span className="choice-cue combo" data-cue-kind="combo">
        {cue.parts.map((part, idx) => (
          <span key={idx} className="choice-cue-part">
            {part.color && <span className="choice-cue-dot" style={{ background: part.color }} />}
            {part.emoji && <span className="choice-cue-emoji small"><EmojiGlyph emoji={part.emoji} /></span>}
            {part.text && <span className="choice-cue-text">{part.text}</span>}
          </span>
        ))}
      </span>
    );
  }

  if (cue.kind === 'clock') {
    return (
      <span className="choice-cue clock" data-cue-kind="clock">
        <MiniClock hour={cue.hour} minute={cue.minute} />
      </span>
    );
  }

  if (cue.kind === 'sticks') {
    return (
      <span className="choice-cue sticks" data-cue-kind="sticks">
        <SticksCue tens={cue.tens} ones={cue.ones} />
      </span>
    );
  }

  return null;
};