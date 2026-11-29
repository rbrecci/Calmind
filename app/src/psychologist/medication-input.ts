import type { MedicationInput } from '../api/psychologist/types.ts';
import { ApiError } from '../api/types.ts';

// Formulário "Registrar medicação em uso" (RF-38), com os mesmos limites do MedicationWriteRequest.

export type MedicationFormValues = { name: string; dosage: string; source: string; days: number[]; times: string };
export type MedicationFormErrors = Partial<Record<keyof MedicationFormValues, string>>;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_SLOTS = 42;

function tooLong(value: string, max: number): string | undefined {
  return value.length > max ? `Use até ${max} caracteres.` : undefined;
}

export function buildMedicationInput(bondId: number, values: MedicationFormValues):
  { input: MedicationInput; errors?: undefined } | { errors: MedicationFormErrors; input?: undefined } {
  const name = values.name.trim();
  const dosage = values.dosage.trim();
  const source = values.source.trim();
  const times = [...new Set(values.times.split(/[\s,;]+/).filter(Boolean))].sort();
  const days = [...new Set(values.days)].sort((a, b) => a - b);
  const found: MedicationFormErrors = {
    name: name ? tooLong(name, 150) : 'Informe o nome.',
    dosage: tooLong(dosage, 100),
    source: source ? tooLong(source, 200) : 'Informe a origem da prescrição.',
    days: days.length ? undefined : 'Escolha ao menos um dia.',
    times: !times.length ? 'Informe ao menos um horário.'
      : !times.every((time) => TIME.test(time)) ? 'Use o formato HH:MM, como 08:00 ou 20:30.'
        : days.length * times.length > MAX_SLOTS ? `São no máximo ${MAX_SLOTS} combinações de dia e horário.` : undefined,
  };
  const errors = Object.fromEntries(Object.entries(found).filter(([, message]) => message)) as MedicationFormErrors;
  if (Object.keys(errors).length) return { errors };
  return { input: {
    bond_id: bondId, name, dosage: dosage || null, prescription_source: source,
    schedules: days.flatMap((weekday) => times.map((time_of_day) => ({ weekday, time_of_day }))),
  } };
}

// Onde cada chave do 422 aparece. Os horários chegam como "schedules.0.time_of_day".
function formField(key: string): keyof MedicationFormValues | null {
  if (key === 'name' || key === 'dosage') return key;
  if (key === 'prescription_source') return 'source';
  if (key.endsWith('.weekday')) return 'days';
  return key.startsWith('schedules') ? 'times' : null;
}

export function medicationServerErrors(error: unknown): MedicationFormErrors {
  const errors: MedicationFormErrors = {};
  if (!(error instanceof ApiError)) return errors;
  for (const [key, messages] of Object.entries(error.errors ?? {})) {
    const field = formField(key);
    if (field) errors[field] = messages.join(' ');
  }
  return errors;
}
