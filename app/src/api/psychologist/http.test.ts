import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPsychologistHttp } from './http.ts';
import { setAuthToken, setUnauthorizedHandler } from '../auth-token.ts';
import { request } from '../http.ts';
import { ApiError } from '../types.ts';

test('cliente usa métodos, rotas e corpos do contrato', async () => {
  const calls: unknown[][] = [];
  const api = createPsychologistHttp(async <T>(...args: [string, string, unknown?]) => { calls.push(args); return {} as T; });
  await api.profile();
  await api.patients({ status: 'ended', page: 2 });
  await api.patient(21);
  await api.bondRequests();
  await api.acceptBondRequest(15);
  await api.rejectBondRequest(16);
  await api.createInvitation();
  await api.revokeInvitation(7);
  await api.endBond(8);
  await api.reports(21, { page: 2 });
  await api.tasks({ bond_id: 8 });
  await api.createTask({ bond_id: 8, title: 'Tarefa', due_date: '2026-11-01' });
  await api.updateTask(12, { title: 'Atualizada' });
  await api.archiveTask(12);
  await api.messages(8, { after_id: 40, per_page: 100 });
  await api.sendMessage(8, 'Olá');
  await api.readMessages(8);
  await api.appointments({ bond_id: 8, from: '2026-11-01', to: '2026-11-30' });
  await api.createAppointment({ bond_id: 8, scheduled_at: '2026-11-03T15:00:00-03:00' });
  await api.updateAppointment(3, { confirm_conflict: true });
  await api.cancelAppointment(3);
  await api.notifications({ unread: 1 });
  await api.readNotification(5);
  await api.readAllNotifications();
  await api.currentConsent();
  await api.acceptConsent(1);
  await api.updateProfile({ profile_bio: 'Minha apresentação' });
  await api.publishProfile();
  await api.guardianConsents(22);
  await api.createGuardianConsent(22, { guardian_name: 'Maria', obtained_at: '2026-10-29', method: 'telefone' });
  assert.deepEqual(calls.map(([method, path]) => [method, path]), [
    ['GET', '/psychologist/profile'], ['GET', '/psychologist/patients?status=ended&page=2'], ['GET', '/psychologist/patients/21'],
    ['GET', '/psychologist/bond-requests'], ['POST', '/psychologist/bond-requests/15/accept'], ['POST', '/psychologist/bond-requests/16/reject'],
    ['POST', '/psychologist/invitations'], ['DELETE', '/psychologist/invitations/7'], ['POST', '/bonds/8/end'],
    ['GET', '/psychologist/patients/21/reports?page=2'], ['GET', '/psychologist/tasks?bond_id=8'], ['POST', '/psychologist/tasks'],
    ['PUT', '/psychologist/tasks/12'], ['DELETE', '/psychologist/tasks/12'], ['GET', '/bonds/8/messages?after_id=40&per_page=100'],
    ['POST', '/bonds/8/messages'], ['POST', '/bonds/8/messages/read'], ['GET', '/psychologist/appointments?bond_id=8&from=2026-11-01&to=2026-11-30'],
    ['POST', '/psychologist/appointments'], ['PUT', '/psychologist/appointments/3'], ['POST', '/psychologist/appointments/3/cancel'],
    ['GET', '/notifications?unread=1'], ['POST', '/notifications/5/read'], ['POST', '/notifications/read-all'],
    ['GET', '/consent-terms/current?type=general'], ['POST', '/consent-acceptances'], ['PUT', '/psychologist/profile'],
    ['POST', '/psychologist/profile/publish'], ['GET', '/psychologist/patients/22/guardian-consent'], ['POST', '/psychologist/patients/22/guardian-consent'],
  ]);
  assert.deepEqual(calls[15][2], { body: 'Olá' });
  assert.deepEqual(calls[25][2], { consent_term_id: 1 });
  assert.deepEqual(calls[19][2], { confirm_conflict: true });
});

const api = createPsychologistHttp(request);
const realFetch = globalThis.fetch;

test('multipart web usa File e cabeçalhos sem Content-Type', async () => {
  setAuthToken('token-de-teste');
  const oldUrl = process.env.EXPO_PUBLIC_API_URL;
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test/api/v1';
  try {
    const file = new File(['comprovante'], 'crp.pdf', { type: 'application/pdf' });
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      assert.equal(url, 'https://api.example.test/api/v1/psychologist/registration');
      assert.equal(init?.method, 'POST');
      assert.deepEqual(init?.headers, { Accept: 'application/json', Authorization: 'Bearer token-de-teste' });
      assert.ok(init?.body instanceof FormData);
      assert.equal(init.body.get('crp_region'), '06');
      assert.equal((init.body.get('document') as File).name, 'crp.pdf');
      return new Response(JSON.stringify({ approval_status: 'pending' }), { status: 201 });
    }) as typeof fetch;
    const result = await api.submitRegistration({ crp_region: '06', crp_number: '123456', document: { uri: 'blob:teste', name: 'crp.pdf', file } });
    assert.equal(result.approval_status, 'pending');
  } finally {
    globalThis.fetch = realFetch;
    if (oldUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL; else process.env.EXPO_PUBLIC_API_URL = oldUrl;
    setAuthToken(null);
  }
});

