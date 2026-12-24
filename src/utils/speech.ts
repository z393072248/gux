/**
 * 语音引擎（V2.1 全量 English Voice Mode）：
 * - 英文语音（全部 60 课 + 12 项思考实验室）：播放随应用部署的本地神经语音 MP3
 *   （public/audio/en/，主讲人：小甜豆 Ana · en-US-AnaNeural），并提供当前英文台词字幕。
 *   正式英文语音不使用系统 speechSynthesis，也不依赖网络；孩子通过游戏画面与英文声音建立自然链接。
 * - 中文语音：仅保留在家长按需展开的「🀄 中文帮助」按钮中使用（Web Speech API zh-CN）。
 */

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ')
    .replace(/→/g, ' 到 ')
    .replace(/×/g, ' 乘 ')
    .replace(/\s+/g, ' ')
    .trim();
}

class SpeechEngine {
  public enabled = true;
  private currentAudio: HTMLAudioElement | null = null;
  private currentCaption: string | null = null;
  private englishPlaying = false;
  private listeners = new Set<() => void>();

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }

  private clearEnglishState(): void {
    const changed = this.englishPlaying || this.currentCaption !== null;
    this.englishPlaying = false;
    this.currentCaption = null;
    if (changed) this.emit();
  }

  stop(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation errors on older WebKit
      }
    }
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {
        // Ignore audio reset errors
      }
      this.currentAudio = null;
    }
    this.clearEnglishState();
  }

  /**
   * 播放随应用部署的英文神经语音 MP3（English Voice Mode）。
   * 找不到音频或播放被拦截时安静降级（不退回系统英文 TTS），若传入 onError 可通知 UI。
   * V2.1: 新增可选 playbackRate（默认 1.0；0.85 用于「🐢 慢一点」慢速清晰重听，不改动 MP3 原文件）。
   */
  playEnglish(audioUrl: string, caption?: string, onError?: () => void, playbackRate = 1): boolean {
    if (!this.enabled || typeof window === 'undefined') return false;
    this.stop();
    try {
      const audio = new Audio(audioUrl);
      this.currentAudio = audio;
      this.currentCaption = caption || null;
      this.englishPlaying = true;
      this.emit();

      const rate = Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1;
      try {
        audio.defaultPlaybackRate = rate;
        audio.playbackRate = rate;
        // 保持音调自然（Safari / 旧版 WebKit 使用 webkitPreservesPitch）
        const adjustable = audio as HTMLAudioElement & {
          mozPreservesPitch?: boolean;
          webkitPreservesPitch?: boolean;
        };
        audio.preservesPitch = true;
        adjustable.webkitPreservesPitch = true;
        adjustable.mozPreservesPitch = true;
      } catch {
        // Ignore playbackRate errors on very old engines
      }

      let handledError = false;
      const finish = () => {
        if (this.currentAudio !== audio) return;
        this.currentAudio = null;
        this.clearEnglishState();
      };
      const fail = () => {
        if (this.currentAudio !== audio) return;
        this.currentAudio = null;
        this.clearEnglishState();
        if (!handledError) {
          handledError = true;
          onError?.();
        }
      };

      audio.onended = finish;
      audio.onerror = fail;
      audio.play().catch(fail);
      return true;
    } catch {
      this.clearEnglishState();
      onError?.();
      return false;
    }
  }

  /**
   * 中文朗读入口。
   * V2.3.1：新增可选语速 rate（默认 0.92），「🐢 慢一点」用 0.72 慢速读中文题干；
   * rate 同时作用于中文语音与「有音频但播放失败」时的降级朗读。
   */
  speak(text: string, audioKey?: string, rate = 0.92): boolean {
    if (!this.enabled || typeof window === 'undefined') return false;
    this.stop();

    const cleaned = cleanTextForSpeech(text);
    if (!cleaned) return false;

    if (audioKey) {
      const audio = new Audio(`./audio/${audioKey}.mp3`);
      let fellBack = false;
      const fallbackToWebSpeech = () => {
        if (fellBack) return;
        fellBack = true;
        if (this.currentAudio === audio) this.currentAudio = null;
        this.speakWithWebSpeech(cleaned, rate);
      };
      audio.onerror = fallbackToWebSpeech;
      this.currentAudio = audio;
      audio.play().catch(fallbackToWebSpeech);
      return true;
    }

    return this.speakWithWebSpeech(cleaned, rate);
  }

  private speakWithWebSpeech(cleanedText: string, rate = 0.92): boolean {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cleanedText);
      utter.lang = 'zh-CN';
      utter.rate = Number.isFinite(rate) && rate > 0 ? rate : 0.92;
      utter.pitch = 1.05;

      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const zhVoice =
        voices.find((v) => v.lang.toLowerCase() === 'zh-cn' && v.localService) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('zh-cn')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
      if (zhVoice) {
        utter.voice = zhVoice;
      }

      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getCaptionSnapshot = (): string =>
    this.englishPlaying ? this.currentCaption || '' : '';

  /** 当前是否有英文语音正在播放（用于避免操作提示音打断题干朗读） */
  public isEnglishPlaying = (): boolean => this.englishPlaying;
}

export const speechEngine = new SpeechEngine();
