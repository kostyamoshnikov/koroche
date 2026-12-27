// Reveal on scroll
// koroche-v43: без IntersectionObserver (старые браузеры) раньше падал
// весь main.js — меню, cookies, формы — а блоки .reveal так и оставались
// прозрачными. Теперь блоки просто показываются сразу. Если main.js не
// загрузился вовсе, их через 1,5 с показывает CSS (.reveal, анимация
// reveal-failsafe в style.css).
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
  }, { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('on'));
}

// Fallback
setTimeout(() => {
  document.querySelectorAll('.reveal:not(.on)').forEach(el => el.classList.add('on'));
}, 900);

// Pause marquee animation off-screen (saves battery/CPU while scrolled away)
const marqueeEls = document.querySelectorAll('.marquee-track');
if (marqueeEls.length && 'IntersectionObserver' in window) {
  const marqueeIO = new IntersectionObserver(es => {
    es.forEach(e => e.target.classList.toggle('paused', !e.isIntersecting));
  }, { threshold: 0 });
  marqueeEls.forEach(el => marqueeIO.observe(el));
}

// Мобильное меню: кнопка закрытия остаётся в шапке, фон исключён из Tab.
let menuScrollY = 0;
let menuBackground = [];
const menuButton = document.querySelector('.burger');
const mobileMenu = document.getElementById('mMenu');

function toggleMenu(open = !mobileMenu?.classList.contains('open'), restoreFocus = true){
  if (!menuButton || !mobileMenu || open === mobileMenu.classList.contains('open')) return;
  mobileMenu.classList.toggle('open', open);
  menuButton.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', open);
  menuButton.setAttribute('aria-label', open
    ? (KOROCHE_isEn() ? 'Close menu' : 'Закрыть меню')
    : (KOROCHE_isEn() ? 'Menu' : 'Меню'));
  if (open) menuScrollY = window.scrollY;
  document.body.classList.toggle('menu-open', open);

  if (open) {
    document.body.style.top = `-${menuScrollY}px`;
    const header = menuButton.closest('nav');
    mobileMenu.style.top = header.getBoundingClientRect().height + 'px';
    menuBackground = [...document.body.children, ...header.querySelector('.nav-in').children]
      .filter(el => el !== header && el !== mobileMenu && el !== menuButton &&
        !el.inert && !['SCRIPT', 'STYLE'].includes(el.tagName));
    menuBackground.forEach(el => { el.inert = true; });
    mobileMenu.querySelector('a')?.focus({ preventScroll: true });
  } else {
    menuBackground.forEach(el => { el.inert = false; });
    menuBackground = [];
    document.body.style.top = '';
    window.scrollTo({ top: menuScrollY, behavior: 'instant' });
    if (restoreFocus) menuButton.focus({ preventScroll: true });
  }
  queueFixedWidgets();
}

if (menuButton && mobileMenu) {
  const narrow = matchMedia('(max-width: 1120px)');
  narrow.addEventListener?.('change', event => { if (!event.matches) toggleMenu(false, false); });
  window.addEventListener('resize', () => {
    if (mobileMenu.classList.contains('open')) mobileMenu.style.top = menuButton.closest('nav').offsetHeight + 'px';
  });
  document.addEventListener('keydown', event => {
    if (!mobileMenu.classList.contains('open')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      toggleMenu(false);
    }
    if (event.key !== 'Tab') return;
    const links = [...mobileMenu.querySelectorAll('a[href]')];
    const first = links[0];
    const last = links.at(-1);
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      menuButton.focus();
    } else if (event.shiftKey && document.activeElement === menuButton) {
      event.preventDefault();
      last?.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      menuButton.focus();
    }
  });
  mobileMenu.addEventListener('click', event => {
    if (event.target.closest('a[href]')) toggleMenu(false);
  });
}

