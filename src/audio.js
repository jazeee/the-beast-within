import { loadAudio } from './assets/load.js';
import { isDefined } from './util.js';

export function createAudio() {
  let context;
  let master;
  let musicGain;
  let sfxGain;
  let buffers;
  let loading;
  let muted = false;
  let current;
  let wantedTrack;
  let voiceGain;
  let speaking;

  function startTrack(name) {
    if (isDefined(current)) {
      const { source, gain } = current;
      gain.gain.setTargetAtTime(0, context.currentTime, 0.25);
      source.stop(context.currentTime + 1.5);
      current = undefined;
    }
    if (!isDefined(name) || !isDefined(buffers)) return;
    const source = context.createBufferSource();
    source.buffer = buffers.music[name];
    source.loop = true;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.setTargetAtTime(1, context.currentTime, 0.3);
    source.connect(gain).connect(musicGain);
    source.start();
    current = { name, source, gain };
  }

  /**
   * Creates the audio graph and begins loading samples. Must be called from a user gesture.
   * @returns {Promise<void>} resolves once all samples are decoded
   */
  function unlock() {
    if (!isDefined(context)) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.8;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.45;
      musicGain.connect(master);
      sfxGain = context.createGain();
      sfxGain.gain.value = 0.7;
      sfxGain.connect(master);
      voiceGain = context.createGain();
      voiceGain.gain.value = 1;
      voiceGain.connect(master);
      loading = loadAudio(context).then((loaded) => {
        buffers = loaded;
        if (isDefined(wantedTrack)) startTrack(wantedTrack);
      });
    }
    if (context.state === 'suspended') context.resume();
    return loading;
  }

  return {
    unlock,
    isReady: () => isDefined(buffers),
    play: (name, { volume = 1, rate = 1 } = {}) => {
      if (!isDefined(buffers) || muted) return;
      const source = context.createBufferSource();
      source.buffer = buffers.sfx[name];
      source.playbackRate.value = rate * (0.95 + Math.random() * 0.1);
      const gain = context.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(sfxGain);
      source.start();
    },
    playMusic: (name) => {
      wantedTrack = name;
      if (current?.name === name) return;
      if (isDefined(context)) startTrack(name);
    },
    toggleMute: () => {
      muted = !muted;
      if (isDefined(master)) master.gain.setTargetAtTime(muted ? 0 : 0.8, context.currentTime, 0.05);
      return muted;
    },
    /** Plays a pre-rendered voice line, cutting off any line still speaking and ducking the music under it. */
    say: (name) => {
      if (!isDefined(buffers) || muted) return;
      speaking?.stop();
      const source = context.createBufferSource();
      source.buffer = buffers.voice[name];
      source.connect(voiceGain);
      source.start();
      musicGain.gain.setTargetAtTime(0.18, context.currentTime, 0.05);
      source.onended = () => {
        if (speaking === source) musicGain.gain.setTargetAtTime(0.45, context.currentTime, 0.3);
      };
      speaking = source;
    },
  };
}
