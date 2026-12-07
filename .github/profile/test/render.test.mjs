import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderAll } from '../build.mjs';
import { buildCard } from '../card.mjs';
import { normalizeState } from '../state.mjs';

const state = normalizeState({ current: 'kafka', xp: { kafka: 350, java: 780 } });
const day = new Date('2026-12-07T15:00:00Z');
const night = new Date('2026-12-08T03:00:00Z');

test('de dia a cena mostra o balão da ferramenta atual', () => {
  const files = renderAll(state, day);
  assert.deepEqual(Object.keys(files), ['scene.svg', 'card-dark.svg', 'card-light.svg']);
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
