/**
 * PWA 版本更新管理：
 * - 仅在生产构建的 http(s) 环境注册 Service Worker（开发模式不注册，避免缓存源码影响热更新）
 * - 新版本安装完成后进入 waiting 状态，通知页面展示“发现新版本，点这里更新”
 * - 只有用户点击更新后才发送 SKIP_WAITING 并刷新页面；学习记录保存在 localStorage，不受缓存更新影响
 */

type UpdateListener = () => void;

class PwaUpdater {
  private waitingWorker: ServiceWorker | null = null;
  private listeners = new Set<UpdateListener>();
  private started = false;
  private reloading = false;

  public init(): void {
    if (this.started) return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (!import.meta.env.PROD) return;
    if (!/^https?:$/.test(window.location.protocol)) return;
    this.started = true;

    const startRegister = () => {
      void this.register();
    };
    if (document.readyState === 'complete') {
      startRegister();
    } else {
      window.addEventListener('load', startRegister, { once: true });
    }

    // 应用从后台回到前台时检查一次更新（iPad 添加到主屏幕后重新打开也能及时收到新版本）
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      navigator.serviceWorker
        .getRegistration()
        .then((registration) => registration?.update().catch(() => {}))
        .catch(() => {});
    });
  }

  private async register(): Promise<void> {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js');
      if (registration.waiting) {
        this.setWaiting(registration.waiting);
      }
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          // 已有旧版本在控制页面，且新版本已安装完成 → 进入等待更新状态
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            this.setWaiting(installing);
          }
        });
      });
    } catch {
      // 单文件版（file://）或非 HTTPS 场景下注册失败时安静降级
    }
  }

  private setWaiting(worker: ServiceWorker): void {
    if (this.waitingWorker === worker) return;
    this.waitingWorker = worker;
    this.listeners.forEach((listener) => listener());
  }

  public applyUpdate(): void {
    const worker = this.waitingWorker;
    if (!worker || this.reloading) return;
    this.reloading = true;
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        window.location.reload();
      },
      { once: true }
    );
    worker.postMessage({ type: 'SKIP_WAITING' });
    // 兜底：若个别浏览器未触发 controllerchange，1.8 秒后也刷新一次
    window.setTimeout(() => {
      window.location.reload();
    }, 1800);
  }

  public subscribe = (listener: UpdateListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): boolean => Boolean(this.waitingWorker);
}

export const pwaUpdater = new PwaUpdater();
