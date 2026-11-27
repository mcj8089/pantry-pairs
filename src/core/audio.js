// =============================================================
// 音频模块 (Audio Engine)
// 全部音效与 BGM 为程序化原创音色（AI 合成，无素材抓取）。
// 优先加载 assets/audio 下生成的 WAV；缺失时回退 Web Audio 实时合成，
// 保证单文件离线版同样有声。
// =============================================================

const SFX_NAMES = [
  'flip', 'match', 'mismatch', 'click', 'hover', 'star',
  'win', 'lose', 'hint', 'shuffle', 'combo', 'boss', 'swoosh', 'tick',
];

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.buffers = {};
    this.sfxOn = true;
    this.musicOn = true;
    this.bgmSource = null;
    this.bgmTimer = null;
    this.bgmPlaying = false;
    this._unlocked = false;
    this._lastPlay = {};
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.9;
    this.sfxBus.connect(this.master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.42;
    this.musicBus.connect(this.master);
  }

  unlock() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    this._unlocked = true;
  }

  setSfx(on) {
    this.sfxOn = !!on;
    if (this.sfxBus) this.sfxBus.gain.value = on ? 0.9 : 0;
  }

  setMusic(on) {
    this.musicOn = !!on;
    if (this.musicBus) this.musicBus.gain.value = on ? 0.42 : 0;
    if (!on) this.stopBgm();
  }

  // ---- 基础合成原语 ----
  _tone(freq, dur, type = 'sine', gain = 0.3, when = 0, bus = null) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(bus || this.sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  _noise(dur, gain = 0.3, filterFreq = 1600, when = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(flt); flt.connect(g); g.connect(this.sfxBus);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  _slide(f1, f2, dur, type = 'sine', gain = 0.25, when = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  // ---- 具名音效（优先 WAV，否则合成）----
  play(name) {
    if (!this.sfxOn) return;
    if (!this._unlocked) this.unlock();
    if (!this.ctx) return;
    const now = performance.now();
    // 同名音效 40ms 内不重复触发，避免叠爆
    if (this._lastPlay[name] && now - this._lastPlay[name] < 40) return;
    this._lastPlay[name] = now;

    if (this.buffers[name]) { this._playBuffer(name); return; }

    switch (name) {
      case 'flip':      this._noise(0.07, 0.16, 3200); this._tone(520, 0.08, 'triangle', 0.12); break;
      case 'match':     [660, 880, 1180].forEach((f, i) => this._tone(f, 0.20, 'triangle', 0.20, i * 0.055)); break;
      case 'mismatch':  this._slide(300, 150, 0.22, 'sine', 0.18); this._noise(0.12, 0.10, 900); break;
      case 'click':     this._tone(640, 0.06, 'square', 0.10); this._tone(960, 0.05, 'square', 0.06, 0.02); break;
      case 'hover':     this._tone(880, 0.035, 'sine', 0.05); break;
      case 'star':      [1046, 1318, 1568].forEach((f, i) => this._tone(f, 0.18, 'sine', 0.15, i * 0.05)); break;
      case 'win':       [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone(f, 0.32, 'triangle', 0.22, i * 0.11)); break;
      case 'lose':      [392, 330, 262, 196].forEach((f, i) => this._tone(f, 0.34, 'sawtooth', 0.14, i * 0.15)); break;
      case 'hint':      this._slide(700, 1400, 0.30, 'sine', 0.14); break;
      case 'shuffle':   for (let i = 0; i < 5; i++) this._noise(0.06, 0.10, 2400 + i * 300, i * 0.045); break;
      case 'combo':     [784, 988, 1175].forEach((f, i) => this._tone(f, 0.16, 'sine', 0.13, i * 0.04)); break;
      case 'boss':      this._slide(140, 70, 0.55, 'sawtooth', 0.22); this._noise(0.4, 0.12, 500); break;
      case 'swoosh':    this._noise(0.18, 0.14, 1800); break;
      case 'tick':      this._tone(1200, 0.03, 'square', 0.06); break;
    }
  }

  _playBuffer(name) {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[name];
    src.connect(this.sfxBus);
    src.start();
  }

  async preloadWavs(base = 'assets/audio/', onStep) {
    this.init();
    if (!this.ctx) return;
    const names = [...SFX_NAMES, 'bgm'];
    for (let i = 0; i < names.length; i++) {
      const n = names[i];
      try {
        const src = (typeof window !== 'undefined' && window.__AUDIO_DATA__ && window.__AUDIO_DATA__[n])
          || (base + n + '.wav');
        const res = await fetch(src);
        if (res.ok) {
          const arr = await res.arrayBuffer();
          this.buffers[n] = await this.ctx.decodeAudioData(arr);
        }
      } catch (e) { /* 回退实时合成 */ }
      if (onStep) onStep((i + 1) / names.length);
    }
  }

  // ---- BGM ----
  startBgm() {
    if (this.bgmPlaying || !this.musicOn) return;
    this.init();
    if (!this.ctx) return;
    this.bgmPlaying = true;
    if (this.buffers.bgm) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.bgm;
      src.loop = true;
      src.connect(this.musicBus);
      src.start();
      this.bgmSource = src;
      return;
    }
    this._synthBgm();
  }

  // 无 WAV 时的程序化 BGM：C 大调轻快琶音 + 低音垫
  _synthBgm() {
    const chords = [
      [261.63, 329.63, 392.00, 523.25],
      [220.00, 261.63, 329.63, 440.00],
      [174.61, 220.00, 261.63, 349.23],
      [196.00, 246.94, 293.66, 392.00],
    ];
    const beat = 0.42;
    let step = 0;
    const tick = () => {
      if (!this.bgmPlaying) return;
      const chord = chords[Math.floor(step / 8) % chords.length];
      const note = chord[step % 4];
      this._tone(note, beat * 1.6, 'triangle', 0.055, 0, this.musicBus);
      if (step % 4 === 0) {
        this._tone(chord[0] / 2, beat * 3.2, 'sine', 0.05, 0, this.musicBus);
      }
      if (step % 8 === 6) {
        this._tone(chord[2] * 2, beat * 0.8, 'sine', 0.03, 0, this.musicBus);
      }
      step += 1;
      this.bgmTimer = setTimeout(tick, beat * 1000);
    };
    tick();
  }

  stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer) { clearTimeout(this.bgmTimer); this.bgmTimer = null; }
    if (this.bgmSource) {
      try { this.bgmSource.stop(); } catch (e) { /* noop */ }
      this.bgmSource = null;
    }
  }

  duck(on) {
    if (!this.musicBus) return;
    this.musicBus.gain.setTargetAtTime(on ? 0.14 : (this.musicOn ? 0.42 : 0), this.ctx.currentTime, 0.12);
  }
}

export const Audio = new AudioEngine();
