import type { Message, PatientApi } from '../api/patient/types.ts';
import type { AttachmentUpload } from '../api/types.ts';
import { loadRecentMessages, MESSAGE_PAGE_SIZE, mergeMessages } from '../conversation/message-window.ts';
import { errorMessage } from './presentation.ts';

export { mergeMessages };

// O que já se sabe da conversa de um vínculo. Mora no estado da tela, e por isso morre no logout;
// sobrevive à troca de foco, para não baixar tudo de novo. `lastId` é o último id recebido do
// servidor e `firstPage`, a página mais antiga carregada.
export type ConversationHistory = { bondId: number; messages: Message[]; lastId: number; firstPage: number; loaded: boolean };

// Histórico de outro vínculo nunca é reaproveitado.
export function historyFor(current: ConversationHistory | null, bondId: number): ConversationHistory {
  return current?.bondId === bondId ? current : { bondId, messages: [], lastId: 0, firstPage: 1, loaded: false };
}

// O estado de leitura vale para a conversa até ali, então basta mostrá-lo na última mensagem própria.
export function lastOwnMessageId(messages: Message[]): number | null {
  return [...messages].reverse().find((message) => message.mine)?.id ?? null;
}

export async function deliverMessage(api: Pick<PatientApi, 'sendMessage'>, bondId: number, body: string, attachment?: AttachmentUpload) {
  try {
    return { status: 'sent' as const, message: await api.sendMessage(bondId, body, attachment) };
  } catch (e) {
    return { status: 'failed' as const, body, ...(attachment && { attachment }), error: errorMessage(e) };
  }
}

export function watchConversation(
  api: Pick<PatientApi, 'messages' | 'readMessages'>, bondId: number,
  onMessages: (messages: Message[]) => void, onError: (message: string) => void,
  previous: ConversationHistory | null = null,
) {
  const history = historyFor(previous, bondId);
  let stopped = false;
  let working = false;
  let loadingOlder = false;
  let first = true;

  // Na volta ao foco a busca começa antes da minha última mensagem ainda não lida: é assim que o
  // "Lida" chega sem baixar o histórico de novo.
  function returnCursor() {
    const mine = [...history.messages].reverse().find((message) => message.mine);
    return mine && !mine.read_at ? Math.min(history.lastId, mine.id - 1) : history.lastId;
  }

  async function newer() {
    const afterId = first ? returnCursor() : history.lastId;
    const messages: Message[] = [];
    for (let current = 1; !stopped; current++) {
      const result = await api.messages(bondId, { page: current, per_page: MESSAGE_PAGE_SIZE, after_id: afterId });
      if (stopped) return null;
      messages.push(...result.data);
      if (!result.data.length || messages.length >= result.meta.total) break;
    }
    return messages;
  }

  async function opening() {
    const recent = await loadRecentMessages((query) => api.messages(bondId, query), () => !stopped);
    if (recent) history.firstPage = recent.firstPage;
    return recent?.messages ?? null;
  }

  async function refresh() {
    if (stopped || working) return;
    working = true;
    try {
      const messages = history.loaded ? await newer() : await opening();
      if (stopped || !messages) return;
      history.loaded = true;
      history.lastId = Math.max(history.lastId, ...messages.map((m) => m.id));
      const merged = mergeMessages(history.messages, messages);
      const changed = merged !== history.messages;
      history.messages = merged;
      // A primeira resposta sempre avisa, mesmo igual: tira o carregando e o erro da tela.
      if (first || changed) onMessages(merged);
      // Mesmo sem mensagem nova, repetir read recupera uma falha anterior sem mudar datas de leitura.
      if (first || messages.some((m) => !m.mine && m.read_at === null)) await api.readMessages(bondId);
      first = false;
    } catch (e) {
      if (!stopped) { first = true; onError(errorMessage(e)); }
    } finally { working = false; }
  }

  function add(messages: Message[]) {
    history.messages = mergeMessages(history.messages, messages);
    if (!stopped) onMessages(history.messages);
  }

  async function older() {
    if (stopped || loadingOlder || history.firstPage <= 1) return;
    loadingOlder = true;
    try {
      const page = history.firstPage - 1;
      const result = await api.messages(bondId, { page, per_page: MESSAGE_PAGE_SIZE });
      history.firstPage = page;
      add(result.data);
    } finally { loadingOlder = false; }
  }

  const interval = setInterval(() => void refresh(), 5000);
  void refresh();
  return {
    refresh, older,
    // A enviada entra na lista sem avançar `lastId`: o que chegou antes dela ainda vai ser buscado.
    add: (message: Message) => add([message]),
    stop: () => { stopped = true; clearInterval(interval); },
  };
}
