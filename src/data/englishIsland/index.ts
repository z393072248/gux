import levelsJson from './levels.json';
import audioManifestJson from './audioManifest.json';
import {
  BuildTalkGame,
  ChooseReplyGame,
  EnglishAudioManifest,
  EnglishGame,
  EnglishLevel,
  ListenFindGame,
  MiniRolePlayGame,
  SpeakPlayGame,
  WatchDoGame
} from '../../types/englishIsland';

export const ENGLISH_LEVELS = levelsJson as unknown as EnglishLevel[];
export const ENGLISH_AUDIO_MANIFEST = audioManifestJson as unknown as EnglishAudioManifest;
export const ENGLISH_AUDIO_ENTRIES = ENGLISH_AUDIO_MANIFEST.entries;
export const ENGLISH_AUDIO_BY_ID = new Map(ENGLISH_AUDIO_ENTRIES.map((entry) => [entry.id, entry]));

/**
 * 稳定短语 ID：优先使用音频 ID（同一句复用同一条音频），没有音频的选项
 * 使用关卡/游戏/选项结构 ID。绝不把句子文本当主键。
 */
export function phraseIdForAudio(audioId?: string, fallbackId?: string): string {
  if (audioId) return `phrase_${audioId}`;
  if (fallbackId) return `phrase_${fallbackId}`;
  return '';
}

export interface EnglishPhraseRef {
  phraseId: string;
  text: string;
  audioId?: string;
  levelId: string;
  gameId: string;
  kind: 'round' | 'line' | 'turn' | 'option' | 'choice' | 'prompt' | 'safety';
}

function addPhraseRef(
  target: Map<string, EnglishPhraseRef>,
  ref: Omit<EnglishPhraseRef, 'phraseId'> & { phraseId?: string }
): void {
  const phraseId = ref.phraseId || phraseIdForAudio(ref.audioId, `${ref.levelId}_${ref.gameId}_${ref.text}`);
  if (!phraseId || !ref.text || target.has(phraseId)) return;
  target.set(phraseId, { ...ref, phraseId });
}

/** 课程里所有可学习表达的唯一索引，用于校验、记录过滤和家长观察。 */
function collectLevelPhrases(level: EnglishLevel, target: Map<string, EnglishPhraseRef>): void {
  level.games.forEach((game) => {
    if (game.type === 'listen-find' || game.type === 'watch-do' || game.type === 'choose-reply') {
      (game as ListenFindGame | WatchDoGame | ChooseReplyGame).rounds.forEach((round) => {
        addPhraseRef(target, {
          phraseId: phraseIdForAudio(round.audioId, round.id),
          text: round.lineText || '',
          audioId: round.audioId,
          levelId: level.id,
          gameId: game.id,
          kind: 'round'
        });
        round.options.forEach((option) => {
          addPhraseRef(target, {
            phraseId: phraseIdForAudio(option.audioId, `${round.id}_${option.id}`),
            text: option.label || option.emoji || option.id,
            audioId: option.audioId,
            levelId: level.id,
            gameId: game.id,
            kind: 'option'
          });
        });
      });
      return;
    }

    if (game.type === 'build-talk') {
      (game as BuildTalkGame).lines.forEach((line) => {
        addPhraseRef(target, {
          phraseId: phraseIdForAudio(line.audioId, line.id),
          text: line.text,
          audioId: line.audioId,
          levelId: level.id,
          gameId: game.id,
          kind: 'line'
        });
      });
      return;
    }

    if (game.type === 'speak-play') {
      const speakGame = game as SpeakPlayGame;
      addPhraseRef(target, {
        phraseId: phraseIdForAudio(speakGame.promptAudioId, speakGame.id),
        text: speakGame.promptText,
        audioId: speakGame.promptAudioId,
        levelId: level.id,
        gameId: game.id,
        kind: 'prompt'
      });
      speakGame.choices.forEach((choice) => {
        addPhraseRef(target, {
          phraseId: phraseIdForAudio(choice.audioId, `${speakGame.id}_${choice.id}`),
          text: choice.label,
          audioId: choice.audioId,
          levelId: level.id,
          gameId: game.id,
          kind: 'choice'
        });
      });
      return;
    }

    if (game.type === 'mini-role-play') {
      const roleGame = game as MiniRolePlayGame;
      roleGame.turns.forEach((turn) => {
        addPhraseRef(target, {
          phraseId: phraseIdForAudio(turn.audioId, turn.id),
          text: turn.text,
          audioId: turn.audioId,
          levelId: level.id,
          gameId: game.id,
          kind: 'turn'
        });
        turn.options.forEach((option) => {
          addPhraseRef(target, {
            phraseId: phraseIdForAudio(option.audioId, `${turn.id}_${option.id}`),
            text: option.label || option.emoji || option.id,
            audioId: option.audioId,
            levelId: level.id,
            gameId: game.id,
            kind: 'option'
          });
        });
      });
      (roleGame.safetyPhrases || []).forEach((phrase) => {
        addPhraseRef(target, {
          phraseId: phrase.phraseId || phraseIdForAudio(phrase.audioId, `${roleGame.id}_${phrase.text}`),
          text: phrase.text,
          audioId: phrase.audioId,
          levelId: level.id,
          gameId: game.id,
          kind: 'safety'
        });
      });
    }
  });
}

