// Liga os anexos do design system aos arquivos e ao tocador.
import { useEffect, useState } from 'react';

import type { AttachmentUpload, MessageAttachment } from '@/api';
import { AttachmentNote, AudioAttachment, DocumentAttachment, ImageAttachment } from '@/design-system';
import { attachmentSummary, formatDuration, formatSize } from './attachment';
import { forgetAttachment, openDocument, readyAttachment, resolveAttachment } from './attachment-files';
import { toggleAudio, usePlayback } from './audio';

type Tone = 'patient' | 'psychologist';
type Received = { tone: Tone; messageId: number; attachment: MessageAttachment };

export function MessageAttachmentView(props: Received) {
  if (props.attachment.kind === 'image') return <ReceivedImage {...props} />;
  if (props.attachment.kind === 'audio') {
    const { tone, messageId, attachment } = props;
    return <Audio tone={tone} playbackKey={`message-${messageId}`} idle={`Áudio · ${formatSize(attachment.size)}`}
      load={() => resolveAttachment(messageId, attachment)} />;
  }
  return <ReceivedDocument {...props} />;
}

// Só baixa quando o balão monta, e a lista virtualizada só monta o que está perto da tela.
function ReceivedImage({ tone, messageId, attachment }: Received) {
  const [uri, setUri] = useState(() => readyAttachment(messageId, attachment));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (uri || failed) return;
    let live = true;
    resolveAttachment(messageId, attachment).then(
      (file) => { if (live) setUri(file); },
      () => { if (live) setFailed(true); },
    );
    return () => { live = false; };
  }, [messageId, attachment, uri, failed]);

  return <ImageAttachment tone={tone} uri={uri} failed={failed}
    onRetry={() => { setUri(null); setFailed(false); }}
    onError={() => { forgetAttachment(messageId, attachment); setFailed(true); }} />;
}

// Baixa só quando a pessoa pede.
function ReceivedDocument({ tone, messageId, attachment }: Received) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');

  function open() {
    setStatus('loading');
    resolveAttachment(messageId, attachment).then(openDocument).then(
      () => setStatus('idle'),
      () => setStatus('failed'),
    );
  }

  return <DocumentAttachment tone={tone} detail={attachmentSummary(attachment)} loading={status === 'loading'}
    failed={status === 'failed'} onOpen={open} />;
}

function Audio({ tone, playbackKey, idle, load }: { tone: Tone; playbackKey: string; idle: string; load: () => Promise<string> }) {
  const { status, position, duration } = usePlayback(playbackKey);
  const started = status === 'playing' || status === 'paused';
  const detail = status === 'loading' ? 'Carregando áudio...'
    : started ? `${formatDuration(position)} / ${formatDuration(duration)}` : idle;
  return <AudioAttachment tone={tone} playing={status === 'playing'} loading={status === 'loading'} failed={status === 'error'}
    detail={detail} onToggle={() => { void toggleAudio(playbackKey, load); }} />;
}

// O que está para ser enviado: no campo, na fila do psicólogo e no "Não enviada" do paciente.
export function UploadPreview({ tone, upload }: { tone: Tone; upload: AttachmentUpload }) {
  const [broken, setBroken] = useState(false);
  if (upload.kind === 'image') {
    return broken ? <AttachmentNote icon="image" text={attachmentSummary(upload)} />
      : <ImageAttachment tone={tone} uri={upload.uri} label="Imagem escolhida" onRetry={() => setBroken(false)} onError={() => setBroken(true)} />;
  }
  if (upload.kind === 'audio') {
    return <Audio tone={tone} playbackKey={`upload-${upload.uri}`} idle={attachmentSummary(upload)} load={async () => upload.uri} />;
  }
  // O nome original aparece só aqui, para a pessoa conferir o que escolheu: ele não é enviado.
  return <DocumentAttachment tone={tone} detail={[upload.title, attachmentSummary(upload)].filter(Boolean).join(' · ')} />;
}
