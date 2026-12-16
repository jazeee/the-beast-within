import { images, sheets, sounds, music } from './manifest.js';

const base = `${import.meta.env.BASE_URL}media/`;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load ${file}`));
    image.src = base + file;
  });
}

/**
 * Loads every image and sheet, reporting progress as a 0..1 ratio.
 * @param {(progress: number) => void} onProgress
 * @returns {Promise<{ images: Record<string, HTMLImageElement>, sheets: Record<string, object> }>}
 */
export async function loadArt(onProgress) {
  const entries = [...Object.entries(images).map(([key, file]) => ({ key, file, kind: 'image' })), ...Object.entries(sheets).map(([key, spec]) => ({ key, file: spec.file, kind: 'sheet', spec }))];
  let done = 0;
  const loaded = await Promise.all(
    entries.map(async (entry) => {
      const image = await loadImage(entry.file);
      done++;
      onProgress(done / entries.length);
      return { ...entry, image };
    }),
  );
  const art = { images: {}, sheets: {} };
  for (const entry of loaded) {
    if (entry.kind === 'image') {
      art.images[entry.key] = entry.image;
    } else {
      const [frameWidth, frameHeight] = entry.spec.frame;
      art.sheets[entry.key] = { ...entry.spec, image: entry.image, columns: Math.floor(entry.image.width / frameWidth), rows: Math.floor(entry.image.height / frameHeight) };
    }
  }
  return art;
}

/**
 * Fetches and decodes every sound effect and music track.
 * @param {AudioContext} context
 * @returns {Promise<{ sfx: Record<string, AudioBuffer>, music: Record<string, AudioBuffer> }>}
 */
export async function loadAudio(context) {
  const decode = async (file) => context.decodeAudioData(await (await fetch(base + file)).arrayBuffer());
  const [sfxBuffers, musicBuffers] = await Promise.all([Promise.all(sounds.map((name) => decode(`audio/sfx-${name}.mp3`))), Promise.all(music.map((name) => decode(`audio/music-${name}.mp3`)))]);
  return {
    sfx: Object.fromEntries(sounds.map((name, index) => [name, sfxBuffers[index]])),
    music: Object.fromEntries(music.map((name, index) => [name, musicBuffers[index]])),
  };
}
