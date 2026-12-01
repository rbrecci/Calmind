import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createAudioPlayback, type PlayerStatus } from './audio-playback.ts';

function fakePlayers() {
  const log: string[] = [];
  const listeners = new Map<string, (status: PlayerStatus) => void>();
  const create = (uri: string) => ({
    play: () => { log.push(`play ${uri}`); },
    pause: () => { log.push(`pause ${uri}`); },
    seekTo: (seconds: number) => { log.push(`seek ${uri} ${seconds}`); },
    remove: () => { log.push(`remove ${uri}`); },
    onStatus: (listener: (status: PlayerStatus) => void) => { listeners.set(uri, listener); },
  });
  return { log, listeners, create };
}
const load = (uri: string) => async () => uri;

test('só um áudio toca por vez', async () => {
  const { log, create } = fakePlayers();
  const playback = createAudioPlayback(create);
  await playback.toggle('a', load('a.m4a'));
  assert.equal(playback.snapshot().key, 'a');
  assert.equal(playback.snapshot().status, 'playing');
  await playback.toggle('b', load('b.m4a'));
  assert.deepEqual(log, ['play a.m4a', 'remove a.m4a', 'play b.m4a']);
  assert.equal(playback.snapshot().key, 'b');
});

test('o mesmo botão pausa e retoma, sem recriar o tocador', async () => {
  const { log, create } = fakePlayers();
  const playback = createAudioPlayback(create);
  await playback.toggle('a', load('a.m4a'));
  await playback.toggle('a', load('a.m4a'));
  assert.equal(playback.snapshot().status, 'paused');
  await playback.toggle('a', load('a.m4a'));
  assert.deepEqual(log, ['play a.m4a', 'pause a.m4a', 'play a.m4a']);
});

test('parar ao sair da tela cancela também o que ainda estava baixando', async () => {
  const { log, create } = fakePlayers();
  const playback = createAudioPlayback(create);
  let arrive!: (uri: string) => void;
  const pending = playback.toggle('a', () => new Promise<string>((resolve) => { arrive = resolve; }));
  assert.equal(playback.snapshot().status, 'loading');
  playback.stop();
  arrive('a.m4a');
  await pending;
  assert.deepEqual(log, []);
  assert.deepEqual(playback.snapshot(), { key: null, status: 'idle', position: 0, duration: 0 });
});

test('progresso vem do tocador; ao terminar volta ao começo', async () => {
  const { log, listeners, create } = fakePlayers();
  const playback = createAudioPlayback(create);
  let changes = 0;
  const unsubscribe = playback.subscribe(() => { changes++; });
  await playback.toggle('a', load('a.m4a'));
  listeners.get('a.m4a')!({ currentTime: 3, duration: 12, didJustFinish: false });
  assert.equal(playback.snapshot().position, 3);
  assert.equal(playback.snapshot().duration, 12);
  listeners.get('a.m4a')!({ currentTime: 12, duration: 12, didJustFinish: true });
  assert.equal(playback.snapshot().status, 'paused');
  assert.equal(playback.snapshot().position, 0);
  assert.ok(log.includes('seek a.m4a 0'));
  assert.ok(changes >= 3);
  unsubscribe();
});

test('falha ao baixar vira erro, e tocar de novo tenta outra vez', async () => {
  const { create } = fakePlayers();
  const playback = createAudioPlayback(create);
  await playback.toggle('a', async () => { throw new Error('rede'); });
  assert.equal(playback.snapshot().status, 'error');
  await playback.toggle('a', load('a.m4a'));
  assert.equal(playback.snapshot().status, 'playing');
});
