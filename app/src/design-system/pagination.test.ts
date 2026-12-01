import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAGE_SIZE, pageOf } from './pagination.ts';

test('mostra 20 de cada vez e conta o que falta', () => {
  const items = Array.from({ length: 45 }, (_, index) => index);
  assert.equal(PAGE_SIZE, 20);
  assert.deepEqual(pageOf(items, PAGE_SIZE), { visible: items.slice(0, 20), hidden: 25 });
  assert.deepEqual(pageOf(items, 60), { visible: items, hidden: 0 });
  assert.deepEqual(pageOf([], PAGE_SIZE), { visible: [], hidden: 0 });
});
