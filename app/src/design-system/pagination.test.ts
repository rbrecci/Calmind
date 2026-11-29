import assert from 'node:assert/strict';
import { test } from 'node:test';
import { followsEnd, PAGE_SIZE, pageOf } from './pagination.ts';

test('mostra 20 de cada vez e conta o que falta', () => {
  const items = Array.from({ length: 45 }, (_, index) => index);
  assert.equal(PAGE_SIZE, 20);
  assert.deepEqual(pageOf(items, PAGE_SIZE), { visible: items.slice(0, 20), hidden: 25 });
  assert.deepEqual(pageOf(items, 60), { visible: items, hidden: 0 });
  assert.deepEqual(pageOf([], PAGE_SIZE), { visible: [], hidden: 0 });
});

test('conversa segue o fim, menos enquanto entram mensagens anteriores', () => {
  assert.equal(followsEnd(false, null, '9'), true);
  assert.equal(followsEnd(true, '9', '9'), false);
  // Chegou mensagem durante a busca: ainda não segue, senão a entrada das antigas saltaria para o fim.
  assert.equal(followsEnd(true, '9', '10'), false);
  assert.equal(followsEnd(false, '9', '9'), false);
  assert.equal(followsEnd(false, '9', '10'), true);
});
