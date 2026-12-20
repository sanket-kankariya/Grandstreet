class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playDiceRoll() {
    this.tone(240, 0.06, 'triangle', 0.08, 0);
    this.tone(320, 0.06, 'triangle', 0.08, 0.07);
    this.tone(280, 0.07, 'triangle', 0.08, 0.14);
    this.tone(380, 0.09, 'triangle', 0.09, 0.21);
  }

  playBuy() {
    this.tone(523.25, 0.1, 'sine', 0.09, 0);
    this.tone(659.25, 0.14, 'sine', 0.09, 0.07);
  }

  playCash() {
    this.tone(784, 0.08, 'sine', 0.07, 0);
    this.tone(1046.5, 0.14, 'sine', 0.08, 0.06);
  }

  playAlert() {
    this.tone(310, 0.14, 'sawtooth', 0.04, 0);
    this.tone(240, 0.18, 'sawtooth', 0.04, 0.1);
  }

  playCard() {
    this.tone(440, 0.09, 'triangle', 0.07, 0);
    this.tone(587.33, 0.12, 'triangle', 0.08, 0.07);
  }

  playTurnStart() {
    this.tone(620, 0.1, 'sine', 0.06, 0);
  }

  playStep() {
    this.tone(420, 0.045, 'sine', 0.045, 0);
  }
}

export const sound = new SoundEngine();
