import { bubble, bubbleSize, frameSize, still } from './bubu.mjs';
import { STRINGS } from './i18n.mjs';
import { pixelTextWidth, scaledPixelText } from './pixel-font.mjs';
import { MONO, PALETTES, SANS, esc, svgDoc, textWidth } from './theme.mjs';

const SCALE = 2;
const CARD_WIDTH = 280;
const CARD_GAP = 20;
const ROW_WIDTH = CARD_WIDTH * 3 + CARD_GAP * 2;
const HEADROOM = 62;
const CARD_HEIGHT = 148;
const LOG_WIDTH = 360;
const LOG_HEADROOM = 56;
const LOG_ROW = 60;
const LOG_PAD = 16;
const LOG_TITLE = 14;
const LOG_BAR = 120;
const LOAF_SCALE = 1.5;

const SEGMENT_CSS = '.seg{opacity:.25;animation:seg 2.16s steps(1,end) infinite}@keyframes seg{0%{opacity:1}8.33%,100%{opacity:.25}}@media (prefers-reduced-motion:reduce){.seg{animation:none;opacity:.6}}';

const text = (x, y, value, { size, color, weight = 400, mono = false }) =>
  `<text x="${x}" y="${y}" font-family="${esc(mono ? MONO : SANS)}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(value)}</text>`;

function segments(x, y, width, color) {
  const count = 12;
  const gap = 3;
  const size = (width - gap * (count - 1)) / count;
  return Array.from({ length: count }, (_, index) =>
    `<rect class="seg" style="animation-delay:${(index * 0.18).toFixed(2)}s" x="${(x + index * (size + gap)).toFixed(2)}" y="${y}" width="${size.toFixed(2)}" height="6" fill="${color}"/>`).join('');
}

function windowFrame(x, top, width, height, tab, palette) {
  const tabWidth = pixelTextWidth(tab) * SCALE + 12;
  return [
    `<rect x="${x}" y="${top + 4}" width="${width}" height="${height - 4}" fill="#010409" fill-opacity=".35"/>`,
    `<rect x="${x + 1}" y="${top + 1}" width="${width - 2}" height="${height - 6}" fill="${palette.card}" stroke="${palette.border}" stroke-width="2"/>`,
    `<rect x="${x + 14}" y="${top - 6}" width="${tabWidth}" height="14" fill="${palette.card}"/>`,
    scaledPixelText(tab, x + 20, top - 3, palette.next, SCALE),
  ].join('');
}

function questCard(quest, palette, t, dx) {
  return `<g transform="translate(${dx} 0)">${[
    windowFrame(2, HEADROOM, CARD_WIDTH - 4, CARD_HEIGHT, t.questTab, palette),
    ...quest.title.map((line, index) => text(18, HEADROOM + 40 + index * 22, line, { size: 16, color: palette.title, weight: 700 })),
    text(18, HEADROOM + 96, quest.sub, { size: 12, color: palette.muted, mono: true }),
    segments(18, HEADROOM + 114, CARD_WIDTH - 36, palette.next),
  ].join('')}</g>`;
}

function reservedCat(t, right, headroom, scale) {
  const loaf = frameSize('lie', scale, 3);
  const catX = right - loaf.width;
  const catY = headroom + 6 - loaf.height;
  const size = bubbleSize([t.reserved], SCALE);
  const speech = bubble([t.reserved], catX - size.width - 14, Math.max(4, catY - 6), { scale: SCALE, tail: 'right' });
  return speech.svg + still('lie', catX, catY, { scale, index: 3 });
}

function questsLabel(t) {
  const items = t.quests.map((quest) => `${quest.title.join(' ')}, ${quest.sub}`).join('; ');
  return `${t.questTab}: ${items}. ${t.questLabel}. ${t.reservedLabel}`;
}

export function buildQuestRow(theme, lang) {
  const palette = PALETTES[theme];
  const t = STRINGS[lang];
  const lastX = (CARD_WIDTH + CARD_GAP) * (t.quests.length - 1);
  const body = [
    `<style>${SEGMENT_CSS}</style>`,
    ...t.quests.map((quest, index) => questCard(quest, palette, t, index * (CARD_WIDTH + CARD_GAP))),
    reservedCat(t, lastX + CARD_WIDTH - 22, HEADROOM, SCALE),
  ].join('');
  return svgDoc({ width: ROW_WIDTH, height: HEADROOM + CARD_HEIGHT, label: questsLabel(t), body });
}

function logTitle(quest) {
  const joined = quest.title.join(' ');
  return textWidth(joined, LOG_TITLE) <= LOG_WIDTH - LOG_PAD * 2 - 4 ? [joined] : quest.title;
}

function logRow(quest, palette, top, first) {
  const lines = logTitle(quest);
  const subY = top + 22 + lines.length * 18;
  return [
    first ? '' : `<rect x="${LOG_PAD}" y="${top}" width="${LOG_WIDTH - LOG_PAD * 2}" height="1" fill="${palette.border}"/>`,
    ...lines.map((line, index) => text(LOG_PAD, top + 22 + index * 18, line, { size: LOG_TITLE, color: palette.title, weight: 700 })),
    text(LOG_PAD, subY, quest.sub, { size: 11, color: palette.muted, mono: true }),
    segments(LOG_WIDTH - LOG_PAD - LOG_BAR, subY - 6, LOG_BAR, palette.next),
  ].join('');
}

export function buildQuestLog(theme, lang) {
  const palette = PALETTES[theme];
  const t = STRINGS[lang];
  const rows = t.quests.reduce(({ top, parts }, quest, index) => ({
    top: top + LOG_ROW + (logTitle(quest).length - 1) * 18,
    parts: [...parts, logRow(quest, palette, top, index === 0)],
  }), { top: LOG_HEADROOM + 14, parts: [] });
  const height = rows.top + 10;
  const body = [
    `<style>${SEGMENT_CSS}</style>`,
    windowFrame(2, LOG_HEADROOM, LOG_WIDTH - 4, height - LOG_HEADROOM, `${t.questTab} LOG`, palette),
    ...rows.parts,
    reservedCat(t, LOG_WIDTH - 18, LOG_HEADROOM, LOAF_SCALE),
  ].join('');
  return svgDoc({ width: LOG_WIDTH, height, label: questsLabel(t), body });
}
