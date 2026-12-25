import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Automatically scans core app shell assets in dist/ (hashed JS/CSS chunks, HTML, icons, manifest)
 * and injects PRECACHE_ASSETS + unique build hash into dist/sw.js.
 *
 * Audio MP3 files under dist/audio/ are intentionally EXCLUDED from install-time precache:
 * they live in an independent persistent cache bucket (`math-adventure-island-audio-v1`)
 * populated on-demand or via Parent Panel's one-click offline audio cache button,
 * preventing atomic SW install failure on slow iPad Wi-Fi and avoiding re-downloading
 * tens of MB of MP3s on every code release.
 */
function pwaPrecacheManifestPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'pwa-precache-manifest',
    configResolved(config) {
      outDir = config.build.outDir || 'dist';
    },
    closeBundle() {
      const distPath = path.resolve(process.cwd(), outDir);
      const swPath = path.join(distPath, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const assets = new Set<string>(['./']);
      const hash = crypto.createHash('sha256');

      const walk = (dir: string) => {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          const rel = path.relative(distPath, full).split(path.sep).join('/');
          if (entry.isDirectory()) {
            // Skip audio/ directory so install-time precache stays tiny & reliable
            if (rel === 'audio' || rel.startsWith('audio/')) continue;
            // V2.4: English Island scene/object images are runtime-cached, never install-time precached.
            if (rel === 'english-island' || rel.startsWith('english-island/')) continue;
            walk(full);
          } else {
            if (rel === 'sw.js' || rel.endsWith('.map')) continue;
            if (rel.startsWith('audio/')) continue;
            if (rel.startsWith('english-island/')) continue;
            assets.add('./' + rel);
            hash.update(rel);
            hash.update(fs.readFileSync(full));
          }
        }
      };

      walk(distPath);

      const buildDigest = hash.digest('hex').slice(0, 10);
      const cacheName = `math-adventure-island-v2.4.0-en01.1-${buildDigest}`;
      const manifestJson = JSON.stringify(Array.from(assets).sort(), null, 2);

      let swContent = fs.readFileSync(swPath, 'utf-8');
      swContent = swContent.replace("'__BUILD_CACHE_NAME__'", JSON.stringify(cacheName));
      swContent = swContent.replace(
        /const PRECACHE_ASSETS = \/\* __PRECACHE_MANIFEST__ \*\/ \[[\s\S]*?\];/,
        `const PRECACHE_ASSETS = ${manifestJson};`
      );
      if (swContent.includes('__BUILD_CACHE_NAME__') || swContent.includes('__PRECACHE_MANIFEST__')) {
        throw new Error('[pwa-precache-manifest] 未能向 dist/sw.js 注入缓存名或预缓存清单，请检查 public/sw.js 中的占位符。');
      }
      fs.writeFileSync(swPath, swContent, 'utf-8');
    }
  };
}

export default defineConfig({
  plugins: [react(), pwaPrecacheManifestPlugin()],
  base: './',
  server: {
    host: true,
    port: 5173
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // V2.3.1：V2.3 新增 48 课成长世界 JSON 后主包超过 800 KB，把阈值调到 1000 消除无意义黄字提示
    chunkSizeWarningLimit: 1000
  }
});
