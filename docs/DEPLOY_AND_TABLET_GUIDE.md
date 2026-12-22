# 自动部署、平板安装与离线使用指南（V2.1.1）

本项目是**纯前端 PWA**：不需要服务器、数据库或账号。仓库采用「源码入库 + GitHub Actions 自动构建发布」结构：推送到 `main` 后自动执行校验与构建，并把 `dist/` 发布到 GitHub Pages。

- 在线地址：<https://z393072248.github.io/gux/>
- 仓库地址：<https://github.com/z393072248/gux>

---

## 1. GitHub Pages 首次配置（只需做一次）

1. 打开 GitHub 仓库 **Settings → Pages**。
2. 在 **Build and deployment → Source** 下拉框中选择 **`GitHub Actions`**（不要再选 `Deploy from a branch`）。
3. 进入 **Actions** 标签页，确认 `Deploy to GitHub Pages` 工作流运行通过（绿色 ✅）。
4. 浏览器打开 <https://z393072248.github.io/gux/>，确认首页标题为 **数学探险岛 · 小小思维家 V2.1.1**。

之后每次更新代码：

```bash
git add .
git commit -m "feat: ..."
git push origin main
```

推送后 GitHub Actions 自动完成：
`actions/checkout@v4` → `actions/setup-node@v4`（Node 20 + npm cache）→ `npm ci` → `npm run validate:strict` → `npm run build` → `actions/configure-pages@v5` → `actions/upload-pages-artifact@v3`（`dist/`）→ `actions/deploy-pages@v4`。

也可以在仓库 **Actions → Deploy to GitHub Pages → Run workflow** 手动触发（`workflow_dispatch`）。

> 工作流权限声明：`contents: read`、`pages: write`、`id-token: write`。
> 构建产物 `dist/` 已被 `.gitignore` 忽略，**不要**把 `dist/`、`node_modules/` 或压缩包提交进仓库。

---

## 2. 本地运行与构建验收

