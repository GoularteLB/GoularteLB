import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pixelTextWidth, scaledPixelText } from './pixel-font.mjs';
import { STRINGS } from './i18n.mjs';
import { svgDoc } from './theme.mjs';

const CYCLE_SECONDS = 14;
const TYPING_END = 0.42;
const BOX = '#0D1117';
const PORTRAIT = Object.freeze({ width: 76, height: 82, mouthX: 41, mouthY: 50, mouthWidth: 12, mouthHeight: 5 });

const DESKTOP = Object.freeze({
  width: 880, textScale: 3, textX: 200, lineTop: 92, lineGap: 28, boxTop: 44,
  portrait: { x: 24, y: 26, scale: 2 }, name: { x: 200, y: 62, scale: 3 }, bottom: 29, arrow: { right: 40, up: 34 },
});

const MOBILE = Object.freeze({
  width: 360, textScale: 2, textX: 22, lineTop: 118, lineGap: 20, boxTop: 30,
  portrait: { x: 20, y: 14, scale: 1 }, name: { x: 112, y: 62, scale: 3 }, bottom: 34, arrow: { right: 30, up: 26 },
});

export const CHOICES = Object.freeze([
  { id: 'email', label: 'EMAIL', selected: true },
  { id: 'linkedin', label: 'LINKEDIN', selected: false },
  { id: 'links', label: 'LINKS', selected: false },
]);

const pct = (value) => `${(value * 100).toFixed(2)}%`;
const png = (dir, file) => `data:image/png;base64,${readFileSync(join(dir, file)).toString('base64')}`;

export function wrapPixelText(lines, maxWidth) {
  const words = lines.join(' ').split(' ').filter(Boolean);
  return words.reduce((wrapped, word) => {
    if (pixelTextWidth(word) > maxWidth) throw new Error(`A palavra "${word}" não cabe na caixa de diálogo`);
    const last = wrapped[wrapped.length - 1];
    const joined = last === undefined ? word : `${last} ${word}`;
    return last !== undefined && pixelTextWidth(joined) <= maxWidth
      ? [...wrapped.slice(0, -1), joined]
      : [...wrapped, word];
  }, []);
}

function typingSchedule(lines) {
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  return lines.reduce(({ start, items }, line) => {
    const end = start + (line.length / total) * TYPING_END;
    return { start: end, items: [...items, { line, start, end }] };
  }, { start: 0, items: [] }).items;
}

const typedLine = (layout) => ({ line, start, end }, index) => {
  const { textScale, textX, lineTop, lineGap } = layout;
  const y = lineTop + index * lineGap;
  const width = pixelTextWidth(line) * textScale + textScale;
  const name = `t${index}`;
  const keyframes = `@keyframes ${name}{0%,${pct(start)}{transform:translateX(0);animation-timing-function:steps(${line.length},end)}${pct(end)},100%{transform:translateX(${width}px)}}`;
  const css = `.${name}{animation:${name} ${CYCLE_SECONDS}s infinite}${keyframes}`;
  const cover = `<rect class="${name}" x="${textX - 1}" y="${y - 2}" width="${width + 2}" height="${5 * textScale + 4}" fill="${BOX}"/>`;
  return { css, svg: `<g clip-path="url(#lines)">${scaledPixelText(line, textX, y, '#F0F6FC', textScale)}${cover}</g>` };
};

function dialogStyle(lines) {
  const talking = `@keyframes talk{0%{opacity:1}${pct(TYPING_END)},100%{opacity:0}}`;
  const waiting = `@keyframes wait{0%,${pct(TYPING_END + 0.03)}{opacity:0}${pct(TYPING_END + 0.04)},100%{opacity:1}}`;
  return [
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
}

function portrait(portraitDir, { x, y, scale }) {
  const mouthX = x + PORTRAIT.mouthX * scale;
  const mouthY = y + PORTRAIT.mouthY * scale;
  const mouth = (file) => `<image x="${mouthX}" y="${mouthY}" width="${PORTRAIT.mouthWidth * scale}" height="${PORTRAIT.mouthHeight * scale}" href="${png(portraitDir, file)}"/>`;
  return [
    `<image x="${x}" y="${y}" width="${PORTRAIT.width * scale}" height="${PORTRAIT.height * scale}" href="${png(portraitDir, 'portrait-closed.png')}"/>`,
    `<g class="talk">${mouth('mouth-half.png')}<g class="flap">${mouth('mouth-open.png')}</g></g>`,
  ].join('');
}

function renderDialog(layout, rawLines, portraitDir, label) {
  const { width, textScale, textX, lineTop, lineGap, boxTop, name, bottom, arrow } = layout;
  const lines = typingSchedule(rawLines).map(typedLine(layout));
  const height = lineTop + (rawLines.length - 1) * lineGap + 5 * textScale + bottom;
  const body = [
    dialogStyle(lines),
    `<defs><clipPath id="lines"><rect x="${textX - 2}" y="${lineTop - 4}" width="${width - textX - 20}" height="${lineGap * rawLines.length}"/></clipPath></defs>`,
    `<rect x="4" y="${boxTop}" width="${width - 8}" height="${height - boxTop - 6}" rx="6" fill="${BOX}" stroke="#E6EDF3" stroke-width="4"/>`,
    `<rect x="9" y="${boxTop + 5}" width="${width - 18}" height="${height - boxTop - 16}" rx="3" fill="none" stroke="#30363D" stroke-width="1"/>`,
    portrait(portraitDir, layout.portrait),
    scaledPixelText('LUCAS', name.x, name.y, '#FACC15', name.scale),
    ...lines.map((line) => line.svg),
    `<g class="wait"><g class="arrow">${scaledPixelText('▼', width - arrow.right, height - arrow.up, '#F0F6FC', textScale)}</g></g>`,
  ].join('');
  return svgDoc({ width, height, label, body });
}

export function buildDialog({ portraitDir, lang = 'en' }) {
  const t = STRINGS[lang];
  return renderDialog(DESKTOP, t.dialog, portraitDir, t.dialogLabel);
}

export function buildMobileDialog({ portraitDir, lang = 'en' }) {
  const t = STRINGS[lang];
  const maxWidth = Math.floor((MOBILE.width - MOBILE.textX * 2) / MOBILE.textScale);
  return renderDialog(MOBILE, wrapPixelText(t.dialog, maxWidth), portraitDir, t.dialogLabel);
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
