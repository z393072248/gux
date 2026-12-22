# 数学探险岛：小小思维家（Math Adventure Island）V2.2.0

面向 6–7 岁儿童（幼儿园大班至幼小衔接）的数学思维启蒙 Web / PWA 应用。坚持 **实物操作 → 图形表达 → 数字符号 → 语言解释** 教学路径，全量配备 **English Voice Mode（小甜豆 Ana 神经语音陪伴）**，让孩子在游戏图画与互动操作中自然建立英文声音与思维的链接，同时在答题页保留家长可控的「🀄 中文帮助」。

- 🌐 **在线体验（GitHub Pages 自动部署）**：<https://z393072248.github.io/gux/>
- 🏷️ **当前版本**：`2.2.0` / V2.2.0
- 📱 **使用方式**：纯前端 PWA，无后端、无账号、无统计埋点；学习记录仅保存在本机 `localStorage`（键名 `math_adventure_island_v1`）。

---

## 🎉 V2.2-Family 六大世界动画主题版（基于 V2.1.1 增量开发）

1. **六大世界主题升级**
   - `number` 数字王国 → 小粉猪家庭主题（数感 / 拆分 / 购物 / 凑十）
   - `pattern` 规律森林 → 节奏精灵音乐主题（规律 / 数独）
   - `logic` 逻辑城堡 → 救援小队主题（线索 / 排除 / 推理）
   - `space` 空间迷宫 → 奇妙道具主题（方向 / 七巧板 / 立体 / 对称）
   - `life` 智慧生活岛 → **猫和老鼠欢乐世界**：保留 `W01–W10`，新增 `TJ01–TJ06` 六节原创关卡与成长档案共享
   - `shanhai` **万国山海经** → 新增第 6 模块（世界奇兽探索世界）；首批 `SH01–SH06` 关卡与其余四岛深度角色换肤按计划留在后续 Phase 4 增量开放，本期以「筹备中」岛屿 + 主题文案/配色呈现
2. **底层升级 & 旧存档零痛迁移**
   - `ModuleId` 增加 `'shanhai'`，`TaskEngineType` 增加 `'chase-maze'`；`CURRENT_SCHEMA_VERSION = 3`。
   - 旧版 v2（仅 5 模块）JSON 备份导入时自动为缺失的 `shanhai` 补齐默认空状态，保留星星、装饰与五模块进度，绝不拒绝导入。
3. **全新通用引擎 `ChaseMazeEngine`（「杰瑞的奶酪迷宫」）**
   - 支持固定墙体、奶酪收集、老鼠洞、汤姆动态视线警戒区、纸箱挡板（挡路+截断视线）与香奶酪诱饵（同行/同列吸引转头）。
   - 双模触控：Pointer Events 跟手拖拽（幽灵偏移、7px 阈值、`touch-action: none`、80ms click 去重）+ 点选放置 + 方向键按钮 / 键盘方向键；拖拽时下方棋盘不跳动。
   - 3 级渐进提示：黄色视线观察 → 文本线索 → BFS 实时绿点安全路线 + 道具建议；支持多解、`换种方法再玩` 与温和幽默碰撞（无失败/扣星）。
   - 所有角色均为 **原创手绘风 SVG + CSS 状态动画**，不含任何第三方官方卡通图片、截图或原声音频；`public/custom-skins/` 已写入 `.gitignore` 仅作本地覆盖钩子。
