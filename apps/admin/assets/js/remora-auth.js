/*
 * Remora admin: penjaga login + penyisip token ke semua request admin API.
 * Dimuat paling awal di setiap halaman admin (kecuali login.html).
 */
(function () {
  var API_ADMIN_PREFIX = 'https://webapi.remora.co.id/adminweb/';
  var LOGIN_PAGE = '/login.html';
  var TOKEN_KEY = 'remora_admin_token';

  // Escape teks sebelum dimasukkan ke HTML (mencegah XSS dari data form publik).
  window.esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"'`]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c];
    });
  };

  function token() { return localStorage.getItem(TOKEN_KEY); }

  function logout() {
    ['remora_admin_token', 'idaccount', 'name', 'position', 'level', 'created_at']
      .forEach(function (k) { localStorage.removeItem(k); });
    window.location.replace(LOGIN_PAGE);
  }
  window.remoraLogout = logout;

  // Belum login: langsung ke halaman login.
  if (!token()) { logout(); return; }

  function isAdminApi(url) {
    return typeof url === 'string' && url.indexOf(API_ADMIN_PREFIX) === 0 && url.indexOf('/adminweb/akun/login') === -1;
  }

  // fetch(): tambah header Authorization, dan logout kalau token ditolak.
  var origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url);
    if (!isAdminApi(url)) return origFetch(input, init);
    init = init || {};
    var headers = new Headers(init.headers || (typeof input !== 'string' && input.headers) || {});
    headers.set('Authorization', 'Bearer ' + token());
    init.headers = headers;
    return origFetch(input, init).then(function (res) {
      if (res.status === 401) logout();
      return res;
    });
  };

  // XMLHttpRequest (dipakai upload galeri).
  var origOpen = XMLHttpRequest.prototype.open;
  var origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this._remoraAdmin = isAdminApi(url);
    return origOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    if (this._remoraAdmin) {
      this.setRequestHeader('Authorization', 'Bearer ' + token());
      this.addEventListener('load', function () { if (this.status === 401) logout(); });
    }
    return origSend.apply(this, arguments);
  };

  // Semua tombol/link "Logout" di template.
  document.addEventListener('click', function (e) {
    var el = e.target.closest('a, button');
    if (el && /\bLogout\b/.test(el.textContent || '')) { e.preventDefault(); logout(); }
  });
})();
