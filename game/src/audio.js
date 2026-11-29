// Emberfist Arena — all sound is synthesised with WebAudio: no audio files,
// no network, just oscillators and filtered noise. Everything is guarded, so
// a browser without audio (or a headless screenshot run) simply stays silent.

const NOTE_FREQUENCIES = {
  C3: 130.81, D3: 146.83, E3: 164.81, G3: 196.0, A3: 220.0,
  C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0,
  C5: 523.25, E5: 659.25, G5: 783.99, A5: 880.0,
};

/** A slow dusk-dojo loop: low drum pulse under a pentatonic flute line. */
const MUSIC_PATTERN = [
  { note: 'E4', beats: 1 }, { note: 'G4', beats: 1 }, { note: 'A4', beats: 1 },
  { note: 'G4', beats: 1 }, { note: 'E4', beats: 1 }, { note: 'D4', beats: 1 },
  { note: 'C4', beats: 2 }, { note: null, beats: 1 },
  { note: 'A3', beats: 1 }, { note: 'C4', beats: 1 }, { note: 'D4', beats: 1 },
  { note: 'E4', beats: 1 }, { note: 'G4', beats: 2 }, { note: null, beats: 1 },
];
const MUSIC_BEAT_SECONDS = 0.42;

export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.muted = false;
  }

  /** Must be called from a user gesture at least once; safe to call again. */
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.context.destination);
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(frequency, seconds, type, volume, when = 0, slideTo = null) {
    if (!this.context || !this.master || this.muted) return;
    try {
      const start = this.context.currentTime + when;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, start);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + seconds);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(start);
      osc.stop(start + seconds + 0.05);
    } catch { /* silence is always acceptable */ }
  }

  noise(seconds, volume, filterFrequency, when = 0) {
    if (!this.context || !this.master || this.muted) return;
    try {
      const start = this.context.currentTime + when;
      const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFrequency;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(start);
    } catch { /* silence is always acceptable */ }
  }

  /** One named effect; the world layer calls these from its event stream. */
  play(name) {
    if (!this.context || this.muted) return;
    switch (name) {
      case 'punch':
        this.noise(0.09, 0.5, 900);
        this.tone(160, 0.09, 'sine', 0.5, 0, 70);
        break;
      case 'kick':
        this.noise(0.14, 0.6, 600);
        this.tone(110, 0.14, 'sine', 0.6, 0, 50);
        break;
      case 'block':
        this.tone(1240, 0.07, 'square', 0.16);
        this.tone(1860, 0.05, 'square', 0.1, 0.02);
        break;
      case 'special':
        this.noise(0.4, 0.35, 2400);
        this.tone(220, 0.45, 'sawtooth', 0.22, 0, 880);
        break;
      case 'ko':
        this.noise(0.5, 0.7, 400);
        this.tone(70, 0.55, 'sine', 0.8, 0, 30);
        this.tone(140, 0.3, 'triangle', 0.4, 0.05, 60);
        break;
      case 'jump':
        this.tone(300, 0.12, 'sine', 0.16, 0, 520);
        break;
      case 'select':
        this.tone(660, 0.08, 'triangle', 0.3);
        this.tone(990, 0.1, 'triangle', 0.3, 0.07);
        break;
      case 'round':
        this.tone(392, 0.12, 'triangle', 0.35);
        this.tone(523, 0.12, 'triangle', 0.35, 0.11);
        this.tone(784, 0.22, 'triangle', 0.4, 0.22);
        break;
      case 'tick':
        this.tone(880, 0.06, 'square', 0.14);
        break;
      default:
        break;
    }
  }

  startMusic() {
    if (!this.context || this.musicTimer !== null) return;
    this.musicStep = 0;
    const stepMs = MUSIC_BEAT_SECONDS * 1000;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const step = MUSIC_PATTERN[this.musicStep % MUSIC_PATTERN.length];
      this.musicStep += 1;
      if (step.note) {
        this.tone(NOTE_FREQUENCIES[step.note], MUSIC_BEAT_SECONDS * 1.8, 'sine', 0.1);
        this.tone(NOTE_FREQUENCIES[step.note] / 2, MUSIC_BEAT_SECONDS * 1.8, 'triangle', 0.06);
      }
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
