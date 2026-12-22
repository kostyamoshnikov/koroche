// GitHub Pages uses /404.html even when the missing route is in /en/.
if (document.documentElement.lang === 'ru' && /^\/en(?:\/|$)/.test(location.pathname)) {
  document.documentElement.lang = 'en';
  document.title = 'Page not found — {koroche}';
  document.querySelector('h1').textContent = 'Page not found';
  document.getElementById('error-text').textContent = 'The page may have moved, or the address may be incorrect.';
  const language = document.getElementById('error-language');
  language.href = '/404.html';
  language.lang = language.hreflang = 'ru';
  language.textContent = 'Русский';
  for (const [id, path, label] of [
    ['error-home', '/en/', 'Home'],
    ['error-tickets', '/en/tickets/', 'Schedule'],
    ['error-shows', '/en/shows/', 'Performances'],
  ]) {
    const link = document.getElementById(id);
    link.href = path;
    link.textContent = label;
  }
  document.getElementById('error-logo').href = '/en/';
}
