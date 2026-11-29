// Regras da lista de conversa, sem tela: o que entra na lista invertida, quando pedir as
// anteriores e quais mensagens entram animadas.
import { groupMessagesByDay } from './message-days.ts';

export type ConversationItem<M, D> =
  | { type: 'day'; key: string; label: string }
  | { type: 'message'; key: string; message: M }
  | { type: 'draft'; key: string; draft: D };

// Recebe as mensagens em ordem crescente e devolve da mais nova para a mais antiga, que é a
// ordem de uma lista invertida: o índice 0 fica embaixo.
export function buildConversationItems<M extends { id: number; sent_at: string }, D extends { id: number }>(
  messages: readonly M[], drafts: readonly D[], now: Date = new Date(),
): ConversationItem<M, D>[] {
  const items: ConversationItem<M, D>[] = [];
  for (const day of groupMessagesByDay(messages, now).reverse()) {
    for (const message of day.messages.reverse()) items.push({ type: 'message', key: `message-${message.id}`, message });
    // Contado do lado das recentes, para a chave não mudar quando as anteriores entram.
    const repeated = items.filter((item) => item.type === 'day' && item.key.startsWith(`day-${day.key}`)).length;
    items.push({ type: 'day', key: repeated ? `day-${day.key}#${repeated + 1}` : `day-${day.key}`, label: day.label });
  }
  const pending = drafts.map((draft) => ({ type: 'draft' as const, key: `draft-${draft.id}`, draft }));
  return [...pending.reverse(), ...items];
}

export type OlderStatus = 'idle' | 'loading' | 'failed';

export function canLoadOlder(hasOlder: boolean, status: OlderStatus, trigger: 'scroll' | 'retry'): boolean {
  return hasOlder && status !== 'loading' && (trigger === 'retry' || status !== 'failed');
}

// Janela em que o balão que acabou de chegar ainda conta como chegada.
const ARRIVAL_WINDOW_MS = 1000;

// Numa lista virtualizada o balão monta de novo a cada ida e volta da rolagem, então montar não
// diz que a mensagem é nova. Nova é a de id maior que tudo o que havia na observação anterior.
export function createArrivalTracker(clock: () => number = Date.now) {
  let newest: number | null = null;
  const arrivals = new Map<number, number>();
  return {
    observe(ids: readonly number[]) {
      const latest = ids.reduce((max, id) => Math.max(max, id), newest ?? 0);
      if (newest !== null) {
        const now = clock();
        for (const id of ids) if (id > newest) arrivals.set(id, now);
      }
      newest = latest;
    },
    isNew(id: number) {
      const arrived = arrivals.get(id);
      return arrived !== undefined && clock() - arrived < ARRIVAL_WINDOW_MS;
    },
    shown(id: number) {
      arrivals.delete(id);
    },
  };
}
