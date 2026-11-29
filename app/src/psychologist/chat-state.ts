import type { Message, PsychologistApi } from '../api/psychologist/types.ts';
import { ApiError, type AttachmentUpload } from '../api/types.ts';
import { sendErrorMessage } from '../conversation/attachment.ts';
import { loadRecentMessages, MESSAGE_PAGE_SIZE, mergeMessages } from '../conversation/message-window.ts';

export type OutgoingMessage = {
  id: number;
  body: string;
  attachment?: AttachmentUpload;
  status: 'sending' | 'failed';
  error?: string;
};

export type ChatState = {
  messages: Message[];
  outbox: OutgoingMessage[];
  loading: boolean;
  error: unknown;
  // Há mensagens mais antigas que as da tela.
  hasOlder: boolean;
};

type Clock = {
  every: (callback: () => void, delay: number) => unknown;
  clear: (handle: unknown) => void;
};

const timer: Clock = {
  every: (callback, delay) => setInterval(callback, delay),
  clear: (handle) => clearInterval(handle as ReturnType<typeof setInterval>),
};

export function createChatController(
  api: Pick<PsychologistApi, 'messages' | 'sendMessage' | 'readMessages'>,
  bondId: number,
  onChange: (state: ChatState) => void,
  clock: Clock = timer,
) {
  let state: ChatState = { messages: [], outbox: [], loading: true, error: null, hasOlder: false };
  let active = false;
  let generation = 0;
  let interval: unknown;
  let polling = false;
  let nextDraft = 1;
  let receivedCursor = 0;
  // A primeira carga já respondeu; dali em diante só se busca o que é novo.
  let loaded = false;
  // Página mais antiga carregada.
  let firstPage = 1;
  let loadingOlder = false;

  // Só avisa a tela quando algo mudou: o polling de 5 s quase sempre volta sem nada.
  function publish(next: Partial<ChatState>) {
    if ((Object.keys(next) as (keyof ChatState)[]).every((key) => state[key] === next[key])) return;
    state = { ...state, ...next };
    if (active) onChange(state);
  }

  const merge = (incoming: Message[]) => mergeMessages(state.messages, incoming);

  async function poll() {
    if (!active || polling) return;
    const currentGeneration = generation;
    polling = true;
    const current = () => active && currentGeneration === generation;
    try {
      if (!loaded) {
        const recent = await loadRecentMessages((query) => api.messages(bondId, query), current);
        if (!recent) return;
        loaded = true;
        firstPage = recent.firstPage;
        receivedCursor = Math.max(receivedCursor, recent.messages.at(-1)?.id ?? 0);
        publish({ messages: merge(recent.messages), hasOlder: firstPage > 1, error: null });
      } else {
        let cursor = receivedCursor;
        while (current()) {
          const result = await api.messages(bondId, { after_id: cursor, per_page: 100 });
          if (!current()) return;
          const nextCursor = result.data.at(-1)?.id ?? cursor;
          receivedCursor = Math.max(receivedCursor, nextCursor);
          publish({ messages: merge(result.data), error: null });
          if (result.data.length >= result.meta.total || nextCursor <= cursor) break;
          cursor = nextCursor;
        }
      }
      if (current()) await api.readMessages(bondId);
    } catch (error) {
      if (current()) {
        const next = error instanceof ApiError ? error : new ApiError(0, 'Não foi possível carregar as mensagens. Tente novamente.');
        // A mesma falha a cada 5 s não é novidade.
        if (!(state.error instanceof ApiError) || state.error.message !== next.message) publish({ error: next });
      }
    } finally {
      if (currentGeneration === generation) {
        polling = false;
        if (active) publish({ loading: false });
      }
    }
  }

  async function deliver(draft: OutgoingMessage) {
    try {
      const delivered = await api.sendMessage(bondId, draft.body, draft.attachment);
      publish({
        messages: merge([delivered]),
        outbox: state.outbox.filter((item) => item.id !== draft.id),
      });
    } catch (error) {
      publish({ outbox: state.outbox.map((item) => item.id === draft.id ? {
        ...item,
        status: 'failed',
        error: sendErrorMessage(error, 'Não foi possível enviar a mensagem. Tente novamente.'),
      } : item) });
    }
  }

  return {
    snapshot: () => state,
    start() {
      if (active) return;
      active = true;
      generation++;
      polling = false;
      // O que já veio continua na tela, sem voltar a "carregando". Avisa sempre: algo pode ter
      // mudado enquanto a tela estava fora de foco, como uma entrega.
      if (state.loading === loaded) state = { ...state, loading: !loaded };
      onChange(state);
      void poll();
      interval = clock.every(() => { void poll(); }, 5000);
    },
    stop() {
      active = false;
      generation++;
      polling = false;
      clock.clear(interval);
    },
    reload: poll,
    async older() {
      if (!active || loadingOlder || firstPage <= 1) return;
      loadingOlder = true;
      try {
        const page = firstPage - 1;
        const result = await api.messages(bondId, { page, per_page: MESSAGE_PAGE_SIZE });
        firstPage = page;
        publish({ messages: merge(result.data), hasOlder: page > 1 });
      } finally { loadingOlder = false; }
    },
    async send(body: string, attachment?: AttachmentUpload) {
      if (!active) return;
      const draft: OutgoingMessage = { id: nextDraft++, body, attachment, status: 'sending' };
      publish({ outbox: [...state.outbox, draft] });
      await deliver(draft);
    },
    async retry(id: number) {
      const draft = state.outbox.find((item) => item.id === id);
      if (!active || !draft || draft.status !== 'failed') return;
      publish({ outbox: state.outbox.map((item) => item.id === id ? { ...item, status: 'sending', error: undefined } : item) });
      await deliver(draft);
    },
  };
}
