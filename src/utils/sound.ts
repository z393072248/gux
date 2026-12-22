class GentleSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, startDelay = 0, type: OscillatorType = 'sine', gainVal = 0.08) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + startDelay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTap() {
    this.playTone(520, 0.08, 0, 'sine', 0.05);
  }

  playPop() {
    this.playTone(440, 0.07, 0, 'triangle', 0.06);
    this.playTone(620, 0.09, 0.04, 'triangle', 0.05);
  }

  playGentleNudge() {
    // Soft warm wooden marimba-like double note, never harsh buzzer
    this.playTone(330, 0.14, 0, 'sine', 0.05);
    this.playTone(294, 0.16, 0.11, 'sine', 0.04);
  }

  playSuccess() {
    this.playTone(523.25, 0.14, 0, 'triangle', 0.07);
    this.playTone(659.25, 0.14, 0.1, 'triangle', 0.07);
    this.playTone(783.99, 0.24, 0.2, 'triangle', 0.08);
  }

  playCelebration() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, idx * 0.1, 'triangle', 0.07);
    });
  }
}

export const soundEngine = new GentleSoundEngine();
