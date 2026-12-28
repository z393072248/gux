# 交付打包说明（V2.4.2）

## 目标

- 线上 GitHub Pages 继续按需联网加载音频，主包不内置全量 MP3。
- 只保留一个可选的离线包，服务明确需要断网使用的家庭。
- 1279 条 MP3（数学 972 + 英语 307）在交付包中只存一份，不再同时出现 `public/audio` 与 `dist/audio` 两份副本。
- 源码包与完整语音包严格区分，避免把“源码包无音频”报告成“完整语音交付通过”。

## 两个交付包

| 包 | 内容 | 音频 |
| --- | --- | --- |
| `math-adventure-island-v2.4.2-code.zip` | `src/`、`public/`（不含 `audio`）、`scripts/`、`docs/`、`.github/`、配置与 `package-lock.json` | 0 条 MP3 |
| `math-adventure-island-v2.4.2-offline.zip` | `app/` 构建产物、`source/` 源码、`README-OFFLINE.txt`、`PACKAGE_INFO.txt`、`serve-offline.ps1` | 1279 条，只在 `app/audio/` |

`offline/source` 中不含 `public/audio`，不能单独作为语音交付；完整语音以 `offline/app/audio` 或线上 `dist/audio` 为准。

## 生成

```powershell
cd C:\Users\user\Desktop\math\math-adventure-island
npm run build
npm run package:release
```

脚本：`scripts/package_release.ps1`，默认把 zip 输出到项目的上一级目录（当前为 `C:\Users\user\Desktop\math`）。

脚本会校验：

- `app/audio` 必须正好 1279 条 MP3（`audio/en` 972 + `audio/en-island` 307）；
- `offline/source` 必须 0 条 MP3；
- `code` 必须 0 条 MP3；
- 不复制 `node_modules`、`.git`、`dist`、`old`、`release`、`public/audio`。

## 离线包使用

1. 解压 `math-adventure-island-v2.4.2-offline.zip`。
2. 在 Windows 上右键 `serve-offline.ps1` → 使用 PowerShell 运行；脚本会用 Python 在 `http://127.0.0.1:8080/` 启动静态服务器。
3. iPad 不能访问 PC 的 `127.0.0.1`；如确需 iPad 断网使用，把 `app/` 放到局域网静态服务器，用 PC 的局域网 IP 访问。
4. 不要直接双击 `app/index.html`；PWA、模块脚本和 Service Worker 必须通过 `http://` 访问。

## 验证结果

- `npm run validate` / `npm run validate:strict`：67 checks passed，0 warnings，0 errors；`npm run validate:full`：英语 250/250 + 数学 67/67。
- 新 `offline.zip`：约 34.5 MB，1279 条 MP3，全部位于 `app/audio/`；`source/` 为 0 条。
- 新 `code.zip`：约 0.79 MB，0 条 MP3；解压后 `validate_v242.mjs --source` 通过（66 pass / 1 skip 数学，247/250 + 3 skip 英语）。
- 解压离线包后用 Python 静态服务器 + Chromium 实测：首页标题 V2.4.2、数学岛入口、英语岛 12 张关卡卡、12 关可进入、EN01 显示 6 个游戏、英语 MP3 返回 200、无页面脚本错误。
- 测试脚本：`C:\Users\user\Desktop\math\.e2e-tools\smoke_offline_package_v242.mjs`。

## 边界

- 离线包只保留这一份，后续不再扩展离线能力；新增关卡、游戏画面和音频优先做在线按需加载。
- `public/audio` 仍是源码构建的音频源，构建时会进入 `dist/audio`；打包时只把 `dist` 作为 `app` 复制一次，`source` 与 `code` 都不再带音频。
- 单文件 HTML 暂停维护，`build:single` 不参与本版交付。