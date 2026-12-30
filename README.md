# 数学探险岛：小小思维家（Math Adventure Island）V2.4.4

面向 6–7 岁儿童（幼儿园大班至幼小衔接）的数学思维启蒙 Web / PWA 应用。坚持 **实物操作 → 图形表达 → 数字符号 → 语言解释** 教学路径，全量配备 **English Voice Mode（小甜豆 Ana 神经语音陪伴）**，让孩子在主题角色、图画与互动操作中自然建立英文声音与思维的链接，同时在答题页保留家长可控的「🀄 中文帮助」。

- 🌐 **在线体验（GitHub Pages 自动部署）**：<https://z393072248.github.io/gux/>
- 🏷️ **当前版本**：`2.4.4` / V2.4.4（数学选择题“不认字也能选”整改：18 道观察/图示类选择题的 54 个选项增加色块、emoji、符号、小钟面、小棒捆等视觉锚点，并新增「🔊 读选项」中文朗读；题干、正确答案、课程结构、972 条数学 MP3 与英语岛均未改动）
- 📱 **使用方式**：纯前端 PWA，无后端、无账号、无统计埋点；学习记录仅保存在本机 `localStorage`（键名 `math_adventure_island_v1`，schema v4 自动迁移旧档）。
- 🧩 **完整规模**：6 大世界 72 节正式课 + 12 项思考实验室（972 条英文 MP3 原样保留）+ 20 以内成长世界 8 区域 × 6 关 = 48 节 / 240 任务 + 世界神话探索 5 区域 × 2 节 = 10 节 / 30 任务（**数学岛共 130 节正式课**，神话线单独成图，不影响原 72 课与 SH 岛进度）。V2.4.3 另有**独立英语奇遇岛** 12 关 × 6 游戏 = 72 个听说小游戏、310 条统一声线 MP3，不计入数学 130 课。

## 📌 当前维护范围

- 只维护 GitHub 仓库源码与 GitHub Pages 网页版。
- 单文件 HTML 预览版暂停维护，不再生成或作为交付物；独立的 HTML 成品已清理（历史备份快照中的 HTML 作为记录保留）。
- 开发需求文档、评审记录、历史版本归档包保留，不随清理删除。

## 📦 交付包结构（V2.4.4）

- `math-adventure-island-v2.4.4-code.zip`：约 **0.84 MB**，只含源码、脚本、文档与配置，**0 条 MP3**；用于审阅和二次开发。解压后在完整依赖环境执行 `npm ci` 后运行 `npm run validate` 会自动识别为源码包模式，缺音频检查记为 `SKIP`，不冒充完整语音交付。
- `math-adventure-island-v2.4.4-offline.zip`：约 **35 MB**，是可选的唯一离线包；`app/audio/` 存放 **1282 条 MP3（数学 972 + 英语 310）的唯一一份**，`source/` 不再放音频。
- 不再生成 68 MB 的 `*-complete.zip`；V2.4.3 及更早旧包归档到 `old/`。
- 线上仍按需联网加载音频；离线包只服务明确要断网使用的家庭，**后续不再扩展离线能力**。打包命令：`npm run package:release`，细节见 [`docs/PACKAGING.md`](docs/PACKAGING.md)。

---

## 🏝️ V2.4.4 数学选择题“不认字也能选”整改（基于 V2.4.3）

**开发原则**：不重写项目；不新增课程、不改题干、不改正确答案、不重录 972 条数学 MP3、不动英语岛 12 关 / 72 游戏 / 310 条音频与独立存档；离线包冻结不扩展。

- **全量审计**：扫描数学岛 130 节课 / 529 个任务 / 281 道选择题；严格符合“观察图片可得到答案，但选项纯中文无图无数字”的 P0 7 道、P1 建议改 10 道；另补 1 道 `L02-T4` 金/银钥匙伪图逻辑题；其余 263 道（含 12 道非观察类文字题）保持原样。
- **视觉锚点**：新增 `ChoiceVisualCue` 类型与 `ChoiceOptionCue` 组件，支持色块、emoji、符号/算式、图文组合、SVG 小钟面、十根一捆小棒 6 种样式；18 道题的 54 个选项全部补上视觉锚点，原中文标签保留，便于家长陪读认字。
- **「🔊 读选项」**：`buildChoiceOptionsSpeech` 按选项顺序生成中文朗读文本（「请听选项。选项一，……」），不泄露正确项；选择题题目头部新增「🔊 读选项」按钮，复用现有中文 TTS，不新增 MP3。
- **防回归**：新增 `npm run test:choice` 契约测试（52/52），`validate_curriculum.py` 增加 V2.4.4 choice guard，GitHub Actions 自动执行；本地验证 `build`、`validate:full`（数学 68/68 + 英语 281/281）、`validate:source`、选择题 UI 冒烟 18/18、数学回归 22/22、家庭 26/26、触控横屏 3/3。详见 [`docs/V2.4.4_TEST_REPORT.md`](docs/V2.4.4_TEST_REPORT.md) 与 [`docs/V2.4.4_BASELINE.md`](docs/V2.4.4_BASELINE.md)。

---

## 🏝️ V2.4.3 英语奇遇岛第二轮评审整改（历史版本，基于 V2.4.2）

**开发原则**：不重写项目；12 关课程、72 个游戏、数学 130 课与 972 条数学 MP3 均保留；不新增关卡、不新增第 7 种游戏机制；数学存档、星星、装饰、自适应状态不受影响；英语存档 schema v2 直接兼容。

- **跨关复习彩蛋可选化**：回合制游戏（Listen & Find / Watch & Do / Choose Your Reply / EN06 咖啡馆）改为核心 3 题全部答对即通关并解锁 Next，随后才出现 `Bonus review` 复习条；复习回合可做可不做，点 `Skip review` 直接跳过，不影响通关与存档；复习回合用独立圆点与核心题区分。
- **复习分布扩展**：复习回合由 4 个扩充为 **10 个**，覆盖 EN02 / EN03 / EN05 / EN06 / EN07 / EN08 / EN09 / EN10 / EN12 共 9 关、9 个游戏（listen-find 3 个游戏 4 回合，其中 EN06 咖啡馆 2 回合；watch-do 3 个；choose-reply 3 个）；另在 7 处角色对话/排序台词里用 `reuseOf` 标注旧表达来源关卡与短语，让旧表达自然融入新场景。
- **EN12 安全求助重写**：帮助者明确为穿制服的 **Police Officer（👮 标签）**；四回合流程改为「自报身份询问 → 请孩子留在原地由警察帮助 → 警察联系妈妈请孩子原地等待 → 妈妈到场后道谢」；删除 `Take my hand.`、`Let's find her together.`、`Is this your mum?` 等不安全或跳步桥段；观察题改为「Stay with the police officer.」，排序题改为 `Let's ask a police officer for help.`；新增 10 条、删除 7 条英语音频（307 → 310）。
- **校验体系统一**：新增统一入口 `scripts/validate_all.mjs`，`npm run validate` 按 `public/audio` 是否存在及是否含 MP3 自动判定 source / full 并调用数学 + 英语两套校验；旧裸 Python 包装 `run_validate.mjs`、`validate_v242.mjs`、`test_v242_english_unit.mjs` 退役删除；`validate:strict` 与 `validate:full` 等价。
- **验证结果**：`npm run validate`（full）数学 67/67 + 英语 281/281、`validate:source` 英语 277/281（4 项资源检查 SKIP，0 FAIL）、`test:english` 67/67、12 关 E2E **110/110**、数学回归 22/22、家庭/策略/迷宫 26/26、触控与横屏 3/3；详见 [`docs/V2.4.3_TEST_REPORT.md`](docs/V2.4.3_TEST_REPORT.md)。

---

## 🏝️ V2.4.2 英语奇遇岛评审整改（历史版本，基于 V2.4.1）

**开发原则**：基于 V2.4.1 源码继续开发，不重写项目；12 关课程、72 个游戏、数学 130 课与 972 条数学 MP3 均保留；英语岛继续使用独立存档、独立音频清单和独立缓存桶。

- **声音优先**：Listen & Find 作答前只显示 `Listen…`，答对后才显示英文台词；家长面板可单独开启“字幕辅助”，默认关闭。
- **真实学习行为**：短语记录区分 `heard / selected / used`，只在音频自然播放完成、真实选择或真实使用时计数；页面加载、预取、仅渲染不计数。
- **跨关复现**：EN06-G1、EN07-G1、EN09-G3 追加 4 个来自 EN01/EN04/EN05 的可选复现回合；核心回合仍各 3 个，游戏总数不变。
- **EN12 安全求助**：走散小剧场明确“留在安全公共场所、找警察/工作人员、不跟陌生人走”，新增 6 条 Ana 安全短句音频。
- **Build the Talk 随机化**：每次进入/重新开始都重新洗牌，初始顺序不等于正确顺序；随机源可注入测试。
- **EN06 咖啡馆原型**：听订单、把正确食物放上托盘；仍是 Listen & Find 机制，不新增第 7 种游戏。
- **英语缓存管理**：家长面板可查看英语缓存总量与按关状态，支持按关清理、全部清理和二次确认；只操作英语缓存桶。
- **校验分离与按需加载**：`validate:source` 允许源码包缺 MP3 并记 `SKIP`，`validate:full` 要求完整资源；英语岛、TaskRunner、ParentPanel 等改为 `React.lazy`，主包从 1,052.50 kB 降到 822.26 kB（gzip 344.40 → 268.32 kB）。
- **验证结果**：`npm run validate:source`、`npm run validate:full`、`npm run validate`、`npm run validate:strict` 全部通过；英语全量校验 250/250，英语单元测试 33/33；12 关 E2E 结果见 [`docs/V2.4.2_TEST_REPORT.md`](docs/V2.4.2_TEST_REPORT.md)。

---

## 🏝️ V2.4.1 英语奇遇岛（12 关完整版，历史版本）

**开发原则**：不重写数学岛、不重置孩子学习数据、不改数学题库、不重录 972 条数学 MP3；英语岛使用独立入口、独立存档、独立音频清单和独立缓存桶，与六座数学岛互不覆盖。

