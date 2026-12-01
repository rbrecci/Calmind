import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lastOwnMessageId, loadRecentMessages, mergeMessages } from './message-window.ts';

const item = (id: number, read_at: string | null = null) => ({ id, read_at });
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

// Como a API: ordem crescente, a página 1 é a mais antiga.
function server(total: number) {
  const pages: number[] = [];
  const all = range(1, total).map((id) => item(id));
  return {
    pages,
    fetch: async ({ page, per_page }: { page: number; per_page: number }) => {
      assert.equal(per_page, 50);
      pages.push(page);
      return { data: all.slice((page - 1) * per_page, page * per_page), meta: { total, page, per_page } };
    },
  };
}

const open = async (total: number) => {
  const api = server(total);
  const recent = await loadRecentMessages(api.fetch, () => true);
  return { pages: api.pages, firstPage: recent!.firstPage, ids: recent!.messages.map((message) => message.id) };
};

test('conversa que cabe numa página vem inteira num pedido só', async () => {
  assert.deepEqual(await open(12), { pages: [1], firstPage: 1, ids: range(1, 12) });
  assert.deepEqual(await open(50), { pages: [1], firstPage: 1, ids: range(1, 50) });
  assert.deepEqual(await open(0), { pages: [1], firstPage: 1, ids: [] });
});

test('conversa longa abre na última página', async () => {
  assert.deepEqual(await open(300), { pages: [1, 6], firstPage: 6, ids: range(251, 300) });
});

test('última página curta traz junto a anterior, sem buraco', async () => {
  assert.deepEqual(await open(320), { pages: [1, 7, 6], firstPage: 6, ids: range(251, 320) });
  // A anterior é a primeira, que já veio: não há terceiro pedido.
  assert.deepEqual(await open(60), { pages: [1, 2], firstPage: 1, ids: range(1, 60) });
});

test('sair no meio da abertura não busca mais nem entrega resultado parcial', async () => {
  const api = server(300);
  let active = true;
  const result = await loadRecentMessages(async (query) => { const page = await api.fetch(query); active = false; return page; }, () => active);
  assert.equal(result, null);
  assert.deepEqual(api.pages, [1]);
});

test('sem mensagem nova nem leitura nova, a lista continua a mesma', () => {
  const current = [item(1), item(2)];
  assert.equal(mergeMessages(current, []), current);
  assert.equal(mergeMessages(current, [item(2)]), current);
  const read = mergeMessages(current, [item(2, 'agora')]);
  assert.notEqual(read, current);
  assert.equal(read[1].read_at, 'agora');
  assert.deepEqual(mergeMessages(current, [item(3), item(0)]).map((message) => message.id), [0, 1, 2, 3]);
});

test('o estado de leitura aparece só na última mensagem própria', () => {
  const own = (id: number, mine = true) => ({ id, mine });
  assert.equal(lastOwnMessageId([own(1), own(2), own(3, false)]), 2);
  assert.equal(lastOwnMessageId([own(1), own(4), own(5, false)]), 4);
  assert.equal(lastOwnMessageId([own(1, false)]), null);
  assert.equal(lastOwnMessageId([]), null);
});