// localStorage может бросать исключение (приватный режим части браузеров,
// запрет сайтовых данных) — без обёртки падал бы весь main.js: меню,
// появление блоков, баннер (koroche-v38, AELITA pack-v460).
function safeGet(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
function safeSet(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }

// Счётчики — только после согласия на cookies (koroche-v38).
// До этой версии код Метрики стоял в <head> каждой страницы и
// запускался сразу, а баннер лишь прятался по «Принять». Теперь, как на
// сайте AELITA (pack-v460/v515): согласие уже есть — грузим сразу,
// нет — в момент нажатия «Принять», без перезагрузки, чтобы первый
// просмотр не терялся. Цели в analytics-events.js проверяют window.ym
// и без согласия молча ничего не делают.
var YM_ID = 110846274;
var VK_PIXEL_ID = 0; // заполнить после создания пикселя в ads.vk.com
var trackersLoaded = false;
function loadTrackers(){
  if (trackersLoaded) return;
  trackersLoaded = true;
  (function(m,e,t,r,i,k,a){
    m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
    m[i].l=1*new Date();
    for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
    k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
  })(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=' + YM_ID, 'ym');
  ym(YM_ID, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});
  // koroche-v44: параметр визита — открыт ли сайт как установленное
  // приложение (PWA, /app/). Иначе не узнать, пользуется ли им кто-то.
  try { if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ym(YM_ID, 'params', { app: 'standalone' }); } catch (e) {}
  if (VK_PIXEL_ID) {
    var _tmr = window._tmr = window._tmr || [];
    _tmr.push({id: VK_PIXEL_ID, type: "pageView", start: (new Date()).getTime()});
    var ts = document.createElement("script"); ts.async = true; ts.id = "topmailru-code";
    ts.src = "https://top-fwz1.mail.ru/js/code.js";
    document.head.appendChild(ts);
    window.KOROCHE_VK_PIXEL_ID = VK_PIXEL_ID;
  }
  if (window.KOROCHE_initOwnStats) window.KOROCHE_initOwnStats();
}

// Решение о статистике можно поменять на странице политики cookies.
let cookieChoice = safeGet('cookies_accepted') === '1' ? 'accept' : safeGet('koroche_cookie_choice');
const cookieBanner = document.getElementById('cookie-banner');
const cookieSettings = document.getElementById('cookie-settings');
const cookieStatus = document.getElementById('cookie-status');
if (cookieBanner) cookieBanner.hidden = !!cookieChoice;
if (cookieChoice === 'accept') loadTrackers();
if (cookieSettings) {
  cookieSettings.hidden = false;
  cookieSettings.addEventListener('click', () => {
    cookieBanner.hidden = false;
    cookieBanner.querySelector('button')?.focus({ preventScroll: true });
    queueFixedWidgets();
  });
}

function setCookieChoice(choice){
  const accepted = cookieChoice === 'accept';
  const restoreFocus = cookieBanner?.contains(document.activeElement);
  cookieChoice = choice;
  safeSet('cookies_accepted', choice === 'accept' ? '1' : '');
  safeSet('koroche_cookie_choice', choice);
  if (cookieBanner) cookieBanner.hidden = true;
  window['disableYaCounter' + YM_ID] = choice !== 'accept';
  if (choice === 'accept') loadTrackers();
  if (cookieStatus) cookieStatus.textContent = choice === 'accept'
    ? (KOROCHE_isEn() ? 'Analytics enabled.' : 'Счётчики включены.')
    : (KOROCHE_isEn() ? 'Analytics disabled.' : 'Счётчики выключены.');
  if (restoreFocus) {
    if (cookieSettings) cookieSettings.focus({ preventScroll: true });
    else document.querySelector('.skip-link')?.focus({ preventScroll: true });
  }
  if (backTop || tgWidget || ctaBar) queueFixedWidgets();
  if (accepted && choice !== 'accept' && safeGet('koroche_cookie_choice') === choice) location.reload();
}

function acceptCookies(){ setCookieChoice('accept'); }
function declineCookies(){ setCookieChoice('decline'); }

// Плавающие действия пропускают ссылки, поля и кнопки под ними.
const backTop = document.getElementById('back-to-top');
const tgWidget = document.getElementById('tg-widget');
const ctaBar = document.getElementById('mob-cta');
const footer = document.querySelector('footer');
const stickyMobile = matchMedia('(max-width: 760px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const interactiveSelector = 'main a[href], main button, main input, main select, main textarea, main video[controls], main iframe, main summary, footer a';
let interactive = Array.from(document.querySelectorAll(interactiveSelector));
function keepVisibleForFocus(event) {
  const control = event.target;
  if (!cookieBanner || cookieBanner.hidden || cookieBanner.contains(control) || !control.closest('main, footer')) return;
  const field = control.getBoundingClientRect();
  const banner = cookieBanner.getBoundingClientRect();
  if (field.bottom > banner.top && field.top < banner.bottom &&
      field.left < banner.right && field.right > banner.left) {
    window.scrollBy({ top: field.bottom - banner.top + 12, behavior: 'instant' });
  }
}
document.addEventListener('focusin', keepVisibleForFocus);
const ctaBlocks = [...document.querySelectorAll('.hero, .piece-hero, #subscribe')];
let lastWidgetY = window.scrollY, upwards = 0, widgetTimer, widgetFrame = 0;

function isVisibleOnScreen(el){
  if (!el || !el.getClientRects().length || getComputedStyle(el).visibility !== 'visible') return false;
  const box = el.getBoundingClientRect();
  return box.top < window.innerHeight && box.bottom > 0;
}

function overlapsControl(box){
  if (!box.width || !box.height) return false;
  return interactive.some(el => {
    const target = el.getBoundingClientRect();
    if (!target.height || target.top >= box.bottom || target.bottom <= box.top ||
        target.left >= box.right || target.right <= box.left || getComputedStyle(el).visibility !== 'visible') return false;
    const width = Math.min(target.right, box.right) - Math.max(target.left, box.left);
    const height = Math.min(target.bottom, box.bottom) - Math.max(target.top, box.top);
    return width * height >= Math.min(target.width * target.height, box.width * box.height) * .12;
  });
}

function updateFixedWidgets(){
  if (!backTop && !tgWidget && !ctaBar) return;
  const viewHeight = window.innerHeight;
  const scroll = window.scrollY;
  const mobile = stickyMobile.matches;
  const footerVisible = isVisibleOnScreen(footer);
  const obstructed = (cookieBanner && !cookieBanner.hidden) || mobileMenu?.classList.contains('open');
  if (ctaBar) {
    const focused = ctaBar.contains(document.activeElement);
    const show = mobile && !obstructed && !footerVisible && !ctaBlocks.some(isVisibleOnScreen);
    ctaBar.classList.toggle('hidden', !(show || focused && !obstructed));
    if (!ctaBar.classList.contains('hidden') && !focused) {
      const rect = ctaBar.getBoundingClientRect();
      const candidate = { left: rect.left, right: rect.right, width: rect.width, height: rect.height,
        top: viewHeight - rect.height, bottom: viewHeight };
      if (overlapsControl(candidate)) ctaBar.classList.add('hidden');
    }
  }
  const ctaHeight = ctaBar && !ctaBar.classList.contains('hidden') ? ctaBar.offsetHeight : 0;
  const longPage = document.documentElement.scrollHeight >= viewHeight * 4;
  const footerRect = footer?.getBoundingClientRect();
  for (const [widget, allowed] of [
    [backTop, longPage && scroll > viewHeight * 2 && (!mobile || upwards >= 80)],
    [tgWidget, mobile ? footerVisible : scroll > viewHeight],
  ]) {
    if (!widget) continue;
    const focus = widget.contains(document.activeElement);
    const anchor = widget.querySelector('a') || widget;
    const bottom = Math.max(16 + ctaHeight, mobile && footerVisible ? viewHeight - footerRect.top + 12 : 20);
    const rect = anchor.getBoundingClientRect();
    const next = { left: rect.left, right: rect.right, width: rect.width, height: rect.height,
      top: viewHeight - bottom - rect.height, bottom: viewHeight - bottom };
    const show = !obstructed && (focus || (allowed && next.top > 80 && !overlapsControl(next)));
    widget.style.bottom = bottom + 'px';
    widget.classList.toggle('visible', show);
  }
}

function queueFixedWidgets(){
  if (widgetFrame) return;
  widgetFrame = requestAnimationFrame(() => {
    widgetFrame = 0;
    updateFixedWidgets();
  });
}
if (backTop || tgWidget || ctaBar) {
  window.addEventListener('scroll', () => {
    const current = window.scrollY;
    const delta = current - lastWidgetY;
    lastWidgetY = current;
    if (delta < 0) upwards -= delta;
    else if (delta > 0) upwards = 0;
    clearTimeout(widgetTimer);
    widgetTimer = setTimeout(() => { upwards = 0; queueFixedWidgets(); }, 2500);
    queueFixedWidgets();
  }, { passive: true });
  window.addEventListener('resize', queueFixedWidgets);
  window.addEventListener('load', queueFixedWidgets);
  document.addEventListener('load', queueFixedWidgets, true);
  document.addEventListener('focusin', queueFixedWidgets);
  window.addEventListener('pageshow', queueFixedWidgets);
  if ('ResizeObserver' in window) new ResizeObserver(queueFixedWidgets).observe(document.body);
  if ('MutationObserver' in window) {
    const main = document.getElementById('main');
    if (main) new MutationObserver(() => {
      interactive = Array.from(document.querySelectorAll(interactiveSelector));
      queueFixedWidgets();
    }).observe(main, { childList: true, subtree: true });
  }
  updateFixedWidgets();
}
backTop?.addEventListener('click', () => {
  const main = document.getElementById('main');
  if (main) {
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  }
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
});

// Звук тизера включается только по нажатию, надпись следует языку страницы.
function toggleTeaserSound(button) {
  const video = document.getElementById('hero-video');
  if (!video || video.error) return;
  const on = video.muted;
  video.muted = !on;
  button.classList.toggle('on', on);
  button.setAttribute('aria-pressed', on);
  const label = button.querySelector('span');
  if (label) label.textContent = on ? (KOROCHE_isEn() ? 'Mute' : 'Без звука') :
    (KOROCHE_isEn() ? 'Sound' : 'Звук');
  if (on && video.paused) video.play().catch(() => {
    if (!video.muted) toggleTeaserSound(button);
    button.hidden = true;
  });
}

const teaser = document.getElementById('hero-video');
const teaserSound = document.getElementById('teaser-sound-btn');
if (teaser && teaserSound) {
  const showTeaser = () => {
    if (reducedMotion.matches || teaser.error) {
      teaser.pause();
      teaserSound.hidden = true;
    } else {
      teaserSound.hidden = false;
      teaser.play().catch(() => { if (teaser.error) teaserSound.hidden = true; });
    }
  };
  teaser.addEventListener('error', showTeaser);
  teaser.querySelector('source')?.addEventListener('error', () => { teaserSound.hidden = true; });
  reducedMotion.addEventListener?.('change', showTeaser);
  showTeaser();
}

// Отслеживание конверсионных действий вынесено в assets/analytics-events.js —
// подключается отдельным тегом на каждой странице, правки применяются сразу
// везде без необходимости редактировать main.js.

// Service Worker — офлайн-доступ и кэширование основных страниц (PWA)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// ── Заявки с форм сайта (koroche-v41, порт AELITA pack-v469/v526/v535) ──
// Раньше /tickets/ держал инлайн-копию sendTelegram/sendFormspree: ошибки
// глотались, и «Готово» показывалось, даже если заявка не ушла никуда.
// Теперь успех — только если ХОТЯ БЫ ОДИН канал ответил 2xx; иначе
// сообщение у формы, поля не очищаются. Тексты — парой RU/EN: строки
// внутри JS сборщик EN не переводит, язык берётся из <html lang>.
var CRM_INTAKE_URL = '';
var KOROCHE_LEAD = {
  tg: 'https://withered-glade-64b6.kostyamoshnikov.workers.dev',
  formspree: 'https://formspree.io/f/meeyowpw',
};
function korocheEscHtml(s) {
  return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; });
}
window.KOROCHE_sendLead = async function (formName, fields) {
  var keys = Object.keys(fields || {});
  var lines = ['[KOROCHE] ' + korocheEscHtml(formName), ''];
  keys.forEach(function (k) {
    var v = String(fields[k] || '').trim();
    if (v) lines.push('<b>' + korocheEscHtml(k) + ':</b> ' + korocheEscHtml(v));
  });
  lines.push('', new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' }));
  var fd = new FormData();
  fd.append('_subject', '[KOROCHE] ' + formName);
  keys.forEach(function (k) { fd.append(k, String(fields[k] || '').trim()); });
  var intake = CRM_INTAKE_URL && formName === 'Билеты — подписка на новые даты';
  var r = await Promise.allSettled([
    fetch(KOROCHE_LEAD.tg, { method: 'POST', signal: AbortSignal.timeout(16000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: lines.join('\n') }) }),
    fetch(KOROCHE_LEAD.formspree, { method: 'POST', signal: AbortSignal.timeout(16000), body: fd, headers: { 'Accept': 'application/json' } }),
    ...(intake ? [fetch(CRM_INTAKE_URL, {
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store',
      signal:AbortSignal.timeout(16000),
      body:JSON.stringify({action:'crmIntake',name:fields['Имя'],phone:fields['Телефон'],email:fields.Email,lang:fields['Язык страницы'],consent:true})
    }).then(async response=>response.ok && (await response.json()).ok===true)] : [])
  ]);
  var crmOk = !!(intake && r[2]?.status==='fulfilled' && r[2].value===true);
  if (intake && !crmOk) console.warn('CRM не подтвердила приём заявки');
  var tgOk = r[0].status === 'fulfilled' && !!r[0].value && r[0].value.ok;
  var fsOk = r[1].status === 'fulfilled' && !!r[1].value && r[1].value.ok;
  if (!tgOk || !fsOk) console.warn('Заявка ушла не во все каналы', { form: formName, telegram: tgOk, formspree: fsOk });
  return tgOk || fsOk || crmOk;
};
var KOROCHE_LEAD_FAIL = {
  ru: 'Не получилось отправить — похоже, связь прервалась. Попробуйте ещё раз или напишите нам: aelita.production@yandex.ru',
  en: "Couldn't send — the connection seems to have dropped. Try again or write to us: aelita.production@yandex.ru",
};
window.KOROCHE_isEn = function () { return (document.documentElement.lang || '').indexOf('en') === 0; };
// Сообщение у формы вместо alert(): встаёт прямо перед anchorEl.
window.KOROCHE_formMessage = function (anchorEl, ru, en, kind) {
  if (!anchorEl || !anchorEl.parentNode) return;
  var text = window.KOROCHE_isEn() ? (en || ru) : ru;
  var id = (anchorEl.id || 'form') + '__msg';
  var p = document.getElementById(id);
  if (!p) {
    p = document.createElement('p');
    p.id = id;
    p.setAttribute('role', 'alert');
    anchorEl.parentNode.insertBefore(p, anchorEl);
  }
  p.className = 'form-msg form-msg-' + (kind || 'error');
  p.textContent = text || '';
  p.hidden = !text;
  return p;
};
// Номер считается введённым, если в нём не меньше 10 цифр.
window.KOROCHE_phoneOk = function (v) { return /^\+?[\d(). -]+$/.test(v) && /^\d{10,15}$/.test(v.replace(/\D/g, '')); };

