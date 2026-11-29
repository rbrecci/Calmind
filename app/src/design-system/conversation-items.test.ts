import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { buildConversationItems, canLoadOlder, createArrivalTracker } from './conversation-items.ts';

function localIso(day: number, hour = 9, minute = 0): string {
  return new Date(2026, 10, day, hour, minute).toISOString();
}

const NOW = new Date(2026, 10, 28, 10, 0);
const message = (id: number, day: number, hour = 9) => ({ id, sent_at: localIso(day, hour) });
const keys = (items: { key: string }[]) => items.map((item) => item.key);

describe('buildConversationItems', () => {
  test('sem mensagem nem rascunho, não há item', () => {
    assert.deepEqual(buildConversationItems([], [], NOW), []);
  });

  // A lista é invertida: o índice 0 fica embaixo. O separador vem depois das mensagens do dia dele
  // no array para aparecer acima delas na tela.
  test('a mais recente vem primeiro e cada separador fecha o seu dia', () => {
    const items = buildConversationItems([message(1, 12), message(2, 12, 18), message(3, 27)], [], NOW);
    assert.deepEqual(keys(items), ['message-3', 'day-2026-11-27', 'message-2', 'message-1', 'day-2026-11-12']);
    assert.deepEqual(items.flatMap((item) => item.type === 'day' ? [item.label] : []), ['Sexta, 27/11', 'Quinta, 12/11']);
  });

  test('o rascunho fica abaixo de tudo, o último escrito por último', () => {
    const items = buildConversationItems([message(1, 27)], [{ id: 1 }, { id: 2 }], NOW);
    assert.deepEqual(keys(items), ['draft-2', 'draft-1', 'message-1', 'day-2026-11-27']);
  });

  test('carregar anteriores só acrescenta no fim, e as chaves de antes continuam', () => {
    const recent = [message(3, 12, 18), message(4, 27)];
    const before = keys(buildConversationItems(recent, [], NOW));
    const after = keys(buildConversationItems([message(1, 5), message(2, 12), ...recent], [], NOW));
    assert.deepEqual(after, ['message-4', 'day-2026-11-27', 'message-3', 'message-2', 'day-2026-11-12', 'message-1', 'day-2026-11-05']);
    assert.deepEqual(after.slice(0, 3), before.slice(0, 3));
  });

  // Hora fora da ordem do id não pode repetir chave na lista.
  test('o mesmo dia em dois trechos não repete a chave', () => {
    const items = buildConversationItems([message(1, 12), message(2, 13), message(3, 12)], [], NOW);
    assert.equal(new Set(keys(items)).size, items.length);
    assert.equal(keys(items)[1], 'day-2026-11-12');
  });

  test('os itens levam os próprios objetos recebidos', () => {
    const only = message(7, 27);
    const draft = { id: 1 };
    const [first, second] = buildConversationItems([only], [draft], NOW);
    assert.ok(first.type === 'draft' && first.draft === draft);
    assert.ok(second.type === 'message' && second.message === only);
  });
});

describe('canLoadOlder', () => {
  test('rolar para cima pede quando há anteriores e nada está em andamento', () => {
    assert.equal(canLoadOlder(true, 'idle', 'scroll'), true);
    assert.equal(canLoadOlder(false, 'idle', 'scroll'), false);
  });

  test('não duplica o pedido que já está correndo', () => {
    assert.equal(canLoadOlder(true, 'loading', 'scroll'), false);
    assert.equal(canLoadOlder(true, 'loading', 'retry'), false);
  });

  // Sem isso, o aviso de erro muda o tamanho da lista, a lista avisa o fim de novo e o pedido
  // se repete sozinho.
  test('depois de falhar, só o "Tentar de novo" pede', () => {
    assert.equal(canLoadOlder(true, 'failed', 'scroll'), false);
    assert.equal(canLoadOlder(true, 'failed', 'retry'), true);
  });
});

describe('createArrivalTracker', () => {
  function tracking() {
    let time = 0;
    return { tracker: createArrivalTracker(() => time), at: (next: number) => { time = next; } };
  }

  test('o que estava na abertura não anima, nem as anteriores carregadas depois', () => {
    const { tracker, at } = tracking();
    tracker.observe([10, 11]);
    at(100);
    tracker.observe([8, 9, 10, 11]);
    for (const id of [8, 9, 10, 11]) assert.equal(tracker.isNew(id), false);
  });

  test('o que chega depois anima uma vez só', () => {
    const { tracker, at } = tracking();
    tracker.observe([10]);
    at(100);
    tracker.observe([10, 11]);
    // Observar de novo a mesma lista, como num segundo render, não muda a resposta.
    tracker.observe([10, 11]);
    assert.equal(tracker.isNew(11), true);
    tracker.shown(11);
    tracker.observe([10, 11]);
    assert.equal(tracker.isNew(11), false);
  });

  test('conversa aberta vazia anima a primeira mensagem', () => {
    const { tracker } = tracking();
    tracker.observe([]);
    tracker.observe([1]);
    assert.equal(tracker.isNew(1), true);
  });

  // Quem estava lendo lá em cima só monta o balão novo ao rolar até ele, e aí não há entrada.
  test('mensagem que só monta bem depois de chegar não anima', () => {
    const { tracker, at } = tracking();
    tracker.observe([10]);
    tracker.observe([10, 11]);
    at(5000);
    assert.equal(tracker.isNew(11), false);
  });
});
