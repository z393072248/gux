# 交付打包说明（V2.4.3）

## 目标

- 线上 GitHub Pages 继续按需联网加载音频，主包不内置全量 MP3。
- 只保留一个可选的离线包，服务明确需要断网使用的家庭。
- 1282 条 MP3（数学 972 + 英语 310）在交付包中只存一份，不再同时出现 `public/audio` 与 `dist/audio` 两份副本。
- 源码包与完整语音包严格区分，避免把“源码包无音频”报告成“完整语音交付通过”。

## 两个交付包

| 包 | 内容 | 音频 |
| --- | --- | --- |
| `math-adventure-island-v2.4.3-code.zip` | `src/`、`public/`（不含 `audio`）、`scripts/`、`docs/`、`.github/`、配置与 `package-lock.json` | 0 条 MP3 |
| `math-adventure-island-v2.4.3-offline.zip` | `app/` 构建产物、`source/` 源码、`README-OFFLINE.txt`、`PACKAGE_INFO.txt`、`serve-offline.ps1` | 1282 条，只在 `app/audio/` |

`offline/source` 中不含 `public/audio`，不能单独作为语音交付；完整语音以 `offline/app/audio` 或线上 `dist/audio` 为准。

## 生成

```powershell
cd C:\Users\user\Desktop\math\math-adventure-island
npm run build
npm run package:release
```

脚本：`scripts/package_release.ps1`，默认把 zip 输出到项目的上一级目录（当前为 `C:\Users\user\Desktop\math`）。

脚本会校验：

- `app/audio` 必须正好 1282 条 MP3（`audio/en` 972 + `audio/en-island` 310）；
- `offline/source` 必须 0 条 MP3；
- `code` 必须 0 条 MP3；
- 不复制 `node_modules`、`.git`、`dist`、`old`、`release`、`public/audio`。

## 离线包使用

1. 解压 `math-adventure-island-v2.4.3-offline.zip`。
2. 在 Windows 上右键 `serve-offline.ps1` → 使用 PowerShell 运行；脚本会用 Python 在 `http://127.0.0.1:8080/` 启动静态服务器。
3. iPad 不能访问 PC 的 `127.0.0.1`；如确需 iPad 断网使用，把 `app/` 放到局域网静态服务器，用 PC 的局域网 IP 访问。
4. 不要直接双击 `app/index.html`；PWA、模块脚本和 Service Worker 必须通过 `http://` 访问。

## 校验命令（V2.4.3 统一入口）

| 命令 | 行为 |
| --- | --- |
| `npm run validate` | 自动识别：仓库/完整环境有 `public/audio` 且含 MP3 → full；否则 → source（缺音频记 SKIP，不误报 FAIL） |
| `npm run validate:full` / `npm run validate:strict` | 强制完整资源模式：数学 67 项 + 英语 281 项，要求 310 条英语 MP3 与 1282 条总音频 |
| `npm run validate:source` | 强制源码模式：允许缺 `public/audio`，资源类检查记 SKIP |
| `npm run validate:english` | 单独执行英语岛校验 |
| `npm run test:english` | 英语岛单元/契约测试（67 项） |

旧入口 `run_validate.mjs`、`validate_v242.mjs`、`test_v242_english_unit.mjs` 已删除，不再保留会误报的旧校验脚本。

## 验证结果

- `npm run validate`（auto→full）与 `npm run validate:strict`：数学 67/67 + 英语 281/281，整体 `pass=2, fail=0, blocked=0`。
- `npm run validate:source`：数学 67/67 + 英语 277/281（4 项资源检查 SKIP，0 FAIL）。
- 离线包：约 35 MB，1282 条 MP3（972 数学 + 310 英语）全部位于 `app/audio/`；`source/` 与 `code/` 均为 0 条。
- `code.zip`：约 0.82 MB，0 条 MP3；解压后 `npm ci && npm run validate` 自动进入 source 模式并通过（0 error）。
- 解压离线包后用 Python 静态服务器 + Chromium 实测：首页标题 V2.4.3、英语岛 12 关全部可进入、EN01 6 游戏、英语 MP3 返回 200、无页面脚本错误。
- 测试脚本：`C:\Users\user\Desktop\math\.e2e-tools\smoke_offline_package_v243.mjs`。

## 边界

- 离线包只保留这一份，后续不再扩展离线能力；新增关卡和音频优先做在线按需加载。
- `public/audio` 仍是源码构建的音频源，构建时会进入 `dist/audio`；打包时只把 `dist` 作为 `app` 复制一次，`source` 与 `code` 都不再带音频。
- 单文件 HTML 暂停维护，`build:single` 不参与本版交付。
