import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import { ApiError } from '../api/types.ts';
import type { Message, PatientApi } from '../api/patient/types.ts';
import { mergeMessages } from '../conversation/message-window.ts';
import { deliverMessage, historyFor, lastOwnMessageId, watchConversation } from './conversation.ts';

const message: Message = { id: 1, bond_id: 8, sender_user_id: 2, mine: false, body: 'Olá', sent_at: '2026-10-29T08:00:00-03:00', read_at: null };

test('combina mensagens sem duplicar e mantém a ordem crescente', () => {
  const result = mergeMessages([{ ...message, id: 3 }, message], [{ ...message, read_at: '2026-10-29T09:00:00-03:00' }, { ...message, id: 2 }]);
  assert.deepEqual(result.map((m) => m.id), [1, 2, 3]);
  assert.ok(result[0].read_at);
});

test('falha de envio preserva o rascunho sem objeto entregue', async () => {
  const result = await deliverMessage({ sendMessage: async () => { throw new ApiError(0, 'Sem conexão'); } }, 8, 'Meu texto');
  assert.deepEqual(result, { status: 'failed', body: 'Meu texto', error: 'Sem conexão' });
  assert.deepEqual(await deliverMessage({ sendMessage: async () => message }, 8, 'Olá'), { status: 'sent', message });
});

test('polling usa after_id a cada 5 segundos, marca leitura e para ao sair de foco', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const queries: unknown[] = [];
  let reads = 0;
  const batches: Message[][] = [];
  const api: Pick<PatientApi, 'messages' | 'readMessages'> = {
    messages: async (_id, query) => {
      queries.push(query);
      return { data: queries.length === 1 ? [message] : [{ ...message, id: 2 }], meta: { total: 1, page: 1, per_page: 50 } };
    },
    readMessages: async () => ({ read: ++reads }),
  };
  const watch = watchConversation(api, 8, (batch) => batches.push(batch), () => assert.fail('erro inesperado'));
  await setImmediate();
  assert.equal(reads, 1);
  t.mock.timers.tick(4999); await setImmediate();
  assert.equal(queries.length, 1);
  t.mock.timers.tick(1); await setImmediate();
  assert.equal(queries.length, 2);
  assert.deepEqual(queries[1], { page: 1, per_page: 50, after_id: 1 });
  assert.equal(reads, 2);
  watch.stop(); t.mock.timers.tick(10000); await setImmediate();
  assert.equal(queries.length, 2);
  assert.equal(batches.length, 2);
});

test('resultado atrasado após sair de foco não atualiza conversa nem marca leitura', async () => {
  let release: ((value: Awaited<ReturnType<PatientApi['messages']>>) => void) | undefined;
  let reads = 0;
  let updates = 0;
  const watch = watchConversation({
    messages: () => new Promise((resolve) => { release = resolve; }),
    readMessages: async () => ({ read: ++reads }),
  }, 8, () => { updates++; }, () => assert.fail('erro inesperado'));
  watch.stop();
  release!({ data: [message], meta: { total: 1, page: 1, per_page: 50 } });
  await setImmediate();
  assert.equal(reads, 0);
  assert.equal(updates, 0);
});

test('sair de foco também cancela a busca das próximas páginas do histórico', async () => {
  let release: ((value: Awaited<ReturnType<PatientApi['messages']>>) => void) | undefined;
  let requests = 0;
  const watch = watchConversation({
    messages: () => {
      requests++;
      if (requests > 1) return Promise.resolve({ data: [], meta: { total: 0, page: 2, per_page: 50 } });
      return new Promise((resolve) => { release = resolve; });
    },
    readMessages: async () => ({ read: 0 }),
  }, 8, () => assert.fail('atualização depois de sair'), () => assert.fail('erro inesperado'));
  watch.stop();
  // 300 mensagens: sem parar, a abertura pediria em seguida a última página.
  release!({ data: [message], meta: { total: 300, page: 1, per_page: 50 } });
  await setImmediate();
  assert.equal(requests, 1);
});

test('o estado de leitura aparece só na última mensagem própria', () => {
  const history = [{ ...message, id: 1, mine: true }, { ...message, id: 2, mine: true }, { ...message, id: 3 }];
  assert.equal(lastOwnMessageId(history), 2);
  assert.equal(lastOwnMessageId([message]), null);
  assert.equal(lastOwnMessageId([]), null);
});

// Servidor de mentira com a mesma ordem e os mesmos filtros da API.
function fakeChat(total: number, bondId = 8) {
  const all: Message[] = Array.from({ length: total }, (_, index) => ({ ...message, id: index + 1, bond_id: bondId }));
  const queries: object[] = [];
  const api: Pick<PatientApi, 'messages' | 'readMessages'> = {
    messages: async (_id, query = {}) => {
      queries.push(query);
      const rows = all.filter((m) => m.id > (query.after_id ?? 0));
      const page = query.page ?? 1;
      const size = query.per_page ?? 50;
      return { data: rows.slice((page - 1) * size, page * size).map((m) => ({ ...m })), meta: { total: rows.length, page, per_page: size } };
    },
    readMessages: async () => ({ read: 0 }),
  };
  return { all, queries, api };
}
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
const idsOf = (messages: Message[]) => messages.map((m) => m.id);
const unexpected = () => assert.fail('erro inesperado');

