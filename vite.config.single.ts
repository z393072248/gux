import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * 单文件预览版构建配置：
 * 由同一份 React 主工程源码一键产出零依赖单文件 HTML（JS/CSS 全部内联），
 * 不包含 Service Worker（双击打开或通过 file:// 分享时即可离线运行）。
 */
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  build: {
    outDir: 'dist-single',
    emptyOutDir: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 100000,
    rollupOptions: {
      output: {
        inlineDynamicImports: true
      }
    }
  }
});
