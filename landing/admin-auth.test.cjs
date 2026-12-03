const test = require('node:test');
const assert = require('node:assert/strict');
const { authenticate } = require('./admin-auth.js');
test('aceita somente as credenciais de demonstração', () => {
  assert.equal(authenticate('admin@calmind.example', 'calmind123'), true);
  assert.equal(authenticate('admin@calmind.example', 'errada'), false);
  assert.equal(authenticate('outra@calmind.example', 'calmind123'), false);
});
