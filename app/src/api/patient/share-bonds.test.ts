import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { setAuthToken } from '../auth-token.ts';
import { shareBondsRequests } from './share-bonds.ts';

const PATH = '/patient/bonds?page=1&per_page=50';

function fake() {
  const calls: string[] = [];
  const release: ((value: unknown) => void)[] = [];
  const fail: ((error: Error) => void)[] = [];
  const request = shareBondsRequests(<T>(method: string, path: string) => new Promise<T>((resolve, reject) => {
    calls.push(`${method} ${path}`);
    release.push(resolve as (value: unknown) => void);
    fail.push(reject);
  }));
  return { calls, release, fail, request };
}

beforeEach(() => setAuthToken('token-a'));
afterEach(() => setAuthToken(null));

test('dois pedidos de vínculos ao mesmo tempo viram um, e nada fica guardado depois', async () => {
  const { calls, release, request } = fake();
  const first = request('GET', PATH);
  const second = request('GET', PATH);
  assert.equal(calls.length, 1);
  release[0]('resposta');
  assert.deepEqual(await Promise.all([first, second]), ['resposta', 'resposta']);
  void request('GET', PATH);
  assert.equal(calls.length, 2);
});

test('só vínculos são compartilhados', () => {
  const { calls, request } = fake();
  void request('GET', '/patient/tasks?page=1&per_page=50');
  void request('GET', '/patient/tasks?page=1&per_page=50');
  assert.equal(calls.length, 2);
});

test('falha chega a quem esperava e não fica guardada', async () => {
  const { calls, fail, request } = fake();
  const first = request('GET', PATH);
  const second = request('GET', PATH);
  fail[0](new Error('sem conexão'));
  await assert.rejects(first, /sem conexão/);
  await assert.rejects(second, /sem conexão/);
  void request('GET', PATH);
  assert.equal(calls.length, 2);
});

test('depois de uma escrita o pedido de vínculos é novo, antes e depois de ela voltar', async () => {
  const { calls, release, request } = fake();
  void request('GET', PATH);
  const write = request('POST', '/bonds/8/end');
  void request('GET', PATH);
  assert.equal(calls.length, 3);
  release[1]('ok');
  await write;
  void request('GET', PATH);
  assert.equal(calls.length, 4);
});

test('logout e troca de usuário descartam o pedido em andamento', () => {
  const { calls, request } = fake();
  void request('GET', PATH);
  setAuthToken(null);
  // Mesmo que o token voltasse a ser o de antes, o que estava guardado já não vale.
  setAuthToken('token-a');
  void request('GET', PATH);
  assert.equal(calls.length, 2);
  setAuthToken('token-b');
  void request('GET', PATH);
  assert.equal(calls.length, 3);
});
