/**
 * V2.4 英语奇遇岛纯函数与数据契约测试（Vite SSR 加载真实 TS/JSON）。
 * 运行：cd math-adventure-island && node scripts/test_v24_english_unit.mjs
 */
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = process.cwd();
const require = createRequire(path.join(ROOT, 'package.json'));
const viteMod = await import(pathToFileURL(require.resolve('vite')).href);
const createServer = viteMod.createServer || (viteMod.default && viteMod.default.createServer);

const results = [];
function log(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
function expect(name, condition, detail = '') {
  log(name, Boolean(condition), detail);
}

const server = await createServer({
  root: ROOT,
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error'
});

try {
  const data = await server.ssrLoadModule('/src/data/englishIsland/index.ts');
  const progress = await server.ssrLoadModule('/src/utils/englishIsland/englishProgress.ts');
  const audio = await server.ssrLoadModule('/src/utils/englishIsland/englishAudio.ts');

  const {
    ENGLISH_LEVELS,
    ENGLISH_AUDIO_MANIFEST,
    ENGLISH_AUDIO_ENTRIES,
    getLevelAudioIds,
    getMissingAudioIds
  } = data;
  const {
    ENGLISH_STORAGE_KEY,
    ENGLISH_SCHEMA_VERSION,
    ENGLISH_LEVEL_COMPLETE_GAMES,
    createDefaultEnglishProgress,
    normalizeEnglishProgress,
    markEnglishGameCompleted,
    countCompletedGames,
    recordEnglishPhraseExposure
  } = progress;
  const { ENGLISH_AUDIO_CACHE_NAME } = audio;

  // 1) 地图与 12 关结构
  expect('12 关地图齐全', ENGLISH_LEVELS.length === 12, String(ENGLISH_LEVELS.length));
  expect('12 关全部可玩', ENGLISH_LEVELS.every((level) => level.status === 'playable' && level.games.length === 6), String(ENGLISH_LEVELS.filter((level) => level.status === 'playable').length));
  expect('12 关共 72 个游戏', ENGLISH_LEVELS.reduce((sum, level) => sum + level.games.length, 0) === 72);
  expect('每关六种游戏机制各一次', ENGLISH_LEVELS.every((level) => new Set(level.games.map((game) => game.type)).size === 6));
  const en01 = ENGLISH_LEVELS[0];
  expect('EN01 六个游戏', en01.games.length === 6, String(en01.games.length));
  expect('完成阈值为 4/6', ENGLISH_LEVEL_COMPLETE_GAMES === 4, String(ENGLISH_LEVEL_COMPLETE_GAMES));

  // 2) 独立存档
  const fresh = createDefaultEnglishProgress();
  expect('默认英语存档 schema 独立', fresh.schemaVersion === ENGLISH_SCHEMA_VERSION && ENGLISH_SCHEMA_VERSION === 1);
  expect('英语存档 key 不覆盖数学存档', ENGLISH_STORAGE_KEY === 'math_adventure_island_english_v1' && ENGLISH_STORAGE_KEY !== 'math_adventure_island_v1');
  expect('英语存档不含数学字段', !('stars' in fresh) && !('unlockedDecorations' in fresh) && !('moduleStates' in fresh));
  const invalid = normalizeEnglishProgress({ schemaVersion: 99, stars: 999 });
  expect('未知 schema 回到空白英语进度，不读取数学字段', invalid.completedLevelIds.length === 0 && Object.keys(invalid.gameStates).length === 0 && !('stars' in invalid));
  const dirty = normalizeEnglishProgress({
    schemaVersion: 1,
    completedLevelIds: ['EN01', 'EN01', 123, ''],
    gameStates: {
      'EN01-G1': { playCount: -5, completed: true, lastPlayedAt: '2026-12-25T00:00:00.000Z' },
      'EN01-G2': { playCount: 3.9, completed: false },
      '': { playCount: 1, completed: true }
    },
    phraseExposure: { hello: { listenCount: -2, choiceCount: 1.8, rolePlayCount: 0 } },
    lastPlayedLevelId: 'EN01'
  });
  expect('旧/脏存档被规范化且不崩溃', dirty.completedLevelIds.length === 1 && dirty.gameStates['EN01-G1'].playCount === 0 && dirty.gameStates['EN01-G2'].playCount === 3 && dirty.phraseExposure.hello.listenCount === 0 && dirty.phraseExposure.hello.choiceCount === 1);
  const legacy = normalizeEnglishProgress({
    schemaVersion: 1,
    completedLevelIds: ['EN01'],
    gameStates: { 'EN01-G1': { playCount: 2, completed: true } },
    phraseExposure: {}
  });
  expect('V2.4 EN01 旧存档升级后仍保留', legacy.completedLevelIds.includes('EN01') && legacy.gameStates['EN01-G1'].completed && !legacy.completedLevelIds.includes('EN02'));
  expect('旧存档不会把新关卡误标为完成', ENGLISH_LEVELS.slice(1).every((level) => !legacy.completedLevelIds.includes(level.id)));

  // 3) 4/6 点亮与重复游玩
  const levelGameIds = en01.games.map((game) => game.id);
  let state = createDefaultEnglishProgress();
  for (let i = 0; i < 3; i += 1) state = markEnglishGameCompleted(state, 'EN01', levelGameIds[i], levelGameIds, '2026-12-25T00:00:00.000Z');
  expect('完成 3/6 不点亮 EN01', !state.completedLevelIds.includes('EN01') && countCompletedGames(state, levelGameIds) === 3);
  state = markEnglishGameCompleted(state, 'EN01', levelGameIds[3], levelGameIds, '2026-12-25T00:00:00.000Z');
  expect('完成 4/6 点亮 EN01', state.completedLevelIds.includes('EN01') && countCompletedGames(state, levelGameIds) === 4);
  state = markEnglishGameCompleted(state, 'EN01', levelGameIds[3], levelGameIds, '2026-12-25T00:00:00.000Z');
  expect('重复完成不重复加入已完成关卡', state.completedLevelIds.filter((id) => id === 'EN01').length === 1);
  expect('重复完成只增加 playCount', state.gameStates[levelGameIds[3]].playCount === 2);
  const beforeUnknown = JSON.stringify(state);
  state = markEnglishGameCompleted(state, 'EN01', 'EN99-G9', levelGameIds);
  expect('不存在的游戏 ID 不会写入存档', JSON.stringify(state) === beforeUnknown);

  // 4) 短语曝光计数
  let exposure = createDefaultEnglishProgress();
  exposure = recordEnglishPhraseExposure(exposure, 'hello', 'listen', '2026-12-25T00:00:00.000Z');
  exposure = recordEnglishPhraseExposure(exposure, 'hello', 'listen', '2026-12-25T00:00:00.000Z');
  exposure = recordEnglishPhraseExposure(exposure, 'hello', 'choice', '2026-12-25T00:00:00.000Z');
  exposure = recordEnglishPhraseExposure(exposure, 'hello', 'role-play', '2026-12-25T00:00:00.000Z');
  expect('短语曝光按听/选/角色扮演分别计数', exposure.phraseExposure.hello.listenCount === 2 && exposure.phraseExposure.hello.choiceCount === 1 && exposure.phraseExposure.hello.rolePlayCount === 1);

  // 5) 音频清单、统一声线与独立缓存
  expect('音频清单覆盖 12 关（>= 250 条）', ENGLISH_AUDIO_ENTRIES.length >= 250, String(ENGLISH_AUDIO_ENTRIES.length));
  expect('全部统一 Ana 声线', ENGLISH_AUDIO_MANIFEST.voice.shortName === 'en-US-AnaNeural' && ENGLISH_AUDIO_ENTRIES.every((entry) => entry.voiceId === 'ana'));
  expect('英语音频缓存桶独立', ENGLISH_AUDIO_CACHE_NAME === 'math-adventure-island-english-audio-v1' && ENGLISH_AUDIO_CACHE_NAME !== 'math-adventure-island-audio-v1');
  const levelAudioIds = getLevelAudioIds('EN01');
  expect('EN01 下载本关包含 30 条音频', levelAudioIds.length === 30, String(levelAudioIds.length));
  expect('EN01 下载清单包含完成贴纸语音', levelAudioIds.includes('en_feedback_sticker'));
  const everyLevelAudio = ENGLISH_LEVELS.map((level) => getLevelAudioIds(level.id));
  expect('12 关每关都有本关音频清单', everyLevelAudio.every((ids) => ids.length >= 20), everyLevelAudio.map((ids) => ids.length).join(','));
  expect('课程音频引用 0 缺失', getMissingAudioIds().length === 0, JSON.stringify(getMissingAudioIds()));
  const noLevel = getLevelAudioIds('EN99');
  expect('不存在的关卡返回空音频清单', Array.isArray(noLevel) && noLevel.length === 0);

  // 6) 内容边界：不强制录音、不设倒计时、不出现四选一霸屏。
  const speak = en01.games.find((game) => game.type === 'speak-play');
  expect('Speak & Play 可只选名字卡、不强制录音', Boolean(speak) && speak.choices.length >= 2);
  const allGamesText = JSON.stringify(ENGLISH_LEVELS);
  expect('12 关课文不出现倒计时字段', !/countdown|timer|timeLimit/i.test(allGamesText));
  const allOptionCounts = ENGLISH_LEVELS.flatMap((level) => level.games.flatMap((game) => (game.rounds ?? game.turns ?? []).map((round) => round.options.length)));
  expect('题型不全是四选一（最多 3 个选项）', Math.max(...allOptionCounts) <= 3, String(Math.max(...allOptionCounts)));
} catch (error) {
  console.error(error);
  log('测试套件未抛异常', false, String(error?.message ?? error));
} finally {
  await server.close();
}

const failed = results.filter((item) => !item.ok);
console.log(`\n=== V2.4 ENGLISH UNIT SUMMARY: ${results.length - failed.length}/${results.length} passed ===`);
if (failed.length) {
  console.error(`FAILED: ${failed.map((item) => item.name).join(' | ')}`);
  process.exit(1);
}
console.log('V2.4 ENGLISH UNIT TESTS PASSED!');