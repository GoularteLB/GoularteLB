import { STRINGS } from './i18n.mjs';
import { pixelTextWidth, scaledPixelText } from './pixel-font.mjs';
import { BLUSH, CREAM, INK, PIXEL_STYLE, bubble, bubbleSize, frameSize, sprite, still } from './bubu.mjs';
import { MONO, PALETTES, SANS, esc, svgDoc } from './theme.mjs';

const SCALE = 2;
const QUEST_WIDTH = 280;
const QUEST_HEADROOM = 62;
const QUEST_CARD = 148;
const SECRET_WIDTH = 466;
const SECRET_HEIGHT = 88;
const STAGE_WIDTH = 880;
const DIALOG_CYCLE = 14;
const MEOW_FROM = 45;

const SECRET_COLORS = Object.freeze({
  dark: { fill: '#140F12', stroke: BLUSH, title: CREAM, detail: BLUSH },
  light: { fill: '#FFF6F4', stroke: '#C0605B', title: '#3B2F2A', detail: '#A04A45' },
});

const text = (x, y, value, { size, color, weight = 400, mono = false }) =>
  `<text x="${x}" y="${y}" font-family="${esc(mono ? MONO : SANS)}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(value)}</text>`;

const style = (...rules) => `<style>${PIXEL_STYLE}${rules.join('')}</style>`;

const dashedLine = (y, width, color = '#8B949E') =>
  Array.from({ length: Math.ceil(width / 10) }, (_, index) =>
    `<rect x="${index * 10}" y="${y}" width="6" height="2" fill="${color}" fill-opacity=".45"/>`).join('');

export function buildBubuIntro(lang) {
  const t = STRINGS[lang];
  const catSize = frameSize('idle', SCALE);
  const lines = t.intro;
  const size = bubbleSize(lines, SCALE);
  const height = Math.max(catSize.height, size.height + 8) + 8;
  const cat = sprite('idle', 6, height - 4 - catSize.height, { scale: SCALE, seconds: 2.2, id: 'b-idle' });
  const bubbleX = catSize.width + 22;
  const speech = bubble(lines, bubbleX, 4, { scale: SCALE, tail: 'left' });
  const width = bubbleX + size.width + 8;
  const body = [style(cat.css), dashedLine(height - 4, width), cat.svg, speech.svg].join('');
  return svgDoc({ width, height, label: t.introLabel, body });
}

function questSegments(x, y, width, color) {
  const count = 12;
  const gap = 3;
  const size = (width - gap * (count - 1)) / count;
  return Array.from({ length: count }, (_, index) =>
    `<rect class="seg" style="animation-delay:${(index * 0.18).toFixed(2)}s" x="${(x + index * (size + gap)).toFixed(2)}" y="${y}" width="${size.toFixed(2)}" height="6" fill="${color}"/>`).join('');
}

function questCard(quest, palette, t, top) {
  const x = 2;
  const width = QUEST_WIDTH - 4;
  const tabWidth = pixelTextWidth(t.questTab) * SCALE + 12;
  return [
    `<rect x="${x}" y="${top + 4}" width="${width}" height="${QUEST_CARD - 4}" fill="#010409" fill-opacity=".35"/>`,
    `<rect x="${x + 1}" y="${top + 1}" width="${width - 2}" height="${QUEST_CARD - 6}" fill="${palette.card}" stroke="${palette.border}" stroke-width="2"/>`,
    `<rect x="16" y="${top - 6}" width="${tabWidth}" height="14" fill="${palette.card}"/>`,
    scaledPixelText(t.questTab, 22, top - 3, palette.next, SCALE),
    ...quest.title.map((line, index) => text(18, top + 40 + index * 22, line, { size: 16, color: palette.title, weight: 700 })),
    text(18, top + 96, quest.sub, { size: 12, color: palette.muted, mono: true }),
    questSegments(18, top + 114, QUEST_WIDTH - 36, palette.next),
  ].join('');
}

function reservedBubu(t) {
  const loaf = frameSize('lie', SCALE, 3);
  const catX = QUEST_WIDTH - 22 - loaf.width;
  const catY = QUEST_HEADROOM + 6 - loaf.height;
  const size = bubbleSize([t.reserved], SCALE);
  const speech = bubble([t.reserved], catX - size.width - 14, 8, { scale: SCALE, tail: 'right' });
  return speech.svg + still('lie', catX, catY, { scale: SCALE, index: 3 });
}