// Подписка на новые даты (/tickets/, /en/tickets/): имя, телефон и
// согласие обязательны, почта — по желанию.
function clearSubscribeError(field) {
  field.removeAttribute('aria-invalid');
  var description = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== 'subOk__msg');
  if (description.length) field.setAttribute('aria-describedby', description.join(' '));
  else field.removeAttribute('aria-describedby');
}
window.KOROCHE_subscribe = async function () {
  var $ = function (id) { return document.getElementById(id); };
  var ok = $('subOk');
  if (!ok) return false;
  var btn = $('subBtn');
  if (btn?.disabled) return false;
  var fields = [$('subName'), $('subPhone'), $('subEmail'), $('subConsent'), btn].filter(Boolean);
  fields.forEach(clearSubscribeError);
  var name = $('subName').value.trim();
  var phone = $('subPhone').value.trim();
  var email = $('subEmail') ? $('subEmail').value.trim() : '';
  ok.style.display = 'none';
  var err = function (ru, en, field) {
    var note = window.KOROCHE_formMessage(ok, ru, en);
    if (field && note) {
      var description = field.getAttribute('aria-describedby');
      field.setAttribute('aria-describedby', description ? description + ' ' + note.id : note.id);
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
    return false;
  };
  var hp = $('subWebsite');
  if (hp && hp.value) {
    window.KOROCHE_formMessage(ok, '', '');
    ok.style.display = 'block';
    return false;
  }
  if (!name) return err('Укажите имя.', 'Please enter your name.', $('subName'));
  if (!window.KOROCHE_phoneOk(phone)) return err('Укажите телефон.', 'Please enter your phone number.', $('subPhone'));
  if (email && ($('subEmail').validity?.typeMismatch || !/^[^\s@]+@[^\s@]+$/.test(email))) {
    return err('Проверьте адрес почты.', 'Please check your email address.', $('subEmail'));
  }
  if (!$('subConsent').checked) return err('Отметьте согласие на обработку персональных данных.', 'Please tick the personal data consent box.', $('subConsent'));
  var originalLabel = btn?.textContent;
  fields.forEach(function (field) { field.disabled = true; });
  if (btn) btn.textContent = window.KOROCHE_isEn() ? 'Sending…' : 'Отправляем…';
  window.KOROCHE_formMessage(ok, '', '');
  var sent = false;
  try {
    sent = await window.KOROCHE_sendLead('Билеты — подписка на новые даты', {
      'Имя': name, 'Телефон': phone, 'Email': email, 'Язык страницы': window.KOROCHE_isEn() ? 'EN' : 'RU'
    });
  } catch (e) {
    // Содержимое формы остаётся для повторной попытки.
  } finally {
    fields.forEach(function (field) { field.disabled = false; });
    if (btn) btn.textContent = originalLabel;
  }
  if (window.KOROCHE_track) window.KOROCHE_track(sent ? 'lead_subscribe_sent' : 'lead_subscribe_failed', { page: location.pathname });
  if (!sent) return err(KOROCHE_LEAD_FAIL.ru, KOROCHE_LEAD_FAIL.en);
  window.KOROCHE_formMessage(ok, '', '');
  ok.style.display = 'block';
  ok.focus?.();
  $('subName').value = ''; $('subPhone').value = '';
  if ($('subEmail')) $('subEmail').value = '';
  $('subConsent').checked = false;
  return true;
};
const subscribeForm = document.getElementById('notifySite');
if (subscribeForm) {
  subscribeForm.hidden = false;
  document.getElementById('subBtn').disabled = false;
  subscribeForm.addEventListener('input', function (event) {
    var field = event.target;
    if (field.getAttribute('aria-invalid') !== 'true') return;
    clearSubscribeError(field);
    window.KOROCHE_formMessage(document.getElementById('subOk'), '', '');
  });
  const tabs = document.getElementById('notifyTabs');
  if (tabs) tabs.hidden = false;
}
subscribeForm?.addEventListener('submit', event => {
  event.preventDefault();
  window.KOROCHE_subscribe();
});

// Поля телефона сразу заполнены «+7 » (AELITA pack-v526). Префикс можно
// стереть и ввести зарубежный номер. Пока в поле только префикс, value
// отдаёт пустую строку — проверки форм видят «не заполнено»; запись ''
// (сброс после отправки) возвращает префикс.
// koroche-pack-v44 — адаптировано из Site/assets/phone-prefix.js AELITA
// pack-v541: кто по привычке набирал номер целиком поверх готового «+7 »
// («+79001112233», «8 900…», вставка «+7 (900) 111-22-33»), получал
// «+7 +79001112233» / «+7 89001112233» — проверка «≥ 10 цифр» такой номер
// пропускала, и команде он приходил искажённым. Теперь лишний «+» и лишняя
// 7/8 перед 10 цифрами убираются; номер без «+7 » в начале (зарубежный) не
// трогается. Для нативной проверки required — setCustomValidity.
(function () {
  if (typeof HTMLInputElement === 'undefined') return;
  var PREFIX = '+7 ';
  var desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  function raw(el) { return desc.get.call(el); }
  function syncValidity(el) {
    if (!el.setCustomValidity) return;
    var bare = raw(el) === PREFIX || raw(el) === PREFIX.trim();
    el.setCustomValidity(bare && el.required ? (en ? 'Enter your phone number' : 'Введите номер телефона') : '');
  }
  function enhance(el) {
    if (el.__korochePhone) return;
    el.__korochePhone = true;
    Object.defineProperty(el, 'value', {
      configurable: true,
      get: function () { var v = raw(this); return (v === PREFIX || v === PREFIX.trim()) ? '' : v; },
      set: function (v) { desc.set.call(this, (v === '' || v == null) ? PREFIX : v); syncValidity(this); },
    });
    if (/^\s*\+?7?\s*$/.test(raw(el))) desc.set.call(el, PREFIX);
    syncValidity(el);
    el.addEventListener('input', function () {
      var v = raw(el);
      if (/^\+7\d{10}$/.test(v)) {
        desc.set.call(el, PREFIX + v.slice(2));
      } else if (v.indexOf(PREFIX) === 0) {
        var rest = v.slice(PREFIX.length);
        var digits = rest.replace(/\D/g, '');
        var fixed = null;
        if (rest.trim().startsWith('+')) {
          var international = rest.trim();
          if (digits.length === 11 && digits.startsWith('7')) fixed = digits.slice(1);
          else {
            desc.set.call(el, international);
            syncValidity(el);
            return;
          }
        } else if (rest.indexOf('+') !== -1) fixed = rest.replace(/\+/g, '');
        else if (digits.length === 11 && /^[78]/.test(digits)) fixed = digits.slice(1);
        if (fixed !== null) {
          desc.set.call(el, PREFIX + fixed);
          try { el.setSelectionRange(raw(el).length, raw(el).length); } catch (e) {}
        }
      }
      syncValidity(el);
    });
    el.addEventListener('focus', function () {
      var v = raw(el);
      if (v === PREFIX) setTimeout(function () { try { el.setSelectionRange(v.length, v.length); } catch (e) {} }, 0);
    });
  }
  document.querySelectorAll('input[type="tel"]').forEach(enhance);
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (el && el.tagName === 'INPUT' && el.type === 'tel') enhance(el);
  });
})();