const phraseRegistry = new Map<string, EnglishPhraseRef>();
ENGLISH_LEVELS.forEach((level) => collectLevelPhrases(level, phraseRegistry));
export const ENGLISH_PHRASES = Array.from(phraseRegistry.values());
export const ENGLISH_PHRASE_BY_ID = phraseRegistry;

export function isLearningPhraseId(phraseId: string): boolean {
  return ENGLISH_PHRASE_BY_ID.has(phraseId);
}

export const ENGLISH_LEVEL_BY_ID = new Map(ENGLISH_LEVELS.map((level) => [level.id, level]));
export const PLAYABLE_ENGLISH_LEVELS = ENGLISH_LEVELS.filter((level) => level.status === 'playable');

export function getEnglishLevel(levelId: string): EnglishLevel | undefined {
  return ENGLISH_LEVEL_BY_ID.get(levelId);
}

export function getEnglishGame(level: EnglishLevel, gameId: string): EnglishGame | undefined {
  return level.games.find((game) => game.id === gameId);
}

function addOptionAudioIds(target: Set<string>, options: Array<{ audioId?: string }>): void {
  options.forEach((option) => {
    if (option.audioId) target.add(option.audioId);
  });
}

function collectGameAudioIds(game: EnglishGame, target: Set<string>): void {
  target.add(game.instructionAudioId);
  target.add(game.successAudioId);
  target.add(game.retryAudioId);

  if (game.type === 'listen-find' || game.type === 'watch-do' || game.type === 'choose-reply') {
    const roundsGame = game as ListenFindGame | WatchDoGame | ChooseReplyGame;
    roundsGame.rounds.forEach((round) => {
      target.add(round.audioId);
      addOptionAudioIds(target, round.options);
    });
    return;
  }

  if (game.type === 'build-talk') {
    (game as BuildTalkGame).lines.forEach((line) => target.add(line.audioId));
    return;
  }

  if (game.type === 'speak-play') {
    const speakGame = game as SpeakPlayGame;
    target.add(speakGame.promptAudioId);
    speakGame.choices.forEach((choice) => target.add(choice.audioId));
    return;
  }

  if (game.type === 'mini-role-play') {
    const roleGame = game as MiniRolePlayGame;
    roleGame.turns.forEach((turn) => {
      target.add(turn.audioId);
      addOptionAudioIds(target, turn.options);
    });
    // V2.4.3：安全求助短句也属于本关音频，“下载本关语音”会一起带上。
    (roleGame.safetyPhrases || []).forEach((phrase) => target.add(phrase.audioId));
  }
}

/** 只返回某一关真正会用到的音频；用于可选的“下载本关语音”，不是默认强制缓存。 */
export function getLevelAudioIds(levelId: string): string[] {
  const level = getEnglishLevel(levelId);
  if (!level) return [];
  const ids = new Set<string>();
  level.games.forEach((game) => collectGameAudioIds(game, ids));
  if (level.status === 'playable') ids.add('en_feedback_sticker');
  return Array.from(ids).filter((id) => ENGLISH_AUDIO_BY_ID.has(id));
}

export function getLevelAudioEntries(levelId: string) {
  return getLevelAudioIds(levelId)
    .map((id) => ENGLISH_AUDIO_BY_ID.get(id))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
}

export function getLevelGameIds(level: EnglishLevel): string[] {
  return level.games.map((game) => game.id);
}

/** 静态检查：课程引用的全部音频 ID 是否都能在 manifest 找到。 */
export function getMissingAudioIds(): Array<{ levelId: string; gameId?: string; audioId: string }> {
  const missing: Array<{ levelId: string; gameId?: string; audioId: string }> = [];
  ENGLISH_LEVELS.forEach((level) => {
    level.games.forEach((game) => {
      const ids = new Set<string>();
      collectGameAudioIds(game, ids);
      ids.forEach((audioId) => {
        if (!ENGLISH_AUDIO_BY_ID.has(audioId)) {
          missing.push({ levelId: level.id, gameId: game.id, audioId });
        }
      });
    });
  });
  return missing;
}