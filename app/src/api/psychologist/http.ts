import { messageForm } from '../../conversation/attachment.ts';
import { appendFile } from '../http.ts';
import type { PsychologistApi, RegistrationInput } from './types.ts';

type Request = <T>(method: string, path: string, body?: unknown) => Promise<T>;

function query(path: string, params?: object): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null) search.set(key, String(value));
  }
  return search.size ? `${path}?${search}` : path;
}

function registrationForm(input: RegistrationInput): FormData {
  const form = new FormData();
  form.append('crp_region', input.crp_region);
  form.append('crp_number', input.crp_number);
  appendFile(form, 'document', { ...input.document, mimeType: input.document.mimeType ?? 'application/octet-stream' });
  return form;
}

export function createPsychologistHttp(request: Request): PsychologistApi {
  return {
    medications: (params) => request('GET', query('/psychologist/medications', params)),
    medication: (id) => request('GET', `/psychologist/medications/${id}`),
    createMedication: (input) => request('POST', '/psychologist/medications', input),
    analyses: (params) => request('GET', query('/psychologist/analyses', params)),
    requestAnalysis: (input) => request('POST', '/psychologist/analyses', input),
    confirmAnalysis: (id, body) => request('POST', `/psychologist/analyses/${id}/confirm`, { body }),
    discardAnalysis: (id) => request('POST', `/psychologist/analyses/${id}/discard`),
    editAnalysis: (id, body) => request('PUT', `/psychologist/analyses/${id}`, { body }),
    profile: () => request('GET', '/psychologist/profile'),
    updateProfile: (input) => request('PUT', '/psychologist/profile', input),
    publishProfile: () => request('POST', '/psychologist/profile/publish'),
    submitRegistration: (input) => request('POST', '/psychologist/registration', registrationForm(input)),
    patients: (params) => request('GET', query('/psychologist/patients', params)),
    patient: (id) => request('GET', `/psychologist/patients/${id}`),
    bondRequests: (params) => request('GET', query('/psychologist/bond-requests', params)),
    acceptBondRequest: (id) => request('POST', `/psychologist/bond-requests/${id}/accept`),
    rejectBondRequest: (id) => request('POST', `/psychologist/bond-requests/${id}/reject`),
    createInvitation: () => request('POST', '/psychologist/invitations'),
    revokeInvitation: (id) => request('DELETE', `/psychologist/invitations/${id}`),
    endBond: (id) => request('POST', `/bonds/${id}/end`),
    reports: (id, params) => request('GET', query(`/psychologist/patients/${id}/reports`, params)),
    moods: (id, params) => request('GET', query(`/psychologist/patients/${id}/moods`, params)),
    tasks: (params) => request('GET', query('/psychologist/tasks', params)),
    createTask: (input) => request('POST', '/psychologist/tasks', input),
    updateTask: (id, input) => request('PUT', `/psychologist/tasks/${id}`, input),
    archiveTask: (id) => request('DELETE', `/psychologist/tasks/${id}`),
    messages: (id, params) => request('GET', query(`/bonds/${id}/messages`, params)),
    sendMessage: (id, body, attachment) => request('POST', `/bonds/${id}/messages`, attachment ? messageForm(body, attachment) : { body }),
    readMessages: (id) => request('POST', `/bonds/${id}/messages/read`),
    appointments: (params) => request('GET', query('/psychologist/appointments', params)),
    createAppointment: (input) => request('POST', '/psychologist/appointments', input),
    updateAppointment: (id, input) => request('PUT', `/psychologist/appointments/${id}`, input),
    cancelAppointment: (id) => request('POST', `/psychologist/appointments/${id}/cancel`),
    notifications: (params) => request('GET', query('/notifications', params)),
    readNotification: (id) => request('POST', `/notifications/${id}/read`),
    readAllNotifications: () => request('POST', '/notifications/read-all'),
    currentConsent: () => request('GET', '/consent-terms/current?type=general'),
    acceptConsent: (id) => request('POST', '/consent-acceptances', { consent_term_id: id }),
    guardianConsents: (id, params) => request('GET', query(`/psychologist/patients/${id}/guardian-consent`, params)),
    createGuardianConsent: (id, input) => request('POST', `/psychologist/patients/${id}/guardian-consent`, input),
  };
}
