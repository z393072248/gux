English Adventure Island · Audio

V2.4.1 12 关完整英语岛：301 条英文 MP3（common 11 条 + level-01 19 条 + phrases 271 条）。

声音策略
- 全岛统一使用一个小甜豆 Ana 声线（en-US-AnaNeural），不是四个角色各生成一套声音。
- 由 scripts/generate_english_audio.py 读取 src/data/englishIsland/audioManifest.json 生成。
- 12 关共用同一句英文时只保留一条音频，避免重复体积。
- 只写入本目录，不触碰 public/audio/en/ 的数学岛 972 条 MP3。

联网与缓存
- 默认联网按需播放，不强制把整座英语岛下载到设备。
- 页面中的“Download this level”是可选操作，只缓存当前关卡的音频到独立 Cache：
  math-adventure-island-english-audio-v1
- 不写入数学岛音频缓存 math-adventure-island-audio-v1。
- 未下载时断网会播放失败，但游戏画面、重播按钮和后续操作不会崩溃。

许可说明
- 当前仅用于家庭内部原型试听。
- 在公开分发或商业使用前，需要确认所选语音服务/声音的许可条款；本仓库不把“能生成 MP3”等同于“已获得公开商用授权”。