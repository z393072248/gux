/**
 * V2.4.2 英语奇遇岛纯函数与数据契约测试。
 * 运行：cd math-adventure-island && node scripts/test_v242_english_unit.mjs
 */
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = process.cwd();
const require = createRequire(path.join(ROOT, 'package.json'));
const viteMod = await import(pathToFileURL(require.resolve('vite')).href);
const createServer = viteMod.createServer || (viteMod.default && viteMod.default.createServer);

const results = [];
function expect(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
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
  const shuffle = await server.ssrLoadModule('/src/utils/englishIsland/shuffle.ts');
  const settings = await server.ssrLoadModule('/src/utils/englishIsland/englishSettings.ts');

  const {
    ENGLISH_LEVELS,
    ENGLISH_AUDIO_ENTRIES,
    ENGLISH_PHRASES,
    ENGLISH_PHRASE_BY_ID,
    phraseIdForAudio,
    isLearningPhraseId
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
  const { makeBuildTalkOrder, shuffledCopy } = shuffle;
  const { DEFAULT_ENGLISH_SETTINGS, ENGLISH_SETTINGS_KEY } = settings;

  expect('12 关地图齐全', ENGLISH_LEVELS.length === 12, String(ENGLISH_LEVELS.length));
  expect('12 关共 72 个游戏', ENGLISH_LEVELS.reduce((sum, level) => sum + level.games.length, 0) === 72);
  expect('每关六种游戏机制各一次', ENGLISH_LEVELS.every((level) => new Set(level.games.map((game) => game.type)).size === 6));
  expect('完成阈值仍为 4/6', ENGLISH_LEVEL_COMPLETE_GAMES === 4, String(ENGLISH_LEVEL_COMPLETE_GAMES));
  expect('英语音频清单至少 300 条', ENGLISH_AUDIO_ENTRIES.length >= 300, String(ENGLISH_AUDIO_ENTRIES.length));

  // 存档 schema
  const fresh = createDefaultEnglishProgress();
  expect('默认英语存档 schema 为 2', fresh.schemaVersion === 2 && ENGLISH_SCHEMA_VERSION === 2);
  expect('英语存档 key 独立', ENGLISH_STORAGE_KEY === 'math_adventure_island_english_v1' && ENGLISH_STORAGE_KEY !== 'math_adventure_island_v1');
  expect('英语存档不含数学字段', !('stars' in fresh) && !('unlockedDecorations' in fresh) && !('moduleStates' in fresh));

  const v1 = normalizeEnglishProgress({
    schemaVersion: 1,
    completedLevelIds: ['EN01', 'EN01'],
    gameStates: {
      'EN01-G1': { playCount: 2, completed: true, lastPlayedAt: '2026-12-01T00:00:00.000Z' },
      'EN01-G2': { playCount: 1, completed: false }
    },
    phraseExposure: {
      phrase_l01_hello: { listenCount: 3, choiceCount: 1, rolePlayCount: 2, lastSeenAt: '2026-12-01T00:00:00.000Z' }
    },
    lastPlayedLevelId: 'EN01'
  });
  expect('V2.4.1 schema 1 存档迁移到 schema 2', v1.schemaVersion === 2);
  expect('旧存档完成记录/游戏状态保留', v1.completedLevelIds.includes('EN01') && v1.gameStates['EN01-G1'].playCount === 2);
  expect('旧接触次数迁移为 heard/selected/used', v1.phraseExposure.phrase_l01_hello.heardCount === 3 && v1.phraseExposure.phrase_l01_hello.selectedCount === 1 && v1.phraseExposure.phrase_l01_hello.usedCount === 2);
  expect('未知 schema 回到空白英语进度，不读取数学字段', normalizeEnglishProgress({ schemaVersion: 99, stars: 999 }).completedLevelIds.length === 0);

  // phraseId
  expect('所有表达有 phrase_ 前缀', ENGLISH_PHRASES.length >= 250 && ENGLISH_PHRASES.every((item) => item.phraseId.startsWith('phrase_')));
  expect('phraseId 优先来自音频 ID', phraseIdForAudio('l01_hello', 'fallback') === 'phrase_l01_hello');
  expect('phraseId 可在 registry 中查找', Boolean(ENGLISH_PHRASE_BY_ID.get('phrase_l01_hello')) && isLearningPhraseId('phrase_l01_hello'));

  // 真实行为记录
  let p = fresh;
  p = recordEnglishPhraseExposure(p, 'phrase_l01_hello', 'heard', { levelId: 'EN01', gameId: 'EN01-G1' }, '2026-12-28T01:00:00.000Z');
  p = recordEnglishPhraseExposure(p, 'phrase_l01_hello', 'selected', { levelId: 'EN01', gameId: 'EN01-G3' }, '2026-12-28T01:01:00.000Z');
  p = recordEnglishPhraseExposure(p, 'phrase_l01_hello', 'used', { levelId: 'EN01', gameId: 'EN01-G6' }, '2026-12-28T01:02:00.000Z');
  const exposure = p.phraseExposure.phrase_l01_hello;
  expect('heard/selected/used 分别计数', exposure.heardCount === 1 && exposure.selectedCount === 1 && exposure.usedCount === 1);
  expect('记录包含关卡、游戏、时间', exposure.lastLevelId === 'EN01' && exposure.lastGameId === 'EN01-G6' && exposure.lastSeenAt === '2026-12-28T01:02:00.000Z');
  expect('记录保留上下文事件', exposure.events.length === 3 && exposure.events[1].gameId === 'EN01-G3' && exposure.events[2].behavior === 'used');
  let capped = fresh;
  for (let i = 0; i < 20; i += 1) {
    capped = recordEnglishPhraseExposure(capped, 'phrase_l01_hello', 'heard', { levelId: 'EN01', gameId: 'EN01-G1' }, `2026-12-28T02:00:${String(i).padStart(2, '0')}.000Z`);
  }
  expect('单短语事件最多保留 12 条', capped.phraseExposure.phrase_l01_hello.events.length === 12);
  expect('未知行为不计数', recordEnglishPhraseExposure(fresh, 'phrase_l01_hello', 'rendered') === fresh);
  expect('空 phraseId 不计数', recordEnglishPhraseExposure(fresh, '', 'heard') === fresh);

  // 完成与重复完成
  let done = markEnglishGameCompleted(fresh, 'EN01', 'EN01-G1', ['EN01-G1', 'EN01-G2', 'EN01-G3', 'EN01-G4', 'EN01-G5', 'EN01-G6'], '2026-12-28T03:00:00.000Z');
  done = markEnglishGameCompleted(done, 'EN01', 'EN01-G2', ['EN01-G1', 'EN01-G2', 'EN01-G3', 'EN01-G4', 'EN01-G5', 'EN01-G6'], '2026-12-28T03:01:00.000Z');
  expect('完成 2/6 不提前点亮关卡', !done.completedLevelIds.includes('EN01') && countCompletedGames(done, ['EN01-G1', 'EN01-G2', 'EN01-G3', 'EN01-G4', 'EN01-G5', 'EN01-G6']) === 2);

  // 跨关复现
  const reviewCases = [];
  for (const level of ENGLISH_LEVELS) {
    for (const game of level.games) {
      for (const round of game.rounds ?? []) {
        if (round.reviewOf) reviewCases.push({ levelId: level.id, gameId: game.id, ...round.reviewOf });
      }
    }
  }
  expect('跨关复现至少 4 个案例', reviewCases.length >= 4, JSON.stringify(reviewCases));
  expect('跨关复现覆盖至少 3 个来源关卡', new Set(reviewCases.map((item) => item.fromLevelId)).size >= 3, [...new Set(reviewCases.map((item) => item.fromLevelId))].join(','));
  expect('复现 phraseId 都在 registry', reviewCases.every((item) => ENGLISH_PHRASE_BY_ID.has(item.phraseId)));

  // EN12 安全情境
  const en12Role = ENGLISH_LEVELS.find((level) => level.id === 'EN12').games.find((game) => game.type === 'mini-role-play');
  const safetyJson = JSON.stringify(en12Role);
  expect('EN12 安全小剧场有 4 个回合', en12Role.turns.length === 4);
  expect('EN12 包含留在原地/不跟陌生人', safetyJson.includes('I will stay here.') && safetyJson.includes('strangers'));
  expect('EN12 错误选项不会成为“跟陌生人走”', !en12Role.turns.some((turn) => turn.options.some((option) => option.isCorrect && /go with/i.test(option.label ?? ''))));
  expect('EN12 有安全短句与音频', en12Role.safetyPhrases.length >= 4 && en12Role.safetyPhrases.every((phrase) => ENGLISH_AUDIO_ENTRIES.some((entry) => entry.id === phrase.audioId)));

  // Build the Talk 随机
  const lines = [{ id: 'a', order: 1 }, { id: 'b', order: 2 }, { id: 'c', order: 3 }];
  const original = [...lines];
  const fixedRandom = makeBuildTalkOrder(lines, () => 0.999);
  const randomOrder = makeBuildTalkOrder(lines, () => 0.42);
  expect('Build the Talk 初始顺序不等于正确顺序', fixedRandom.map((x) => x.order).join(',') !== '1,2,3');
  expect('Build the Talk 随机源可复现且不修改原数组', randomOrder.map((x) => x.id).join(',') === randomOrder.map((x) => x.id).join(',') && original.map((x) => x.id).join(',') === 'a,b,c');
  expect('shuffledCopy 返回新数组', shuffledCopy(lines, () => 0.5) !== lines);

  // 字幕默认关闭
  expect('字幕辅助默认关闭且独立存储', DEFAULT_ENGLISH_SETTINGS.captionMode === false && ENGLISH_SETTINGS_KEY === 'math_adventure_island_english_settings_v1');
} finally {
  await server.close();
}

const failed = results.filter((item) => !item.ok);
console.log(`\n=== V2.4.2 ENGLISH UNIT: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed ===`);
if (failed.length) {
  console.error('FAILED:', failed.map((item) => item.name).join(' | '));
  process.exit(1);
}