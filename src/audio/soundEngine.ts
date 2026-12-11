/**
 * Minimalist Web Audio sound engine containing ONLY realistic paper page-turning audio.
 * Zero ambient drones, zero UI clicks, zero extra chimes.
 */

class PageTurnSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public isMuted() {
    return this.muted;
  }

  public setMuted(m: boolean) {
    this.muted = m;
  }

  /** Realistic tactile paper page-turn sound (crisp page lift + air swoosh + gentle settle) */
  public playPageTurn(pitchShift = 1) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.42;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Layered natural paper fiber rustle envelope
    let last = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Lift impulse (0..0.12), mid-air sweep (0.12..0.72), soft settle (0.72..1.0)
      const lift = t < 0.14 ? Math.sin((t / 0.14) * Math.PI) * 0.55 : 0;
      const sweep = Math.pow(Math.sin(t * Math.PI), 1.35) * 0.85;
      const settle = t > 0.72 ? Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.45 : 0;
      const white = Math.random() * 2 - 1;
      // Subtle high-pass / pinking blend for crisp paper grain
      const crisp = white - last * 0.35;
      last = white;
      data[i] = crisp * (lift + sweep + settle) * 0.36;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    // Bandpass 1: crisp paper edge friction
    const paperFilter = ctx.createBiquadFilter();
    paperFilter.type = 'bandpass';
    paperFilter.frequency.setValueAtTime(1350 * pitchShift, now);
    paperFilter.frequency.exponentialRampToValueAtTime(2900 * pitchShift, now + 0.16);
    paperFilter.frequency.exponentialRampToValueAtTime(850 * pitchShift, now + duration);
    paperFilter.Q.value = 1.25;

    // High-shelf air presence
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'highshelf';
    shelf.frequency.value = 2600;
    shelf.gain.value = 4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(paperFilter);
    paperFilter.connect(shelf);
    shelf.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }
}

export const soundEngine = new PageTurnSoundEngine();
