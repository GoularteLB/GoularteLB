import { readFileSync } from 'node:fs';
import { STRINGS } from './i18n.mjs';
import { pixelTextWidth, scaledPixelText } from './pixel-font.mjs';
import { MONO, PALETTES, SANS, esc, svgDoc, textWidth } from './theme.mjs';

const CARD_WIDTH = 466;
const PAD = 22;

export const PROJECTS = Object.freeze([
  { id: 'zh', accent: { dark: '#34D399', light: '#1A7F5A' }, name: 'ZH Solution ONE', open: false },
  { id: 'daf', accent: { dark: '#22D3EE', light: '#0E7490' }, name: 'DAF', open: false },
  { id: 'artif', accent: { dark: '#A78BFA', light: '#6D28D9' }, name: 'Artif', open: false },
  { id: 'vaccine', accent: { dark: '#60A5FA', light: '#1D4ED8' }, name: 'Vaccine Control', open: true },
]);

export const ACHIEVEMENTS = Object.freeze([
  { id: 'bpmn', badge: 'camunda.png', name: 'Camunda 8 · BPMN 2.0' },
  { id: 'dmn', badge: 'dmn.png', name: 'Camunda 8 · DMN' },
]);

const text = (x, y, value, { size, color, weight = 400, mono = false }) =>
  `<text x="${x}" y="${y}" font-family="${esc(mono ? MONO : SANS)}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(value)}</text>`;

const box = (width, height, palette, radius = 12) =>
  `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="${palette.card}" stroke="${palette.border}"/>`;

function wrap(value, maxChars) {
  return value.split(' ').reduce((lines, word) => {
    const last = lines[lines.length - 1];
    return last && `${last} ${word}`.length <= maxChars ? [...lines.slice(0, -1), `${last} ${word}`] : [...lines, word];
  }, []);
}

function chipRow(labels, x, y, palette, size = 12) {
  return labels.reduce(({ cx, svg }, label) => {
    const width = Math.round(textWidth(label, size, true) + 16);
    const chip = `<rect x="${cx + 0.5}" y="${y + 0.5}" width="${width}" height="${size + 13}" rx="6" fill="${palette.inner}" stroke="${palette.border}"/>` +
      text(cx + 8, y + size + 5, label, { size, color: palette.text, weight: 500, mono: true });
    return { cx: cx + width + 6, svg: svg + chip };
  }, { cx: x, svg: '' });
}

export function buildPractices(theme, lang = 'en') {
  const palette = PALETTES[theme];
  const t = STRINGS[lang];
  const row = chipRow(t.practices, 0, 0, palette, 13);
  const width = Math.ceil(row.cx);
  return svgDoc({ width, height: 28, label: `${t.practicesLabel}: ${t.practices.join(', ')}`, body: row.svg });
}

export function buildTrainHint(lang = 'en') {
  const t = STRINGS[lang];
  const label = t.hint;
  const scale = 2;
  const gap = 4 * scale;
  const reward = '+10 XP';
  const width = (pixelTextWidth('▸') + 2 + pixelTextWidth(label) + 2 + pixelTextWidth(reward)) * scale + gap * 2;
  const body = [
    '<style>.arrow{animation:arrow 1s steps(1,end) infinite}@keyframes arrow{0%{opacity:1}50%{opacity:0}}@media (prefers-reduced-motion:reduce){.arrow{animation:none}}</style>',
    `<g class="arrow">${scaledPixelText('▸', 0, 3, '#34D399', scale)}</g>`,
    scaledPixelText(label, (pixelTextWidth('▸') + 2) * scale + gap / 2, 3, '#8B949E', scale),
    scaledPixelText(reward, width, 3, '#D29922', scale, 'end'),
  ].join('');
  return svgDoc({ width, height: 16, label: t.hintLabel, body });
}

function projectBadge(open, palette, t) {
  const label = open ? t.source : t.private;
  const width = pixelTextWidth(label) * 2 + 18;
  const x = CARD_WIDTH - PAD - width;
  const style = open
    ? { fill: palette.accentBg, stroke: palette.accentBorder, color: palette.accentText }
    : { fill: palette.card, stroke: palette.border, color: palette.muted };
  return `<rect x="${x}" y="17" width="${width}" height="22" fill="${style.fill}" stroke="${style.stroke}" stroke-width="2"/>` +
    scaledPixelText(label, x + 9, 23, style.color, 2);
}

export function buildProject(project, theme, lang = 'en') {
  const palette = PALETTES[theme];
  const t = STRINGS[lang];
  const copy = t.projects[project.id];
  const accent = project.accent[theme];
  const height = 206;
  const lines = wrap(copy.desc, 52);
  const segments = Array.from({ length: 24 }, (_, index) => {
    const width = (CARD_WIDTH - PAD * 2 - 23 * 2) / 24;
    return `<rect x="${(PAD + index * (width + 2)).toFixed(2)}" y="${height - 26}" width="${width.toFixed(2)}" height="4" fill="${index < 6 ? accent : palette.border}"/>`;
  }).join('');
  const body = [
    box(CARD_WIDTH, height, palette),
    scaledPixelText(copy.kicker, PAD, 23, accent, 2),
    projectBadge(project.open, palette, t),
    text(PAD, 74, project.name, { size: 22, color: palette.title, weight: 700 }),
    ...lines.map((line, index) => text(PAD, 100 + index * 21, line, { size: 14.5, color: palette.muted })),
    chipRow(copy.chips, PAD, 142, palette).svg,
    segments,
  ].join('');
  const status = project.open ? t.sourceLabel : t.privateLabel;
  return svgDoc({ width: CARD_WIDTH, height, label: `${project.name}: ${copy.desc} ${status}.`, body });
}

export function buildAchievement(achievement, theme, badgePath, lang = 'en') {
  const palette = PALETTES[theme];
  const t = STRINGS[lang];
  const detail = t.achievements[achievement.id];
  const height = 88;
  const badge = readFileSync(badgePath).toString('base64');
  const body = [
    box(CARD_WIDTH, height, palette),
    `<image x="20" y="16" width="56" height="56" href="data:image/png;base64,${badge}"/>`,
    scaledPixelText(t.unlocked, 92, 18, palette.next, 2),
    text(92, 55, achievement.name, { size: 17, color: palette.title, weight: 700 }),
    text(92, 75, detail, { size: 13.5, color: palette.muted }),
  ].join('');
  return svgDoc({ width: CARD_WIDTH, height, label: `${t.unlockedLabel}: ${achievement.name}, ${detail}`, body });
}

export function buildLangButton(lang) {
  const label = STRINGS[lang].langButton;
  const scale = 2;
  const width = (pixelTextWidth(`▸ ${label}`)) * scale + 20;
  const body = [
    `<rect x="1" y="1" width="${width - 2}" height="24" rx="4" fill="none" stroke="#8B949E" stroke-opacity=".5" stroke-width="2"/>`,
    scaledPixelText(`▸ ${label}`, 10, 8, '#8B949E', scale),
  ].join('');
  return svgDoc({ width, height: 26, label: lang === 'en' ? 'Ler em português' : 'Read in English', body });
}
