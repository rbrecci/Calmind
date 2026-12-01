// Regras da conversa que os dois lados dividem: quais mensagens buscar na abertura, quando a
// lista da tela mudou de verdade e em qual mensagem mostrar o estado de leitura.

export const MESSAGE_PAGE_SIZE = 50;
// Abaixo disso a última página mostraria pouco da conversa, e a anterior vem junto.
const MIN_RECENT = 30;

type MessagePage<T> = { data: T[]; meta: { total: number } };

// Sem mensagem nova nem leitura nova, devolve a própria lista, e a tela não renderiza de novo.
export function mergeMessages<T extends { id: number; read_at: string | null }>(current: T[], incoming: T[]): T[] {
  const byId = new Map(current.map((message) => [message.id, message]));
  let changed = false;
  for (const message of incoming) {
    const known = byId.get(message.id);
    if (known && known.read_at === message.read_at) continue;
    byId.set(message.id, message);
    changed = true;
  }
  return changed ? [...byId.values()].sort((a, b) => a.id - b.id) : current;
}

// O estado de leitura vale para a conversa até ali, então basta mostrá-lo na última mensagem própria.
export function lastOwnMessageId<T extends { id: number; mine: boolean }>(messages: T[]): number | null {
  return [...messages].reverse().find((message) => message.mine)?.id ?? null;
}

// A API só lista em ordem crescente: `meta.total` diz qual é a última página, e dali se volta.
// Mensagem não é apagada, então o conteúdo de cada página não muda. `firstPage` é a mais antiga já
// carregada. Devolve null se a tela saiu no meio.
export async function loadRecentMessages<T>(
  fetch: (query: { page: number; per_page: number }) => Promise<MessagePage<T>>,
  active: () => boolean,
): Promise<{ messages: T[]; firstPage: number } | null> {
  const get = (page: number) => fetch({ page, per_page: MESSAGE_PAGE_SIZE });
  const oldest = await get(1);
  if (!active()) return null;
  let firstPage = Math.max(1, Math.ceil(oldest.meta.total / MESSAGE_PAGE_SIZE));
  if (firstPage === 1) return { messages: oldest.data, firstPage };
  let messages = (await get(firstPage)).data;
  if (!active()) return null;
  if (messages.length < MIN_RECENT) {
    firstPage--;
    const previous = firstPage === 1 ? oldest : await get(firstPage);
    if (!active()) return null;
    messages = [...previous.data, ...messages];
  }
  return { messages, firstPage };
}
