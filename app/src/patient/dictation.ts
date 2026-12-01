// Ditado do relato, sem o módulo nativo: junção do texto ao campo, limite, erros e ciclo de vida.
export type DictationDevice = {
  available(): boolean;
  requestPermission(): Promise<boolean>;
  start(): void;
  // Pede o resultado final; `abort` corta sem esperar nada.
  stop(): void;
  abort(): void;
};

export type DictationState = { status: 'idle' | 'starting' | 'listening' | 'stopping'; message: string | null };

export const IDLE_DICTATION: DictationState = { status: 'idle', message: null };

const NOTHING = 'Não entendi nada. Toque no microfone e fale de novo.';
const DENIED = 'Sem permissão para usar o microfone. Libere o acesso nas configurações do aparelho ou digite o relato.';
const UNAVAILABLE = 'O serviço de voz do aparelho não está disponível. Confira se o app do Google está ativado e com acesso ao microfone, ou digite o relato.';
const BUSY = 'O serviço de voz está ocupado. Espere um instante e tente de novo.';
const FAILED = 'Não foi possível usar o ditado agora. Tente de novo ou digite o relato.';

const ERRORS: Record<string, string> = {
  'no-speech': NOTHING,
  'speech-timeout': NOTHING,
  'not-allowed': DENIED,
  'service-not-allowed': UNAVAILABLE,
  network: 'Sem internet para o ditado. Confira a conexão ou digite o relato.',
  'language-not-supported': 'O serviço de voz deste aparelho está sem o português do Brasil. Baixe o idioma nas configurações de voz ou digite o relato.',
  'audio-capture': 'Não foi possível usar o microfone. Feche outros apps que estejam gravando e tente de novo.',
  busy: BUSY,
  'too-many-requests': BUSY,
};

// Erros que alguns serviços mandam ao encerrar mesmo depois de terem entendido a fala.
const HARMLESS_AFTER_SPEECH = ['no-speech', 'speech-timeout', 'client'];

export function dictationError(code: string): string | null {
  return code === 'aborted' ? null : ERRORS[code] ?? FAILED;
}

// O falado entra depois do que já está no campo. O limite corta só o falado.
export function appendSpeech(base: string, speech: string, limit: number): string {
  const words = speech.trim();
  if (!words) return base;
  const separator = !base || /\s$/.test(base) ? '' : ' ';
  return `${base}${separator}${words}`.slice(0, Math.max(limit, base.length));
}

export function createDictation(
  device: DictationDevice,
  notify: (state: DictationState) => void,
  write: (text: string) => void,
  limit: number,
) {
  const full = `O relato chegou ao limite de ${limit} caracteres.`;
  let state = IDLE_DICTATION;
  // Desistir abre uma sessão nova: a permissão que chegar depois não liga o microfone.
  let session = 0;
  // Só entre o início e o fim do reconhecedor os eventos dele contam.
  let running = false;
  // O campo sem o trecho ainda parcial: cada parcial é refeito a partir daqui, e não se repete.
  let base = '';
  let heard = false;
  let reachedLimit = false;
  // `undefined` é sem erro; `null` é erro que não pede aviso.
  let failure: string | null | undefined;

  function publish(next: DictationState) {
    state = next;
    notify(state);
  }

  function finish(message: string | null) {
    running = false;
    publish({ status: 'idle', message });
  }

  function leave() {
    session++;
    const wasRunning = running;
    running = false;
    if (state.status !== 'idle') publish(IDLE_DICTATION);
    if (wasRunning) device.abort();
  }

  function stop() {
    if (state.status === 'idle') return;
    if (!running) leave();
    else if (state.status === 'stopping') {
      // O serviço não respondeu ao primeiro toque.
      finish(null);
      device.abort();
    } else {
      publish({ ...state, status: 'stopping' });
      device.stop();
    }
  }

  return {
    async start(current: string) {
      if (state.status !== 'idle') return;
      if (current.length >= limit) {
        publish({ status: 'idle', message: full });
        return;
      }
      const attempt = ++session;
      base = current;
      heard = false;
      reachedLimit = false;
      failure = undefined;
      publish({ status: 'starting', message: null });
      try {
        if (!device.available()) {
          finish(UNAVAILABLE);
          return;
        }
        const granted = await device.requestPermission();
        if (attempt !== session) return;
        if (!granted) {
          finish(DENIED);
          return;
        }
        running = true;
        device.start();
      } catch {
        if (attempt === session) finish(FAILED);
      }
    },
    stop,
    ready() {
      if (running && state.status === 'starting') publish({ status: 'listening', message: null });
    },
    result(transcript: string, final: boolean) {
      // Há serviço que encerra com um final vazio: o parcial que já está no campo fica.
      if (!running || !transcript.trim()) return;
      heard = true;
      const text = appendSpeech(base, transcript, limit);
      write(text);
      if (final) base = text;
      if (text.length >= limit && !reachedLimit) {
        reachedLimit = true;
        if (state.status !== 'stopping') stop();
      }
    },
    fail(code: string) {
      if (running) failure = heard && HARMLESS_AFTER_SPEECH.includes(code) ? null : dictationError(code);
    },
    end() {
      if (!running) return;
      if (reachedLimit) finish(full);
      else if (failure !== undefined) finish(failure);
      else finish(heard ? null : NOTHING);
    },
    // O pedido de permissão também leva o app a segundo plano: só corta com o microfone ligado.
    background() {
      if (running) leave();
    },
    leave,
  };
}
