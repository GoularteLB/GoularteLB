import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCard } from './card.mjs';
import { SCENE_SCALE, buildDesk, sceneFor } from './desk.mjs';
import { CHOICES, buildChoice, buildDialog } from './dialog.mjs';
import { LEVEL, TOOLS, XP_PER_TRAIN, isNight, loadState, progressOf, totalXp, xpToNext } from './state.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const STATE_PATH = join(ROOT, '.github/profile/state.json');
const ASSETS_DIR = join(ROOT, 'images/desk');
const README_PATH = join(ROOT, 'README.md');

const versionOf = (content) => createHash('sha256').update(content).digest('hex').slice(0, 10);

export function stampReadme(readme, files, sceneWidth) {
  const versioned = Object.entries(files).reduce((text, [name, svg]) => {
    const escaped = name.replace(/[.]/g, '\\.');
    return text.replace(new RegExp(`images/desk/${escaped}(\\?v=[a-f0-9]+)?`, 'g'), `images/desk/${name}?v=${versionOf(svg)}`);
  }, readme);
  return sceneWidth ? versioned.replace(/(images\/desk\/scene\.svg\?v=[a-f0-9]+" width=")\d+/, `$1${sceneWidth}`) : versioned;
}

export const sceneWidthFor = (now) => sceneFor(now).width * SCENE_SCALE;

export function renderAll(state, now) {
  const night = isNight(now);
  const toolLabel = TOOLS[state.current];
  const stats = { level: LEVEL, xp: totalXp(state), progress: progressOf(state), next: xpToNext(state), toolLabel, night };
  return {
    'scene.svg': buildDesk({ assetsDir: ASSETS_DIR, scene: sceneFor(now), toolLabel, gain: XP_PER_TRAIN, night }),
    'card-dark.svg': buildCard({ ...stats, theme: 'dark' }),
    'card-light.svg': buildCard({ ...stats, theme: 'light' }),
    'dialog.svg': buildDialog({ portraitDir: join(ASSETS_DIR, 'portrait') }),
    ...Object.fromEntries(CHOICES.map((choice) => [`choice-${choice.id}.svg`, buildChoice(choice)])),
  };
}

function parseNow(argv) {
  const flag = argv.find((arg) => arg.startsWith('--now='));
  if (!flag) return new Date();
  const date = new Date(flag.slice('--now='.length));
  if (Number.isNaN(date.getTime())) throw new Error(`Data inválida em ${flag}`);
  return date;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const now = parseNow(process.argv.slice(2));
    const files = renderAll(loadState(STATE_PATH), now);
    Object.entries(files).forEach(([name, svg]) => writeFileSync(join(ASSETS_DIR, name), svg));
    writeFileSync(README_PATH, stampReadme(readFileSync(README_PATH, 'utf8'), files, sceneWidthFor(now)));
    console.log(`Gerado: ${Object.keys(files).join(', ')}`);
  } catch (error) {
    console.error(`Falha ao gerar a cena: ${error.message}`);
    process.exit(1);
  }
}
