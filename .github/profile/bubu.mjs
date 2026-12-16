import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pixelTextWidth, scaledPixelText } from './pixel-font.mjs';

export const BUBU_DIR = join(import.meta.dirname, '../../images/desk/bubu');

export const INK = '#3B2F2A';
export const CREAM = '#F3E9D8';
export const INK_SOFT = '#7A6658';
export const BLUSH = '#E8A3A0';

const FRAME_COUNTS = Object.freeze({ idle: 4, run: 6, sleep: 4, love: 1, eat: 1, alert: 1, yowl: 1 });
const GLYPH_HEIGHT = 5;
const ACCENT_ROOM = 2;
const LINE_GAP = 4;
const BUBBLE_PAD = 10;
const SHADOW = 3;
const TAIL = 8;
const DENSITY = Object.freeze({ sleep: 6 });
const DEFAULT_DENSITY = 4;

const cache = new Map();

function loadFrame(name, index) {
  const key = `${name}-${index}`;
  if (!cache.has(key)) {
    const bytes = readFileSync(join(BUBU_DIR, `${key}.png`));
    const density = DENSITY[name] ?? DEFAULT_DENSITY;
    cache.set(key, Object.freeze({
      uri: `data:image/png;base64,${bytes.toString('base64')}`,
      width: bytes.readUInt32BE(16) / density,
      height: bytes.readUInt32BE(20) / density,
    }));
  }
  return cache.get(key);
}

export function frameSize(name, scale = 1, index = 0) {
  const { width, height } = loadFrame(name, index);
  return { width: width * scale, height: height * scale };
}

const imageTag = (frame, x, y, scale, attrs = '') =>
  `<image${attrs} x="${x}" y="${y}" width="${frame.width * scale}" height="${frame.height * scale}" href="${frame.uri}"/>`;

export function still(name, x, y, { scale = 2, index = 0 } = {}) {
  return imageTag(loadFrame(name, index), x, y, scale);
}

export function sprite(name, x, y, { scale = 2, seconds, id }) {
  const count = FRAME_COUNTS[name];
  if (!count) throw new Error(`Sprite desconhecido: ${name}`);
  const slot = 100 / count;
  const css = [
    `.${id}{opacity:0;animation:${id} ${seconds}s steps(1,end) infinite}`,
    `@keyframes ${id}{0%{opacity:1}${slot.toFixed(2)}%,100%{opacity:0}}`,
    `@media (prefers-reduced-motion:reduce){.${id}{animation:none}.${id}.f0{opacity:1}}`,
  ].join('');
  const svg = Array.from({ length: count }, (_, index) => {
    const delay = ((seconds / count) * index).toFixed(3);
    return imageTag(loadFrame(name, index), x, y, scale, ` class="${id} f${index}" style="animation-delay:${delay}s"`);
  }).join('');
  return { css, svg };
}

const lineHeight = (scale) => (GLYPH_HEIGHT + ACCENT_ROOM + LINE_GAP) * scale;

export function bubbleSize(lines, scale = 2) {
  const widest = Math.max(...lines.map((line) => pixelTextWidth(line.text ?? line)));
  return {
    width: widest * scale + BUBBLE_PAD * 2,
    height: lines.length * lineHeight(scale) - LINE_GAP * scale + BUBBLE_PAD * 2,
  };
}

function tailShape(tail, x, y, width, height) {
  const shapes = {
    left: [[x, y + 10], [x - TAIL, y + 15], [x, y + 20]],
    right: [[x + width, y + 10], [x + width + TAIL, y + 15], [x + width, y + 20]],
    downLeft: [[x + 14, y + height], [x + 14, y + height + TAIL], [x + 24, y + height]],
    downRight: [[x + width - 14, y + height], [x + width - 14, y + height + TAIL], [x + width - 24, y + height]],
  };
  const points = shapes[tail];
  return points ? `<polygon points="${points.map((point) => point.join(',')).join(' ')}" fill="${INK}"/>` : '';
}

export function bubble(lines, x, y, { scale = 2, tail = 'left' } = {}) {
  const { width, height } = bubbleSize(lines, scale);
  const text = lines.map((line, index) => {
    const value = line.text ?? line;
    const color = line.soft ? INK_SOFT : INK;
    return scaledPixelText(value, x + BUBBLE_PAD, y + BUBBLE_PAD + ACCENT_ROOM * scale + index * lineHeight(scale), color, scale);
  }).join('');
  const svg = [
    `<rect x="${x + SHADOW}" y="${y + SHADOW}" width="${width}" height="${height}" fill="#010409" fill-opacity=".45"/>`,
    tailShape(tail, x, y, width, height),
    `<rect x="${x + 1}" y="${y + 1}" width="${width - 2}" height="${height - 2}" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>`,
    text,
  ].join('');
  return { svg, width, height };
}