// The public feed contains only the published field values for this page.
;(async()=>{
 const page=location.pathname.replace(/\/index\.html$/,'').replace(/^\/|\/$/g,'');
 const {hash,edits}=await fetch('https://koroche-admin.kostyamoshnikov.workers.dev/?published='+encodeURIComponent(page),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.json());
 if(!hash||!edits?.length)return;
 const source=await fetch(location.pathname,{cache:'no-cache',credentials:'omit'}).then(r=>r.text());
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source));
 if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==hash)return;
 let marked=source;
 const mark='releasefield'+crypto.randomUUID().replaceAll('-','');
 const values=new Map();
 for(const {start,length,value} of edits.sort((a,b)=>b.start-a.start)){
  if(!Number.isInteger(start)||!Number.isInteger(length)||typeof value!=='string')return;
  const key=mark+start;values.set(key,value);
  marked=marked.slice(0,start)+key+marked.slice(start+length);
 }
 const parse=html=>new DOMParser().parseFromString(html.replace(/<head\b[^>]*>/i,'$&<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;">'),'text/html');
 const original=parse(source),proof=parse(marked);
 const updates=[];
 for(const sel of ['head title','head meta','main img','main a','main h1','main h2','main h3','main h4','main p','main li','main figcaption']){
  const before=original.querySelectorAll(sel),live=document.querySelectorAll(sel);
  proof.querySelectorAll(sel).forEach((el,i)=>{
   const attrs=el.tagName==='IMG'?['src','alt']:el.tagName==='A'?['href','text']:el.tagName==='META'?['content']:['text'];
   for(const attr of attrs){
    if(attr==='text'&&el.children.length)continue;
    const get=n=>attr==='text'?n.textContent:n.getAttribute(attr);
    const key=get(el);if(!values.has(key))continue;
    let dest=live[i];const old=get(before[i]);
    if(!dest||get(dest)!==old||live.length!==before.length){
     const matches=[...live].filter(n=>get(n)===old);
     if(matches.length!==1)continue;
     dest=matches[0];
    }
    const value=values.get(key);
    if(attr==='text'&&dest.children.length)continue;
    if(attr==='content'&&(dest.hasAttribute('http-equiv')||!['description','og:title','og:image','og:description','twitter:title','twitter:description','twitter:image'].includes(dest.name||dest.getAttribute('property'))))continue;
    if(attr==='href'||attr==='src'){
     const url=new URL(value,location.href);
     if(!['https:',...(attr==='href'?['mailto:','tel:']:[])].includes(url.protocol)||url.username||url.password)continue;
    }
    updates.push(()=>{if(attr==='text')dest.textContent=value;else dest.setAttribute(attr,value)});
   }
  });
 }
 if(updates.length===values.size){updates.forEach(fn=>fn());document.documentElement.dataset.edition='live'}
})().catch(()=>{});
