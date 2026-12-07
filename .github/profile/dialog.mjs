import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pixelTextWidth, scaledPixelText } from './pixel-font.mjs';
import { svgDoc } from './theme.mjs';

const WIDTH = 880;
const HEIGHT = 220;
const TEXT_SCALE = 3;
const TEXT_X = 200;
const LINE_TOP = 92;
const LINE_GAP = 28;
const CYCLE_SECONDS = 14;
const TYPING_END = 0.42;
const BOX = '#0D1117';

export const DIALOG_LINES = Object.freeze([
  'HEY, THANKS FOR STOPPING BY!',
  "I'M OPEN TO FREELANCE AND REMOTE WORK,",
  'IN ENGLISH OR PORTUGUESE.',
  'SHALL WE BUILD SOMETHING TOGETHER?',
]);

export const CHOICES = Object.freeze([
  { id: 'email', label: 'EMAIL', selected: true },
  { id: 'linkedin', label: 'LINKEDIN', selected: false },
  { id: 'links', label: 'LINKS', selected: false },
]);

const pct = (value) => `${(value * 100).toFixed(2)}%`;
const png = (dir, file) => `data:image/png;base64,${readFileSync(join(dir, file)).toString('base64')}`;

function typingSchedule(lines) {
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  return lines.reduce(({ start, items }, line) => {
    const end = start + (line.length / total) * TYPING_END;
    return { start: end, items: [...items, { line, start, end }] };
  }, { start: 0, items: [] }).items;
}

function typedLine({ line, start, end }, index) {
  const y = LINE_TOP + index * LINE_GAP;
  const width = pixelTextWidth(line) * TEXT_SCALE + TEXT_SCALE;
  const name = `t${index}`;
  const keyframes = `@keyframes ${name}{0%,${pct(start)}{transform:translateX(0);animation-timing-function:steps(${line.length},end)}${pct(end)},100%{transform:translateX(${width}px)}}`;
  const css = `.${name}{animation:${name} ${CYCLE_SECONDS}s infinite}${keyframes}`;
  const cover = `<rect class="${name}" x="${TEXT_X - 1}" y="${y - 2}" width="${width + 2}" height="${5 * TEXT_SCALE + 4}" fill="${BOX}"/>`;
  return { css, svg: `<g clip-path="url(#lines)">${scaledPixelText(line, TEXT_X, y, '#F0F6FC', TEXT_SCALE)}${cover}</g>` };
}

export function buildDialog({ portraitDir }) {
  const lines = typingSchedule(DIALOG_LINES).map(typedLine);
  const talking = `@keyframes talk{0%{opacity:1}${pct(TYPING_END)},100%{opacity:0}}`;
  const waiting = `@keyframes wait{0%,${pct(TYPING_END + 0.03)}{opacity:0}${pct(TYPING_END + 0.04)},100%{opacity:1}}`;
  const style = [
    '<style>',
    'image{image-rendering:pixelated;image-rendering:crisp-edges}',
    `.talk{animation:talk ${CYCLE_SECONDS}s steps(1,end) infinite}${talking}`,
    '.flap{animation:flap .26s steps(1,end) infinite}@keyframes flap{0%{opacity:1}50%{opacity:0}}',
    `.wait{animation:wait ${CYCLE_SECONDS}s steps(1,end) infinite}${waiting}`,
    '.arrow{animation:arrow .8s steps(1,end) infinite}@keyframes arrow{0%{opacity:1}50%{opacity:0}}',
    ...lines.map((line) => line.css),
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}.talk{opacity:0}rect[class^="t"]{display:none}}',
    '</style>',
  ].join('');
  const mouth = { x: 24 + 41 * 2, y: 26 + 50 * 2 };
  const body = [
    style,
    `<defs><clipPath id="lines"><rect x="${TEXT_X - 2}" y="${LINE_TOP - 4}" width="${WIDTH - TEXT_X - 20}" height="${LINE_GAP * 4}"/></clipPath></defs>`,
    `<rect x="4" y="44" width="${WIDTH - 8}" height="${HEIGHT - 50}" rx="6" fill="${BOX}" stroke="#E6EDF3" stroke-width="4"/>`,
    `<rect x="9" y="49" width="${WIDTH - 18}" height="${HEIGHT - 60}" rx="3" fill="none" stroke="#30363D" stroke-width="1"/>`,
    `<image x="24" y="26" width="152" height="164" href="${png(portraitDir, 'portrait-closed.png')}"/>`,
    `<g class="talk"><image x="${mouth.x}" y="${mouth.y}" width="24" height="10" href="${png(portraitDir, 'mouth-half.png')}"/>`,
    `<g class="flap"><image x="${mouth.x}" y="${mouth.y}" width="24" height="10" href="${png(portraitDir, 'mouth-open.png')}"/></g></g>`,
    scaledPixelText('LUCAS', TEXT_X, 62, '#FACC15', TEXT_SCALE),
    ...lines.map((line) => line.svg),
    `<g class="wait"><g class="arrow">${scaledPixelText('▼', WIDTH - 40, HEIGHT - 34, '#F0F6FC', TEXT_SCALE)}</g></g>`,
  ].join('');
  return svgDoc({ width: WIDTH, height: HEIGHT, label: `Lucas says: ${DIALOG_LINES.join(' ')}`, body });
}

export function buildChoice({ label, selected }) {
  const width = 176;
  const height = 52;
  const border = selected ? '#34D399' : '#30363D';
  const color = selected ? '#F0F6FC' : '#9198A1';
  const arrow = selected
    ? `<g class="arrow">${scaledPixelText('▸', 18, 19, '#34D399', 3)}</g>`
    : '';
  const textX = 40 + Math.max(0, (width - 56 - pixelTextWidth(label) * 3) / 2);
  const body = [
    '<style>.arrow{animation:arrow .8s steps(1,end) infinite}@keyframes arrow{0%{opacity:1}50%{opacity:0}}@media (prefers-reduced-motion:reduce){.arrow{animation:none}}</style>',
    `<rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="6" fill="${BOX}" stroke="${border}" stroke-width="4"/>`,
    arrow,
    scaledPixelText(label, Math.round(textX), 19, color, 3),
  ].join('');
  return svgDoc({ width, height, label, body });
}
