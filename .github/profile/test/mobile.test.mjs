import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { README_PATHS, renderAll } from '../build.mjs';
import { wrapPixelText } from '../dialog.mjs';
import { SECTION_IDS } from '../mobile.mjs';
import { pixelTextWidth } from '../pixel-font.mjs';
import { normalizeState } from '../state.mjs';

const day = new Date('2026-12-16T15:00:00Z');
const state = normalizeState({ current: 'java', xp: { java: 780 } });
const files = renderAll(state, day);
const MOBILE_MAX = 360;
const widthOf = (svg) => Number(svg.match(/<svg[^>]* width="([\d.]+)"/)[1]);
const suffixes = ['', '-pt'];

const mobileNames = () => [
  ...SECTION_IDS.flatMap((id) => suffixes.flatMap((lang) => ['dark', 'light'].map((theme) => `title-${id}-m${lang}-${theme}.svg`))),
  ...suffixes.flatMap((lang) => ['dark', 'light'].map((theme) => `quests-m${lang}-${theme}.svg`)),
  ...suffixes.flatMap((lang) => ['bubu-chase-m', 'bubu-footer-m', 'dialog-m'].map((name) => `${name}${lang}.svg`)),
];

test('gera uma versão de celular pra cada imagem larga', () => {
  mobileNames().forEach((name) => assert.ok(name in files, name));
});

test('nenhuma imagem de celular passa da largura da tela', () => {
  mobileNames().forEach((name) => assert.ok(widthOf(files[name]) <= MOBILE_MAX, `${name}: ${widthOf(files[name])}`));
});

test('no PC as quests viram uma faixa só e no celular um quest log', () => {
  assert.equal(widthOf(files['quests-pt-dark.svg']), 880);
  ['Pós em Data', 'Orquestração de', '5 milhões de linhas'].forEach((title) => {
    assert.match(files['quests-pt-dark.svg'], new RegExp(title));
    assert.match(files['quests-m-pt-dark.svg'], new RegExp(title));
  });
  assert.match(files['quests-m-pt-dark.svg'], /reservado/i);
  assert.ok(files['quests-m-pt-light.svg'].includes('data:image/png'));
  assert.ok(!('quest-1-dark.svg' in files));
});

test('o título de celular mostra o nome da seção', () => {
  assert.match(files['title-contact-m-pt-dark.svg'], /Bora conversar/);
  assert.match(files['title-work-m-light.svg'], /Selected work/);
  assert.notEqual(files['title-about-m-dark.svg'], files['title-about-m-light.svg']);
});

test('o diálogo de celular quebra as falas dentro da caixa', () => {
  const lines = wrapPixelText(['OI, VALEU PELA VISITA!', 'ESTOU ABERTO A FREELAS E TRABALHO REMOTO,'], 100);
  lines.forEach((line) => assert.ok(pixelTextWidth(line) <= 100, line));
  assert.equal(lines.join(' '), 'OI, VALEU PELA VISITA! ESTOU ABERTO A FREELAS E TRABALHO REMOTO,');
  assert.throws(() => wrapPixelText(['PALAVRAGIGANTESCAQUENAOCABE'], 20), /não cabe/);
});

test('os READMEs entregam a versão de celular e não usam largura em porcentagem nos cards', () => {
  README_PATHS.forEach((path) => {
    const readme = readFileSync(path, 'utf8');
    assert.doesNotMatch(readme, /width="49%"/, path);
    assert.doesNotMatch(readme, /quest-1/, path);
    const mobile = [...readme.matchAll(/media="\(max-width: 600px\)[^"]*" srcset="images\/desk\/([^"?]+)/g)].map((match) => match[1]);
    assert.ok(mobile.length >= 17, `${path}: ${mobile.length}`);
    mobile.forEach((name) => assert.ok(name in files, `${path}: ${name}`));
    const referenced = [...readme.matchAll(/images\/desk\/([a-z0-9-]+\.svg)/g)].map((match) => match[1]);
    referenced.forEach((name) => assert.ok(name in files, `${path}: ${name}`));
  });
});
