import React, { useEffect, useState } from 'react';
import { CharacterAsset, CharacterMood } from '../../data/familyWorlds';
import { resolveFamilySkinSrc, useFamilySkin } from '../../utils/familyAssets';

interface FamilyCharacterProps {
  character: CharacterAsset;
  mood?: CharacterMood;
  size?: number;
  animated?: boolean;
  className?: string;
}

interface FaceProps {
  mood: CharacterMood;
  cx: number;
  cy: number;
  gap?: number;
}

/** 表情眼睛：所有角色共用，待机/开心/惊讶/庆祝/思考五种状态 */
const FaceEyes: React.FC<FaceProps> = ({ mood, cx, cy, gap = 10 }) => {
  if (mood === 'happy' || mood === 'celebrate') {
    return (
      <g fill="none" stroke="#2d3142" strokeWidth="3.2" strokeLinecap="round">
        <path d={`M ${cx - gap - 4} ${cy + 2} Q ${cx - gap} ${cy - 4} ${cx - gap + 4} ${cy + 2}`} />
        <path d={`M ${cx + gap - 4} ${cy + 2} Q ${cx + gap} ${cy - 4} ${cx + gap + 4} ${cy + 2}`} />
      </g>
    );
  }
  if (mood === 'surprised') {
    return (
      <g>
        <circle cx={cx - gap} cy={cy} r="4.6" fill="#2d3142" />
        <circle cx={cx + gap} cy={cy} r="4.6" fill="#2d3142" />
        <circle cx={cx - gap - 1.5} cy={cy - 1.6} r="1.6" fill="#ffffff" />
        <circle cx={cx + gap - 1.5} cy={cy - 1.6} r="1.6" fill="#ffffff" />
      </g>
    );
  }
  if (mood === 'think') {
    return (
      <g>
        <circle cx={cx - gap} cy={cy + 1} r="3.1" fill="#2d3142" />
        <circle cx={cx + gap} cy={cy - 1} r="3.1" fill="#2d3142" />
        <circle cx={cx - gap - 1} cy={cy} r="1" fill="#ffffff" />
        <circle cx={cx + gap - 1} cy={cy - 2} r="1" fill="#ffffff" />
        <path
          d={`M ${cx - gap - 3} ${cy - 7} Q ${cx - gap} ${cy - 10} ${cx - gap + 5} ${cy - 8}`}
          fill="none"
          stroke="#2d3142"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    );
  }
  return (
    <g>
      <circle cx={cx - gap} cy={cy} r="3.2" fill="#2d3142" />
      <circle cx={cx + gap} cy={cy} r="3.2" fill="#2d3142" />
      <circle cx={cx - gap - 1} cy={cy - 1.1} r="1.1" fill="#ffffff" />
      <circle cx={cx + gap - 1} cy={cy - 1.1} r="1.1" fill="#ffffff" />
    </g>
  );
};

const FaceMouth: React.FC<{ mood: CharacterMood; cx: number; cy: number }> = ({ mood, cx, cy }) => {
  if (mood === 'surprised') {
    return <ellipse cx={cx} cy={cy} rx="4.2" ry="5.4" fill="#4a2f35" />;
  }
  if (mood === 'celebrate') {
    return (
      <g>
        <path d={`M ${cx - 7} ${cy - 2} Q ${cx} ${cy + 10} ${cx + 7} ${cy - 2} Z`} fill="#4a2f35" />
        <path d={`M ${cx - 3.5} ${cy + 4} Q ${cx} ${cy + 8} ${cx + 3.5} ${cy + 4} Z`} fill="#f48b94" />
      </g>
    );
  }
  if (mood === 'think') {
    return (
      <path
        d={`M ${cx - 4} ${cy + 2} Q ${cx} ${cy + 4} ${cx + 5} ${cy}`}
        fill="none"
        stroke="#4a2f35"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    );
  }
  return (
    <path
      d={`M ${cx - 6} ${cy} Q ${cx} ${cy + (mood === 'happy' ? 8 : 5)} ${cx + 6} ${cy}`}
      fill="none"
      stroke="#4a2f35"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  );
};

const Cheeks: React.FC<{ cx: number; cy: number; gap?: number }> = ({ cx, cy, gap = 18 }) => (
  <g fill="#f58fa3" opacity="0.5">
    <ellipse cx={cx - gap} cy={cy} rx="5.2" ry="3.2" />
    <ellipse cx={cx + gap} cy={cy} rx="5.2" ry="3.2" />
  </g>
);

const Star: React.FC<{ x: number; y: number; r?: number; fill: string; stroke?: string }> = ({
  x,
  y,
  r = 6,
  fill,
  stroke = '#c98a27'
}) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const rad = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    return `${(x + Math.cos(rad) * rr).toFixed(1)},${(y + Math.sin(rad) * rr).toFixed(1)}`;
  }).join(' ');
  return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />;
};

const PigArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* tail & feet */}
    <path d="M 34 82 q -10 -2 -7 -9 q 5 -4 8 2" fill="none" stroke={c.color} strokeWidth="5" strokeLinecap="round" />
    <ellipse cx="46" cy="102" rx="9" ry="6" fill="#e88aa4" />
    <ellipse cx="74" cy="102" rx="9" ry="6" fill="#e88aa4" />
    {/* body */}
    <ellipse cx="60" cy="82" rx="27" ry="22" fill={c.secondary} stroke="#ffffff" strokeWidth="2.5" />
    <path d="M 38 86 Q 60 96 82 86" fill="none" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
    {/* arms */}
    <path d="M 36 76 q -8 5 -3 11" fill="none" stroke={c.color} strokeWidth="6" strokeLinecap="round" />
    <path d="M 84 76 q 8 5 3 11" fill="none" stroke={c.color} strokeWidth="6" strokeLinecap="round" />
    {/* ears */}
    <path d="M 40 30 L 34 12 Q 47 15 50 26 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
    <path d="M 80 30 L 86 12 Q 73 15 70 26 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
    <path d="M 41 26 L 38 17 Q 45 19 47 25 Z" fill="#f58fa3" />
    <path d="M 79 26 L 82 17 Q 75 19 73 25 Z" fill="#f58fa3" />
    {/* head */}
    <circle cx="60" cy="45" r="26" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <FaceEyes mood={mood} cx={60} cy={40} gap={10} />
    <ellipse cx="60" cy="54" rx="12" ry="8.5" fill="#f48fa8" stroke="#e77695" strokeWidth="1.8" />
    <ellipse cx="55.5" cy="53.5" rx="1.8" ry="2.6" fill="#c7597b" />
    <ellipse cx="64.5" cy="53.5" rx="1.8" ry="2.6" fill="#c7597b" />
    <FaceMouth mood={mood} cx={60} cy={66} />
    <Cheeks cx={60} cy={50} gap={20} />
    {/* accessories */}
    {c.accessory === 'glasses' && (
      <g fill="none" stroke="#4c5a78" strokeWidth="2.2">
        <circle cx="50" cy="40" r="8.5" />
        <circle cx="70" cy="40" r="8.5" />
        <path d="M 58.5 40 L 61.5 40 M 41.5 39 L 35 36 M 78.5 39 L 85 36" />
      </g>
    )}
    {c.accessory === 'bow' && (
      <g transform="translate(78 22) rotate(18)">
        <path d="M 0 0 L -10 -6 L -10 6 Z" fill={c.accent} />
        <path d="M 0 0 L 10 -6 L 10 6 Z" fill={c.accent} />
        <circle cx="0" cy="0" r="3.2" fill="#f28a6f" />
      </g>
    )}
    {c.accessory === 'cap' && (
      <g>
        <path d="M 38 24 Q 60 2 82 24 Z" fill={c.secondary} stroke="#ffffff" strokeWidth="2" />
        <path d="M 78 24 Q 92 23 94 28 Q 82 30 76 28 Z" fill={c.secondary} stroke="#ffffff" strokeWidth="1.8" />
        <circle cx="60" cy="14" r="3" fill={c.accent} />
      </g>
    )}
  </g>
);

const MusicSpriteArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* floating note */}
    <g className="char-wing" transform="translate(94 18)">
      <path d="M 8 10 L 8 -12 L 20 -15 L 20 -9 L 12 -7 L 12 8" fill={c.accent} stroke="#b57c1f" strokeWidth="1.5" />
      <ellipse cx="6" cy="10" rx="5" ry="4" fill={c.accent} stroke="#b57c1f" strokeWidth="1.5" />
    </g>
    {/* feet */}
    <ellipse cx="46" cy="102" rx="10" ry="6" fill={c.accent} />
    <ellipse cx="74" cy="102" rx="10" ry="6" fill={c.accent} />
    {/* body */}
    <circle cx="60" cy="68" r="33" fill={c.color} stroke="#ffffff" strokeWidth="3" />
    <ellipse cx="60" cy="76" rx="22" ry="18" fill={c.secondary} opacity="0.85" />
    {/* headphones */}
    <path d="M 27 58 Q 60 8 93 58" fill="none" stroke="#45536d" strokeWidth="5" strokeLinecap="round" />
    <rect x="21" y="50" width="11" height="20" rx="5.5" fill={c.accent} stroke="#b57c1f" strokeWidth="1.8" />
    <rect x="88" y="50" width="11" height="20" rx="5.5" fill={c.accent} stroke="#b57c1f" strokeWidth="1.8" />
    {/* face */}
    <FaceEyes mood={mood} cx={60} cy={58} gap={11} />
    <FaceMouth mood={mood} cx={60} cy={72} />
    <Cheeks cx={60} cy={68} gap={20} />
    {c.accessory === 'bow' && (
      <g transform="translate(84 26) rotate(18)">
        <path d="M 0 0 L -9 -6 L -9 6 Z" fill={c.accent} />
        <path d="M 0 0 L 9 -6 L 9 6 Z" fill={c.accent} />
        <circle r="2.8" fill="#ffffff" />
      </g>
    )}
    {c.accessory === 'cap' && <path d="M 34 30 Q 60 8 86 30 Z" fill={c.accent} stroke="#b57c1f" strokeWidth="2" />}
    {c.accessory === 'star' && <Star x={60} y={27} r={8} fill={c.accent} />}
  </g>
);

const RescuePupArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* tail */}
    <path d={`M 86 84 q 16 -6 12 -18`} fill="none" stroke={c.color} strokeWidth="8" strokeLinecap="round" />
    {/* body */}
    <ellipse cx="60" cy="82" rx="26" ry="23" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <path d="M 42 88 L 42 103 M 78 88 L 78 103" stroke="#6b7b96" strokeWidth="7" strokeLinecap="round" />
    <ellipse cx="42" cy="104" rx="8" ry="5" fill="#5f6f88" />
    <ellipse cx="78" cy="104" rx="8" ry="5" fill="#5f6f88" />
    <Star x={60} y={80} r={8} fill={c.secondary} />
    {/* head */}
    <circle cx="60" cy="47" r="25" fill="#f6d8b8" stroke="#ffffff" strokeWidth="2.5" />
    {/* floppy ears */}
    <ellipse cx="36" cy="46" rx="10" ry="17" fill={c.color} transform="rotate(18 36 46)" />
    <ellipse cx="84" cy="46" rx="10" ry="17" fill={c.color} transform="rotate(-18 84 46)" />
    <ellipse cx="60" cy="57" rx="14" ry="11" fill="#fff7ec" />
    <FaceEyes mood={mood} cx={60} cy={43} gap={10} />
    <ellipse cx="60" cy="54" rx="4.8" ry="3.6" fill="#3d4354" />
    <FaceMouth mood={mood} cx={60} cy={63} />
    <Cheeks cx={60} cy={52} gap={20} />
    {/* helmet / cap */}
    {c.accessory === 'helmet' && (
      <g>
        <path d="M 35 35 Q 60 2 85 35 Z" fill={c.secondary} stroke="#ffffff" strokeWidth="2" />
        <path d="M 34 35 Q 60 43 86 35" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
        <Star x={60} y={25} r={5.5} fill={c.accent} />
      </g>
    )}
    {c.accessory === 'scarf' && (
      <g>
        <path d="M 39 66 Q 60 76 81 66 L 84 74 Q 60 85 36 74 Z" fill={c.accent} />
        <path d="M 78 74 L 88 88 L 78 86 L 72 74 Z" fill={c.accent} />
      </g>
    )}
    {c.accessory === 'medal' && (
      <g>
        <path d="M 38 68 Q 60 76 82 68" fill="none" stroke={c.accent} strokeWidth="5" strokeLinecap="round" />
        <circle cx="60" cy="73" r="5" fill="#ffffff" stroke={c.accent} strokeWidth="2" />
      </g>
    )}
  </g>
);

const MagicCatArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* tail */}
    <path d="M 88 84 q 15 -3 13 -16" fill="none" stroke={c.color} strokeWidth="8" strokeLinecap="round" />
    {/* feet */}
    <ellipse cx="44" cy="103" rx="12" ry="6.5" fill="#ffffff" stroke={c.color} strokeWidth="3" />
    <ellipse cx="76" cy="103" rx="12" ry="6.5" fill="#ffffff" stroke={c.color} strokeWidth="3" />
    {/* body */}
    <ellipse cx="60" cy="80" rx="27" ry="25" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <circle cx="60" cy="81" r="15" fill="#ffffff" />
    <Star x={60} y={81} r={9} fill={c.accent} />
    {/* pocket line */}
    <path d="M 48 80 Q 60 95 72 80" fill="none" stroke={c.color} strokeWidth="2.4" strokeLinecap="round" />
    {/* ears */}
    <path d="M 38 28 L 32 8 Q 46 11 50 24 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
    <path d="M 82 28 L 88 8 Q 74 11 70 24 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
    <path d="M 40 22 L 37 14 Q 44 16 46 21 Z" fill="#f7b2c4" />
    <path d="M 80 22 L 83 14 Q 76 16 74 21 Z" fill="#f7b2c4" />
    {/* head */}
    <circle cx="60" cy="46" r="26" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="60" cy="51" rx="20" ry="18" fill="#ffffff" />
    <FaceEyes mood={mood} cx={60} cy={43} gap={10} />
    <ellipse cx="60" cy="51" rx="3.2" ry="2.4" fill="#3d4354" />
    <FaceMouth mood={mood} cx={60} cy={61} />
    {/* whiskers */}
    <path d="M 38 48 L 24 45 M 38 52 L 25 55 M 82 48 L 96 45 M 82 52 L 95 55" stroke="#3d4354" strokeWidth="1.8" strokeLinecap="round" />
    <Cheeks cx={60} cy={54} gap={18} />
    {/* collar + star */}
    <path d="M 40 66 Q 60 74 80 66" fill="none" stroke={c.accent} strokeWidth="5" strokeLinecap="round" />
    <Star x={60} y={71} r={6} fill={c.accent} />
    {c.accessory === 'star' && (
      <g className="char-wing">
        <path d="M 60 16 L 60 6" stroke="#5c9ee8" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="60" cy="5" rx="8" ry="2.6" fill={c.accent} />
      </g>
    )}
  </g>
);

const MagicBunnyArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* ears */}
    <ellipse cx="46" cy="22" rx="9" ry="24" fill={c.color} stroke="#e7d7cf" strokeWidth="2.4" transform="rotate(-10 46 22)" />
    <ellipse cx="74" cy="22" rx="9" ry="24" fill={c.color} stroke="#e7d7cf" strokeWidth="2.4" transform="rotate(10 74 22)" />
    <ellipse cx="46" cy="23" rx="4" ry="16" fill={c.secondary} transform="rotate(-10 46 23)" />
    <ellipse cx="74" cy="23" rx="4" ry="16" fill={c.secondary} transform="rotate(10 74 23)" />
    {/* feet & body */}
    <ellipse cx="46" cy="104" rx="11" ry="6" fill={c.color} stroke="#e7d7cf" strokeWidth="2.4" />
    <ellipse cx="74" cy="104" rx="11" ry="6" fill={c.color} stroke="#e7d7cf" strokeWidth="2.4" />
    <ellipse cx="60" cy="83" rx="24" ry="22" fill={c.color} stroke="#e7d7cf" strokeWidth="2.4" />
    <path d="M 48 76 L 60 88 L 72 76" fill="none" stroke={c.accent} strokeWidth="3" strokeLinecap="round" />
    {/* head */}
    <circle cx="60" cy="48" r="24" fill={c.color} stroke="#e7d7cf" strokeWidth="2.4" />
    <FaceEyes mood={mood} cx={60} cy={45} gap={10} />
    <ellipse cx="60" cy="53" rx="3" ry="2.2" fill="#e58fa3" />
    <FaceMouth mood={mood} cx={60} cy={59} />
    <Cheeks cx={60} cy={55} gap={18} />
    {c.accessory === 'cap' && (
      <g>
        <path d="M 40 28 Q 60 10 80 28 Z" fill={c.accent} stroke="#ffffff" strokeWidth="2" />
        <path d="M 60 14 Q 78 12 88 20 Q 74 22 64 20 Z" fill={c.accent} stroke="#ffffff" strokeWidth="1.6" />
        <Star x={60} y={22} r={4.5} fill="#ffe08a" />
      </g>
    )}
  </g>
);

const CatArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* tail */}
    <path d="M 86 88 q 18 -2 18 -20 q 0 -12 -9 -12" fill="none" stroke={c.color} strokeWidth="9" strokeLinecap="round" />
    {/* body */}
    <ellipse cx="62" cy="83" rx="26" ry="23" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="62" cy="86" rx="14" ry="15" fill={c.secondary} />
    <ellipse cx="46" cy="104" rx="10" ry="5.5" fill={c.secondary} stroke={c.color} strokeWidth="2.4" />
    <ellipse cx="78" cy="104" rx="10" ry="5.5" fill={c.secondary} stroke={c.color} strokeWidth="2.4" />
    {/* ears */}
    <path d="M 38 30 L 33 9 Q 48 13 52 26 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" />
    <path d="M 78 30 L 83 9 Q 68 13 64 26 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" />
    <path d="M 40 24 L 38 15 Q 45 17 47 23 Z" fill="#f3b6c3" />
    <path d="M 76 24 L 78 15 Q 71 17 69 23 Z" fill="#f3b6c3" />
    {/* head */}
    <circle cx="58" cy="47" r="25" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="58" cy="56" rx="14" ry="11" fill={c.secondary} />
    <FaceEyes mood={mood} cx={58} cy={43} gap={10} />
    <path d="M 55 51 L 61 51 L 58 55 Z" fill="#d9778b" />
    <FaceMouth mood={mood} cx={58} cy={63} />
    <Cheeks cx={58} cy={55} gap={19} />
    <path d="M 36 52 L 21 48 M 36 56 L 22 59 M 80 52 L 95 48 M 80 56 L 94 59" stroke="#3d4354" strokeWidth="1.8" strokeLinecap="round" />
    {c.accessory === 'scarf' && (
      <g>
        <path d="M 38 68 Q 59 77 80 68 L 82 76 Q 59 86 36 76 Z" fill={c.accent} />
        <path d="M 76 76 L 85 90 L 75 88 L 70 76 Z" fill={c.accent} />
      </g>
    )}
  </g>
);

const MouseArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* tail */}
    <path d="M 38 90 q -18 2 -16 14 q 2 7 9 5" fill="none" stroke="#d69a77" strokeWidth="4.5" strokeLinecap="round" />
    {/* ears */}
    <circle cx="38" cy="34" r="14" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <circle cx="82" cy="34" r="14" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <circle cx="38" cy="34" r="8" fill="#f4b6b6" />
    <circle cx="82" cy="34" r="8" fill="#f4b6b6" />
    {/* body */}
    <ellipse cx="60" cy="82" rx="22" ry="22" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="60" cy="84" rx="13" ry="14" fill={c.secondary} />
    <ellipse cx="48" cy="103" rx="8" ry="5" fill="#f0c9a8" stroke={c.color} strokeWidth="2" />
    <ellipse cx="72" cy="103" rx="8" ry="5" fill="#f0c9a8" stroke={c.color} strokeWidth="2" />
    {/* head */}
    <circle cx="60" cy="48" r="23" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="60" cy="56" rx="13" ry="10" fill={c.secondary} />
    <FaceEyes mood={mood} cx={60} cy={44} gap={9} />
    <ellipse cx="60" cy="52" rx="3.4" ry="2.6" fill="#4a2f35" />
    <FaceMouth mood={mood} cx={60} cy={62} />
    <Cheeks cx={60} cy={55} gap={17} />
    <path d="M 40 55 L 26 52 M 40 59 L 27 62 M 80 55 L 94 52 M 80 59 L 93 62" stroke="#4a2f35" strokeWidth="1.7" strokeLinecap="round" />
    {/* little cheese wedge */}
    <g className="char-wing" transform="translate(83 76) rotate(8)">
      <path d="M 0 12 L 22 4 L 22 16 Z" fill="#ffd166" stroke="#c98a27" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="10" cy="11" r="2" fill="#e9a93a" />
      <circle cx="16" cy="13" r="1.5" fill="#e9a93a" />
    </g>
  </g>
);

const DragonArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* cloud */}
    <g fill="#ffffff" opacity="0.8">
      <ellipse cx="30" cy="96" rx="16" ry="8" />
      <ellipse cx="44" cy="100" rx="14" ry="7" />
      <ellipse cx="84" cy="96" rx="16" ry="8" />
    </g>
    {/* body */}
    <path d="M 22 90 Q 38 68 56 86 T 96 84" fill="none" stroke={c.color} strokeWidth="16" strokeLinecap="round" />
    <path d="M 22 90 Q 38 68 56 86 T 96 84" fill="none" stroke={c.secondary} strokeWidth="6" strokeLinecap="round" strokeDasharray="2 9" />
    {/* horns */}
    <path d="M 48 24 Q 42 10 32 12 M 72 24 Q 78 10 88 12" fill="none" stroke={c.accent} strokeWidth="4.5" strokeLinecap="round" />
    <path d="M 36 14 L 30 7 M 84 14 L 90 7" stroke={c.accent} strokeWidth="3" strokeLinecap="round" />
    {/* head */}
    <circle cx="60" cy="46" r="25" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="72" cy="52" rx="13" ry="9" fill={c.secondary} stroke="#ffffff" strokeWidth="2" />
    <FaceEyes mood={mood} cx={55} cy={42} gap={9} />
    <path d="M 75 50 Q 82 52 88 49 M 76 56 Q 84 58 90 55" fill="none" stroke="#7a5a3a" strokeWidth="2" strokeLinecap="round" />
    <FaceMouth mood={mood} cx={58} cy={58} />
    <Cheeks cx={52} cy={52} gap={14} />
    {/* mane */}
    <path d="M 40 28 L 32 34 L 42 38 L 34 46" fill="none" stroke={c.accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    {c.accessory === 'crown' && <Star x={60} y={19} r={8} fill={c.accent} />}
  </g>
);

const GriffinArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* tail */}
    <path d="M 86 82 q 16 -4 16 -16 q 0 -5 -5 -6" fill="none" stroke={c.color} strokeWidth="7" strokeLinecap="round" />
    {/* body */}
    <ellipse cx="62" cy="82" rx="27" ry="19" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <path d="M 45 92 L 43 104 M 60 96 L 59 105 M 78 92 L 79 104" stroke="#b9823f" strokeWidth="6" strokeLinecap="round" />
    <ellipse cx="42" cy="105" rx="8" ry="4.5" fill="#8f6230" />
    <ellipse cx="58" cy="106" rx="8" ry="4.5" fill="#8f6230" />
    <ellipse cx="80" cy="105" rx="8" ry="4.5" fill="#8f6230" />
    {/* wing */}
    <g className="char-wing">
      <path d="M 68 68 Q 92 36 104 62 Q 96 58 94 70 Q 86 64 84 76 Q 76 70 72 82 Z" fill={c.accent} stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M 80 66 Q 90 58 98 62 M 78 74 Q 86 68 92 70" fill="none" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
    </g>
    {/* head */}
    <circle cx="50" cy="44" r="21" fill={c.secondary} stroke="#ffffff" strokeWidth="2.5" />
    {/* eagle beak */}
    <path d="M 30 44 L 14 49 L 32 54 Z" fill={c.accent} stroke="#b9823f" strokeWidth="2" strokeLinejoin="round" />
    <path d="M 32 44 L 22 34 Q 24 42 30 46 Z" fill={c.color} stroke="#ffffff" strokeWidth="1.8" />
    {/* head tuft */}
    <path d="M 56 24 Q 60 12 68 14 Q 62 20 62 26" fill={c.color} stroke="#ffffff" strokeWidth="1.8" />
    <FaceEyes mood={mood} cx={50} cy={42} gap={8} />
    <FaceMouth mood={mood} cx={42} cy={58} />
    <Cheeks cx={50} cy={50} gap={14} />
  </g>
);

const NinefoxArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* nine tails fan */}
    <g className="char-wing">
      {[-52, -34, -17, 17, 34, 52].map((ang, i) => (
        <g key={i} transform={`rotate(${ang} 68 82)`}>
          <path d={`M 68 82 Q 82 62 94 44 Q 88 66 78 82 Z`} fill={i % 2 === 0 ? c.color : c.secondary} stroke="#ffffff" strokeWidth="1.8" />
          <circle cx="93" cy="46" r="3.2" fill={c.accent} />
        </g>
      ))}
    </g>
    {/* body */}
    <ellipse cx="58" cy="84" rx="21" ry="21" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="58" cy="86" rx="12" ry="13" fill={c.secondary} />
    <ellipse cx="47" cy="104" rx="8" ry="4.5" fill={c.secondary} stroke={c.color} strokeWidth="2" />
    <ellipse cx="69" cy="104" rx="8" ry="4.5" fill={c.secondary} stroke={c.color} strokeWidth="2" />
    {/* head */}
    <path d="M 35 30 L 31 10 Q 43 14 47 27 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" />
    <path d="M 71 30 L 75 10 Q 63 14 59 27 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" />
    <path d="M 36 23 L 34 15 Q 40 17 42 23 Z" fill="#f4b6b6" />
    <path d="M 70 23 L 72 15 Q 66 17 64 23 Z" fill="#f4b6b6" />
    <circle cx="53" cy="47" r="23" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="53" cy="56" rx="13" ry="10" fill={c.secondary} />
    <FaceEyes mood={mood} cx={53} cy={43} gap={9} />
    <path d="M 50 51 L 56 51 L 53 55 Z" fill="#7a4b3a" />
    <FaceMouth mood={mood} cx={53} cy={63} />
    <Cheeks cx={53} cy={55} gap={17} />
    <path d="M 40 58 L 27 60 M 40 63 L 29 68 M 66 58 L 79 60 M 66 63 L 77 68" stroke={c.color} strokeWidth="2" strokeLinecap="round" />
  </g>
);

const KunpengArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* wings */}
    <g className="char-wing">
      <path d="M 52 70 Q 22 20 8 52 Q 24 46 26 62 Q 38 54 42 74 Z" fill={c.secondary} stroke="#ffffff" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M 68 70 Q 98 20 112 52 Q 96 46 94 62 Q 82 54 78 74 Z" fill={c.secondary} stroke="#ffffff" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M 22 48 Q 34 48 40 62 M 98 48 Q 86 48 80 62" fill="none" stroke={c.color} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    </g>
    {/* tail */}
    <path d="M 88 84 L 108 74 L 102 86 L 110 94 L 88 94 Z" fill={c.accent} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
    {/* body */}
    <ellipse cx="58" cy="82" rx="34" ry="23" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="52" cy="86" rx="22" ry="12" fill={c.secondary} opacity="0.75" />
    <path d="M 38 78 Q 46 84 54 78 M 52 88 Q 60 94 68 88" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    {/* eye & smile */}
    <FaceEyes mood={mood} cx={38} cy={74} gap={10} />
    <FaceMouth mood={mood} cx={48} cy={92} />
    <Cheeks cx={46} cy={86} gap={15} />
    <Star x={34} y={58} r={6} fill={c.accent} />
  </g>
);

const DangkangArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* grain stalk */}
    <g className="char-wing" transform="translate(88 42) rotate(18)">
      <path d="M 6 36 Q 4 16 8 0" fill="none" stroke="#d8a44e" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="2" cy="6" rx="4" ry="6" fill="#ffd166" transform="rotate(-28 2 6)" />
      <ellipse cx="12" cy="12" rx="4" ry="6" fill="#ffd166" transform="rotate(28 12 12)" />
      <ellipse cx="2" cy="18" rx="4" ry="6" fill="#ffd166" transform="rotate(-28 2 18)" />
      <ellipse cx="12" cy="24" rx="4" ry="6" fill="#ffd166" transform="rotate(28 12 24)" />
    </g>
    {/* feet */}
    <ellipse cx="46" cy="103" rx="9" ry="5.5" fill="#8f6230" />
    <ellipse cx="74" cy="103" rx="9" ry="5.5" fill="#8f6230" />
    {/* body */}
    <ellipse cx="60" cy="82" rx="27" ry="22" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="60" cy="86" rx="15" ry="14" fill={c.secondary} />
    {/* ears */}
    <ellipse cx="37" cy="32" rx="8" ry="14" fill={c.color} stroke="#ffffff" strokeWidth="2" transform="rotate(20 37 32)" />
    <ellipse cx="83" cy="32" rx="8" ry="14" fill={c.color} stroke="#ffffff" strokeWidth="2" transform="rotate(-20 83 32)" />
    {/* head */}
    <circle cx="60" cy="48" r="24" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="60" cy="58" rx="13" ry="9" fill={c.secondary} stroke="#ffffff" strokeWidth="2" />
    <ellipse cx="55" cy="58" rx="2.2" ry="3" fill="#8f6230" />
    <ellipse cx="65" cy="58" rx="2.2" ry="3" fill="#8f6230" />
    {/* tusks */}
    <path d="M 46 62 Q 39 58 38 62 Q 42 68 49 66 Z" fill="#fff8e7" stroke="#b6a27b" strokeWidth="1.5" />
    <path d="M 74 62 Q 81 58 82 62 Q 78 68 71 66 Z" fill="#fff8e7" stroke="#b6a27b" strokeWidth="1.5" />
    <FaceEyes mood={mood} cx={60} cy={44} gap={10} />
    <Cheeks cx={60} cy={55} gap={19} />
    {c.accessory === 'star' && <Star x={60} y={25} r={7} fill={c.accent} />}
  </g>
);

const BifangArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => (
  <g>
    {/* flame tail */}
    <g className="char-wing">
      <path d="M 82 80 Q 104 66 106 46 Q 95 56 92 66 Q 90 54 82 48 Q 82 66 74 76 Z" fill={c.accent} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M 88 76 Q 98 64 98 54" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    </g>
    {/* wing */}
    <g className="char-wing">
      <path d="M 58 70 Q 38 44 26 60 Q 38 62 40 74 Q 48 70 52 82 Z" fill={c.secondary} stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
    </g>
    {/* body */}
    <ellipse cx="62" cy="80" rx="24" ry="22" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <ellipse cx="62" cy="84" rx="13" ry="13" fill={c.secondary} />
    {/* one leg */}
    <path d="M 62 98 L 62 108 M 56 108 L 68 108" stroke="#c97a3f" strokeWidth="3.5" strokeLinecap="round" />
    {/* head */}
    <circle cx="60" cy="44" r="21" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
    <path d="M 42 42 L 24 47 L 42 52 Z" fill={c.accent} stroke="#b9823f" strokeWidth="2" strokeLinejoin="round" />
    {/* crest flames */}
    <path d="M 56 24 Q 58 8 68 10 Q 64 18 66 26 M 68 25 Q 78 14 84 22 Q 76 25 74 32" fill={c.accent} stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" />
    <FaceEyes mood={mood} cx={58} cy={41} gap={8} />
    <FaceMouth mood={mood} cx={52} cy={56} />
    <Cheeks cx={56} cy={50} gap={13} />
  </g>
);

