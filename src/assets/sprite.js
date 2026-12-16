import { isDefined } from '../util.js';

let art;
const variants = new Map();

export function setArt(loaded) {
  art = loaded;
}

export function getImage(key) {
  return art.images[key];
}

export function getSheet(key) {
  return art.sheets[key];
}

/**
 * Returns a cached recoloured copy of a sheet image, so per-frame drawing never uses ctx.filter.
 * @param {string} key sheet name
 * @param {string} variant 'flash' for a white silhouette, otherwise a CSS filter string
 * @returns {HTMLCanvasElement | HTMLImageElement}
 */
function getVariant(key, variant) {
  const id = `${key}|${variant}`;
  const cached = variants.get(id);
  if (isDefined(cached)) return cached;
  const source = art.sheets[key].image;
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d');
  if (variant === 'flash') {
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    ctx.filter = variant;
    ctx.drawImage(source, 0, 0);
  }
  variants.set(id, canvas);
  return canvas;
}

/**
 * Picks a frame from an animation.
 * @param {{ frames: number[], fps: number, time: number, loop?: boolean }} animation
 * @returns {number} frame index into the sheet
 */
export function pickFrame({ frames, fps, time, loop = true }) {
  const step = Math.max(0, Math.floor(time * fps));
  return frames[loop ? step % frames.length : Math.min(step, frames.length - 1)];
}

/**
 * Draws one frame of a sheet with its anchor at (x, y).
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ sheet: string, frame: number, x: number, y: number, facing?: number, scale?: number, alpha?: number, flash?: boolean, rotation?: number, tint?: string }} spec
 */
export function drawSprite(ctx, { sheet: key, frame, x, y, facing = 1, scale = 1, alpha = 1, flash = false, rotation = 0, tint }) {
  const sheet = art.sheets[key];
  const [frameWidth, frameHeight] = sheet.frame;
  const column = frame % sheet.columns;
  const row = Math.floor(frame / sheet.columns);
  const flip = sheet.facesRight === false ? -facing : facing;
  const image = flash ? getVariant(key, 'flash') : isDefined(tint) ? getVariant(key, tint) : sheet.image;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (rotation !== 0) ctx.rotate(rotation);
  ctx.scale(flip * scale, scale);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(image, column * frameWidth, row * frameHeight, frameWidth, frameHeight, -sheet.anchor[0], -sheet.anchor[1], frameWidth, frameHeight);
  ctx.restore();
}

/**
 * Tiles an image horizontally with parallax so it scrolls seamlessly.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ image: string, cameraX: number, parallax: number, y: number, scale: number, width: number, offset?: number }} spec
 */
export function drawParallax(ctx, { image: key, cameraX, parallax, y, scale, width, offset = 0 }) {
  const image = art.images[key];
  const tileWidth = Math.round(image.width * scale);
  const shift = Math.round((((cameraX * parallax + offset) % tileWidth) + tileWidth) % tileWidth);
  for (let x = -shift; x < width; x += tileWidth) ctx.drawImage(image, x, Math.round(y), tileWidth, Math.round(image.height * scale));
}

/**
 * Draws a static image with its bottom-centre at (x, y).
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ image: string, x: number, y: number, scale: number, facing?: number }} spec
 */
export function drawProp(ctx, { image: key, x, y, scale, facing = 1 }) {
  const image = art.images[key];
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing * scale, scale);
  ctx.drawImage(image, -image.width / 2, -image.height);
  ctx.restore();
}
