import type { Medication, MedicationSchedule, MedicationStatus } from '../api/types.ts';
import { formatDateTime } from '../design-system/format-date.ts';
import type { StatusTagKind } from '../design-system/status-kind.ts';

// O que os dois lados mostram da medicação (RF-27 a RF-29, RF-38, RF-39, RF-43).

export const MEDICATION_NOTICE = 'A plataforma não prescreve nem altera prescrição médica.';
export const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;

// O `notice` vem em cada registro; sem registro nenhum o aviso continua na tela. A segunda frase é
// o que o RF-43 pede além do que a API devolve.
export function medicationNotice(medications: readonly Medication[]): string {
  return `${medications[0]?.notice ?? MEDICATION_NOTICE} A prescrição é atribuição do médico.`;
}

const ORDER: Record<MedicationStatus, number> = { awaiting_confirmation: 0, active: 1, suspended: 2, refused: 3 };

// A mesma ordem da API, para os mocks.
export function orderMedications(medications: readonly Medication[]): Medication[] {
  return [...medications].sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.id - a.id);
}

export function medicationStatus(status: MedicationStatus): { kind: StatusTagKind; label: string } {
  return ({
    awaiting_confirmation: { kind: 'attention', label: 'Aguardando confirmação' },
    active: { kind: 'positive', label: 'Ativa' },
    suspended: { kind: 'negative', label: 'Suspensa' },
    refused: { kind: 'negative', label: 'Recusada' },
  } as const)[status];
}

export function medicationLastChange(medication: Medication, viewer: 'patient' | 'psychologist', now: Date = new Date()): string {
  const who = viewer === 'patient' ? ' por você' : ' pelo paciente';
  const [text, at] = {
    awaiting_confirmation: ['Registrada', medication.created_at],
    active: [`Confirmada${who}`, medication.confirmed_at],
    refused: [`Recusada${who}`, medication.refused_at],
    // CA-29.2: a suspensão diz de quem partiu.
    suspended: [medication.suspended_by === 'patient' ? `Suspensa${who}` : 'Suspensa', medication.suspended_at],
  }[medication.status];
  return at ? `${text} em ${formatDateTime(at, now)}` : `${text}`;
}

// Uma linha por horário: "08:00 · seg, qua".
export function scheduleLines(schedules: readonly MedicationSchedule[]): string[] {
  const days = new Map<string, number[]>();
  for (const { weekday, time_of_day } of schedules) days.set(time_of_day, [...(days.get(time_of_day) ?? []), weekday]);
  return [...days].sort(([a], [b]) => a.localeCompare(b)).map(([time, list]) =>
    `${time} · ${list.length === 7 ? 'todos os dias' : list.sort((a, b) => a - b).map((day) => WEEKDAYS[day]).join(', ')}`);
}
