import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderAll } from '../build.mjs';
import { normalizeState, pet } from '../state.mjs';

const day = new Date('2026-12-16T15:00:00Z');
const night = new Date('2026-12-17T03:00:00Z');
const state = normalizeState({ current: 'java', xp: { java: 780 } });

test('gera todas as aparições do Bubu nos dois idiomas', () => {
  const files = renderAll(state, day);
  const expected = ['bubu-intro', 'bubu-chase', 'bubu-meow', 'bubu-footer', 'paw-pet', 'paw-treat'];
  expected.forEach((name) => {
    assert.ok(`${name}.svg` in files, name);
    assert.ok(`${name}-pt.svg` in files, `${name}-pt`);
  });
  ['quest-1', 'quest-2', 'quest-3', 'achievement-secret'].forEach((name) =>
    ['dark', 'light'].forEach((theme) => {
      assert.ok(`${name}-${theme}.svg` in files, `${name}-${theme}`);
      assert.ok(`${name}-pt-${theme}.svg` in files, `${name}-pt-${theme}`);
    }));
});

test('a abertura tem o Bubu respirando e o balão em português', () => {
  const files = renderAll(state, day);
  assert.match(files['bubu-intro-pt.svg'], /esse é o meu humano/i);
  assert.match(files['bubu-intro.svg'], /this is my human/i);
  assert.equal(files['bubu-intro.svg'].match(/class="b-idle /g).length, 4);
});

test('só a terceira quest tem o Bubu deitado e o balão', () => {
  const files = renderAll(state, day);
  assert.match(files['quest-3-pt-dark.svg'], /reservado/i);
  assert.match(files['quest-3-dark.svg'], /data:image\/png/);
  assert.doesNotMatch(files['quest-1-dark.svg'], /reserved/i);
  assert.match(files['quest-1-pt-light.svg'], /Data Warehouse/);
  assert.notEqual(files['quest-2-dark.svg'], files['quest-2-light.svg']);
});

test('o Bubu corre só na faixa da atividade', () => {
  const files = renderAll(state, day);
  assert.match(files['bubu-chase.svg'], /@keyframes chase/);
  Object.entries(files)
    .filter(([name]) => name !== 'bubu-chase.svg' && name !== 'bubu-chase-pt.svg')
    .forEach(([name, svg]) => assert.doesNotMatch(svg, /@keyframes chase/, name));
});

test('o miado aparece depois da fala e o rodapé dorme', () => {
  const files = renderAll(state, day);
  assert.match(files['bubu-meow-pt.svg'], /manda um email/i);
  assert.match(files['bubu-meow.svg'], /class="meow"/);
  assert.match(files['bubu-footer-pt.svg'], /foi dormir/i);
  assert.match(files['paw-treat-pt.svg'], /sachê/i);
});

test('a conquista secreta é do Bubu', () => {
  const files = renderAll(state, day);
  assert.match(files['achievement-secret-pt-dark.svg'], /Mestre da Soneca/);
  assert.match(files['achievement-secret-light.svg'], /Nap Master/);
});

test('a party do cartão acompanha a noite e o humor do Bubu', () => {
  assert.match(renderAll(state, day)['card-dark.svg'], /Bubu is chilling/);
  assert.match(renderAll(state, night)['card-dark.svg'], /Bubu is sleeping/);
  assert.match(renderAll(pet(state, 'treat', day), day)['card-pt-dark.svg'], /Bubu está comendo/);
  assert.match(renderAll(pet(state, 'pet', day), night)['card-dark.svg'], /Bubu is sleeping/);
});

test('o Bubu usa frames em alta densidade pra ficar nítido em qualquer tela', () => {
  const files = renderAll(state, day);
  ['bubu-intro.svg', 'bubu-chase.svg', 'bubu-meow.svg', 'bubu-footer.svg', 'paw-pet.svg', 'quest-3-dark.svg', 'achievement-secret-dark.svg', 'card-dark.svg']
    .forEach((name) => {
      const images = [...files[name].matchAll(/<image[^>]* width="([\d.]+)"[^>]*href="data:image\/png;base64,([^"]+)"/g)];
      assert.ok(images.length > 0, name);
      images.forEach(([, width, data]) => {
        const pngWidth = Buffer.from(data, 'base64').readUInt32BE(16);
        assert.ok(pngWidth >= Number(width) * 1.9, `${name}: ${pngWidth}px pra ${width}`);
      });
      assert.doesNotMatch(files[name], /image-rendering:pixelated/, name);
    });
});
