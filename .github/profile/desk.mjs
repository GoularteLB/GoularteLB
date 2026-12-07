import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pixelText } from './pixel-font.mjs';
import { TIME_ZONE } from './state.mjs';
import { esc } from './theme.mjs';

const HEIGHT = 203;
export const SCENE_SCALE = 2;

export const SCENES = Object.freeze({
  regular: {
    dir: '',
    width: 187,
    handLeft: { file: 'hand-left.png', x: 93, y: 109 },
    handRight: { file: 'hand-right.png', x: 100, y: 101 },
    eyes: { file: 'eyes.png', x: 85, y: 74 },
    steam: { xs: [71, 74, 77], y: 116 },
    glow: { cx: 158, cy: 76 },
    led: { x: 152, y: 144 },
    balloon: { x: 104, y: 20 },
    sleep: { x: 106, y: 50 },
    lights: false,
  },
  christmas: {
    dir: 'christmas',
    width: 194,
    handLeft: { file: 'hand-left.png', x: 97, y: 111 },
    handRight: { file: 'hand-right.png', x: 107, y: 99 },
    eyes: { file: 'eyes.png', x: 92, y: 78 },
    steam: { xs: [81, 84, 87], y: 117 },
    glow: { cx: 164, cy: 76 },
    led: null,
    balloon: { x: 112, y: 16 },
    sleep: { x: 112, y: 44 },
    lights: true,
  },
});

const BALLOON_HEIGHT = 17;

export function sceneFor(date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, month: 'numeric', day: 'numeric' }).formatToParts(date);
  const month = Number(parts.find((part) => part.type === 'month').value);
  const day = Number(parts.find((part) => part.type === 'day').value);
  const festive = month === 12 || (month === 1 && day <= 6);
  return festive ? SCENES.christmas : SCENES.regular;
}

const dataUri = (dir, file) => `data:image/png;base64,${readFileSync(join(dir, file)).toString('base64')}`;

function typingKeyframes(name, phase) {
  const steps = Array.from({ length: 16 }, (_, step) => {
    const visible = step < 12 && step % 2 === phase;
    return `${(step * 6.25).toFixed(2)}%{opacity:${visible ? 1 : 0}}`;
  });
  return `@keyframes ${name}{${steps.join('')}100%{opacity:0}}`;
}

function balloon({ x, y }, toolLabel, gain) {
  const top = `+${gain} XP`;
  const width = Math.max(top.length, toolLabel.length) * 4 + 5;
  const height = BALLOON_HEIGHT;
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
  '.la,.lb{animation:1.6s steps(1,end) infinite}.la{animation-name:la}.lb{animation-name:lb}',
  '@keyframes la{0%{opacity:1}50%{opacity:0}}@keyframes lb{0%{opacity:0}50%{opacity:1}}',
  '@media (prefers-reduced-motion:reduce){*{animation:none!important}.xp{opacity:1}.lb{opacity:0}}',
].join('');

const image = (dir, part, className) =>
  `<image class="${className}" x="${part.x}" y="${part.y}" href="${dataUri(dir, part.file)}"/>`;

function dayLayers(dir, scene, toolLabel, gain) {
  const { xs, y } = scene.steam;
  const steam = xs.map((x, index) =>
    `<g class="st s${index}"><rect x="${x}" y="${y + 3}" width="1" height="3" fill="#F0F6FC"/><rect x="${x + 1}" y="${y}" width="1" height="2" fill="#F0F6FC"/></g>`,
  ).join('');
  return image(dir, scene.eyes, 'blink') + image(dir, scene.handLeft, 'kl') + image(dir, scene.handRight, 'kr') + steam + balloon(scene.balloon, toolLabel, gain);
}

const nightLayers = ({ x, y }) =>
  [0, 1, 2].map((index) => `<g class="z z${index}"><g transform="translate(${x} ${y}) scale(2)">${pixelText('Z', 0, 0, '#A7F3D0')}</g></g>`).join('');

const lightLayers = (dir, scene) =>
  scene.lights
    ? `<image class="la" href="${dataUri(dir, 'lights-a.png')}"/><image class="lb" href="${dataUri(dir, 'lights-b.png')}"/>`
    : '';

export function buildDesk({ assetsDir, scene, toolLabel, gain, night }) {
  const dir = join(assetsDir, scene.dir);
  const label = night ? 'Pixel art Lucas asleep at his desk' : `Pixel art Lucas at his computer, practicing ${toolLabel}`;
  const base = night ? 'base-night.png' : 'base.png';
  const body = [
    `<style>${SHARED_CSS}${night ? NIGHT_CSS : DAY_CSS}</style>`,
    '<defs><radialGradient id="g"><stop offset="0" stop-color="#6EE7B7" stop-opacity=".6"/><stop offset="1" stop-color="#34D399" stop-opacity="0"/></radialGradient></defs>',
    `<image width="${scene.width}" height="${HEIGHT}" href="${dataUri(dir, base)}"/>`,
    lightLayers(dir, scene),
    `<ellipse class="glow" cx="${scene.glow.cx}" cy="${scene.glow.cy}" rx="15" ry="18" fill="url(#g)"/>`,
    scene.led ? `<rect class="led" x="${scene.led.x}" y="${scene.led.y}" width="2" height="14" fill="#86EFAC"/>` : '',
    night ? nightLayers(scene.sleep) : dayLayers(dir, scene, toolLabel, gain),
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scene.width} ${HEIGHT}" width="${scene.width * SCENE_SCALE}" height="${HEIGHT * SCENE_SCALE}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><title>${esc(label)}</title>${body}</svg>\n`;
}
