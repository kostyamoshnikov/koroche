(() => {
  const button = document.getElementById('install-btn');
  const tabs = [...document.querySelectorAll('[data-platform]')];
  const instructions = document.querySelector('.instructions');
  const installed = document.getElementById('already-installed');
  const en = document.documentElement.lang === 'en';
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let promptEvent;

  function switchPlatform(platform) {
    for (const tab of tabs) {
      const selected = tab.dataset.platform === platform;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-pressed', selected);
      document.getElementById(tab.getAttribute('aria-controls')).classList.toggle('active', selected);
    }
  }

  function showInstalled() {
    button.classList.add('hidden');
    document.getElementById('install-hint').hidden = true;
    installed.classList.add('show');
  }

  function showInstructions() {
    switchPlatform(apple ? 'ios' : 'android');
    instructions.tabIndex = -1;
    instructions.focus({ preventScroll: true });
    instructions.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  function label(hasPrompt) {
    const text = hasPrompt ? (en ? 'Install' : 'Установить') : (en ? 'How to install' : 'Как установить');
    const last = button.lastChild;
    if (last?.nodeType === Node.TEXT_NODE) last.nodeValue = ' ' + text;
  }

  instructions.classList.add('tabs-ready');
  instructions.querySelector('.tabs').hidden = false;
  switchPlatform(apple ? 'ios' : 'android');
  tabs.forEach(tab => tab.addEventListener('click', () => switchPlatform(tab.dataset.platform)));
  label(false);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    label(true);
  });
  window.addEventListener('appinstalled', showInstalled);
  button.addEventListener('click', async event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (button.getAttribute('aria-disabled') === 'true') return;
    const prompt = promptEvent;
    if (!prompt) { showInstructions(); return; }
    promptEvent = null;
    button.setAttribute('aria-disabled', 'true');
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === 'accepted') showInstalled();
    } catch {
      showInstructions();
    } finally {
      button.removeAttribute('aria-disabled');
      label(false);
    }
  });
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) showInstalled();
})();