1. 安装 [Node.js 20+](https://nodejs.org/) 与 Python 3（仅运行校验脚本时需要）。
2. 在仓库根目录执行：

   ```bash
   npm ci
   npm run validate:strict   # 34 项题库/逻辑/语音/源码校验，要求 0 error / 0 warning
   npm run build             # 生产构建 → dist/（壳缓存名 math-adventure-island-v2.1.1-<hash>）
   npm run preview           # 本地预览生产构建（默认 http://localhost:4173）
   ```

3. 开发调试用 `npm run dev`（`http://localhost:5173`，含局域网地址）。
   - 开发模式**不注册 Service Worker**，不会缓存源码，改代码刷新即生效。
   - 离线 PWA 能力请在 `npm run build && npm run preview` 或正式 HTTPS 部署后验证。

> 单文件预览版：`npm run build:single` 会从同一份源码生成 `../math-adventure-island-v2.1.1.html`（约 651 KB）并同步 `../audio/`（804 条 MP3），双击即可离线体验；它只作预览/分享，**不提供 PWA 安装与版本更新**。

---

## 3. 安卓手机安装（Chrome）

1. 用 **Chrome** 打开 <https://z393072248.github.io/gux/>，等待首页完整出现（首次打开会自动预缓存 9 条核心壳资源，约 1–3 秒）。
2. 点右上角 **⋮ 菜单** → 选择 **「安装应用」**（部分版本显示为「添加到主屏幕」）。
3. 确认名称为 **数学探险岛**，点「安装」。
4. 桌面出现图标，以后直接点图标即可全屏打开，不需要再输入网址。

## 4. iPad 安装（Safari，推荐横屏使用）

1. 用 iPad 自带的 **Safari** 打开 <https://z393072248.github.io/gux/>，等待首页完整出现。
2. 点右上角 **分享图标**（方框带向上箭头）。
3. 向下滑动，点 **「添加到主屏幕」**。
4. 确认名称为 **数学探险岛**，点右上角 **「添加」**。
5. 回到桌面点击新图标，即可以独立全屏窗口启动；**建议横屏放置**：V2.1/V2.1.1 已针对 1194×834（11 寸横屏）与 1024×768 做了一屏免滚动布局优化，所有儿童操作按钮触控热区 ≥ 48×48px。

> iPad 为 WLAN 版时：首次打开、安装和更新需要 Wi-Fi；完成首次加载并打开过课程后即可离线使用。
> V2.1 → V2.1.1 及后续更新不会让已缓存的英文语音重新下载：音频桶 `math-adventure-island-audio-v1` 跨版本保留。

---

## 5. 离线验收步骤（发布后建议亲自做一遍）

1. 连 Wi-Fi 打开应用首页，停留 2–3 秒（让 Service Worker 安装并缓存 9 条核心壳资源，**壳缓存不含 audio/**）。
2. 打开一次任意一节课，确认能正常答题、播放英文语音（音频进入独立桶 `math-adventure-island-audio-v1`）。
3. 如需完整离线 804 条语音：进入 **家长 → 💾 语音缓存与数据管理 → 📥 一键离线缓存全部英文语音**。
4. 打开 iPad/手机 **飞行模式**（或关闭 Wi-Fi）。
5. 从多任务里**彻底关闭**应用，再从桌面图标重新打开。
6. 预期：首页、60 节课、12 项思考实验室、图形、声音与英文语音全部可用；完成一节课后星星与记录正常保存。
7. 关闭飞行模式恢复联网。

---

## 6. 版本更新机制（不打断使用、不清空记录）

- 推送新版本到 `main` 并由 Actions 部署后，设备下次打开应用或从后台切回前台时会自动检查更新。
- 检测到新版本时，页面顶部会出现提示条：**「✨ 新版本准备好啦！更新后学习记录会完整保留。」**，旁边有 **「🔄 立即更新」** 按钮。
- 在家长/孩子点击「立即更新」之前，应用继续使用旧版本，不会中途刷新打断答题。
- 点击「立即更新」后：新版本 Service Worker 接管 → 页面自动刷新 → **旧壳缓存被清理，音频桶 `math-adventure-island-audio-v1` 保留** → 新版本生效。
- 学习记录保存在本机 `localStorage`（键名 `math_adventure_island_v1`），更新缓存**不会**清空星星、装饰、历史记录与思考实验室笔记。
- 若一直没有点更新，下次重新打开应用仍会再次提示。

---

## 7. 学习记录与跨设备迁移

- 所有记录只保存在**当前设备当前浏览器**的本地存储中，不上传云端。
- **安卓与 iPad 的记录互不相通**：需要迁移或备份时，进入 **家长 → 💾 语音缓存与数据管理**：
  - 点 **「📤 导出 JSON 学习记录」** 得到备份文件（请勿把含有孩子学习记录的 JSON 提交到 GitHub 或公开分享）；
  - 在另一台设备点 **「📥 导入历史 JSON 记录」** 选择该文件即可恢复；
  - 兼容旧版备份并自动迁移；畸形/损坏文件会被整体拒绝并给出中文提示，不会破坏现有记录。
- 清理浏览器缓存/网站数据、卸载浏览器或恢复出厂设置会丢失本地记录，重要记录请先导出备份。

---

## 8. 语音读题说明

- **英文语音（English Voice Mode）**：全部 60 课 + 12 项思考实验室均使用随应用部署的本地神经语音 MP3（小甜豆 Ana · `en-US-AnaNeural`），不依赖网络、不调用系统英文 TTS，也不采集声音。
- **「🐢 慢一点」**：答题页 / 思考实验室「🔊 听题目」旁提供 0.85 倍速慢速重听（保持音调、不改动 MP3 原文件），帮助孩子听清长句。
- **中文帮助**：答题页右上角「🀄 中文帮助」默认收起，家长按需展开后可查看中文题干/提示/讲解并点「🔊 用中文读一遍」（使用浏览器/系统自带 `speechSynthesis` zh-CN）。
- 顶部按钮 **「🗣️ 读题开 / 读题关」** 可随时开关全部语音朗读；**「🔊」** 按钮可静音/开启音效。

---

## 9. 常见问题

| 现象 | 说明与处理 |
| :--- | :--- |
| Actions 部署成功但页面还是旧版 | 确认 **Settings → Pages → Source** 已选择 `GitHub Actions`，且 Actions 最新一次运行是绿色成功；刷新时强制刷新一次或等待 1–2 分钟 CDN 生效。 |
| Actions 红叉（Pages 部署失败） | 多数是 Pages Source 仍为 `Deploy from a branch`；切换到 `GitHub Actions` 后在 Actions 页面点 **Re-run all jobs**。 |
| 打开是白屏 / 404 | 确认访问的是 `https://z393072248.github.io/gux/`；本项目 `vite.config.ts` 已配置 `base: './'`，支持子路径部署。 |
| 断网后打不开 | 首次打开需在联网状态下等首页完全加载；确认使用的是 HTTPS 地址；确认没有开启浏览器“无痕/隐私模式”（无痕模式不持久化 Service Worker 与本地记录）。 |
| 看不到“安装应用” | 安卓请用 Chrome；iPad 请用 Safari 分享菜单“添加到主屏幕”；必须 HTTPS。 |
| V2.1 → V2.1.1 更新后语音要重下吗 | 不需要。壳缓存名升级为 `math-adventure-island-v2.1.1-<hash>`（V2.1 升级时为 `v2.1-<hash>`），音频桶仍为 `math-adventure-island-audio-v1`，已缓存语音完整保留。 |
| 发布新版本后设备没反应 | 让设备重新打开应用或切到后台再回来；更新提示出现后点「立即更新」。 |
| 更新后记录会丢吗 | 不会。更新只清理旧壳缓存，`localStorage` 学习记录完整保留（自动化实测音频缓存与记录跨更新保留）。 |
| 换了新平板记录不见 | 记录仅在本机；请用家长面板的 JSON 导出 → 导入迁移。 |

---

## 10. 发布前检查清单

- [ ] `npm run validate:strict` 通过（34 项，0 错误 0 警告）
- [ ] `npm run build` 通过（tsc 0 报错；`dist/sw.js` 缓存名为 `math-adventure-island-v2.1.1-<hash>`，`AUDIO_CACHE_NAME` 仍为 `math-adventure-island-audio-v1`）
- [ ] 仓库内无 `node_modules/`、`dist/`、`dist-single/`、`*.zip`、API Key、个人信息或学习记录 JSON
- [ ] 推送到 `main` 后 Actions 绿灯，线上 https://z393072248.github.io/gux/ 首页标题为 V2.1
- [ ] 真机（iPad Safari / 安卓 Chrome）完成一次“安装到主屏幕 → 飞行模式离线 → 重新打开”
- [ ] 更新一次版本，确认真机出现更新提示、学习记录保留且已缓存语音未重新下载