import type { ConsentTerm, PatientApi } from '../api/patient/types.ts';
import { ApiError } from '../api/types.ts';

// Consentimento de IA (RF-04), separado do geral: nada aqui passa pelo consent-context.

// 404 é "não há termo vigente deste tipo", e a tela diz isso em vez de oferecer nova tentativa.
export async function loadAiConsent(api: Pick<PatientApi, 'aiConsent'>): Promise<{ term: ConsentTerm | null }> {
  try {
    return { term: await api.aiConsent() };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { term: null };
    throw error;
  }
}

// A consulta do termo não traz o id do aceite. Com o termo já aceito, aceitar de novo é idempotente
// e devolve esse id. Sem aceite, o POST criaria um, então nada é chamado.
export async function revokeAiConsent(api: Pick<PatientApi, 'acceptConsent' | 'revokeConsent'>, term: ConsentTerm) {
  if (!term.accepted) throw new ApiError(409, 'O uso de IA não está autorizado.');
  const acceptance = await api.acceptConsent(term.id);
  return api.revokeConsent(acceptance.id);
}
