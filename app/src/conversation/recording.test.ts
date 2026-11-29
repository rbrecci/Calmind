import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_ATTACHMENT_BYTES } from './attachment.ts';
import { MAX_RECORDING_SECONDS, recordingLimitReached, RECORDING_OPTIONS, recordingTooShort } from './recording.ts';

test('grava m4a em AAC mono de baixa taxa', () => {
  assert.equal(RECORDING_OPTIONS.extension, '.m4a');
  assert.equal(RECORDING_OPTIONS.numberOfChannels, 1);
  assert.ok(RECORDING_OPTIONS.bitRate <= 32000);
  assert.equal(RECORDING_OPTIONS.android.outputFormat, 'mpeg4');
  assert.equal(RECORDING_OPTIONS.android.audioEncoder, 'aac');
});

test('a duração máxima fica abaixo de 1 MB com folga, e o gravador também corta', () => {
  const bytes = MAX_RECORDING_SECONDS * RECORDING_OPTIONS.bitRate / 8;
  assert.ok(bytes <= MAX_ATTACHMENT_BYTES * 0.8, `${bytes} bytes`);
  assert.ok((RECORDING_OPTIONS.android.maxFileSize ?? 0) < MAX_ATTACHMENT_BYTES);
  assert.ok((RECORDING_OPTIONS.android.maxFileSize ?? 0) > bytes);
});

test('para no limite e recusa toque sem querer', () => {
  assert.equal(recordingLimitReached(MAX_RECORDING_SECONDS * 1000 - 1), false);
  assert.equal(recordingLimitReached(MAX_RECORDING_SECONDS * 1000), true);
  assert.equal(recordingTooShort(999), true);
  assert.equal(recordingTooShort(1000), false);
});
