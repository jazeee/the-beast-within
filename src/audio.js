import { isDefined } from './util.js';

const noteFrequency = (semitonesFromA4) => 440 * 2 ** (semitonesFromA4 / 12);

export function createAudio() {
  let context;
  let master;
  let musicGain;
  let muted = false;
  let song;
  let nextNoteTime = 0;
  let step = 0;

  function ensureContext() {
    if (isDefined(context)) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    musicGain = context.createGain();
    musicGain.gain.value = 0.22;
    musicGain.connect(master);
    setInterval(scheduleMusic, 50);
    return context;
  }

  function playTone({ type = 'square', from, to = from, duration, volume = 0.3, delay = 0, destination }) {
    if (!isDefined(context)) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(destination ?? master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function playNoise({ duration, volume = 0.3, filterFrom = 2000, filterTo = 400, delay = 0 }) {
    if (!isDefined(context)) return;
    const start = context.currentTime + delay;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFrom, start);
    filter.frequency.exponentialRampToValueAtTime(filterTo, start + duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  }

  function scheduleMusic() {
    if (!isDefined(song) || muted) return;
    const stepDuration = 60 / song.tempo / 2;
    if (nextNoteTime < context.currentTime) nextNoteTime = context.currentTime + 0.05;
    while (nextNoteTime < context.currentTime + 0.2) {
      const delay = nextNoteTime - context.currentTime;
      const bassNote = song.bass[step % song.bass.length];
      const leadNote = song.lead[step % song.lead.length];
      if (isDefined(bassNote)) {
        playTone({ type: 'triangle', from: noteFrequency(bassNote - 24), duration: stepDuration * 1.8, volume: 0.6, delay, destination: musicGain });
      }
      if (isDefined(leadNote)) {
        playTone({ type: song.leadWave, from: noteFrequency(leadNote), duration: stepDuration * 0.9, volume: 0.22, delay, destination: musicGain });
      }
      if (step % 4 === 0) playTone({ type: 'sine', from: 120, to: 40, duration: 0.12, volume: 0.5, delay, destination: musicGain });
      nextNoteTime += stepDuration;
      step++;
    }
  }

  const sfx = {
    swing: () => playNoise({ duration: 0.12, volume: 0.15, filterFrom: 3000, filterTo: 800 }),
    hit: () => {
      playNoise({ duration: 0.15, volume: 0.4, filterFrom: 1200, filterTo: 100 });
      playTone({ type: 'square', from: 180, to: 60, duration: 0.1, volume: 0.2 });
    },
    enemyDie: () => playTone({ type: 'sawtooth', from: 400, to: 50, duration: 0.4, volume: 0.2 }),
    hurt: () => playTone({ type: 'sawtooth', from: 300, to: 80, duration: 0.35, volume: 0.35 }),
    jump: () => playTone({ type: 'square', from: 200, to: 500, duration: 0.12, volume: 0.1 }),
    orb: () => [0, 4, 7, 12].forEach((n, i) => playTone({ type: 'triangle', from: noteFrequency(n + 3), duration: 0.25, volume: 0.25, delay: i * 0.07 })),
    powerUp: () => [0, 3, 7, 10, 12, 15].forEach((n, i) => playTone({ type: 'square', from: noteFrequency(n - 9), duration: 0.3, volume: 0.18, delay: i * 0.09 })),
    transform: () => {
      playTone({ type: 'sawtooth', from: 60, to: 400, duration: 1.4, volume: 0.35 });
      playTone({ type: 'sawtooth', from: 90, to: 30, duration: 1.8, volume: 0.3, delay: 1.2 });
      playNoise({ duration: 1.6, volume: 0.3, filterFrom: 400, filterTo: 3000, delay: 0.8 });
    },
    fire: () => playNoise({ duration: 0.3, volume: 0.25, filterFrom: 900, filterTo: 200 }),
    zap: () => playTone({ type: 'sawtooth', from: 1200, to: 200, duration: 0.2, volume: 0.15 }),
    bossHit: () => playTone({ type: 'square', from: 90, to: 40, duration: 0.2, volume: 0.35 }),
    explode: () => playNoise({ duration: 1.2, volume: 0.5, filterFrom: 1500, filterTo: 60 }),
    roar: () => playTone({ type: 'sawtooth', from: 110, to: 45, duration: 1.0, volume: 0.35 }),
    stageClear: () => [0, 4, 7, 12, 7, 12, 16, 19].forEach((n, i) => playTone({ type: 'square', from: noteFrequency(n), duration: 0.25, volume: 0.18, delay: i * 0.12 })),
    gameOver: () => [7, 3, 0, -5].forEach((n, i) => playTone({ type: 'triangle', from: noteFrequency(n - 12), duration: 0.5, volume: 0.3, delay: i * 0.35 })),
  };

  return {
    unlock: ensureContext,
    play: (name) => {
      if (!muted) sfx[name]();
    },
    setSong: (nextSong) => {
      song = nextSong;
      step = 0;
    },
    toggleMute: () => {
      muted = !muted;
      if (isDefined(master)) master.gain.value = muted ? 0 : 0.5;
      if (muted) window.speechSynthesis?.cancel();
      return muted;
    },
    say: (text, { pitch = 0.3, rate = 0.8 } = {}) => {
      if (muted || !('speechSynthesis' in window)) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = pitch;
      utterance.rate = rate;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    },
  };
}
