import { EntryPoint } from './types';

function makeNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export class HorrorAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  // Continuous ambient nodes
  private ambientGain: GainNode | null = null;
  private ambientOscA: OscillatorNode | null = null;
  private ambientOscB: OscillatorNode | null = null;
  private fanGain: GainNode | null = null;
  private fanSource: AudioBufferSourceNode | null = null;
  private cartGain: GainNode | null = null;
  private cartSource: AudioBufferSourceNode | null = null;
  private cartFilter: BiquadFilterNode | null = null;
  private ringOsc: OscillatorNode | null = null;
  private ringGain: GainNode | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = makeNoiseBuffer(this.ctx, 2.5);
      this.setupLoops();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private setupLoops(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    // Deep underground mine drone
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 140;

    this.ambientOscA = this.ctx.createOscillator();
    this.ambientOscA.type = 'sawtooth';
    this.ambientOscA.frequency.value = 41;
    this.ambientOscB = this.ctx.createOscillator();
    this.ambientOscB.type = 'triangle';
    this.ambientOscB.frequency.value = 61.5;

    this.ambientOscA.connect(droneFilter);
    this.ambientOscB.connect(droneFilter);
    droneFilter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);
    this.ambientOscA.start();
    this.ambientOscB.start();

    // Soft spinning desk fan hum
    this.fanGain = this.ctx.createGain();
    this.fanGain.gain.value = 0;
    const fanFilter = this.ctx.createBiquadFilter();
    fanFilter.type = 'bandpass';
    fanFilter.frequency.value = 210;
    fanFilter.Q.value = 1.4;
    this.fanSource = this.ctx.createBufferSource();
    this.fanSource.buffer = this.noiseBuffer;
    this.fanSource.loop = true;
    this.fanSource.connect(fanFilter);
    fanFilter.connect(this.fanGain);
    this.fanGain.connect(this.masterGain);
    this.fanSource.start();

    // Minecart rumble
    this.cartGain = this.ctx.createGain();
    this.cartGain.gain.value = 0;
    this.cartFilter = this.ctx.createBiquadFilter();
    this.cartFilter.type = 'bandpass';
    this.cartFilter.frequency.value = 120;
    this.cartFilter.Q.value = 1.1;
    this.cartSource = this.ctx.createBufferSource();
    this.cartSource.buffer = this.noiseBuffer;
    this.cartSource.loop = true;
    this.cartSource.connect(this.cartFilter);
    this.cartFilter.connect(this.cartGain);
    this.cartGain.connect(this.masterGain);
    this.cartSource.start();

    // Post-crash ear ringing
    this.ringGain = this.ctx.createGain();
    this.ringGain.gain.value = 0;
    this.ringOsc = this.ctx.createOscillator();
    this.ringOsc.type = 'sine';
    this.ringOsc.frequency.value = 1650;
    this.ringOsc.connect(this.ringGain);
    this.ringGain.connect(this.masterGain);
    this.ringOsc.start();
  }

  public setEnvironmentLevels(opts: {
    drone: number;
    fan: number;
    cart: number;
    cartSpeed?: number;
    ring?: number;
  }): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.ambientGain?.gain.setTargetAtTime(opts.drone, now, 0.25);
    this.fanGain?.gain.setTargetAtTime(opts.fan, now, 0.2);
    this.cartGain?.gain.setTargetAtTime(opts.cart, now, 0.12);
    if (this.cartFilter && opts.cartSpeed !== undefined) {
      this.cartFilter.frequency.setTargetAtTime(95 + opts.cartSpeed * 140, now, 0.1);
    }
    if (opts.ring !== undefined) {
      this.ringGain?.gain.setTargetAtTime(opts.ring, now, 0.2);
    }
  }

  public silenceLoops(): void {
    this.setEnvironmentLevels({ drone: 0, fan: 0, cart: 0, ring: 0 });
  }

  public playVanishGlitch(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.45);

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.65);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.28, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  public playMonsterRoar(intensity = 0.7): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(110, now);
    osc1.frequency.exponentialRampToValueAtTime(52, now + 1.1);
    osc2.frequency.setValueAtTime(155, now);
    osc2.frequency.exponentialRampToValueAtTime(44, now + 1.1);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 1.1);
    filter.Q.value = 2.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32 * intensity, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.2);
    osc2.stop(now + 1.2);

    const breath = this.ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    const bf = this.ctx.createBiquadFilter();
    bf.type = 'lowpass';
    bf.frequency.value = 900;
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.2 * intensity, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    breath.connect(bf);
    bf.connect(bg);
    bg.connect(this.masterGain);
    breath.start(now);
    breath.stop(now + 0.95);
  }

  public playCrash(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 1.2);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.65, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 1.4);

    // Metallic crunch
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.8);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.5, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  public playHeartbeat(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const beat = (offset: number, peak: number) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(66, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.14);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(peak, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    };
    beat(0, 0.34);
    beat(0.22, 0.2);
  }

  public playClick(pitch = 680): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.045);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playDoorSlam(closing: boolean, isVent = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isVent ? 620 : 280, now);
    filter.frequency.exponentialRampToValueAtTime(isVent ? 240 : 90, now + 0.24);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(closing ? 0.35 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.3);

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isVent ? 190 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(isVent ? 65 : 36, now + 0.2);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(closing ? 0.3 : 0.16, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playCameraStatic(duration = 0.2): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  public playSpatialFootstep(entry: EntryPoint, close = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = entry === 'left' ? -0.82 : entry === 'right' ? 0.82 : 0;
      panner.connect(this.masterGain);
    }
    const target: AudioNode = panner || this.masterGain;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = entry === 'vent' ? 'bandpass' : 'lowpass';
    filter.frequency.value = entry === 'vent' ? 880 : close ? 320 : 180;
    const g = this.ctx.createGain();
    const peak = close ? 0.24 : 0.11;
    g.gain.setValueAtTime(peak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (entry === 'vent' ? 0.22 : 0.14));
    noise.connect(filter);
    filter.connect(g);
    g.connect(target);
    noise.start(now);
    noise.stop(now + 0.26);
  }

  public playSpotSting(entry: EntryPoint): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = entry === 'left' ? -0.6 : entry === 'right' ? 0.6 : 0;
      panner.connect(this.masterGain);
    }
    const target: AudioNode = panner || this.masterGain;

    const freqs = [220, 233.08, 311.13];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.8);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(300, now + 0.85);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(filter);
      filter.connect(g);
      g.connect(target);
      osc.start(now);
      osc.stop(now + 0.95);
    }
  }

  public playBlockedBang(entry: EntryPoint): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = entry === 'left' ? -0.8 : entry === 'right' ? 0.8 : 0;
      panner.connect(this.masterGain);
    }
    const target: AudioNode = panner || this.masterGain;

    const thump = (delay: number, vol: number) => {
      if (!this.ctx || !this.noiseBuffer) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(entry === 'vent' ? 140 : 92, now + delay);
      osc.frequency.exponentialRampToValueAtTime(28, now + delay + 0.25);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.28);
      osc.connect(g);
      g.connect(target);
      osc.start(now + delay);
      osc.stop(now + delay + 0.3);

      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = entry === 'vent' ? 540 : 240;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(vol * 0.85, now + delay);
      ng.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.2);
      n.connect(f);
      f.connect(ng);
      ng.connect(target);
      n.start(now + delay);
      n.stop(now + delay + 0.22);
    };
    thump(0, 0.42);
    thump(0.24, 0.34);
  }

  public playJumpscare(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const freqs = [180, 263, 412, 680];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 1.45, now + 0.2);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 1.15);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.25);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    noise.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 1.2);
  }

  public playVictoryChime(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = n;
      const g = this.ctx.createGain();
      const t = now + i * 0.36;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.4);
    });
  }
}
