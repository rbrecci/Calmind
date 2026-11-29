import assert from 'node:assert/strict';
import { test } from 'node:test';

import { appendSpeech, createDictation, dictationError, IDLE_DICTATION, type DictationState } from './dictation.ts';

function setup({ limit = 10000, available = true, granted = true as boolean | Promise<boolean> } = {}) {
  const calls: string[] = [];
  const texts: string[] = [];
  let state: DictationState = IDLE_DICTATION;
  const dictation = createDictation({
    available: () => available,
    requestPermission: async () => { calls.push('permission'); return granted; },
    start: () => { calls.push('start'); },
    stop: () => { calls.push('stop'); },
    abort: () => { calls.push('abort'); },
  }, (next) => { state = next; }, (text) => { texts.push(text); }, limit);
  return { dictation, calls, texts, state: () => state };
}

test('o que foi falado entra depois do que a pessoa digitou, com um espaço só', () => {
  assert.equal(appendSpeech('', '  hoje foi difícil ', 100), 'hoje foi difícil');
  assert.equal(appendSpeech('Ontem dormi mal.', 'hoje foi melhor', 100), 'Ontem dormi mal. hoje foi melhor');
  assert.equal(appendSpeech('Ontem dormi mal.\n', 'hoje foi melhor', 100), 'Ontem dormi mal.\nhoje foi melhor');
  assert.equal(appendSpeech('Texto ', 'mais', 100), 'Texto mais');
  assert.equal(appendSpeech('Texto', '   ', 100), 'Texto');
});

test('o limite corta só o falado, nunca o digitado', () => {
  assert.equal(appendSpeech('abcde', 'fghij', 8), 'abcde fg');
  assert.equal(appendSpeech('abcdefgh', 'mais', 8), 'abcdefgh');
  assert.equal(appendSpeech('abcdefghij', 'mais', 8), 'abcdefghij');
});

test('parcial substitui o parcial anterior e o final não duplica', async () => {
  const { dictation, texts, calls, state } = setup();
  await dictation.start('Antes.');
  assert.deepEqual(calls, ['permission', 'start']);
  assert.equal(state().status, 'starting');
  dictation.ready();
  assert.equal(state().status, 'listening');
  dictation.result('hoje', false);
  dictation.result('hoje eu', false);
  dictation.result('Hoje eu saí', true);
  dictation.end();
  assert.deepEqual(texts, ['Antes. hoje', 'Antes. hoje eu', 'Antes. Hoje eu saí']);
  assert.deepEqual(state(), IDLE_DICTATION);
});

test('depois de um final, o trecho seguinte é acrescentado a ele', async () => {
  const { dictation, texts } = setup();
  await dictation.start('');
  dictation.result('primeiro trecho', true);
  dictation.result('segundo', false);
  dictation.result('segundo trecho', true);
  assert.equal(texts.at(-1), 'primeiro trecho segundo trecho');
});

test('final vazio não apaga o que o parcial já tinha escrito', async () => {
  const { dictation, texts, state } = setup();
  await dictation.start('A');
  dictation.result('frase parcial', false);
  dictation.result('', true);
  dictation.end();
  assert.deepEqual(texts, ['A frase parcial']);
  assert.equal(state().message, null);
});

test('ao chegar no limite o texto é cortado, o ditado para e a tela avisa', async () => {
  const { dictation, texts, calls, state } = setup({ limit: 10 });
  await dictation.start('abc');
  dictation.result('defghijklmno', false);
  assert.equal(texts.at(-1), 'abc defghi');
  assert.deepEqual(calls.slice(-1), ['stop']);
  dictation.result('defghijklmnopq', true);
  assert.deepEqual(calls.filter((call) => call === 'abort'), []);
  dictation.end();
  assert.equal(texts.at(-1), 'abc defghi');
  assert.match(state().message!, /limite de 10 caracteres/);
});

test('com o campo já cheio o microfone nem abre', async () => {
  const { dictation, calls, state } = setup({ limit: 3 });
  await dictation.start('abc');
  assert.deepEqual(calls, []);
  assert.match(state().message!, /limite/);
});

test('sem serviço de voz no aparelho: mensagem, sem pedir permissão', async () => {
  const { dictation, calls, state } = setup({ available: false });
  await dictation.start('');
  assert.deepEqual(calls, []);
  assert.equal(state().status, 'idle');
  assert.match(state().message!, /serviço de voz/);
});

