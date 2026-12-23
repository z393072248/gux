import React from 'react';

/**
 * V2.2.6 / V2.2.7：Emoji 13+ 字形兜底。
 * Windows 10 的 Segoe UI Emoji 缺少部分 Emoji 13.0–15.0 字形（如 🪨 🪶 🪙 🫙），
 * 直接显示会退化成方框。这里为课程中用到的这些符号提供原创内联 SVG，保证在旧系统上也“该是石头就是石头”。
 * V2.2.7 补充 Emoji 12.0 的 🧃 果汁盒（LAB06 / LAB08），并导出纯 SVG 嵌套组件供海图装饰使用。
 */
const ICONS: Record<string, { name: string; label: string; art: React.ReactNode }> = {
  '🪨': {
    name: 'rock', label: '石头',
    art: (
      <>
        <path d="M9 48 L14 29 L25 17 L42 18 L55 32 L54 48 Z" fill="#9aa6b5" />
        <path d="M25 17 L34 30 L14 29 Z" fill="#c7d0db" />
        <path d="M34 30 L42 18 L55 32 L44 38 Z" fill="#b4bfce" />
        <path d="M9 48 L14 29 L34 30 L44 38 L42 48 Z" fill="#8793a3" />
        <path d="M44 38 L55 32 L54 48 L42 48 Z" fill="#74808f" />
        <path d="M19 43 Q28 38 37 43" fill="none" stroke="#68737f" strokeWidth="2" strokeLinecap="round" />
      </>
    )
  },
  '🪶': {
    name: 'feather', label: '羽毛',
    art: (
      <>
        <path d="M51 9 C34 12 21 23 16 39 C13 48 16 54 21 56 C27 51 31 46 38 41 C46 35 51 24 51 9 Z" fill="#8fd5c4" stroke="#4e8f82" strokeWidth="2" strokeLinejoin="round" />
        <path d="M19 53 C27 40 36 27 47 14" fill="none" stroke="#eefaf6" strokeWidth="3" strokeLinecap="round" />
        <path d="M25 39 L34 40 M31 30 L40 30 M36 22 L43 22" fill="none" stroke="#4e8f82" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
      </>
    )
  },
  '🪙': {
    name: 'coin', label: '金币',
    art: (
      <>
        <circle cx="32" cy="32" r="24" fill="#f6c23e" stroke="#d18a17" strokeWidth="3" />
        <circle cx="32" cy="32" r="17" fill="#ffe28a" stroke="#e3a527" strokeWidth="2" />
        <path d="M32 17 L36.5 27.5 L47 32 L36.5 36.5 L32 47 L27.5 36.5 L17 32 L27.5 27.5 Z" fill="#e2a01f" />
      </>
    )
  },
  '🪞': {
    name: 'mirror', label: '镜子',
    art: (
      <>
        <rect x="28.5" y="41" width="7" height="17" rx="3.5" fill="#d6a64b" />
        <ellipse cx="32" cy="24" rx="16" ry="19" fill="#d7effa" stroke="#d6a64b" strokeWidth="3.5" />
        <ellipse cx="32" cy="24" rx="11" ry="14" fill="none" stroke="#a9d7ea" strokeWidth="1.5" />
        <path d="M24 19 Q27 13 34 13" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      </>
    )
  },
  '🪵': {
    name: 'wood', label: '木柴',
    art: (
      <g transform="rotate(-28 32 32)">
        <rect x="5" y="21" width="54" height="22" rx="11" fill="#b57b4a" stroke="#8f5b32" strokeWidth="2.5" />
        <ellipse cx="16" cy="32" rx="8" ry="11" fill="#e7bd8c" stroke="#8f5b32" strokeWidth="2" />
        <circle cx="16" cy="32" r="4" fill="none" stroke="#c99867" strokeWidth="2" />
        <path d="M30 26 H48 M32 32 H54 M30 38 H46" fill="none" stroke="#8f5b32" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      </g>
    )
  },
  '🪷': {
    name: 'lotus', label: '荷花',
    art: (
      <>
        <ellipse cx="32" cy="50" rx="23" ry="6" fill="#7cc59a" />
        <path d="M32 48 C21 43 14 33 17 23 C25 26 31 35 32 48 Z" fill="#f7a8c8" />
        <path d="M32 48 C43 43 50 33 47 23 C39 26 33 35 32 48 Z" fill="#f7a8c8" />
        <path d="M32 48 C22 38 22 24 32 14 C42 24 42 38 32 48 Z" fill="#ff8fbd" />
        <path d="M32 47 C26 43 25 36 32 29 C39 36 38 43 32 47 Z" fill="#ffd1e2" />
        <circle cx="32" cy="42" r="3.5" fill="#ffd166" />
      </>
    )
  },
  '🫧': {
    name: 'bubbles', label: '泡泡',
    art: (
      <>
        <circle cx="22" cy="35" r="12" fill="#bfeaf7" stroke="#6fbcd6" strokeWidth="2.5" />
        <circle cx="41" cy="24" r="9" fill="#d8f3fb" stroke="#6fbcd6" strokeWidth="2.5" />
        <circle cx="43" cy="43" r="7" fill="#bfeaf7" stroke="#6fbcd6" strokeWidth="2.5" />
        <circle cx="18" cy="31" r="3" fill="#ffffff" opacity="0.9" />
        <circle cx="38" cy="21" r="2.2" fill="#ffffff" opacity="0.9" />
      </>
    )
  },
  '🫙': {
    name: 'jar', label: '罐子',
    art: (
      <>
        <rect x="17" y="13" width="30" height="9" rx="3" fill="#88a9c4" />
        <path d="M16 26 Q16 22 20 22 H44 Q48 22 48 26 V48 Q48 55 41 55 H23 Q16 55 16 48 Z" fill="#dff2fb" stroke="#7fa8c2" strokeWidth="2.5" />
        <path d="M22 29 V47" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.9" />
      </>
    )
  },
  '🫐': {
    name: 'blueberries', label: '蓝莓',
    art: (
      <>
        <ellipse cx="40" cy="15" rx="9" ry="4" transform="rotate(-25 40 15)" fill="#6fbf73" />
        <circle cx="24" cy="37" r="11" fill="#5f7fd8" stroke="#3f5fb5" strokeWidth="2" />
        <circle cx="40" cy="39" r="10" fill="#728ee0" stroke="#3f5fb5" strokeWidth="2" />
        <circle cx="33" cy="26" r="10" fill="#4e6fc9" stroke="#3f5fb5" strokeWidth="2" />
        <path d="M33 21 L35 24 L33 27 L31 24 Z M24 32 L26 35 L24 38 L22 35 Z M40 34 L42 37 L40 40 L38 37 Z" fill="#2f4d9f" opacity="0.7" />
      </>
    )
  },
  '🪁': {
    name: 'kite', label: '风筝',
    art: (
      <>
        <polygon points="32,6 51,26 32,45 13,26" fill="#ff8b7b" stroke="#d85f55" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M32 6 V45 M13 26 H51" fill="none" stroke="#fff3d6" strokeWidth="2" />
        <path d="M32 45 C28 51 38 53 33 60" fill="none" stroke="#d85f55" strokeWidth="2" strokeLinecap="round" />
        <path d="M31 51 L35 53 L31 55 Z" fill="#ffd166" />
      </>
    )
  },
  '🪑': {
    name: 'chair', label: '椅子',
    art: (
      <>
        <rect x="18" y="9" width="7" height="29" rx="3" fill="#b97b4a" />
        <rect x="39" y="9" width="7" height="29" rx="3" fill="#b97b4a" />
        <rect x="16" y="30" width="32" height="8" rx="3" fill="#d59a63" />
        <rect x="18" y="38" width="6" height="18" rx="2.5" fill="#9e653a" />
        <rect x="40" y="38" width="6" height="18" rx="2.5" fill="#9e653a" />
      </>
    )
  },
  '🧃': {
    name: 'juice', label: '果汁盒',
    art: (
      <>
        <path d="M23 12 H43 L48 25 H17 Z" fill="#ffd38c" stroke="#c97b1e" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="16" y="24" width="32" height="33" rx="4" fill="#ffb347" stroke="#c97b1e" strokeWidth="2.5" />
        <rect x="16" y="35" width="32" height="11" fill="#fff6df" />
        <circle cx="32" cy="40.5" r="6.5" fill="#ff8a2b" />
        <path d="M34 30 Q38 26 41 27" fill="none" stroke="#6fbf73" strokeWidth="3" strokeLinecap="round" />
        <path d="M38 12 L45 4" fill="none" stroke="#e85d75" strokeWidth="4" strokeLinecap="round" />
        <path d="M21 47 H31" fill="none" stroke="#c97b1e" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      </>
    )
  }
};

