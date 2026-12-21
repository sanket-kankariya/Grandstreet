const STORAGE_KEYS = {
  muted: 'grandstreet-muted',
  volume: 'grandstreet-volume',
  chatMuted: 'grandstreet-chat-muted',
};

function readBool(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = window.localStorage.getItem(key);
    if (val === 'true') return true;
    if (val === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function readVolume(): number {
  if (typeof window === 'undefined') return 1.0;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.volume);
    if (raw !== null) {
      const n = Number(raw);
      if (!Number.isNaN(n)) return Math.max(0, Math.min(1, n));
    }
  } catch {
    // ignore storage errors
  }
  return 1.0;
}

function writeStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

const GAIN_BOOST = 2.0;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterNode: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private _muted = readBool(STORAGE_KEYS.muted, false);
  private _volume = readVolume();
  private _chatMuted = readBool(STORAGE_KEYS.chatMuted, false);

  get muted(): boolean {
    return this._muted;
  }
  set muted(value: boolean) {
    this._muted = value;
    writeStorage(STORAGE_KEYS.muted, String(value));
  }

  get volume(): number {
    return this._volume;
  }
  set volume(value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    this._volume = clamped;
    writeStorage(STORAGE_KEYS.volume, String(clamped));
    if (clamped === 0) {
      this._muted = true;
      writeStorage(STORAGE_KEYS.muted, 'true');
    } else if (this._muted) {
      this._muted = false;
      writeStorage(STORAGE_KEYS.muted, 'false');
    }
  }

  get chatMuted(): boolean {
    return this._chatMuted;
  }
  set chatMuted(value: boolean) {
    this._chatMuted = value;
    writeStorage(STORAGE_KEYS.chatMuted, String(value));
  }

  private getCtx(isChat = false): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this._muted || this._volume <= 0) return null;
    if (isChat && this._chatMuted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-10, this.ctx.currentTime);
        comp.knee.setValueAtTime(12, this.ctx.currentTime);
        comp.ratio.setValueAtTime(4, this.ctx.currentTime);
        comp.attack.setValueAtTime(0.003, this.ctx.currentTime);
        comp.release.setValueAtTime(0.15, this.ctx.currentTime);
        comp.connect(this.ctx.destination);
        this.masterNode = comp;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    return this.masterNode ?? ctx.destination;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.5);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    endFreq?: number,
    isChat = false
  ) {
    const ctx = this.getCtx(isChat);
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    const peak = Math.max(0.001, volume * this._volume * GAIN_BOOST);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(
    duration: number,
    filterFreq: number,
    q = 2.0,
    volume = 0.08,
    delay = 0,
    filterType: BiquadFilterType = 'bandpass'
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);
    const gain = ctx.createGain();
    const peak = Math.max(0.001, volume * this._volume * GAIN_BOOST);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private chord(freqs: number[], duration: number, type: OscillatorType = 'sine', volume = 0.055, delay = 0) {
    freqs.forEach((f, idx) => {
      this.tone(f, duration, type, volume, delay + idx * 0.028);
    });
  }

  // ---- Dice & Movement ----
  playDiceRoll() {
    // Layered woody clacks timed to the 800ms 3D tumble + landing bounce
    const taps = [0, 0.075, 0.16, 0.26, 0.37, 0.51, 0.67, 0.77];
    taps.forEach((d, i) => {
      const pitch = 950 + Math.random() * 550 - i * 45;
      const vol = i >= 6 ? 0.11 : 0.085 + (i % 2) * 0.02;
      this.noiseBurst(0.038, pitch, 3.2, vol, d);
      this.tone(240 + (i % 3) * 60 + Math.random() * 40, 0.04, 'triangle', 0.06, d, 130);
    });
  }

  playStep() {
    this.tone(410, 0.04, 'sine', 0.028, 0, 320);
  }

  // ---- Turn, Timer & Lobby ----
  playTurnStart() {
    // Warm double chime ("your turn")
    this.tone(587.33, 0.14, 'sine', 0.085, 0);
    this.tone(880, 0.24, 'sine', 0.095, 0.08);
  }

  playTimerUrgent() {
    // Crisp ticking urgency alert once when < 5s remain
    this.tone(920, 0.07, 'triangle', 0.07, 0, 740);
    this.tone(920, 0.07, 'triangle', 0.08, 0.18, 740);
    this.tone(1040, 0.12, 'triangle', 0.09, 0.36, 820);
  }

  playPlayerJoin() {
    this.tone(523.25, 0.09, 'sine', 0.07, 0);
    this.tone(698.46, 0.13, 'sine', 0.075, 0.06);
  }

  playPlayerLeave() {
    this.tone(440, 0.1, 'sine', 0.06, 0, 330);
    this.tone(311.13, 0.16, 'sine', 0.055, 0.07);
  }

  playGameStart() {
    this.chord([392, 523.25, 659.25, 783.99], 0.42, 'triangle', 0.06, 0);
  }

  playWin() {
    this.tone(523.25, 0.14, 'triangle', 0.09, 0);
    this.tone(659.25, 0.14, 'triangle', 0.09, 0.11);
    this.tone(783.99, 0.16, 'triangle', 0.1, 0.22);
    this.chord([523.25, 659.25, 783.99, 1046.5], 0.72, 'sine', 0.075, 0.34);
  }

  playLose() {
    this.tone(392, 0.2, 'sawtooth', 0.045, 0, 350);
    this.tone(349.23, 0.22, 'sawtooth', 0.045, 0.18, 311.13);
    this.tone(261.63, 0.45, 'sawtooth', 0.04, 0.38, 196);
  }

  // ---- Economy, Earnings & Payments ----
  playPassGo() {
    // Bright ascending coin cascade (generalEarn)
    this.tone(783.99, 0.09, 'sine', 0.08, 0);
    this.tone(987.77, 0.09, 'sine', 0.085, 0.06);
    this.tone(1174.66, 0.11, 'sine', 0.09, 0.12);
    this.tone(1567.98, 0.22, 'sine', 0.095, 0.18);
  }

  playCash() {
    this.playPassGo();
  }

  playPayment() {
    // Soft register/deduction thud (generalPayment for rent/tax)
    this.tone(420, 0.08, 'triangle', 0.075, 0, 290);
    this.tone(280, 0.14, 'sine', 0.07, 0.05, 190);
    this.noiseBurst(0.05, 2200, 1.5, 0.04, 0);
  }

  // ---- Properties, Upgrades & Auctions ----
  playBuy() {
    this.tone(523.25, 0.09, 'sine', 0.09, 0);
    this.tone(659.25, 0.1, 'sine', 0.095, 0.06);
    this.tone(783.99, 0.18, 'sine', 0.1, 0.12);
  }

  playSell() {
    this.tone(783.99, 0.08, 'sine', 0.08, 0);
    this.tone(1046.5, 0.15, 'sine', 0.09, 0.06);
  }

  playUpgrade() {
    // Hammer + rising chord (cityLevelUp)
    this.noiseBurst(0.045, 1400, 2.6, 0.075, 0);
    this.tone(523.25, 0.1, 'triangle', 0.08, 0.02);
    this.tone(659.25, 0.1, 'triangle', 0.085, 0.09);
    this.tone(783.99, 0.18, 'triangle', 0.09, 0.16);
  }

  playDowngrade() {
    // Descending soft step (cityLevelDown)
    this.tone(587.33, 0.09, 'triangle', 0.07, 0, 480);
    this.tone(440, 0.14, 'triangle', 0.07, 0.07, 340);
  }

  playMortgage() {
    // Low stamp thud
    this.noiseBurst(0.07, 650, 1.8, 0.08, 0);
    this.tone(240, 0.16, 'sawtooth', 0.04, 0.01, 150);
  }

  playUnmortgage() {
    // Clean lifting chime
    this.tone(440, 0.09, 'sine', 0.075, 0);
    this.tone(659.25, 0.14, 'sine', 0.085, 0.06);
  }

  playBid() {
    // Crisp auction ping/gavel tap
    this.noiseBurst(0.035, 1900, 3.0, 0.08, 0);
    this.tone(880, 0.11, 'triangle', 0.085, 0.01, 1174);
  }

  // ---- Cards, Prison & Bankruptcy ----
  playCard() {
    // Quick card flick + sparkle
    this.noiseBurst(0.055, 2800, 1.4, 0.075, 0, 'highpass');
    this.tone(493.88, 0.09, 'triangle', 0.075, 0.04);
    this.tone(659.25, 0.14, 'triangle', 0.085, 0.1);
  }

  playPrisonIn() {
    // Metallic cell door clang (suspended)
    this.noiseBurst(0.11, 1200, 4.5, 0.1, 0);
    this.tone(280, 0.22, 'sawtooth', 0.055, 0, 165);
    this.tone(190, 0.28, 'square', 0.04, 0.04, 120);
  }

  playAlert() {
    this.playPrisonIn();
  }

  playPrisonOut() {
    // Latch unlock + bright lift
    this.noiseBurst(0.04, 2400, 2.5, 0.06, 0);
    this.tone(523.25, 0.1, 'sine', 0.08, 0.04);
    this.tone(698.46, 0.11, 'sine', 0.085, 0.11);
    this.tone(880, 0.19, 'sine', 0.09, 0.18);
  }

  playBankrupt() {
    // Dramatic descending alarm
    this.tone(311.13, 0.18, 'sawtooth', 0.055, 0, 261.63);
    this.tone(233.08, 0.22, 'sawtooth', 0.055, 0.16, 196);
    this.tone(155.56, 0.42, 'sawtooth', 0.05, 0.34, 98);
  }

  // ---- Trades & Chat ----
  playTradeNew() {
    this.tone(587.33, 0.1, 'sine', 0.085, 0);
    this.tone(783.99, 0.12, 'sine', 0.085, 0.08);
    this.tone(987.77, 0.16, 'sine', 0.08, 0.16);
  }

  playTradeNewOthers() {
    this.tone(523.25, 0.09, 'sine', 0.05, 0);
    this.tone(659.25, 0.11, 'sine', 0.05, 0.07);
  }

  playTradeAccept() {
    this.chord([523.25, 659.25, 783.99], 0.22, 'triangle', 0.07, 0);
    this.chord([659.25, 783.99, 1046.5], 0.34, 'sine', 0.075, 0.14);
  }

  playTradeDecline() {
    this.tone(360, 0.11, 'triangle', 0.065, 0, 290);
    this.tone(260, 0.16, 'triangle', 0.06, 0.09, 200);
  }

  playChatIn() {
    this.tone(660, 0.075, 'sine', 0.065, 0, 880, true);
  }

  playChatOut() {
    this.tone(520, 0.06, 'sine', 0.045, 0, 620, true);
  }
}

export const sound = new SoundEngine();