test('no celular o documento do CRP vai com bytes, que é o que o fetch do Expo lê', async () => {
  const oldUrl = process.env.EXPO_PUBLIC_API_URL;
  const realForm = globalThis.FormData;
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test/api/v1';
  const parts: unknown[][] = [];
  // FormData de mentira: o do Node converteria a parte do celular em texto.
  globalThis.FormData = class { append(...args: unknown[]) { parts.push(args); } } as unknown as typeof FormData;
  try {
    const bytes = async () => new Uint8Array([4, 5]);
    globalThis.fetch = (async () => new Response('{}', { status: 201 })) as typeof fetch;
    await api.submitRegistration(
      { crp_region: '06', crp_number: '123456', document: { uri: 'file:///cache/crp.pdf', name: 'crp.pdf', mimeType: 'application/pdf', bytes } },
    );
    const [name, part] = parts[2] as [string, { uri: string; name: string; type: string; bytes?: () => Promise<Uint8Array> }];
    assert.equal(name, 'document');
    assert.deepEqual([part.uri, part.name, part.type], ['file:///cache/crp.pdf', 'crp.pdf', 'application/pdf']);
    assert.equal(typeof part.bytes, 'function');
    assert.deepEqual(await part.bytes!(), new Uint8Array([4, 5]));
  } finally {
    globalThis.fetch = realFetch;
    globalThis.FormData = realForm;
    if (oldUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL; else process.env.EXPO_PUBLIC_API_URL = oldUrl;
  }
});

test('multipart converte falha de rede e validação em ApiError', async () => {
  const oldUrl = process.env.EXPO_PUBLIC_API_URL;
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test/api/v1';
  const input = { crp_region: '06', crp_number: '123456', document: { uri: 'blob:teste', name: 'crp.pdf', file: new File(['teste'], 'crp.pdf') } };
  try {
    globalThis.fetch = (async () => { throw new Error('rede'); }) as typeof fetch;
    await assert.rejects(api.submitRegistration(input), (error: unknown) => error instanceof ApiError && error.status === 0);
    globalThis.fetch = (async () => new Response(JSON.stringify({ message: 'Documento inválido.', errors: { document: ['Use PDF.'] } }), { status: 422 })) as typeof fetch;
    await assert.rejects(api.submitRegistration(input), (error: unknown) => error instanceof ApiError && error.status === 422 && error.errors?.document[0] === 'Use PDF.');
  } finally {
    globalThis.fetch = realFetch;
    if (oldUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL; else process.env.EXPO_PUBLIC_API_URL = oldUrl;
  }
});

test('401 no envio do CRP derruba a sessão, como nas outras chamadas', async () => {
  const oldUrl = process.env.EXPO_PUBLIC_API_URL;
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test/api/v1';
  setAuthToken('token-de-teste');
  let expired = 0;
  setUnauthorizedHandler(() => { expired++; });
  globalThis.fetch = (async () => new Response(JSON.stringify({ message: 'Não autenticado.' }), { status: 401 })) as typeof fetch;
  try {
    const input = { crp_region: '06', crp_number: '123456', document: { uri: 'blob:teste', name: 'crp.pdf', file: new File(['teste'], 'crp.pdf') } };
    await assert.rejects(api.submitRegistration(input), (error: unknown) => error instanceof ApiError && error.status === 401);
    assert.equal(expired, 1);
  } finally {
    globalThis.fetch = realFetch;
    setUnauthorizedHandler(null);
    setAuthToken(null);
    if (oldUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL; else process.env.EXPO_PUBLIC_API_URL = oldUrl;
  }
});

test('medicação e resumos com IA usam as rotas e os corpos do contrato', async () => {
  const calls: unknown[][] = [];
  const api = createPsychologistHttp(async <T>(method: string, path: string, body?: unknown) => { calls.push([method, path, body]); return {} as T; });
  const medication = { bond_id: 8, name: 'Fictícia', prescription_source: 'Médico fictício', schedules: [{ weekday: 1, time_of_day: '08:00' }] };
  const period = { bond_id: 8, period_start: '2026-11-23', period_end: '2026-11-29' };
  await api.medications({ bond_id: 8, page: 2 });
  await api.medication(3);
  await api.createMedication(medication);
  await api.analyses({ bond_id: 8 });
  await api.requestAnalysis(period);
  await api.confirmAnalysis(5, 'Texto');
  await api.discardAnalysis(5);
  await api.editAnalysis(5, 'Novo texto');
  assert.deepEqual(calls, [
    ['GET', '/psychologist/medications?bond_id=8&page=2', undefined],
    ['GET', '/psychologist/medications/3', undefined],
    ['POST', '/psychologist/medications', medication],
    ['GET', '/psychologist/analyses?bond_id=8', undefined],
    ['POST', '/psychologist/analyses', period],
    ['POST', '/psychologist/analyses/5/confirm', { body: 'Texto' }],
    ['POST', '/psychologist/analyses/5/discard', undefined],
    ['PUT', '/psychologist/analyses/5', { body: 'Novo texto' }],
  ]);
});