- **12 关全部可玩**：EN01–EN12 每关 6 个游戏，共 72 个；完成 4/6 点亮关卡并收贴纸，6/6 可继续重玩。
- **六种机制**：Listen & Find、Watch & Do、Choose Your Reply、Build the Talk、Speak & Play、Mini Role-play；覆盖问候、家庭、颜色玩具、数字点心、咖啡馆、购物、天气衣服、居家、游乐场、城市问路和求助。
- **不强制开口**：Speak & Play 可以只听、只选回应卡；录音完全可选，不上传、不评分；全部游戏无倒计时。
- **统一声线**：301 条英文 MP3，全部使用 `en-US-AnaNeural`（voiceId `ana`，rate `+0%`，pitch `+0Hz`）；同一句英文跨关复用一条音频；没有改动 `public/audio/en/` 的 972 条数学音频。
- **默认按需联网播放**：不自动缓存整座英语岛；只有点「Download this level」才把本关音频写入独立 Cache `math-adventure-island-english-audio-v1`，家长可随时清理。
- **独立基础设施**：英语存档 `math_adventure_island_english_v1`（schema v1）；数学存档 `math_adventure_island_v1` 与数学音频桶 `math-adventure-island-audio-v1` 完全不动；Service Worker 对 `/audio/en-island/` 单独分支，数学 `/audio/` 分支保持原样。
- **PWA 体积控制**：`english-island/` 目录不进入安装预缓存；英语岛全部使用原创内联 SVG + Emoji 兜底，无第三方图片素材。
- **旧档兼容**：V2.4 EN01 的英语存档可直接升级；未完成的 EN02–EN12 不会被误标为完成，也不读取或改写数学存档。
- **验证结果**：`npm ci`、`npm run validate`、`npm run validate:strict`、`npm run validate:english`（189/189）、`npm run test:english`（30/30）、`npm run build` 全部通过；本地最终构建的 12 关 × 6 游戏 E2E **40/40**，GitHub Pages 线上 12 关 E2E **40/40**，EN12 手动下载 **53/53**（`04cbc73` 增加单条音频 3 次重试）；数学回归 24/24 + 22/22，家庭角色 26/26，安卓触控/iPad 横屏 3/3。详见 [`docs/V2.4.1_12_LEVEL_REPORT.md`](docs/V2.4.1_12_LEVEL_REPORT.md) 与 [`docs/V2.4.1_RESOURCE_MANIFEST.md`](docs/V2.4.1_RESOURCE_MANIFEST.md)。

---

## 🛠️ V2.3.5 全量白盒走读精修版（基于 V2.3.4）

**开发原则**：不重写项目、不重置孩子学习数据、不改既有正确题库答案、不重录 972 条 MP3、不新增课程；`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 保持不变。

- **[P0] 修复 `NG03-T4` 与 `NG05-T5` 固定数字槽位漏配**：补齐两道填空题在 `tokens` 中缺失的固定数字积木，并在 `SortOrderEngine` 增加固定格兜底与 `validate_curriculum.py` 全量 130 课槽位引用完整性校验（第 67 项），彻底消除题板全部显示为空问号格的问题。
- **[P1] 补齐排序引擎、选择题文字与吉祥物缺字 Emoji 原创 SVG 兜底**：`SortOrderEngine` 全部 5 种模式、`ChoiceEngine` 选项标签、`MascotSpeech` 默认头像、`AdaptiveScaffold` 提示文本与 `ThinkingLabEngine` 分物沙盒全部接入 `EmojiGlyph` / `RichText`，解决 `GR01` / `GR02` / `EG02` / `WS02` 在 Windows 10 上的缺字方框风险。
- **[P1] 修正自由数学游乐场答对计数与加减法提示**：「🤖 角色出题」点击“换一题”跳过不再虚增已答对题数；「✍️ 我出题」答错时按加法/减法分别给出对应引导（减法不再误提示“先凑十”），并完善“看大数拆小数”与“凑十好朋友”多解法展示。
- **[P1] 补全世界神话课手动选课、巩固推荐与弹窗清理**：家长面板「手动选择课程」新增 10 节世界神话探索课直达专区（保持 `ALL_LESSONS = 120` 口径不变）；修复神话课触发巩固标记后 `getRecommendedLesson` 漏进巩固模式的问题；统一清理 `mythWorldOpen` / `growthWorldOpen` 防止弹窗幽灵重开。
- **[P1/P2] 细节体验与多标签并发加固**：猫和老鼠迷宫拖拽杰瑞时浮动虚影保持家庭照片头像一致；`mergeProgressSnapshots` 防止重复 incoming 记录或 200 条历史满额淘汰尾记录虚增星星；家庭角色包导出改用本地日期；`public/sw.js` 导航缓存刷新补齐 `event.waitUntil`。
- **自动化验证**：`npm run validate:strict` **67/67** 全绿；本地纯函数单测 `scripts/test_v235_unit.mjs` **19/19** + 5 套 Chromium Playwright E2E **89/89** = **108/108 全部通过**。详见 [`docs/V2.3.5_REVIEW_REPORT.md`](docs/V2.3.5_REVIEW_REPORT.md) 与 [`docs/V2.3.5_RESOURCE_MANIFEST.md`](docs/V2.3.5_RESOURCE_MANIFEST.md)。

---

## 🛠️ 历史版本：V2.3.4 代码评审整改版（基于 V2.3.3）

**开发原则**：不重写项目、不重置孩子学习数据、不改课程题库答案、不重录 972 条 MP3、不新增课程；原有 72 经典课 / 48 成长课 240 题 / 12 实验室 / 六世界 / 学习记录 / 星星装饰 / 现有引擎 / PWA 与音频缓存全部保留。`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 保持不变。

### P0 补齐三处成长进度读取

- 课程弹窗成长横幅改用 `progress.growthModuleStates?.[moduleMeta.id]?.completedLessonIds`，不再用经典线 `completedSet` 统计 48 关。
- 家长面板六个模块卡过滤成长课，数字王国按经典 12 节显示，不再出现 `/60` 或 `/48` 混算。
- 家长面板「手动选择课程」的 NG 课读取 `growthModuleStates[lesson.moduleId]`，旧档缺失时才回退经典线；N01-01（NG01）完成后正确显示「已完成」。

### P1 双线自适应回放合并

- 新增 `replayModuleAdaptiveState(history, moduleId, growth, ...)`：从保守 L1 起点按时间回放，只重建完成列表、引擎、连续独立次数、迁移通过与巩固标记，不重复发星星。
- `mergeProgressSnapshots` 把经典线与成长线分别按 `isGrowthLessonId` 过滤后回放；最终等级高于回放等级时 `independentStreak = 0`，不再把升级前的旧连胜叠加回来。
- 保留 `lastPlayedDate` 的合并且补回 `dateCandidates`，避免多标签合并引用未定义变量。

### P1 支架分层与减法提示

- `AdaptiveScaffold` 重写：L1 实物操作 + 十格框；L2 图形分组、减少长文字；L3 默认收起并显示「看看图示」。迷宫 / 拼图 / 追捕只在 L1 显示题干 `concreteTip`，不再在 L2/L3 占高度。
- 加法分组标签改为「第一组（离 10 还差 N 个）· X 个 / 第二组 · Y 个」，减法为「整十组 / 散数」。
- `ChoiceEngine` 新增 `hideVisualInitially`：L3 选择题默认收起题干图示，可点「🖼️ 查看辅助图示」展开。
- `buildSubtractionHint` 区分四种情况：`≤10` 直接拿、个位刚好拿完、不退位（18-3）、退位平十（13-5）；角色出题减法不再统一说“先减到 10”。

### P1 山海经布局与角色库

- `WorldStage` 顶部只渲染前 4 位主打角色，`world-stage-cast` 允许换行并限制最大宽度；14 位角色库不再横向溢出，其余角色仍可在神话地图、图鉴与家庭角色工作室查看。
- 山海经角色库新增鲲鹏、当康、毕方，共 14 位；`MYTH_COMPANION_IDS` 为 SH03–SH05 绑定专属角色，删除重复的局部 `extraArt`。

### P2 神话装饰、语音与策略撤销

- `IslandMap` 的装饰展示并入 `MYTH_LESSONS`：神话课装饰也能出现在海图与收藏馆，但不改变经典 `x/6` 与成长 `x/48` 的计数口径。
- `TaskRunner` 为神话课增加 `myth-voice-badge` 与 `myth-pill`，神话课复用既有 shared 英文鼓励语音，不新增 MP3。
- `MakeTenEngine` 未完成或撤回时也上报 `unknown`，及时清空 `TaskRunner` 的旧策略引用；不再出现“先显示凑十、撤回后仍保留”的假观察。

### 验证与交付

- 完整依赖环境执行：`npm ci` → `npm run validate` → `npm run validate:strict` → `npm run build`。
- `npm run validate` / `npm run validate:strict`：**66 checks passed, 0 warnings, 0 errors**（完整音频包）。
- 自动化实测（本地 Vite preview + Playwright）：
  - `scripts/test_v234_unit.mjs`：**13/13**（旧档迁移、双线回放隔离、合并 streak 归零、不越级推荐、L1/L2/L3、减法四分支、14 位角色与 SH03–SH05 映射）。
  - `smoke_v234.mjs`：**24/24**（成长进度、凑十顺序/撤销、游乐场边界、三层支架、神话角色、真实完成 NG27 落盘）。
  - `smoke_v234_fixes.mjs`：**12/12**（三处成长读取、L3 图示默认收起、山海经 4 位角色无溢出、神话语音标记）。
  - `smoke_v234_family.mjs`：**26/26**（策略真实记录、家庭照片导入/回退/恢复/角色包迁移、猫鼠迷宫 Tom 替换、数轴提示）。
  - `smoke_v234_regression.mjs`：**22/22**（六世界旧功能、LAB02/LAB08、S01→S02、TJ02 全流程）。
  - `smoke_v230_touch.mjs`：**3/3**（安卓 390×844 触控模拟、iPad 1194×834 横屏一屏）。
- **HTML 交付口径**：按用户最新要求暂停单文件 HTML 维护，本次**未执行** `npm run build:single`，不生成新 HTML；网页版以 GitHub Pages / `npm run dev` 为准。
- 完整报告见 [`docs/V2.3.4_REVIEW_REPORT.md`](docs/V2.3.4_REVIEW_REPORT.md)，资源清单见 [`docs/V2.3.4_RESOURCE_MANIFEST.md`](docs/V2.3.4_RESOURCE_MANIFEST.md)。

---

## 🛠️ 历史版本：V2.3.3 代码评审整改版（基于 V2.3.2）

**开发原则**：不重写项目、不重置孩子学习数据、不改课程题库答案、不重录音频、不新增课程；原有 72 经典课 / 48 成长课 240 题 / 12 实验室 / 六世界 / 学习记录 / 星星装饰 / 现有引擎 / PWA 与音频缓存全部保留，旧档自动迁移。

