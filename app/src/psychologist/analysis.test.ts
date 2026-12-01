import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Analysis } from '../api/psychologist/types.ts';
import { ApiError } from '../api/types.ts';
import { analysisPeriod, previousVersions, requestErrorMessage, reviewError, summaryError } from './analysis.ts';

test('o período termina hoje e conta o dia de hoje', () => {
  const now = new Date(2026, 10, 29, 23, 30);
  assert.deepEqual(analysisPeriod(7, now), { period_start: '2026-11-23', period_end: '2026-11-29' });
  assert.deepEqual(analysisPeriod(15, now), { period_start: '2026-11-15', period_end: '2026-11-29' });
  assert.deepEqual(analysisPeriod(30, now), { period_start: '2026-10-31', period_end: '2026-11-29' });
  assert.deepEqual(analysisPeriod(7, new Date(2027, 0, 3, 8)), { period_start: '2026-12-28', period_end: '2027-01-03' });
});

test('cada recusa do pedido tem a sua mensagem', () => {
  assert.equal(requestErrorMessage(new ApiError(403, 'x')), 'O paciente não autorizou o uso de IA.');
  assert.equal(requestErrorMessage(new ApiError(422, 'x')), 'Não há relatos compartilhados no período escolhido.');
  assert.equal(requestErrorMessage(new ApiError(422, 'Os dados enviados são inválidos.', { period_end: ['Data inválida.'] })), 'Os dados enviados são inválidos. Data inválida.');
  assert.equal(requestErrorMessage(new ApiError(502, 'x')), 'Serviço de IA indisponível. Nada foi salvo, tente de novo.');
  assert.equal(requestErrorMessage(new ApiError(409, 'x')), 'O vínculo não está ativo. Não é possível gerar resumo.');
  assert.equal(requestErrorMessage(new ApiError(0, 'Sem conexão.')), 'Sem conexão.');
  assert.equal(requestErrorMessage(new Error('interno')), 'Não foi possível concluir a ação. Tente novamente.');
});

test('404 na revisão quer dizer que a sugestão expirou', () => {
  assert.deepEqual(reviewError(new ApiError(404, 'Recurso não encontrado.')), { expired: true, message: 'A sugestão expirou, gere de novo.' });
  assert.deepEqual(reviewError(new ApiError(409, 'Somente leitura.')), { expired: false, message: 'Somente leitura.' });
});

test('resumo vazio não é enviado', () => {
  assert.equal(summaryError('  \n '), 'O resumo não pode ficar vazio.');
  assert.equal(summaryError('a'.repeat(20001)), 'Use até 20000 caracteres.');
  assert.equal(summaryError('Texto.'), null);
});

test('versões anteriores deixam a atual de fora, da mais nova para a mais antiga', () => {
  const version = (id: number) => ({ id, body: `v${id}`, edited_at: '', edited_by_user_id: 2 });
  const analysis = { versions: [version(1), version(2), version(3)] } as Analysis;
  assert.deepEqual(previousVersions(analysis).map((item) => item.id), [2, 1]);
  assert.deepEqual(previousVersions({ versions: [version(1)] } as Analysis), []);
  assert.deepEqual(analysis.versions.map((item) => item.id), [1, 2, 3]);
});
