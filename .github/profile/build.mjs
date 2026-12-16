import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBubuChase, buildBubuFooter, buildBubuIntro, buildBubuMeow, buildMobileChase, buildMobileFooter, buildPaw, buildSecretAchievement } from './bubu-sections.mjs';
import { buildCard } from './card.mjs';
import { SCENE_SCALE, buildDesk, sceneFor } from './desk.mjs';
import { CHOICES, buildChoice, buildDialog, buildMobileDialog } from './dialog.mjs';
import { LANGS, fileFor } from './i18n.mjs';
import { SECTION_IDS, buildMobileTitle } from './mobile.mjs';
import { buildQuestLog, buildQuestRow } from './quests.mjs';
import { ACHIEVEMENTS, PROJECTS, buildAchievement, buildLangButton, buildPractices, buildProject, buildTrainHint } from './sections.mjs';
import { BUBU_MOODS, LEVEL, TOOLS, XP_PER_TRAIN, isNight, loadState, moodAt, progressOf, totalXp, xpToNext } from './state.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const STATE_PATH = join(ROOT, '.github/profile/state.json');
const ASSETS_DIR = join(ROOT, 'images/desk');
export const README_PATHS = Object.freeze([join(ROOT, 'README.md'), join(ROOT, 'README.pt-BR.md')]);

const versionOf = (content) => createHash('sha256').update(content).digest('hex').slice(0, 10);

export function stampReadme(readme, files, sceneWidth) {
  const versioned = Object.entries(files).reduce((text, [name, svg]) => {
    const escaped = name.replace(/[.]/g, '\\.');
    return text.replace(new RegExp(`images/desk/${escaped}(\\?v=[a-f0-9]+)?`, 'g'), `images/desk/${name}?v=${versionOf(svg)}`);
  }, readme);
  return sceneWidth ? versioned.replace(/(images\/desk\/scene\.svg\?v=[a-f0-9]+" width=")\d+/, `$1${sceneWidth}`) : versioned;
}

export const sceneWidthFor = (now) => sceneFor(now).width * SCENE_SCALE;

const THEMES = ['dark', 'light'];
const themed = (name, lang, render) => Object.fromEntries(THEMES.map((theme) => [fileFor(name, lang, theme), render(theme)]));

function renderLang(lang, stats) {
  return {
    ...themed('card', lang, (theme) => buildCard({ ...stats, theme, lang })),
    [fileFor('dialog', lang)]: buildDialog({ portraitDir: join(ASSETS_DIR, 'portrait'), lang }),
    [fileFor('train-hint', lang)]: buildTrainHint(lang),
    [fileFor('lang', lang)]: buildLangButton(lang),
    ...themed('practices', lang, (theme) => buildPractices(theme, lang)),
    ...Object.assign({}, ...PROJECTS.map((project) => themed(`project-${project.id}`, lang, (theme) => buildProject(project, theme, lang)))),
    ...Object.assign({}, ...ACHIEVEMENTS.map((item) =>
      themed(`achievement-${item.id}`, lang, (theme) => buildAchievement(item, theme, join(ROOT, 'images', item.badge), lang)))),
    ...renderBubu(lang),
    ...renderMobile(lang),
  };
}

function renderMobile(lang) {
  const portraitDir = join(ASSETS_DIR, 'portrait');
  return {
    ...Object.assign({}, ...SECTION_IDS.map((id) => themed(`title-${id}-m`, lang, (theme) => buildMobileTitle(id, theme, lang)))),
    ...themed('quests-m', lang, (theme) => buildQuestLog(theme, lang)),
    [fileFor('bubu-chase-m', lang)]: buildMobileChase(lang),
    [fileFor('bubu-footer-m', lang)]: buildMobileFooter(lang),
    [fileFor('dialog-m', lang)]: buildMobileDialog({ portraitDir, lang }),
  };
}

function renderBubu(lang) {
  return {
    [fileFor('bubu-intro', lang)]: buildBubuIntro(lang),
    [fileFor('bubu-chase', lang)]: buildBubuChase(lang),
    [fileFor('bubu-meow', lang)]: buildBubuMeow(lang),
    [fileFor('bubu-footer', lang)]: buildBubuFooter(lang),
    ...Object.fromEntries(BUBU_MOODS.map((mood) => [fileFor(`paw-${mood}`, lang), buildPaw(mood, lang)])),
    ...themed('achievement-secret', lang, (theme) => buildSecretAchievement(theme, lang)),
    ...themed('quests', lang, (theme) => buildQuestRow(theme, lang)),
  };
}

export const bubuMoodAt = (state, now) => (isNight(now) ? 'sleep' : moodAt(state, now) ?? 'idle');

export function renderAll(state, now) {
  const night = isNight(now);
  const toolLabel = TOOLS[state.current];
  const stats = { level: LEVEL, xp: totalXp(state), progress: progressOf(state), next: xpToNext(state), toolLabel, night, bubuMood: bubuMoodAt(state, now) };
  return {
    'scene.svg': buildDesk({ assetsDir: ASSETS_DIR, scene: sceneFor(now), toolLabel, gain: XP_PER_TRAIN, night }),
    ...Object.fromEntries(CHOICES.map((choice) => [`choice-${choice.id}.svg`, buildChoice(choice)])),
    ...Object.assign({}, ...LANGS.map((lang) => renderLang(lang, stats))),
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
    README_PATHS.forEach((path) => writeFileSync(path, stampReadme(readFileSync(path, 'utf8'), files, sceneWidthFor(now))));
    console.log(`Gerado: ${Object.keys(files).join(', ')}`);
  } catch (error) {
    console.error(`Falha ao gerar a cena: ${error.message}`);
    process.exit(1);
  }
}
