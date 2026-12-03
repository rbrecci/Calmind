(function () {
  function authenticate(email, password) {
    return email.trim().toLowerCase() === 'admin@calmind.example' && password === 'calmind123';
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { authenticate: authenticate };
  if (typeof document === 'undefined') return;
  var form = document.querySelector('#admin-login-form');
  if (form) form.addEventListener('submit', function (event) {
    event.preventDefault();
    var notice = document.querySelector('#admin-login-notice');
    if (!authenticate(form.elements.email.value, form.elements.password.value)) {
      notice.textContent = 'E-mail ou senha incorretos. Confira e tente novamente.';
      return;
    }
    sessionStorage.setItem('calmind-admin-demo', 'true');
    window.location.href = 'admin.html';
  });
  var logout = document.querySelector('#admin-logout');
  if (logout) logout.addEventListener('click', function () {
    sessionStorage.removeItem('calmind-admin-demo');
    window.location.href = 'admin-login.html';
  });
  if (document.body.hasAttribute('data-admin-demo') && sessionStorage.getItem('calmind-admin-demo') !== 'true') {
    window.location.replace('admin-login.html');
  }
})();
