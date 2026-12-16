import { BLUSH, CREAM, INK, PIXEL_STYLE, frameSize, still } from './bubu.mjs';
import { STRINGS } from './i18n.mjs';
import { pixelTextWidth, scaledPixelText } from './pixel-font.mjs';
import { MONO, PALETTES, SANS, esc, svgDoc, textWidth } from './theme.mjs';

const WIDTH = 440;
const HEIGHT = 406;
const PAD = 28;
const PILL_Y = 146;
const CHIPS_Y = 190;
const WINDOW_Y = 230;
const PARTY_Y = 322;
const PARTY_BOX = 56;
const MOOD_FRAMES = Object.freeze({ idle: 'idle', sleep: 'sleep', pet: 'love', treat: 'eat' });
const PARTY_BLUSH = Object.freeze({ dark: BLUSH, light: '#A8443F' });

const text = (x, y, value, { size, color, weight = 400, mono = false, spacing = 0, anchor = 'start' }) =>
  `<text x="${x}" y="${y}" font-family="${esc(mono ? MONO : SANS)}" font-size="${size}" font-weight="${weight}" fill="${color}"` +
  `${spacing ? ` letter-spacing="${spacing}"` : ''}${anchor === 'start' ? '' : ` text-anchor="${anchor}"`}>${esc(value)}</text>`;

const rect = (x, y, width, height, { fill, stroke, radius = 0 }) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}"${stroke ? ` stroke="${stroke}"` : ''}/>`;

function statusPill(night, palette, t) {
  const label = night ? t.sleeping : t.available;
  const width = Math.round(textWidth(label, 15) + 44);
  const y = PILL_Y;
  const style = night
    ? { fill: palette.inner, stroke: palette.border, dot: palette.idle, color: palette.text }
    : { fill: palette.accentBg, stroke: palette.accentBorder, dot: palette.accent, color: palette.accentText };
  return rect(PAD + 0.5, y + 0.5, width, 34, { fill: style.fill, stroke: style.stroke, radius: 17 }) +
    `<circle cx="${PAD + 19}" cy="${y + 17.5}" r="4" fill="${style.dot}"/>` +
    text(PAD + 32, y + 23, label, { size: 15, color: style.color, weight: 500 });
}

function chips(palette, t) {
  const y = CHIPS_Y;
  return t.chips.reduce(({ x, svg }, label) => {
    const width = Math.round(textWidth(label, 13, true) + 18);
    const chip = rect(x + 0.5, y + 0.5, width, 27, { fill: palette.inner, stroke: palette.border, radius: 6 }) +
      text(x + 9, y + 18, label, { size: 13, color: palette.text, weight: 500, mono: true });
    return { x: x + width + 6, svg: svg + chip };
  }, { x: PAD, svg: '' }).svg;
}

function menuWindow({ level, xp, progress, next, night }, palette, t) {
  const x = PAD;
  const y = WINDOW_Y;
  const width = WIDTH - PAD * 2;
  const height = 78;
  const inner = width - 32;
  const barY = y + 34;
  const filled = Math.max(4, Math.round((inner - 4) * progress));
  const tip = night ? '' : `<rect class="tip" x="${x + 18 + filled - 4}" y="${barY + 2}" width="4" height="10" fill="${palette.tip}"/>`;
  return [
    rect(x + 1.5, y + 1.5, width - 3, height - 3, { fill: palette.window, stroke: palette.windowBorder, radius: 6 }).replace('/>', ' stroke-width="3"/>'),
    rect(x + 4.5, y + 4.5, width - 9, height - 9, { fill: 'none', stroke: palette.border, radius: 3 }),
    scaledPixelText('LV', x + 16, y + 14, palette.muted, 2),
    scaledPixelText(level, x + 40, y + 14, palette.title, 2),
    scaledPixelText(xp, x + width - 16, y + 14, palette.title, 2, 'end'),
    scaledPixelText('EXP', x + width - 16 - (pixelTextWidth(xp) + 4) * 2, y + 14, palette.muted, 2, 'end'),
    rect(x + 16, barY, inner, 14, { fill: palette.border }),
    rect(x + 18, barY + 2, inner - 4, 10, { fill: palette.track }),
    rect(x + 18, barY + 2, filled, 10, { fill: palette.accent }),
    tip,
    scaledPixelText('NEXT LV UP', x + 16, y + 56, palette.muted, 2),
    scaledPixelText(next, x + width - 16, y + 56, palette.next, 2, 'end'),
  ].join('');
}

