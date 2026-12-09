/**
 * Synthesized Web Audio API ASMR sound engine.
 * All sounds are procedurally crafted with warm filtering and gentle envelopes.
 */
class AsmrAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  // Continuous vacuum hum nodes
  private vacuumOsc: OscillatorNode | null = null;
  private vacuumNoise: AudioBufferSourceNode | null = null;
  private vacuumGain: GainNode | null = null;

  // Throttling timestamps for glide/rustle sounds
  private lastWipeSoundTime = 0;
  private lastLoopSoundTime = 0;
  private lastSpatulaSoundTime = 0;
  private lastRollerSoundTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime);

      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createPinkNoiseBuffer(this.ctx, 2.0);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getOutputNode(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    return this.masterGain;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.72,
        this.ctx.currentTime,
        0.03
      );
    }
    if (muted) {
      this.stopVacuumHum();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playUiClick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Crisp, tactile ASMR pop for Finger Squeeze */
  public playPop(intensity = 1): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const pitchBase = 240 + Math.random() * 90;

    // 1. Bubble pop oscillator
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchBase * 0.65, now);
    osc.frequency.exponentialRampToValueAtTime(pitchBase * 2.2, now + 0.025);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);

    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.32 * intensity, now + 0.008);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(oscGain);
    oscGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.1);

    // 2. Micro air-release burst
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.Q.setValueAtTime(2.5, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18 * intensity, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);
    noise.start(now, Math.random() * 0.5, 0.06);
  }

  /** Soft metallic glide for Comedone Loop Extractor */
  public playLoopGlide(speed: number): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    if (now - this.lastLoopSoundTime < 0.09) return;
    this.lastLoopSoundTime = now;

    const vol = Math.min(0.1, 0.025 + speed * 0.003);
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350 + Math.random() * 250, now);
    filter.Q.setValueAtTime(3.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now, Math.random() * 0.8, 0.12);
  }

  /** Clean loop extraction release */
  public playLoopExtract(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.035);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.085);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** Delicate lancet release + tweezer core pluck */
  public playTweezerPluck(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const now = ctx.currentTime;

    // Tiny micro release click
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'sine';
    click.frequency.setValueAtTime(1400, now);
    click.frequency.exponentialRampToValueAtTime(750, now + 0.02);
    clickGain.gain.setValueAtTime(0.11, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    click.connect(clickGain);
    clickGain.connect(out);
    click.start(now);
    click.stop(now + 0.03);

    // Upward tweezer pluck 50ms later
    const pluck = ctx.createOscillator();
    const pluckGain = ctx.createGain();
    pluck.type = 'sine';
    pluck.frequency.setValueAtTime(420, now + 0.045);
    pluck.frequency.exponentialRampToValueAtTime(880, now + 0.09);
    pluckGain.gain.setValueAtTime(0.001, now + 0.045);
    pluckGain.gain.linearRampToValueAtTime(0.18, now + 0.055);
    pluckGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    pluck.connect(pluckGain);
    pluckGain.connect(out);
    pluck.start(now + 0.045);
    pluck.stop(now + 0.15);
  }

  /** Soft continuous warm hum for Suction Pore Vacuum */
  public startVacuumHum(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out || !this.noiseBuffer) return;
    if (this.vacuumGain) return;

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.15);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);

    const oscFilter = ctx.createBiquadFilter();
    oscFilter.type = 'lowpass';
    oscFilter.frequency.setValueAtTime(220, now);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(420, now);
    noiseFilter.Q.setValueAtTime(1.5, now);

    const noiseSubGain = ctx.createGain();
    noiseSubGain.gain.setValueAtTime(0.55, now);

    osc.connect(oscFilter);
    oscFilter.connect(gain);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseSubGain);
    noiseSubGain.connect(gain);

    gain.connect(out);
    osc.start(now);
    noise.start(now);

    this.vacuumOsc = osc;
    this.vacuumNoise = noise;
    this.vacuumGain = gain;
  }

  public stopVacuumHum(): void {
    if (!this.ctx || !this.vacuumGain) return;
    const now = this.ctx.currentTime;
    const gain = this.vacuumGain;
    const osc = this.vacuumOsc;
    const noise = this.vacuumNoise;

    this.vacuumGain = null;
    this.vacuumOsc = null;
    this.vacuumNoise = null;

    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      setTimeout(() => {
        try {
          osc?.stop();
          noise?.stop();
          osc?.disconnect();
          noise?.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      }, 150);
    } catch {
      // ignore
    }
  }

  /** Soft suction bloop when vacuum pulls a spot */
  public playVacuumSuck(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.065);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Gentle adhesive pat when placing a Hydrocolloid Patch */
  public playPatchStick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.05);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Satisfying crisp ASMR adhesive peel when removing a patch */
  public playPatchPeel(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.14);
    filter.Q.setValueAtTime(2.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now, 0.1, 0.18);

    // Subtle soft pop at end of peel
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.15);
    oGain.gain.setValueAtTime(0.09, now + 0.11);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(oGain);
    oGain.connect(out);
    osc.start(now + 0.11);
    osc.stop(now + 0.18);
  }

  /** Soft paper/cotton rustle for Tissue & Alcohol Wipe */
  public playTissueWipe(speed = 5): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    if (now - this.lastWipeSoundTime < 0.075) return;
    this.lastWipeSoundTime = now;

    const vol = Math.min(0.16, 0.05 + speed * 0.004);
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2200 + Math.random() * 600, now);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(5800, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    noise.connect(filter);
    filter.connect(lp);
    lp.connect(gain);
    gain.connect(out);
    noise.start(now, Math.random() * 1.1, 0.12);
  }

  /** Creamy lotion dab plop */
  public playLotionDab(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(270 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.085);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.19, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** Silky creamy emulsion glide for Silicone Spatula */
  public playSpatulaGlide(speed = 5): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    if (now - this.lastSpatulaSoundTime < 0.09) return;
    this.lastSpatulaSoundTime = now;

    const vol = Math.min(0.12, 0.035 + speed * 0.003);
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680 + Math.random() * 180, now);
    filter.Q.setValueAtTime(1.6, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now, Math.random() * 1.0, 0.16);
  }

  /** Cooling stone-on-skin resonance for Jade Roller */
  public playJadeRoll(speed = 5): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    if (now - this.lastRollerSoundTime < 0.11) return;
    this.lastRollerSoundTime = now;

    // Gentle low-mid smooth stone glide
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);

    const gain = ctx.createGain();
    const vol = Math.min(0.11, 0.035 + speed * 0.0025);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now, Math.random() * 0.9, 0.18);

    // Subtle crystal cooling harmonic shimmer
    if (Math.random() < 0.45) {
      const notes = [880, 1046.5, 1174.66, 1318.51];
      const freq = notes[Math.floor(Math.random() * notes.length)];
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      oGain.gain.setValueAtTime(0.001, now);
      oGain.gain.linearRampToValueAtTime(0.025, now + 0.02);
      oGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.25);
      osc.connect(oGain);
      oGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  }

  /** Gentle stage completion chime (Stage 1 & Stage 2 ready) */
  public playStageChime(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.85);

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.9);
    });
  }

  /** Relaxing warm spa completion chord for Final Result Screen */
  public playFinalChime(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    // Warm Fmaj9 arpeggio
    const notes = [349.23, 440.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.12;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, start);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.03, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.13, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0006, start + 1.45);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(out);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 1.5);
      overtone.stop(start + 1.5);
    });
  }
}

export const audioEngine = new AsmrAudioEngine();