test('abre nas mensagens recentes e traz as anteriores sem perder nem duplicar', async () => {
  const { queries, api } = fakeChat(120);
  const history = historyFor(null, 8);
  let shown: Message[] = [];
  const watch = watchConversation(api, 8, (list) => { shown = list; }, unexpected, history);
  await setImmediate();
  assert.deepEqual(idsOf(shown), range(51, 120));
  assert.equal(history.firstPage, 2);
  await watch.older();
  assert.deepEqual(idsOf(shown), range(1, 120));
  assert.equal(history.firstPage, 1);
  const requests = queries.length;
  await watch.older();
  assert.equal(queries.length, requests);
  watch.stop();
});

test('polling sem mensagem nova nem leitura nova não publica de novo', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { api } = fakeChat(3);
  let published = 0;
  const watch = watchConversation(api, 8, () => { published++; }, unexpected);
  await setImmediate();
  t.mock.timers.tick(5000); await setImmediate();
  t.mock.timers.tick(5000); await setImmediate();
  assert.equal(published, 1);
  watch.stop();
});

test('voltar ao foco mantém o que havia e pede só o que é novo', async () => {
  const { all, queries, api } = fakeChat(300);
  const history = historyFor(null, 8);
  const first = watchConversation(api, 8, () => {}, unexpected, history);
  await setImmediate();
  first.stop();
  queries.length = 0;
  all.push({ ...message, id: 301 });
  let shown: Message[] = [];
  const second = watchConversation(api, 8, (list) => { shown = list; }, unexpected, historyFor(history, 8));
  await setImmediate();
  assert.deepEqual(queries, [{ page: 1, per_page: 50, after_id: 300 }]);
  assert.deepEqual(idsOf(shown), range(251, 301));
  second.stop();
});

test('voltar ao foco atualiza o "Lida" da minha última mensagem', async () => {
  const { all, queries, api } = fakeChat(10);
  all[7] = { ...all[7], mine: true };
  const history = historyFor(null, 8);
  const first = watchConversation(api, 8, () => {}, unexpected, history);
  await setImmediate();
  first.stop();
  queries.length = 0;
  all[7] = { ...all[7], read_at: '2026-10-29T09:00:00-03:00' };
  let shown: Message[] = [];
  const second = watchConversation(api, 8, (list) => { shown = list; }, unexpected, history);
  await setImmediate();
  assert.deepEqual(queries, [{ page: 1, per_page: 50, after_id: 7 }]);
  assert.ok(shown.find((m) => m.id === 8)?.read_at);
  second.stop();
});

test('histórico de um vínculo nunca é usado em outro', async () => {
  const other = historyFor(null, 8);
  const first = watchConversation(fakeChat(3).api, 8, () => {}, unexpected, other);
  await setImmediate();
  first.stop();
  assert.equal(historyFor(other, 8), other);
  assert.deepEqual(historyFor(other, 9).messages, []);
  // Mesmo entregue por engano ao vínculo 9, o histórico do 8 é ignorado.
  let shown: Message[] = [];
  const second = watchConversation(fakeChat(2, 9).api, 9, (list) => { shown = list; }, unexpected, other);
  await setImmediate();
  assert.deepEqual(shown.map((m) => m.bond_id), [9, 9]);
  second.stop();
});

test('mensagem enviada entra na conversa sem avançar o que já foi recebido', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { all, queries, api } = fakeChat(3);
  let shown: Message[] = [];
  const watch = watchConversation(api, 8, (list) => { shown = list; }, unexpected);
  await setImmediate();
  all.push({ ...message, id: 4 }, { ...message, id: 5, mine: true });
  watch.add({ ...message, id: 5, mine: true });
  assert.deepEqual(idsOf(shown), [1, 2, 3, 5]);
  queries.length = 0;
  t.mock.timers.tick(5000); await setImmediate();
  assert.deepEqual(queries, [{ page: 1, per_page: 50, after_id: 3 }]);
  assert.deepEqual(idsOf(shown), range(1, 5));
  watch.stop();
});

test('envio com anexo leva o arquivo, e a falha o preserva para reenviar', async () => {
  const photo = { kind: 'image' as const, uri: 'file:///cache/anexos/envio-1.jpg', name: 'anexo.jpg', mimeType: 'image/jpeg', size: 10 };
  const sent: unknown[] = [];
  const delivered = await deliverMessage({ sendMessage: async (_bond, body, attachment) => { sent.push([body, attachment]); return message; } }, 8, '', photo);
  assert.deepEqual(delivered, { status: 'sent', message });
  assert.deepEqual(sent, [['', photo]]);
  const failed = await deliverMessage({ sendMessage: async () => { throw new ApiError(413, 'Os dados enviados são grandes demais.'); } }, 8, '', photo);
  assert.deepEqual(failed, { status: 'failed', body: '', attachment: photo, error: 'Os dados enviados são grandes demais.' });
});
