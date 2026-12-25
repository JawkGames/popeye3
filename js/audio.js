// Ses: assets/sounds içindeki OGG efektler + kodla üretilen kısa sesler (tuğla vuruşu, sıçrama, deniz) ve özgün müzikler.
// Ses düğmesi: 1. dokunuş müziği kapatır, 2. dokunuş efektleri de kapatır, 3. dokunuş hepsini açar.

const SOUNDS = ['click', 'pop', 'crash', 'boom', 'pickup', 'life', 'die', 'gameover', 'clear', 'victory', 'shield', 'gem',
  'warp', 'fire', 'harpoon', 'wobble', 'squash', 'treat'];

// Özgün denizci ezgileri. lead: sekizlik notalar (MIDI, 0 = sus), bass: dörtlük notalar.
const TUNES = {
  menu: { bpm: 132,
    lead: [72, 0, 74, 76, 79, 0, 76, 74, 72, 74, 76, 72, 69, 0, 67, 0, 69, 72, 74, 76, 74, 72, 69, 72, 74, 0, 76, 74, 72, 0, 0, 0],
    bass: [48, 55, 48, 55, 45, 52, 45, 52, 41, 48, 43, 50, 48, 43, 48, 0] },
  w0: { bpm: 140,
    lead: [67, 72, 76, 72, 79, 0, 76, 72, 74, 77, 81, 77, 79, 0, 74, 0, 72, 76, 79, 84, 81, 79, 76, 72, 74, 71, 67, 71, 72, 0, 0, 0],
    bass: [48, 55, 52, 55, 50, 57, 55, 50, 48, 55, 45, 52, 43, 50, 48, 43] },
  w1: { bpm: 126,
    lead: [69, 0, 72, 76, 74, 72, 71, 0, 72, 0, 76, 79, 77, 76, 74, 0, 72, 74, 76, 81, 79, 77, 76, 74, 72, 71, 69, 71, 69, 0, 0, 0],
    bass: [45, 52, 45, 52, 41, 48, 41, 48, 43, 50, 43, 50, 40, 47, 45, 40] },
  w2: { bpm: 146,
    lead: [74, 78, 81, 0, 79, 78, 76, 0, 74, 76, 78, 81, 83, 0, 81, 0, 78, 81, 86, 0, 83, 81, 78, 76, 74, 76, 78, 76, 74, 0, 0, 0],
    bass: [50, 57, 50, 57, 47, 54, 47, 54, 43, 50, 45, 52, 50, 45, 50, 0] },
  w3: { bpm: 152,
    lead: [62, 65, 69, 65, 70, 69, 65, 62, 64, 67, 70, 67, 69, 0, 65, 0, 62, 65, 69, 74, 72, 70, 69, 67, 65, 64, 61, 64, 62, 0, 0, 0],
    bass: [38, 45, 38, 45, 34, 41, 36, 43, 38, 45, 33, 40, 34, 41, 38, 33] },
  w4: { bpm: 120,
    lead: [76, 0, 79, 83, 81, 79, 76, 0, 74, 0, 78, 81, 79, 78, 74, 0, 76, 79, 83, 88, 86, 83, 79, 76, 78, 74, 71, 74, 76, 0, 0, 0],
    bass: [52, 59, 52, 59, 50, 57, 50, 57, 48, 55, 47, 54, 45, 52, 47, 52] },
  w5: { bpm: 136,
    lead: [64, 67, 71, 0, 72, 71, 67, 64, 66, 69, 72, 0, 71, 69, 66, 0, 64, 67, 71, 76, 74, 72, 71, 69, 67, 66, 63, 66, 64, 0, 0, 0],
    bass: [40, 47, 40, 47, 36, 43, 38, 45, 40, 47, 35, 42, 36, 43, 40, 35] },
};

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.raw = new Map();
    this.buffers = new Map();
    this.track = null;
    this.tempo = 1;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.hidden = false;
  }

  /** Efekt dosyalarını indirir; her dosyada onProgress(0..1) çağrılır */
  async preload(onProgress) {
    let done = 0;
    await Promise.all(SOUNDS.map(async (name) => {
      try {
        const res = await fetch(`./assets/sounds/${name}.ogg`);
        if (res.ok) this.raw.set(name, await res.arrayBuffer());
      } catch (_) { /* ses inemezse oyun sessiz devam eder */ }
      done++;
      if (onProgress) onProgress(done / SOUNDS.length);
    }));
    if (this.ctx) this._decode();
  }

  _decode() {
    for (const [name, ab] of this.raw) {
      if (this.buffers.has(name)) continue;
      this.buffers.set(name, null);
      try {
        this.ctx.decodeAudioData(ab.slice(0), (buf) => this.buffers.set(name, buf), () => {});
      } catch (_) { /* yok say */ }
    }
  }

  /** İlk dokunuşta ses motorunu açar */
  unlock() {
    if (this.hidden) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
      this._decode();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.track && !this.timer) this._start();
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.sfxGain.gain.value = this.settings.muted ? 0 : 0.9;
    this.musicGain.gain.value = this.settings.muted || this.settings.musicOff ? 0 : 0.55;
  }

  /** 0 = hepsi açık, 1 = müzik kapalı, 2 = hepsi kapalı */
  get soundState() { return this.settings.muted ? 2 : this.settings.musicOff ? 1 : 0; }

  cycleSound() {
    const s = (this.soundState + 1) % 3;
    this.settings.musicOff = s >= 1;
    this.settings.muted = s === 2;
    this.applyVolumes();
    return s;
  }

  setBackground(hidden) {
    this.hidden = hidden;
    if (!this.ctx) return;
    try { if (hidden) this.ctx.suspend(); else this.ctx.resume(); } catch (_) { /* yok say */ }
  }

  play(name, vol = 1, rate = 1) {
    if (!this.ctx || this.settings.muted || this.hidden) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  // ---------- müzik ----------
  music(key, tempo = 1) {
    if (this.track === key && this.timer) { this.tempo = tempo; return; }
    this.stopMusic();
    this.track = key;
    this.tempo = tempo;
    this.step = 0;
    if (this.ctx) this._start();
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.track = null;
  }

  _start() {
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = setInterval(() => this._tick(), 50);
  }

  _tick() {
    const tune = TUNES[this.track], ctx = this.ctx;
    if (!tune || !ctx || ctx.state !== 'running') return;
    const stepDur = 60 / (tune.bpm * this.tempo) / 2;
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.02;
    while (this.nextTime < ctx.currentTime + 0.14) {
      const i = this.step % tune.lead.length;
      if (tune.lead[i]) this._note(tune.lead[i], this.nextTime, stepDur * 0.9, 'square', 0.085);
      if (i % 2 === 0 && tune.bass[(i / 2) % tune.bass.length]) this._note(tune.bass[(i / 2) % tune.bass.length], this.nextTime, stepDur * 1.7, 'triangle', 0.2);
      if (i % 4 === 2) this._hat(this.nextTime);
      this.step++;
      this.nextTime += stepDur;
    }
  }

  _note(midi, at, dur, type, vol) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq(midi);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(at);
    o.stop(at + dur + 0.02);
  }

  _hat(at) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1800, at);
    o.frequency.exponentialRampToValueAtTime(300, at + 0.04);
    g.gain.setValueAtTime(0.03, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(at);
    o.stop(at + 0.06);
  }

  // ---------- kodla üretilen kısa sesler ----------
  /** Kısa kare/üçgen dalga "bip"; tuğla vuruşu ve tekneye sekme. semi: yarım ton kayması */
  blip(midi, dur = 0.07, type = 'square', vol = 0.16, slide = 0) {
    if (!this.ctx || this.settings.muted || this.hidden || this.ctx.state !== 'running') return;
    const at = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq(midi), at);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq(midi + slide), at + dur);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(this.sfxGain);
    o.start(at); o.stop(at + dur + 0.02);
  }

  /** Suya düşme: süzgeçten geçen gürültü */
  splash() {
    if (!this.ctx || this.settings.muted || this.hidden || this.ctx.state !== 'running') return;
    const ctx = this.ctx, at = ctx.currentTime, len = 0.5;
    if (!this._noise) {
      this._noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
      const d = this._noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this._noise;
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1400, at);
    f.frequency.exponentialRampToValueAtTime(300, at + len);
    g.gain.setValueAtTime(0.7, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    src.connect(f); f.connect(g); g.connect(this.sfxGain);
    src.start(at);
  }
}
