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

/** 跨关短语链接：指向更早关卡里学过的同一条表达。 */
export interface EnglishPhraseLink {
  phraseId: string;
  fromLevelId: string;
}

export interface EnglishLine {
  id: string;
  /** 稳定短语 ID；由音频 ID 派生，不依赖句子文本。 */
  phraseId?: string;
  speakerId: EnglishCharacterId;
  text: string;
  audioId: string;
  emotion?: 'happy' | 'curious' | 'kind' | 'excited' | 'calm';
  /** V2.4.3：新场景台词里自然带出旧表达（不额外增加题目、也不要求重做）。 */
  reuseOf?: EnglishPhraseLink;
}

export interface EnglishOption {
  id: string;
  /** 没有音频的选项也会得到稳定的结构型 phraseId。 */
  phraseId?: string;
  /** 屏幕上的短英文；不是通关必读条件，所有关键句都有音频。 */
  label?: string;
  emoji?: string;
  art?: EnglishArtKey;
  audioId?: string;
  isCorrect?: boolean;
  /** 选错后的温和提示；不展示逐句中文翻译。 */
  gentleFeedback?: string;
}

export interface EnglishRound {
  id: string;
  phraseId?: string;
  audioId: string;
  /** 角色台词；用于气泡展示，可为空。 */
  lineText?: string;
  speakerId?: EnglishCharacterId;
  options: EnglishOption[];
  /** 跨关复现题：来自更早关卡的一条表达。V2.4.3 起是可选彩蛋，不参与通关。 */
  reviewOf?: EnglishPhraseLink;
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
  promptPhraseId?: string;
  promptText: string;
  choices: SpeakPlayChoice[];
}

export interface MiniRolePlayTurn {
  id: string;
  phraseId?: string;
  speakerId: EnglishCharacterId;
  text: string;
  audioId: string;
  options: EnglishOption[];
  /** V2.4.3：新场景台词里自然带出旧表达（如 Hello! 出现在新角色对话里）。 */
  reuseOf?: EnglishPhraseLink;
}

/** V2.4.3：小剧场里某个角色在本幕的身份（如穿制服的警察），不改变角色原画。 */
export interface EnglishRoleCast {
  name: string;
  badge?: string;
}

export interface SafetyPhrase {
  phraseId?: string;
  audioId: string;
  text: string;
}

export interface MiniRolePlayGame {
  id: string;
  type: 'mini-role-play';
  title: string;
  instructionAudioId: string;
  successAudioId: string;
  retryAudioId: string;
  turns: MiniRolePlayTurn[];
  /** V2.4.3：本幕角色身份（如 ollie → 👮 Police Officer），用于安全剧情明确帮助者身份。 */
  cast?: Partial<Record<EnglishCharacterId, EnglishRoleCast>>;
  /** EN12 等安全情境的简短行动原则；不替代家长的现实教育。 */
  safetyNote?: string;
  safetyPhrases?: SafetyPhrase[];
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

export type EnglishPhraseBehavior = 'heard' | 'selected' | 'used';

export interface EnglishPhraseEvent {
  phraseId: string;
  levelId: string;
  gameId: string;
  behavior: EnglishPhraseBehavior;
  at: string;
  /** 记录后的累计行为次数，便于家长面板只读展示。 */
  count: number;
}

export interface EnglishPhraseExposure {
  /** V2.4 旧字段：分别对应 heard / selected / used。 */
  listenCount: number;
  choiceCount: number;
  rolePlayCount: number;
  heardCount?: number;
  selectedCount?: number;
  usedCount?: number;
  lastSeenAt?: string;
  lastLevelId?: string;
  lastGameId?: string;
  lastBehavior?: EnglishPhraseBehavior;
  /** 只保留最近若干条上下文事件，避免存档无限增长。 */
  events?: EnglishPhraseEvent[];
}

export interface EnglishIslandProgress {
  schemaVersion: 2;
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