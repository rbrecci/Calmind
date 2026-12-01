import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { discardFile } from './attachment-files';
import { stopAudio } from './audio';
import { RECORDING_OPTIONS } from './recording';
import { createVoiceRecorder, IDLE_RECORDER } from './voice-recorder';

export function useVoiceRecorder(onRecorded: (uri: string, seconds: number, send: boolean) => void) {
  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const [state, setState] = useState(IDLE_RECORDER);
  const deliver = useRef(onRecorded);
  useEffect(() => { deliver.current = onRecorded; });
  const controller = useRef<ReturnType<typeof createVoiceRecorder> | null>(null);

  useEffect(() => {
    const created = createVoiceRecorder({
      requestPermission: async () => (await requestRecordingPermissionsAsync()).granted,
      prepare: async () => {
        stopAudio();
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
      },
      record: () => recorder.record(),
      durationMillis: () => recorder.getStatus().durationMillis,
      stop: () => recorder.stop(),
      uri: () => recorder.uri,
      discard: discardFile,
      release: () => setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }),
    }, setState, (...args) => deliver.current(...args));
    controller.current = created;
    return () => { void created.leave(); controller.current = null; };
  }, [recorder]);

  // Na aba, a tela continua montada: sair dela precisa desligar o microfone.
  useFocusEffect(useCallback(() => () => { void controller.current?.leave(); }, []));

  return {
    ...state,
    start: useCallback(() => { void controller.current?.start(); }, []),
    finish: useCallback((send: boolean) => { void controller.current?.finish(send); }, []),
    cancel: useCallback(() => { void controller.current?.cancel(); }, []),
  };
}
