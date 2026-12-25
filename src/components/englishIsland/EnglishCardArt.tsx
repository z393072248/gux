import React from 'react';
import { EnglishArtKey } from '../../types/englishIsland';

interface EnglishCardArtProps {
  art?: EnglishArtKey;
  emoji?: string;
  className?: string;
}

/**
 * 轻量原创 SVG 选项插画。
 * 不依赖远程图片，不会因为 GitHub Pages 子路径或图片缺失而破图。
 */
export const EnglishCardArt: React.FC<EnglishCardArtProps> = ({ art, emoji, className = '' }) => {
  if (!art) {
    return <span className={`en-card-emoji ${className}`} aria-hidden="true">{emoji ?? '✨'}</span>;
  }

  const common = { viewBox: '0 0 160 128', role: 'img' as const, 'aria-hidden': true };

  if (art === 'hello' || art === 'goodbye') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill={art === 'hello' ? '#fff2bd' : '#e4edff'} />
        <path d="M43 106 Q48 79 80 78 Q112 79 117 106 Z" fill={art === 'hello' ? '#5a9c83' : '#7d83c9'} />
        <circle cx="80" cy="58" r="24" fill="#f6cda9" />
        <path d="M58 52 Q60 31 80 31 Q100 31 102 52 Q92 44 80 44 Q68 44 58 52 Z" fill="#5a3b2b" />
        <circle cx="72" cy="58" r="2.6" fill="#26324a" />
        <circle cx="88" cy="58" r="2.6" fill="#26324a" />
        <path d="M74 69 Q80 74 86 69" fill="none" stroke="#4a2f35" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M111 56 Q139 49 136 31 Q133 16 117 22" fill="none" stroke="#f6cda9" strokeWidth="9" strokeLinecap="round" />
        <path d="M113 34 L105 25 M120 32 L118 20 M127 34 L134 24" stroke="#f2a35d" strokeWidth="3" strokeLinecap="round" />
        <g transform="translate(105 14)">
          <rect x="0" y="0" width="43" height="25" rx="9" fill="#fff" stroke={art === 'hello' ? '#5a9c83' : '#7d83c9'} strokeWidth="2" />
          <path d="M14 25 L12 34 L23 25" fill="#fff" stroke={art === 'hello' ? '#5a9c83' : '#7d83c9'} strokeWidth="2" />
          <text x="21" y="17" textAnchor="middle" fontSize="11" fontWeight="700" fill="#3d4a66">{art === 'hello' ? 'Hi!' : 'Bye!'}</text>
        </g>
        {art === 'goodbye' && (
          <g>
            <rect x="25" y="87" width="30" height="23" rx="6" fill="#f3b45c" stroke="#c88c36" strokeWidth="2" />
            <path d="M35 87 Q40 78 50 87" fill="none" stroke="#c88c36" strokeWidth="3" />
          </g>
        )}
      </svg>
    );
  }

  if (art === 'sleep' || art === 'night') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#e3e6ff" />
        <path d="M103 31 Q74 35 72 64 Q70 92 101 101 Q69 106 54 79 Q38 51 58 30 Q77 12 103 31 Z" fill="#7d83c9" />
        <circle cx="110" cy="35" r="3" fill="#f3c94e" />
        <circle cx="122" cy="55" r="2" fill="#f3c94e" />
        <text x="117" y="78" fontSize="17" fontWeight="800" fill="#7d83c9">z</text>
        <text x="130" y="61" fontSize="12" fontWeight="800" fill="#7d83c9">z</text>
      </svg>
    );
  }

  if (art === 'eat' || art === 'apple') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#ffe4d7" />
        <path d="M80 45 Q60 23 42 39 Q26 55 45 88 Q57 109 80 102 Q103 109 115 88 Q134 55 118 39 Q100 23 80 45 Z" fill="#ef6b6b" />
        <path d="M80 45 Q80 26 94 18" fill="none" stroke="#6a4a30" strokeWidth="6" strokeLinecap="round" />
        <path d="M91 31 Q105 16 122 25 Q115 43 94 41 Z" fill="#66b96b" />
        <path d="M55 54 Q50 66 56 79" fill="none" stroke="#ffb0a7" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
      </svg>
    );
  }

  if (art === 'name') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#e4f4ff" />
        <rect x="32" y="38" width="96" height="58" rx="12" fill="#fff" stroke="#6f9dd8" strokeWidth="3" />
        <circle cx="52" cy="64" r="9" fill="#f6cda9" />
        <path d="M44 54 Q47 44 57 46 Q64 48 61 56 Z" fill="#5a3b2b" />
        <text x="90" y="63" textAnchor="middle" fontSize="17" fontWeight="800" fill="#3d6f9e">Mia</text>
        <text x="90" y="80" textAnchor="middle" fontSize="10" fontWeight="600" fill="#7b8aa3">my name</text>
      </svg>
    );
  }

  if (art === 'clap') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#fff2bd" />
        <path d="M45 92 Q30 63 42 48 Q51 38 60 51 L70 67 L72 35 Q73 23 82 23 Q91 23 92 35 L94 67 L102 46 Q107 35 116 41 Q124 47 117 61 L103 94 Z" fill="#f6cda9" stroke="#d7a27c" strokeWidth="2" />
        <path d="M47 38 L38 25 M60 33 L58 18 M75 32 L80 17" stroke="#f2a35d" strokeWidth="4" strokeLinecap="round" />
        <path d="M115 37 L124 24 M104 32 L108 16" stroke="#f2a35d" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (art === 'nose') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#e4f4ff" />
        <circle cx="80" cy="62" r="34" fill="#f6cda9" />
        <circle cx="68" cy="55" r="4" fill="#26324a" />
        <circle cx="92" cy="55" r="4" fill="#26324a" />
        <path d="M80 60 Q74 76 80 78 Q86 76 80 60" fill="none" stroke="#c98862" strokeWidth="3" strokeLinecap="round" />
        <path d="M68 88 Q80 96 92 88" fill="none" stroke="#4a2f35" strokeWidth="3" strokeLinecap="round" />
        <circle cx="103" cy="48" r="12" fill="none" stroke="#ef6b6b" strokeWidth="4" />
        <path d="M103 36 L103 24" stroke="#ef6b6b" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (art === 'jump') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#e3f8e6" />
        <circle cx="80" cy="38" r="17" fill="#f6cda9" />
        <path d="M63 34 Q64 19 80 19 Q96 19 97 34 Q89 27 80 27 Q71 27 63 34 Z" fill="#5a3b2b" />
        <path d="M80 56 L80 85 M80 65 L61 52 M80 65 L100 53 M80 85 L64 106 M80 85 L97 105" stroke="#4f6fa8" strokeWidth="8" strokeLinecap="round" />
        <path d="M42 44 Q32 36 26 46 M118 44 Q128 36 134 46" fill="none" stroke="#77c9a3" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (art === 'happy' || art === 'sad') {
    const happy = art === 'happy';
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill={happy ? '#fff2bd' : '#e5e9ff'} />
        <circle cx="80" cy="64" r="35" fill={happy ? '#ffd966' : '#aebbe8'} />
        <circle cx="67" cy="57" r="4" fill="#26324a" />
        <circle cx="93" cy="57" r="4" fill="#26324a" />
        <path d={happy ? 'M65 76 Q80 90 95 76' : 'M65 88 Q80 74 95 88'} fill="none" stroke="#4a2f35" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (art === 'cat') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#ffe4d7" />
        <path d="M42 58 L35 25 L62 42 M118 58 L125 25 L98 42" fill="#f2a35d" stroke="#d98a45" strokeWidth="3" />
        <circle cx="80" cy="67" r="35" fill="#f6b76b" />
        <circle cx="68" cy="62" r="4" fill="#26324a" />
        <circle cx="92" cy="62" r="4" fill="#26324a" />
        <path d="M76 73 L80 77 L84 73" fill="#d76e6e" />
        <path d="M80 78 Q73 86 66 81 M80 78 Q87 86 94 81" fill="none" stroke="#7b5236" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M45 72 L22 68 M45 79 L23 82 M115 72 L138 68 M115 79 L137 82" stroke="#7b5236" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (art === 'ball') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#e4f4ff" />
        <circle cx="80" cy="65" r="36" fill="#ef6b6b" />
        <path d="M45 64 Q80 42 115 64 Q80 86 45 64 Z" fill="#fff" opacity="0.9" />
        <path d="M80 29 Q64 64 80 101 Q96 64 80 29 Z" fill="#f3c94e" opacity="0.9" />
        <circle cx="55" cy="42" r="8" fill="#fff" opacity="0.55" />
      </svg>
    );
  }

  if (art === 'six') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#e3f8e6" />
        <text x="80" y="88" textAnchor="middle" fontSize="72" fontWeight="800" fill="#5a9c83">6</text>
        <circle cx="50" cy="44" r="5" fill="#f3c94e" />
        <circle cx="112" cy="48" r="4" fill="#ef9aa9" />
      </svg>
    );
  }

  if (art === 'thank-you') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#ffe4e9" />
        <path d="M80 104 Q36 76 44 48 Q51 27 72 40 L80 51 L88 40 Q109 27 116 48 Q124 76 80 104 Z" fill="#ef8fa5" />
        <path d="M64 55 Q72 45 80 55 Q88 45 96 55" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  }

  if (art === 'listen') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#e4f4ff" />
        <path d="M48 62 Q48 35 74 35 Q98 35 98 62 L98 82 Q98 102 80 102 Q63 102 63 86" fill="none" stroke="#6f9dd8" strokeWidth="7" strokeLinecap="round" />
        <rect x="38" y="57" width="16" height="28" rx="7" fill="#6f9dd8" />
        <rect x="106" y="57" width="16" height="28" rx="7" fill="#6f9dd8" />
        <path d="M110 89 Q110 106 90 108" fill="none" stroke="#6f9dd8" strokeWidth="5" strokeLinecap="round" />
        <circle cx="130" cy="42" r="4" fill="#f3c94e" />
        <circle cx="135" cy="58" r="3" fill="#ef9aa9" />
      </svg>
    );
  }

  if (art === 'talk') {
    return (
      <svg {...common} className={`en-card-art ${className}`}>
        <circle cx="80" cy="64" r="54" fill="#fff2bd" />
        <path d="M32 42 Q32 25 52 25 L108 25 Q128 25 128 44 L128 72 Q128 91 108 91 L77 91 L54 108 L58 91 L52 91 Q32 91 32 72 Z" fill="#fff" stroke="#d7a63a" strokeWidth="3" />
        <circle cx="62" cy="58" r="5" fill="#6f9dd8" />
        <circle cx="80" cy="58" r="5" fill="#ef8fa5" />
        <circle cx="98" cy="58" r="5" fill="#77c9a3" />
      </svg>
    );
  }

  return <span className={`en-card-emoji ${className}`} aria-hidden="true">{emoji ?? '✨'}</span>;
};