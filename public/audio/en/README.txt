本目录用于存放 V2.0 全量英文神经语音 MP3（共 804 条，覆盖 60 节正式课 + 12 项思考实验室 + 27 句公共短句）。

主讲人：小甜豆 Ana（en-US-AnaNeural）。

由于本代码交付包不含二进制 MP3，请本地执行以下两步一键生成全部离线音频：
1. pip install edge-tts
2. python3 scripts/generate_voice_en.py

生成完成后：
- PWA 模式下，音频已拆分为独立持久化缓存桶（math-adventure-island-audio-v1），不会阻塞首次安装，可在「家长面板 → 语音缓存与数据管理」中一键离线缓存全部音频；
- 单文件预览版（npm run build:single）会自动把生成的 audio/ 目录同步到 math-adventure-island-v2.0.html 同级目录；
- 缺少音频时应用不会崩溃，会静默降级并在手动点“听题目”时给出清晰提示。
