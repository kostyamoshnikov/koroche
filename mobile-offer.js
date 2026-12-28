/* Mobile download strip. Fixed page links only. No network or tracking. */
(() => {
  'use strict';
  const bar = document.getElementById('mobile-offer');
  if (!bar || bar.dataset.started) return;
  bar.dataset.started = '1';
  const key = 'install-notice:' + bar.dataset.product + ':1';
  const ua = navigator.userAgent;
  const apple = /iPhone|iPod|iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua) && !apple;
  // A WebView or an external app link alone does not identify our Android app.
  const product = bar.dataset.product;
  const packageName = {
    Koroche: 'ru.korochedance.web'
  }[product];
  const source = /^android-app:\/\/([^/?#]+)(?:[/?#]|$)/i.exec(document.referrer);
  const ownApp = !!source && source[1] === packageName;
  const installed = () => navigator.standalone === true ||
    matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches ||
    matchMedia('(display-mode: fullscreen)').matches ||
    ownApp;
  let muted = false;
  try { muted = Number(localStorage.getItem(key)) > Date.now(); } catch {}
  const select = s => bar.querySelector(s);
  const apk = select('.mo-get'), ios = select('.mo-ios'), close = select('.mo-close');
  const crew = product === 'CREW';
  const langSwitch = select('.mo-lang');
  let override = '';
  if (crew) {
    const pref = new URLSearchParams(location.search).get('lang');
    override = (pref === 'en' || pref === 'ru') ? pref : (/^en/i.test(navigator.language) ? 'en' : 'ru');
    langSwitch.onclick = () => { override = override === 'en' ? 'ru' : 'en'; refresh(); };
  }
  function refresh() {
    if (installed() || (muted && !bar.hasAttribute('data-install-page'))) { bar.hidden = true; return; }
    const en = /^en/i.test(override || document.documentElement.lang);
    const t = (a,b) => en ? b : a;
    bar.lang = t('ru','en');
    bar.dataset.device = apple ? 'ios' : (android ? 'android' : 'both');
    bar.setAttribute('aria-label', t('Установка приложения','Install the app'));
    select('.mo-name').textContent = bar.dataset[bar.lang];
    select('.mo-sub').textContent = apple ? t('На экран «Домой»','Add to Home Screen') :
      (android ? t('Для Android 7 и новее','For Android 7 and later') : t('Приложение для телефона','Mobile app'));
    apk.hidden = apple;
    ios.hidden = android;
    ios.href = ios.dataset[bar.lang];
    select('.mo-label').textContent = t('Скачать APK','Download APK');
    ios.textContent = apple ? t('Как добавить','How to add') : t('Для iPhone','For iPhone');
    close.setAttribute('aria-label',t('Закрыть предложение об установке','Dismiss app suggestion'));
    if (langSwitch) {
      langSwitch.textContent = t('EN','RU');
      langSwitch.setAttribute('aria-label', t('Show installation options in English','Варианты установки на русском'));
    }
    bar.hidden = !navigator.onLine;
  }
  close.addEventListener('click', () => {
    muted = true;
    bar.hidden = true;
    try { localStorage.setItem(key, String(Date.now() + 30 * 86400000)); } catch {}
    if (bar.hasAttribute('data-install-page')) bar.removeAttribute('data-install-page');
  });
  new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  window.addEventListener('appinstalled', () => { muted = true; bar.hidden = true; bar.removeAttribute('data-install-page'); });
  window.addEventListener('offline', refresh);
  window.addEventListener('online', refresh);
  window.addEventListener('storage',e=>{if(e.key===key){muted=Number(e.newValue)>Date.now();refresh();}});
  refresh();
})();
