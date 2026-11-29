// Ember Clash — the synthesised sounds and the lazy audio context. No
// sound files: a hit is a short noise burst through a low-pass filter
// plus a falling sine thump, a heavy hit the same deeper and longer, a
// block two short square-wave ticks, the round bell two sine tones, and
// a knockout a long noise burst plus a deep boom. The context is created
// lazily on the first keypress and resumed if suspended.
export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 0.5);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  // Drain the world's queued sound events after each step.
  drain(events) {
    if (events.length === 0) return;
    this.ensure();
    if (!this.ctx) {
      events.length = 0;
      return;
    }
    for (const name of events) this.play(name);
    events.length = 0;
  }

  play(name) {
    if (!this.ctx) return;
    if (name === 'hit') {
      this.noiseBurst(0.08, 1200, 0.5);
      this.thump(180, 60, 0.12, 0.5);
    } else if (name === 'heavy') {
      this.noiseBurst(0.16, 700, 0.6);
      this.thump(120, 40, 0.25, 0.7);
    } else if (name === 'block') {
      this.tick(1200, 0.03, 0.25);
      setTimeout(() => this.tick(900, 0.03, 0.2), 40);
    } else if (name === 'bell') {
      this.tone(880, 880, 0.16, 'sine', 0.4);
      setTimeout(() => this.tone(1318, 1318, 0.2, 'sine', 0.4), 160);
    } else if (name === 'ko') {
      this.noiseBurst(0.5, 500, 0.7);
      this.thump(90, 30, 0.6, 0.8);
    }
  }

  noiseBurst(dur, cutoff, gain) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, this.ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    src.connect(filter).connect(amp).connect(this.master);
    src.start();
    src.stop(this.ctx.currentTime + dur);
  }

  thump(from, to, dur, gain) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(from, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(to, this.ctx.currentTime + dur);
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, this.ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.connect(amp).connect(this.master);
    osc.start();
    osc.stop(this.ctx.currentTime + dur);
  }

  tick(freq, dur, gain) {
    this.tone(freq, freq, dur, 'square', gain);
  }

  tone(from, to, dur, type, gain) {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, this.ctx.currentTime);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, this.ctx.currentTime + dur);
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, this.ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.connect(amp).connect(this.master);
    osc.start();
    osc.stop(this.ctx.currentTime + dur);
  }
}
