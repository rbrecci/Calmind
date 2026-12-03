(function () {
  var pressed = new Set();
  document.addEventListener('keydown', function (event) {
    var target = event.target;
    if (event.ctrlKey || event.altKey || event.metaKey || target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) {
      pressed.clear();
      return;
    }
    var key = event.key.toLowerCase();
    if (['/', 'c', 'a', 'l'].indexOf(key) === -1) return;
    pressed.add(key);
    if (pressed.has('/') && pressed.has('c') && pressed.has('a') && pressed.has('l')) {
      event.preventDefault();
      pressed.clear();
      window.location.assign('admin-login.html');
    }
  });
  document.addEventListener('keyup', function (event) {
    if (event.key === 'Control') pressed.clear();
    else pressed.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', function () { pressed.clear(); });
})();