### P0 成长进度统一读取

- 首页成长卡片、成长世界弹窗、家长面板统一读取 `progress.growthModuleStates.number.completedLessonIds`，不再误读经典线 `moduleStates` 导致「明明通关却显示 0 / 48」。
- 自动化实测：真实完成 NG27 后只写入成长线，返回首页立即显示「已点亮 1 / 48 关」。

### P1 学习策略按操作顺序识别

- `MakeTenEngine` 改为依据 `takeHistory` 的真实拿取顺序判定：平十（先散数后整十）`flat-ten`、破十（全从整十拿）`break-ten`、交错拿取 `mixed-split`；撤回全部操作或证据不足一律 `unknown`。
- 算式同步跟随顺序：`13 - 3 - 2 = ?`、`10 - 5 = 5，5 + 3 = ?`、`剩余 7 + 1 = ?`；不再只按两边最终数量推断。
- `TaskAttemptRecord` 继续严格区分 `plannedStrategy` / `observedStrategy` / `strategyObserved`，选择题不因答对反推策略。

### P1 自由游乐场三个实际问题

- 空答案不再被当成 0，提示「先写下你的答案」。
- 加法限制 `A + B ≤ 20`，减法自动保证 `B ≤ A`；切换运算类型时同步修正两个数字，不出现 `4 - 7` 或超过 20 的算式。
- 凑十提示只在真正适用时出现（较大数 < 10 且较小数够凑十）；不适用时改为「从大数往后数」，不再硬套凑十法。

### P1 L1/L2/L3 支架真正生效

- 新增 `AdaptiveScaffold.tsx` 并接入 `TaskRunner`：L1 自动展开实物十格框与操作步骤，L2 展示图形分组与算式过渡，L3 默认收起图示、先让孩子独立尝试，可点「看看图示」展开。
- 支架按模块自适应等级与巩固模式渲染，不再只写在类型里。

### P1 旧档双线自适应迁移与合并

- 新增 `adaptiveState.ts` 纯函数：`advanceAdaptiveState` 只推进状态、不发奖励；`rebuildAdaptiveStatesFromHistory` 按 `lessonHistory` 回放重建经典 / 成长两线，保守从 L1 起步，不虚报等级。
- 多标签页合并时，成长线 `independentStreak` 改为按合并后的历史重算，不再取两个快照的 `max`；旧档迁移不重复发星星。

### P1 家庭素材失败反馈与角色包校验

- IndexedDB 打开/读写失败不再静默成功：保存、移除、单角色恢复、全部恢复、角色包导入都会把真实错误显示在工作室提示区。
- 角色包严格校验 `version = 1`、角色存在、世界匹配、状态合法、Data URL 合法、无重复角色、单图与角色数量上限；非法包直接拒绝并给出原因。

### P2 万国山海经专属角色

- 保留 SH01–SH06 与 5 区域 10 节神话课；为 10 节神话课各绑定专属原创 SVG：半人马、狮鹫、世界树松鼠、八足马、狮身人面像、圣甲虫、九尾狐、河童、尼斯湖水怪、美人鱼。
- 不再统一回退「小龙」；`FamilyCharacter` 新增 8 个原创画法，缺失状态仍按 portrait → 原创 SVG 回退。

### 验证与交付

- `npm run validate` / `npm run validate:strict`：**65 checks passed, 0 warnings, 0 errors**（完整音频包）；源码包缺 MP3 时音频检查为 warning，不作为完整语音交付通过。
- 自动化：`smoke_v233.mjs` **24/24**、`unit_v233.mjs` **11/11**；历史套件 `smoke_v232.mjs`、`unit_v232.mjs`、`smoke_v231.mjs`、`unit_v231.mjs`、`smoke_v230_regression.mjs`、`smoke_v230_ui_regression.mjs`、`smoke_infra_v230.mjs`、`smoke_v230_touch.mjs` 全量回归。
- 完整报告见 [`docs/V2.3.3_REVIEW_REPORT.md`](docs/V2.3.3_REVIEW_REPORT.md)，资源清单见 [`docs/V2.3.3_RESOURCE_MANIFEST.md`](docs/V2.3.3_RESOURCE_MANIFEST.md)。

---

## 🧭 历史版本：V2.3.2 代码评审整改版（基于 V2.3.1）

