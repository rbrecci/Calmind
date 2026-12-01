import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createAttachmentCache, type CacheStore } from './attachment-cache.ts';

function fakeStore(size = 10) {
  const files = new Map<string, number>();
  const log: string[] = [];
  const waiting: (() => void)[] = [];
  let held = false;
  const store: CacheStore = {
    find: (name) => files.has(name) ? { uri: `file:///cache/${name}`, size: files.get(name)! } : null,
    async download(url, name) {
      log.push(`download ${url}`);
      if (held) await new Promise<void>((resolve) => { waiting.push(resolve); });
      files.set(name, size);
      return { uri: `file:///cache/${name}`, size };
    },
    remove: (name) => { log.push(`remove ${name}`); files.delete(name); },
    clear: () => { log.push('clear'); files.clear(); },
  };
  return { store, files, log, hold: () => { held = true; }, release: () => { held = false; waiting.splice(0).forEach((resolve) => resolve()); } };
}

test('o mesmo arquivo é baixado uma vez só, mesmo pedido em paralelo', async () => {
  const { store, log } = fakeStore();
  const cache = createAttachmentCache(store);
  assert.equal(cache.peek('anexo-1.jpg'), null);
  const [first, second] = await Promise.all([cache.get('u1', 'anexo-1.jpg', 10), cache.get('u1', 'anexo-1.jpg', 10)]);
  assert.equal(first, second);
  assert.equal(await cache.get('u1', 'anexo-1.jpg', 10), first);
  assert.deepEqual(log, ['download u1']);
  assert.equal(cache.peek('anexo-1.jpg'), first);
});

test('arquivo incompleto é apagado e pode ser tentado de novo', async () => {
  const { store, files, log } = fakeStore(4);
  const cache = createAttachmentCache(store);
  await assert.rejects(cache.get('u1', 'anexo-1.jpg', 10));
  assert.equal(files.size, 0);
  assert.equal(cache.peek('anexo-1.jpg'), null);
  await assert.rejects(cache.get('u1', 'anexo-1.jpg', 10));
  assert.equal(log.filter((line) => line === 'download u1').length, 2);
});

test('arquivo que o sistema apagou do cache é baixado de novo', async () => {
  const { store, files, log } = fakeStore();
  const cache = createAttachmentCache(store);
  await cache.get('u1', 'anexo-1.jpg', 10);
  files.clear();
  await cache.get('u1', 'anexo-1.jpg', 10);
  assert.equal(log.filter((line) => line === 'download u1').length, 2);
});

test('limpar apaga tudo, inclusive o download que ainda estava chegando', async () => {
  const fake = fakeStore();
  const cache = createAttachmentCache(fake.store);
  await cache.get('u1', 'anexo-1.jpg', 10);
  fake.hold();
  const late = cache.get('u2', 'anexo-2.jpg', 10);
  cache.clear();
  fake.release();
  await assert.rejects(late);
  assert.equal(fake.files.size, 0);
  assert.equal(cache.peek('anexo-1.jpg'), null);
  assert.ok(fake.log.includes('clear'));
});
