# 题库 JSON 配置与扩展指南（V2.2.1-Family）

本项目将**课程数据**与**交互游戏引擎**完全分离。所有课程均存放在 `src/data/lessons/` 下的 JSON 文件中，新增课程或题目时**无需重写任何游戏组件**。

## 1. 文件分布（V2.2.1 全量：72 节正式课 + 12 项思考实验室）

- `src/data/modules.json`：六大主题岛屿元信息（配色、吉祥物、标语）；`src/data/familyWorlds.ts`：六世界角色资源、互动台词与本地家庭素材钩子
- `src/data/lessons/week1_number.json`：第一阶段《数字王国》（D01–D05）
- `src/data/lessons/week2_pattern.json`：第一阶段《规律森林》（P01–P05）
- `src/data/lessons/week3_logic.json`：第一阶段《逻辑城堡》（L01–L05）
- `src/data/lessons/week4_space_mix.json`：第一阶段《空间迷宫与综合挑战》（S01–S04、X01）
- `src/data/lessons/life_and_lab.json`：《智慧生活岛》第一阶段（W01–W04）与《思考实验室》（LAB01–LAB06）
- `src/data/lessons/stage2_number.json` / `stage2_pattern.json` / `stage2_logic.json` / `stage2_space_life.json`：第二阶段课程（D06–D10、P06–P10、L06–L10、S05–S08、W05–W08、X02）
- `src/data/lessons/stage3_advanced.json`：第三阶段跃升与毕业课程（D11–D12、P11–P12、L11–L12、S09–S10、W09–W10、X03–X04）与 LAB07–LAB12
- `src/data/lessons/tj_world.json`：智慧生活岛猫和老鼠欢乐世界 `TJ01–TJ06`（`stage: 3, week: 12, order: 1–6`）
- `src/data/lessons/shanhai_world.json`：万国山海经 `SH01–SH06`（`moduleId: shanhai, stage: 3, week: 12, order: 7–12`）
- `src/data/voice/enVoice.json`：972 条英文语音台词（27 条 shared 公共短句 + 72 课故事/反思/任务 + 12 项实验室），对应 `public/audio/en/*.mp3`

> V2.1 起每个任务都必须包含 `hint`（第 2 次答错自动展示）与 `concreteTip`（第 3 次及以上答错展开「🧱 具象操作小帮手」）；缺失会被 `npm run validate:strict` 拦截。

## 2. 单节课程标准结构

每节课程必须包含完整的教学要素（**V1.2 起 `reflectionPrompt` 为必填项**，缺失会被 `npm run validate` 拦截）：

```json
{
  "id": "D06",
  "code": "D06",
  "moduleId": "number",
  "week": 5,
  "order": 1,
  "title": "课程标题",
  "subtitle": "核心能力副标题",
  "story": "面向6岁孩子的趣味故事开场",
  "mascot": "🐻",
  "learningGoal": "家长与老师可见的清晰教学目标",
  "reflectionPrompt": "通关后问孩子的一句话，引导他用自己的话讲出思路（如：你是怎么发现……的？）",
  "estimatedMinutes": 10,
  "recommendedLevel": 2,
  "rewardDecoration": { "id": "deco_custom", "name": "奖励装饰名", "emoji": "🌟" },
  "tasks": [ "...3至5个递进任务，且至少包含1个 isTransfer: true 迁移题..." ]
}
```

要点：

- `reflectionPrompt` 会显示在课程最后的「💬 说说你是怎么想的！」环节，面向孩子口述表达，不设标准答案。
- 迁移题（`isTransfer: true`）用于三态迁移判定：1–2 次内且未用提示完成记 `passed`；否则 `needs-practice`；整课没有迁移题记 `not-tested`（不会默认通过）。
- 多解选择题（`validAnswers` 多于 1 项）必须同时提供 `allowAnyValidNote`，否则校验失败。
- 视觉线索中展示的候选对象（`shapes-gallery` 的图形数、`animal-line` 的动物数、题干列出的候选）不得多于 `options` 数量。

## 3. 通用引擎 `engine` 类型说明

| `engine` 值 | 对应交互组件 | 支持的模式 (`mode`) | 适用场景 |
| :--- | :--- | :--- | :--- |
| `choice` | `ChoiceEngine` | 单解或多解 (`validAnswers: string[]`)；2/4 选项自动 2×2 大按钮布局 | 观察比较、逻辑推理、天平/钟面/数轴理解 |
| `quantity` | `QuantityEngine` | `distribute-exact`、`decompose-discover`、`adjust-count` | 分苹果、探索多种拆分、加减操作 |
| `sort-order` | `SortOrderEngine` | `order-all`、`fill-blanks`、`fix-one`、`create-pattern`、`matrix-fill`（`sudokuCheck: true` 行列不重复） | 排序排队、数轴/规律填空、修错、孩子出题系统猜、3×3/4×4 方阵 |
| `shape-puzzle` | `ShapePuzzleEngine` | `compose`、`mirror-symmetry` | 几何拼图、轴对称镜像点阵涂色 |
| `grid-path` | `GridPathEngine` | 自由路径 / 最短路 (`requireShortest`) / 多条最短路 (`requireDistinctPaths`) / `mustCollect` 收集点 | 上下左右、障碍迷宫、路径优化 |
| `chase-maze` | `ChaseMazeEngine` | 纸箱 `box` / 香奶酪 `bait` 道具、动态视线、奶酪收集与老鼠洞 | 猫鼠追逐迷宫（Python BFS 校验至少一条可行解） |

## 4. 新增题目后的强制校验与发布

每次修改或新增 JSON 题库后，运行：

```bash
npm run validate
# 或
python3 scripts/validate_curriculum.py
```

脚本会自动检查：是否缺少故事 / 学习目标 / `reflectionPrompt` / 迁移题；是否误用打击性措辞；选项与视觉线索是否完整；多解题是否带说明；`fix-one` 替换后是否真正恢复周期规律；网格是否存在无解死图或起点/终点/障碍冲突；拆分数量是否守恒；以及 PWA 预缓存配置与关键源码不变量。

新增或修改课程后若准备发布，执行一次完整发布构建：

```bash
npm run build:release   # = validate + build(dist/) + build:single(单文件预览版)
```

## 5. 学习记录数据结构（schemaVersion 3）

学习记录保存在浏览器 `localStorage`（键名 `math_adventure_island_v1`），并支持 JSON 导出/导入：

- `schemaVersion: 3`，导入时兼容 V1.1 旧版（`schemaVersion: 1`）与 V2 旧版（仅 5 模块）：旧 v2 备份缺失 `shanhai` 时自动补齐默认空状态，不拒绝导入；
- 新课程 `TJ01–TJ06`（`life`）与 `SH01–SH06`（`shanhai`）共享同一份星星、装饰收藏馆、历史记录与自适应进度；
- 每条课程历史新增 `transferStatus`（`passed` / `needs-practice` / `not-tested`）、`expressionLevel`（`explained` / `demonstrated` / `guided` / `skipped`，未填写时不记录为 `explained`）、`expressionNote`；
- 导入采用严格校验：非法日期、缺失 `taskRecords`、越界等级、畸形结构等会被整体拒绝并给出中文原因，不会破坏现有记录；
- 思考实验室同一挑战只在首次保存笔记时奖励 +2 星，重进或刷新后不重复发星。
