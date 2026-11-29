import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../api/types.ts';
import {
  attachmentKind, attachmentSummary, cachedName, formatDuration, formatSize, MAX_ATTACHMENT_BYTES, messageDescription,
  messageForm, sendErrorMessage, validateAttachment,
} from './attachment.ts';

const refused = (message: RegExp) => (error: unknown) => error instanceof ApiError && error.status === 422
  && message.test(error.errors?.attachment?.[0] ?? '');

// FormData de mentira: o do Node converteria a parte do celular em texto.
function fakeForm() {
  const parts: unknown[][] = [];
  return { parts, form: { append: (...args: unknown[]) => { parts.push(args); } } as unknown as FormData };
}

test('só os tipos do contrato são aceitos', () => {
  assert.equal(attachmentKind('image/jpeg'), 'image');
  assert.equal(attachmentKind('image/png'), 'image');
  assert.equal(attachmentKind('image/webp'), 'image');
  assert.equal(attachmentKind('application/pdf'), 'document');
  assert.equal(attachmentKind('audio/mp4'), 'audio');
  assert.equal(attachmentKind('video/mp4'), null);
  assert.throws(() => validateAttachment({ mimeType: 'video/mp4', size: 10 }), refused(/imagem \(JPEG, PNG ou WebP\)/));
});

test('o limite é de 1048576 bytes, e arquivo vazio não vai', () => {
  assert.equal(MAX_ATTACHMENT_BYTES, 1048576);
  validateAttachment({ mimeType: 'application/pdf', size: 1048576 });
  assert.throws(() => validateAttachment({ mimeType: 'application/pdf', size: 1048577 }), refused(/PDF passa de 1 MB/));
  assert.throws(() => validateAttachment({ mimeType: 'audio/mp4', size: 2_000_000 }), refused(/no máximo 1 MB/));
  assert.throws(() => validateAttachment({ mimeType: 'image/jpeg', size: 0 }), refused(/vazio/));
});

test('multipart leva attachment e o texto só quando existe', async () => {
  const bytes = async () => new Uint8Array([1, 2, 3]);
  const upload = { kind: 'audio' as const, uri: 'file:///cache/anexos/envio-1.m4a', name: 'anexo.m4a', mimeType: 'audio/mp4', size: 3, bytes };
  const empty = fakeForm();
  messageForm('   ', upload, empty.form);
  assert.deepEqual(empty.parts.map(([name]) => name), ['attachment']);
  // A parte serve aos dois fetch: o do Expo lê `bytes`, o do React Native lê `uri`.
  const part = empty.parts[0][1] as { uri: string; name: string; type: string; bytes: () => Promise<Uint8Array> };
  assert.equal(part.uri, upload.uri);
  assert.equal(part.name, 'anexo.m4a');
  assert.equal(part.type, 'audio/mp4');
  assert.deepEqual(await part.bytes(), new Uint8Array([1, 2, 3]));

  const withText = fakeForm();
  messageForm('  Olha isto  ', upload, withText.form);
  assert.deepEqual(withText.parts[0], ['body', 'Olha isto']);
  assert.equal(withText.parts[1][0], 'attachment');
});

test('na web vai o próprio arquivo, com o nome neutro', () => {
  const file = new Blob(['x'], { type: 'application/pdf' });
  const web = fakeForm();
  messageForm('', { kind: 'document', uri: 'blob:1', name: 'anexo.pdf', mimeType: 'application/pdf', size: 1, file }, web.form);
  assert.deepEqual(web.parts, [['attachment', file, 'anexo.pdf']]);
});

test('erro de envio usa a frase do servidor, do anexo ou do texto', () => {
  const fallback = 'Falhou.';
  assert.equal(sendErrorMessage(new ApiError(422, 'x', { attachment: ['O anexo deve ter no máximo 1 MB.'] }), fallback), 'O anexo deve ter no máximo 1 MB.');
  assert.equal(sendErrorMessage(new ApiError(422, 'x', { body: ['Este campo é obrigatório.'] }), fallback), 'Este campo é obrigatório.');
  assert.equal(sendErrorMessage(new ApiError(409, 'O vínculo não está ativo.'), fallback), 'O vínculo não está ativo.');
  assert.equal(sendErrorMessage(new ApiError(413, 'Os dados enviados são grandes demais.'), fallback), 'Os dados enviados são grandes demais.');
  assert.equal(sendErrorMessage(new TypeError('stack interna'), fallback), fallback);
});

test('tamanho e duração legíveis', () => {
  assert.equal(formatSize(300), '1 KB');
  assert.equal(formatSize(90834), '89 KB');
  assert.equal(formatSize(1048576), '1 MB');
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(5.4), '0:05');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(Number.NaN), '0:00');
});

test('resumo do anexo para a tela', () => {
  assert.equal(attachmentSummary({ kind: 'image', size: 2048 }), 'Imagem · 2 KB');
  assert.equal(attachmentSummary({ kind: 'document', size: 90834 }), 'Documento PDF · 89 KB');
  assert.equal(attachmentSummary({ kind: 'audio', size: 90834, durationSeconds: 12 }), 'Áudio · 0:12');
  assert.equal(attachmentSummary({ kind: 'audio', size: 90834 }), 'Áudio · 89 KB');
});

test('o leitor de tela nunca ouve "null" e sabe que há anexo', () => {
  const attachment = { kind: 'image' as const, mime: 'image/jpeg', size: 10, url: 'u' };
  assert.equal(messageDescription('Você', { body: 'Olá' }, '29/10 · Lida'), 'Você: Olá. 29/10 · Lida');
  assert.equal(messageDescription('Você', { body: 'Olá', attachment: null }, '29/10'), 'Você: Olá. 29/10');
  assert.equal(messageDescription('Ana', { body: null, attachment }, '29/10'), 'Ana: imagem anexada. 29/10');
  assert.equal(messageDescription('Ana', { body: 'Veja', attachment: { ...attachment, kind: 'document' } }, '29/10'), 'Ana: documento PDF anexado. Veja. 29/10');
  assert.equal(messageDescription('Ana', { body: null, attachment: { ...attachment, kind: 'audio' } }, '29/10'), 'Ana: mensagem de áudio. 29/10');
  assert.doesNotMatch(messageDescription('Ana', { body: null }, '29/10'), /null/);
});

test('o nome no cache não tem dado pessoal', () => {
  assert.equal(cachedName(41, 'audio/mp4'), 'anexo-41.m4a');
  assert.equal(cachedName(42, 'application/pdf'), 'anexo-42.pdf');
  assert.equal(cachedName(43, 'image/jpeg'), 'anexo-43.jpg');
  assert.equal(cachedName(44, 'text/html'), 'anexo-44.bin');
});
