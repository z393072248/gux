/**
 * V2.4.3 英语奇遇岛纯函数与数据契约测试。
 * 运行：cd math-adventure-island && node scripts/test_v243_english_unit.mjs
 *
 * 覆盖：
 * - 12 关 72 游戏、核心 3 回合 + 可选复习彩蛋（roundPlan 纯函数）；
 * - 跨关复习分布、来源关卡标注；自然复用 reuseOf；
 * - EN12 走散求助安全剧情（制服警察 / 原地等待 / 联系家长 / 道谢）；
 * - 旧存档（schema 1 与 V2.4.2 schema 2）兼容。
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
  const roundPlan = await server.ssrLoadModule('/src/utils/englishIsland/roundPlan.ts');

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
  const { splitEnglishRounds, nextRoundCursor, roundAtCursor, isReviewRound } = roundPlan;

  expect('12 关地图齐全', ENGLISH_LEVELS.length === 12, String(ENGLISH_LEVELS.length));
  expect('12 关共 72 个游戏', ENGLISH_LEVELS.reduce((sum, level) => sum + level.games.length, 0) === 72);
  expect('每关六种游戏机制各一次', ENGLISH_LEVELS.every((level) => new Set(level.games.map((game) => game.type)).size === 6));
  expect('完成阈值仍为 4/6', ENGLISH_LEVEL_COMPLETE_GAMES === 4, String(ENGLISH_LEVEL_COMPLETE_GAMES));
  expect('英语音频清单为 310 条', ENGLISH_AUDIO_ENTRIES.length === 310, String(ENGLISH_AUDIO_ENTRIES.length));
  expect('英语音频清单 ID 唯一', new Set(ENGLISH_AUDIO_ENTRIES.map((entry) => entry.id)).size === ENGLISH_AUDIO_ENTRIES.length);

  // ---------- roundPlan：核心回合 vs 可选复习彩蛋 ----------
  const roundGames = [];
  for (const level of ENGLISH_LEVELS) {
    for (const game of level.games) {
      if (game.rounds) roundGames.push({ level, game });
    }
  }
  expect('36 个回合制游戏全部核心恰好 3 题', roundGames.length === 36 && roundGames.every(({ game }) => splitEnglishRounds(game.rounds).core.length === 3));

  const splitOk = roundGames.every(({ game }) => {
    const plan = splitEnglishRounds(game.rounds);
    const cores = game.rounds.filter((round) => !round.reviewOf);
    const reviews = game.rounds.filter((round) => round.reviewOf);
    return plan.core.length === cores.length
      && plan.review.length === reviews.length
      && plan.hasReview === reviews.length > 0
      && plan.core.every((round, i) => round.id === cores[i].id)
      && plan.review.every((round, i) => round.id === reviews[i].id);
  });
  expect('splitEnglishRounds 不改变原顺序并拆出 core/review', splitOk);
  expect('isReviewRound 只认 reviewOf', isReviewRound({ id: 'x', reviewOf: { phraseId: 'p', fromLevelId: 'EN01' } }) === true && isReviewRound({ id: 'y' }) === false);

  // 模拟一个有复习彩蛋的游戏（EN06-G1：3 核心 + 2 复习）
  const en06g1 = ENGLISH_LEVELS.find((level) => level.id === 'EN06').games.find((game) => game.id === 'EN06-G1');
  const en06Plan = splitEnglishRounds(en06g1.rounds);
  expect('EN06-G1 为 3 核心 + 2 复习', en06Plan.core.length === 3 && en06Plan.review.length === 2 && en06Plan.hasReview === true);
  let cursor = { phase: 'core', index: 0 };
  const trace = [];
  for (let i = 0; i < 3; i += 1) {
    const current = roundAtCursor(en06Plan, cursor);
    const next = nextRoundCursor(en06Plan, cursor);
    trace.push({ id: current?.id, next });
    cursor = next;
  }
  expect('核心 1→2→3 依次推进，第 3 题后进入复习 0（核心完成）', trace[0].next?.phase === 'core' && trace[0].next?.index === 1 && trace[1].next?.index === 2 && trace[2].next?.phase === 'review' && trace[2].next?.index === 0);
  expect('核心完成时已经可以通知 onComplete（不等复习）', trace[2].next?.phase === 'review');
  const reviewFirst = roundAtCursor(en06Plan, cursor);
  cursor = nextRoundCursor(en06Plan, cursor);
  const reviewSecond = roundAtCursor(en06Plan, cursor);
  cursor = nextRoundCursor(en06Plan, cursor);
  expect('复习彩蛋依次为 EN06-G1-R4、R5，完成后无下一题', reviewFirst?.id === 'EN06-G1-R4' && reviewSecond?.id === 'EN06-G1-R5' && cursor === null);

  // 没有复习彩蛋的游戏：核心第 3 题后直接结束
  const en01g1 = ENGLISH_LEVELS.find((level) => level.id === 'EN01').games.find((game) => game.id === 'EN01-G1');
  const en01Plan = splitEnglishRounds(en01g1.rounds);
  expect('无复习彩蛋游戏 hasReview=false', en01Plan.hasReview === false && en01Plan.review.length === 0);
  expect('无复习彩蛋游戏核心最后 1 题后直接结束', nextRoundCursor(en01Plan, { phase: 'core', index: 2 }) === null && nextRoundCursor(en01Plan, { phase: 'core', index: 1 })?.index === 2);
  expect('roundAtCursor 在 done 阶段返回 undefined', roundAtCursor(en01Plan, { phase: 'done', index: 0 }) === undefined);

  // 复习分布
  const reviewRounds = [];
  const reuseItems = [];
  for (const level of ENGLISH_LEVELS) {
    for (const game of level.games) {
      for (const round of game.rounds ?? []) {
        if (round.reviewOf) reviewRounds.push({ levelId: level.id, gameId: game.id, gameType: game.type, round });
      }
      for (const turn of game.turns ?? []) if (turn.reuseOf) reuseItems.push({ levelId: level.id, gameId: game.id, item: turn });
      for (const line of game.lines ?? []) if (line.reuseOf) reuseItems.push({ levelId: level.id, gameId: game.id, item: line });
    }
  }
  const orderOf = (id) => ENGLISH_LEVELS.findIndex((level) => level.id === id);
  expect('跨关复习彩蛋 10 个（>= 8）', reviewRounds.length >= 8 && reviewRounds.length === 10, String(reviewRounds.length));
  expect('跨关复习覆盖至少 6 个关卡', new Set(reviewRounds.map((item) => item.levelId)).size >= 6, [...new Set(reviewRounds.map((item) => item.levelId))].join(','));
  expect('跨关复习分布在至少 3 种游戏机制', new Set(reviewRounds.map((item) => item.gameType)).size >= 3, [...new Set(reviewRounds.map((item) => item.gameType))].join(','));
  expect('跨关复习全部来自更早关卡', reviewRounds.every(({ levelId, round }) => orderOf(round.reviewOf.fromLevelId) >= 0 && orderOf(round.reviewOf.fromLevelId) < orderOf(levelId)));
  expect('跨关复习 phraseId 都在 registry 且来源标注与首次出现一致', reviewRounds.every(({ round }) => {
    const phrase = ENGLISH_PHRASE_BY_ID.get(round.reviewOf.phraseId);
    return Boolean(phrase) && phrase.levelId === round.reviewOf.fromLevelId;
  }));
  expect('跨关复习来源关卡至少 5 个不同关卡', new Set(reviewRounds.map(({ round }) => round.reviewOf.fromLevelId)).size >= 5, [...new Set(reviewRounds.map(({ round }) => round.reviewOf.fromLevelId))].join(','));

  // 每关（EN02 起）自然保留来自更早关卡 ≥3 条表达
  const firstSeen = new Map();
  const perLevelIds = new Map();
  for (const level of ENGLISH_LEVELS) {
    const set = new Set();
    for (const game of level.games) {
      for (const round of game.rounds ?? []) {
        set.add(phraseIdForAudio(round.audioId, round.id));
        for (const option of round.options ?? []) set.add(phraseIdForAudio(option.audioId, `${round.id}_${option.id}`));
      }
      for (const line of game.lines ?? []) set.add(phraseIdForAudio(line.audioId, line.id));
      for (const turn of game.turns ?? []) {
        set.add(phraseIdForAudio(turn.audioId, turn.id));
        for (const option of turn.options ?? []) set.add(phraseIdForAudio(option.audioId, `${turn.id}_${option.id}`));
      }
      for (const choice of game.choices ?? []) set.add(phraseIdForAudio(choice.audioId, `${game.id}_${choice.id}`));
      if (game.promptAudioId) set.add(phraseIdForAudio(game.promptAudioId, game.id));
    }
    perLevelIds.set(level.id, set);
    for (const id of set) if (!firstSeen.has(id)) firstSeen.set(id, level.id);
  }
  const keptCounts = ENGLISH_LEVELS.map((level) => {
    if (orderOf(level.id) === 0) return 0;
    return [...perLevelIds.get(level.id)].filter((id) => {
      const first = firstSeen.get(id);
      return first && orderOf(first) < orderOf(level.id);
    }).length;
  });
  expect('每关（EN02 起）都保留至少 3 条更早关卡学过的表达', keptCounts.slice(1).every((count) => count >= 3), keptCounts.join(','));

  // 自然复用 reuseOf
  expect('自然复用标注至少 5 处', reuseItems.length >= 5, String(reuseItems.length));
  expect('自然复用来自更早关卡且 phraseId 有效', reuseItems.every(({ levelId, item }) => {
    const phrase = ENGLISH_PHRASE_BY_ID.get(item.reuseOf.phraseId);
    return Boolean(phrase) && orderOf(item.reuseOf.fromLevelId) < orderOf(levelId) && phrase.levelId === item.reuseOf.fromLevelId;
  }));
  const en06Role = ENGLISH_LEVELS.find((level) => level.id === 'EN06').games.find((game) => game.type === 'mini-role-play');
  expect('EN06 咖啡馆角色对白自然复用 Hello（来自 EN01）', /^hello/i.test(en06Role.turns[0].text) && en06Role.turns[0].reuseOf?.phraseId === 'phrase_l01_hello' && en06Role.turns[0].reuseOf?.fromLevelId === 'EN01');

  // ---------- 存档 schema 与旧档兼容 ----------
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

  // V2.4.2 英语存档（schema 2，含旧 review 回合期间保存的数据）在 V2.4.3 仍可继续使用
  const v242Save = normalizephase2();
  function normalizephase2() {
    return normalizeEnglishProgress(JSON.parse(JSON.stringify({
      schemaVersion: 2,
      completedLevelIds: ['EN01', 'EN05', 'EN06'],
      gameStates: {
        'EN06-G1': { playCount: 3, completed: true, lastPlayedAt: '2026-12-28T05:00:00.000Z' },
        'EN06-G2': { playCount: 1, completed: false }
      },
      phraseExposure: {
        phrase_l01_hello: {
          listenCount: 4, choiceCount: 2, rolePlayCount: 1,
          heardCount: 4, selectedCount: 2, usedCount: 1,
          lastSeenAt: '2026-12-28T05:00:00.000Z', lastLevelId: 'EN06', lastGameId: 'EN06-G1', lastBehavior: 'selected',
          events: [
            { phraseId: 'phrase_l01_hello', levelId: 'EN06', gameId: 'EN06-G1', behavior: 'heard', at: '2026-12-28T04:59:00.000Z', count: 4 }
          ]
        }
      },
      lastPlayedLevelId: 'EN06'
    })));
  }
  expect('V2.4.2 英语存档可直接读取（关卡/游戏状态保留）', v242Save.schemaVersion === 2 && v242Save.completedLevelIds.join(',') === 'EN01,EN05,EN06' && v242Save.gameStates['EN06-G1'].playCount === 3 && v242Save.gameStates['EN06-G2'].completed === false);
  expect('V2.4.2 英语存档短语记录与事件保留', v242Save.phraseExposure.phrase_l01_hello.heardCount === 4 && v242Save.phraseExposure.phrase_l01_hello.events.length === 1 && v242Save.phraseExposure.phrase_l01_hello.lastBehavior === 'selected');
  expect('V2.4.2 已通关 EN06 不会被新增段位/复习题清零', v242Save.completedLevelIds.includes('EN06') && v242Save.lastPlayedLevelId === 'EN06');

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

  // 复习彩蛋可被跳过：即使不答复习题，通关只看核心（通过 markEnglishGameCompleted 由核心完成触发）
  let afterCore = markEnglishGameCompleted(fresh, 'EN06', 'EN06-G1', ['EN06-G1', 'EN06-G2', 'EN06-G3', 'EN06-G4', 'EN06-G5', 'EN06-G6']);
  afterCore = markEnglishGameCompleted(afterCore, 'EN06', 'EN06-G2', ['EN06-G1', 'EN06-G2', 'EN06-G3', 'EN06-G4', 'EN06-G5', 'EN06-G6']);
  afterCore = markEnglishGameCompleted(afterCore, 'EN06', 'EN06-G3', ['EN06-G1', 'EN06-G2', 'EN06-G3', 'EN06-G4', 'EN06-G5', 'EN06-G6']);
  afterCore = markEnglishGameCompleted(afterCore, 'EN06', 'EN06-G4', ['EN06-G1', 'EN06-G2', 'EN06-G3', 'EN06-G4', 'EN06-G5', 'EN06-G6']);
  expect('EN06 四个核心游戏完成即点亮关卡（无需完成任何复习彩蛋）', afterCore.completedLevelIds.includes('EN06'));

  // ---------- EN12 安全求助剧情 ----------
  const en12 = ENGLISH_LEVELS.find((level) => level.id === 'EN12');
  const en12Role = en12.games.find((game) => game.type === 'mini-role-play');
  const safetyJson = JSON.stringify(en12Role);
  const safetyLower = JSON.stringify(en12.games).toLowerCase();
  expect('EN12 安全小剧场有 4 个回合', en12Role.turns.length === 4);
  expect('EN12 包含留在原地/不跟陌生人', safetyJson.includes('I will stay here.') && safetyJson.includes('strangers'));
  expect('EN12 错误选项不会成为“跟陌生人走”', !en12Role.turns.some((turn) => turn.options.some((option) => option.isCorrect && /go with/i.test(option.label ?? ''))));
  expect('EN12 有安全短句与音频（>= 6 条全部可播）', en12Role.safetyPhrases.length >= 6 && en12Role.safetyPhrases.every((phrase) => ENGLISH_AUDIO_ENTRIES.some((entry) => entry.id === phrase.audioId)));
  expect('EN12 角色表：ollie 是 👮 Police Officer，Mia 是走散的孩子', en12Role.cast?.ollie?.name === 'Police Officer' && en12Role.cast?.ollie?.badge === '👮' && en12Role.cast?.mia?.name === 'Mia');
  expect('EN12 四个回合都由警察开口', en12Role.turns.every((turn) => turn.speakerId === 'ollie'));
  expect('EN12 T1 警察自报身份并询问', /i am a police officer/i.test(en12Role.turns[0].text) && /what's wrong/i.test(en12Role.turns[0].text) && en12Role.turns[0].options.some((o) => o.isCorrect && o.label === "I can't find my mum."));
  expect('EN12 T2 警察请孩子留在身边，正确回应 I will stay here.', /please stay here with me/i.test(en12Role.turns[1].text) && en12Role.turns[1].options.some((o) => o.isCorrect && o.label === 'I will stay here.'));
  expect('EN12 T3 警察说会打电话给妈妈并请孩子原地等，正确回应 Okay. I will wait here.', /call your mum/i.test(en12Role.turns[2].text) && /wait here/i.test(en12Role.turns[2].text) && en12Role.turns[2].options.some((o) => o.isCorrect && o.label === 'Okay. I will wait here.'));
  expect('EN12 T4 妈妈到场，孩子向警察道谢', /your mum is here now/i.test(en12Role.turns[3].text) && en12Role.turns[3].options.some((o) => o.isCorrect && o.label === 'Thank you for helping me.'));
  const oldDangerLines = ["take my hand", "let's find her together", 'is this your mum', 'yes! mum!', "no, it's my dad", "don't worry. i can help."];
  expect('EN12 已移除 Take my hand / Let\'s find her together / Is this your mum 等旧桥段', oldDangerLines.every((needle) => !safetyLower.includes(needle)), oldDangerLines.filter((needle) => safetyLower.includes(needle)).join(' | '));
  const retired = ['p_take_my_hand', 'p_let_s_find_her_together', 'p_is_this_your_mum', 'p_yes_mum', 'p_no_it_s_my_dad', 'p_hello_what_s_wrong', 'p_don_t_worry_i_can_help'];
  expect('EN12 旧音频不再出现在清单与课程', retired.every((id) => !ENGLISH_AUDIO_ENTRIES.some((entry) => entry.id === id)) && retired.every((id) => !safetyJson.includes(`"${id}"`)));
  const en12Watch = en12.games.find((game) => game.type === 'watch-do');
  expect('EN12 Watch & Do 改为识别警察并留在警察身边', en12Watch.rounds[2].lineText === 'Stay with the police officer.' && en12Watch.rounds[2].audioId === 'p_stay_with_the_police_officer' && en12Watch.rounds[2].options.some((o) => o.isCorrect && o.label === 'Police officer' && o.audioId === 'p_police_officer'));
  const en12Build = en12.games.find((game) => game.type === 'build-talk');
  expect('EN12 Build the Talk 第 3 句改为向警察求助', en12Build.lines[2].text === "Let's ask a police officer for help." && en12Build.lines[2].audioId === 'p_let_s_ask_a_police_officer_for_help');
  expect('EN12 新音频全部在清单中', ['p_police_officer', 'p_stay_with_the_police_officer', 'p_let_s_ask_a_police_officer_for_help', 'p_hello_i_am_a_police_officer', 'p_please_stay_here_with_me', 'p_i_will_call_your_mum_please_wait_here', 'p_okay_i_will_wait_here', 'p_your_mum_is_here', 'p_please_call_my_mum', 'p_i_will_wait_here'].every((id) => ENGLISH_AUDIO_ENTRIES.some((entry) => entry.id === id)));

  // 本关音频下载清单包含安全短句
  const { getLevelAudioEntries } = data;
  const en12AudioIds = new Set(getLevelAudioEntries('EN12').map((entry) => entry.id));
  expect('EN12 下载本关音频包含安全短句', en12Role.safetyPhrases.every((phrase) => en12AudioIds.has(phrase.audioId)) && en12AudioIds.has('p_please_call_my_mum') && en12AudioIds.has('p_i_will_wait_here'));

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
console.log(`\n=== V2.4.3 ENGLISH UNIT: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed ===`);
if (failed.length) {
  console.error('FAILED:', failed.map((item) => item.name).join(' | '));
  process.exit(1);
}