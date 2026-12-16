import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUBU_MOOD_MS, moodAt, normalizeState, parsePetFromTitle, pet } from '../state.mjs';

const now = new Date('2026-12-16T15:00:00Z');

test('parsePetFromTitle aceita só carinho e sachê', () => {
  assert.equal(parsePetFromTitle('bubu:pet'), 'pet');
  assert.equal(parsePetFromTitle('  BUBU:Treat '), 'treat');
  assert.equal(parsePetFromTitle('bubu:kick'), null);
  assert.equal(parsePetFromTitle('xp:java'), null);
  assert.equal(parsePetFromTitle(undefined), null);
});

test('pet guarda o humor por uma hora sem mexer no estado original', () => {
  const before = normalizeState({});
  const after = pet(before, 'treat', now);
  assert.equal(before.bubu.mood, null);
  assert.equal(after.bubu.mood, 'treat');
  assert.equal(new Date(after.bubu.until).getTime(), now.getTime() + BUBU_MOOD_MS);
  assert.deepEqual(after.xp, before.xp);
  assert.ok(Object.isFrozen(after.bubu));
});

test('moodAt devolve o humor só enquanto ele vale', () => {
  const state = pet(normalizeState({}), 'pet', now);
  assert.equal(moodAt(state, new Date(now.getTime() + BUBU_MOOD_MS - 1)), 'pet');
  assert.equal(moodAt(state, new Date(now.getTime() + BUBU_MOOD_MS)), null);
});

test('normalizeState descarta humor inválido do Bubu', () => {
  assert.deepEqual(normalizeState({ bubu: { mood: 'kick', until: '2026-12-16T16:00:00Z' } }).bubu, { mood: null, until: null });
  assert.deepEqual(normalizeState({ bubu: { mood: 'pet', until: 'amanhã' } }).bubu, { mood: null, until: null });
  assert.equal(normalizeState({ bubu: { mood: 'pet', until: '2026-12-16T16:00:00Z' } }).bubu.mood, 'pet');
});

test('pet rejeita humor desconhecido', () => {
  assert.throws(() => pet(normalizeState({}), 'kick', now), /desconhecido/);
});
