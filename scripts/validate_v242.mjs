#!/usr/bin/env node
/**
 * V2.4.2 校验编排：
 *   node scripts/validate_v242.mjs --source
 *   node scripts/validate_v242.mjs --full
 *
 * 严格区分 PASS / FAIL / SKIP / BLOCKED，并输出机器可读 JSON。
 * source 模式允许源码包没有 MP3，但必须把资源检查标为 SKIP，不能报成 PASS。
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const mode = process.argv.includes('--source') ? 'source' : 'full';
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
console.log(`\n=== V2.4.2 ${mode.toUpperCase()} VALIDATION: pass=${report.summary.pass}, fail=${report.summary.fail}, blocked=${report.summary.blocked} ===`);
console.log(`Report: ${path.relative(ROOT, out)}`);
if (failed.length || blocked.length) process.exit(1);