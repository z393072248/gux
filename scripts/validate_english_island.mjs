#!/usr/bin/env node
/**
 * V2.4 英语奇遇岛静态校验。
 * 目标：课程结构、六种游戏、音频清单/文件、独立存档与独立缓存、PWA 隔离。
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

const levels = json('src/data/englishIsland/levels.json');
const manifest = json('src/data/englishIsland/audioManifest.json');
const englishIndex = read('src/data/englishIsland/index.ts');
const progressTs = read('src/utils/englishIsland/englishProgress.ts');
const audioTs = read('src/utils/englishIsland/englishAudio.ts');
const cacheTs = read('src/utils/englishIsland/englishCache.ts');
const sw = read('public/sw.js');
const vite = read('vite.config.ts');

const checks = [];
function check(name, condition, detail = '') {
  checks.push({ name, ok: Boolean(condition), detail });
  if (!condition) console.error(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  else console.log(`PASS ${name}`);
}

// 1) 12 关地图，只有 EN01 开放。
const expectedIds = Array.from({ length: 12 }, (_, i) => `EN${String(i + 1).padStart(2, '0')}`);
check('12 个关卡 ID 连续完整', levels.length === 12 && levels.every((level, i) => level.id === expectedIds[i]), levels.map((l) => l.id).join(','));
const playable = levels.filter((level) => level.status === 'playable');
const coming = levels.filter((level) => level.status === 'coming-soon');
check('仅 EN01 可玩，其余 11 关为预告', playable.length === 1 && playable[0].id === 'EN01' && coming.length === 11 && coming.every((level) => level.games.length === 0));

// 2) EN01 必须恰好六个游戏，六种机制各一次。
const en01 = levels.find((level) => level.id === 'EN01');
const expectedTypes = ['listen-find', 'watch-do', 'choose-reply', 'build-talk', 'speak-play', 'mini-role-play'];
const types = en01?.games.map((game) => game.type) ?? [];
check('EN01 恰好 6 个游戏', en01?.games.length === 6, String(en01?.games.length));
check('EN01 六种机制各一次', expectedTypes.every((type) => types.filter((t) => t === type).length === 1) && types.length === 6, types.join(','));
check('EN01 游戏 ID 为 EN01-G1…G6', en01?.games.every((game, i) => game.id === `EN01-G${i + 1}`));

const thresholdMatch = progressTs.match(/ENGLISH_LEVEL_COMPLETE_GAMES\s*=\s*(\d+)/);
const completeGames = Number(thresholdMatch?.[1]);
check('EN01 完成阈值为 4/6 且贴纸存在', completeGames === 4 && Boolean(en01?.sticker?.name) && Boolean(en01?.sticker?.emoji), `threshold=${completeGames}, sticker=${en01?.sticker?.name}`);

// 3) 每个游戏至少有 1 个可判定回合/步骤，避免空壳。
for (const game of en01?.games ?? []) {
  if (['listen-find', 'watch-do', 'choose-reply'].includes(game.type)) {
    check(`${game.id} 有 3 个回合`, game.rounds?.length === 3, String(game.rounds?.length));
    check(`${game.id} 每回合至少 2 个选项且只有一个正确`, game.rounds?.every((round) => round.options.length >= 2 && round.options.filter((o) => o.isCorrect).length === 1));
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

// 4) 音频清单：统一声线、来源文件齐全、引用无缺失。
const voice = manifest.voice ?? {};
check('统一英语声线为 en-US-AnaNeural', voice.shortName === 'en-US-AnaNeural' && voice.rate === '+0%' && voice.pitch === '+0Hz', voice.shortName);
const entries = manifest.entries ?? [];
check('音频清单恰好 30 条', entries.length === 30, String(entries.length));
check('音频 ID 唯一', new Set(entries.map((e) => e.id)).size === entries.length);
check('所有音频使用同一 voiceId', entries.every((entry) => entry.voiceId === 'ana'));
const missingFiles = entries.filter((entry) => !entry.src?.startsWith('./audio/en-island/') || !exists(path.join('public', entry.src.replace('./', ''))));
check('30 条音频文件全部存在且位于英文岛目录', missingFiles.length === 0, missingFiles.map((e) => e.src).join(','));
const emptyFiles = entries.filter((entry) => {
  const file = path.join(ROOT, 'public', entry.src.replace('./', ''));
  return fs.existsSync(file) && fs.statSync(file).size < 1000;
});
check('音频文件均非空壳（>1KB）', emptyFiles.length === 0, emptyFiles.map((e) => e.src).join(','));
const totalAudioBytes = entries.reduce((sum, entry) => {
  const file = path.join(ROOT, 'public', entry.src.replace('./', ''));
  return sum + (fs.existsSync(file) ? fs.statSync(file).size : 0);
}, 0);
check('英文岛音频总量已统计且非 0', totalAudioBytes > 0, `${totalAudioBytes} bytes`);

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
    }
  }
}
const missingRefs = [...referenced].filter((id) => !manifestIds.has(id));
check('课程引用的音频 ID 全部能在清单找到', missingRefs.length === 0, missingRefs.join(','));
check('下载本关语音会包含完成贴纸音频', englishIndex.includes("ids.add('en_feedback_sticker')"));

// 5) 独立存档与缓存，不得覆盖数学岛。
const ENGLISH_STORAGE_KEY = 'math_adventure_island_english_v1';
const ENGLISH_AUDIO_CACHE = 'math-adventure-island-english-audio-v1';
check('英语岛使用独立存档 key', progressTs.includes(ENGLISH_STORAGE_KEY) && !/localStorage\.(getItem|setItem)\('math_adventure_island_v1'/.test(progressTs));
check('英语岛使用独立音频缓存桶', audioTs.includes(ENGLISH_AUDIO_CACHE) && cacheTs.includes('ENGLISH_AUDIO_CACHE_NAME'));
check('数学音频缓存名未被改名', sw.includes("const AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'") && sw.includes(ENGLISH_AUDIO_CACHE));
check('Service Worker 对英语音频单独分支', sw.includes('/audio/en-island/') && sw.includes('ENGLISH_AUDIO_CACHE_NAME'));
check('英语图片目录不进入安装预缓存', vite.includes('english-island/'));

// 6) 源码隔离：英语岛不得导入数学存档/数学语音/数学课程。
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

// 7) 入口与页面结构。
const app = read('src/App.tsx');
const map = read('src/components/home/IslandMap.tsx');
const island = read('src/components/englishIsland/EnglishIsland.tsx');
check('首页有独立英语岛入口', map.includes('english-entry-card') && map.includes('english-island-open') && app.includes("kind: 'english'"));
check('英语岛页面不并入六座数学岛', island.includes('ENGLISH_LEVELS') && !island.includes('MODULES'));
check('英语岛入口可进入 EN01', island.includes('english-start-en01') && island.includes('english-open-'));

const failed = checks.filter((item) => !item.ok);
console.log(`\n=== ENGLISH ISLAND VALIDATION: ${checks.length - failed.length}/${checks.length} passed, ${failed.length} failed ===`);
if (failed.length) {
  console.error(`FAILED: ${failed.map((item) => item.name).join(' | ')}`);
  process.exit(1);
}
console.log('ENGLISH ISLAND STRUCTURE, AUDIO, STORAGE ISOLATION AND PWA BRANCH CHECKS PASSED!');