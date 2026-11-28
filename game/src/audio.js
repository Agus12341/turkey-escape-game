'use strict';

// Pardon Run - sound effects made with WebAudio oscillators only.
// No audio files: every effect is a small envelope of tones and noise shaped
// in code. The context is created lazily on the first user gesture.

PR.audio = {
  context: null,
  muted: false,

  ensure() {
    if (PR.audio.context) {
      if (PR.audio.context.state === 'suspended') PR.audio.context.resume();
      return PR.audio.context;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    PR.audio.context = new AudioCtor();
    return PR.audio.context;
  },

  toggleMute() {
    PR.audio.muted = !PR.audio.muted;
    return PR.audio.muted;
  },

  // One shaped tone: frequency glides from -> to over duration seconds.
  tone({ from = 440, to = from, duration = 0.15, type = 'square', volume = 0.16, delay = 0 }) {
    if (PR.audio.muted) return;
    const ctx = PR.audio.ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  },

  // A short burst of filtered noise, for thuds.
  noiseBurst({ duration = 0.18, volume = 0.22, delay = 0 }) {
    if (PR.audio.muted) return;
    const ctx = PR.audio.ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  },

  jumpBlip() {
    PR.audio.tone({ from: 320, to: 660, duration: 0.14, type: 'square', volume: 0.12 });
  },

  cornChime() {
    PR.audio.tone({ from: 880, to: 880, duration: 0.09, type: 'sine', volume: 0.16 });
    PR.audio.tone({ from: 1318, to: 1318, duration: 0.14, type: 'sine', volume: 0.14, delay: 0.07 });
  },

  hitThud() {
    PR.audio.noiseBurst({ duration: 0.2, volume: 0.26 });
    PR.audio.tone({ from: 160, to: 60, duration: 0.22, type: 'triangle', volume: 0.2 });
  },

  spottedAlarm() {
    for (let i = 0; i < 3; i += 1) {
      PR.audio.tone({ from: 740, to: 740, duration: 0.09, type: 'square', volume: 0.13, delay: i * 0.13 });
    }
  },

  gobble() {
    // A wobbly little gobble: fast pitch wobble on a sawtooth.
    for (let i = 0; i < 5; i += 1) {
      PR.audio.tone({ from: 300 + i * 40, to: 210, duration: 0.09, type: 'sawtooth', volume: 0.1, delay: i * 0.08 });
    }
  },

  escapeFanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((note, i) => {
      PR.audio.tone({ from: note, to: note, duration: 0.22, type: 'triangle', volume: 0.17, delay: i * 0.13 });
    });
    PR.audio.tone({ from: 1318, to: 1318, duration: 0.4, type: 'triangle', volume: 0.15, delay: 0.55 });
  },

  caughtSting() {
    PR.audio.tone({ from: 392, to: 392, duration: 0.16, type: 'square', volume: 0.14 });
    PR.audio.tone({ from: 330, to: 330, duration: 0.16, type: 'square', volume: 0.14, delay: 0.16 });
    PR.audio.tone({ from: 262, to: 196, duration: 0.42, type: 'square', volume: 0.15, delay: 0.32 });
  },
};
