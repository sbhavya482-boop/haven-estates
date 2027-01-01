/**
 * Procedural Web Audio API ambient room soundscapes.
 * Zero external MP3 files, zero network calls, instant silky fade in/out.
 */
class AmbientSoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.stoppers = [];
    this.currentMode = 'off';
    this.volume = 0.28;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  createNoiseBuffer(ctx, durationSec = 4, pink = true) {
    const size = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    if (!pink) {
      for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
      return buffer;
    }
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < size; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  stopNodes() {
    this.stoppers.forEach(fn => { try { fn(); } catch { /* ignore */ } });
    this.stoppers = [];
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(0.8, Number(vol) || 0.25));
    if (this.ctx && this.master && this.currentMode !== 'off') {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.12);
    }
  }

  play(mode) {
    if (mode === 'off' || mode === this.currentMode) {
      this.stop();
      return 'off';
    }
    const ctx = this.ensureContext();
    if (!ctx) return 'off';

    this.stopNodes();
    this.currentMode = mode;

    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
    this.master.gain.exponentialRampToValueAtTime(Math.max(0.02, this.volume), now + 0.8);

    if (mode === 'coastal') {
      // Soft rolling Mumbai/Goa ocean breeze
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 5, true);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 460;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.13;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain).connect(filter.frequency);

      src.connect(filter).connect(this.master);
      src.start();
      lfo.start();
      this.stoppers.push(() => { src.stop(); lfo.stop(); });
    } else if (mode === 'rain') {
      // Warm Bengaluru monsoon rain on glass
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 4, true);
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 520;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2800;

      const g = ctx.createGain();
      g.gain.value = 0.8;

      src.connect(hp).connect(lp).connect(g).connect(this.master);
      src.start();
      this.stoppers.push(() => src.stop());
    } else if (mode === 'morning') {
      // Quiet courtyard air + occasional soft bird harmonics
      const air = ctx.createBufferSource();
      air.buffer = this.createNoiseBuffer(ctx, 4, true);
      air.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 600;
      filter.Q.value = 0.8;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.32;
      air.connect(filter).connect(airGain).connect(this.master);
      air.start();

      const chirpTimer = window.setInterval(() => {
        if (!this.ctx || this.currentMode !== 'morning') return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        const baseFreq = 1900 + Math.random() * 850;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, t);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, t + 0.09);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, t + 0.22);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.07, t + 0.03);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
        osc.connect(env).connect(this.master);
        osc.start(t);
        osc.stop(t + 0.28);
      }, 2400);

      this.stoppers.push(() => { air.stop(); clearInterval(chirpTimer); });
    } else if (mode === 'lounge') {
      // Warm evening architectural ambient chord pad
      const freqs = [174.61, 220.0, 261.63, 329.63]; // Fmaj7 warm low pad
      const oscs = freqs.map((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        g.gain.value = idx === 0 ? 0.14 : 0.06;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 520;
        osc.connect(lp).connect(g).connect(this.master);
        osc.start();
        return osc;
      });
      this.stoppers.push(() => oscs.forEach(o => o.stop()));
    }

    return mode;
  }

  stop() {
    this.currentMode = 'off';
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.0001, now, 0.18);
      const old = [...this.stoppers];
      this.stoppers = [];
      window.setTimeout(() => old.forEach(fn => { try { fn(); } catch { /* ignore */ } }), 350);
    } else {
      this.stopNodes();
    }
  }
}

export const ambientSound = new AmbientSoundEngine();
export const SOUND_VIBES = [
  { id: 'off', label: 'Muted' },
  { id: 'coastal', label: 'Sea Breeze' },
  { id: 'rain', label: 'Monsoon Rain' },
  { id: 'morning', label: 'Courtyard Birds' },
  { id: 'lounge', label: 'Evening Lounge' },
];
