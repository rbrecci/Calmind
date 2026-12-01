import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../api/types.ts';
import { buildMedicationInput, medicationServerErrors, type MedicationFormValues } from './medication-input.ts';

const values: MedicationFormValues = { name: ' Fictícia ', dosage: ' ', source: ' Dr. Fictício ', days: [3, 1], times: '20:00, 08:00 20:00' };

test('monta um horário para cada dia escolhido, sem repetir', () => {
  assert.deepEqual(buildMedicationInput(8, values), { input: {
    bond_id: 8, name: 'Fictícia', dosage: null, prescription_source: 'Dr. Fictício',
    schedules: [
      { weekday: 1, time_of_day: '08:00' }, { weekday: 1, time_of_day: '20:00' },
      { weekday: 3, time_of_day: '08:00' }, { weekday: 3, time_of_day: '20:00' },
    ],
  } });
});

test('origem, nome, dia e horário são obrigatórios (CA-38.2)', () => {
  assert.deepEqual(buildMedicationInput(8, { name: ' ', dosage: '', source: '', days: [], times: ' ' }), { errors: {
    name: 'Informe o nome.',
    source: 'Informe a origem da prescrição.',
    days: 'Escolha ao menos um dia.',
    times: 'Informe ao menos um horário.',
  } });
});

test('horário precisa ser HH:MM', () => {
  for (const times of ['8:00', '24:00', '12:60', '08h00', '08:00, noite']) {
    assert.deepEqual(buildMedicationInput(8, { ...values, times }), { errors: { times: 'Use o formato HH:MM, como 08:00 ou 20:30.' } });
  }
});

test('respeita os limites de tamanho e de horários da API', () => {
  assert.deepEqual(buildMedicationInput(8, { ...values, name: 'a'.repeat(151), dosage: 'a'.repeat(101), source: 'a'.repeat(201) }), { errors: {
    name: 'Use até 150 caracteres.', dosage: 'Use até 100 caracteres.', source: 'Use até 200 caracteres.',
  } });
  const seven = { ...values, days: [0, 1, 2, 3, 4, 5, 6], times: '01:00 02:00 03:00 04:00 05:00 06:00 07:00' };
  assert.deepEqual(buildMedicationInput(8, seven), { errors: { times: 'São no máximo 42 combinações de dia e horário.' } });
});

test('erro 422 da API cai no campo certo', () => {
  const error = new ApiError(422, 'Os dados enviados são inválidos.', {
    name: ['Nome.'], dosage: ['Dose.'], prescription_source: ['Origem.'],
    'schedules.0.weekday': ['Dia.'], 'schedules.1.time_of_day': ['Hora.'],
  });
  assert.deepEqual(medicationServerErrors(error), { name: 'Nome.', dosage: 'Dose.', source: 'Origem.', days: 'Dia.', times: 'Hora.' });
  assert.deepEqual(medicationServerErrors(new ApiError(422, 'x', { schedules: ['Horários.'] })), { times: 'Horários.' });
  assert.deepEqual(medicationServerErrors(new ApiError(409, 'Vínculo encerrado.')), {});
});
