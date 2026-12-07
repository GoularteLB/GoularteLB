import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderAll, sceneWidthFor, stampReadme } from '../build.mjs';
import { SCENES, sceneFor } from '../desk.mjs';
import { buildCard } from '../card.mjs';
import { normalizeState } from '../state.mjs';

const state = normalizeState({ current: 'kafka', xp: { kafka: 350, java: 780 } });
const day = new Date('2026-12-07T15:00:00Z');
const night = new Date('2026-12-08T03:00:00Z');

test('de dia a cena mostra o balão da ferramenta atual', () => {
  const files = renderAll(state, day);
  assert.ok(['scene.svg', 'card-dark.svg', 'card-light.svg', 'dialog.svg', 'choice-email.svg', 'train-hint.svg', 'practices-light.svg', 'project-zh-dark.svg', 'project-vaccine-light.svg', 'achievement-dmn-dark.svg'].every((name) => name in files));
  assert.match(files['scene.svg'], /class="xp"/);
  assert.match(files['scene.svg'], /practicing Kafka/);
  assert.match(files['card-dark.svg'], /level 27/);
  assert.match(files['card-dark.svg'], /class="tip"/);
  assert.doesNotMatch(files['card-dark.svg'], /Practicing now/);
});

test('à noite a cena mostra o Zzz e o cartão avisa o horário de volta', () => {
  const files = renderAll(state, night);
  assert.doesNotMatch(files['scene.svg'], /class="xp"/);
  assert.match(files['scene.svg'], /class="z z0"/);
  assert.match(files['card-light.svg'], /Sleeping · back at 7am/);
});

test('o cartão escapa texto e rejeita tema desconhecido', () => {
  const svg = buildCard({ theme: 'dark', level: 1, xp: 10, progress: 0.1, next: 290, toolLabel: '<b>&', night: false });
  assert.match(svg, /&lt;b&gt;&amp;/);
  assert.throws(() => buildCard({ theme: 'sepia', level: 1, xp: 0, progress: 0, next: 300, toolLabel: 'Java', night: false }), /Tema/);
});

test('stampReadme troca a versão das imagens quando o conteúdo muda', () => {
  const readme = '<img src="images/desk/scene.svg" /> <img src="images/desk/card-dark.svg?v=0123456789" />';
  const first = stampReadme(readme, { 'scene.svg': 'a', 'card-dark.svg': 'b' });
  const second = stampReadme(first, { 'scene.svg': 'a', 'card-dark.svg': 'c' });
  assert.match(first, /scene\.svg\?v=[a-f0-9]{10}"/);
  assert.doesNotMatch(first, /0123456789/);
  assert.equal(first.match(/scene\.svg\?v=[a-f0-9]+/)[0], second.match(/scene\.svg\?v=[a-f0-9]+/)[0]);
  assert.notEqual(first.match(/card-dark\.svg\?v=[a-f0-9]+/)[0], second.match(/card-dark\.svg\?v=[a-f0-9]+/)[0]);
});

test('sceneFor usa o cenário de Natal de 1º de dezembro a 6 de janeiro', () => {
  assert.equal(sceneFor(new Date('2026-12-01T12:00:00Z')), SCENES.christmas);
  assert.equal(sceneFor(new Date('2027-01-06T12:00:00Z')), SCENES.christmas);
  assert.equal(sceneFor(new Date('2027-01-07T12:00:00Z')), SCENES.regular);
  assert.equal(sceneFor(new Date('2026-11-30T12:00:00Z')), SCENES.regular);
  assert.equal(sceneWidthFor(new Date('2026-12-24T12:00:00Z')), 388);
});

test('cena de Natal tem luzinhas e a largura do README acompanha', () => {
  const files = renderAll(state, day);
  assert.match(files['scene.svg'], /class="la"/);
  assert.match(files['scene.svg'], /viewBox="0 0 194 203"/);
  const readme = stampReadme('<img src="images/desk/scene.svg?v=abc" width="374" />', files, 388);
  assert.match(readme, /width="388"/);
  const regular = renderAll(state, new Date('2026-11-10T15:00:00Z'));
  assert.doesNotMatch(regular['scene.svg'], /class="la"/);
});

test('o diálogo digita cada linha e mexe a boca só enquanto fala', () => {
  const { 'dialog.svg': dialog, 'choice-email.svg': email, 'choice-links.svg': links } = renderAll(state, day);
  assert.match(dialog, /@keyframes t0/);
  assert.match(dialog, /@keyframes t3/);
  assert.match(dialog, /class="talk"/);
  assert.match(dialog, /Shall we build something together\?|SHALL WE BUILD SOMETHING TOGETHER\?/);
  assert.match(email, /class="arrow"/);
  assert.doesNotMatch(links, /class="arrow"/);
});

test('cards de projeto e conquistas existem nos dois temas e com selo certo', () => {
  const files = renderAll(state, day);
  assert.match(files['project-zh-dark.svg'], /client work, private/);
  assert.match(files['project-vaccine-light.svg'], /open source/);
  assert.match(files['achievement-bpmn-light.svg'], /data:image\/png;base64,/);
  assert.notEqual(files['project-daf-dark.svg'], files['project-daf-light.svg']);
});

test('gera tudo em português com acentos e botão de idioma', () => {
  const files = renderAll(state, day);
  assert.match(files['card-pt-dark.svg'], /Disponível para freelance/);
  assert.match(files['dialog-pt.svg'], /Bora construir algo juntos/);
  assert.match(files['project-zh-pt-light.svg'], /projeto de cliente/);
  assert.match(files['lang.svg'], /Ler em português/);
  assert.match(files['lang-pt.svg'], /Read in English/);
  assert.notEqual(files['train-hint.svg'], files['train-hint-pt.svg']);
});

test('stampReadme versiona os arquivos em português sem tocar nos ingleses', () => {
  const files = { 'card-dark.svg': 'a', 'card-pt-dark.svg': 'b' };
  const out = stampReadme('images/desk/card-dark.svg images/desk/card-pt-dark.svg', files);
  assert.match(out, /card-dark\.svg\?v=[a-f0-9]{10} /);
  assert.match(out, /card-pt-dark\.svg\?v=[a-f0-9]{10}$/);
});
