import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Medication } from '../api/types.ts';
import { formatDateTime } from '../design-system/format-date.ts';
import { MEDICATION_NOTICE, medicationLastChange, medicationNotice, medicationStatus, orderMedications, scheduleLines } from './medication.ts';

const base: Medication = {
  id: 1, bond_id: 8, name: 'Fictícia', dosage: null, prescription_source: 'Médico fictício', status: 'awaiting_confirmation',
  schedules: [{ weekday: 1, time_of_day: '08:00' }], confirmed_at: null, refused_at: null, refusal_reason: null,
  suspended_at: null, suspended_by: null, created_at: '2026-11-20T10:00:00-03:00', notice: MEDICATION_NOTICE,
};
const AT = '2026-11-26T10:00:00-03:00';

test('o aviso vem da API, aparece com lista vazia e diz que a prescrição é do médico', () => {
  assert.equal(medicationNotice([]), 'A plataforma não prescreve nem altera prescrição médica. A prescrição é atribuição do médico.');
  assert.equal(medicationNotice([{ ...base, notice: 'Aviso do servidor.' }]), 'Aviso do servidor. A prescrição é atribuição do médico.');
});

test('ordem: aguardando, ativa, suspensa, recusada e, dentro de cada, a mais nova', () => {
  const items: Medication[] = [
    { ...base, id: 1, status: 'refused' }, { ...base, id: 2, status: 'active' }, { ...base, id: 3 },
    { ...base, id: 4, status: 'suspended' }, { ...base, id: 5, status: 'active' },
  ];
  assert.deepEqual(orderMedications(items).map((item) => item.id), [3, 5, 2, 4, 1]);
  assert.deepEqual(items.map((item) => item.id), [1, 2, 3, 4, 5]);
});

test('cada situação tem rótulo e cor de etiqueta', () => {
  assert.deepEqual(medicationStatus('awaiting_confirmation'), { kind: 'attention', label: 'Aguardando confirmação' });
  assert.deepEqual(medicationStatus('active'), { kind: 'positive', label: 'Ativa' });
  assert.deepEqual(medicationStatus('suspended'), { kind: 'negative', label: 'Suspensa' });
  assert.deepEqual(medicationStatus('refused'), { kind: 'negative', label: 'Recusada' });
});

test('a última mudança traz a data e quem mudou', () => {
  const now = new Date('2026-11-29T12:00:00-03:00');
  const when = formatDateTime(AT, now);
  const suspended: Medication = { ...base, status: 'suspended', confirmed_at: base.created_at, suspended_at: AT, suspended_by: 'patient' };
  assert.equal(medicationLastChange(base, 'psychologist', now), `Registrada em ${formatDateTime(base.created_at, now)}`);
  assert.equal(medicationLastChange({ ...base, status: 'active', confirmed_at: AT }, 'psychologist', now), `Confirmada pelo paciente em ${when}`);
  assert.equal(medicationLastChange({ ...base, status: 'refused', refused_at: AT }, 'psychologist', now), `Recusada pelo paciente em ${when}`);
  assert.equal(medicationLastChange(suspended, 'psychologist', now), `Suspensa pelo paciente em ${when}`);
  assert.equal(medicationLastChange({ ...suspended, suspended_by: null }, 'psychologist', now), `Suspensa em ${when}`);
  assert.equal(medicationLastChange({ ...base, status: 'active', confirmed_at: AT }, 'patient', now), `Confirmada por você em ${when}`);
  assert.equal(medicationLastChange(suspended, 'patient', now), `Suspensa por você em ${when}`);
});

test('horários são agrupados por hora, com os dias na ordem da semana', () => {
  assert.deepEqual(scheduleLines([
    { weekday: 3, time_of_day: '20:00' }, { weekday: 1, time_of_day: '08:00' }, { weekday: 0, time_of_day: '08:00' },
  ]), ['08:00 · dom, seg', '20:00 · qua']);
  assert.deepEqual(scheduleLines([0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, time_of_day: '07:30' }))), ['07:30 · todos os dias']);
});
