import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';

import { MAX_RECORDING_SECONDS } from './recording.ts';
import { createVoiceRecorder, type RecorderState } from './voice-recorder.ts';

function setup(granted = true) {
  const log: string[] = [];
  const states: RecorderState[] = [];
  const recorded: unknown[] = [];
  let millis = 0;
  let tick: (() => void) | null = null;
  let answer: ((value: boolean) => void) | null = null;
  let held = false;
  const recorder = createVoiceRecorder({
    requestPermission: () => held ? new Promise<boolean>((resolve) => { answer = resolve; }) : Promise.resolve(granted),
    prepare: async () => { log.push('prepare'); },
    record: () => { log.push('record'); },
    durationMillis: () => millis,
    stop: async () => { log.push('stop'); millis = 0; },
    uri: () => 'file:///cache/Audio/recording-1.m4a',
    discard: (uri) => { log.push(`discard ${uri}`); },
    release: async () => { log.push('release'); },
  }, (state) => states.push(state), (uri, seconds, send) => recorded.push([uri, seconds, send]), {
    every: (callback) => { tick = callback; return 1; },
    clear: () => { tick = null; },
  });
  return {
    recorder, log, recorded, states,
    advance: async (value: number) => { millis = value; tick?.(); await setImmediate(); },
    ticking: () => tick !== null,
    hold: () => { held = true; },
    answer: (value: boolean) => answer!(value),
  };
}

test('grava, conta o tempo e entrega o arquivo ao enviar', async () => {
  const { recorder, log, recorded, advance, ticking } = setup();
  await recorder.start();
  assert.equal(recorder.snapshot().status, 'recording');
  await advance(2400);
  assert.equal(recorder.snapshot().seconds, 2);
  await recorder.finish(true);
  assert.deepEqual(recorded, [['file:///cache/Audio/recording-1.m4a', 2, true]]);
  assert.deepEqual(log, ['prepare', 'record', 'stop', 'release']);
  assert.equal(recorder.snapshot().status, 'idle');
  assert.equal(ticking(), false);
});

test('permissão negada vira mensagem clara e nada é gravado', async () => {
  const { recorder, log } = setup(false);
  await recorder.start();
  assert.equal(recorder.snapshot().status, 'idle');
  assert.match(recorder.snapshot().error ?? '', /microfone.*configurações/);
  assert.deepEqual(log, []);
});

test('para sozinho no limite, sem enviar', async () => {
  const { recorder, recorded, advance } = setup();
  await recorder.start();
  await advance(MAX_RECORDING_SECONDS * 1000 + 100);
  assert.deepEqual(recorded, [['file:///cache/Audio/recording-1.m4a', MAX_RECORDING_SECONDS, false]]);
  assert.equal(recorder.snapshot().status, 'idle');
});

test('descartar apaga o arquivo', async () => {
  const { recorder, log, recorded, advance } = setup();
  await recorder.start();
  await advance(5000);
  await recorder.cancel();
  assert.deepEqual(recorded, []);
  assert.ok(log.includes('discard file:///cache/Audio/recording-1.m4a'));
});

test('gravação curta demais não vira anexo', async () => {
  const { recorder, log, recorded, advance } = setup();
  await recorder.start();
  await advance(400);
  await recorder.finish(true);
  assert.deepEqual(recorded, []);
  assert.match(recorder.snapshot().error ?? '', /curta/);
  assert.ok(log.some((line) => line.startsWith('discard')));
});

test('toque duplo não abre duas gravações, e dois envios entregam uma vez', async () => {
  const { recorder, log, recorded, advance } = setup();
  await Promise.all([recorder.start(), recorder.start()]);
  await advance(3000);
  await Promise.all([recorder.finish(true), recorder.finish(true)]);
  assert.equal(log.filter((line) => line === 'record').length, 1);
  assert.equal(recorded.length, 1);
});

test('sair da tela durante o pedido de permissão não liga o microfone', async () => {
  const { recorder, log, hold, answer } = setup();
  hold();
  const starting = recorder.start();
  await recorder.leave();
  answer(true);
  await starting;
  assert.deepEqual(log.filter((line) => line === 'record'), []);
  assert.equal(recorder.snapshot().status, 'idle');
});

test('sair da tela gravando para o microfone e guarda o áudio para conferir', async () => {
  const { recorder, recorded, advance } = setup();
  await recorder.start();
  await advance(4000);
  await recorder.leave();
  assert.deepEqual(recorded, [['file:///cache/Audio/recording-1.m4a', 4, false]]);
});

test('cancelar enquanto o gravador prepara não o deixa preso para a próxima vez', async () => {
  // O gravador do Android recusa preparar de novo sem antes parar.
  let prepared = false;
  let release!: () => void;
  let recordings = 0;
  const recorder = createVoiceRecorder({
    requestPermission: async () => true,
    prepare: async () => {
      if (prepared) throw new Error('already prepared');
      await new Promise<void>((resolve) => { release = resolve; });
      prepared = true;
    },
    record: () => { recordings++; },
    durationMillis: () => 0,
    stop: async () => { prepared = false; },
    uri: () => null,
    discard: () => {},
    release: async () => {},
  }, () => {}, () => {}, { every: () => 1, clear: () => {} });
  const first = recorder.start();
  await setImmediate();
  await recorder.cancel();
  release();
  await first;
  const second = recorder.start();
  await setImmediate();
  release();
  await second;
  assert.equal(recorder.snapshot().status, 'recording');
  assert.equal(recordings, 1);
});
