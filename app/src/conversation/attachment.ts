// Regras do anexo da conversa (contrato 3.8.3), sem tela nem módulo nativo.
import { ApiError, type AttachmentKind, type AttachmentUpload, type MessageAttachment } from '../api/types.ts';

export const MAX_ATTACHMENT_BYTES = 1024 * 1024;

const TYPES: Record<string, { kind: AttachmentKind; extension: string }> = {
  'image/jpeg': { kind: 'image', extension: 'jpg' },
  'image/png': { kind: 'image', extension: 'png' },
  'image/webp': { kind: 'image', extension: 'webp' },
  'application/pdf': { kind: 'document', extension: 'pdf' },
  'audio/mp4': { kind: 'audio', extension: 'm4a' },
};

export function attachmentKind(mime: string): AttachmentKind | null {
  return TYPES[mime]?.kind ?? null;
}

export function extensionFor(mime: string): string {
  return TYPES[mime]?.extension ?? 'bin';
}

// O servidor não guarda o nome original; no aparelho o nome também não diz nada sobre a pessoa.
export function cachedName(messageId: number, mime: string): string {
  return `anexo-${messageId}.${extensionFor(mime)}`;
}

export function attachmentError(message: string): ApiError {
  return new ApiError(422, message, { attachment: [message] });
}

// Barra antes do envio o que o servidor recusaria, com a mesma frase dele quando há.
export function validateAttachment({ mimeType, size }: { mimeType: string; size: number }): void {
  const kind = attachmentKind(mimeType);
  if (!kind) throw attachmentError('Envie uma imagem (JPEG, PNG ou WebP), um PDF ou um áudio M4A.');
  if (size <= 0) throw attachmentError('O arquivo está vazio.');
  if (size > MAX_ATTACHMENT_BYTES) {
    throw attachmentError(kind === 'document' ? 'O PDF passa de 1 MB. Escolha um arquivo menor.' : 'O anexo deve ter no máximo 1 MB.');
  }
}

export function messageForm(body: string, attachment: AttachmentUpload, form: FormData = new FormData()): FormData {
  const text = body.trim();
  if (text) form.append('body', text);
  if (attachment.file) form.append('attachment', attachment.file, attachment.name);
  else {
    // O fetch do Expo lê `bytes`; o do React Native lê `uri`. O DOM tipa a parte como Blob.
    const { uri, name, mimeType: type, bytes } = attachment;
    form.append('attachment', { uri, name, type, bytes } as unknown as Blob);
  }
  return form;
}

export function sendErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  const field = error.errors?.attachment?.length ? error.errors.attachment : error.errors?.body;
  return field?.length ? field.join(' ') : error.message;
}

export function formatSize(bytes: number): string {
  if (bytes >= MAX_ATTACHMENT_BYTES) return `${Math.round(bytes / MAX_ATTACHMENT_BYTES)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatDuration(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const NAMES: Record<AttachmentKind, string> = { image: 'Imagem', document: 'Documento PDF', audio: 'Áudio' };

export function attachmentSummary({ kind, size, durationSeconds }: { kind: AttachmentKind; size: number; durationSeconds?: number }): string {
  return `${NAMES[kind]} · ${durationSeconds === undefined ? formatSize(size) : formatDuration(durationSeconds)}`;
}

const SPOKEN: Record<AttachmentKind, string> = { image: 'imagem anexada', document: 'documento PDF anexado', audio: 'mensagem de áudio' };

// O que o leitor de tela fala no balão: quem, o anexo, o texto e a data. Sem texto, nada entra no lugar.
export function messageDescription(
  author: string | undefined,
  message: { body: string | null; attachment?: MessageAttachment | null },
  details: string,
): string {
  const content = [message.attachment ? SPOKEN[message.attachment.kind] : null, message.body].filter(Boolean).join('. ');
  return `${author ?? 'Mensagem'}: ${content}. ${details}`;
}
