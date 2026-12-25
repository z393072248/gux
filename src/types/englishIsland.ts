/**
 * V2.4 English Adventure Island（英语奇遇岛）
 *
 * 与数学课程完全独立：
 * - 独立课程数据、独立进度 namespace、独立音频 manifest / 缓存桶；
 * - 不写入 math_adventure_island_v1，不参与数学自适应算法。
 */

export type EnglishCharacterId = 'ollie' | 'mia' | 'pip' | 'robo';

export type EnglishMood = 'idle' | 'happy' | 'surprised' | 'think' | 'celebrate';

export type EnglishGameType =
  | 'listen-find'
  | 'watch-do'
  | 'choose-reply'
  | 'build-talk'
  | 'speak-play'
  | 'mini-role-play';

/** 选项插画。没有对应插画时组件会回退到 emoji。 */
export type EnglishArtKey =
  | 'hello'
  | 'goodbye'
  | 'sleep'
  | 'eat'
  | 'name'
  | 'clap'
  | 'nose'
  | 'jump'
  | 'happy'
  | 'sad'
  | 'cat'
  | 'apple'
  | 'ball'
  | 'six'
  | 'night'
  | 'thank-you'
  | 'listen'
  | 'talk';

export type EnglishSceneKey = 'plaza' | 'room' | 'home' | 'toys' | 'picnic' | 'cafe'
  | 'shop' | 'weather' | 'house' | 'playground' | 'town' | 'help';

export interface EnglishLine {
  id: string;
  speakerId: EnglishCharacterId;
  text: string;
  audioId: string;
  emotion?: 'happy' | 'curious' | 'kind' | 'excited' | 'calm';
}

export interface EnglishOption {
  id: string;
  /** 屏幕上的短英文；不是通关必读条件，所有关键句都有音频。 */
  label?: string;
  emoji?: string;
  art?: EnglishArtKey;
  audioId?: string;
  isCorrect?: boolean;
}

export interface EnglishRound {
  id: string;
  audioId: string;
  /** 角色台词；用于气泡展示，可为空。 */
  lineText?: string;
  speakerId?: EnglishCharacterId;
  options: EnglishOption[];
}

export interface ListenFindGame {
  id: string;
  type: 'listen-find';
  title: string;
  instructionAudioId: string;
  successAudioId: string;
  retryAudioId: string;
  rounds: EnglishRound[];
}

export interface WatchDoGame {
  id: string;
  type: 'watch-do';
  title: string;
  instructionAudioId: string;
  successAudioId: string;
  retryAudioId: string;
  rounds: EnglishRound[];
}

export interface ChooseReplyGame {
  id: string;
  type: 'choose-reply';
  title: string;
  instructionAudioId: string;
  successAudioId: string;
  retryAudioId: string;
  rounds: EnglishRound[];
}

export interface BuildTalkGame {
  id: string;
  type: 'build-talk';
  title: string;
  instructionAudioId: string;
  successAudioId: string;
  retryAudioId: string;
  lines: Array<EnglishLine & { order: number }>;
}

export interface SpeakPlayChoice {
  id: string;
  label: string;
  emoji: string;
  audioId: string;
}

export interface SpeakPlayGame {
  id: string;
  type: 'speak-play';
  title: string;
  instructionAudioId: string;
  successAudioId: string;
  retryAudioId: string;
  promptAudioId: string;
  promptText: string;
  choices: SpeakPlayChoice[];
}

export interface MiniRolePlayTurn {
  id: string;
  speakerId: EnglishCharacterId;
  text: string;
  audioId: string;
  options: EnglishOption[];
}

export interface MiniRolePlayGame {
  id: string;
  type: 'mini-role-play';
  title: string;
  instructionAudioId: string;
  successAudioId: string;
  retryAudioId: string;
  turns: MiniRolePlayTurn[];
}

export type EnglishGame =
  | ListenFindGame
  | WatchDoGame
  | ChooseReplyGame
  | BuildTalkGame
  | SpeakPlayGame
  | MiniRolePlayGame;

export interface EnglishLevel {
  id: string;
  order: number;
  title: string;
  chineseTitle: string;
  scene: EnglishSceneKey;
  sceneEmoji: string;
  sceneColor: string;
  companionId: EnglishCharacterId;
  goals: string[];
  keyPhrases: string[];
  sticker: {
    emoji: string;
    name: string;
  };
  /** playable：可玩；coming-soon：只在地图预告，不伪造课程完成度。 */
  status: 'playable' | 'coming-soon';
  games: EnglishGame[];
}

export interface EnglishGameState {
  playCount: number;
  completed: boolean;
  lastPlayedAt?: string;
}

export interface EnglishPhraseExposure {
  listenCount: number;
  choiceCount: number;
  rolePlayCount: number;
  lastSeenAt?: string;
}

export interface EnglishIslandProgress {
  schemaVersion: 1;
  completedLevelIds: string[];
  gameStates: Record<string, EnglishGameState>;
  phraseExposure: Record<string, EnglishPhraseExposure>;
  lastPlayedLevelId?: string;
}

export interface EnglishAudioEntry {
  id: string;
  src: string;
  text: string;
  voiceId: string;
  category: 'dialogue' | 'instruction' | 'feedback';
  durationMs?: number;
}

export interface EnglishAudioManifest {
  voice: {
    name: string;
    shortName: string;
    rate?: string;
    pitch?: string;
    volume?: string;
  };
  entries: EnglishAudioEntry[];
}

export interface EnglishCharacterMeta {
  id: EnglishCharacterId;
  name: string;
  role: string;
  color: string;
  secondary: string;
  accent: string;
}