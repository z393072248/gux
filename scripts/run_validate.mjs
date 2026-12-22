#!/usr/bin/env node
/**
 * 跨平台校验入口（V2.1）：
 * - Linux / macOS（含 GitHub Actions ubuntu-latest）：优先使用 python3
 * - Windows：优先使用 python（很多机器没有 python3 别名）
 * 用法：npm run validate / npm run validate:strict（--strict-audio 透传给 Python 脚本）
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, 'validate_curriculum.py');
const args = process.argv.slice(2);
const candidates = process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
let lastError = null;

for (const bin of candidates) {
  const res = spawnSync(bin, [script, ...args], { stdio: 'inherit' });
  if (!res.error) {
    process.exit(res.status ?? 0);
  }
  lastError = res.error;
}

console.error('未找到 Python 解释器（python3 / python），无法运行校验脚本。', lastError);
process.exit(1);