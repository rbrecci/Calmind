const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('atalho exige barra e as três letras pressionadas, e ignora campos de texto', () => {
  const listeners = {};
  let destination = '';
  const document = { addEventListener: (type, fn) => { listeners[type] = fn; } };
  const window = { addEventListener: (type, fn) => { listeners[type] = fn; }, location: { assign: value => { destination = value; } } };
  vm.runInNewContext(fs.readFileSync(__dirname + '/admin-shortcut.js', 'utf8'), { document, window, Set });
  const press = (key, extra = {}) => listeners.keydown({ key, ctrlKey: false, target: { tagName: 'BODY' }, preventDefault() {}, ...extra });
  press('/'); press('c'); press('a'); assert.equal(destination, ''); press('l'); assert.equal(destination, 'admin-login.html');
  destination = ''; listeners.blur(); press('/'); press('c', { target: { tagName: 'INPUT' } }); press('a'); press('l'); assert.equal(destination, '');
  listeners.blur(); press('/'); press('c'); press('a'); listeners.keyup({ key: 'a' }); press('l'); assert.equal(destination, '');
  listeners.blur(); press('c'); press('a'); press('l'); assert.equal(destination, '');
});
