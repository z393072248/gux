import {
  ENGLISH_AUDIO_BY_ID,
  ENGLISH_AUDIO_ENTRIES
} from '../../data/englishIsland';
import { EnglishAudioEntry } from '../../types/englishIsland';

export const ENGLISH_AUDIO_CACHE_NAME = 'math-adventure-island-english-audio-v1';

type PlayOptions = {
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
};

type AudioStateListener = () => void;

/**
 * 英语岛独立音频管理器。
 *
 * 设计边界：
 * - 不碰数学岛 972 条音频 manifest，也不碰 math-adventure-island-audio-v1；
 * - 默认联网流式播放，不强制把整座岛下载到本地；
 * - 可选“下载本关语音”由 englishCache 单独处理；
 * - 新语音会停止上一条，避免快速点击叠音；
 * - 播放失败只回调，不抛出未处理 Promise，不阻断游戏。
 */
class EnglishAudioManager {
  private currentAudio: HTMLAudioElement | null = null;
  private currentId: string | null = null;
  private finishCurrent: ((ok: boolean) => void) | null = null;
  private listeners = new Set<AudioStateListener>();
  private manifest = new Map(ENGLISH_AUDIO_ENTRIES.map((entry) => [entry.id, entry]));

  public getEntry(id: string): EnglishAudioEntry | undefined {
    return this.manifest.get(id);
  }

  public has(id: string): boolean {
    return this.manifest.has(id);
  }

  public getCurrentId(): string | null {
    return this.currentId;
  }

  public isPlaying(id?: string): boolean {
    return Boolean(this.currentAudio) && (!id || this.currentId === id);
  }

  public subscribe(listener: AudioStateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch {
        // UI listener 出错不能影响音频状态
      }
    });
  }

  private settleCurrent(ok: boolean): void {
    const finish = this.finishCurrent;
    this.finishCurrent = null;
    this.currentAudio = null;
    this.currentId = null;
    this.emit();
    finish?.(ok);
  }

  stop(): void {
    const audio = this.currentAudio;
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // 某些 Safari 旧版本在卸载时不允许重置 currentTime，忽略即可
    }
    this.settleCurrent(false);
  }

  /**
   * 播放一条英语音频。
   * resolve(true) 表示自然播完；resolve(false) 表示被停止、被拦截或加载失败。
   * 游戏只把 resolve 当作播放状态，不把它当作学习结果。
   */
  play(id: string, options: PlayOptions = {}): Promise<boolean> {
    const entry = this.manifest.get(id);
    if (!entry || typeof window === 'undefined') {
      options.onError?.();
      return Promise.resolve(false);
    }

    this.stop();

    return new Promise<boolean>((resolve) => {
      let settled = false;
      const audio = new Audio(entry.src);
      audio.preload = 'auto';
      audio.volume = 0.96;

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        audio.onended = null;
        audio.onerror = null;
        if (this.currentAudio === audio) {
          this.currentAudio = null;
          this.currentId = null;
          this.finishCurrent = null;
          this.emit();
        }
        if (ok) options.onEnd?.();
        resolve(ok);
      };

      this.currentAudio = audio;
      this.currentId = id;
      this.finishCurrent = finish;

      const rate = Number.isFinite(options.rate) && (options.rate as number) > 0
        ? (options.rate as number)
        : 1;
      try {
        audio.defaultPlaybackRate = rate;
        audio.playbackRate = rate;
        const adjustable = audio as HTMLAudioElement & {
          mozPreservesPitch?: boolean;
          webkitPreservesPitch?: boolean;
        };
        audio.preservesPitch = true;
        adjustable.webkitPreservesPitch = true;
        adjustable.mozPreservesPitch = true;
      } catch {
        // 旧浏览器忽略语速设置，不影响正常播放
      }

      audio.onended = () => finish(true);
      audio.onerror = () => {
        options.onError?.();
        finish(false);
      };

      options.onStart?.();
      this.emit();

      audio.play().catch(() => {
        options.onError?.();
        finish(false);
      });
    });
  }

  /**
   * 预取音频字节到浏览器 HTTP 缓存，不做 Cache API 持久缓存。
   * 只用于当前关卡的“提前热一下”，页面刷新后是否保留由浏览器决定。
   */
  warm(ids: string[]): void {
    if (typeof window === 'undefined') return;
    ids.forEach((id) => {
      const entry = this.manifest.get(id);
      if (!entry) return;
      try {
        const audio = new Audio();
        audio.preload = 'auto';
        audio.src = entry.src;
        audio.load();
      } catch {
        // 预取失败不影响按需播放
      }
    });
  }
}

export const englishAudioManager = new EnglishAudioManager();
export const ENGLISH_AUDIO_COUNT = ENGLISH_AUDIO_BY_ID.size;