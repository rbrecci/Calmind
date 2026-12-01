import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ConsentAcceptance, ConsentTerm } from '../api/patient/types.ts';
import { ApiError } from '../api/types.ts';
import { loadAiConsent, revokeAiConsent } from './ai-consent.ts';

const term: ConsentTerm = { id: 2, type: 'ai_analysis', version: '1.0', body: 'Termo fictício.', effective_from: '', accepted: true };
const acceptance: ConsentAcceptance = { id: 9, consent_term_id: 2, type: 'ai_analysis', version: '1.0', accepted_at: '', revoked_at: null };

test('sem termo vigente a resposta é nula, e os outros erros sobem', async () => {
  assert.deepEqual(await loadAiConsent({ aiConsent: async () => term }), { term });
  assert.deepEqual(await loadAiConsent({ aiConsent: async () => { throw new ApiError(404, 'Recurso não encontrado.'); } }), { term: null });
  const offline = new ApiError(0, 'Sem conexão.');
  await assert.rejects(loadAiConsent({ aiConsent: async () => { throw offline; } }), (error) => error === offline);
});

test('revogar pega o id do aceite pelo POST idempotente e revoga esse id', async () => {
  const calls: unknown[] = [];
  await revokeAiConsent({
    acceptConsent: async (id) => { calls.push(['accept', id]); return acceptance; },
    revokeConsent: async (id) => { calls.push(['revoke', id]); return { ...acceptance, revoked_at: 'agora' }; },
  }, term);
  assert.deepEqual(calls, [['accept', 2], ['revoke', 9]]);
});

test('sem aceite não há o que revogar, e nada é aceito por engano', async () => {
  await assert.rejects(revokeAiConsent({
    acceptConsent: async () => { throw new Error('não pode aceitar'); },
    revokeConsent: async () => { throw new Error('não pode revogar'); },
  }, { ...term, accepted: false }), /não está autorizado/);
});