test('permissão negada: mensagem e nada é iniciado', async () => {
  const { dictation, calls, state } = setup({ granted: false });
  await dictation.start('');
  assert.deepEqual(calls, ['permission']);
  assert.equal(state().status, 'idle');
  assert.match(state().message!, /permissão/);
});

test('cada erro do reconhecedor tem uma frase em português', () => {
  assert.match(dictationError('network')!, /internet/);
  assert.match(dictationError('no-speech')!, /Não entendi nada/);
  assert.match(dictationError('speech-timeout')!, /Não entendi nada/);
  assert.match(dictationError('not-allowed')!, /permissão/);
  assert.match(dictationError('service-not-allowed')!, /serviço de voz/);
  assert.match(dictationError('language-not-supported')!, /português/);
  assert.match(dictationError('audio-capture')!, /microfone/);
  assert.match(dictationError('busy')!, /ocupado/);
  assert.match(dictationError('too-many-requests')!, /ocupado/);
  assert.match(dictationError('unknown')!, /ditado/);
  assert.equal(dictationError('aborted'), null);
});

test('o erro aparece quando o serviço encerra', async () => {
  const { dictation, state } = setup();
  await dictation.start('');
  dictation.fail('network');
  assert.equal(state().status, 'starting');
  dictation.end();
  assert.equal(state().status, 'idle');
  assert.match(state().message!, /internet/);
});

test('encerrou sem reconhecer nada: a tela diz', async () => {
  const { dictation, state, texts } = setup();
  await dictation.start('digitado');
  dictation.end();
  assert.deepEqual(texts, []);
  assert.match(state().message!, /Não entendi nada/);
});

test('silêncio depois de já ter escrito não vira erro', async () => {
  const { dictation, state } = setup();
  await dictation.start('');
  dictation.result('algo', false);
  dictation.fail('no-speech');
  dictation.end();
  assert.equal(state().message, null);
});

test('parar pede o final ao serviço; um segundo toque corta se ele não responder', async () => {
  const { dictation, calls, texts, state } = setup();
  await dictation.start('');
  dictation.ready();
  dictation.stop();
  assert.equal(state().status, 'stopping');
  assert.deepEqual(calls.slice(-1), ['stop']);
  dictation.stop();
  assert.equal(state().status, 'idle');
  assert.deepEqual(calls.slice(-1), ['abort']);
  dictation.result('atrasado', true);
  assert.deepEqual(texts, []);
});

test('sair da tela corta o reconhecimento e ignora o que chegar depois', async () => {
  const { dictation, calls, texts, state } = setup();
  await dictation.start('');
  dictation.ready();
  dictation.leave();
  assert.deepEqual(calls.slice(-1), ['abort']);
  dictation.result('atrasado', true);
  dictation.fail('aborted');
  dictation.end();
  assert.deepEqual(texts, []);
  assert.deepEqual(state(), IDLE_DICTATION);
});

test('sair antes de responder à permissão não liga o microfone', async () => {
  let answer!: (granted: boolean) => void;
  const { dictation, calls, state } = setup({ granted: new Promise<boolean>((resolve) => { answer = resolve; }) });
  const starting = dictation.start('');
  // O pedido de permissão do Android leva o app a segundo plano: isso não pode desistir do ditado.
  dictation.background();
  assert.equal(state().status, 'starting');
  dictation.leave();
  answer(true);
  await starting;
  assert.deepEqual(calls, ['permission']);
  assert.deepEqual(state(), IDLE_DICTATION);
});

test('app em segundo plano com o microfone aberto corta o reconhecimento', async () => {
  const { dictation, calls, state } = setup();
  await dictation.start('');
  dictation.background();
  assert.deepEqual(calls.slice(-1), ['abort']);
  assert.equal(state().status, 'idle');
});

test('falha ao iniciar vira mensagem e libera nova tentativa', async () => {
  let state: DictationState = IDLE_DICTATION;
  const dictation = createDictation({
    available: () => true,
    requestPermission: async () => { throw new Error('nativo'); },
    start: () => {}, stop: () => {}, abort: () => {},
  }, (next) => { state = next; }, () => {}, 100);
  await dictation.start('');
  assert.equal(state.status, 'idle');
  assert.match(state.message!, /ditado/);
});
