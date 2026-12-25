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
    (game as MiniRolePlayGame).turns.forEach((turn) => {
      target.add(turn.audioId);
      addOptionAudioIds(target, turn.options);
    });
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