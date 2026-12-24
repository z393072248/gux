本目录用于存放全量英文神经语音 MP3（共 972 条，覆盖 72 节正式课 + 12 项思考实验室 + 27 句公共短句）。

主讲人：小甜豆 Ana（en-US-AnaNeural）。

重要：代码包与完整语音包是两种交付物
- 源码包（math-adventure-island-v2.3.3-code.zip，*.zip 不含 MP3）：运行 `npm run validate` 会通过（音频缺失仅作为 warning）；
  此时**不能**声称「完整语音交付已通过」，`npm run validate:strict` 会按设计失败。
- 完整语音包（math-adventure-island-v2.3.3-complete.zip，含本目录 972 条 MP3）：`npm run validate:strict` 应 65 项全绿。
- 如需自行生成：`pip install edge-tts` 后运行 `python3 scripts/generate_voice_en.py`（默认只补齐缺失文件，`--force` 全部重生成）。

生成完成后：
- PWA 模式下，音频已拆分为独立持久化缓存桶（math-adventure-island-audio-v1），不会阻塞首次安装，可在「家长面板 → 语音缓存与数据管理」中一键离线缓存全部音频；
- 单文件预览版（npm run build:single）会自动把生成的 audio/ 目录同步到 math-adventure-island-v2.3.3.html 同级目录（单文件 html 本身不含音频）；
- 缺少音频时应用不会崩溃，会静默降级并在手动点“听题目”时给出清晰提示。
- V2.3 成长世界 48 课与 V2.3.3 世界神话 10 课不新增逐题 MP3，使用中文读题 + 既有 shared 英文鼓励句。