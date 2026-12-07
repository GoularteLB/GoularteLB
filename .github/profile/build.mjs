import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCard } from './card.mjs';
import { buildDesk } from './desk.mjs';
import { LEVEL, TOOLS, XP_PER_TRAIN, isNight, loadState, progressOf, totalXp, xpToNext } from './state.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const STATE_PATH = join(ROOT, '.github/profile/state.json');
const ASSETS_DIR = join(ROOT, 'images/desk');

export function renderAll(state, now) {
  const night = isNight(now);
  const toolLabel = TOOLS[state.current];
  const stats = { level: LEVEL, xp: totalXp(state), progress: progressOf(state), next: xpToNext(state), toolLabel, night };
  return {
    'scene.svg': buildDesk({ assetsDir: ASSETS_DIR, toolLabel, gain: XP_PER_TRAIN, night }),
    'card-dark.svg': buildCard({ ...stats, theme: 'dark' }),
    'card-light.svg': buildCard({ ...stats, theme: 'light' }),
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
    const files = renderAll(loadState(STATE_PATH), parseNow(process.argv.slice(2)));
    Object.entries(files).forEach(([name, svg]) => writeFileSync(join(ASSETS_DIR, name), svg));
    console.log(`Gerado: ${Object.keys(files).join(', ')}`);
  } catch (error) {
    console.error(`Falha ao gerar a cena: ${error.message}`);
    process.exit(1);
  }
}