export function buildQuest(index, theme, lang) {
  const palette = PALETTES[theme];
  const t = STRINGS[lang];
  const quest = t.quests[index];
  const withBubu = index === t.quests.length - 1;
  const segCss = '.seg{opacity:.25;animation:seg 2.16s steps(1,end) infinite}@keyframes seg{0%{opacity:1}8.33%,100%{opacity:.25}}@media (prefers-reduced-motion:reduce){.seg{animation:none;opacity:.6}}';
  const body = [
    style(segCss),
    questCard(quest, palette, t, QUEST_HEADROOM),
    withBubu ? reservedBubu(t) : '',
  ].join('');
  const label = `${t.questTab}: ${quest.title.join(' ')}, ${quest.sub}. ${t.questLabel}.${withBubu ? ` ${t.reservedLabel}` : ''}`;
  return svgDoc({ width: QUEST_WIDTH, height: QUEST_HEADROOM + QUEST_CARD, label, body });
}

export function buildSecretAchievement(theme, lang) {
  const colors = SECRET_COLORS[theme];
  const t = STRINGS[lang];
  const { kicker, name, detail } = t.secret;
  const cat = frameSize('alert', SCALE);
  const dashes = `stroke-dasharray="8 6"`;
  const body = [
    style(),
    `<rect x="1" y="1" width="${SECRET_WIDTH - 2}" height="${SECRET_HEIGHT - 2}" rx="12" fill="${colors.fill}" stroke="${colors.stroke}" stroke-width="2" ${dashes}/>`,
    still('alert', 18, SECRET_HEIGHT - 10 - cat.height, { scale: SCALE }),
    scaledPixelText(kicker, 100, 18, colors.stroke, SCALE),
    text(100, 55, name, { size: 17, color: colors.title, weight: 700 }),
    text(100, 75, detail, { size: 13.5, color: colors.detail }),
  ].join('');
  return svgDoc({ width: SECRET_WIDTH, height: SECRET_HEIGHT, label: `${kicker.replace('★ ', '')}: ${name}, ${detail}`, body });
}

export function buildBubuChase(lang) {
  const t = STRINGS[lang];
  const runner = frameSize('run', SCALE);
  const height = runner.height + 10;
  const cat = sprite('run', 0, height - 4 - runner.height, { scale: SCALE, seconds: 0.6, id: 'b-run' });
  const chase = `.chase{animation:chase 9s linear infinite}@keyframes chase{from{transform:translateX(-${runner.width}px)}to{transform:translateX(${STAGE_WIDTH}px)}}@media (prefers-reduced-motion:reduce){.chase{animation:none;transform:translateX(${STAGE_WIDTH / 2}px)}}`;
  const body = [style(cat.css, chase), dashedLine(height - 3, STAGE_WIDTH), `<g class="chase">${cat.svg}</g>`].join('');
  return svgDoc({ width: STAGE_WIDTH, height, label: t.chaseLabel, body });
}

export function buildBubuMeow(lang) {
  const t = STRINGS[lang];
  const lines = [t.meow[0], { text: t.meow[1], soft: true }];
  const size = bubbleSize(lines, SCALE);
  const cat = frameSize('yowl', SCALE);
  const width = size.width + cat.width + 30;
  const height = Math.max(size.height + 14, cat.height + 4);
  const meow = `.meow{opacity:0;animation:meow ${DIALOG_CYCLE}s steps(1,end) infinite}@keyframes meow{0%,${MEOW_FROM}%{opacity:0}${MEOW_FROM + 0.5}%,100%{opacity:1}}@media (prefers-reduced-motion:reduce){.meow{animation:none;opacity:1}}`;
  const speech = bubble(lines, 4, 4, { scale: SCALE, tail: 'right' });
  const body = [
    style(meow),
    `<g class="meow">${speech.svg}</g>`,
    still('yowl', width - cat.width - 2, height - cat.height, { scale: SCALE }),
  ].join('');
  return svgDoc({ width, height, label: t.meowLabel, body });
}

