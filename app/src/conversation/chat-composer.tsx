// O campo de mensagem com anexo e gravação, igual para os dois lados. A tela guarda o texto e o
// anexo escolhido, porque é ela que sabe o que fazer quando o envio falha.
import { useRef, useState } from 'react';

import type { AttachmentUpload } from '@/api';
import { ActionSheet, MessageComposer } from '@/design-system';
import { formatDuration, sendErrorMessage } from './attachment';
import { discardFile, pickDocument, pickPhoto, stageUpload } from './attachment-files';
import { stopAudio } from './audio';
import { UploadPreview } from './message-attachment';
import { MAX_RECORDING_SECONDS } from './recording';
import { useVoiceRecorder } from './use-voice-recorder';

export function ChatComposer({ tone, value, onChangeText, attachment, onChangeAttachment, onSend, sending }: {
  tone: 'patient' | 'psychologist';
  value: string;
  onChangeText: (text: string) => void;
  attachment: AttachmentUpload | null;
  onChangeAttachment: (attachment: AttachmentUpload | null) => void;
  onSend: (attachment?: AttachmentUpload) => void;
  sending?: boolean;
}) {
  const [menu, setMenu] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  function prepare(load: () => Promise<AttachmentUpload | null>, send = false) {
    if (busy.current) return;
    busy.current = true;
    setPreparing(true);
    setError(null);
    load().then((upload) => {
      busy.current = false;
      setPreparing(false);
      if (!upload) return;
      if (attachment) discardFile(attachment.uri);
      if (send) onSend(upload);
      else onChangeAttachment(upload);
    }, (cause: unknown) => {
      busy.current = false;
      setPreparing(false);
      setError(sendErrorMessage(cause, 'Não foi possível preparar o anexo. Tente de novo.'));
    });
  }

  const voice = useVoiceRecorder((uri, seconds, send) => prepare(() => stageUpload(uri, 'audio/mp4', seconds), send));
  const recording = voice.status === 'recording' || voice.status === 'finishing';

  return <>
    <MessageComposer tone={tone} value={value} onChangeText={onChangeText} sending={sending}
      preparing={preparing || voice.status === 'starting'} error={error ?? voice.error}
      attachment={attachment ? <UploadPreview key={attachment.uri} tone={tone} upload={attachment} /> : null}
      onDiscardAttachment={() => {
        stopAudio();
        if (attachment) discardFile(attachment.uri);
        onChangeAttachment(null);
      }}
      onAttach={() => setMenu(true)}
      onRecord={() => { setError(null); voice.start(); }}
      onSend={() => { stopAudio(); setError(null); onSend(attachment ?? undefined); }}
      recording={recording ? {
        elapsed: formatDuration(voice.seconds),
        limit: formatDuration(MAX_RECORDING_SECONDS),
        onStop: () => voice.finish(false),
        onDiscard: voice.cancel,
        onSend: () => voice.finish(true),
      } : null} />
    <ActionSheet visible={menu} title="Anexar" onClose={() => setMenu(false)} actions={[
      { label: 'Foto da galeria', icon: 'image', onPress: () => prepare(pickPhoto) },
      { label: 'Documento PDF', icon: 'file-pdf', onPress: () => prepare(pickDocument) },
    ]} />
  </>;
}
