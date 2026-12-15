/**
 * CareerConnect theme bootstrap.
 * Loaded synchronously in <head> so the saved theme is applied before first paint.
 * Default is light; switching to dark stores "dark" in localStorage under cc_theme.
 */
(function () {
  var STORAGE_KEY = 'cc_theme';
  function readTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  }
  function applyTheme(theme) {
    var value = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', value);
    if (document.body) {
      document.body.setAttribute('data-theme', value);
    }
  }
  applyTheme(readTheme());

  window.CCTheme = {
    STORAGE_KEY: STORAGE_KEY,
    get: function () {
      return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    },
    set: function (theme) {
      var value = theme === 'dark' ? 'dark' : 'light';
      applyTheme(value);
      try {
        localStorage.setItem(STORAGE_KEY, value);
      } catch (e) {}
      window.dispatchEvent(new CustomEvent('cc:themechange', { detail: { theme: value } }));
    },
    toggle: function () {
      var next = this.get() === 'dark' ? 'light' : 'dark';
      this.set(next);
      return next;
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(readTheme());
    try {
      window.dispatchEvent(new CustomEvent('cc:themechange', {
        detail: { theme: document.documentElement.getAttribute('data-theme') || 'light' }
      }));
    } catch (e) {}
  });

  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY) {
      applyTheme(readTheme());
      try {
        window.dispatchEvent(new CustomEvent('cc:themechange', {
          detail: { theme: document.documentElement.getAttribute('data-theme') || 'light' }
        }));
      } catch (err) {}
    }
  });
})();
