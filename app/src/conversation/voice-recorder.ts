// Passos da gravação de voz, sem o módulo nativo: permissão, tempo, limite, descarte e envio.
import { MAX_RECORDING_SECONDS, recordingLimitReached, recordingTooShort } from './recording.ts';

export type RecorderDevice = {
  requestPermission(): Promise<boolean>;
  prepare(): Promise<void>;
  record(): void;
  durationMillis(): number;
  stop(): Promise<void>;
  uri(): string | null;
  discard(uri: string): void;
  // Devolve o áudio do aparelho ao modo de reprodução.
  release(): Promise<void>;
};

export type RecorderState = { status: 'idle' | 'starting' | 'recording' | 'finishing'; seconds: number; error: string | null };

type Clock = { every: (callback: () => void, delay: number) => unknown; clear: (handle: unknown) => void };

const timer: Clock = {
  every: (callback, delay) => setInterval(callback, delay),
  clear: (handle) => clearInterval(handle as ReturnType<typeof setInterval>),
};

export const IDLE_RECORDER: RecorderState = { status: 'idle', seconds: 0, error: null };

const DENIED = 'Sem permissão para usar o microfone. Libere o acesso nas configurações do aparelho para gravar áudio.';
const FAILED = 'Não foi possível gravar o áudio. Tente de novo.';

export function createVoiceRecorder(
  device: RecorderDevice,
  notify: (state: RecorderState) => void,
  onRecorded: (uri: string, seconds: number, send: boolean) => void,
  clock: Clock = timer,
) {
  let state = IDLE_RECORDER;
  // Cancelar abre uma sessão nova: a permissão que chegar depois não liga o microfone.
  let session = 0;
  let interval: unknown;
  let millis = 0;

  function publish(next: RecorderState) {
    state = next;
    notify(state);
  }

  // Gravador preparado que não vai gravar precisa parar: o Android recusa preparar de novo.
  async function abandon() {
    await device.stop().catch(() => {});
    await device.release().catch(() => {});
  }

  function elapse() {
    millis = Math.max(millis, device.durationMillis());
  }

  async function halt(): Promise<string | null> {
    publish({ ...state, status: 'finishing' });
    clock.clear(interval);
    elapse();
    try {
      await device.stop();
      return device.uri();
    } finally {
      await device.release();
    }
  }

  async function finish(send: boolean) {
    if (state.status !== 'recording') return;
    try {
      const uri = await halt();
      if (!uri) publish({ ...IDLE_RECORDER, error: FAILED });
      else if (recordingTooShort(millis)) {
        device.discard(uri);
        publish({ ...IDLE_RECORDER, error: 'Gravação curta demais. Grave por pelo menos um segundo.' });
      } else {
        publish(IDLE_RECORDER);
        onRecorded(uri, Math.min(MAX_RECORDING_SECONDS, Math.round(millis / 1000)), send);
      }
    } catch {
      publish({ ...IDLE_RECORDER, error: FAILED });
    }
  }

  async function cancel() {
    if (state.status === 'starting') {
      session++;
      publish(IDLE_RECORDER);
    } else if (state.status === 'recording') {
      try {
        const uri = await halt();
        if (uri) device.discard(uri);
        publish(IDLE_RECORDER);
      } catch {
        publish({ ...IDLE_RECORDER, error: FAILED });
      }
    }
  }

  function tick() {
    if (state.status !== 'recording') return;
    elapse();
    const seconds = Math.min(MAX_RECORDING_SECONDS, Math.floor(millis / 1000));
    if (seconds !== state.seconds) publish({ ...state, seconds });
    if (recordingLimitReached(millis)) void finish(false);
  }

  return {
    snapshot: () => state,
    async start() {
      if (state.status !== 'idle') return;
      const attempt = ++session;
      millis = 0;
      publish({ ...IDLE_RECORDER, status: 'starting' });
      try {
        const granted = await device.requestPermission();
        if (attempt !== session) return;
        if (!granted) {
          publish({ ...IDLE_RECORDER, error: DENIED });
          return;
        }
        await device.prepare();
        if (attempt !== session) {
          await abandon();
          return;
        }
        device.record();
        publish({ ...IDLE_RECORDER, status: 'recording' });
        interval = clock.every(tick, 250);
      } catch {
        if (attempt !== session) return;
        await abandon();
        publish({ ...IDLE_RECORDER, error: FAILED });
      }
    },
    finish,
    cancel,
    // A tela saiu: o microfone desliga; o que já foi gravado fica para a pessoa conferir.
    leave: () => state.status === 'recording' ? finish(false) : cancel(),
  };
}
