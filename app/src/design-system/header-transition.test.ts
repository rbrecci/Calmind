import assert from 'node:assert/strict';
import { test } from 'node:test';

import { compactBarFrame, compactOffset, headerProgress } from './header-transition.ts';

test('o encaixe deixa o primeiro conteúdo logo abaixo da barra', () => {
  // Destaque de 360, barra de 100 e folha sobreposta em 24: a folha começa em 100 na tela.
  assert.equal(compactOffset(360, 100, 24), 236);
  assert.equal(compactOffset(0, 100, 24), 0);
  assert.equal(compactOffset(80, 100, 24), 0);
});

test('o avanço é contínuo e acompanha o dedo no último trecho antes do encaixe', () => {
  assert.equal(headerProgress(0, 236, 100), 0);
  assert.equal(headerProgress(136, 236, 100), 0);
  assert.equal(headerProgress(186, 236, 100), 0.5);
  assert.equal(headerProgress(236, 236, 100), 1);
});

test('fica preso nos extremos: puxão para atualizar e rolagem além do destaque', () => {
  assert.equal(headerProgress(-60, 236, 100), 0);
  assert.equal(headerProgress(2000, 236, 100), 1);
});

test('antes de medir não há barra, e destaque curto encurta o trecho', () => {
  assert.equal(headerProgress(500, 0, 100), 0);
  assert.equal(headerProgress(500, 236, 0), 0);
  assert.equal(headerProgress(20, 40, 100), 0.5);
});

test('a barra desce de fora da tela enquanto aparece', () => {
  assert.deepEqual(compactBarFrame(0, 100, false), { opacity: 0, translateY: -100 });
  assert.deepEqual(compactBarFrame(0.5, 100, false), { opacity: 0.5, translateY: -50 });
  assert.deepEqual(compactBarFrame(1, 100, false), { opacity: 1, translateY: 0 });
});

test('com "reduzir movimento" a barra só esmaece, sem deslocar', () => {
  assert.deepEqual(compactBarFrame(0, 100, true), { opacity: 0, translateY: 0 });
  assert.deepEqual(compactBarFrame(0.5, 100, true), { opacity: 0.5, translateY: 0 });
});
