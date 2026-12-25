#!/usr/bin/env node
/**
 * 把 vite-plugin-singlefile 产出的 dist-single/index.html 同步为上一级目录的
 * math-adventure-island-v2.4.0-en01.1.html（独立预览文件，由同一份 React 源码构建）。
 * 同时剥离 PWA 专用的 manifest / 外部图标链接，保证 file:// 双击打开零报错。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const src = path.join(ROOT, 'dist-single', 'index.html');
if (!fs.existsSync(src)) {
  console.error('未找到 dist-single/index.html，请先运行 vite build --config vite.config.single.ts');
  process.exit(1);
}

const rawHtml = fs.readFileSync(src, 'utf8');
const html = rawHtml.replace(/\s*<link[^>]+rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/g, '');
if (html.includes('<script type="module" crossorigin src=') || /<link[^>]+rel="stylesheet"[^>]+href="\.\/assets\//.test(html)) {
  console.error('单文件构建仍包含外部 JS/CSS 引用，请检查 vite-plugin-singlefile 配置。');
  process.exit(1);
}
if (/(?:src|href)="\.\/(?:manifest|icons)\//.test(html)) {
  console.error('单文件版仍残留外部静态资源引用，请检查 finalize_single.mjs 的清理规则。');
  process.exit(1);
}

const target = path.resolve(ROOT, '..', 'math-adventure-island-v2.4.0-en01.1.html');
fs.writeFileSync(target, html, 'utf8');
console.log(`✓ 已由主工程生成单文件预览版: ${target} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);

// 同步同目录 audio/ 文件夹供单文件预览版播放本地英文神经语音
const audioSrc = path.join(ROOT, 'dist-single', 'audio');
const audioDest = path.resolve(ROOT, '..', 'audio');
if (fs.existsSync(audioSrc)) {
  fs.rmSync(audioDest, { recursive: true, force: true });
  fs.cpSync(audioSrc, audioDest, { recursive: true });
  let count = 0;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.mp3')) count += 1;
    }
  };
  walk(audioDest);
  console.log(`✓ 已同步英文语音音频: ${audioDest} (${count} 个 MP3，单文件预览版需与 audio/ 文件夹放在一起)`);
}