export const hasCustomEmojiGlyph = (emoji: string): boolean => Boolean(ICONS[emoji]);

export const CUSTOM_EMOJI_PATTERN = /(🪨|🪶|🪙|🪞|🪵|🪷|🫧|🫙|🫐|🪁|🪑|🧃)/g;

interface EmojiGlyphProps {
  emoji: string;
  className?: string;
}

/** 渲染单个 emoji：命中兜底表时使用原创 SVG，否则原样返回文本。 */
export const EmojiGlyph: React.FC<EmojiGlyphProps> = ({ emoji, className = '' }) => {
  const icon = ICONS[emoji];
  if (!icon) return <span className={className}>{emoji}</span>;
  return (
    <span
      className={`emoji-glyph emoji-glyph-${icon.name} ${className}`.trim()}
      role="img"
      aria-label={icon.label}
      title={icon.label}
      data-custom-emoji={icon.name}
    >
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        {icon.art}
      </svg>
    </span>
  );
};

interface SvgEmojiGlyphProps {
  emoji: string;
  size?: number;
  className?: string;
}

/** V2.2.7：纯 SVG 嵌套图标（用于海图等 SVG 坐标系，避免旧版 iPadOS Safari 的 foreignObject 缩放偏移）。 */
export const SvgEmojiGlyph: React.FC<SvgEmojiGlyphProps> = ({ emoji, size = 18, className = '' }) => {
  const icon = ICONS[emoji];
  if (!icon) return null;
  return (
    <svg
      x={-size / 2}
      y={-size / 2}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`svg-emoji-glyph ${className}`.trim()}
      role="img"
      aria-label={icon.label}
      data-custom-emoji={icon.name}
    >
      {icon.art}
    </svg>
  );
};

/** 把一段文本中的新 emoji 替换成内联 SVG，其余文字原样保留。 */
export function renderEmojiText(text: string): React.ReactNode[] {
  const pieces = text.split(CUSTOM_EMOJI_PATTERN);
  return pieces.map((piece, idx) => {
    if (!piece) return null;
    if (ICONS[piece]) return <EmojiGlyph key={idx} emoji={piece} />;
    return <React.Fragment key={idx}>{piece}</React.Fragment>;
  });
}