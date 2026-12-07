import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TOOLS, XP_PER_LEVEL, isNight, normalizeState, xpToNext, parseToolFromTitle, progressOf, totalXp, train } from '../state.mjs';

const empty = () => normalizeState({});

test('normalizeState preenche todas as ferramentas com zero', () => {
  const state = empty();
  assert.deepEqual(Object.keys(state.xp), Object.keys(TOOLS));
  assert.equal(totalXp(state), 0);
  assert.equal(state.current, 'java');
});

test('normalizeState descarta valores inválidos e ferramentas desconhecidas', () => {
  const state = normalizeState({ current: 'cobol', xp: { java: -5, kafka: '40', cobol: 99, git: 'abc' } });
  assert.equal(state.current, 'java');
  assert.equal(state.xp.java, 0);
  assert.equal(state.xp.kafka, 40);
  assert.equal(state.xp.git, 0);
  assert.equal('cobol' in state.xp, false);
});

test('parseToolFromTitle aceita só ferramentas conhecidas', () => {
  assert.equal(parseToolFromTitle('xp:kafka'), 'kafka');
  assert.equal(parseToolFromTitle('  XP:Docker '), 'docker');
  assert.equal(parseToolFromTitle('xp:cobol'), null);
  assert.equal(parseToolFromTitle('xp:java; rm -rf /'), null);
  assert.equal(parseToolFromTitle(undefined), null);
});

test('train soma XP sem alterar o estado original', () => {
  const before = empty();
  const after = train(before, 'kafka');
  assert.equal(before.xp.kafka, 0);
  assert.equal(after.xp.kafka, 10);
  assert.equal(after.current, 'kafka');
  assert.ok(Object.isFrozen(after.xp));
});

test('train rejeita ferramenta desconhecida', () => {
  assert.throws(() => train(empty(), 'cobol'), /desconhecida/);
});

test('progresso segue o XP total', () => {
  const state = normalizeState({ xp: { java: XP_PER_LEVEL * 2 + XP_PER_LEVEL / 2 } });
  assert.equal(progressOf(state), 0.5);
  assert.equal(xpToNext(state), XP_PER_LEVEL / 2);
});

test('isNight usa o horário de Brasília', () => {
  assert.equal(isNight(new Date('2026-12-08T02:00:00Z')), true);
  assert.equal(isNight(new Date('2026-12-08T09:59:00Z')), true);
  assert.equal(isNight(new Date('2026-12-08T10:00:00Z')), false);
  assert.equal(isNight(new Date('2026-12-08T01:59:00Z')), false);
});
