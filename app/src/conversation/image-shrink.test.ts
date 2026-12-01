import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../api/types.ts';
import { MAX_ATTACHMENT_BYTES } from './attachment.ts';
import { resizeFor, shrinkImage } from './image-shrink.ts';

test('reduz pelo lado maior e nunca aumenta', () => {
  assert.deepEqual(resizeFor({ width: 4000, height: 3000 }, 1600), { width: 1600 });
  assert.deepEqual(resizeFor({ width: 3000, height: 4000 }, 1600), { height: 1600 });
  assert.equal(resizeFor({ width: 800, height: 600 }, 1600), null);
});

test('para na primeira tentativa que cabe e descarta as que não couberam', async () => {
  const calls: unknown[] = [];
  const discarded: number[] = [];
  const sizes = [3_000_000, 1_500_000, 900_000, 100];
  const result = await shrinkImage({ width: 4000, height: 3000 },
    async (resize, quality) => { calls.push([resize, quality]); return { size: sizes[calls.length - 1] }; },
    (image) => { discarded.push(image.size); });
  assert.equal(result.size, 900_000);
  assert.deepEqual(discarded, [3_000_000, 1_500_000]);
  assert.deepEqual(calls, [[{ width: 1600 }, 0.7], [{ width: 1280 }, 0.6], [{ width: 1024 }, 0.5]]);
});

test('se nada couber, recusa com mensagem clara', async () => {
  await assert.rejects(shrinkImage({ width: 4000, height: 3000 }, async () => ({ size: MAX_ATTACHMENT_BYTES + 1 })),
    (error: unknown) => error instanceof ApiError && /1 MB/.test(error.errors?.attachment?.[0] ?? ''));
});
