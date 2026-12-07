import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { esc } from './theme.mjs';

const WIDTH = 187;
const HEIGHT = 203;
const SCALE = 2;

const GLYPHS = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111',
  2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
  6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '+': '000010111010000', '#': '101111101111101', '.': '000000000000010', ' ': '000000000000000',
};

const PARTS = {
  handLeft: { file: 'hand-left.png', x: 93, y: 109 },
  handRight: { file: 'hand-right.png', x: 100, y: 101 },
  eyes: { file: 'eyes.png', x: 85, y: 74 },
};

const STEAM_X = [71, 74, 77];
const BALLOON = { x: 104, y: 20, height: 17 };

const dataUri = (dir, file) => `data:image/png;base64,${readFileSync(join(dir, file)).toString('base64')}`;

function pixelText(value, x, y, color) {
  return [...value.toUpperCase()].flatMap((char, index) => {
    const glyph = GLYPHS[char] ?? GLYPHS[' '];
    return [...glyph].flatMap((bit, cell) =>
      bit === '1' ? [`<rect x="${x + index * 4 + (cell % 3)}" y="${y + Math.floor(cell / 3)}" width="1" height="1" fill="${color}"/>`] : [],
    );
  }).join('');
}

function typingKeyframes(name, phase) {
  const steps = Array.from({ length: 16 }, (_, step) => {
    const visible = step < 12 && step % 2 === phase;
    return `${(step * 6.25).toFixed(2)}%{opacity:${visible ? 1 : 0}}`;
  });
  return `@keyframes ${name}{${steps.join('')}100%{opacity:0}}`;
}

function balloon(toolLabel, gain) {
  const top = `+${gain} XP`;
  const width = Math.max(top.length, toolLabel.length) * 4 + 5;
  const { x, y, height } = BALLOON;
  const frame = [
    [x, y, width, height, '#0D1117'], [x, y, width, 1, '#34D399'], [x, y + height - 1, width, 1, '#34D399'],
    [x, y, 1, height, '#34D399'], [x + width - 1, y, 1, height, '#34D399'],
    [x + 3, y + height, 2, 1, '#34D399'], [x + 2, y + height + 1, 1, 1, '#34D399'],
  ].map(([rx, ry, rw, rh, fill]) => `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${fill}"/>`);
  return `<g class="xp">${frame.join('')}${pixelText(top, x + 3, y + 3, '#FACC15')}${pixelText(toolLabel, x + 3, y + 9, '#A7F3D0')}</g>`;
}

const DAY_CSS = [
  '.kl,.kr{opacity:0;animation:4s steps(1,end) infinite}.kl{animation-name:kl}.kr{animation-name:kr}',
  typingKeyframes('kl', 0),
  typingKeyframes('kr', 1),
  '.blink{opacity:0;animation:blink 5s steps(1,end) infinite}',
  '@keyframes blink{0%{opacity:0}92%{opacity:1}95%{opacity:0}100%{opacity:0}}',
  '.st{opacity:0;animation:st 2.4s linear infinite}.s1{animation-delay:.8s}.s2{animation-delay:1.6s}',
  '@keyframes st{0%{opacity:0;transform:translate(0,0)}15%{opacity:.9}50%{transform:translate(1px,-6px)}100%{opacity:0;transform:translate(0,-13px)}}',
  '.xp{opacity:0;animation:xp 6s ease-out infinite}',
  '@keyframes xp{0%{opacity:0;transform:translate(0,4px)}8%{opacity:1;transform:translate(0,0)}70%{opacity:1;transform:translate(0,0)}82%,100%{opacity:0;transform:translate(0,-4px)}}',
].join('');

const NIGHT_CSS = [
  '.z{opacity:0;animation:z 4.5s ease-out infinite}.z1{animation-delay:1.5s}.z2{animation-delay:3s}',
  '@keyframes z{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(12px,-26px)}}',
].join('');

const SHARED_CSS = [
  'image{image-rendering:pixelated;image-rendering:crisp-edges}',
  '.glow{animation:glow 3s ease-in-out infinite alternate}@keyframes glow{from{opacity:.35}to{opacity:.85}}',
  '.led{animation:led 1.7s steps(1,end) infinite}',
  '@keyframes led{0%{opacity:1}40%{opacity:.35}48%{opacity:1}70%{opacity:.5}76%{opacity:1}}',
  '@media (prefers-reduced-motion:reduce){*{animation:none!important}.xp{opacity:1}}',
].join('');

const image = (dir, part, className) =>
  `<image class="${className}" x="${part.x}" y="${part.y}" href="${dataUri(dir, part.file)}"/>`;

function dayLayers(dir, toolLabel, gain) {
  const steam = STEAM_X.map((x, index) =>
    `<g class="st s${index}"><rect x="${x}" y="119" width="1" height="3" fill="#F0F6FC"/><rect x="${x + 1}" y="116" width="1" height="2" fill="#F0F6FC"/></g>`,
  ).join('');
  return image(dir, PARTS.eyes, 'blink') + image(dir, PARTS.handLeft, 'kl') + image(dir, PARTS.handRight, 'kr') + steam + balloon(toolLabel, gain);
}

const nightLayers = () =>
  [0, 1, 2].map((index) => `<g class="z z${index}"><g transform="translate(106 50) scale(2)">${pixelText('Z', 0, 0, '#A7F3D0')}</g></g>`).join('');

export function buildDesk({ assetsDir, toolLabel, gain, night }) {
  const label = night ? 'Pixel art Lucas asleep at his desk' : `Pixel art Lucas at his computer, practicing ${toolLabel}`;
  const base = night ? 'base-night.png' : 'base.png';
  const body = [
    `<style>${SHARED_CSS}${night ? NIGHT_CSS : DAY_CSS}</style>`,
    '<defs><radialGradient id="g"><stop offset="0" stop-color="#6EE7B7" stop-opacity=".6"/><stop offset="1" stop-color="#34D399" stop-opacity="0"/></radialGradient></defs>',
    `<image width="${WIDTH}" height="${HEIGHT}" href="${dataUri(assetsDir, base)}"/>`,
    '<ellipse class="glow" cx="158" cy="76" rx="15" ry="18" fill="url(#g)"/>',
    '<rect class="led" x="152" y="144" width="2" height="14" fill="#86EFAC"/>',
    night ? nightLayers() : dayLayers(assetsDir, toolLabel, gain),
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH * SCALE}" height="${HEIGHT * SCALE}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><title>${esc(label)}</title>${body}</svg>\n`;
}
