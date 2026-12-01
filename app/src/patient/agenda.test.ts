import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Appointment } from '../api/patient/types.ts';
import { agendaRows, appointmentStatus, calendarDays, groupAppointments, nextAppointment } from './agenda.ts';

process.env.TZ = 'America/Sao_Paulo';
const appointment: Appointment = { id: 1, bond_id: 8, scheduled_at: '2026-11-03T10:00:00-03:00', status: 'scheduled', modality: 'online', notes: null, created_at: '', psychologist: { id: 1, name: 'Profissional fictício' } };

test('calendário respeita o início da semana, o ano bissexto e o horário local', () => {
  const days = calendarDays(new Date(2024, 1, 1), [
    { ...appointment, scheduled_at: '2024-03-01T01:00:00Z' },
  ]);
  assert.equal(days.length, 35);
  assert.deepEqual(days.slice(0, 4), [null, null, null, null]);
  assert.deepEqual(days[32], { day: 29, hasAppointment: true });
  assert.equal(days[33], null);
});

test('agrupa consultas no dia do aparelho e separa próximas e passadas', () => {
  const data = [appointment, { ...appointment, id: 2, scheduled_at: '2026-10-28T12:00:00-03:00', status: 'done' as const },
    { ...appointment, id: 3, scheduled_at: '2026-11-04T01:00:00+14:00', status: 'rescheduled' as const }];
  const result = groupAppointments(data, new Date('2026-10-29T12:00:00-03:00'));
  assert.equal(result.upcoming.length, 1);
  assert.equal(result.upcoming[0].day, '2026-11-03');
  assert.deepEqual(result.upcoming[0].appointments.map((a) => a.id), [3, 1]);
  assert.equal(result.past[0].day, '2026-10-28');
  assert.deepEqual(data.map((a) => a.id), [1, 2, 3]);
});

test('consulta às 23:30 de Brasília fica no próprio dia, e não no seguinte em UTC', () => {
  const late = { ...appointment, scheduled_at: '2026-11-03T23:30:00-03:00' };
  const result = groupAppointments([late], new Date('2026-11-01T12:00:00-03:00'));
  assert.deepEqual(result.upcoming.map((group) => group.day), ['2026-11-03']);
});

test('agenda vazia e todos os estados do contrato têm representação', () => {
  assert.deepEqual(groupAppointments([]), { upcoming: [], past: [] });
  assert.deepEqual(['scheduled', 'rescheduled', 'cancelled', 'done'].map((s) => appointmentStatus(s as Appointment['status'])), ['Agendada', 'Reagendada', 'Cancelada', 'Realizada']);
});

test('próxima consulta é a marcada mais cedo no futuro, ignorando passada, cancelada e realizada', () => {
  const now = new Date('2026-11-24T12:00:00-03:00');
  const data: Appointment[] = [
    { ...appointment, id: 1, scheduled_at: '2026-11-30T10:00:00-03:00', status: 'scheduled' },
    { ...appointment, id: 2, scheduled_at: '2026-11-20T10:00:00-03:00', status: 'scheduled' },
    { ...appointment, id: 3, scheduled_at: '2026-11-25T09:00:00-03:00', status: 'cancelled' },
    { ...appointment, id: 4, scheduled_at: '2026-11-26T09:00:00-03:00', status: 'rescheduled' },
    { ...appointment, id: 5, scheduled_at: '2026-11-25T08:00:00-03:00', status: 'done' },
  ];
  assert.equal(nextAppointment(data, now)?.id, 4);
  assert.deepEqual(data.map((a) => a.id), [1, 2, 3, 4, 5]);
});

test('sem consulta agendada no futuro não há próxima', () => {
  const now = new Date('2026-11-24T12:00:00-03:00');
  assert.equal(nextAppointment([], now), null);
  assert.equal(nextAppointment([{ ...appointment, scheduled_at: '2026-11-24T11:59:00-03:00' }], now), null);
});

test('a lista paginável leva o dia só na primeira consulta de cada dia', () => {
  const rows = agendaRows([
    { day: '2026-11-03', appointments: [appointment, { ...appointment, id: 2 }] },
    { day: '2026-11-04', appointments: [{ ...appointment, id: 3 }] },
  ]);
  assert.deepEqual(rows.map((row) => [row.appointment.id, row.header]), [[1, '2026-11-03'], [2, null], [3, '2026-11-04']]);
});