4. **智慧生活岛首批 6 关 `TJ01–TJ06`**
   - `TJ01` 奶酪大收集（点数与数量对应） / `TJ02` 汤姆追杰瑞（chase-maze） / `TJ03` 奶酪分一分（公平分配）
   - `TJ04` 厨房大混乱（分类与排除） / `TJ05` 陷阱设计师（5×5 多奶酪进阶） / `TJ06` 杰瑞的秘密图案（规律）
   - 新增 84 条英文语音（888 条 MP3 全量入库），**`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 原样不变**，iPad 已缓存语音零重下。
5. **验证与构建**
   - `npm run validate:strict`：42 项校验 0 error / 0 warning（含 Chase-Maze Python BFS 多解校验、旧 v2 迁移标记、`AUDIO_CACHE_NAME` 红线）。
   - `npm run build` / `npm run build:single` 通过；Playwright V2.2 验收 **60/60**（三视口六岛不重叠、旧 v2 迁移、ChaseMaze 全交互与多解重玩），V2.1 基线回归 **73/73**（含 V2.1.1 三项精修），V2.0 回归 **48/48**。

---

## 🔧 历史版本：V2.1.1 极简精修（基于 V2.1，不动题库 / 804 条 MP3 / 架构）

1. **七巧板浮空积木与落点对齐**：`.shape-ghost` 改为 `translate(-50%, -100%) translateY(-16px) rotate(-2deg)`（视觉中心约 `clientY - 52`）；拖拽命中优先视觉中心、未命中回退指针原坐标。
2. **连续答错第 4 / 5 次语音修正**：第 3 次及以上答错轮换改为 `['keep_going', 'look_carefully', 'try_again']`。
3. **拖拽苹果时篮子不再纵向跳动**：`QuantityEngine` 的 `.drag-tip` 移到 `.buckets-grid` 下方渲染，所有 `.bucket-box` 的 `top` 保持完全一致。
4. **版本与缓存**：`2.1.1` / `V2.1.1` 历史版本；`AUDIO_CACHE_NAME` 保持不变。

---

## ✨ V2.1 体验升级（基于 V2.0）

1. **iPad 触控跟手拖拽（Pointer Events，点击/拖拽双模）**
   - `QuantityEngine`：`distribute-exact` / `decompose-discover` 模式支持按住待分配物品（苹果、胡萝卜、小鸡…）拖进任意篮子，也支持篮子间互拖或拖回桌面；浮空幽灵元素 + 目标篮子高亮，原有单击操作与键盘可访问性完整保留。
   - `ShapePuzzleEngine`：`compose` 模式支持按住积木拖到上方 SVG 虚线槽位松手拼接，拖动时保持当前旋转角度；命中槽位高亮边框（绿色=可放，暖色=形状/角度不匹配），不匹配自动弹回并给出温和提示。
2. **3 级渐进式提示系统（绝不直接公布答案）**
   - 第 1 次答错：温和鼓励继续观察（`oops_try_again` / `look_carefully` / `try_again` 英文短句轮换），不立刻剧透思路。
   - 第 2 次答错：自动展示并播放本题 `hint` 线索卡片与英文 `taskVoice.hint` 音频。
   - 第 3 次及以上答错：展开「🧱 具象操作小帮手」卡片展示 `concreteTip` 具体操作示范（逻辑题、数感题均生效）。
   - 保留孩子主动点击「💡 给我一点提示」按钮。
3. **盘活 27 条英文短句库 + 新增「🐢 慢一点」0.85× 重听（零新增 MP3）**
   - `speech.playEnglish(audioUrl, caption, onError, playbackRate = 1)` 支持 1.0 正常语速与 0.85 慢速清晰重听（保持音调、不改动 MP3 原文件）。
   - `TaskRunner` 与 `ThinkingLabEngine` 在「🔊 听题目」旁新增大号易点按钮「🐢 慢一点」。
   - 答错 / 多步探索里程碑 / 旋转积木（及拖拽开始）时轮换轻触 `shared` 英文短句；**仅在没有主语音播放时提示，绝不打断题干朗读**。
4. **iPad 11 寸横屏「一屏免滚动」布局**
   - 新增 `@media (min-width: 900px) and (orientation: landscape)`：在 1194×834 与 1024×768 下，Choice / Quantity / SortOrder（含 4×4 数独）/ ShapePuzzle（含旋转工具条）/ GridPath 的核心操作区与底部按钮均一屏可见。
   - 所有儿童可见操作按钮最小触控热区 ≥ 48×48px。
5. **家长面板「🌱 近期思维观察小结」**
   - 「📊 模块进度与推荐」页新增温和观察卡片：最近最活跃模块、独立完成比例、迁移任务进展、思考实验室尝试方法总数与孩子表达摘录（纯观察描述，不打分、不评级）。
6. **版本与缓存**
   - 版本号同步 `2.1.0` / `V2.1`；壳缓存名 `math-adventure-island-v2.1-<hash>`。
   - **`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 保持不变**：从 V2.0 更新到 V2.1 时，iPad 上已缓存的 804 条英文语音零重下。

---

## 📚 完整课程规模