function partyBar(x, y, label, fill, value, color, palette) {
  const barX = x + 54;
  const barWidth = WIDTH - PAD - barX - 64;
  return [
    scaledPixelText(label, x, y, palette.muted, 2),
    rect(barX, y - 1, barWidth, 12, { fill: palette.border }),
    rect(barX + 2, y + 1, Math.round((barWidth - 4) * fill), 8, { fill: color }),
    scaledPixelText(value, WIDTH - PAD, y, color, 2, 'end'),
  ].join('');
}

function party(bubuMood, theme, palette, t) {
  const blush = PARTY_BLUSH[theme];
  const frame = MOOD_FRAMES[bubuMood];
  const cat = frameSize(frame, 1);
  const boxX = PAD;
  const catX = boxX + Math.round((PARTY_BOX - cat.width) / 2);
  const catY = PARTY_Y + PARTY_BOX - 3 - cat.height;
  const infoX = boxX + PARTY_BOX + 14;
  const sleeping = bubuMood === 'sleep';
  return [
    rect(boxX + 1, PARTY_Y + 1, PARTY_BOX - 2, PARTY_BOX - 2, { fill: CREAM, stroke: INK }).replace('/>', ' stroke-width="2"/>'),
    still(frame, catX, catY, { scale: 1 }),
    scaledPixelText('BUBU', infoX, PARTY_Y + 2, palette.title, 2),
    scaledPixelText('LV 99', infoX + 44, PARTY_Y + 2, blush, 2),
    partyBar(infoX, PARTY_Y + 22, t.party.hunger, 1, t.party.always, blush, palette),
    partyBar(infoX, PARTY_Y + 40, t.party.sleep, sleeping ? 0.95 : 0.4, sleeping ? 'ZZZ' : 'OK', palette.accentText, palette),
  ].join('');
}

export function buildCard({ theme, lang = 'en', level, xp, progress, next, toolLabel, night, bubuMood = 'idle' }) {
  const palette = PALETTES[theme];
  const t = STRINGS[lang];
  if (!palette) throw new Error(`Tema desconhecido: ${theme}`);
  const body = [
    rect(0.5, 0.5, WIDTH - 1, HEIGHT - 1, { fill: palette.card, stroke: palette.border, radius: 12 }),
    text(PAD, PAD + 13, 'SOFTWARE ENGINEER', { size: 13, color: palette.muted, weight: 700, mono: true, spacing: 1.5 }),
    scaledPixelText('LUCAS', PAD, 60, palette.title, 7),
    text(PAD, 126, t.tagline, { size: 16, color: palette.text }),
    statusPill(night, palette, t),
    chips(palette, t),
    menuWindow({ level, xp, progress, next, night }, palette, t),
    party(bubuMood, theme, palette, t),
  ].join('');
  const style = `<style>${PIXEL_STYLE}` + '.tip{animation:tip 1s steps(2,end) infinite}@keyframes tip{50%{opacity:0}}@media (prefers-reduced-motion:reduce){.tip{animation:none}}</style>';
  const status = night ? t.statusNight : t.statusDay(toolLabel);
  return svgDoc({
    width: WIDTH,
    height: HEIGHT,
    label: `${t.cardLabel(level, xp, status)}. ${t.bubuLabel(t.bubuMood[bubuMood])}`,
    body: style + body,
  });
}
