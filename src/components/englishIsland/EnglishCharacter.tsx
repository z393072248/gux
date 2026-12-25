import React from 'react';
import { EnglishCharacterId, EnglishMood } from '../../types/englishIsland';
import { ENGLISH_CHARACTERS } from '../../data/englishIsland/characters';

interface EnglishCharacterProps {
  id: EnglishCharacterId;
  mood?: EnglishMood;
  size?: number;
  speaking?: boolean;
  className?: string;
  label?: string;
}

function Eyes({ mood, cx, cy, gap = 10 }: { mood: EnglishMood; cx: number; cy: number; gap?: number }) {
  if (mood === 'happy' || mood === 'celebrate') {
    return (
      <g fill="none" stroke="#26324a" strokeWidth="3" strokeLinecap="round">
        <path d={`M ${cx - gap - 4} ${cy + 2} Q ${cx - gap} ${cy - 4} ${cx - gap + 4} ${cy + 2}`} />
        <path d={`M ${cx + gap - 4} ${cy + 2} Q ${cx + gap} ${cy - 4} ${cx + gap + 4} ${cy + 2}`} />
      </g>
    );
  }
  if (mood === 'surprised') {
    return (
      <g>
        <circle cx={cx - gap} cy={cy} r="4.5" fill="#26324a" />
        <circle cx={cx + gap} cy={cy} r="4.5" fill="#26324a" />
        <circle cx={cx - gap - 1.5} cy={cy - 1.5} r="1.5" fill="#fff" />
        <circle cx={cx + gap - 1.5} cy={cy - 1.5} r="1.5" fill="#fff" />
      </g>
    );
  }
  if (mood === 'think') {
    return (
      <g>
        <circle cx={cx - gap} cy={cy + 1} r="3" fill="#26324a" />
        <circle cx={cx + gap} cy={cy - 1} r="3" fill="#26324a" />
        <path d={`M ${cx - gap - 4} ${cy - 7} Q ${cx - gap} ${cy - 10} ${cx - gap + 5} ${cy - 8}`} fill="none" stroke="#26324a" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g>
      <circle cx={cx - gap} cy={cy} r="3.2" fill="#26324a" />
      <circle cx={cx + gap} cy={cy} r="3.2" fill="#26324a" />
      <circle cx={cx - gap - 1} cy={cy - 1.1} r="1.1" fill="#fff" />
      <circle cx={cx + gap - 1} cy={cy - 1.1} r="1.1" fill="#fff" />
    </g>
  );
}

function Mouth({ mood, cx, cy, speaking }: { mood: EnglishMood; cx: number; cy: number; speaking?: boolean }) {
  const cls = speaking ? 'en-mouth en-mouth-speaking' : 'en-mouth';
  if (mood === 'surprised') {
    return <ellipse className={cls} cx={cx} cy={cy} rx="4" ry="5" fill="#4a2f35" />;
  }
  if (mood === 'celebrate') {
    return (
      <g className={cls}>
        <path d={`M ${cx - 7} ${cy - 2} Q ${cx} ${cy + 10} ${cx + 7} ${cy - 2} Z`} fill="#4a2f35" />
        <path d={`M ${cx - 3} ${cy + 4} Q ${cx} ${cy + 8} ${cx + 3} ${cy + 4} Z`} fill="#f48b94" />
      </g>
    );
  }
  if (mood === 'think') {
    return <path className={cls} d={`M ${cx - 4} ${cy + 2} Q ${cx} ${cy + 4} ${cx + 5} ${cy}`} fill="none" stroke="#4a2f35" strokeWidth="2.4" strokeLinecap="round" />;
  }
  return (
    <path
      className={cls}
      d={`M ${cx - 6} ${cy} Q ${cx} ${cy + (mood === 'happy' ? 8 : 5)} ${cx + 6} ${cy}`}
      fill="none"
      stroke="#4a2f35"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  );
}

function Ollie({ mood, speaking }: { mood: EnglishMood; speaking?: boolean }) {
  return (
    <g>
      <ellipse cx="60" cy="169" rx="25" ry="6" fill="#416b5b" opacity="0.18" />
      <path d="M45 128 L45 158 Q45 166 53 166 Q58 166 58 158 L60 137 L62 158 Q62 166 69 166 Q75 166 75 158 L75 128 Z" fill="#4f6fa8" />
      <rect x="40" y="154" width="18" height="10" rx="5" fill="#34524b" />
      <rect x="64" y="154" width="18" height="10" rx="5" fill="#34524b" />
      <path d="M39 99 Q60 89 81 99 L86 139 Q60 151 34 139 Z" fill="#5a9c83" />
      <path d="M43 98 Q60 106 77 98 L74 111 Q60 117 46 111 Z" fill="#f3b45c" />
      <path d="M36 104 Q28 120 30 138" fill="none" stroke="#f2c49f" strokeWidth="10" strokeLinecap="round" />
      <path d="M84 104 Q91 92 98 80" fill="none" stroke="#f2c49f" strokeWidth="10" strokeLinecap="round" />
      <circle cx="99" cy="77" r="7" fill="#f2c49f" />
      <circle cx="60" cy="63" r="30" fill="#f6cda9" />
      <path d="M31 56 Q34 29 60 28 Q86 29 89 56 Q80 47 60 47 Q40 47 31 56 Z" fill="#5a3b2b" />
      <path d="M30 49 Q60 35 90 49 L86 57 Q60 47 34 57 Z" fill="#e8b85c" />
      <path d="M45 88 Q60 96 75 88" fill="none" stroke="#e8a87f" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <Eyes mood={mood} cx={60} cy={64} gap={10} />
      <Mouth mood={mood} cx={60} cy={80} speaking={speaking} />
      <circle cx="43" cy="79" r="4" fill="#f3a68f" opacity="0.5" />
      <circle cx="77" cy="79" r="4" fill="#f3a68f" opacity="0.5" />
    </g>
  );
}

function Mia({ mood, speaking }: { mood: EnglishMood; speaking?: boolean }) {
  return (
    <g>
      <ellipse cx="60" cy="169" rx="25" ry="6" fill="#6b4b7d" opacity="0.16" />
      <path d="M46 122 L42 160 Q42 166 49 166 Q55 166 56 159 L60 137 L64 159 Q65 166 71 166 Q78 166 78 160 L74 122 Z" fill="#f4c8d8" />
      <rect x="43" y="157" width="16" height="9" rx="4.5" fill="#9b5e74" />
      <rect x="62" y="157" width="16" height="9" rx="4.5" fill="#9b5e74" />
      <path d="M37 102 Q60 91 83 102 L91 128 Q60 143 29 128 Z" fill="#f3b6c9" />
      <path d="M45 98 Q60 106 75 98 L77 108 Q60 116 43 108 Z" fill="#fff4c7" />
      <path d="M37 103 Q29 118 31 132" fill="none" stroke="#f2c49f" strokeWidth="9" strokeLinecap="round" />
      <path d="M83 103 Q91 116 89 132" fill="none" stroke="#f2c49f" strokeWidth="9" strokeLinecap="round" />
      <circle cx="60" cy="65" r="30" fill="#f6cda9" />
      <circle cx="32" cy="48" r="13" fill="#5b3a30" />
      <circle cx="88" cy="48" r="13" fill="#5b3a30" />
      <path d="M31 61 Q32 31 60 30 Q88 31 89 61 Q79 48 60 48 Q41 48 31 61 Z" fill="#5b3a30" />
      <path d="M41 38 Q47 30 55 34" fill="none" stroke="#8a5b48" strokeWidth="4" strokeLinecap="round" />
      <path d="M79 38 Q73 30 65 34" fill="none" stroke="#8a5b48" strokeWidth="4" strokeLinecap="round" />
      <Eyes mood={mood} cx={60} cy={66} gap={10} />
      <Mouth mood={mood} cx={60} cy={82} speaking={speaking} />
      <circle cx="43" cy="80" r="4" fill="#f08ca1" opacity="0.45" />
      <circle cx="77" cy="80" r="4" fill="#f08ca1" opacity="0.45" />
      <path d="M89 33 L98 28 L95 39 L104 44 L93 46 L91 57 L86 47 L75 48 L83 40 L77 30 Z" fill="#fff0a8" />
    </g>
  );
}

function Pip({ mood, speaking }: { mood: EnglishMood; speaking?: boolean }) {
  return (
    <g>
      <ellipse cx="60" cy="169" rx="26" ry="6" fill="#315f75" opacity="0.16" />
      <path d="M48 157 L43 166 M52 157 L52 166 M68 157 L68 166 M72 157 L77 166" fill="none" stroke="#e6a85b" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="60" cy="115" rx="35" ry="43" fill="#78cbe8" />
      <ellipse cx="60" cy="121" rx="22" ry="29" fill="#d7f4ff" />
      <path d="M28 109 Q12 122 24 137 Q33 145 42 131 Z" fill="#4fa8c7" />
      <path d="M92 109 Q108 122 96 137 Q87 145 78 131 Z" fill="#4fa8c7" />
      <circle cx="60" cy="73" r="31" fill="#8ed8f1" />
      <path d="M43 48 Q47 34 60 34 Q73 34 77 48" fill="none" stroke="#4a8fab" strokeWidth="5" strokeLinecap="round" />
      <path d="M51 45 Q54 28 62 28 Q70 28 72 45" fill="#4a8fab" />
      <circle cx="59" cy="74" r="19" fill="#f7fdff" opacity="0.55" />
      <Eyes mood={mood} cx={60} cy={70} gap={11} />
      <path d="M54 84 L60 92 L66 84 Z" fill="#f2a84f" />
      <Mouth mood={mood} cx={60} cy={96} speaking={speaking} />
      <circle cx="42" cy="82" r="4" fill="#f28b9c" opacity="0.4" />
      <circle cx="78" cy="82" r="4" fill="#f28b9c" opacity="0.4" />
    </g>
  );
}

function Robo({ mood, speaking }: { mood: EnglishMood; speaking?: boolean }) {
  return (
    <g>
      <ellipse cx="60" cy="169" rx="26" ry="6" fill="#384665" opacity="0.18" />
      <rect x="43" y="124" width="34" height="38" rx="10" fill="#9cafd9" />
      <rect x="48" y="157" width="8" height="10" rx="4" fill="#5b6b93" />
      <rect x="64" y="157" width="8" height="10" rx="4" fill="#5b6b93" />
      <rect x="31" y="98" width="58" height="42" rx="12" fill="#b8c8ec" />
      <circle cx="38" cy="119" r="5" fill="#f6c85f" />
      <circle cx="82" cy="119" r="5" fill="#f6c85f" />
      <rect x="36" y="39" width="48" height="47" rx="12" fill="#dbe8ff" stroke="#6f81af" strokeWidth="3" />
      <rect x="43" y="49" width="34" height="27" rx="8" fill="#52648e" />
      <path d="M60 39 L60 26" stroke="#6f81af" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="23" r="5" fill="#f6c85f" />
      <rect x="24" y="101" width="12" height="28" rx="6" fill="#9cafd9" />
      <rect x="84" y="101" width="12" height="28" rx="6" fill="#9cafd9" />
      <Eyes mood={mood} cx={60} cy={61} gap={9} />
      <Mouth mood={mood} cx={60} cy={70} speaking={speaking} />
      <circle cx="52" cy="70" r="1.6" fill="#8ef0d0" opacity="0.8" />
      <circle cx="68" cy="70" r="1.6" fill="#8ef0d0" opacity="0.8" />
    </g>
  );
}

export const EnglishCharacter: React.FC<EnglishCharacterProps> = ({
  id,
  mood = 'idle',
  size = 150,
  speaking = false,
  className = '',
  label
}) => {
  const meta = ENGLISH_CHARACTERS[id];
  return (
    <div
      className={`en-character ${className}`}
      style={{ width: size, height: Math.round(size * 1.42) }}
      role="img"
      aria-label={label ?? `${meta.name}, ${meta.role}`}
    >
      <svg viewBox="0 0 120 180" width="100%" height="100%" aria-hidden="true">
        {id === 'ollie' && <Ollie mood={mood} speaking={speaking} />}
        {id === 'mia' && <Mia mood={mood} speaking={speaking} />}
        {id === 'pip' && <Pip mood={mood} speaking={speaking} />}
        {id === 'robo' && <Robo mood={mood} speaking={speaking} />}
      </svg>
    </div>
  );
};