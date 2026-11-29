import { onAuthTokenChange } from '../auth-token.ts';
import type { PatientRequest } from './http.ts';

// A barra de abas e a tela aberta pedem os vínculos no mesmo instante: o segundo pedido pega
// carona no primeiro. Não é cache: some quando a resposta chega, em qualquer escrita e em
// qualquer troca de token (logout ou outra conta), porque é dado de saúde.
export function shareBondsRequests(request: PatientRequest): PatientRequest {
  const pending = new Map<string, Promise<unknown>>();
  const discard = () => pending.clear();
  onAuthTokenChange(discard);
  return <T>(method: string, path: string, body?: unknown): Promise<T> => {
    if (method !== 'GET') {
      // Antes e depois: leitura começada durante a escrita também envelhece.
      discard();
      return request<T>(method, path, body).finally(discard);
    }
    if (!path.startsWith('/patient/bonds')) return request<T>(method, path, body);
    const running = pending.get(path) as Promise<T> | undefined;
    if (running) return running;
    const started = request<T>(method, path, body);
    pending.set(path, started);
    const forget = () => { if (pending.get(path) === started) pending.delete(path); };
    started.then(forget, forget);
    return started;
  };
}