- **66 节正式课（235 道递进任务，全部含迁移题与反思题）**
  - **第一阶段 · 思维启蒙（第 1–4 周，24 课）**：`D01–D05`、`P01–P05`、`L01–L05`、`S01–S04`、`X01`、`W01–W04`
  - **第二阶段 · 思维进阶（第 5–8 周，24 课）**：`D06–D10`、`P06–P10`、`L06–L10`、`S05–S08`、`X02`、`W05–W08`
  - **第三阶段 · 跃升与毕业（第 9–12 周，18 课）**：`D11–D12`、`P11–P12`、`L11–L12`、`S09–S10`、`W09–W10`、`X03–X04`、`TJ01–TJ06`
- **12 项开放式思考实验室**：`LAB01–LAB12`
- **六大主题岛屿**：数字王国 `number`、规律森林 `pattern`、逻辑城堡 `logic`、空间迷宫 `space`、智慧生活岛 `life`（猫和老鼠欢乐世界）、万国山海经 `shanhai`（筹备中）
- **888 条英文神经语音 MP3**：`public/audio/en/*.mp3`（音色 `en-US-AnaNeural`，27 条公共短句 + 66 课故事/反思 + 235 题×3 + 12 实验室×2），全部随仓库源码入库。

---

## 🛠 技术栈与架构

- **前端**：React 18 + TypeScript 5.6（strict）+ Vite 5 + 原生 CSS
- **PWA**：手写 `public/sw.js`（不引入 Workbox），两个缓存桶：
  - 壳缓存 `math-adventure-island-v2.2.0-<buildHash>`：仅预缓存 9 条核心资源（0 条 audio）
  - 音频桶 `math-adventure-island-audio-v1`：按需缓存 888 条英文 MP3，应用壳升级时自动保留
  - 版本更新采用「发现新版本 → 用户点击『立即更新』→ 跳过等待并刷新」流程，不打断答题
- **数据与引擎解耦**：课程数据全部位于 `src/data/lessons/*.json`，`TaskRunner` 统一调度 6 大引擎（`ChoiceEngine` / `QuantityEngine` / `SortOrderEngine` / `ShapePuzzleEngine` / `GridPathEngine` / `ChaseMazeEngine`）与 `ThinkingLabEngine`
- **自适应**：`src/utils/adaptive.ts`（L1–L4 自适应与「具象巩固模式」）
- **语音**：`src/utils/speech.ts`（本地 MP3 英文语音 + 字幕 + 可选 `playbackRate`；中文仅用于家长按需展开的「🀄 中文帮助」）
- **存储**：`src/utils/storage.ts`（`localStorage`，schemaVersion 3，支持 JSON 导出/导入与旧版 v2 自动迁移）

---

## 📁 仓库目录结构

```text
.
├── .github/workflows/deploy.yml   # GitHub Actions：校验 → 构建 → 部署 GitHub Pages
├── docs/                          # 课程 JSON 指南、部署与平板指南、评审与测试报告
├── public/
│   ├── audio/en/                  # 888 条英文神经语音 MP3（全部入库，离线可用）
│   ├── icons/                     # PWA 图标
│   ├── manifest.webmanifest
│   └── sw.js                      # Service Worker 源码（构建时注入缓存名与预缓存清单）
├── scripts/
│   ├── validate_curriculum.py     # 42 项题库 / 逻辑穷举 / Chase-Maze BFS / 语音脚本 / 迁移与源码校验
│   ├── run_validate.mjs           # 跨平台校验入口（Windows→python，Linux→python3）
│   ├── generate_voice_en.py       # 重新生成 888 条英文 MP3（仅补缺失）
│   └── finalize_single.mjs        # 单文件预览版收尾脚本
├── src/
│   ├── components/
│   │   ├── common/                # Header / MascotSpeech / VoiceCaption / SvgVisual / UpdateBanner…
│   │   ├── engines/               # TaskRunner、6 大引擎、ThinkingLabEngine
│   │   └── parent/ParentPanel.tsx # 家长面板（含 V2.1 观察小结）
│   ├── data/                      # modules.json、lessons/*.json、voice/enVoice.json
│   ├── styles/global.css
│   ├── types/curriculum.ts
│   └── utils/                     # speech / voiceScript / audioCache / storage / adaptive / pwaUpdate…
├── index.html
├── package.json / package-lock.json
├── tsconfig.json / tsconfig.node.json
├── vite.config.ts / vite.config.single.ts
└── README.md
```

