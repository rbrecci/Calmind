// Um tocador só para a conversa inteira: começar um áudio para o anterior. Vive fora dos balões
// porque a lista virtualizada desmonta o balão que sai da vista.
export type PlayerStatus = { currentTime: number; duration: number; didJustFinish: boolean };

export type Player = {
  play(): void;
  pause(): void;
  seekTo(seconds: number): unknown;
  remove(): void;
  onStatus(listener: (status: PlayerStatus) => void): void;
};

export type PlaybackState = {
  key: string | null;
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'error';
  position: number;
  duration: number;
};

export const IDLE_PLAYBACK: PlaybackState = { key: null, status: 'idle', position: 0, duration: 0 };

export function createAudioPlayback(create: (uri: string) => Player) {
  let state = IDLE_PLAYBACK;
  let player: Player | null = null;
  // Cada troca ou parada abre uma sessão nova; o que chegar da anterior é ignorado.
  let session = 0;
  const listeners = new Set<() => void>();

  function publish(next: PlaybackState) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function release() {
    session++;
    player?.remove();
    player = null;
  }

  return {
    snapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    async toggle(key: string, load: () => Promise<string>) {
      if (state.key === key && player) {
        const playing = state.status === 'playing';
        if (playing) player.pause(); else player.play();
        publish({ ...state, status: playing ? 'paused' : 'playing' });
        return;
      }
      if (state.key === key && state.status === 'loading') return;
      release();
      const current = session;
      publish({ ...IDLE_PLAYBACK, key, status: 'loading' });
      try {
        const uri = await load();
        if (current !== session) return;
        const next = create(uri);
        player = next;
        next.onStatus(({ currentTime, duration, didJustFinish }) => {
          if (current !== session) return;
          if (didJustFinish) {
            next.pause();
            next.seekTo(0);
            publish({ ...state, status: 'paused', position: 0 });
          } else publish({ ...state, position: currentTime, duration: duration || state.duration });
        });
        next.play();
        publish({ ...state, status: 'playing' });
      } catch {
        if (current !== session) return;
        release();
        publish({ ...IDLE_PLAYBACK, key, status: 'error' });
      }
    },
    stop() {
      if (state === IDLE_PLAYBACK) return;
      release();
      publish(IDLE_PLAYBACK);
    },
  };
}
