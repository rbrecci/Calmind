import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Dose, PatientBond } from '../api/patient/types.ts';
import type { Medication, MedicationStatus } from '../api/types.ts';
import { doseTime, intakeSlot, loadMedications, medicationView, refusalError } from './medications.ts';

function medication(id: number, status: MedicationStatus, bondId = 8): Medication {
  return {
    id, bond_id: bondId, name: `Fictícia ${id}`, dosage: null, prescription_source: 'Médico fictício', status, schedules: [],
    confirmed_at: null, refused_at: null, refusal_reason: null, suspended_at: null, suspended_by: null, created_at: '', notice: 'Aviso.',
  };
}
function dose(medicationId: number, scheduled: string, taken = false): Dose {
  return { medication_id: medicationId, name: 'Fictícia', dosage: null, scheduled_for: scheduled, taken, marked_at: null };
}
const bond = (id: number, status: PatientBond['status']): PatientBond => ({
  id, status, origin: 'catalog', requested_at: '', responded_at: null, ended_at: null, unread_messages: 0,
  psychologist: { id: 1, name: 'Profissional fictício', crp: '06/000001' },
});

test('a tomada vai com a hora de parede do servidor, sem converter para o fuso do aparelho', () => {
  assert.equal(intakeSlot('2026-11-29T08:00:00-03:00'), '2026-11-29 08:00');
  assert.equal(intakeSlot('2026-11-29T23:30:00+00:00'), '2026-11-29 23:30');
  assert.equal(doseTime('2026-11-29T08:05:00-03:00'), '08:05');
});

test('horário futuro fica sem marcar e horário sem marcação nunca vira tomado', () => {
  const view = medicationView(
    [medication(2, 'active')],
    [dose(2, '2026-11-29T08:00:00-03:00'), dose(2, '2026-11-29T22:00:00-03:00')],
    [bond(8, 'active')],
    new Date('2026-11-29T12:00:00-03:00'),
  );
  assert.deepEqual(view.doses.map((item) => [item.future, item.taken]), [[false, false], [true, false]]);
});

test('com vínculo encerrado nada pede ação', () => {
  const view = medicationView(
    [medication(1, 'awaiting_confirmation'), medication(2, 'active', 5), medication(3, 'awaiting_confirmation', 5)],
    [dose(2, '2026-11-29T08:00:00-03:00')],
    [bond(8, 'active'), bond(5, 'ended')],
    new Date('2026-11-29T12:00:00-03:00'),
  );
  assert.deepEqual(view.toConfirm.map((item) => item.id), [1]);
  assert.deepEqual(view.doses, []);
  assert.equal(view.canAct(medication(1, 'active')), true);
  assert.equal(view.canAct(medication(2, 'active', 5)), false);
});

test('a tela pede tudo de uma vez, com as doses só do dia de hoje', async () => {
  const calls: unknown[] = [];
  const result = await loadMedications({
    medications: async (query) => { calls.push(['medications', query]); return { data: [medication(2, 'active')], meta: { total: 1, page: 1, per_page: 50 } }; },
    medicationDoses: async (query) => { calls.push(['doses', query]); return { data: [] }; },
    bonds: async (query) => { calls.push(['bonds', query]); return { data: [bond(8, 'active')], meta: { total: 1, page: 1, per_page: 50 } }; },
  }, new Date(2026, 10, 29, 12));
  assert.deepEqual(calls, [
    ['medications', { page: 1, per_page: 50 }],
    ['doses', { from: '2026-11-29', to: '2026-11-29' }],
    ['bonds', { page: 1, per_page: 50 }],
  ]);
  assert.equal(result.medications.length, 1);
  assert.equal(result.bonds.length, 1);
});

test('recusa exige motivo (CA-27.4)', () => {
  assert.equal(refusalError('   '), 'Informe o motivo da recusa.');
  assert.equal(refusalError('a'.repeat(2001)), 'Use até 2000 caracteres.');
  assert.equal(refusalError('Não tomo mais.'), null);
});