**开发原则**：不重写项目、不重置孩子学习数据、不改课程题库答案、不重录音频，`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 保持不变；原有 72 经典课 / 48 成长课 240 题 / 12 实验室 / 六世界 / 学习记录 / 星星装饰 / 现有引擎 / PWA 与音频缓存全部保留，旧 `schemaVersion: 3` 存档自动迁移到 4。

### P0 构建与交付口径

- 全链路在完整依赖环境执行：`npm ci` → `npm run validate` → `npm run validate:strict` → `npm run build` → `npm run build:single`。
- **校验项数口径统一为 64 项**：源码包缺少 MP3 时音频检查仍计为 1 项并给出 warning，不再出现「源码包 61 项 / 完整包 62 项」的报告不一致。
- **代码包与完整语音包严格区分**：
  - `*-code.zip`：源码与配置，不含 `public/audio/en/*.mp3`，只应报告「`npm run validate` 通过（音频缺失为 warning）」，**不得**声称完整语音交付通过。
  - `*-complete.zip`：含 972 条 MP3，`npm run validate:strict` 必须 64 项全绿。
  - 校验器与文档中「804 条 / 60 课」的过时文案已更正为「972 条 / 72 课 + 12 实验室 + 27 公共短句」。

### P1 学习策略数据真实性

- `TaskAttemptRecord` 拆为三个字段：`plannedStrategy`（题目设计的建议策略）、`observedStrategy`（操作过程中观察到的策略）、`strategyObserved`（是否有足够证据）。
- `MakeTenEngine` 只根据真实操作上报：凑十 `make-ten`、平十 `flat-ten`、破十 `break-ten`、混合拆分 `mixed-split`、直接数 `direct-count`；证据不足一律 `unknown`。
- **不根据题目配置推断、不因答对反推**；选择题等无操作证据的题型固定 `observedStrategy: 'unknown'`、`strategyObserved: false`。
- 家长面板新增「🧠 策略观察（建议 vs 实际）」，历史卡片明确区分「建议策略（题目设计）」与「实际观察到：… / 未观察到」。
- 旧存档只有 `strategy` 时迁移为 `plannedStrategy`，观察值保持 `unknown`，绝不伪造。

### P1 自适应系统（经典线 / 成长线独立）

- `AppProgressData` 新增 `growthModuleStates`；经典课与成长课分别写入各自状态桶，互不覆盖。
- `getRecommendedLesson(lessons, progress, scope)`：只在 classic 或 growth 池内推荐；`recommendedLevel <= 模块等级 + 1`，删除 `anyUnfinished` 越级兜底。
- 巩固模式优先推荐含动手引擎的具象课；课内**保持原关卡顺序**（避免打乱「先搬再问剩余」这类前后依赖），通过 `autoConcreteScaffold` / `scaffold` 提供 L1 实物、L2 图形、L3 算式支架。
- 自动化测试覆盖：不越级、双线互不影响、巩固具象优先、L1/L2/L3 支架分层。

### P1 家庭专属角色系统（本地 IndexedDB，不进公开构建）

- 家长面板 → 💾 数据管理 → **家庭角色工作室**：选择世界与角色，从相册/拍照导入图片，浏览器内 canvas 缩放到 ≤512px 后存本机 IndexedDB（`math_adventure_island_family_v1`）。
- 每个角色可设置 `portrait / idle / happy / surprised / think / celebrate`；缺失状态按 **当前状态 → portrait → idle → 原创 SVG** 回退，绝不破图；一键恢复单个或全部原创角色。
- 支持导出/导入「家庭角色包」JSON 换设备迁移；**素材从不上传、不写入 `public/`、不进入 GitHub Pages 构建**，线上站点也无法读取手机本地文件——这是浏览器安全边界，不是配置问题。
- `ChaseMazeEngine` 的 Tom / Jerry 已接入同一套 `useFamilySkin` + `resolveFamilySkinSrc`，替换后故事页与猫鼠迷宫同时生效。
- 使用方式：打开线上站点 → 家长面板 → 数据管理 → 选图片；离线时素材仍在 IndexedDB，可正常离线游玩；换设备用「导出角色包 → 新设备导入角色包」。

### P1 万国山海经 · 世界神话探索

- 保留 SH01–SH06 原样，新增独立 `MYTH_LESSONS`（不并入 72 课）：希腊、北欧、埃及、日本、世界传说海域 5 区域 × 2 节 = 10 节 / 30 任务。
- 每节固定「分类比较 choice → 数量排序 sort-order → 迁移推理 choice」，重点练分类、比较、规律、数量、方向与推理；每节标注 `cultureSource` 与 `legendNote`，明确区分传说与现实，无恐怖血腥内容。
- 入口：山海经岛课程弹窗顶部「🌍 万国山海经 · 世界神话探索」横幅；神话线内部顺序推进，`WS02 → null`，不污染经典线。

### P2 数字王国内容与自由游乐场

- 新增 `src/data/decompositionTable.ts`：10 的全部组成（11 组）、11—20 典型拆分、已知总数求部分 / 已知部分求另一部分、任意总数全部两份非空拆法。
- 游乐场升级为四个页签：**分一分**（原探索，含 2/3 份与「考考我」遮罩）、**我出题**（自选加法/减法、自定两个数字、输入答案、展示多种解法）、**角色出题**（家庭角色随机出题，数字输入而非四选一）、**分合表**（组成与拆分覆盖表）。
- 游乐场仍不计进度、不加星、不写本地存储。

### 验证与交付

- `npm run validate` / `npm run validate:strict`：**64 checks passed, 0 warnings, 0 errors**（完整音频包）。
- `npm run build`：91 modules，JS 约 874 kB（`chunkSizeWarningLimit: 1000`，无黄字）；`npm run build:single`：`math-adventure-island-v2.3.2.html` + `audio/` 972 MP3。
- 自动化：`smoke_v232.mjs` **26/26**、`unit_v232.mjs` **22/22**、`smoke_v231.mjs` **14/14**、`unit_v231.mjs` **7/7**、`smoke_v230_regression.mjs` **22/22**、`smoke_v230_ui_regression.mjs` **10/10**、`smoke_infra_v230.mjs` **16/16**、`smoke_v230_touch.mjs` **3/3**、单文件冒烟通过。
- 完整报告（区分已实现 / 已静态检查 / 已自动化实际测试 / 未测试 / 需真机验证）见 [`docs/V2.3.2_REVIEW_REPORT.md`](docs/V2.3.2_REVIEW_REPORT.md)，资源清单见 [`docs/V2.3.2_RESOURCE_MANIFEST.md`](docs/V2.3.2_RESOURCE_MANIFEST.md)。

---

## 🔧 历史版本：V2.3.1 精修版（基于 V2.3.0）

本次**不改动任何课程题库答案、不重录音频**，`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 保持不变，专注修复 2 个 P0 教学穿帮 Bug 与 5 处 P1/P2 工程细节：

1. **[P0] 凑十引擎选答案前不再剧透得数（`MakeTenEngine.tsx`）**
   - 未答对前 `stepEquation` 与 `.make-ten-tip` 的最终得数一律掩码为 `?`（`8 + 2 = 10，10 + 3 = ?`、`13 - 3 - 2 = ?`），只有 `solved === true` 才揭晓 `= 13` / `= 8`。
   - 退位减算式按孩子实际操作动态生成：先把散的拿完 → 平十法 `13 - 3 - 2 = ?`；全部从整十拿 → 破十法 `10 - 5 = 5，5 + 3 = ?`；两边混合 → `剩余 7 + 1 = ?`。
   - 删除 `takenRight` / `takenLeft` 两份冗余 state，改由 `takeHistory` 单一事实源 `useMemo` 派生，消除 `handleUndo` 在 `setState` updater 内嵌套 `setState` 的反模式；新增卸载清理 `suppressTimerRef`；拖拽命中兼容浮空幽灵视觉中心（`clientY - 40` 与落点双判定）。
2. **[P0] 游乐场「考考我」真正藏起实物与算式（`MathPlayground.tsx`）**
   - 被提问的篮子不再渲染实物，改为神秘遮罩卡「🎁 藏起来啦！猜猜有几个？」，并临时禁用该篮子 `－1 / ＋1`；`.playground-equation-main` 该份数量显示为 `?`（`15 = ? + 5`、`? + 5 = 15`），同时隐藏会暴露答案的 `.playground-equation-sub` 减法式；答对后全部恢复。`removeOne` 补上 `soundEngine.playTap()`，与 `addOne` 手感一致。
3. **[P1] 密码锁补齐 6 道题的题干图示（`CodeLockEngine.tsx`）**
   - 新增 `<SvgVisual visual={task.visual} />`，`NG02-T2`（小棒捆）、`NG17-T2`（苹果组）、`NG37-T2/T4`、`NG38-T2`、`NG41-T2`（商店价签）全部可见；`aria-hidden="true"` 只保留在纯装饰的 `.code-lock-shackle` / `.code-lock-emoji`，不再把可交互的数字按钮一起隐藏。
4. **[P1] 经典线与成长线彻底隔离（`curriculumIndex.ts` / `IslandMap.tsx`）**
   - `getNextLesson`：成长课只在 `GROWTH_LESSONS` 内推进，`NG48 → null`（进入通关庆祝页）；经典 72 课只在非成长课中按岛屿顺序推进（`D12 → P01`、`SH06 → null`）。
   - 海图岛屿进度只统计经典课，「数字王国」显示 `x / 12 关`，与课程弹窗、独立成长世界卡片的 `x / 48 关` 三处口径一致；装饰摆放与收藏馆仍包含全部已解锁装饰。
5. **[P1] 成长课「听题目 / 慢一点」不再 404（`speech.ts` / `TaskRunner.tsx`）**
   - `speak(text, audioKey?, rate = 0.92)` 与 `speakWithWebSpeech(cleanedText, rate = 0.92)` 增加语速参数；`!lessonVoice` 时「🔊 听题目」不再把 `currentTask.id` 当 `audioKey`（消除 `./audio/NGxx-Tx.mp3` 的 404），「🐢 慢一点」以 `rate = 0.72` 慢速读中文题干。
6. **[P2] 儿童文案与构建阈值**
   - 数轴反向跳不再显示 `-1 格`，改为「现在跑到起点左边 N 格啦，试试往右跳哦！」（向左题同理）；`vite.config.ts` `chunkSizeWarningLimit` 调至 `1000`。
7. **版本与校验**
   - 全站同步 `2.3.1` / `V2.3.1`（`package.json`、`package-lock.json`、`index.html`、`App.tsx` 页脚、`vite.config.ts` 壳缓存 `math-adventure-island-v2.3.1-<hash>`、`public/sw.js` dev 兜底、`ParentPanel.tsx`、`scripts/finalize_single.mjs`、`scripts/validate_curriculum.py`）。
   - `validate:strict` 扩为 **62 checks**（新增 V2.3.1 守卫：掩码、游乐场遮罩、密码锁图示与 aria、双线隔离、语速参数、反向跳文案、体积阈值）。

**验证结果（V2.3.1）**
- `npm run validate:strict`：**62 checks passed, 0 warnings, 0 errors**。
- `npm run build` / `npm run build:single` 通过：`dist/assets/index-YK_ushPI.js` 824.25 kB（无体积黄字提示）；单文件 `math-adventure-island-v2.3.1.html`（1,053.3 KB）+ `audio/` 972 MP3。
- 本地自动化全绿：`smoke_v231.mjs` **14/14**（首页 x/12 与弹窗一致、D12→P01、NG48→庆祝页、成长课 0 audio 请求 0 个 404 + 0.72 慢读、破十法/混合算式与掩码揭晓）、`unit_v231.mjs` **7/7**（`getNextLesson` 纯函数级双线隔离）、`smoke_v230.mjs` **43/43**、`smoke_v230_regression.mjs` **22/22**、`smoke_v230_ui_regression.mjs` **10/10**、`smoke_v226.mjs` **14/14**、`smoke_infra_v230.mjs` **16/16**、`test_sw_clone_v227.mjs` **3/3**、`smoke_v230_touch.mjs` **3/3**、单文件 `smoke_single_v230.mjs` 与旧档兼容 `smoke_v230_compat.mjs` 通过。报告见 [`docs/V2.3.1_REVIEW_REPORT.md`](docs/V2.3.1_REVIEW_REPORT.md)。

---

## 🌱 历史版本：V2.3.0 数字王国扩建版（基于 V2.2.7）

按《数字王国_V2.2-Family 扩建方案与开发任务书》执行的大版本升级；未重写应用，不改动旧 72 课、12 个思考实验室与 972 条英文 MP3，`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 保持不变，旧存档无缝兼容。

1. **20 以内成长世界（48 关 / 240 任务）**
   - 8 大主题区域：数字花园（认识 11—20）、分合城堡、加法乐园、减法海湾、凑十魔法屋、进退位冒险桥、数字购物街、数字挑战岛；每区 6 关、每关 5 题，各 30 题，最后一题为迁移挑战。
   - 课程 JSON：`src/data/lessons/v23_growth_world.json`；生成器 `scripts/generate_v23_curriculum.py`；48 关逐关清单见 [`docs/V2.3.0_RESOURCE_MANIFEST.md`](docs/V2.3.0_RESOURCE_MANIFEST.md)。
   - 归属现有「数字王国」模块（stage 4、第 13—20 周），显示码 `N01-01`—`N08-06`；`getLessonsByModule('number')` 旧课在前、成长课按区域顺序在后。
2. **3 个新交互引擎**
   - **凑十搬运**（`MakeTenEngine.tsx`）：`8+5` 必须亲手把右边 2 个苹果拖/点到左边 8 凑成 10，实时显示 `8 + 2 = 10，10 + 3 = 13`，支持撤销、重置、选答案；退位减 `13-5` 先从散装 3 个拿 3 个、再从整十拿 2 个，显示 `13 - 3 - 2 = 8`；答错不扣分，第 2 次答错展开关键线索提示卡。
   - **数轴跳一跳**（`NumberJumpEngine.tsx`）：逐格左右跳、弧线轨迹、可回退调整后确认落点。
   - **数字密码锁**（`CodeLockEngine.tsx`）：多位 ▲▼ 滚轮拨数、重置、检查解锁；`SvgVisual` 新增 `part-whole` 部分—整体图。
3. **成长世界入口与自由数学游乐场**
   - 首页海图新增成长入口卡（已点亮 x / 48 关）与游乐场按钮；新增 `GrowthWorldModal.tsx` 8 区域 × 6 关入口弹窗；数字王国课程列表顶部新增金色成长横幅（旧 12 课列表保持经典视图）。
   - 自由数学游乐场（`MathPlayground.tsx`）：总数 5—20、4 种实物、分 2/3 份、点池或篮子 ±1 分配、实时显示 `15 = 10 + 5` 等算式、重置；「考考我」随机把一份变 `?` 让孩子出题猜数；**不读写正式进度、星星与历史**。
4. **学习记录与语音策略**
   - 成长课任务带 `strategyTag`（direct-count / decompose / make-ten / inverse / mixed）与 `mathCheck`；完成记录写入 `strategiesUsed`、逐题 `strategy`、`usedHint`、`independent` 与 `durationSeconds`，家长面板历史卡片显示策略名称。
   - 48 节成长课中文读题 + 复用 `enVoice.json` 既有 `shared` 英文鼓励短句（不新增 MP3）；故事页显示「🌱 20 以内成长世界 · 中文读题 + 英文鼓励」标识，闯关页显示「🌱 成长世界」pill。
   - 不设速度评价、无强制倒计时、答错不扣分、允许多解；自适应沿用既有规则，不因一题错降难度、不因连对大幅升级。
5. **版本、校验与测试**
   - 版本同步：`package.json`、`package-lock.json`、`index.html`、`App.tsx` 页脚、`vite.config.ts` 壳缓存 `math-adventure-island-v2.3.0-<hash>`、`public/sw.js` dev 兜底、`ParentPanel.tsx` 标题说明、`scripts/finalize_single.mjs`。
   - `scripts/validate_curriculum.py` 扩展为 **61 checks**：旧 72 课严格不变、成长 48 课 / 240 题 / 8×6 / 每区 ≥ 2 引擎且非全 choice / 每课末题迁移 / `strategyTag` / 235 条 `mathCheck` AST 验真 / 三引擎 schema 与守恒 / 游乐场无 localStorage / 版本同步。

**验证结果**
- `npm run validate:strict`：**61 checks passed, 0 warnings, 0 errors**。
- `npm run build` / `npm run build:single` 通过：`dist/` 壳缓存 `math-adventure-island-v2.3.0-daafed4fe4`；单文件 `math-adventure-island-v2.3.0.html`（1,076,830 字节）+ `audio/` 972 MP3。
- 本地自动化全绿：`smoke_v230.mjs` **36/36**（游乐场、成长弹窗、LAB02 石头、make-ten 8+5 / 退位减 13-5、数轴、密码锁、fill-blanks、NG27 直达 N05-04 回顶与轻喜报、策略/时长/独立/提示记录、首屏 0 写盘、海图纯 SVG）、`smoke_v230_regression.mjs` **22/22**、`smoke_v230_ui_regression.mjs` **10/10**、`smoke_v226.mjs` **14/14**、`smoke_infra_v230.mjs` **16/16**、`test_sw_clone_v227.mjs` **3/3**、`smoke_v230_touch.mjs` **3/3**（安卓触控模拟 + iPad 1194×834 一屏）、单文件 `smoke_single_v230.mjs` 与旧档兼容 `smoke_v230_compat.mjs` 通过。详细状态（已实现 / 已测通过 / 失败 0 / 未测）见 [`docs/V2.3.0_REVIEW_REPORT.md`](docs/V2.3.0_REVIEW_REPORT.md)。

---

## 🔧 历史版本：V2.2.7 精修收口版（基于 V2.2.6）

本次不新增课程、不改动 972 条英文 MP3，保持 `AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 不变，仅修复 5 处代码审查问题：

1. **补齐 EmojiGlyph 覆盖**
   - `ThinkingLabEngine` 的 `free-maze` 障碍改为 `<EmojiGlyph emoji={obs.emoji} />`，补齐 LAB02 石头方框。
   - `TaskRunner` 中文帮助卡中的 `hint`、`successMessage` / `explanation` 与具象小帮手 `concreteTip` 全部经 `<RichText>` 渲染，避免后续文本新 Emoji 漏网。
   - `EmojiGlyph` 新增 Emoji 12.0 的 `🧃` 果汁盒（用于 LAB06 / LAB08），原创 SVG 兜底图标共 12 个。
2. **修复 `public/sw.js` Range 异常兜底**
   - `buildRangeResponse(cached.clone(), rangeHeader).catch(() => cached)`：切片消费副本流，异常兜底返回的原始 `cached` 仍可安全返回。
3. **打磨 V2.2.4「直达下一关」衔接**
   - `App.tsx` 切换 `view` 与 `TaskRunner.tsx` 切换 `stage` / `taskIdx` 时 `window.scrollTo({ top: 0, behavior: 'auto' })`。
   - `ChaseMazeEngine` 新增 `nextLabel?: string`，由 `TaskRunner` 传入与底部栏一致文案：中间关「继续下一关 →」、本课最后关「去往下一关 →」、全局最后关「🏝️ 完成全部课程，回到地图」。
   - 通关轻喜报：切入下一课前记录 3.5 秒非阻塞 toast（含通关课名、获得星数、解锁装饰 `<EmojiGlyph>`），可手动关闭，不阻塞出发。
4. **去除多余持久化与过滤冗余**
   - `App.tsx` 新增 `didMountRef`：首屏挂载只同步声音开关，跳过首次无变化的 `saveProgress`（首屏 0 次 `localStorage.setItem`）。
   - 存档回填 `setProgress(persisted)` 前置 `skipNextSaveRef.current = true`，避免紧接着再写一次；`handleSaveLabNote` 过滤简化为按 `challengeId` 去重。
5. **海图装饰去 `<foreignObject>`**
   - `EmojiGlyph.tsx` 导出纯 SVG 嵌套组件 `SvgEmojiGlyph`；`IslandMap` 命中兜底表的装饰改用 `<SvgEmojiGlyph emoji={deco.emoji} size={18} />`，常规 Emoji 仍用原生 `<text>`，避免旧版 iPadOS Safari 变换缩放偏移。

**验证结果**
- `npm run validate:strict`：**54 checks passed, 0 warnings, 0 errors**（V2.2.6 守卫升级为纯 SVG `SvgEmojiGlyph`，并新增 V2.2.7 守卫）。
- 本地专项 `smoke_v227.mjs` **22/22**：LAB02 石头 `data-custom-emoji="rock"`、LAB08 果汁盒 `juice`、S01→S02 自动回顶（`before=276 → after=0`）+ 轻喜报（可关闭 44×44px）、TJ02-T4 ChaseMaze「去往下一关 →」、轻喜报 3.5 秒自动消失、首屏 0 次 `setItem`、海图 6 个纯 SVG 装饰且装饰位 0 `foreignObject` / 0 零尺寸。
- `test_sw_clone_v227.mjs` **3/3**：Range 异常兜底返回未消费原始 `cached`、正常 206 切片、无 Range 200。
- 回归：`smoke_v225.mjs` 10/10、`smoke_infra_v225.mjs` 16/16（本地壳缓存 `math-adventure-island-v2.2.7-e5b7a9b7c5`）、`smoke_v226.mjs` 14/14、单文件 `smoke_single_v227.mjs` 通过。
- 线上 `live_v227_audit.mjs` **15/15**：线上标题/页脚 V2.2.7、`sw.js` 已含 `cached.clone()` 兜底且音频缓存名未变、LAB02/LAB08 图标与海图纯 SVG 正常、S01→S02 回顶与轻喜报、TJ02-T4 文案、SW 壳缓存 `math-adventure-island-v2.2.7-6f6ebc23e7`（9 条 / 0 音频）。
- `npm run build` / `npm run build:single` 通过：输出 `math-adventure-island-v2.2.7.html`（851,277 字节）+ `audio/`（972 MP3）。详细数据见 [`docs/V2.2.7_REVIEW_REPORT.md`](docs/V2.2.7_REVIEW_REPORT.md)。

---

## 🔧 历史版本：V2.2.6 Emoji 方框全局治理版

针对 Windows 10 等旧系统缺少 Emoji 13.0–15.0 字形、导致课程中的石头/羽毛/金币/罐子等显示成方框的问题，本版做了一次全局扫描与兜底：**该是石头就是石头，该是什么就是什么**。

1. **新增原创内联 SVG 图标兜底**（`src/components/common/EmojiGlyph.tsx`）
   - 为 11 个旧系统缺字风险 Emoji 绘制原创 SVG：`🪨` 石头、`🪶` 羽毛、`🪙` 金币、`🪞` 镜子、`🪵` 木柴、`🪷` 荷花、`🫧` 泡泡、`🫙` 罐子、`🫐` 蓝莓、`🪁` 风筝、`🪑` 椅子。
   - 导出 `EmojiGlyph`（单图标）、`renderEmojiText`（文本内自动替换）与 `CUSTOM_EMOJI_PATTERN`；全部使用自有 SVG，不依赖系统 emoji 字体，也不引入第三方版权素材。
2. **全站渲染点接入**
   - 通用 `RichText`（普通 + 加粗片段）、`GridPathEngine`（角色/障碍/终点/收集物）、`ChoiceEngine`、`QuantityEngine`（池子/篮子/拖拽幽灵）、`SvgVisual`（emoji-row / coin-shop / clue-cards / pictograph 等）、`ShapePuzzleEngine`（镜子轴）、`ChaseMazeEngine`（固定墙）、`ThinkingLabEngine`（商店/天平/计划表/表达式选项）、`IslandMap`（海图 `foreignObject` 装饰 + 收藏馆）与 `TaskRunner` 庆祝页装饰全部改用内置 SVG 兜底。
   - `week3_logic.json` 小银钥匙 `🩶` 同步改为 `🗝️`（旧系统同样缺字）。
3. **版本同步与守卫**
   - 全站版本号同步 `2.2.6` / `V2.2.6`；壳缓存 `math-adventure-island-v2.2.6-<hash>`；家长面板标题更新为 `V2.2.6 全量 English Voice Mode` 并追加 V2.2.6 摘要。
   - `scripts/validate_curriculum.py` 新增 V2.2.6 守卫（11 个兜底 Emoji 必须存在、各渲染组件必须接入 `EmojiGlyph` / `renderEmojiText`、`IslandMap` 必须使用 `foreignObject`、源码不得残留 `🪄` 或 `🩶`），检查项 52 → 53。

**验证结果**
- `npm run validate:strict`：**53 checks passed, 0 warnings, 0 errors**。
- 本地专项 `smoke_v226.mjs` **14/14**：首页海图 `foreignObject` 装饰 6 个原创图标 + 收藏馆 6 件缺字装饰全部正常；S01-T2/T3 石头、SH03-T1 羽毛、D06-T3 蓝莓 + 罐子、W03-T2 金币、W06-T1 风筝 + 金币、L10-T1 金币行、L12-T3 木牌选项 + 线索文本、S03-T2 镜子轴全部渲染为对应 SVG，DOM 文本节点零残留缺字 Emoji、0 个零尺寸图标、0 报错。
- 回归 `smoke_v225.mjs` **10/10**、`smoke_infra_v225.mjs` **16/16**；单文件 `smoke_single_v226.mjs` 通过。
- 线上 `live_v226_audit.mjs` **14/14**：线上标题/页脚 V2.2.6，上述 9 个代表性页面全部无缺字方框，SW 壳缓存 `math-adventure-island-v2.2.6-0516674eb1`（9 条 / 0 音频）。
- `npm run build` / `npm run build:single` 通过：输出 `math-adventure-island-v2.2.6.html` + `audio/`（972 MP3）。详细数据见 [`docs/V2.2.6_REVIEW_REPORT.md`](docs/V2.2.6_REVIEW_REPORT.md)。

---

## 🔧 历史版本：V2.2.5 弹窗角色图标修复版

针对部分 Windows 设备上「空间迷宫」课程弹窗左上角显示为方框的问题：该位置原先使用 `🪄` emoji，旧版系统字体缺少该字形会渲染成豆腐块。本版直接替换为原创 SVG 角色，不再依赖系统 emoji 字体：

1. **课程弹窗标题统一显示原创角色**（`src/components/home/LessonListModal.tsx`、`src/styles/global.css`）
   - 六座岛的弹窗标题图标全部改为对应世界的领衔原创角色 SVG（如空间迷宫显示「星蓝机器猫」，数字王国显示「猪爸爸」，规律森林显示「节奏精灵」等），固定 48×48px。
   - 不再渲染 `moduleMeta.emoji`，彻底避免旧系统缺字显示方框；空状态与家长面板中的空间迷宫 emoji 同步从 `🪄` 换成通用 `🧩`。
2. **版本同步**
   - 全站版本号同步 `2.2.5` / `V2.2.5`；壳缓存 `math-adventure-island-v2.2.5-<hash>`；家长面板标题更新为 `V2.2.5 全量 English Voice Mode` 并追加修复摘要。
   - `scripts/validate_curriculum.py` 新增 V2.2.5 守卫（弹窗必须使用 `FamilyCharacter` + `getWorldLeadCharacter`，源码不含 `🪄`），检查项 51 → 52。

**验证结果**
- `npm run validate:strict`：**52 checks passed, 0 warnings, 0 errors**。
- 本地专项 `smoke_v225.mjs` **10/10**：六岛弹窗标题均显示 48×48 原创 SVG 角色且无 emoji/方框；S01 → S02「去往下一关 →」保持；0 报错。
- 回归 `smoke_infra_v225.mjs` **16/16**；`review_v225.mjs` **48/48**。
- `npm run build` / `npm run build:single` 通过：输出 `math-adventure-island-v2.2.5.html` + `audio/`（972 MP3）。详细数据见 [`docs/V2.2.5_REVIEW_REPORT.md`](docs/V2.2.5_REVIEW_REPORT.md)。

---

## 🔧 历史版本：V2.2.4 直达下一关版

针对「完成一个大关卡后没有直接通往下一关的路径，还要绕回地图」的体验问题，本版移除「说说我的想法」反思环节，全局改为通关后一键直达下一课：

1. **移除反思环节，结算后直达下一课**（`src/components/engines/TaskRunner.tsx`、`src/data/curriculumIndex.ts`、`src/App.tsx`）
   - 删除 `reflect` 阶段与表达芯片/反思记录界面，阶段精简为 `story → play → celebrate`。
   - 每课最后一小关的通关按钮由「💬 说说我的想法 →」改为「**去往下一关 →**」（`data-testid="task-next-btn"`）；中间小关仍为「继续下一关 →」。
   - 点击后立即结算本课星星与海岛装饰（完成记录保留 `expressionLevel: 'skipped'` 兼容字段），并直接进入下一课故事页，不再经过反思页、旧庆祝页或绕回地图。
   - 新增 `getNextLesson(currentLessonId)`：按各岛 `week/order` 课程顺序取下一课；本岛最后一课自动顺延到下一座岛的第一课（如 D12 → P01），全部 72 课结束（SH06）返回 `null`。
   - 仅全局最后一课 SH06 完成后保留庆祝页与「回到海岛地图看新装饰」入口；底部按钮为「🏝️ 完成全部课程，回到地图」。
2. **文案与版本同步**
   - 家长面板标题更新为 `V2.2.4 全量 English Voice Mode`，删除反思页指引（改为「可在『思考实验室』笔记里随手记一句」），并追加 V2.2.4 摘要。
   - 全站版本号 `2.2.4` / `V2.2.4`：`package.json`、`package-lock.json`、`index.html`、`App.tsx` 页脚、`vite.config.ts` 壳缓存 `math-adventure-island-v2.2.4-<hash>`、`public/sw.js` dev 兜底名、`scripts/finalize_single.mjs`、`scripts/validate_curriculum.py`。
   - 保留 V2.2.3 的微信/QQ 引导条、Service Worker Range 206、思考实验室笔记去重与多标签跳过回声回写；`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 不变。

**验证结果**
- `npm run validate:strict`：**51 checks passed, 0 warnings, 0 errors**（新增 V2.2.4 直达下一关守卫）。
- 本地专项 `smoke_v224.mjs` **20/20**：S01 四小关按钮文案、第 4 小关「去往下一关 →」直达 S02 故事页、S01 4 星与「超级大萝卜」装饰立即落盘、刷新保持；跨岛 D12 → P01 直达并正常入账 3 星；静态检查无反思页残留。
- 基础回归 `smoke_infra_v224.mjs` **16/16**；全量主流程 `review_v224.mjs` **48/48**。
- `npm run build` / `npm run build:single` 通过：输出 `math-adventure-island-v2.2.4.html` + `audio/`（972 MP3）。详细数据见 [`docs/V2.2.4_REVIEW_REPORT.md`](docs/V2.2.4_REVIEW_REPORT.md)。

---

## 🔧 历史版本：V2.2.3 精简收口版

不做分阶段离线缓存、弱网重试退避、断点续传等过度设计，只做 4 项影响正常联网体验的轻量改动：

1. **微信 / QQ 内置浏览器温和引导条**（`App.tsx` + `global.css`）
   - 仅当 UA 匹配 `/MicroMessenger|QQ\//i` 时，在 `UpdateBanner` 下方显示 `data-testid="inapp-browser-banner"` 暖色提示条，普通浏览器不显示；关闭按钮热区 44×44px，位于文档流内不遮挡首页。
2. **iPad Safari 重播已缓存音频不再静音**（`public/sw.js`）
   - 新增 `buildRangeResponse(cachedResponse, rangeHeader)`：音频缓存命中且请求带 `Range` 时按字节返回标准 **206 Partial Content**（`Content-Range`、`Content-Length`、`Accept-Ranges: bytes`、`Content-Type: audio/mpeg`），越界返回 **416**；无 `Range` 返回完整 200 缓存；原有 206 后台补拉完整音频逻辑保留，`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 不变。
3. **思考实验室重复笔记与多标签页回声回写修复**（`storage.ts` + `App.tsx`）
   - `mergeProgressSnapshots` 的 `labNotes` 改为按 `challengeId` 去重，保留 `createdAt` 较新的一条（时间相同优先 `incoming`），旧记录不再因合并复活；`addedLabStars` 仍只对首次出现的 `challengeId` 加 2 星。
   - `App.tsx` 新增 `skipNextSaveRef`，收到 `storage` 事件同步进度后的那一次渲染跳过 `saveProgress` 回写，消除多余回声写入。
4. **版本与文案同步**
   - 全站版本号同步 `2.2.3` / `V2.2.3`；壳缓存 `math-adventure-island-v2.2.3-<hash>`；家长面板小标题更新为 `V2.2.3 全量 English Voice Mode`；`voiceScript.ts` 注释同步 72 节正式课。

**验证结果**
- `npm run validate:strict`：**50 checks passed, 0 warnings, 0 errors**（新增 V2.2.3 回归守卫）。
- 本地专项 `smoke_v223.mjs` **16/16**：微信/QQ UA 引导条与关闭、普通 UA 不显示、热区 44×44px；缓存命中 `Range: bytes=0-1023` 返回 206 + `Content-Range: bytes 0-1023/59328`（另测中间区间、越界 416、无 Range 200）；思考实验室同一挑战保存两次仅 1 条最新笔记、2 星；多标签同步 0 次回声回写。
- 回归 `smoke_v222_fixes.mjs` **16/16**；`review_v20.mjs` **48/48**。
- `npm run build` / `npm run build:single` 通过：输出 `math-adventure-island-v2.2.3.html`（843,133 字节）+ `audio/`（972 MP3）。
- 线上 V2.2.3 复测：`live_v223_audit.mjs` **30/30**（微信 UA 引导条与关闭、普通 UA 隐藏；壳缓存 `math-adventure-island-v2.2.3-1ab6d80a6c` 9 条/0 音频；D01_story 缓存命中 `Range: bytes=0-1023` 返回 206 + `Content-Range: bytes 0-1023/59328` + `audio/mpeg`，越界 416，无 Range 200；思考实验室二次保存 1 条 2 星；多标签 0 次回声回写；TJ02-T2 / SH01 / offline 冷启动回归通过）；`load_test_gux.py` 30 并发壳 + 15 并发 MP3 共 240 请求全部 200、0 个 429/5xx。GitHub Actions run `51223935344` success。详细数据见 [`docs/V2.2.3_REVIEW_REPORT.md`](docs/V2.2.3_REVIEW_REPORT.md)。

---

## 🔧 历史版本：V2.2.2 稳定性与并发修复版

本版不新增课程，集中修复第三方代码审查指出的 **2 个 P1 + 4 个 P2** 问题，以及线上实测发现的 GitHub Pages Range 206 音频缓存缺陷：

1. **P1 同浏览器多标签页学习记录互相覆盖**（`storage.ts` / `App.tsx`）
   - 新增 `mergeProgressSnapshots`：课程历史按完成事件去重取并集，只对新增记录补加星星；实验室笔记、模块完成课、引擎掌握、装饰、自适应等级与迁移通过数均做并集/取优合并；`saveProgress` 默认先读最新本机存档合并再写回，导入备份与重置仍保持覆盖语义。
   - `App.tsx` 监听 `storage` 事件即时同步其他标签页进度，所有状态更新走「先合并最新存档再应用更新」的 `updateProgress`。
   - 实测：双标签 A 完成 D01、B 完成 SH01 后合并为 **8 星**、两课记录与装饰全部保留（修复前仅剩 4 星且 D01 丢失）。
2. **P1 ChaseMaze 拖拽监听高频重建**（`ChaseMazeEngine.tsx`）
   - `walls/cheeses/startPos/goalPos/tomPos/wallSet/cheeseKeySet` 全部 `useMemo` 稳定引用；pointermove/up/cancel 与 keydown 逻辑存入 ref，两个全局监听 `useEffect` 仅在挂载时绑定一次、卸载时移除。
3. **P2 交互状态瑕疵**（`ChaseMazeEngine.tsx`）
   - 第 3 级提示下放置道具重算路径时同步清空过期的 `hintSuggestions` 高亮；重复走完全相同的旧路线不再误触「又发现一种新解法」里程碑，只有真正新路线才触发。
4. **P2 领星按钮防连点**（`TaskRunner.tsx`）
   - `finalizeLesson` 增加 `finalizedRef` 锁，触屏快速连点两次只入账 1 次。
5. **P2 自定义皮肤相对路径**（`familyWorlds.ts`）
   - `/family-assets/...` 改为 `./family-assets/...`，GitHub Pages 子路径 `/gux/` 下开启 `?familySkins=1` 也请求正确的 `/gux/family-assets/...`，缺图仍无缝回退原创 SVG。
6. **P2 文案与视觉**（`shanhai_world.json` / `ParentPanel.tsx`）
   - `SH05-T3` 红宝石由 `💎` 改为 `♦️`，与蓝宝石 `🔷` 明确区分；家长面板同步补充 V2.2.1 山海经 / 六世界角色与 V2.2.2 修复说明。
7. **额外修复：线上按需英文语音未进缓存桶**（`public/sw.js`）
   - GitHub Pages 对 `<audio>` Range 请求返回 **HTTP 206**，旧逻辑只缓存 200。现改为遇到 206 时后台 `fetch(..., { cache: 'reload' })` 拉取完整 200 音频写入 `math-adventure-island-audio-v1`（`audioBackfillPending` 去重），**`AUDIO_CACHE_NAME` 保持原样不变**；壳缓存升级为 `math-adventure-island-v2.2.2-<hash>`。

**验证结果**
- `npm run validate:strict`：**49 checks passed, 0 warnings, 0 errors**（新增 V2.2.2 回归守卫）。
- 本地回归（Vite preview）：`smoke_v222_fixes.mjs` **16/16**（含双标签合并 8 星、连点只入账 1 次、提示清空、重复旧路线不误触里程碑、诱饵新路线触发、相对皮肤路径、206 音频入桶与离线冷启动）；`smoke_v221_family.mjs` **52/52**；`smoke_v22.mjs` **60/60**；`smoke_v21.mjs` **73/73**；`review_v20.mjs` **48/48**。
- `npm run build` / `npm run build:single` 通过：`math-adventure-island-v2.2.2.html`（约 821.7 KB）+ `audio/`（972 MP3）。
- 线上 V2.2.2 复测：`live_v222_audit.mjs` **19/19**（含 206 音频入桶、offline 冷启动）；`multi_tab_v222.mjs` 双标签合并 **8 星且 D01 不丢失**；`load_test_gux.py` 30 并发壳 + 15 并发 MP3 全部 200、0 个 429/5xx；`?familySkins=1` 在 `/gux/` 子路径下请求 `/gux/family-assets/...` 并正常回退。详细数据见 [`docs/V2.2.2_REVIEW_REPORT.md`](docs/V2.2.2_REVIEW_REPORT.md)。

---

## 🔧 历史版本：V2.2.1-Family 六世界动画角色版（交付明细）

针对 V2.2.0 评审指出的「前四岛只有 Emoji/文案、万国山海经 0 课、角色系统与场景不足」问题，本版不推翻 V2.2.0，增量补齐以下交付：

1. **统一六世界角色资源系统（`src/data/familyWorlds.ts`）**
   - 每个世界定义主题名、原创 SVG 角色阵容、角色体型/配色/配饰、默认台词、3 个互动按钮与场景配置。
   - 角色类型扩展为 **13 种原创手绘风 SVG 形象**：小猪家庭、节奏精灵、救援小队、奇妙道具猫/兔、汤姆猫/杰瑞鼠、小龙向导、狮鹫、九尾狐、鲲鹏、当康、毕方。
   - 支持 `idle / happy / surprised / celebrate / think` 五种状态与 CSS 动画（呼吸、蹦跳、受惊、庆祝、思考、扇翼），并遵循 `prefers-reduced-motion`。
   - **版权安全红线**：公开仓库不提交任何第三方官方卡通图片、截图或原声音频。默认始终渲染原创 SVG；家长自备合法素材可通过本地覆盖钩子使用（见下文「家庭素材本地钩子」）。

2. **统一角色组件与主题场景（`FamilyCharacter.tsx` / `WorldStage.tsx`）**
   - `FamilyCharacter`：全站统一的角色渲染组件，支持 `mood`、`size`、`animated`；图片加载失败自动回退原创 SVG，不出现破图。
   - `WorldStage`：每个岛屿弹窗顶部都有独立的 640×180 矢量主题场景、当前角色台词、3 个互动按钮（切换心情/台词）与角色阵容切换。
   - 首页六岛中心与推荐位角色全部替换为原创 SVG 角色（不再是 Emoji）；故事页、答题页、反思页、庆祝页均接入对应世界陪伴角色。

3. **万国山海经真正开放：`SH01–SH06` 共 6 课 24 题**
   - `SH01 狮鹫的神奇身体`：观察分类（choice）+ 体型排序（sort-order）+ 三形状拼狮鹫（shape-puzzle compose）
   - `SH02 九尾狐的宝石项链`：补规律（fill-blanks）+ 修规律（fix-one）+ 8 颗宝石 2 种分解（quantity decompose-discover）+ 自由创造规律（create-pattern）
   - `SH03 鲲鹏的飞行路线`：4×4 路径规划（grid-path）+ 转向方向判断（choice）+ 镜像翅膀对称（mirror-symmetry）+ 4×5 长途路线迁移（grid-path）
   - `SH04 当康的丰收祭`：点数 9 根谷穗（choice）+ 5→9 添补（adjust-count）+ 10 分 6/4（distribute-exact）+ 9 颗 2 种分解迁移（decompose-discover）
   - `SH05 毕方与宝石阵`：三条线索排除（choice）+ 3×3 行列不重复矩阵（matrix-fill sudokuCheck）+ 三色宝石轨道（choice）+ 双线索排队迁移（order-all）
   - `SH06 世界奇兽图鉴`：9 与 5 求差（compare-bars）+ 12 枚徽章平均分 4/4/4（distribute-exact）+ 红蓝黄规律（fill-blanks）+ 金绿宝石翅膀对称迁移（mirror-symmetry）
   - 每课 4 题，第 4 题均为迁移挑战，均配独立海岛装饰与统一成长档案/星星/自适应进度。

4. **智慧生活岛升级**
   - 保留 `W01–W10` 与 `TJ01–TJ06`（共 16 课），新增汤姆/杰瑞情绪陪伴角色与厨房/洞口主题场景、互动台词与通关庆祝；`ChaseMazeEngine` 的纸箱挡视线、诱饵转头、BFS 绿点提示与多解重玩保持不变。

5. **英文语音完整随仓库交付**
   - 新增 SH01–SH06 84 条英文语音（每课 story/reflect + 4 题×3 句），`public/audio/en/` 共计 **972 条 MP3**，全部入库、离线可用。
   - **`AUDIO_CACHE_NAME = 'math-adventure-island-audio-v1'` 原样不变**；V2.2.2 壳缓存升级为 `math-adventure-island-v2.2.2-<hash>`，iPad 已缓存语音更新后零重下。

6. **验证与构建**
   - `npm run validate:strict`：**49 项校验 0 error / 0 warning**（V2.2.1 初始 48 项，V2.2.2 新增 1 项回归守卫；含 72 课、972 MP3、Chase-Maze Python BFS、矩阵/路径/对称校验、旧 v2 迁移标记、六世界角色系统、版权安全检查、`AUDIO_CACHE_NAME` 红线）。
   - `npm run build` / `npm run build:single` 通过；单文件 `math-adventure-island-v2.2.2.html` + `audio/`（972 MP3）。
   - Playwright 验收（V2.2.2 复跑）：`smoke_v222_fixes.mjs` **16/16**、`smoke_v221_family.mjs` **52/52**（三视口六岛、六世界场景与角色互动、SH01–SH06 实测、缺图回退）、`smoke_v22.mjs` **60/60**（ChaseMaze 全交互 + 旧 v2 迁移回归）、`smoke_v21.mjs` **73/73**、`review_v20.mjs` **48/48**。

### 家庭素材：V2.3.2 推荐用「家庭角色工作室」

1. 打开线上站点或本地构建 → 顶部「👨‍👧 家长」→ 回答乘法小问题 → 「💾 语音缓存与数据管理」→ **家庭角色工作室**。
2. 选世界与角色 → 点「选图片」从相册/拍照导入；浏览器内自动缩放到 512px 以内，存进本机 IndexedDB（`math_adventure_island_family_v1`），**不上传、不写 `public/`、不进 GitHub Pages 构建**。
3. 可分别设置头像（兜底）/ 待机 / 开心 / 惊讶 / 思考 / 庆祝；缺失状态自动按 portrait → idle → 原创 SVG 回退。
4. 换设备或重装：先「⬇️ 导出家庭角色包」，在新设备同一位置「⬆️ 导入家庭角色包」即可迁移；离线时素材仍在 IndexedDB，可离线游玩。
5. 猫鼠迷宫 `TJ02 / TJ05` 的 Tom / Jerry 与故事页共用同一套素材，替换后立即生效。

> 说明：网页无法自动读取手机相册或本地文件，必须由家长在文件选择器里主动选择；这是浏览器安全边界。旧版 `public/family-assets/` 本地钩子仅作为历史兼容保留（默认关闭，目录不入库），V2.3.2 起不再需要手工设置 `localStorage`。

---

## 🔧 历史版本：V2.2.0 六大世界主题版

- 新增第 6 模块 `shanhai`、`schemaVersion = 3`、旧 v2（5 模块）备份自动补齐 `shanhai`、700×560 六岛错落海图。
- 新增通用引擎 `ChaseMazeEngine.tsx`（纸箱/诱饵/动态视线/3 级提示/BFS/多解重玩）与 `TJ01–TJ06` 6 课 24 题、84 条英文语音。
- V2.2.0 的不足（万国山海经 0 课、前四岛只有 Emoji/文案）已在 **V2.2.1-Family** 中补全；历史验收见 `docs/V2.2_REVIEW_REPORT.md`。

## 🔧 历史版本：V2.1.1 极简精修

1. 七巧板浮空积木视觉中心对齐槽位（`translate(-50%, -100%) translateY(-16px) rotate(-2deg)`，命中优先 `clientY - 52` 后回退指针原坐标）。
2. 连续答错第 4 / 5 次语音轮换改为 `['keep_going', 'look_carefully', 'try_again']`。
3. 拖拽苹果时 `.drag-tip` 移到 `.buckets-grid` 下方，篮子 `top` 差值保持 0。
4. `AUDIO_CACHE_NAME` 保持不变。

## ✨ 历史版本：V2.1 体验升级

- Pointer Events 跟手拖拽与点击双模；3 级渐进提示；27 条英文短句库 + 0.85× 慢速重听；iPad 横屏一屏布局；家长面板观察小结。
- 详细历史见 `docs/V2.1_REVIEW_REPORT.md` 与 `docs/V2.1.1_REVIEW_REPORT.md`。

---

## 📚 完整课程规模

- **72 节正式课（259 道递进任务，全部含迁移题与反思题）**
  - **第一阶段 · 思维启蒙（第 1–4 周，24 课）**：`D01–D05`、`P01–P05`、`L01–L05`、`S01–S04`、`X01`、`W01–W04`
  - **第二阶段 · 思维进阶（第 5–8 周，24 课）**：`D06–D10`、`P06–P10`、`L06–L10`、`S05–S08`、`X02`、`W05–W08`
  - **第三阶段 · 跃升与毕业（第 9–12 周，24 课）**：`D11–D12`、`P11–P12`、`L11–L12`、`S09–S10`、`W09–W10`、`X03–X04`、`TJ01–TJ06`、`SH01–SH06`
- **成长世界（V2.3.2 保留）**：数字王国下 8 区域 × 6 关 = 48 节 / 240 任务（`NG01–NG48`）
- **世界神话探索（V2.3.2 新增，独立成图）**：希腊 `GR01–GR02`、北欧 `NR01–NR02`、埃及 `EG01–EG02`、日本 `JP01–JP02`、世界传说海域 `WS01–WS02` = 10 节 / 30 任务
- **12 项开放式思考实验室**：`LAB01–LAB12`
- **六大主题岛屿**：
  - 数字王国 `number`（小粉猪家庭数字王国）
  - 规律森林 `pattern`（节奏精灵音乐森林）
  - 逻辑城堡 `logic`（救援小队逻辑城堡）
  - 空间迷宫 `space`（奇妙道具空间迷宫）
  - 智慧生活岛 `life`（猫和老鼠欢乐世界，16 课）
  - 万国山海经 `shanhai`（世界奇兽图鉴，6 课 + 神话探索 10 课）
- **972 条英文神经语音 MP3**：`public/audio/en/*.mp3`（音色 `en-US-AnaNeural`，27 条公共短句 + 72 课故事/反思 + 259 题×3 + 12 实验室×2；成长世界与神话探索不新增 MP3，使用中文读题 + 既有 shared 英文鼓励句）。

---

## 🛠 技术栈与架构

- **前端**：React 18 + TypeScript 5.6（strict）+ Vite 5 + 原生 CSS
- **PWA**：手写 `public/sw.js`（不引入 Workbox），两个缓存桶：
  - 壳缓存 `math-adventure-island-v2.3.5-<buildHash>`：仅预缓存核心资源（0 条 audio）
  - 音频桶 `math-adventure-island-audio-v1`：按需缓存 972 条英文 MP3，应用壳升级时自动保留
  - 版本更新采用「发现新版本 → 用户点击『立即更新』→ 跳过等待并刷新」流程，不打断答题
- **数据与引擎解耦**：课程数据全部位于 `src/data/lessons/*.json`，`TaskRunner` 统一调度 6 大引擎（`ChoiceEngine` / `QuantityEngine` / `SortOrderEngine` / `ShapePuzzleEngine` / `GridPathEngine` / `ChaseMazeEngine`）与 `ThinkingLabEngine`
- **六世界角色系统**：`src/data/familyWorlds.ts` + `FamilyCharacter.tsx` + `WorldStage.tsx`
- **自适应**：`src/utils/adaptive.ts`（L1–L4 自适应与「具象巩固模式」）+ `adaptiveState.ts`（历史回放与双线合并）
- **语音**：`src/utils/speech.ts`（本地 MP3 英文语音 + 字幕 + 可选 `playbackRate`；中文仅用于家长按需展开的「🀄 中文帮助」）
- **存储**：`src/utils/storage.ts`（`localStorage`，schemaVersion 4，支持 JSON 导出/导入与旧版 v2/v3 自动迁移）

---

## 📁 仓库目录结构

```text
.
├── .github/workflows/deploy.yml   # GitHub Actions：校验 → 构建 → 部署 GitHub Pages
├── docs/                          # 课程 JSON 指南、部署与平板指南、评审与测试报告
├── public/
│   ├── audio/en/                  # 972 条英文神经语音 MP3（全部入库，离线可用）
│   ├── icons/                     # PWA 图标
│   ├── manifest.webmanifest
│   └── sw.js                      # Service Worker 源码（构建时注入缓存名与预缓存清单）
├── scripts/
│   ├── validate_curriculum.py     # 67 项题库 / 槽位引用 / 角色系统 / 逻辑穷举 / BFS / 语音 / 版权 / 源码校验
│   ├── run_validate.mjs           # 跨平台校验入口（Windows→python，Linux→python3）
│   ├── test_v235_unit.mjs         # V2.3.5 纯函数回归（19 项：迁移 / 双线回放 / 神话巩固 / 槽位完整性 / 合并防虚增星）
│   ├── generate_voice_en.py       # 重新生成 972 条英文 MP3（仅补缺失）
│   └── finalize_single.mjs        # 单文件预览版收尾脚本（当前暂停使用，不再生成 HTML 交付）
├── src/
│   ├── components/
│   │   ├── common/                # FamilyCharacter / WorldStage / Header / MascotSpeech / VoiceCaption…
│   │   ├── engines/               # TaskRunner、6 大引擎、ThinkingLabEngine
│   │   ├── home/                  # IslandMap / LessonListModal（接入 WorldStage）
│   │   └── parent/ParentPanel.tsx # 家长面板（含 V2.1 观察小结）
│   ├── data/                      # modules.json、familyWorlds.ts、lessons/*.json、voice/enVoice.json
│   ├── styles/global.css
│   ├── types/curriculum.ts
│   └── utils/                     # speech / voiceScript / audioCache / storage / adaptive / pwaUpdate…
├── index.html
├── package.json / package-lock.json
├── tsconfig.json / tsconfig.node.json
├── vite.config.ts / vite.config.single.ts
└── README.md
```

> `node_modules/`、`dist/`、`dist-single/`、`*.zip`、根目录其它 `*.html`（保留 `index.html`）、`.env*`、`public/custom-skins/`、`public/family-assets/` 已在 `.gitignore` 中忽略，**编译产物与本地家庭素材不入库**，由 GitHub Actions 自动构建部署。

---

## 🚀 本地开发与构建

环境要求：Node.js 20+、Python 3（仅运行校验脚本时需要）。

```bash
# 安装依赖（严格按 package-lock.json）
npm ci

# 67 项题库/角色/逻辑/Chase-Maze BFS/语音/版权/源码校验（严格模式，0 error / 0 warning）
npm run validate:strict

# 开发调试（不注册 Service Worker）
npm run dev

# 生产构建 → dist/（PWA 壳缓存名自动注入 math-adventure-island-v2.3.5-<hash>）
npm run build

# 单文件 HTML 预览已暂停维护；网页版请使用 GitHub Pages / npm run dev
# 本地预览生产构建（http://localhost:4173）
npm run preview
```

如需重新生成英文语音（可选，仓库已包含全部 972 条 MP3）：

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
git tag v2.3.5
git push origin v2.3.5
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
| [`docs/V2.3.5_REVIEW_REPORT.md`](docs/V2.3.5_REVIEW_REPORT.md) | V2.3.5 全量白盒走读评审与整改报告（67 项校验 + 108 项本地自动化测试） |
| [`docs/V2.3.5_RESOURCE_MANIFEST.md`](docs/V2.3.5_RESOURCE_MANIFEST.md) | V2.3.5 资源清单（130 课、972 条 MP3、角色、交付包与测试资源） |
| [`docs/V2.3.4_REVIEW_REPORT.md`](docs/V2.3.4_REVIEW_REPORT.md) | V2.3.4 代码评审整改报告（三处成长进度、双线回放、支架、山海经布局与 100 项自动化） |
| [`docs/V2.3.4_RESOURCE_MANIFEST.md`](docs/V2.3.4_RESOURCE_MANIFEST.md) | V2.3.4 资源清单（课程、972 条 MP3、角色、交付包与测试资源） |
| [`docs/V2.3.1_REVIEW_REPORT.md`](docs/V2.3.1_REVIEW_REPORT.md) | V2.3.1 精修版验收与测试报告（2 个 P0 教学穿帮 Bug + 5 处工程细节） |
| [`docs/V2.3.0_REVIEW_REPORT.md`](docs/V2.3.0_REVIEW_REPORT.md) | V2.3.0 数字王国扩建版验收与测试报告（已实现 / 已测通过 / 失败 / 未测） |
| [`docs/V2.3.0_RESOURCE_MANIFEST.md`](docs/V2.3.0_RESOURCE_MANIFEST.md) | V2.3.0 课程与资源清单（8 区域、48 关逐关明细、引擎统计、语音与交付物） |
| [`docs/V2.2.7_REVIEW_REPORT.md`](docs/V2.2.7_REVIEW_REPORT.md) | V2.2.7 精修收口版验收报告（LAB02/果汁盒、SW clone 兜底、回顶/轻喜报、持久化清理、海图纯 SVG） |
| [`docs/V2.2.6_REVIEW_REPORT.md`](docs/V2.2.6_REVIEW_REPORT.md) | V2.2.6 Emoji 方框全局治理版验收报告（原创 SVG 兜底、9 个代表性页面线上复测） |
| [`docs/V2.2.5_REVIEW_REPORT.md`](docs/V2.2.5_REVIEW_REPORT.md) | V2.2.5 弹窗角色图标修复版验收报告（六岛弹窗统一原创角色 SVG） |
| [`docs/V2.2.3_REVIEW_REPORT.md`](docs/V2.2.3_REVIEW_REPORT.md) | V2.2.3 精简收口版验收报告（内置浏览器引导、Safari Range 206、笔记去重、回声回写与线上复测） |
| [`docs/V2.2.2_REVIEW_REPORT.md`](docs/V2.2.2_REVIEW_REPORT.md) | V2.2.2 稳定性与并发修复版验收报告（历史存档） |
| [`docs/V2.2.1_FAMILY_REVIEW_REPORT.md`](docs/V2.2.1_FAMILY_REVIEW_REPORT.md) | V2.2.1-Family 六世界角色系统、SH01–SH06 与实测验收报告（历史存档） |
| [`docs/V2.2_REVIEW_REPORT.md`](docs/V2.2_REVIEW_REPORT.md) | V2.2-Family 六大世界主题版评审与验收报告（历史存档） |
| [`docs/V2.1.1_REVIEW_REPORT.md`](docs/V2.1.1_REVIEW_REPORT.md) | V2.1.1 极简精修评审与回归测试报告 |
| [`docs/V2.1_REVIEW_REPORT.md`](docs/V2.1_REVIEW_REPORT.md) | V2.1 体验升级评审与自动化测试报告 |
| [`docs/V2.0_REVIEW_REPORT.md`](docs/V2.0_REVIEW_REPORT.md) | V2.0 完整终版评审报告（历史存档） |
| [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) | V2.0 开发与测试报告（历史存档） |