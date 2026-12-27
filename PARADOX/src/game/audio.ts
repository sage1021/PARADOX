import { REGIONS } from './narrative';
import { PlayableCharacterId, RegionId } from './types';

class ParadoxAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private padFilter: BiquadFilterNode | null = null;
  private muted = false;
  private region: RegionId = 'settlement';
  private chimeTimer = 1.8;

  public unlock(): void {
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.38;
        this.master.connect(this.ctx.destination);
        this.startPad();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // ignore restricted audio contexts
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.38, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }

  private startPad(): void {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.padFilter = this.ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 460;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 2.2);

    this.padFilter.connect(gain);
    gain.connect(this.master);

    const root = REGIONS[this.region].chordRoot;
    const ratios = [0.5, 1.0, 1.498, 1.78]; // slightly melancholic open suspended chord
    this.padOscs = ratios.map((r, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(root * r, now);
      osc.detune.setValueAtTime((i - 1.5) * 5, now); // faint uncanny detuning
      const vg = this.ctx!.createGain();
      vg.gain.value = i === 0 ? 0.38 : i === 1 ? 0.28 : 0.14;
      osc.connect(vg);
      vg.connect(this.padFilter!);
      osc.start(now);
      return osc;
    });
  }

  public setRegion(region: RegionId): void {
    if (this.region === region) return;
    this.region = region;
    if (!this.ctx || !this.padFilter || !this.padOscs.length) return;
    const now = this.ctx.currentTime;
    const root = REGIONS[region].chordRoot;
    const voicings: Record<RegionId, number[]> = {
      settlement: [0.5, 1.0, 1.498, 1.78],
      desert: [0.5, 1.0, 1.189, 1.498],
      rainforest: [0.5, 1.0, 1.335, 1.682],
      fractured: [0.5, 1.0, 1.414, 1.888], // subtle tritone tension
      coast: [0.5, 1.0, 1.26, 1.887],
    };
    const v = voicings[region];
    for (let i = 0; i < this.padOscs.length; i++) {
      this.padOscs[i].frequency.setTargetAtTime(root * v[i], now, 1.0);
    }
    this.padFilter.frequency.setTargetAtTime(region === 'fractured' ? 380 : region === 'coast' ? 620 : 480, now, 0.9);
  }

  public updateAmbient(dt: number, inCombat: boolean): void {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    this.chimeTimer -= dt;
    if (this.chimeTimer <= 0) {
      this.chimeTimer = inCombat ? 2.4 + Math.random() * 1.4 : 3.6 + Math.random() * 3.0;
      const root = REGIONS[this.region].chordRoot * 2;
      const scale = [1, 1.125, 1.189, 1.498, 1.682, 2.0];
      const freq = root * scale[Math.floor(Math.random() * scale.length)];
      this.tone(freq, freq * 0.996, 2.0, 'sine', inCombat ? 0.024 : 0.036);
    }
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, f0), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + Math.min(0.016, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noise(dur: number, freq: number, vol: number): void {
    if (!this.ctx || !this.master || this.muted) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 1.6;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  public playAttack(char: PlayableCharacterId, combo: number, pressure = 0): void {
    const p = 1 + combo * 0.09;
    if (char === 'jon') {
      // Heavy physical strike + faint overlapping second-reality echo
      this.noise(0.13, 720 * p, 0.1 + (pressure / 100) * 0.05);
      this.tone(190 * p, 68, 0.17, 'triangle', 0.14);
      if (pressure > 25 || combo === 2) {
        this.tone(320 * p, 120, 0.14, 'sine', 0.06, 0.06);
      }
    } else if (char === 'vivian') {
      // Crisp restrained auroral glass chime
      this.tone(680 * p, 1120 * p, 0.12, 'sine', 0.085);
      this.tone(510 * p, 780 * p, 0.11, 'triangle', 0.045, 0.02);
    } else {
      // Yu Van Goh: muted, hushed air sweep (emptiness rather than loud boom)
      this.noise(0.16, 420, 0.09);
      this.tone(260 * p, 95, 0.19, 'sine', 0.085);
    }
  }

  public playAbility(char: PlayableCharacterId): void {
    if (char === 'jon') {
      // Dual overlapping low resonance + delayed echo hit
      this.tone(180, 58, 0.35, 'sawtooth', 0.1);
      this.tone(360, 140, 0.32, 'triangle', 0.09, 0.08);
      this.noise(0.2, 850, 0.1);
    } else if (char === 'vivian') {
      // Soft branching auroral chord
      this.tone(523.25, 526, 0.55, 'sine', 0.09);
      this.tone(659.25, 662, 0.5, 'sine', 0.07, 0.05);
      this.tone(783.99, 987.77, 0.62, 'sine', 0.065, 0.1);
    } else {
      // Yu Van Goh: quiet hollow cancellation sweep
      this.tone(440, 110, 0.45, 'sine', 0.11);
      this.noise(0.3, 320, 0.09);
    }
  }

  public playHit(heavy = false, ward = false): void {
    if (ward) {
      this.tone(860, 420, 0.11, 'triangle', 0.09);
      return;
    }
    this.tone(heavy ? 140 : 205, 56, heavy ? 0.14 : 0.09, 'triangle', heavy ? 0.15 : 0.1);
    this.noise(0.065, heavy ? 700 : 1150, heavy ? 0.09 : 0.055);
  }

  public playDodge(perfect = false): void {
    this.noise(0.12, 1350, 0.06);
    if (perfect) {
      this.tone(587.33, 1174.66, 0.22, 'sine', 0.11);
    } else {
      this.tone(310, 520, 0.1, 'sine', 0.05);
    }
  }

  public playShift(char: PlayableCharacterId, surge: boolean): void {
    const base = char === 'jon' ? 330 : char === 'vivian' ? 523.25 : 261.63;
    this.tone(base, base * 1.498, 0.24, 'sine', surge ? 0.13 : 0.085);
    if (surge) this.noise(0.14, 1400, 0.07);
  }

  public playEnemyCharge(): void {
    this.tone(160, 290, 0.22, 'sawtooth', 0.055);
  }

  public playShatter(): void {
    this.noise(0.24, 1650, 0.12);
    this.tone(680, 150, 0.26, 'triangle', 0.12);
  }

  public playHurt(): void {
    this.tone(165, 68, 0.18, 'sawtooth', 0.12);
    this.noise(0.09, 420, 0.09);
  }

  public playPuzzleClick(solved = false): void {
    if (solved) {
      this.tone(392, 392, 0.35, 'sine', 0.1);
      this.tone(493.88, 493.88, 0.4, 'sine', 0.09, 0.08);
      this.tone(587.33, 587.33, 0.55, 'sine', 0.1, 0.16);
    } else {
      this.tone(420, 520, 0.1, 'triangle', 0.08);
    }
  }

  public playPickup(): void {
    this.tone(523.25, 523.25, 0.22, 'sine', 0.09);
    this.tone(783.99, 783.99, 0.32, 'sine', 0.08, 0.07);
  }

  public playAnomaly(): void {
    this.tone(196, 191, 0.9, 'sine', 0.06);
    this.tone(293.66, 299, 0.85, 'sine', 0.04, 0.08);
  }

  public playUi(): void {
    this.tone(620, 780, 0.06, 'sine', 0.045);
  }

  public playStep(): void {
    this.noise(0.04, 520, 0.022);
  }
}

export const audio = new ParadoxAudio();
