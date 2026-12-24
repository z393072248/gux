import React, { useEffect, useState } from 'react';
import { CharacterMood, getFamilyWorld } from '../../data/familyWorlds';
import { ModuleId, ModuleMeta } from '../../types/curriculum';
import { FamilyCharacter } from './FamilyCharacter';
import { soundEngine } from '../../utils/sound';

interface WorldStageProps {
  moduleMeta: ModuleMeta;
  completedCount: number;
  totalCount: number;
}

const StageScenery: React.FC<{ worldId: ModuleId }> = ({ worldId }) => {
  if (worldId === 'number') {
    return (
      <svg className="world-stage-backdrop" viewBox="0 0 640 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="640" height="180" fill="#fff0f4" />
        <circle cx="560" cy="34" r="26" fill="#ffe3a3" />
        <path d="M 0 130 Q 120 82 260 124 T 640 112 L 640 180 L 0 180 Z" fill="#ffd7e4" />
        <path d="M 0 148 Q 180 114 360 146 T 640 138 L 640 180 L 0 180 Z" fill="#f8b9cd" />
        <ellipse cx="118" cy="150" rx="78" ry="18" fill="#ffffff" opacity="0.72" />
        <g fill="#ffffff" opacity="0.85">
          <ellipse cx="312" cy="44" rx="34" ry="12" />
          <ellipse cx="288" cy="49" rx="18" ry="9" />
          <ellipse cx="336" cy="50" rx="20" ry="8" />
        </g>
        <g transform="translate(500 138)">
          <ellipse cx="0" cy="8" rx="34" ry="8" fill="#e7a5ba" opacity="0.45" />
          <rect x="-22" y="-8" width="44" height="12" rx="5" fill="#ffffff" stroke="#e56a8c" strokeWidth="2" />
          <circle cx="-10" cy="-13" r="8" fill="#ffd166" stroke="#d99a2b" strokeWidth="2" />
          <circle cx="8" cy="-13" r="8" fill="#f7a8bd" stroke="#d97592" strokeWidth="2" />
        </g>
      </svg>
    );
  }
  if (worldId === 'pattern') {
    return (
      <svg className="world-stage-backdrop" viewBox="0 0 640 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="640" height="180" fill="#eef8df" />
        <circle cx="560" cy="36" r="26" fill="#ffe58a" />
        <path d="M 0 142 Q 160 102 320 138 T 640 124 L 640 180 L 0 180 Z" fill="#cfe8b3" />
        <path d="M 0 160 Q 200 130 400 158 T 640 148 L 640 180 L 0 180 Z" fill="#b6dd95" />
        <g>
          <rect x="62" y="62" width="10" height="84" rx="5" fill="#9b7a54" />
          <circle cx="67" cy="58" r="28" fill="#7fc16c" />
          <circle cx="46" cy="70" r="18" fill="#92d17a" />
          <circle cx="88" cy="70" r="18" fill="#6fb660" />
          <rect x="576" y="72" width="9" height="74" rx="4.5" fill="#9b7a54" />
          <circle cx="580" cy="68" r="24" fill="#7fc16c" />
        </g>
        <g fill="#6aa84f" opacity="0.55">
          <text x="170" y="52" fontSize="30" fontWeight="800">♪</text>
          <text x="390" y="42" fontSize="25" fontWeight="800">♫</text>
          <text x="458" y="72" fontSize="22" fontWeight="800">♪</text>
        </g>
      </svg>
    );
  }
  if (worldId === 'logic') {
    return (
      <svg className="world-stage-backdrop" viewBox="0 0 640 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="640" height="180" fill="#f0ecff" />
        <circle cx="544" cy="38" r="24" fill="#ffe3a3" />
        <path d="M 0 148 Q 180 122 360 146 T 640 134 L 640 180 L 0 180 Z" fill="#d9d1f7" />
        <g fill="#b8a9ea">
          <rect x="76" y="72" width="46" height="78" />
          <path d="M 68 76 L 99 42 L 130 76 Z" />
          <rect x="516" y="64" width="52" height="86" />
          <path d="M 508 68 L 542 30 L 576 68 Z" />
        </g>
        <g fill="#a594df" opacity="0.75">
          <rect x="138" y="98" width="38" height="52" />
          <rect x="470" y="100" width="38" height="50" />
        </g>
        <g transform="translate(542 44)">
          <path d="M 0 0 L 0 -30" stroke="#8b79cf" strokeWidth="3" />
          <path d="M 0 -30 L 26 -22 L 0 -14 Z" fill="#ef6f6c" />
        </g>
        <g transform="translate(99 48)">
          <path d="M 0 0 L 0 -26" stroke="#8b79cf" strokeWidth="3" />
          <path d="M 0 -26 L 22 -19 L 0 -12 Z" fill="#ffd166" />
        </g>
      </svg>
    );
  }
  if (worldId === 'space') {
    return (
      <svg className="world-stage-backdrop" viewBox="0 0 640 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="640" height="180" fill="#27345e" />
        <circle cx="580" cy="30" r="40" fill="#3c4e86" opacity="0.45" />
        <g fill="#ffffff">
          <circle cx="46" cy="28" r="2.5" opacity="0.9" />
          <circle cx="128" cy="52" r="1.8" opacity="0.75" />
          <circle cx="238" cy="24" r="2" opacity="0.8" />
          <circle cx="356" cy="40" r="2.4" opacity="0.85" />
          <circle cx="462" cy="26" r="1.8" opacity="0.7" />
          <circle cx="506" cy="70" r="2.2" opacity="0.8" />
          <circle cx="592" cy="98" r="2" opacity="0.7" />
          <circle cx="80" cy="88" r="1.6" opacity="0.65" />
        </g>
        <circle cx="540" cy="44" r="20" fill="#ffcf7a" />
        <ellipse cx="540" cy="44" rx="34" ry="8" fill="none" stroke="#ffd9a3" strokeWidth="3" opacity="0.8" transform="rotate(-18 540 44)" />
        <circle cx="132" cy="58" r="17" fill="#7ec3e8" />
        <path d="M 0 154 Q 150 120 310 152 T 640 138 L 640 180 L 0 180 Z" fill="#3a4b7f" opacity="0.85" />
        <path d="M 400 154 Q 470 128 540 150 T 640 146" fill="none" stroke="#ffe08a" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  if (worldId === 'life') {
    return (
      <svg className="world-stage-backdrop" viewBox="0 0 640 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="640" height="180" fill="#fff8e8" />
        <g stroke="#f2dfbf" strokeWidth="2" fill="none" opacity="0.8">
          <path d="M 0 44 H 640 M 0 88 H 640 M 80 0 V 88 M 200 0 V 88 M 320 0 V 88 M 440 0 V 88 M 560 0 V 88" />
        </g>
        <rect x="0" y="132" width="640" height="48" fill="#e9c38f" />
        <rect x="0" y="126" width="640" height="12" fill="#f4d7ac" />
        <g>
          <path d="M 520 176 L 520 116 Q 548 88 576 116 L 576 176 Z" fill="#a67b52" />
          <path d="M 531 176 L 531 122 Q 548 104 565 122 L 565 176 Z" fill="#6d4c33" />
        </g>
        <g transform="translate(160 140)">
          <path d="M 0 18 L 46 4 L 46 30 Z" fill="#ffd166" stroke="#c98a27" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="18" cy="19" r="4" fill="#e6a737" />
          <circle cx="32" cy="15" r="3" fill="#e6a737" />
          <circle cx="30" cy="25" r="2.5" fill="#e6a737" />
        </g>
        <g fill="#e8b06f" opacity="0.55">
          <ellipse cx="316" cy="48" rx="30" ry="10" />
          <ellipse cx="296" cy="52" rx="16" ry="8" />
        </g>
      </svg>
    );
  }
  return (
    <svg className="world-stage-backdrop" viewBox="0 0 640 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="640" height="180" fill="#e6f7f1" />
      <circle cx="554" cy="38" r="25" fill="#fff0bc" />
      <path d="M 0 130 L 96 66 L 176 122 L 266 48 L 356 126 L 448 70 L 640 142 L 640 180 L 0 180 Z" fill="#b9dfd3" />
      <path d="M 0 152 Q 140 118 290 150 T 640 136 L 640 180 L 0 180 Z" fill="#8fcbbb" />
      <path d="M 380 146 Q 460 112 540 142 T 640 134" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
      <g fill="#ffffff" opacity="0.85">
        <ellipse cx="126" cy="42" rx="36" ry="12" />
        <ellipse cx="102" cy="47" rx="18" ry="9" />
        <ellipse cx="152" cy="48" rx="20" ry="8" />
      </g>
      <g fill="#f2b65a" opacity="0.85">
        <polygon points="486,142 494,124 502,142" />
        <polygon points="508,144 514,132 520,144" />
      </g>
    </svg>
  );
};

export const WorldStage: React.FC<WorldStageProps> = ({
  moduleMeta,
  completedCount,
  totalCount
}) => {
  const world = getFamilyWorld(moduleMeta.id);
  // V2.3.4：山海经角色已扩到 14 位，顶部场景只展示前 4 位主打角色，
  // 其余角色仍在神话地图、图鉴与家庭角色工作室里出现，避免横向溢出。
  const stageCharacters = world.characters.slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [line, setLine] = useState(stageCharacters[0].line);

  useEffect(() => {
    setActiveIdx(0);
    setMood('idle');
    setLine(stageCharacters[0].line);
  }, [world.id, world.characters]);

  const activeCharacter = stageCharacters[activeIdx] || stageCharacters[0];

  return (
    <section
      className={`world-stage world-stage-${world.scene}`}
      data-testid={`world-stage-${moduleMeta.id}`}
      data-world-theme={world.themeName}
      style={
        {
          '--stage-tint': moduleMeta.color,
          '--stage-accent': moduleMeta.accent
        } as React.CSSProperties
      }
      aria-label={`${moduleMeta.name}主题场景：${world.themeName}`}
    >
      <StageScenery worldId={moduleMeta.id} />
      <div className="world-stage-copy">
        <div className="world-stage-title-row">
          <span className="world-stage-chip">{world.themeName}</span>
          <span className="world-stage-count" data-testid="world-stage-count">
            {completedCount} / {totalCount} 关
          </span>
        </div>
        <p className="world-stage-line" data-testid="world-stage-line" aria-live="polite">
          <strong>{activeCharacter.name}：</strong>
          {line}
        </p>
        <div className="world-stage-actions">
          {world.interactions.map((it, idx) => (
            <button
              key={it.label}
              type="button"
              className={`world-stage-action ${mood === it.mood ? 'is-active' : ''}`}
              data-testid={`world-stage-action-${idx}`}
              onClick={() => {
                soundEngine.playPop();
                setMood(it.mood);
                setLine(it.line);
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>
      <div className="world-stage-cast">
        {stageCharacters.map((ch, idx) => {
          const isActive = idx === activeIdx;
          const moodForChar = isActive ? mood : 'idle';
          return (
            <button
              key={ch.id}
              type="button"
              className={`world-stage-actor ${isActive ? 'is-active' : ''}`}
              data-testid={`world-stage-actor-${ch.id}`}
              aria-label={`和${ch.name}打招呼`}
              onClick={() => {
                soundEngine.playTap();
                setActiveIdx(idx);
                const nextMood: CharacterMood = isActive && mood === 'happy' ? 'surprised' : 'happy';
                setMood(nextMood);
                setLine(ch.line);
              }}
            >
              <FamilyCharacter character={ch} mood={moodForChar} size={86} />
              <span className="world-stage-actor-name">{ch.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};