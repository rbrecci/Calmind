import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadFirstItems, loadPatientPages } from './load-pages.ts';

test('listas do paciente incluem as próximas páginas sem perder a ordem', async () => {
  const pages: number[] = [];
  const result = await loadPatientPages(async (query) => {
    pages.push(query.page!);
    return { data: query.page === 1 ? [1, 2] : [3], meta: { total: 3, page: query.page!, per_page: 2 } };
  });
  assert.deepEqual(result, [1, 2, 3]);
  assert.deepEqual(pages, [1, 2]);
});

test('interrompe paginação vazia e repassa erros sem entregar lista parcial', async () => {
  assert.deepEqual(await loadPatientPages(async () => ({ data: [], meta: { total: 3, page: 1, per_page: 50 } })), []);
  await assert.rejects(loadPatientPages(async () => { throw new Error('sem conexão'); }), /sem conexão/);
});

test('busca no servidor só o necessário para o limite mostrado', async () => {
  const queries: unknown[] = [];
  const load = async (query: { page: number; per_page: number }) => {
    queries.push(query);
    const all = Array.from({ length: 130 }, (_, index) => index);
    return { data: all.slice((query.page - 1) * query.per_page, query.page * query.per_page), meta: { total: 130, ...query } };
  };
  const first = await loadFirstItems(load, 20);
  assert.deepEqual([first.items.length, first.total], [20, 130]);
  assert.deepEqual(queries.splice(0), [{ page: 1, per_page: 20 }]);
  const third = await loadFirstItems(load, 60);
  assert.deepEqual(third.items, Array.from({ length: 60 }, (_, index) => index));
  assert.deepEqual(queries.splice(0), [{ page: 1, per_page: 50 }, { page: 2, per_page: 50 }]);
  const empty = await loadFirstItems(async () => ({ data: [], meta: { total: 0, page: 1, per_page: 20 } }), 20);
  assert.deepEqual(empty, { items: [], total: 0 });
});
