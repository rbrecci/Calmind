import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { modalityLabel } from './load-catalog.ts';

describe('modalityLabel', () => {
  test('traduz os três valores do contrato', () => {
    assert.equal(modalityLabel('online'), 'Online');
    assert.equal(modalityLabel('presencial'), 'Presencial');
    assert.equal(modalityLabel('ambos'), 'Online e presencial');
  });

  test('perfil sem modalidade informada não inventa texto', () => {
    assert.equal(modalityLabel(null), null);
  });
});