const MythCreatureArt: React.FC<{ c: CharacterAsset; mood: CharacterMood }> = ({ c, mood }) => {
  switch (c.art) {
    case 'centaur':
      return (
        <g>
          <ellipse cx="66" cy="82" rx="31" ry="17" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
          <path d="M 45 94 L 43 106 M 58 97 L 57 107 M 76 96 L 77 107 M 88 92 L 91 104" stroke={c.color} strokeWidth="6" strokeLinecap="round" />
          <path d="M 92 76 Q 108 70 108 58" fill="none" stroke={c.accent} strokeWidth="6" strokeLinecap="round" />
          <path d="M 54 70 Q 48 56 54 48 L 66 48 Q 72 60 66 70 Z" fill={c.secondary} stroke="#ffffff" strokeWidth="2.2" />
          <circle cx="58" cy="38" r="17" fill={c.secondary} stroke="#ffffff" strokeWidth="2.4" />
          <path d="M 44 30 Q 50 16 62 20" fill="none" stroke={c.color} strokeWidth="5" strokeLinecap="round" />
          <FaceEyes mood={mood} cx={58} cy={37} gap={7} />
          <FaceMouth mood={mood} cx={52} cy={48} />
          <Cheeks cx={58} cy={45} gap={12} />
        </g>
      );
    case 'squirrel':
      return (
        <g>
          <path d="M 78 76 Q 108 62 102 38 Q 96 20 82 30 Q 96 38 92 54 Q 88 66 72 66 Z" fill={c.accent} stroke="#ffffff" strokeWidth="2.2" />
          <ellipse cx="56" cy="82" rx="22" ry="24" fill={c.color} stroke="#ffffff" strokeWidth="2.4" />
          <ellipse cx="52" cy="87" rx="13" ry="15" fill={c.secondary} />
          <ellipse cx="44" cy="104" rx="8" ry="4.5" fill="#8f6230" />
          <ellipse cx="66" cy="104" rx="8" ry="4.5" fill="#8f6230" />
          <circle cx="54" cy="45" r="21" fill={c.color} stroke="#ffffff" strokeWidth="2.4" />
          <path d="M 38 31 L 34 16 Q 44 20 46 28 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" />
          <path d="M 68 31 L 74 16 Q 62 20 60 28 Z" fill={c.color} stroke="#ffffff" strokeWidth="2" />
          <ellipse cx="54" cy="54" rx="12" ry="9" fill={c.secondary} />
          <FaceEyes mood={mood} cx={54} cy={42} gap={8} />
          <path d="M 51 50 L 57 50 L 54 54 Z" fill="#7a4b3a" />
          <FaceMouth mood={mood} cx={54} cy={60} />
        </g>
      );
    case 'sleipnir':
      return (
        <g>
          <ellipse cx="62" cy="74" rx="32" ry="17" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
          <g stroke={c.color} strokeWidth="5.5" strokeLinecap="round">
            <path d="M 40 88 L 36 106" /><path d="M 48 90 L 45 108" />
            <path d="M 58 91 L 55 108" /><path d="M 68 90 L 67 108" />
            <path d="M 78 88 L 80 106" /><path d="M 86 85 L 90 102" />
          </g>
          <path d="M 92 66 Q 100 48 92 34" fill="none" stroke={c.color} strokeWidth="13" strokeLinecap="round" />
          <ellipse cx="88" cy="38" rx="15" ry="12" fill={c.secondary} stroke="#ffffff" strokeWidth="2.2" />
          <path d="M 96 26 L 100 14 L 104 28 Z" fill={c.accent} stroke="#ffffff" strokeWidth="1.8" />
          <FaceEyes mood={mood} cx={88} cy={36} gap={6} />
          <FaceMouth mood={mood} cx={96} cy={44} />
          <path d="M 30 72 Q 14 62 18 48" fill="none" stroke={c.accent} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case 'sphinx':
      return (
        <g>
          <ellipse cx="68" cy="84" rx="30" ry="17" fill={c.color} stroke="#ffffff" strokeWidth="2.4" />
          <path d="M 46 94 L 45 106 M 62 97 L 61 107 M 82 95 L 84 106" stroke={c.color} strokeWidth="6" strokeLinecap="round" />
          <path d="M 92 80 Q 104 72 102 60" fill="none" stroke={c.accent} strokeWidth="5" strokeLinecap="round" />
          <circle cx="52" cy="44" r="21" fill={c.secondary} stroke="#ffffff" strokeWidth="2.4" />
          <path d="M 31 38 Q 28 22 40 20 L 64 20 Q 76 22 73 38 L 68 34 L 64 46 L 56 34 L 46 46 L 40 34 Z" fill={c.accent} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
          <path d="M 38 30 L 66 30 M 40 24 L 64 24" stroke={c.secondary} strokeWidth="2.5" />
          <FaceEyes mood={mood} cx={52} cy={43} gap={8} />
          <FaceMouth mood={mood} cx={52} cy={56} />
        </g>
      );
    case 'scarab':
      return (
        <g>
          <ellipse cx="58" cy="76" rx="30" ry="26" fill={c.color} stroke="#ffffff" strokeWidth="2.5" />
          <path d="M 58 50 L 58 102" stroke={c.secondary} strokeWidth="3" />
          <path d="M 58 60 Q 38 50 30 62 M 58 60 Q 78 50 86 62" fill="none" stroke={c.accent} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="58" cy="42" r="16" fill={c.secondary} stroke="#ffffff" strokeWidth="2.2" />
          <path d="M 48 28 Q 44 16 36 12 M 68 28 Q 72 16 80 12" fill="none" stroke={c.accent} strokeWidth="3" strokeLinecap="round" />
          <FaceEyes mood={mood} cx={58} cy={41} gap={6} />
          <FaceMouth mood={mood} cx={58} cy={50} />
        </g>
      );
    case 'kappa':
      return (
        <g>
          <ellipse cx="60" cy="80" rx="26" ry="23" fill={c.color} stroke="#ffffff" strokeWidth="2.4" />
          <ellipse cx="60" cy="82" rx="18" ry="16" fill={c.secondary} opacity="0.7" />
          <ellipse cx="48" cy="103" rx="8" ry="4.5" fill={c.accent} />
          <ellipse cx="72" cy="103" rx="8" ry="4.5" fill={c.accent} />
          <circle cx="58" cy="44" r="19" fill={c.color} stroke="#ffffff" strokeWidth="2.4" />
          <ellipse cx="58" cy="52" rx="9" ry="6" fill={c.accent} />
          <ellipse cx="58" cy="25" rx="13" ry="4" fill={c.secondary} stroke={c.color} strokeWidth="2" />
          <FaceEyes mood={mood} cx={58} cy={40} gap={8} />
          <FaceMouth mood={mood} cx={58} cy={56} />
        </g>
      );
    case 'nessie':
      return (
        <g>
          <path d="M 12 102 Q 34 86 58 96 Q 82 106 108 92" fill="none" stroke={c.accent} strokeWidth="4" strokeLinecap="round" />
          <path d="M 72 92 Q 66 62 58 46 Q 52 32 60 24" fill="none" stroke={c.color} strokeWidth="18" strokeLinecap="round" />
          <ellipse cx="56" cy="30" rx="18" ry="13" fill={c.secondary} stroke="#ffffff" strokeWidth="2.2" />
          <path d="M 40 22 L 34 12 M 72 22 L 78 12" stroke={c.accent} strokeWidth="3.5" strokeLinecap="round" />
          <FaceEyes mood={mood} cx={56} cy={28} gap={7} />
          <FaceMouth mood={mood} cx={48} cy={36} />
          <ellipse cx="30" cy="98" rx="14" ry="6" fill={c.color} opacity="0.6" />
        </g>
      );
    case 'mermaid':
      return (
        <g>
          <path d="M 62 82 Q 82 92 92 108 Q 72 108 58 98 Q 46 108 26 108 Q 40 90 58 82 Z" fill={c.accent} stroke="#ffffff" strokeWidth="2.2" />
          <path d="M 60 58 Q 44 70 48 86 L 72 86 Q 76 68 60 58 Z" fill={c.color} stroke="#ffffff" strokeWidth="2.2" />
          <circle cx="60" cy="42" r="20" fill={c.secondary} stroke="#ffffff" strokeWidth="2.4" />
          <path d="M 40 40 Q 38 18 58 18 Q 80 18 80 42 Q 72 30 62 32 Q 50 34 40 40 Z" fill={c.color} />
          <FaceEyes mood={mood} cx={60} cy={41} gap={8} />
          <FaceMouth mood={mood} cx={60} cy={53} />
          <Cheeks cx={60} cy={49} gap={13} />
          <path d="M 46 74 Q 60 82 74 74" fill="none" stroke={c.secondary} strokeWidth="3" />
        </g>
      );
    default:
      return null;
  }
};

function OriginalArt({ character, mood }: { character: CharacterAsset; mood: CharacterMood }) {
  switch (character.art) {
    case 'pig':
      return <PigArt c={character} mood={mood} />;
    case 'music-sprite':
      return <MusicSpriteArt c={character} mood={mood} />;
    case 'rescue-pup':
      return <RescuePupArt c={character} mood={mood} />;
    case 'magic-cat':
      return <MagicCatArt c={character} mood={mood} />;
    case 'magic-bunny':
      return <MagicBunnyArt c={character} mood={mood} />;
    case 'cat':
      return <CatArt c={character} mood={mood} />;
    case 'mouse':
      return <MouseArt c={character} mood={mood} />;
    case 'dragon':
      return <DragonArt c={character} mood={mood} />;
    case 'griffin':
      return <GriffinArt c={character} mood={mood} />;
    case 'ninefox':
      return <NinefoxArt c={character} mood={mood} />;
    case 'kunpeng':
      return <KunpengArt c={character} mood={mood} />;
    case 'dangkang':
      return <DangkangArt c={character} mood={mood} />;
    case 'bifang':
      return <BifangArt c={character} mood={mood} />;
    case 'centaur':
    case 'squirrel':
    case 'sleipnir':
    case 'sphinx':
    case 'scarab':
    case 'kappa':
    case 'nessie':
    case 'mermaid':
      return <MythCreatureArt c={character} mood={mood} />;
    default:
      return <PigArt c={character} mood={mood} />;
  }
}

export const FamilyCharacter: React.FC<FamilyCharacterProps> = ({
  character,
  mood = 'idle',
  size = 120,
  animated = true,
  className = ''
}) => {
  const [customFailed, setCustomFailed] = useState(false);
  // V2.3.2：家庭角色素材只来自本机 IndexedDB（家长面板导入）。
  // 旧的 public/family-assets 路径在公开构建中不存在，若继续探测会产生 404 与破图，已彻底移除。
  const familySkin = useFamilySkin(character.id);

  useEffect(() => {
    setCustomFailed(false);
  }, [character.id, mood, familySkin?.updatedAt]);

  const skinSrc = resolveFamilySkinSrc(familySkin || undefined, mood);
  const customSrc = skinSrc;
  const useCustom = !customFailed && Boolean(customSrc);

  return (
    <div
      className={`family-character mood-${mood} ${animated ? 'is-animated' : ''} ${className}`.trim()}
      style={{ width: size, height: size }}
      data-testid={`family-character-${character.id}`}
      data-character-id={character.id}
      data-art={character.art}
      data-mood={mood}
      data-skin={useCustom ? (skinSrc ? 'family' : 'custom') : 'original'}
      aria-label={character.name}
      title={`${character.name} · ${character.role}`}
    >
      {useCustom ? (
        <img
          src={customSrc ?? undefined}
          alt={character.name}
          draggable={false}
          onError={() => setCustomFailed(true)}
        />
      ) : (
        <svg
          viewBox="0 0 120 120"
          className="family-character-svg"
          role="img"
          aria-label={character.name}
        >
          <OriginalArt character={character} mood={mood} />
        </svg>
      )}
    </div>
  );
};