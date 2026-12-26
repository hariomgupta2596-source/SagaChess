/**
 * Procedural Web Audio synthesizer for crisp wooden chess sounds.
 * Zero external audio files required, zero network latency.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.7;

  configure(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled || this.volume <= 0.01) return null;
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private woodTap(freq: number, dur: number, gainPeak: number, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(48, freq * 0.34), now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.volume, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Subtle crisp transient noise burst for wooden attack
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * 0.018));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq * 2.1;
    filter.Q.value = 1.4;

    const ngain = ctx.createGain();
    ngain.gain.value = gainPeak * 0.45 * this.volume;

    noise.connect(filter);
    filter.connect(ngain);
    ngain.connect(ctx.destination);
    noise.start(now);
  }

  playMove() {
    this.woodTap(240, 0.085, 0.24);
  }

  playCapture() {
    this.woodTap(195, 0.11, 0.32);
    this.woodTap(420, 0.05, 0.14, 0.012);
  }

  playCastle() {
    this.woodTap(230, 0.08, 0.22, 0);
    this.woodTap(285, 0.085, 0.22, 0.085);
  }

  playCheck() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.woodTap(250, 0.08, 0.22);
    const now = ctx.currentTime + 0.02;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.18);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16 * this.volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playGameEnd(result: 'win' | 'loss' | 'draw') {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const freqs =
      result === 'win'
        ? [392, 493.88, 587.33, 783.99]
        : result === 'draw'
          ? [392, 392, 440]
          : [349.23, 311.13, 261.63];
    freqs.forEach((f, idx) => {
      const now = ctx.currentTime + idx * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14 * this.volume, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  playSelect() {
    this.woodTap(520, 0.032, 0.08);
  }

  playLowTime() {
    this.woodTap(760, 0.045, 0.09);
  }
}

export const soundEngine = new SoundEngine();
