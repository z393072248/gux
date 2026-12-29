本目录用于存放全量英文神经语音 MP3（共 972 条，覆盖 72 节正式课 + 12 项思考实验室 + 27 句公共短句）。

主讲人：小甜豆 Ana（en-US-AnaNeural）。

重要：代码包与完整语音包是两种交付物（V2.4.3 起校验入口统一为 scripts/validate_all.mjs）
- 源码包（math-adventure-island-v2.4.3-code.zip，*.zip 不含 MP3）：`npm run validate` 自动识别为 source 模式，
  缺 MP3 的检查记为 SKIP（不再报 warning / error），只能证明代码与课程结构通过；**不能**声称「完整语音交付已通过」，`npm run validate:full` / `validate:strict` 会按设计失败。
- 唯一离线包（math-adventure-island-v2.4.3-offline.zip）的 app/audio 含数学 972 条 + 英语岛 310 条 MP3：在带完整资源的仓库里 `npm run validate`（自动识别 full 模式）与 `npm run validate:strict` 应全部检查项全绿。
- 旧的 `scripts/run_validate.mjs` / `validate_v242.mjs` 已退役；正式发布只用 `npm run validate`、`npm run validate:source`、`npm run validate:full`、`npm run validate:english`。
- 如需自行生成：`pip install edge-tts` 后运行 `python3 scripts/generate_voice_en.py`（默认只补齐缺失文件，`--force` 全部重生成）。

生成完成后：
- PWA 模式下，音频已拆分为独立持久化缓存桶（math-adventure-island-audio-v1），不会阻塞首次安装，可在「家长面板 → 语音缓存与数据管理」中一键离线缓存全部音频；
- 单文件 HTML 预览版已暂停维护，不再随源码构建生成；需要网页版请直接使用 GitHub Pages / `npm run dev`；
- 缺少音频时应用不会崩溃，会静默降级并在手动点“听题目”时给出清晰提示。
- V2.3 成长世界 48 课与 V2.3.3 世界神话 10 课不新增逐题 MP3，使用中文读题 + 既有 shared 英文鼓励句。