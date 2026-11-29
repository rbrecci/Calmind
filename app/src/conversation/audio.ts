// O tocador nativo ligado à regra de um áudio por vez.
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useFocusEffect } from 'expo-router';
import { useCallback, useSyncExternalStore } from 'react';

import { createAudioPlayback, IDLE_PLAYBACK } from './audio-playback';

const playback = createAudioPlayback((uri) => {
  const player = createAudioPlayer(uri, { updateInterval: 250 });
  return {
    play: () => player.play(),
    pause: () => player.pause(),
    seekTo: (seconds) => player.seekTo(seconds),
    remove: () => player.remove(),
    onStatus: (listener) => { player.addListener('playbackStatusUpdate', listener); },
  };
});

export function toggleAudio(key: string, load: () => Promise<string>) {
  return playback.toggle(key, async () => {
    const uri = await load();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    return uri;
  });
}

export const stopAudio = () => playback.stop();

// Só o balão do áudio ativo muda; os outros recebem sempre o mesmo objeto parado.
export function usePlayback(key: string) {
  const read = () => {
    const state = playback.snapshot();
    return state.key === key ? state : IDLE_PLAYBACK;
  };
  return useSyncExternalStore(playback.subscribe, read, () => IDLE_PLAYBACK);
}

// Sair da tela ou trocar de conversa para o som.
export function useStopAudioOnLeave(conversation: number | undefined) {
  useFocusEffect(useCallback(() => {
    void conversation;
    return stopAudio;
  }, [conversation]));
}
