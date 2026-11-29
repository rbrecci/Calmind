import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createResource, collectPages } from './resource.ts';

test('uma resposta antiga não substitui a consulta mais recente', async () => {
  const states: unknown[] = [];
  const resource = createResource<number>((state) => states.push(state));
  let finish!: (value: number) => void;
  const first = resource.load(() => new Promise<number>((resolve) => { finish = resolve; }));
  await resource.load(async () => 2);
  finish(1);
  await first;
  assert.deepEqual(states.at(-1), { data: 2, error: null, loading: false });
});

test('erro limpa dados anteriores e dispose impede atualização', async () => {
  const states: unknown[] = [];
  const resource = createResource<number>((state) => states.push(state));
  await resource.load(async () => 1);
  const error = new Error('Sem conexão');
  await resource.load(async () => { throw error; });
  assert.deepEqual(states.at(-1), { data: null, error, loading: false });
  resource.dispose();
  const count = states.length;
  await resource.load(async () => 3);
  assert.equal(states.length, count);
});

test('recarregar mantém o dado anterior na tela até a resposta nova chegar', async () => {
  const states: unknown[] = [];
  const resource = createResource<number>((state) => states.push(state));
  await resource.load(async () => 1);
  let finish!: (value: number) => void;
  const reload = resource.load(() => new Promise<number>((resolve) => { finish = resolve; }));
  assert.deepEqual(states.at(-1), { data: 1, error: null, loading: true });
  finish(2);
  await reload;
  assert.deepEqual(states.at(-1), { data: 2, error: null, loading: false });
});

test('listas percorrem as páginas sem perder itens', async () => {
  const pages: number[] = [];
  const items = await collectPages(async (page) => {
    pages.push(page);
    return { data: page === 1 ? ['a', 'b'] : ['c'], meta: { total: 3, page, per_page: 2 } };
  });
  assert.deepEqual(items, ['a', 'b', 'c']);
  assert.deepEqual(pages, [1, 2]);
});

test('foco durante a primeira carga não repete o pedido; depois dela, recarrega', async () => {
  const resource = createResource<number>(() => {});
  let calls = 0;
  let finish!: (value: number) => void;
  const loader = () => { calls++; return new Promise<number>((resolve) => { finish = resolve; }); };
  const opening = resource.load(loader);
  await resource.revalidate(loader);
  assert.equal(calls, 1);
  finish(1);
  await opening;
  const focus = resource.revalidate(loader);
  assert.equal(calls, 2);
  finish(2);
  await focus;
});
