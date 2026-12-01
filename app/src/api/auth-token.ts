// Guarda o token da sessão aberta, em memória, para o cliente HTTP e o mock lerem.
// Quem o guarda entre aberturas é session/token-storage.ts (RNF-07).
let authToken: string | null = null;

export function getAuthToken(): string | null {
  return authToken;
}

const tokenListeners: (() => void)[] = [];

// Quem guarda qualquer coisa do usuário em memória descarta aqui, no logout e na troca de conta.
export function onAuthTokenChange(listener: () => void): void {
  tokenListeners.push(listener);
}

export function setAuthToken(token: string | null): void {
  if (token !== authToken) tokenListeners.forEach((listener) => listener());
  authToken = token;
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized(token: string | null): void {
  if (token && token === authToken) unauthorizedHandler?.();
}
