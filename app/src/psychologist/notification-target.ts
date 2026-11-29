import type { Notification, PsychologistApi } from '../api/psychologist/types.ts';
import { loadFirstItems } from '../patient/load-pages.ts';
import { collectPages } from './resource.ts';

export type NotificationTarget = { kind: 'chat' | 'medication'; patientId: number } | { kind: 'requests' } | null;

const MEDICATION_TYPES = ['medication.confirmed', 'medication.refused', 'medication.suspended'];

// `resource_id` é a medicação: dela sai o vínculo, e do vínculo, o paciente.
async function medicationTarget(medicationId: number, api: Pick<PsychologistApi, 'patients' | 'medication'>): Promise<NotificationTarget> {
  const { bond_id } = await api.medication(medicationId);
  for (const status of ['active', 'ended'] as const) {
    const patients = await collectPages((page) => api.patients({ status, page, per_page: 50 }));
    const found = patients.find((patient) => patient.bond_id === bond_id);
    if (found) return { kind: 'medication', patientId: found.patient.id };
  }
  return null;
}

export async function notificationTarget(
  notification: Notification,
  api: Pick<PsychologistApi, 'patients' | 'messages' | 'medication'>,
): Promise<NotificationTarget> {
  if (notification.type === 'bond.requested') return { kind: 'requests' };
  if (MEDICATION_TYPES.includes(notification.type)) return medicationTarget(notification.resource_id, api);
  if (notification.type !== 'message.received') return null;

  const active = await collectPages((page) => api.patients({ status: 'active', page, per_page: 50 }));
  const ended = await collectPages((page) => api.patients({ status: 'ended', page, per_page: 50 }));
  for (const patient of [...active, ...ended]) {
    let afterId = 0;
    for (;;) {
      const result = await api.messages(patient.bond_id, { after_id: afterId, page: 1, per_page: 100 });
      if (result.data.some((message) => message.id === notification.resource_id)) {
        return { kind: 'chat', patientId: patient.patient.id };
      }
      if (!result.data.length) break;
      const lastId = result.data[result.data.length - 1].id;
      if (lastId >= notification.resource_id || lastId <= afterId || result.data.length >= result.meta.total) break;
      afterId = lastId;
    }
  }
  return null;
}

export function loadUnreadNotifications(api: Pick<PsychologistApi, 'notifications'>, limit: number) {
  return loadFirstItems((query) => api.notifications({ unread: 1, ...query }), limit);
}

// Marca como lida antes de procurar o destino: se a busca falhar, ela não volta para a lista.
export async function openNotification(
  notification: Notification,
  api: Pick<PsychologistApi, 'patients' | 'messages' | 'medication' | 'readNotification'>,
) {
  await api.readNotification(notification.id);
  return notificationTarget(notification, api);
}
