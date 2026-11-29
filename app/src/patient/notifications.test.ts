import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadUnreadNotifications, notificationDestination, notificationRoute, notificationText, openNotification } from './notifications.ts';
import { ApiError } from '../api/types.ts';
import type { PatientBond, PatientNotification } from '../api/patient/types.ts';

test('notificações mostram somente tipo e destino, sem conteúdo clínico', () => {
  assert.equal(notificationText('message.received'), 'Você recebeu uma mensagem');
  assert.equal(notificationDestination('message.received'), '/chat');
  assert.equal(notificationDestination('task.assigned'), '/tasks');
  assert.equal(notificationDestination('appointment.cancelled'), '/agenda');
  assert.equal(notificationDestination('bond.accepted'), '/home');
  assert.equal(notificationText('task.due_soon'), 'Uma tarefa vence hoje');
  assert.equal(notificationDestination('task.due_soon'), '/tasks');
  assert.equal(notificationText('appointment.upcoming'), 'Você tem uma consulta nas próximas 24 horas');
  assert.equal(notificationDestination('appointment.upcoming'), '/agenda');
  assert.equal(notificationText('bond.ended'), 'Um vínculo foi encerrado');
  assert.equal(notificationDestination('bond.ended'), '/home');
  assert.equal(notificationDestination('appointment.future_unknown'), '/notifications');
  assert.equal(notificationText('segredo clínico'), 'Você tem uma nova notificação');
  assert.equal(notificationDestination('segredo clínico'), '/notifications');
});

test('notificação antiga abre o vínculo da mensagem, mesmo com outro vínculo ativo', async () => {
  const bond: PatientBond = { id: 8, status: 'ended', origin: 'catalog', requested_at: '', responded_at: null, ended_at: '', unread_messages: 0, psychologist: { id: 1, name: 'Profissional fictício', crp: '06/000001' } };
  const notification: PatientNotification = { id: 5, type: 'message.received', resource_id: 40, created_at: '', read_at: null };
  const queries: unknown[] = [];
  const route = await notificationRoute({
    bonds: async () => ({ data: [{ ...bond, id: 9, status: 'active' }, bond], meta: { total: 2, page: 1, per_page: 50 } }),
    messages: async (id, query) => {
      queries.push([id, query]);
      return { data: [{ id: id === 8 ? 40 : 41, bond_id: id, sender_user_id: 2, mine: false, body: 'Texto fictício', sent_at: '', read_at: null }], meta: { total: 1, page: 1, per_page: 1 } };
    },
  }, notification);
  assert.deepEqual(route, { pathname: '/chat', params: { bondId: 8 } });
  assert.deepEqual(queries, [[9, { after_id: 39, per_page: 1 }], [8, { after_id: 39, per_page: 1 }]]);
});

test('notificação sem mensagem acessível mostra erro, sem abrir outra conversa', async () => {
  await assert.rejects(notificationRoute({
    bonds: async () => ({ data: [], meta: { total: 0, page: 1, per_page: 50 } }),
    messages: async () => { throw new Error('não pode consultar sem vínculo'); },
  }, { id: 5, type: 'message.received', resource_id: 40, created_at: '', read_at: null }), (e: unknown) => e instanceof ApiError && e.status === 404);
});

test('a lista pede só as não lidas, o bastante para o que está na tela', async () => {
  const queries: unknown[] = [];
  const result = await loadUnreadNotifications({
    notifications: async (query) => {
      queries.push(query);
      const id = query!.page!;
      return { data: [{ id, type: 'task.assigned', resource_id: 1, created_at: '', read_at: null }], meta: { total: 60, page: id, per_page: 20 } };
    },
  }, 1);
  assert.deepEqual(result.items.map((n) => n.id), [1]);
  assert.equal(result.total, 60);
  assert.deepEqual(queries, [{ page: 1, per_page: 1, unread: true }]);
});

test('notificação é marcada como lida mesmo quando o destino falha', async () => {
  const read: number[] = [];
  await assert.rejects(openNotification({
    readNotification: async (id) => { read.push(id); return { id, type: 'message.received', resource_id: 40, created_at: '', read_at: '' }; },
    bonds: async () => ({ data: [], meta: { total: 0, page: 1, per_page: 50 } }),
    messages: async () => { throw new Error('não pode consultar sem vínculo'); },
  }, { id: 5, type: 'message.received', resource_id: 40, created_at: '', read_at: null }), (e: unknown) => e instanceof ApiError && e.status === 404);
  assert.deepEqual(read, [5]);
});

test('medicação leva à tela de medicação, sem nome de remédio no texto', () => {
  assert.equal(notificationText('medication.registered'), 'Há um registro de medicação para confirmar');
  assert.equal(notificationText('medication.reminder'), 'Lembrete de adesão: confira os horários de hoje');
  assert.equal(notificationDestination('medication.registered'), '/medications');
  assert.equal(notificationDestination('medication.reminder'), '/medications');
});
