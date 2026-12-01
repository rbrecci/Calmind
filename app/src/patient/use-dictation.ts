import { requireOptionalNativeModule } from 'expo';
import { useFocusEffect } from 'expo-router';
import type * as SpeechLibrary from 'expo-speech-recognition';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { createDictation, IDLE_DICTATION } from './dictation';

// A biblioteca lança erro já na importação quando o módulo nativo falta (Expo Go, build antigo),
// por isso ela só é carregada depois da conferência. Só Android: na web quem ouve é o navegador, e
// o aviso da tela fala do serviço de voz do aparelho.
const speech = Platform.OS === 'android' && requireOptionalNativeModule('ExpoSpeechRecognition')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? (require('expo-speech-recognition') as typeof SpeechLibrary).ExpoSpeechRecognitionModule
  : null;

// `write` precisa ser estável, como o setter de um useState.
export function useDictation(write: (text: string) => void, limit: number) {
  const [state, setState] = useState(IDLE_DICTATION);
  const controller = useRef<ReturnType<typeof createDictation> | null>(null);

  useEffect(() => {
    if (!speech) return;
    const created = createDictation({
      available: () => speech.isRecognitionAvailable(),
      requestPermission: async () => (await speech.requestPermissionsAsync()).granted,
      // Sem `recordingOptions` e sem modo contínuo, o áudio não passa por arquivo nem pelo app.
      start: () => speech.start({ lang: 'pt-BR', interimResults: true, continuous: false, maxAlternatives: 1 }),
      stop: () => speech.stop(),
      abort: () => speech.abort(),
    }, setState, write, limit);
    controller.current = created;
    const subscriptions = [
      speech.addListener('start', () => created.ready()),
      speech.addListener('result', (event) => created.result(event.results[0]?.transcript ?? '', event.isFinal)),
      speech.addListener('error', (event) => created.fail(event.error)),
      speech.addListener('end', () => created.end()),
      AppState.addEventListener('change', (next) => { if (next === 'background') created.background(); }),
    ];
    return () => {
      created.leave();
      subscriptions.forEach((subscription) => subscription.remove());
      controller.current = null;
    };
  }, [write, limit]);

  // Outra tela por cima mantém esta montada: sair dela precisa desligar o microfone.
  useFocusEffect(useCallback(() => () => controller.current?.leave(), []));

  return {
    ...state,
    supported: speech !== null,
    active: state.status !== 'idle',
    start: useCallback((current: string) => { void controller.current?.start(current); }, []),
    stop: useCallback(() => controller.current?.stop(), []),
  };
}
