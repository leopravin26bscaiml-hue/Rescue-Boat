/**
 * Procedural Web Audio API sound effects with mute toggle and graceful fallback.
 */
export class SoundManager {
  constructor() {
    this.muted = false;
    this.ctx = null;
  }

  _ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration = 0.14, type = "sine", gainVal = 0.12) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playRescue() {
    this.playTone(587.33, 0.12, "triangle", 0.14);
    setTimeout(() => this.playTone(880, 0.18, "triangle", 0.14), 80);
  }

  playCollision() {
    this.playTone(110, 0.22, "sawtooth", 0.16);
  }

  playVictory() {
    this.playTone(523.25, 0.14, "triangle", 0.14);
    setTimeout(() => this.playTone(659.25, 0.14, "triangle", 0.14), 100);
    setTimeout(() => this.playTone(783.99, 0.24, "triangle", 0.15), 200);
  }

  playGameOver() {
    this.playTone(220, 0.2, "sawtooth", 0.13);
    setTimeout(() => this.playTone(146.83, 0.3, "sawtooth", 0.13), 160);
  }
}
