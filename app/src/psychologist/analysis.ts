import type { Analysis } from '../api/psychologist/types.ts';
import { ApiError } from '../api/types.ts';
import { dayKey } from '../design-system/calendar.ts';

// Resumos com IA (RF-41 e RF-42).

export const PERIOD_OPTIONS = [
  { value: 7, label: '7 dias' },
  { value: 15, label: '15 dias' },
  { value: 30, label: '30 dias' },
] as const;

const GENERIC = 'Não foi possível concluir a ação. Tente novamente.';

// `days` dias de calendário, contando hoje.
export function analysisPeriod(days: number, now: Date = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
  return { period_start: dayKey(start), period_end: dayKey(now) };
}

export function requestErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC;
  if (error.status === 403) return 'O paciente não autorizou o uso de IA.';
  if (error.status === 409) return 'O vínculo não está ativo. Não é possível gerar resumo.';
  if (error.status === 502) return 'Serviço de IA indisponível. Nada foi salvo, tente de novo.';
  if (error.status !== 422) return error.message;
  // Sem `errors` é a recusa do serviço por falta de relato; com eles, é validação do período.
  const details = Object.values(error.errors ?? {}).flat();
  return details.length ? `${error.message} ${details.join(' ')}` : 'Não há relatos compartilhados no período escolhido.';
}

export function reviewError(error: unknown): { expired: boolean; message: string } {
  if (!(error instanceof ApiError)) return { expired: false, message: GENERIC };
  return error.status === 404
    ? { expired: true, message: 'A sugestão expirou, gere de novo.' }
    : { expired: false, message: error.message };
}

export function summaryError(text: string): string | null {
  if (!text.trim()) return 'O resumo não pode ficar vazio.';
  return text.length > 20000 ? 'Use até 20000 caracteres.' : null;
}

// A API manda da mais antiga à mais nova, e a última é a que já está na tela.
export function previousVersions(analysis: Pick<Analysis, 'versions'>) {
  return analysis.versions.slice(0, -1).reverse();
}
