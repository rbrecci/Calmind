import type { Dose, PatientApi, PatientBond } from '../api/patient/types.ts';
import type { Medication } from '../api/types.ts';
import { dayKey } from '../design-system/calendar.ts';
import { loadPatientPages } from './load-pages.ts';

// A API compara o horário com a agenda no relógio dela: vai a hora escrita no `scheduled_for`,
// sem passar pelo fuso do aparelho.
export function doseTime(scheduledFor: string): string {
  return scheduledFor.slice(11, 16);
}

export function intakeSlot(scheduledFor: string): string {
  return `${scheduledFor.slice(0, 10)} ${doseTime(scheduledFor)}`;
}

export function refusalError(reason: string): string | null {
  const text = reason.trim();
  if (!text) return 'Informe o motivo da recusa.';
  return text.length > 2000 ? 'Use até 2000 caracteres.' : null;
}

export async function loadMedications(api: Pick<PatientApi, 'medications' | 'medicationDoses' | 'bonds'>, now: Date = new Date()) {
  const today = dayKey(now);
  const [medications, doses, bonds] = await Promise.all([
    loadPatientPages(api.medications),
    api.medicationDoses({ from: today, to: today }),
    loadPatientPages(api.bonds),
  ]);
  return { medications, doses: doses.data, bonds };
}

// A API recusa qualquer ação em vínculo encerrado (409), então essas medicações não pedem
// confirmação, não entram nas doses do dia e ficam só para leitura.
export function medicationView(medications: Medication[], doses: Dose[], bonds: PatientBond[], now: Date = new Date()) {
  const activeBonds = new Set(bonds.filter((bond) => bond.status === 'active').map((bond) => bond.id));
  const canAct = (medication: Medication) => activeBonds.has(medication.bond_id);
  const open = new Set(medications.filter(canAct).map((medication) => medication.id));
  return {
    canAct,
    toConfirm: medications.filter((medication) => medication.status === 'awaiting_confirmation' && canAct(medication)),
    doses: doses.filter((dose) => open.has(dose.medication_id))
      .map((dose) => ({ ...dose, future: Date.parse(dose.scheduled_for) > now.getTime() })),
  };
}