> `node_modules/`、`dist/`、`dist-single/`、`*.zip`、根目录其它 `*.html`（保留 `index.html`）、`.env*` 已在 `.gitignore` 中忽略，**编译产物不入库**，由 GitHub Actions 自动构建部署。

---

## 🚀 本地开发与构建

环境要求：Node.js 20+、Python 3（仅运行校验脚本时需要）。

```bash
# 安装依赖（严格按 package-lock.json）
npm ci

# 42 项题库/逻辑/Chase-Maze BFS/语音/源码校验（严格模式，要求 0 error / 0 warning）
npm run validate:strict

# 开发调试（不注册 Service Worker）
npm run dev

# 生产构建 → dist/（PWA 壳缓存名自动注入 math-adventure-island-v2.2.0-<hash>）
npm run build

# 单文件预览版 → ../math-adventure-island-v2.2.0.html + ../audio/（888 条 MP3）
npm run build:single

# 本地预览生产构建（http://localhost:4173）
npm run preview
```

如需重新生成英文语音（可选，仓库已包含全部 888 条 MP3）：

```bash
pip install edge-tts
python scripts/generate_voice_en.py
npm run validate:strict
```

---

## 🔄 GitHub Actions 自动部署

仓库已配置 `.github/workflows/deploy.yml`：

- **触发**：`push` 到 `main` 分支，或手动 `workflow_dispatch`
- **流程**：`actions/checkout@v4` → `actions/setup-node@v4`（Node 20 + npm cache）→ `npm ci` → `npm run validate:strict` → `npm run build` → `actions/configure-pages@v5` → `actions/upload-pages-artifact@v3`（上传 `dist/`）→ `actions/deploy-pages@v4`
- **权限**：`contents: read`、`pages: write`、`id-token: write`

> **首次启用必做**：进入 GitHub 仓库 **Settings → Pages → Build and deployment → Source**，选择 **`GitHub Actions`**。
> 之后每次推送到 `main` 会自动构建并发布到 <https://z393072248.github.io/gux/>，无需再手动上传 `dist/`。

版本发布建议：

```bash
git tag v2.2.0
git push origin v2.2.0
```

---

## 🔒 儿童友好与数据安全约定

- **无后端、无账号、无付费 API、无第三方统计脚本**；仓库中不含任何 API Key、个人信息或学习记录数据文件。
- 所有学习记录仅保存在孩子当前设备的浏览器本地；家长可在家长面板导出 / 导入 JSON 备份。
- 儿童反馈严禁出现倒计时惩罚、红色警告、负面打击词、分数或等级评价；答错只做温和鼓励与渐进提示。
- 英文语音只作陪伴环境，不要求孩子听懂才能完成任务；保留中文题干与家长可控的「🀄 中文帮助」。
- 所有 MP3 为本地文件，离线可用；`prefers-reduced-motion` 下关闭装饰动画。

---

## 📖 文档索引

| 文档 | 说明 |
| :--- | :--- |
| [`docs/DEPLOY_AND_TABLET_GUIDE.md`](docs/DEPLOY_AND_TABLET_GUIDE.md) | GitHub Actions 自动部署、iPad / 安卓安装、离线验收、版本更新机制 |
| [`docs/CURRICULUM_JSON_GUIDE.md`](docs/CURRICULUM_JSON_GUIDE.md) | 题库 JSON 配置与扩展指南 |
| [`docs/V2.2_REVIEW_REPORT.md`](docs/V2.2_REVIEW_REPORT.md) | V2.2-Family 六大世界主题版评审与验收报告（ChaseMaze 全交互、旧 v2 迁移、三视口海图 60/60） |
| [`docs/V2.1.1_REVIEW_REPORT.md`](docs/V2.1.1_REVIEW_REPORT.md) | V2.1.1 极简精修评审与回归测试报告（3 项专项断言、冒烟 73/73、回归 48/48） |
| [`docs/V2.1_REVIEW_REPORT.md`](docs/V2.1_REVIEW_REPORT.md) | V2.1 体验升级评审与自动化测试报告（含真机视口冒烟 67/67、回归 48/48） |
| [`docs/V2.0_REVIEW_REPORT.md`](docs/V2.0_REVIEW_REPORT.md) | V2.0 完整终版评审报告（历史存档） |
| [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) | V2.0 开发与测试报告（历史存档） |
| [`docs/V1.2_REVIEW_REPORT.md`](docs/V1.2_REVIEW_REPORT.md) | V1.2 评审报告（历史存档） |