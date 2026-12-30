#!/usr/bin/env node
/**
 * V2.4.4 统一校验入口（唯一正式入口）。
 *
 * 用法：
 *   node scripts/validate_all.mjs            # 等同 --auto：自动识别当前目录是源码包还是完整资源
 *   node scripts/validate_all.mjs --source   # 强制源码模式：缺 MP3 的检查记为 SKIP，不能宣称完整语音通过
 *   node scripts/validate_all.mjs --full     # 强制完整资源模式：缺 MP3 记为 FAIL
 *
 * 自动识别规则（V2.4.3）：
 *   - 仓库/完整包带 public/audio（含数学 972 条 + 英语岛 310 条）→ full 模式；
 *   - 源码包不携带 public/audio（package_release.ps1 已排除）→ source 模式。
 *
 * 旧的 scripts/run_validate.mjs（V2.1–V2.4.2 的裸 Python 包装，会在源码包里误报 2 个 error）
 * 已退役，不再被任何 npm 脚本调用。
 *
 * 输出：reports/validation-<mode>.json + validation-<mode>-curriculum.json + validation-<mode>-english.json
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const wantsSource = argv.includes('--source');
const wantsFull = argv.includes('--full');

function detectAudioPresence() {
  const audioDir = path.join(ROOT, 'public/audio');
  if (!fs.existsSync(audioDir)) return { present: false, reason: 'public/audio 不存在（源码包形态）' };
  let mp3 = 0;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.toLowerCase().endsWith('.mp3')) mp3 += 1;
    }
  };
  walk(audioDir);
  return { present: mp3 > 0, mp3, reason: `public/audio 存在，检测到 ${mp3} 条 MP3` };
}

let requestedMode = 'auto';
if (wantsSource && wantsFull) {
  console.error('不能同时指定 --source 与 --full。');
  process.exit(2);
}
if (wantsSource) requestedMode = 'source';
if (wantsFull) requestedMode = 'full';

const audio = detectAudioPresence();
let mode;
if (requestedMode === 'auto') {
  mode = audio.present ? 'full' : 'source';
  console.log(`[validate_all] 自动识别：${audio.reason} → ${mode.toUpperCase()} 模式`);
} else {
  mode = requestedMode;
  console.log(`[validate_all] 显式指定：${mode.toUpperCase()} 模式（${audio.reason}）`);
  if (mode === 'full' && !audio.present) {
    console.warn('[validate_all] 注意：当前目录没有完整音频资源，full 模式的音频检查会按预期 FAIL。若只有源码包，请用 npm run validate:source。');
  }
  if (mode === 'source' && audio.present) {
    console.log('[validate_all] 注意：当前目录带完整音频，source 模式仍会把资源检查记为 SKIP；正式发布前请跑 npm run validate:full。');
  }
}
if (mode === 'source') {
  console.log('[validate_all] source 模式：缺少 MP3 的检查记为 SKIP，只证明代码/课程结构，不代表完整语音交付通过。');
}

const reportDir = path.join(ROOT, 'reports');
fs.mkdirSync(reportDir, { recursive: true });

const python = process.platform === 'win32' ? 'python' : 'python3';
const curriculumJson = path.join(reportDir, `validation-${mode}-curriculum.json`);
const englishJson = path.join(reportDir, `validation-${mode}-english.json`);

function run(label, command, args) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  const status = result.error || result.status === null
    ? 'BLOCKED'
    : result.status === 0
      ? 'PASS'
      : 'FAIL';
  return {
    label,
    command: [command, ...args].join(' '),
    status,
    exitCode: result.status,
    error: result.error ? String(result.error.message || result.error) : undefined
  };
}

const results = [];
results.push(run(
  'curriculum',
  python,
  ['scripts/validate_curriculum.py', mode === 'source' ? '--source-only' : '--strict-audio', '--json', curriculumJson]
));
results.push(run(
  'english',
  process.execPath,
  ['scripts/validate_english_island.mjs', mode === 'source' ? '--source' : '--full', '--json', englishJson]
));

const failed = results.filter((item) => item.status === 'FAIL');
const blocked = results.filter((item) => item.status === 'BLOCKED');
const report = {
  mode,
  requestedMode,
  detectedAudio: audio,
  generatedAt: new Date().toISOString(),
  summary: {
    pass: results.filter((item) => item.status === 'PASS').length,
    fail: failed.length,
    blocked: blocked.length
  },
  results,
  reports: {
    curriculum: path.relative(ROOT, curriculumJson),
    english: path.relative(ROOT, englishJson)
  }
};
const out = path.join(reportDir, `validation-${mode}.json`);
fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log(`\n=== V2.4.4 ${mode.toUpperCase()} VALIDATION: pass=${report.summary.pass}, fail=${report.summary.fail}, blocked=${report.summary.blocked} ===`);
console.log(`Report: ${path.relative(ROOT, out)}`);
if (failed.length || blocked.length) process.exit(1);