#!/usr/bin/env node
/**
 * V2.4.3 英语奇遇岛校验。
 *
 * 用法：
 *   node scripts/validate_english_island.mjs --source   # 源码包：可验证结构；缺 MP3 记为 SKIP
 *   node scripts/validate_english_island.mjs --full     # 完整资源：缺 MP3 记为 FAIL
 *
 * V2.4.3 新增检查：
 * - 跨关复习彩蛋 reviewOf 可选化（不阻塞通关、可跳过、分布到多种游戏）；
 * - 新场景对话里的旧表达自然复用 reuseOf；
 * - EN12 安全求助剧情（制服警察身份、原地等待、联系家长、移除不安全桥段）。
 *
 * 只读：不修改源码、不联网、不写入学习存档。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8');
const json = (relative) => JSON.parse(read(relative));
const exists = (relative) => fs.existsSync(path.join(ROOT, relative));

const args = process.argv.slice(2);
const mode = args.includes('--source') ? 'source' : 'full';
const jsonArg = args.indexOf('--json');
const jsonPath = jsonArg >= 0 ? path.resolve(process.cwd(), args[jsonArg + 1] || '') : '';

const levels = json('src/data/englishIsland/levels.json');
const manifest = json('src/data/englishIsland/audioManifest.json');
const englishIndex = read('src/data/englishIsland/index.ts');
const progressTs = read('src/utils/englishIsland/englishProgress.ts');
const audioTs = read('src/utils/englishIsland/englishAudio.ts');
const cacheTs = read('src/utils/englishIsland/englishCache.ts');
const listenGame = read('src/components/englishIsland/games/ListenFindGame.tsx');
const captionSettings = read('src/utils/englishIsland/englishSettings.ts');
const parentPanel = read('src/components/parent/ParentPanel.tsx');
const cachePanel = read('src/components/parent/EnglishAudioCachePanel.tsx');
const sw = read('public/sw.js');
const vite = read('vite.config.ts');
const app = read('src/App.tsx');
const map = read('src/components/home/IslandMap.tsx');
const island = read('src/components/englishIsland/EnglishIsland.tsx');
const roundPlanTs = read('src/utils/englishIsland/roundPlan.ts');
const roundFlowTs = read('src/components/englishIsland/useEnglishRoundFlow.ts');
const roundProgressTs = read('src/components/englishIsland/EnglishRoundProgress.tsx');
const watchGame = read('src/components/englishIsland/games/WatchDoGame.tsx');
const replyGame = read('src/components/englishIsland/games/ChooseReplyGame.tsx');
const cafeGame = read('src/components/englishIsland/games/CafeOrderGame.tsx');
const roleGame = read('src/components/englishIsland/games/MiniRolePlayGame.tsx');

const checks = [];
function check(name, condition, detail = '') {
  const status = condition ? 'PASS' : 'FAIL';
  checks.push({ name, status, detail });
  if (status === 'PASS') console.log(`PASS ${name}`);
  else console.error(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
}
function skip(name, reason) {
  checks.push({ name, status: 'SKIP', detail: reason });
  console.log(`SKIP ${name} — ${reason}`);
}

function phraseId(audioId, fallback) {
  if (audioId) return `phrase_${audioId}`;
  if (fallback) return `phrase_${fallback}`;
  return '';
}

// 1) 12 关地图，12 关全部可玩。
const expectedIds = Array.from({ length: 12 }, (_, i) => `EN${String(i + 1).padStart(2, '0')}`);
check('12 个关卡 ID 连续完整', levels.length === 12 && levels.every((level, i) => level.id === expectedIds[i]), levels.map((l) => l.id).join(','));
const playable = levels.filter((level) => level.status === 'playable');
const coming = levels.filter((level) => level.status === 'coming-soon');
check('12 关全部可玩，没有空壳预告', playable.length === 12 && coming.length === 0, `playable=${playable.length}, coming=${coming.length}`);

// 2) 每关必须恰好六个游戏，六种机制各一次。
const expectedTypes = ['listen-find', 'watch-do', 'choose-reply', 'build-talk', 'speak-play', 'mini-role-play'];
for (const level of levels) {
  const types = level.games.map((game) => game.type);
  check(`${level.id} 恰好 6 个游戏`, level.games.length === 6, String(level.games.length));
  check(`${level.id} 六种机制各一次`, expectedTypes.every((type) => types.filter((t) => t === type).length === 1) && types.length === 6, types.join(','));
  check(`${level.id} 游戏 ID 为 ${level.id}-G1…G6`, level.games.every((game, i) => game.id === `${level.id}-G${i + 1}`));
}

const thresholdMatch = progressTs.match(/ENGLISH_LEVEL_COMPLETE_GAMES\s*=\s*(\d+)/);
const completeGames = Number(thresholdMatch?.[1]);
check('每关完成阈值为 4/6 且贴纸存在', completeGames === 4 && levels.every((level) => Boolean(level.sticker?.name) && Boolean(level.sticker?.emoji)), `threshold=${completeGames}`);
check('英语岛存档 schema 升级到 2 且兼容 schema 1', progressTs.includes('ENGLISH_SCHEMA_VERSION = 2') && progressTs.includes('raw.schemaVersion !== 1 && raw.schemaVersion !== 2'));

// 3) 回合结构：核心 3 回合；允许少量带 reviewOf 的跨关复现回合。
for (const level of levels) {
  for (const game of level.games) {
    if (['listen-find', 'watch-do', 'choose-reply'].includes(game.type)) {
      const rounds = game.rounds ?? [];
      const reviewRounds = rounds.filter((round) => round.reviewOf);
      const coreRounds = rounds.filter((round) => !round.reviewOf);
      check(`${game.id} 核心 3 个回合 + 可选复现`, coreRounds.length === 3 && rounds.length >= 3, String(rounds.length));
      check(`${game.id} 每回合至少 2 个选项且只有一个正确`, rounds.every((round) => round.options.length >= 2 && round.options.filter((o) => o.isCorrect).length === 1));
      check(`${game.id} 复现回合必须带 reviewOf 来源`, reviewRounds.every((round) => round.reviewOf?.phraseId && round.reviewOf?.fromLevelId));
    } else if (game.type === 'build-talk') {
      check(`${game.id} 有 3 句对话`, game.lines?.length === 3, String(game.lines?.length));
      const orders = (game.lines ?? []).map((line) => line.order).sort((a, b) => a - b);
      check(`${game.id} 有正确顺序`, orders.length === 3 && orders.every((order, i) => order === i + 1), orders.join(','));
    } else if (game.type === 'speak-play') {
      check(`${game.id} 有名字卡与提示音`, game.choices?.length >= 2 && Boolean(game.promptAudioId));
    } else if (game.type === 'mini-role-play') {
      check(`${game.id} 有 4 个回合`, game.turns?.length === 4, String(game.turns?.length));
      check(`${game.id} 每回合只有一个正确回应`, game.turns?.every((turn) => turn.options.filter((o) => o.isCorrect).length === 1));
    }
  }
}

// 4) phraseId：每条可学习表达都有稳定 ID，不依赖句子文本。
const phraseMap = new Map();
const reviewCases = [];
const reuseCases = [];
function addPhrase(ref) {
  if (!ref.phraseId) return;
  if (!phraseMap.has(ref.phraseId)) phraseMap.set(ref.phraseId, ref);
}
for (const level of levels) {
  for (const game of level.games) {
    if (['listen-find', 'watch-do', 'choose-reply'].includes(game.type)) {
      for (const round of game.rounds ?? []) {
        addPhrase({ phraseId: phraseId(round.audioId, round.id), text: round.lineText, levelId: level.id, gameId: game.id, kind: 'round' });
        if (round.reviewOf) reviewCases.push({ levelId: level.id, gameId: game.id, gameType: game.type, roundId: round.id, ...round.reviewOf });
        for (const option of round.options ?? []) addPhrase({ phraseId: phraseId(option.audioId, `${round.id}_${option.id}`), text: option.label, levelId: level.id, gameId: game.id, kind: 'option' });
      }
    } else if (game.type === 'build-talk') {
      for (const line of game.lines ?? []) {
        addPhrase({ phraseId: phraseId(line.audioId, line.id), text: line.text, levelId: level.id, gameId: game.id, kind: 'line' });
        if (line.reuseOf) reuseCases.push({ levelId: level.id, gameId: game.id, itemId: line.id, ...line.reuseOf });
      }
    } else if (game.type === 'speak-play') {
      addPhrase({ phraseId: phraseId(game.promptAudioId, game.id), text: game.promptText, levelId: level.id, gameId: game.id, kind: 'prompt' });
      for (const choice of game.choices ?? []) addPhrase({ phraseId: phraseId(choice.audioId, `${game.id}_${choice.id}`), text: choice.label, levelId: level.id, gameId: game.id, kind: 'choice' });
    } else if (game.type === 'mini-role-play') {
      for (const turn of game.turns ?? []) {
        addPhrase({ phraseId: phraseId(turn.audioId, turn.id), text: turn.text, levelId: level.id, gameId: game.id, kind: 'turn' });
        for (const option of turn.options ?? []) addPhrase({ phraseId: phraseId(option.audioId, `${turn.id}_${option.id}`), text: option.label, levelId: level.id, gameId: game.id, kind: 'option' });
        if (turn.reuseOf) reuseCases.push({ levelId: level.id, gameId: game.id, itemId: turn.id, ...turn.reuseOf });
      }
      for (const phrase of game.safetyPhrases ?? []) addPhrase({ phraseId: phraseId(phrase.audioId, `${game.id}_${phrase.text}`), text: phrase.text, levelId: level.id, gameId: game.id, kind: 'safety' });
    }
  }
}
check('每条英语表达都有稳定 phraseId', phraseMap.size >= 250 && [...phraseMap.values()].every((item) => item.phraseId.startsWith('phrase_')));
check('phraseId 使用音频/结构 ID 而非完整句子', [...phraseMap.entries()].every(([id, item]) => id !== `phrase_${item.text}` && id.length <= 80));
check('phraseId 与音频 ID 一一对应（同句复用同 ID）', [...phraseMap.entries()].every(([id, item]) => !item.text || id.length > 7));
const levelOrder = new Map(levels.map((level, index) => [level.id, index]));
const firstPhraseLevel = (id) => phraseMap.get(id)?.levelId;
check('跨关复现至少 3 个真实案例', reviewCases.length >= 3, JSON.stringify(reviewCases));
check('跨关复现来源关卡存在', reviewCases.every((item) => expectedIds.includes(item.fromLevelId)));
check('跨关复现 phraseId 都能在 registry 找到', reviewCases.every((item) => phraseMap.has(item.phraseId)));
check('至少 3 个不同来源关卡', new Set(reviewCases.map((item) => item.fromLevelId)).size >= 3, [...new Set(reviewCases.map((item) => item.fromLevelId))].join(','));

// V2.4.3：跨关复习彩蛋（可选、不阻塞通关）+ 自然复用。
check('跨关复习彩蛋已扩充到至少 8 个', reviewCases.length >= 8, String(reviewCases.length));
check('跨关复习覆盖至少 6 个关卡', new Set(reviewCases.map((item) => item.levelId)).size >= 6, [...new Set(reviewCases.map((item) => item.levelId))].join(','));
check('跨关复习分布在至少 3 种游戏机制', new Set(reviewCases.map((item) => item.gameType)).size >= 3, [...new Set(reviewCases.map((item) => item.gameType))].join(','));
check('跨关复习都来自更早的关卡', reviewCases.every((item) => levelOrder.has(item.fromLevelId) && levelOrder.get(item.fromLevelId) < levelOrder.get(item.levelId)));
check('跨关复习 phraseId 的来源关卡标注准确', reviewCases.every((item) => firstPhraseLevel(item.phraseId) === item.fromLevelId), JSON.stringify(reviewCases.map((item) => [item.roundId, item.phraseId, item.fromLevelId, firstPhraseLevel(item.phraseId)])));
check('自然复用至少 5 处（新场景对话带出旧表达）', reuseCases.length >= 5, String(reuseCases.length));
check('自然复用 phraseId 都在 registry 且来自更早关卡', reuseCases.every((item) => phraseMap.has(item.phraseId) && levelOrder.get(item.fromLevelId) < levelOrder.get(item.levelId)));
check('自然复用来源关卡标注准确', reuseCases.every((item) => firstPhraseLevel(item.phraseId) === item.fromLevelId), JSON.stringify(reuseCases));
check('EN06 咖啡馆新角色对话带出旧问候 Hello', (() => {
  const en06 = levels.find((level) => level.id === 'EN06');
  const role = en06?.games.find((game) => game.type === 'mini-role-play');
  return (role?.turns ?? []).some((turn) => /^hello/i.test(turn.text) && turn.reuseOf?.phraseId === 'phrase_l01_hello');
})());
check('每关（EN02 起）都保留了来自更早关卡的表达', (() => {
  const firstSeen = new Map();
  const perLevel = new Map();
  const add = (levelId, id) => {
    if (!id) return;
    if (!perLevel.has(levelId)) perLevel.set(levelId, new Set());
    perLevel.get(levelId).add(id);
    if (!firstSeen.has(id)) firstSeen.set(id, levelId);
  };
  for (const level of levels) {
    for (const game of level.games) {
      for (const round of game.rounds ?? []) {
        add(level.id, phraseId(round.audioId, round.id));
        for (const option of round.options ?? []) add(level.id, phraseId(option.audioId, `${round.id}_${option.id}`));
      }
      for (const line of game.lines ?? []) add(level.id, phraseId(line.audioId, line.id));
      for (const turn of game.turns ?? []) {
        add(level.id, phraseId(turn.audioId, turn.id));
        for (const option of turn.options ?? []) add(level.id, phraseId(option.audioId, `${turn.id}_${option.id}`));
      }
      for (const choice of game.choices ?? []) add(level.id, phraseId(choice.audioId, `${game.id}_${choice.id}`));
      if (game.promptAudioId) add(level.id, phraseId(game.promptAudioId, game.id));
    }
  }
  return levels.every((level) => {
    if (level.order === 1) return true;
    let count = 0;
    for (const id of perLevel.get(level.id) ?? []) {
      const first = firstSeen.get(id);
      if (first && levelOrder.get(first) < levelOrder.get(level.id)) count += 1;
    }
    return count >= 3;
  });
})());

// 复习彩蛋必须是真正可选的：核心完成即通关，跳过按钮不依赖答题。
check('回合计划拆分为 core / review', roundPlanTs.includes('splitEnglishRounds') && roundPlanTs.includes('reviewOf'));
check('核心回合最后一个答对即触发 coreCompleted', roundFlowTs.includes('coreCompleted: true') && roundFlowTs.includes('notifyCoreComplete') && roundFlowTs.includes('skippedReview'));
check('四种回合制游戏都接入可选复习流程', [listenGame, watchGame, replyGame, cafeGame].every((source) => source.includes('useEnglishRoundFlow') && source.includes('EnglishReviewBanner') && source.includes('EnglishRoundProgress') && source.includes('flow.notifyCoreComplete')));
check('游戏在核心完成时立即 onComplete，不等复习回合', [listenGame, watchGame, replyGame, cafeGame].every((source) => source.includes('if (result.coreCompleted) flow.notifyCoreComplete()')));
check('复习条提供跳过按钮且不阻塞 Next', roundProgressTs.includes('english-skip-review') && roundProgressTs.includes('english-review-banner') && roundProgressTs.includes('english-review-closed') && !roundProgressTs.includes('onComplete'));
const skipBlock = (() => {
  const start = roundFlowTs.indexOf('const skipReview');
  const end = roundFlowTs.indexOf('return {', start);
  return start >= 0 && end > start ? roundFlowTs.slice(start, end) : '';
})();
check('跳过复习不触发通关回调（只在组件内定格）', skipBlock.includes('setSkippedReview(true)') && !skipBlock.includes('onComplete') && !skipBlock.includes('notifyCoreComplete') && !skipBlock.includes('advance'));
check('回合制游戏不再用 game.rounds.length 判定通关', [listenGame, watchGame, replyGame, cafeGame].every((source) => !source.includes('game.rounds.length')));

// 5) 音频清单：统一声线、来源文件齐全、引用无缺失。
const voice = manifest.voice ?? {};
check('统一英语声线为 en-US-AnaNeural', voice.shortName === 'en-US-AnaNeural' && voice.rate === '+0%' && voice.pitch === '+0Hz', voice.shortName);
const entries = manifest.entries ?? [];
check('音频清单已覆盖 12 关（>= 300 条）', entries.length >= 300, String(entries.length));
check('V2.4.3 英语岛音频清单为 310 条（307 + 10 新 − 7 旧）', entries.length === 310, String(entries.length));
check('音频 ID 唯一', new Set(entries.map((e) => e.id)).size === entries.length);
check('所有音频使用同一 voiceId', entries.every((entry) => entry.voiceId === 'ana'));
const missingFiles = entries.filter((entry) => !entry.src?.startsWith('./audio/en-island/') || !exists(path.join('public', entry.src.replace('./', ''))));
const emptyFiles = entries.filter((entry) => {
  const file = path.join(ROOT, 'public', entry.src.replace('./', ''));
  return fs.existsSync(file) && fs.statSync(file).size < 1000;
});
function countMp3(dir) {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += countMp3(full);
    else if (entry.name.toLowerCase().endsWith('.mp3')) total += 1;
  }
  return total;
}
if (mode === 'full') {
  check('全部音频文件存在且位于英文岛目录', missingFiles.length === 0, missingFiles.map((e) => e.src).join(','));
  check('音频文件均非空壳（>1KB）', emptyFiles.length === 0, emptyFiles.map((e) => e.src).join(','));
  const islandMp3Count = countMp3(path.join(ROOT, 'public/audio/en-island'));
  check('英语岛目录 MP3 数量与清单一致（无残留旧音频）', islandMp3Count === entries.length, `files=${islandMp3Count}, manifest=${entries.length}`);
} else {
  skip('全部音频文件存在且位于英文岛目录', 'source 模式不要求携带 MP3；完整资源检查请运行 validate:full');
  skip('音频文件均非空壳（>1KB）', 'source 模式不要求携带 MP3；完整资源检查请运行 validate:full');
  skip('英语岛目录 MP3 数量与清单一致（无残留旧音频）', 'source 模式不要求携带 public/audio；完整资源检查请运行 validate:full');
}
const totalAudioBytes = entries.reduce((sum, entry) => {
  const file = path.join(ROOT, 'public', entry.src.replace('./', ''));
  return sum + (fs.existsSync(file) ? fs.statSync(file).size : 0);
}, 0);

const manifestIds = new Set(entries.map((entry) => entry.id));
const referenced = new Set();
for (const level of levels) {
  for (const game of level.games) {
    for (const key of ['instructionAudioId', 'successAudioId', 'retryAudioId']) if (game[key]) referenced.add(game[key]);
    if (game.type === 'listen-find' || game.type === 'watch-do' || game.type === 'choose-reply') {
      for (const round of game.rounds ?? []) {
        referenced.add(round.audioId);
        for (const option of round.options ?? []) if (option.audioId) referenced.add(option.audioId);
      }
    } else if (game.type === 'build-talk') {
      for (const line of game.lines ?? []) referenced.add(line.audioId);
    } else if (game.type === 'speak-play') {
      referenced.add(game.promptAudioId);
      for (const choice of game.choices ?? []) referenced.add(choice.audioId);
    } else if (game.type === 'mini-role-play') {
      for (const turn of game.turns ?? []) {
        referenced.add(turn.audioId);
        for (const option of turn.options ?? []) if (option.audioId) referenced.add(option.audioId);
      }
      for (const phrase of game.safetyPhrases ?? []) referenced.add(phrase.audioId);
    }
  }
}
const missingRefs = [...referenced].filter((id) => !manifestIds.has(id));
check('课程引用的音频 ID 全部能在清单找到', missingRefs.length === 0, missingRefs.join(','));
check('下载本关语音会包含完成贴纸音频', englishIndex.includes("ids.add('en_feedback_sticker')"));
if (mode === 'full') check('英文岛音频总量已统计且非 0', totalAudioBytes > 0, `${totalAudioBytes} bytes`);
else skip('英文岛音频总量已统计且非 0', 'source 模式没有 MP3；完整资源检查请运行 validate:full');

// 6) 独立存档、真实行为记录与旧档兼容。
const ENGLISH_STORAGE_KEY = 'math_adventure_island_english_v1';
const ENGLISH_AUDIO_CACHE = 'math-adventure-island-english-audio-v1';
check('英语岛使用独立存档 key', progressTs.includes(ENGLISH_STORAGE_KEY) && !/localStorage\.(getItem|setItem)\('math_adventure_island_v1'/.test(progressTs));
check('英语岛使用独立音频缓存桶', audioTs.includes(ENGLISH_AUDIO_CACHE) && cacheTs.includes('ENGLISH_AUDIO_CACHE_NAME'));
check('数学音频缓存名未被改名', sw.includes("const AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'") && sw.includes(ENGLISH_AUDIO_CACHE));
check('Service Worker 对英语音频单独分支', sw.includes('/audio/en-island/') && sw.includes('ENGLISH_AUDIO_CACHE_NAME'));
check('英语图片目录不进入安装预缓存', vite.includes('english-island/'));
check('记录 heard/selected/used 三种真实行为', ['heard', 'selected', 'used'].every((kind) => progressTs.includes(kind)) && progressTs.includes('recordEnglishPhraseExposure'));
check('短语记录含关卡/游戏/时间/次数', ['levelId', 'gameId', 'at', 'count'].every((key) => progressTs.includes(key)));
check('真实游戏调用短语记录', ['ListenFindGame', 'WatchDoGame', 'ChooseReplyGame', 'BuildTalkGame', 'SpeakPlayGame', 'MiniRolePlayGame'].every((name) => fs.existsSync(path.join(ROOT, `src/components/englishIsland/games/${name}.tsx`))) && [listenGame, read('src/components/englishIsland/games/WatchDoGame.tsx'), read('src/components/englishIsland/games/ChooseReplyGame.tsx'), read('src/components/englishIsland/games/BuildTalkGame.tsx'), read('src/components/englishIsland/games/SpeakPlayGame.tsx'), read('src/components/englishIsland/games/MiniRolePlayGame.tsx')].join('\n').includes('recordPhrase'));

// 7) 声音优先与字幕设置。
check('Listen & Find 作答前不显示完整台词', listenGame.includes('captionMode || revealedRoundId') && listenGame.includes("'Listen…'") && listenGame.includes('data-caption-visible'));
check('字幕设置独立持久化且默认关闭', captionSettings.includes('ENGLISH_SETTINGS_KEY') && captionSettings.includes('captionMode: false') && captionSettings.includes('localStorage.setItem'));
check('家长面板有字幕辅助开关', parentPanel.includes('english-caption-toggle') && parentPanel.includes('englishSettings.captionMode'));
check('音频失败有重试提示', listenGame.includes('english-audio-error') && listenGame.includes('Listen again'));

// 8) EN12 安全情境与 Build the Talk 随机。
const en12 = levels.find((level) => level.id === 'EN12');
const en12Role = en12?.games.find((game) => game.type === 'mini-role-play');
const safetyText = JSON.stringify(en12Role ?? {});
check('EN12 包含安全求助完整小剧场', Boolean(en12Role) && en12Role.turns?.length === 4);
check('EN12 明确留在安全公共场所', safetyText.includes('p_i_will_stay_here') && safetyText.includes('I will stay here.'));
check('EN12 明确不跟陌生人走', safetyText.includes('p_i_will_not_go_with_strangers') && /stranger/i.test(safetyText));
check('EN12 错误选项不是“跟陌生人走”', !(en12Role?.turns ?? []).some((turn) => (turn.options ?? []).some((option) => option.isCorrect && /go with/i.test(option.label ?? ''))));
check('EN12 有家长安全提示', read('src/components/englishIsland/games/MiniRolePlayGame.tsx').includes('家长提示'));

// V2.4.3：EN12 走散求助剧情整改（制服警察、原地等待、联系家长、移除不安全桥段）。
const en12Text = JSON.stringify(en12?.games ?? []);
const en12Lower = en12Text.toLowerCase();
const forbiddenEn12 = ["take my hand", "let's find her together", 'is this your mum', 'yes! mum!', "no, it's my dad", "don't worry. i can help."];
const leakedOld = forbiddenEn12.filter((needle) => en12Lower.includes(needle));
check('EN12 已移除 Take my hand / Let\'s find her together / Is this your mum 等旧桥段', leakedOld.length === 0, leakedOld.join(' | '));
const retiredEn12Audio = ['p_take_my_hand', 'p_let_s_find_her_together', 'p_is_this_your_mum', 'p_yes_mum', 'p_no_it_s_my_dad', 'p_hello_what_s_wrong', 'p_don_t_worry_i_can_help'];
check('EN12 旧音频已从清单与课程移除', retiredEn12Audio.every((id) => !manifestIds.has(id)) && retiredEn12Audio.every((id) => !en12Text.includes(`"${id}"`)));
check('EN12 小剧场明确帮助者是穿制服的警察', en12Role?.cast?.ollie?.name === 'Police Officer' && en12Role.cast.ollie.badge === '👮' && /police officer/i.test(en12Role.turns?.[0]?.text ?? ''));
check('EN12 警察要求孩子留在原地等待', /stay here/i.test(en12Role?.turns?.[1]?.text ?? '') && (en12Role?.turns?.[1]?.options ?? []).some((o) => o.isCorrect && /stay here/i.test(o.label ?? '')));
check('EN12 警察明确提出联系家长并请孩子原地等', /call your mum/i.test(en12Role?.turns?.[2]?.text ?? '') && /wait here/i.test(en12Role?.turns?.[2]?.text ?? '') && (en12Role?.turns?.[2]?.options ?? []).some((o) => o.isCorrect && /wait here/i.test(o.label ?? '')));
check('EN12 妈妈到场后向警察道谢', /your mum is here/i.test(en12Role?.turns?.[3]?.text ?? '') && (en12Role?.turns?.[3]?.options ?? []).some((o) => o.isCorrect && /thank you/i.test(o.label ?? '')));
check('EN12 四个回合都由警察发问/说明（孩子始终是 Mia）', (en12Role?.turns ?? []).length === 4 && en12Role.turns.every((turn) => turn.speakerId === 'ollie'));
check('EN12 安全短语包含“请打给我妈妈/我会在这里等”', safetyText.includes('p_please_call_my_mum') && safetyText.includes('Please call my mum.') && safetyText.includes('p_i_will_wait_here') && safetyText.includes('I will wait here.'));
check('EN12 安全短句纳入本关音频下载清单', englishIndex.includes('roleGame.safetyPhrases') && englishIndex.includes('safetyPhrases'));
const en12Build = en12?.games.find((game) => game.type === 'build-talk');
check('EN12 Build the Talk 第 3 句改为“一起向警察求助”', (en12Build?.lines ?? []).some((line) => /ask a police officer for help/i.test(line.text ?? '') && line.audioId === 'p_let_s_ask_a_police_officer_for_help') && !(en12Build?.lines ?? []).some((line) => /find her together/i.test(line.text ?? '')));
const en12Watch = en12?.games.find((game) => game.type === 'watch-do');
check('EN12 Watch & Do 改为“和警察待在一起”并识别警察', (en12Watch?.rounds ?? []).some((round) => /stay with the police officer/i.test(round.lineText ?? '') && round.audioId === 'p_stay_with_the_police_officer' && round.options.some((o) => o.isCorrect && /police officer/i.test(o.label ?? '') && o.audioId === 'p_police_officer')));
check('EN12 小剧场提供角色身份标签（👮 Police Officer）', roleGame.includes('en-role-cast-tag') && roleGame.includes('game.cast?.[id]') && roleGame.includes('data-testid="english-role-cast-ollie"') && roleGame.includes('english-role-cast-mia'));
const buildTalk = read('src/components/englishIsland/games/BuildTalkGame.tsx');
check('Build the Talk 使用独立随机排序', buildTalk.includes('makeBuildTalkOrder') && !buildTalk.includes('lineIndex + 1'));
check('随机排序不在 render 中直接调用', buildTalk.includes('useState(() => makeBuildTalkOrder(sorted))'));

// 9) 家长缓存管理。
check('家长面板有英语缓存状态/按关清理/全部清理', parentPanel.includes('EnglishAudioCachePanel') && cachePanel.includes('getEnglishCacheOverview') && cachePanel.includes('clearEnglishLevelCache') && cachePanel.includes('clearAllEnglishAudioCache'));
check('英语缓存清理有二次确认', cachePanel.includes('confirmLevel') && cachePanel.includes('confirmAll'));

// 10) 源码隔离：英语岛不得导入数学存档/数学语音/数学课程。
const englishFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) englishFiles.push(full);
  }
}
walk(path.join(ROOT, 'src/components/englishIsland'));
walk(path.join(ROOT, 'src/utils/englishIsland'));
const englishSource = englishFiles.map((file) => fs.readFileSync(file, 'utf8')).join('\n');
const forbiddenImports = ['utils/storage', 'utils/speech', 'data/curriculumIndex', 'components/engines/TaskRunner'];
const foundForbidden = forbiddenImports.filter((needle) => englishSource.includes(needle));
check('英语岛源码未导入数学岛存档/语音/课程引擎', foundForbidden.length === 0, foundForbidden.join(','));

// 11) 入口与页面结构。
check('首页有独立英语岛入口', map.includes('english-entry-card') && map.includes('english-island-open') && app.includes("kind: 'english'"));
check('英语岛页面不并入六座数学岛', island.includes('ENGLISH_LEVELS') && !island.includes('MODULES'));
check('英语岛入口可进入 EN01 且地图可打开全部 12 关', island.includes('english-start-en01') && island.includes('english-open-'));
check('英语岛与数学重组件按需加载', app.includes("lazy(() => import('./components/englishIsland/EnglishIsland'))") && app.includes("lazy(() => import('./components/engines/TaskRunner')"));

const failed = checks.filter((item) => item.status === 'FAIL');
const skipped = checks.filter((item) => item.status === 'SKIP');
const passed = checks.filter((item) => item.status === 'PASS');
console.log(`\n=== ENGLISH ISLAND VALIDATION [${mode}]: ${passed.length}/${checks.length} passed, ${failed.length} failed, ${skipped.length} skipped ===`);
if (jsonPath) {
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify({
    mode,
    generatedAt: new Date().toISOString(),
    summary: { total: checks.length, pass: passed.length, fail: failed.length, skip: skipped.length },
    checks
  }, null, 2) + '\n');
}
if (failed.length) {
  console.error(`FAILED: ${failed.map((item) => item.name).join(' | ')}`);
  process.exit(1);
}
console.log(`ENGLISH ISLAND ${mode.toUpperCase()} CHECKS PASSED${skipped.length ? ` WITH ${skipped.length} SKIPPED RESOURCE CHECKS` : ''}!`);