function stars(width, skyHeight) {
  return Array.from({ length: 22 }, (_, index) => {
    const x = (index * 137) % (width - 20) + 10;
    const y = (index * 53) % (skyHeight - 30) + 10;
    const size = index % 4 === 0 ? 3 : 2;
    return `<rect class="tw" style="animation-delay:${((index * 0.37) % 2.4).toFixed(2)}s" x="${x}" y="${y}" width="${size}" height="${size}" fill="#E6EDF3"/>`;
  }).join('');
}

const MOON = ['0011100', '0111110', '1112111', '1111111', '1211121', '0111110', '0011100'];
const MOON_COLORS = Object.freeze({ 1: CREAM, 2: '#D9CBB3' });

function moon(x, y, size) {
  return MOON.flatMap((row, rowIndex) => [...row].flatMap((bit, col) =>
    MOON_COLORS[bit] ? [`<rect x="${x + col * size}" y="${y + rowIndex * size}" width="${size}" height="${size}" fill="${MOON_COLORS[bit]}"/>`] : [])).join('');
}

function snores(x, y) {
  const css = '.z{opacity:0;animation:z 4.5s ease-out infinite}.z1{animation-delay:1.5s}.z2{animation-delay:3s}' +
    '@keyframes z{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(18px,-42px)}}' +
    '@media (prefers-reduced-motion:reduce){.z{animation:none}.z0{opacity:1}}';
  const svg = [0, 1, 2].map((index) => `<g class="z z${index}">${scaledPixelText('Z', x, y, '#A7F3D0', 3)}</g>`).join('');
  return { css, svg };
}

export function buildBubuFooter(lang) {
  const t = STRINGS[lang];
  const height = 200;
  const ground = 36;
  const cat = frameSize('sleep', 3);
  const catX = Math.round((STAGE_WIDTH - cat.width) / 2);
  const catY = height - ground - cat.height + 8;
  const sleeper = sprite('sleep', catX, catY, { scale: 3, seconds: 3.2, id: 'b-sleep' });
  const zzz = snores(catX + cat.width - 30, catY + 6);
  const lines = [t.footer[0], t.footer[1], { text: t.footer[2], soft: true }];
  const twinkle = '.tw{animation:tw 2.4s steps(1,end) infinite}@keyframes tw{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){.tw{animation:none}}';
  const body = [
    style(sleeper.css, twinkle, zzz.css),
    `<rect x="1" y="1" width="${STAGE_WIDTH - 2}" height="${height - 2}" fill="#0B1020" stroke="#1B2440" stroke-width="2"/>`,
    stars(STAGE_WIDTH - 120, height - ground),
    moon(STAGE_WIDTH - 90, 22, 5),
    `<rect x="2" y="${height - ground}" width="${STAGE_WIDTH - 4}" height="${ground - 2}" fill="#141B33"/>`,
    `<rect x="2" y="${height - ground}" width="${STAGE_WIDTH - 4}" height="2" fill="#26304F"/>`,
    sleeper.svg,
    zzz.svg,
    bubble(lines, 24, 24, { scale: SCALE, tail: 'downRight' }).svg,
    text(24, height - 13, t.footerNote, { size: 12, color: '#8B949E', mono: true }),
  ].join('');
  return svgDoc({ width: STAGE_WIDTH, height, label: t.footerLabel, body });
}

export function buildPaw(kind, lang) {
  const t = STRINGS[lang];
  const label = t.paw[kind];
  const icon = kind === 'pet' ? 'love' : 'eat';
  const iconSize = frameSize(icon, 1);
  const height = 48;
  const width = 26 + iconSize.width + pixelTextWidth(label) * SCALE + 18;
  const body = [
    style(),
    `<rect x="3" y="3" width="${width - 3}" height="${height - 3}" fill="#010409" fill-opacity=".45"/>`,
    `<rect x="1" y="1" width="${width - 4}" height="${height - 4}" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>`,
    still(icon, 12, Math.round((height - 3 - iconSize.height) / 2), { scale: 1 }),
    scaledPixelText(label, 20 + iconSize.width, 17, INK, SCALE),
  ].join('');
  return svgDoc({ width, height, label: t.pawLabel[kind], body });
}
