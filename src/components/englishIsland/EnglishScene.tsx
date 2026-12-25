import React from 'react';
import { EnglishCharacterId, EnglishMood, EnglishSceneKey } from '../../types/englishIsland';
import { EnglishCharacter } from './EnglishCharacter';

export interface SceneCharacter {
  id: EnglishCharacterId;
  mood?: EnglishMood;
  side?: 'left' | 'right' | 'center';
  size?: number;
}

interface EnglishSceneProps {
  scene: EnglishSceneKey;
  characters?: SceneCharacter[];
  speech?: string;
  compact?: boolean;
  className?: string;
}

const SCENE_LABEL: Record<EnglishSceneKey, string> = {
  plaza: 'Sunny Plaza',
  room: 'My Little Room',
  home: 'Cozy Family House',
  toys: 'Toy Room',
  picnic: 'Picnic Grass',
  cafe: 'Little Café',
  shop: 'Toy & Fruit Shop',
  weather: 'Weather Town',
  house: 'Cozy Home',
  playground: 'Playground',
  town: 'Town Street',
  help: 'Help Center'
};

const SCENE_TINT: Record<EnglishSceneKey, [string, string]> = {
  plaza: ['#dff4ff', '#fff2bd'],
  room: ['#ffe8ef', '#fff8df'],
  home: ['#ffe9d5', '#fff7e6'],
  toys: ['#e2f1ff', '#fff1c8'],
  picnic: ['#e9f8d6', '#fff6cf'],
  cafe: ['#ffe8d2', '#fff8e4'],
  shop: ['#ffe4d7', '#fff0d1'],
  weather: ['#dfefff', '#f7fbff'],
  house: ['#f0e4ff', '#fff8eb'],
  playground: ['#e1f8e8', '#fff6cf'],
  town: ['#e7eaff', '#fff6e6'],
  help: ['#ffe9db', '#fff7e9']
};

export const EnglishScene: React.FC<EnglishSceneProps> = ({
  scene,
  characters = [],
  speech,
  compact = false,
  className = ''
}) => {
  const [sky, ground] = SCENE_TINT[scene];
  return (
    <div className={`en-scene en-scene-${scene} ${compact ? 'en-scene-compact' : ''} ${className}`}>
      <svg className="en-scene-bg" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`en-sky-${scene}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sky} />
            <stop offset="100%" stopColor="#f9fdff" />
          </linearGradient>
          <linearGradient id={`en-ground-${scene}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={ground} />
            <stop offset="100%" stopColor="#bce6b4" />
          </linearGradient>
        </defs>
        <rect width="800" height="420" fill={`url(#en-sky-${scene})`} />
        <circle cx="676" cy="72" r="42" fill="#ffe58a" opacity="0.9" />
        <circle cx="676" cy="72" r="58" fill="#ffe58a" opacity="0.18" />
        <g fill="#ffffff" opacity="0.9">
          <ellipse cx="132" cy="76" rx="48" ry="18" />
          <ellipse cx="168" cy="68" rx="32" ry="14" />
          <ellipse cx="100" cy="66" rx="26" ry="12" />
          <ellipse cx="544" cy="114" rx="44" ry="16" />
          <ellipse cx="578" cy="106" rx="28" ry="12" />
        </g>
        <path d="M0 274 Q130 218 270 264 T540 252 T800 270 L800 420 L0 420 Z" fill={`url(#en-ground-${scene})`} />
        <path d="M0 326 Q150 292 320 324 T800 312 L800 420 L0 420 Z" fill="#a8dca2" opacity="0.65" />
        <path d="M298 420 Q350 338 402 310 Q445 287 500 292 Q575 299 620 420 Z" fill="#f5dfb2" />
        <path d="M326 420 Q377 350 420 326 Q462 304 498 311 Q544 320 584 420 Z" fill="#ffe9bf" opacity="0.8" />
        <g>
          <rect x="73" y="244" width="14" height="86" rx="6" fill="#966b46" />
          <circle cx="80" cy="232" r="40" fill="#7ecb87" />
          <circle cx="56" cy="248" r="26" fill="#91d99b" />
          <circle cx="106" cy="250" r="28" fill="#6cbe78" />
          <circle cx="82" cy="206" r="24" fill="#9be6a2" />
        </g>
        <g>
          <rect x="704" y="252" width="13" height="80" rx="6" fill="#966b46" />
          <circle cx="710" cy="238" r="36" fill="#7ecb87" />
          <circle cx="688" cy="254" r="24" fill="#92dc9b" />
          <circle cx="733" cy="255" r="25" fill="#6cbe78" />
        </g>
        <g>
          <path d="M138 342 Q138 302 178 302 Q218 302 218 342 L218 382 L138 382 Z" fill="#fff7e4" stroke="#d9b98e" strokeWidth="4" />
          <path d="M156 302 Q178 278 200 302" fill="#f5b84f" stroke="#d99a36" strokeWidth="4" />
          <rect x="162" y="330" width="32" height="52" rx="10" fill="#8ac9df" />
          <circle cx="178" cy="344" r="7" fill="#fff" />
        </g>
        <g fill="#f4a4b6">
          <circle cx="250" cy="364" r="6" />
          <circle cx="265" cy="374" r="5" />
          <circle cx="238" cy="379" r="4" />
        </g>
        <g fill="#f4d35e">
          <circle cx="600" cy="358" r="5" />
          <circle cx="616" cy="370" r="4" />
          <circle cx="588" cy="374" r="4" />
        </g>
        <g fill="#ffffff" opacity="0.7">
          <circle cx="330" cy="238" r="4" />
          <circle cx="356" cy="220" r="3" />
          <circle cx="476" cy="242" r="4" />
        </g>
      </svg>

      <div className="en-scene-label" aria-hidden="true">
        <span>{SCENE_LABEL[scene]}</span>
      </div>

      {speech && (
        <div className={`en-scene-speech ${characters[0]?.side === 'right' ? 'is-right' : ''}`}>
          {speech}
        </div>
      )}

      <div className="en-scene-characters" aria-hidden="true">
        {characters.map((character) => (
          <div key={`${character.id}-${character.side ?? 'center'}`} className={`en-scene-character en-scene-${character.side ?? 'center'}`}>
            <EnglishCharacter
              id={character.id}
              mood={character.mood ?? 'happy'}
              size={character.size ?? (compact ? 82 : 150)}
            />
          </div>
        ))}
      </div>
    </div>
  );
};