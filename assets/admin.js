'use strict';

// Только адрес проверенного сервера админки. Пароль и токены в исходниках не хранятся.
const ADMIN_API_URL = 'https://koroche-admin.kostyamoshnikov.workers.dev/';
const SESSION_KEY = 'koroche_admin_session';
// Сохраняем ключи v48, чтобы существующие черновики открылись после обновления.
const DRAFT_PREFIX = 'koroche_edit_v48:';
const LAST_PAGE = 'koroche_last_page_v48';
const LAST_DRAFT = 'koroche_last_draft_v48';
const START_SECTION = 'koroche_admin_start';
const PENDING = 'На модерации';
const storage = {
  get(key) { try { return sessionStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(key, value); return true; } catch { return false; } },
  remove(key) { try { sessionStorage.removeItem(key); } catch { /* Хранилище недоступно. */ } },
};
const $ = id => document.getElementById(id);
const views = ['overview', 'crm', 'reviews', 'site', 'reports'];
const uiText = s => window.korocheUI?.text(s) ?? s;
let previewOnly = true;
const errors = {
  rate_limit: 'Слишком много попыток. Повторите вход через 10 минут.',
  invalid_key: 'Проверьте логин и пароль.',
  forbidden: 'Недостаточно прав для этого действия.',
  admin_upgrade: 'Обновите Apps Script админки до v50. Порядок описан в _tools/admin/README.md.',
  invalid_session: 'Сессия закончилась. Войдите снова.',
  network: 'Сервис недоступен. Проверьте подключение и повторите попытку.',
  not_configured: 'Админка ещё не подключена. Настройка описана в _tools/admin/README.md.',
  unknown_action: 'Обновите развёртывание Apps Script по инструкции в паке.',
  review_changed: 'Статус уже изменился. Проверьте его в списке.',
  not_found: 'Отзыв больше не найден.',
  text_not_found: 'Фрагмент не найден. Скопируйте его из исходного HTML страницы.',
  text_not_unique: 'Фрагмент встречается несколько раз. Добавьте соседний текст.',
  metadata_not_found: 'Поле не найдено или встречается несколько раз.',
  page_not_found_on_github: 'Страница не найдена в ветке GitHub. Проверьте настройки выкладки.',
  page_excluded: 'Эта страница закрыта для редактирования.',
  page_changed: 'Страница изменилась. Нажмите «Перечитать», затем проверьте черновик.',
  no_old_text: 'Укажите текущий фрагмент.',
  fragment_protected: 'Сценарии, стили и служебные теги правятся в исходниках. Метаданные доступны в разделе «Поиск и соцсети».',
  no_changes: 'Текущий и новый фрагменты совпадают.',
  bad_text: 'Проверьте текст замены. Заголовок и описание должны быть заполнены.',
  github_commit_error: 'GitHub отклонил коммит. Проверьте доступ к ветке и её настройки.',
  bad_fields: 'За один раз можно изменить до 40 полей и 32 000 знаков.',
  analytics_not_configured: 'Задайте адрес веб-приложения аналитики в Apps Script.',
  analytics_unavailable: 'Сервис аналитики не вернул отчёт. Попробуйте позже.',
  bad_url: 'Проверьте адрес: используйте ссылку сайта или полный HTTPS-адрес.',
  no_github_repo: 'Репозиторий сайта ещё не настроен.',
  publication_unknown: 'Нет подтверждения GitHub. Проверьте историю и перечитайте страницу перед повтором.',
  github_error: 'Не удалось прочитать страницу из GitHub. Проверьте настройки репозитория.',
};
let token = storage.get(SESSION_KEY) || '';
let reviews = null;
let loading = false;
let moderating = false;
let reviewsCurrent = false;
let reviewViewSequence = 0;
let activeView;
let historySequence = 0;
let preview = null;
const pageUrls = new Map();
let loadedPage = null;
let loadSequence = 0;
let editSequence = 0;
let previewBusy = false;
let publishing = false;
let pageLoadBusy = false;
let publicationUnconfirmed = false;
const changes = new Map();
const drafts = new Map();
const memoryOnlyDrafts = new Set();
let lastDraftKey = storage.get(LAST_DRAFT);
let fragment = { oldText: '', newText: '' };
const excludedPages = ['app', 'documents', 'admin', 'cookies', 'oferta', 'privacy', 'visiting-rules',
  'security-measures', 'bot', 'bychkova', 'sachkov', 'mentions'];

function message(id, text = '', error = false) {
  $(id).textContent = text;
  $(id).toggleAttribute('data-error', error);
}

function fail(id, result) {
  message(id, errors[result.error] || 'Операция не завершилась. Повторите попытку.', true);
}

async function request(action, data = {}) {
  if (!ADMIN_API_URL) return { error: 'not_configured' };
  const sentToken = token;
  try {
    const response = await fetch(ADMIN_API_URL, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(30000),
      keepalive: action === 'logout',
      redirect: 'error',
      body: JSON.stringify({ action, token: sentToken, ...data }),
    });
    const result = await response.json();
    if (!response.ok || !result || typeof result !== 'object') return { error: 'network' };
    if (action !== 'login' && sentToken !== token) return { error: 'session_changed' };
    if (result.error === 'invalid_session' && action !== 'login') signOut(errors.invalid_session);
    return result;
  } catch {
    return { error: sentToken === token ? 'network' : 'session_changed' };
  }
}

function signOut(reason = '') {
  if (!reason && (publishing || moderating)) return;
  if (!reason && (lastDraftKey || drafts.size) && !window.confirm(uiText('Удалить черновики этой вкладки и выйти?'))) return;
  if (!reason && token) void request('logout');
  window.KCRM?.reset();
  window.KAfisha?.stop();
  token = '';
  storage.remove(SESSION_KEY);
  storage.remove('koroche_admin_key');
  if (reason) {
    saveDraft();
    if (previewBusy) message('edit-status');
    reviews = null;
    reviewsCurrent = false;
    renderReviews();
    clearPreview();
    closeDialogs();
    $('workspace').hidden = true;
    $('login').hidden = false;
    message('login-status', reason, true);
    $('password').focus();
    return;
  }
  for (const key of [LAST_PAGE, LAST_DRAFT, ...reviewControls.map(([, key]) => key)]) storage.remove(key);
  try {
    Object.keys(sessionStorage).filter(key => key.startsWith(DRAFT_PREFIX)).forEach(storage.remove);
  } catch { /* Хранилище недоступно. */ }
  drafts.clear();
  memoryOnlyDrafts.clear();
  protectUnload();
  location.reload();
}

function reviewId() {
  const prefix = '#reviews/';
  if (!location.hash.startsWith(prefix)) return null;
  try { return decodeURIComponent(location.hash.slice(prefix.length)); }
  catch { return ''; }
}

function pinnedView() {
  try {
    const pinned = localStorage.getItem(START_SECTION);
    return views.includes(pinned) ? pinned : null;
  } catch { return null; }
}

function switchView() {
  const path = location.hash.slice(1);
  const route = path.startsWith('crm/') ? 'crm' : path;
  const detail = reviewId();
  activeView = detail !== null ? 'reviews' : views.includes(route) ? route : (route ? 'overview' : pinnedView() || 'overview');
  if (window.KCRM?.limited() && !['overview','crm'].includes(activeView)) activeView='overview';
  views.forEach(view => { $(view).hidden = activeView !== view; });
  document.querySelectorAll('.sections a').forEach(link => {
    if (link.hash === '#' + activeView) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  window.KCRM?.navigate(activeView);
  const pinned = pinnedView() === activeView && (activeView!=='crm' || window.KCRM?.pinned());
  $('start-section').setAttribute('aria-pressed', pinned);
  if (activeView === 'site' && !pageUrls.size) loadPages();
  $('resume-edit').hidden = !readDraft(lastDraftKey);
  if (activeView === 'site' && preview) sizePreview();
  if (activeView === 'reviews') renderReviews();
  if (detail === null) $(activeView + '-heading').focus({ preventScroll: true });
  else $('review-detail-heading').focus();
}

function enterWorkspace() {
  $('workspace').hidden = false;
  $('login').hidden = true;
  window.KCRM?.start();
  switchView();
  if (activeView === 'site' && pageUrls.size && $('page').value && !loadedPage && !pageLoadBusy) loadPage();
  loadDashboard();
}

$('login').addEventListener('submit', async event => {
  event.preventDefault();
  $('login-submit').disabled = true;
  message('login-status', 'Входим…');
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode($('password').value));
    const key = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    const result = await request('login', { key, login:$('username').value.trim().toLowerCase() });
    if (!result.ok || !result.token) {
      fail('login-status', result.error === 'unknown_action' ? { error: 'admin_upgrade' } : result);
      return;
    }
    token = result.token;
    storage.set(SESSION_KEY, token);
    $('password').value = '';
    enterWorkspace();
  } catch {
    message('login-status', 'Откройте админку по HTTPS.', true);
  } finally {
    $('login-submit').disabled = false;
  }
});

$('password-toggle').addEventListener('click', () => {
  const show = $('password').type === 'password';
  $('password').type = show ? 'text' : 'password';
  $('password-toggle').textContent = show ? 'Скрыть' : 'Показать';
});
$('logout').addEventListener('click', () => signOut());
$('start-section').addEventListener('click', () => {
  if (!activeView) return;
  try {
    const pinned = pinnedView() === activeView && (activeView!=='crm' || window.KCRM?.pinned());
    if (pinned) localStorage.removeItem(START_SECTION);
    if (activeView === 'crm') localStorage.setItem('koroche_crm_start',location.hash.split('/')[1]||'contacts');
    if (!pinned) localStorage.setItem(START_SECTION, activeView);
    $('start-section').setAttribute('aria-pressed', !pinned);
    message('section-status', pinned ? 'При обычном входе откроется «Обзор».' : 'Этот раздел будет открываться при обычном входе.');
  } catch {
    message('section-status', 'Браузер запретил сохранить стартовый раздел.', true);
  }
});

function closeDialogs() {
  for (const id of ['publish-dialog', 'history-dialog', 'review-copy-dialog']) {
    if ($(id).open) $(id).close('cancel');
  }
}

window.addEventListener('hashchange', () => {
  if ($('workspace').hidden) return;
  reviewViewSequence++;
  closeDialogs();
  message('section-status');
  message('review-export-status');
  switchView();
});

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function safeLink(value, host) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (url.hostname === host || url.hostname.endsWith('.' + host)) ? url.href : '';
  } catch {
    return '';
  }
}

function renderReports(stats) {
  $('weekly-report').hidden = !safeLink(stats.analyticsWeeklyReportUrl, 'google.com');
  const links = [
    [safeLink(stats.reviewsSheetUrl, 'google.com'), 'Таблица отзывов', 'Открыть Google Таблицу ↗'],
    [safeLink(stats.analyticsWeeklyReportUrl, 'google.com'), 'Недельный отчёт', 'Открыть аналитику ↗'],
  ];
  const cards = links.map(([url, title, subtitle]) => {
    const card = element(url ? 'a' : 'div', url ? 'panel shortcut' : 'panel');
    if (url) {
      card.href = url;
      card.target = '_blank';
      card.rel = 'noopener';
    }
    card.append(element('strong', '', title),
      element(url ? 'span' : 'p', url ? '' : 'muted', url ? subtitle : 'Ссылка пока не настроена.'));
    return card;
  });
  $('report-links').replaceChildren(...cards);
}

$('load-report').addEventListener('click', async () => {
  const button = $('load-report');
  if (button.disabled) return;
  button.disabled = true;
  message('weekly-status', 'Загружаем…');
  try {
    const result = await request('weeklyReport');
    if (!result.ok || !result.report?.site || !result.report?.bot) {
      fail('weekly-status', result);
      return;
    }
    const { site, bot, from, to } = result.report;
    const date = value => new Date(value).toLocaleDateString('ru-RU', { timeZone: 'Europe/Moscow' });
    message('weekly-status', from && to ? 'Период с данными: ' + date(from) + ' — ' + date(to) :
      'За последние 7 дней записей пока нет.');
    const list = element('dl', 'metrics');
    for (const [label, value] of [
      ['Просмотры сайта', site.pageviews], ['Сессии сайта', site.uniqueSessions],
      ['Действия бота', bot.events], ['Сессии бота', bot.uniqueSessions],
    ]) {
      const card = element('div');
      card.append(element('dt', '', label), element('dd', '', Number.isFinite(value) ? value : '—'));
      list.append(card);
    }
    const summary = $('weekly-summary');
    summary.replaceChildren(list);
    for (const [title, values] of [['Страницы', site.topPages], ['Действия на сайте', site.goals], ['Действия в боте', bot.topEvents]]) {
      if (!Array.isArray(values) || !values.length) continue;
      const details = element('details', 'readiness');
      const rows = element('ul');
      for (const entry of values.slice(0, 5)) {
        rows.append(element('li', '', entry.key + ' · ' + entry.count));
      }
      details.append(element('summary', '', title), rows);
      summary.append(details);
    }
    button.textContent = 'Обновить отчёт';
  } finally { button.disabled = false; }
});

async function loadDashboard() {
  if (loading || moderating) return;
  const session = token;
  loading = true;
  reviewViewSequence++;
  reviewsCurrent = false;
  lockReviewActions();
  disableReload(true);
  const statuses = ['overview-status', 'review-status', 'reports-status'];
  statuses.forEach(id => message(id, 'Загружаем…'));
  try {
    const result = await request('dashboard');
    if (!result.ok || !result.stats) {
      statuses.forEach(id => fail(id, result));
      return;
    }
    const { stats } = result;
    if (session !== token) return;
    window.KCRM?.identity(result);
    window.KAfisha?.refresh();
    window.KCRM?.refresh();
    $('total').textContent = stats.totalReviews ?? '—';
    ['pending', 'approved', 'rejected'].forEach(key => { $(key).textContent = stats[key] ?? '—'; });
    $('pending-badge').textContent = stats.pending ?? '';
    $('pending-badge').hidden = !stats.pending;
    reviews = Array.isArray(result.reviews) ? result.reviews : null;
    reviewsCurrent = !!reviews;
    fillReviewShows();
    renderReports(stats);
    const readiness = result.readiness || { reviews: !!reviews, editor: true, analytics: !!stats.analyticsWeeklyReportUrl };
    previewOnly = !readiness.editor;
    $('preview-mode').hidden = !previewOnly;
    $('publish').hidden = previewOnly;
    $('readiness').replaceChildren(...[
      ['CRM', readiness.crm ? 'Закрытая база подключена' : 'Укажите CRM_SHEET_ID в настройках сервера'],
      ['Отзывы', readiness.reviews ? 'Таблица доступна' : 'Модерация не подключена'],
      ['Редактор', readiness.editor ? 'Репозиторий задан' : 'Только предпросмотр'],
      ['Аналитика', readiness.analytics ? 'Ссылка настроена' : 'Ссылка не настроена'],
    ].map(([title, state]) => element('li', '', title + ' · ' + state)));
    statuses.forEach(id => message(id));
    if (!reviews && !window.KCRM?.limited()) message('review-status', 'Для модерации нужен доступ к таблице отзывов.', true);
  } finally {
    loading = false;
    renderReviews();
    disableReload(false);
    if (token && token !== session) loadDashboard();
  }
}

const reviewControls = [
  ['review-filter', 'koroche_review_filter', 'change', 'Статус'],
  ['review-show', 'koroche_review_show', 'change', 'Спектакль'],
  ['review-search', 'koroche_review_query', 'input', 'Поиск'],
];

function reviewShow(slug) {
  return Object.hasOwn(pageNames, slug) ? pageNames[slug] : slug || 'Без спектакля';
}

function fillReviewShows() {
  const select = $('review-show');
  const slug = select.value || storage.get('koroche_review_show') || '';
  const all = element('option', '', 'Все спектакли');
  all.value = '';
  const shows = [...new Set((reviews || []).map(review => review.slug).filter(Boolean))]
    .sort((a, b) => reviewShow(a).localeCompare(reviewShow(b), 'ru'));
  select.replaceChildren(all, ...shows.map(value => {
    const option = element('option', '', reviewShow(value));
    option.value = value;
    return option;
  }));
  select.value = shows.includes(slug) ? slug : '';
  if (reviews && slug && !select.value) storage.remove('koroche_review_show');
}

function searchText(value) {
  return value.normalize('NFKC').toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

function filteredReviews() {
  const status = $('review-filter').value;
  const slug = $('review-show').value;
  const terms = searchText($('review-search').value.trim()).split(/\s+/).filter(Boolean);
  return (reviews || []).filter(review => {
    if (status && review.status !== status || slug && review.slug !== slug) return false;
    const text = searchText([review.name, review.slug, reviewShow(review.slug), review.text].join(' '));
    return terms.every(term => text.includes(term));
  });
}

function updateReviewFilter(id, key) {
  storage.set(key, $(id).value);
  reviewViewSequence++;
  message('review-export-status');
  renderReviews();
}

function lockReviewActions() {
  for (const id of ['review-list', 'review-record']) {
    $(id).querySelectorAll('button').forEach(button => { button.disabled = true; });
  }
  $('review-copy').disabled = true;
  $('review-csv').disabled = true;
}

function disableReload(disabled) {
  document.querySelectorAll('.reload-data').forEach(button => { button.disabled = disabled; });
}

function renderReviews() {
  const id = reviewId();
  const detail = id !== null;
  $('review-detail').hidden = !detail;
  $('review-filters').hidden = detail || !reviews;
  $('review-list').hidden = detail;
  $('review-tools').hidden = detail || !reviews;
  if (detail) {
    const review = reviews?.find(row => String(row.id) === id);
    $('review-detail-heading').textContent = review ? review.name || 'Без имени' : 'Отзыв';
    $('review-record').replaceChildren();
    if (review) $('review-record').append(reviewCard(review, true));
    else if (reviewsCurrent) $('review-record').append(element('p', 'muted', 'Отзыв с таким номером не найден.'));
    return;
  }
  if (!reviews) { $('review-list').replaceChildren(); return; }
  const matches = filteredReviews();
  $('review-copy').disabled = !reviewsCurrent || !matches.length || moderating;
  $('review-csv').disabled = $('review-copy').disabled;
  message('review-count', 'Показано ' + matches.length + ' из ' + reviews.length);
  const filters = reviewControls.filter(([id]) => $(id).value.trim()).map(([id, key, , label]) => {
    const value = $(id).value.trim();
    const selected = id === 'review-show' ? reviewShow(value) : value;
    const chip = element('button', 'button', label + ' · ' + selected + ' ×');
    chip.type = 'button';
    chip.setAttribute('aria-label', 'Снять фильтр «' + label + ' · ' + selected + '»');
    chip.addEventListener('click', () => {
      $(id).value = '';
      updateReviewFilter(id, key);
      $(id).focus();
    });
    return chip;
  });
  $('applied-filters').replaceChildren(...filters);
  $('applied-filters').hidden = !filters.length;
  $('review-list').replaceChildren(...matches.map(review => reviewCard(review)));
  if (!matches.length) {
    $('review-list').append(element('p', 'muted', $('review-search').value.trim() || $('review-show').value ?
      'По этим фильтрам ничего не найдено.' : $('review-filter').value === PENDING ?
        'Очередь модерации пуста.' : 'Отзывов в этом разделе пока нет.'));
  }
}

function reviewCard(review, detail = false) {
  const card = element('article', detail ? 'panel' : 'panel review-card');
  const head = element('div', 'review-head');
  if (!detail) {
    const link = element('a', 'review-link', review.name || 'Без имени');
    link.href = '#reviews/' + encodeURIComponent(review.id);
    link.setAttribute('aria-label', 'Открыть отзыв · ' + [review.name || 'Без имени', reviewShow(review.slug), review.date].filter(Boolean).join(' · '));
    head.append(link);
  }
  head.append(element('span', 'review-meta', [reviewShow(review.slug), review.date, review.rating + ' из 5'].filter(Boolean).join(' · ')),
    element('span', 'badge', review.status || 'Без статуса'));
  const actions = element('div', 'actions');
  for (const [status, label] of [['Опубликован', 'Одобрить'], ['Отклонён', 'Отклонить']]) {
    if (review.status === status) continue;
    const button = element('button', status === 'Опубликован' ? 'button primary' : 'button', label);
    button.type = 'button';
    button.disabled = moderating || !reviewsCurrent;
    button.addEventListener('click', () => moderate(review, status));
    actions.append(button);
  }
  card.append(head, element('p', 'review-text', review.text), actions);
  return card;
}

async function moderate(review, status) {
  if (moderating || loading || !reviewsCurrent) return;
  const currentView = location.hash;
  moderating = true;
  lockReviewActions();
  disableReload(true);
  $('logout').disabled = true;
  message('review-status', 'Сохраняем статус…');
  const result = await request('setStatus', { id: review.id, status, expectedStatus: review.status });
  moderating = false;
  disableReload(false);
  $('logout').disabled = publishing;
  if (result.ok) {
    review.status = result.status;
    await loadDashboard();
    if (!$('review-status').textContent) message('review-status', 'Статус сохранён.');
  } else {
    if (['review_changed', 'not_found', 'network'].includes(result.error)) await loadDashboard();
    renderReviews();
    if (result.error === 'network') message('review-status', 'Подтверждение не пришло. Проверьте статус отзыва перед повтором.', true);
    else fail('review-status', result);
  }
  if (!$('workspace').hidden && currentView === location.hash) {
    const heading = reviewId() === null ? 'reviews-heading' : 'review-detail-heading';
    $(heading).focus({ preventScroll: true });
  }
}

document.querySelectorAll('.reload-data').forEach(button => button.addEventListener('click', loadDashboard));
const savedFilter = storage.get('koroche_review_filter');
if ([...$('review-filter').options].some(option => option.value === savedFilter)) $('review-filter').value = savedFilter;
$('review-search').value = storage.get('koroche_review_query') || '';
for (const [id, key, event] of reviewControls) {
  $(id).addEventListener(event, () => updateReviewFilter(id, key));
}
$('open-queue').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  for (const [id, key] of reviewControls) {
    $(id).value = id === 'review-filter' ? PENDING : '';
    storage.set(key, $(id).value);
  }
  reviewViewSequence++;
  message('review-export-status');
  renderReviews();
});

function download(content, type, name) {
  const href = URL.createObjectURL(new Blob([content], { type }));
  const anchor = element('a');
  anchor.href = href;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function csvReviews(rows) {
  const cell = value => {
    const text = String(value ?? '');
    const safe = /^[\t\r\n]/.test(text) || /^[=+@-]/.test(text.trimStart()) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return '\ufeff' + [
    ['ID', 'Спектакль', 'Дата', 'Имя', 'Оценка', 'Статус', 'Отзыв'],
    ...rows.map(r => [r.id, reviewShow(r.slug), r.date, r.name, r.rating, r.status, r.text]),
  ].map(row => row.map(cell).join(';')).join('\r\n') + '\r\n';
}

$('review-csv').addEventListener('click', () => {
  if ($('review-csv').disabled) return;
  const rows = filteredReviews();
  if (!rows.length) return;
  download(csvReviews(rows), 'text/csv;charset=utf-8', 'koroche-otzyvy.csv');
  message('review-export-status', 'Строк в CSV · ' + rows.length);
});

$('review-copy').addEventListener('click', async () => {
  if ($('review-copy').disabled) return;
  const rows = filteredReviews();
  if (!rows.length) return;
  const sequence = ++reviewViewSequence;
  const text = rows.map(r => [
    [reviewShow(r.slug), r.date, r.name || 'Без имени', r.rating + ' из 5', r.status].filter(Boolean).join(' · '),
    r.text,
  ].join('\n')).join('\n\n');
  const isCurrent = () => sequence === reviewViewSequence && activeView === 'reviews' && !$('workspace').hidden;
  try {
    await navigator.clipboard.writeText(text);
    if (isCurrent()) message('review-export-status', 'Скопировано отзывов · ' + rows.length);
  } catch {
    if (!isCurrent()) return;
    $('review-copy-text').value = text;
    $('review-copy-dialog').showModal();
    $('review-copy-text').focus();
    $('review-copy-text').select();
  }
});
$('review-copy-dialog').addEventListener('close', () => { $('review-copy-text').value = ''; });

const pageNames = {
  '/': 'Главная', tickets: 'Афиша', shows: 'Археология человеческого', contacts: 'Контакты',
  mentions: 'СМИ о нас', gender: 'Гендер. Первородные', ierarhiya: 'Иерархия. Код Альфа', ritual: 'Ритуал',
  stories: 'Сюжеты. О земном и небесном', listen: 'Послушайте!', instruction: 'Инструкция для начинающих странников',
  gogol: 'Гоголь — это снится', balalaykmi: 'БалалайкМи', prichitaniya: 'Причитания',
  'yulia-bychkova': 'Юлия Бычкова', 'ivan-sachkov': 'Иван Сачков',
  'serebryanye-oblaka': 'Серебряные облака',
  'tehnika-vozduhoplavaniya': 'Техника воздухоплавания', senokosova: 'Анастасия Сенокосова',
};

function fillPageOptions(selected = $('page').value) {
  const groups = ['Русский', 'English'].map(label => {
    const group = element('optgroup');
    group.label = label;
    return group;
  });
  const query = $('page-search').value.toLocaleLowerCase('ru').trim();
  const empty = element('option', '', 'Выберите страницу');
  empty.value = '';
  for (const [key, entry] of pageUrls) {
    if (key !== selected && !(entry.title+" "+uiText(entry.title)).toLocaleLowerCase('ru').includes(query)) continue;
    const option = element('option', '', entry.title);
    option.value = key;
    groups[Number(entry.english)].append(option);
  }
  $('page').replaceChildren(empty, ...groups.filter(group => group.children.length));
  $('page').value = pageUrls.has(selected) ? selected : '';
}

async function loadPages() {
  const select = $('page');
  if (select.disabled) return;
  select.disabled = true;
  try {
    const response = await fetch('../sitemap.xml', { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('sitemap');
    const sitemap = new DOMParser().parseFromString(await response.text(), 'application/xml');
    const siteRoot = new URL('../', location.href);
    for (const loc of sitemap.getElementsByTagName('loc')) {
      const path = new URL(loc.textContent).pathname.replace(/^\/+|\/+$/g, '');
      if (!/^(?:|en|(?:en\/)?[a-z0-9-]+)$/.test(path)) continue;
      const english = path === 'en' || path.startsWith('en/');
      const slug = (english ? path.slice(3) : path) || '/';
      if (excludedPages.includes(slug)) continue;
      const key = path || '/';
      const href = new URL(path ? path + '/' : './', siteRoot).href;
      const title = (Object.hasOwn(pageNames, slug) ? pageNames[slug] : slug) + ' · /' + (path ? path + '/' : '');
      pageUrls.set(key, { href, english, title, path });
    }
    if (!pageUrls.size) throw new Error('empty sitemap');
    const lastPage = storage.get(LAST_PAGE);
    fillPageOptions(lastPage);
    if (lastPage && !pageUrls.has(lastPage)) storage.remove(LAST_PAGE);
    if (select.value) loadPage();
  } catch {
    pageUrls.clear();
    message('edit-status', 'Список страниц не загрузился. Откройте раздел заново.', true);
  } finally {
    select.disabled = false;
  }
}

function decodeHtml(value) {
  const field = document.createElement('textarea');
  field.innerHTML = String(value).replaceAll('<', '&lt;');
  return field.value;
}

function readDraft(key) {
  if (!key) return null;
  if (drafts.has(key)) return drafts.get(key);
  try {
    const value = JSON.parse(storage.get(DRAFT_PREFIX + key));
    return value?.page === key && Array.isArray(value.changes) && value.fragment ? value : null;
  } catch { return null; }
}

function hasFragmentDraft() {
  return fragment.oldText !== fragment.newText;
}

function warnBeforeUnload(event) {
  event.preventDefault();
  event.returnValue = '';
}

function protectUnload() {
  if (memoryOnlyDrafts.size || publishing) window.addEventListener('beforeunload', warnBeforeUnload);
  else window.removeEventListener('beforeunload', warnBeforeUnload);
}

function saveDraft() {
  if (!loadedPage || !$('saved-draft').hidden) return;
  const { key, sha } = loadedPage;
  const values = [...changes].map(([id, value]) => {
    const field = loadedPage.fields.find(item => item.id === id);
    return { id, value, label: field.label, original: field.value };
  });
  if (!values.length && !hasFragmentDraft()) {
    forgetDraft(key);
    return;
  }
  const draft = { page: key, sha, changes: values, fragment };
  drafts.set(key, draft);
  if (storage.set(DRAFT_PREFIX + key, JSON.stringify(draft))) memoryOnlyDrafts.delete(key);
  else memoryOnlyDrafts.add(key);
  if (lastDraftKey !== key) {
    lastDraftKey = key;
    storage.set(LAST_DRAFT, key);
  }
  protectUnload();
}

function forgetDraft(key) {
  drafts.delete(key);
  memoryOnlyDrafts.delete(key);
  storage.remove(DRAFT_PREFIX + key);
  if (lastDraftKey === key) {
    lastDraftKey = [...drafts.keys()].at(-1) || null;
    if (lastDraftKey) storage.set(LAST_DRAFT, lastDraftKey);
    else storage.remove(LAST_DRAFT);
  }
  protectUnload();
}

$('resume-edit').querySelector('a').addEventListener('click', () => {
  const key = lastDraftKey;
  if (!readDraft(key)) return;
  storage.set(LAST_PAGE, key);
  if (pageUrls.has(key) && loadedPage?.key !== key) {
    fillPageOptions(key);
    loadPage();
  }
});

function showDraft() {
  const key = $('page').value;
  const draft = readDraft(key);
  $('saved-draft').hidden = !draft;
  $('restore-draft').disabled = !draft || !loadedPage || draft.sha !== loadedPage.sha;
  if (!draft) return;
  let description = 'В этой вкладке есть черновик страницы.';
  if (!loadedPage) description = 'Страница не загрузилась. Перечитайте её или скачайте черновик.';
  else if (draft.sha !== loadedPage.sha) description = 'Страница изменилась после сохранения. Скачайте черновик, чтобы сверить правки.';
  else if (memoryOnlyDrafts.has(key)) description = 'Черновик страницы в памяти вкладки. Скачайте его перед закрытием.';
  $('draft-description').textContent = description;
}

function clearPreview() {
  preview = null;
  editSequence++;
  $('preview-content').hidden = true;
  $('preview-empty').hidden = false;
  $('preview-frame').removeAttribute('srcdoc');
  $('publish').disabled = true;
}

async function loadPage() {
  saveDraft();
  const key = $('page').value;
  const entry = pageUrls.get(key);
  const sequence = ++loadSequence;
  loadedPage = null;
  changes.clear();
  fragment = { oldText: '', newText: '' };
  $('old-text').value = '';
  $('new-text').value = '';
  $('field-search').value = '';
  $('saved-draft').hidden = true;
  $('commit-link').hidden = true;
  $('page-history').hidden = !entry;
  $('page-reload').hidden = !entry;
  $('open-page').hidden = !entry;
  clearFieldError();
  clearPreview();
  if (entry) $('open-page').href = entry.href;
  publicationUnconfirmed = false;
  pageLoadBusy = !!entry;
  fillFields();
  if (!entry) {
    storage.remove(LAST_PAGE);
    message('edit-status');
    return;
  }
  storage.set(LAST_PAGE, key);
  message('edit-status', 'Загружаем страницу…');
  const result = await request('siteEditRead', { page: entry.path });
  if (sequence !== loadSequence) return;
  pageLoadBusy = false;
  if (!result.ok || typeof result.sha !== 'string' || !Array.isArray(result.fields)) {
    fail('edit-status', result);
    showDraft();
    refreshEditor();
    return;
  }
  loadedPage = { key, sha: result.sha, fields: result.fields };
  message('edit-status');
  showDraft();
  fillFields();
}

function category(field) {
  return field.label.endsWith(':image') ? 'seo' : field.kind;
}

function clearFieldError() {
  $('new-text').removeAttribute('aria-invalid');
  message('field-error');
}

function showEditFailure(result) {
  const field = loadedPage?.fields.find(item => item.id === result.fieldId);
  if (!field) { fail('edit-status', result); return; }
  const hints = {
    image_https: 'Укажите полный адрес фотографии, начиная с https://.',
    image_address: 'Укажите адрес фотографии на сайте или полный HTTPS-адрес.',
    link_address: 'Укажите адрес страницы на сайте, HTTPS-ссылку, якорь, почту или телефон.',
    text_required: 'Заполните это поле.',
  };
  $('field').value = category(field);
  fillFields(field.id);
  message('edit-status');
  message('field-error', hints[result.reason] || errors[result.error] || 'Проверьте значение поля.', true);
  $('new-text').setAttribute('aria-invalid', 'true');
  if (!$('site').hidden && !$('workspace').hidden) $('new-text').focus();
}

function fillFields(selected = $('target-field').value) {
  const kind = $('field').value;
  const query = $('field-search').value.toLocaleLowerCase('ru').trim();
  const available = loadedPage?.fields.filter(field => category(field) === kind) || [];
  const shown = available.filter(field => field.id === selected ||
    (field.label + ' ' + decodeHtml(field.value)).toLocaleLowerCase('ru').includes(query));
  const select = $('target-field');
  const empty = element('option', '', shown.length ? 'Выберите поле' :
    loadedPage ? 'Совпадений нет' : 'Выберите страницу');
  empty.value = '';
  select.replaceChildren(empty, ...shown.map(field => {
    const label = field.label + ' · ' + decodeHtml(field.value).replace(/\s+/g, ' ').slice(0, 100);
    const option = element('option', '', label);
    option.value = field.id;
    return option;
  }));
  select.value = shown.some(field => field.id === selected) ? selected : '';
  selectField();
}

function proofOptions(){
 const original=loadedPage,session=token,lang=pageUrls.get(original.key).english?'en':'ru';
 const valid=()=>!!session&&session===token&&original===loadedPage&&!publishing&&!pageLoadBusy&&$('saved-draft').hidden;
 function rows(data,editable=false){
  return data.fields.filter(f=>!['link','image','video'].includes(f.kind)&&!/:image$/.test(f.label)&&!/^(?:https?:|mailto:|tel:|\/)/i.test(f.value)).map(f=>{
   const read=()=>editable?changes.get(f.id)??decodeHtml(f.value):decodeHtml(f.value);
   return {id:f.id,kind:f.kind,current:read(),read,label:f.label+' · '+read().slice(0,46),write:editable?v=>{
    if(!valid())throw Error();
    if(v===decodeHtml(f.value))changes.delete(f.id);else changes.set(f.id,v);
    clearPreview();saveDraft();selectField();
   }:null};
  });
 }
 const get=async key=>{
  if(!pageUrls.has(key))return null;
  const d=await request('siteEditRead',{page:pageUrls.get(key).path});
  if(!d.ok||!Array.isArray(d.fields))throw Error('Нет данных страницы');
  return d;
 };
 async function pack(key,d,live=false){
  if(!d)return {rows:[],note:'Нет страницы EN'};
  const items=rows(d,live);if(live&&lang==='ru')return {rows:items};
  const ru=await get(key==='en'?'/':key.replace(/^en\//,''));
  if(!ru)return {rows:items,note:'Нет страницы RU'};
  const sources=rows(ru);
  return {rows:ProofDesk.match(items,sources),sources};
 }
 return {project:'koroche',lang,page:original.key,en:document.documentElement.lang==='en',valid,load:()=>pack(original.key,original,true),
  scan:{pages:[...pageUrls].filter(([,v])=>!v.english).map(([k,v])=>({name:v.title,key:k==='/'?'en':'en/'+k})),read:async e=>pack(e.key,await get(e.key)),
  visit:e=>{if(valid()&&pageUrls.has(e.key)){ $('page-search').value='';fillPageOptions(e.key);loadPage() }}}};
}
function selectField() {
  clearFieldError();
  const isFragment = $('field').value === 'fragment';
  const field = loadedPage?.fields.find(item => item.id === $('target-field').value);
  $('fragment-field').hidden = !isFragment;
  $('fields-panel').hidden = isFragment;
  $('field-current').textContent = field ? 'Сейчас: ' + decodeHtml(field.value) : '';
  $('old-text').value = fragment.oldText;
  $('new-text').value = isFragment ? fragment.newText :
    field ? (changes.get(field.id) ?? decodeHtml(field.value)) : '';
  $('edit-hint').textContent = isFragment ? 'Пустая замена удалит фрагмент. Используйте этот режим для сложной разметки.' :
    field && (field.kind === 'link' || field.kind === 'image') ? 'Введите адрес. Фотографии загружаются по готовой ссылке.' :
    'Текст и специальные символы будут сохранены как обычный текст.';
  refreshEditor();
}

function refreshEditor() {
  const isFragment = $('field').value === 'fragment';
  const blocked = publishing || pageLoadBusy || !loadedPage || !$('saved-draft').hidden;
  for (const id of ['field', 'field-search', 'target-field', 'old-text']) $(id).disabled = blocked;
  $('new-text').disabled = blocked || !isFragment && !$('target-field').value;
  let zone=$('proof-zone');
  if(!zone){zone=document.createElement('div');zone.id='proof-zone';$('edit-hint').after(zone)}
  zone.replaceChildren();
  if(!blocked&&!isFragment&&window.ProofDesk)ProofDesk.mount(zone,proofOptions(),$('target-field').value);
  $('preview-button').disabled = blocked || previewBusy || publicationUnconfirmed ||
    (isFragment ? !fragment.oldText || !hasFragmentDraft() : !changes.size);
  $('page-history').disabled = publishing;
  $('page-reload').disabled = publishing || pageLoadBusy;
  $('logout').disabled = publishing || moderating;
  $('change-list').hidden = !changes.size;
  message('change-count', changes.size ? 'Изменено полей: ' + changes.size : '');
  const localOnly = memoryOnlyDrafts.has($('page').value) && $('saved-draft').hidden;
  const hasEdits = loadedPage && (changes.size || hasFragmentDraft());
  $('save-active-draft').hidden = !hasEdits || !$('saved-draft').hidden;
  $('save-active-draft').disabled = publishing;
  let state = '';
  if (publishing) state = 'Публикуем страницу…';
  else if (localOnly) state = 'Черновик в памяти вкладки. Скачайте его перед закрытием.';
  else if (hasEdits) state = 'Черновик сохранён в этой вкладке.';
  message('editor-state', state, localOnly && !publishing);
  const items = [...changes].map(([id]) => {
    const field = loadedPage.fields.find(item => item.id === id);
    const button = element('button', 'button', field.label + ' · ' + decodeHtml(field.value).slice(0, 70));
    button.type = 'button';
    button.disabled = blocked;
    button.addEventListener('click', () => {
      $('field').value = category(field);
      $('field-search').value = '';
      fillFields(id);
      $('new-text').focus();
    });
    return button;
  });
  $('changed-fields').replaceChildren(...items);
}

function editData() {
  const data = { page: pageUrls.get(loadedPage.key).path, sha: loadedPage.sha };
  if ($('field').value === 'fragment') return { ...data, field: 'fragment', ...fragment };
  return { ...data, changes: [...changes].map(([id, value]) => ({ id, value })) };
}

$('page-search').addEventListener('input', () => fillPageOptions());
$('page').addEventListener('change', loadPage);
$('page-reload').addEventListener('click', loadPage);
$('field-search').addEventListener('input', () => fillFields());
$('target-field').addEventListener('change', selectField);
$('field').addEventListener('change', () => {
  const switchingMode = preview && !!preview.data.changes === ($('field').value === 'fragment');
  if (switchingMode || previewBusy) clearPreview();
  $('field-search').value = '';
  fillFields();
});
for (const id of ['old-text', 'new-text']) $(id).addEventListener('input', () => {
  if (!loadedPage) return;
  clearPreview();
  clearFieldError();
  $('commit-link').hidden = true;
  message('edit-status');
  if ($('field').value === 'fragment') {
    fragment = { oldText: $('old-text').value, newText: $('new-text').value };
  } else {
    const field = loadedPage.fields.find(item => item.id === $('target-field').value);
    if (!field) return;
    const value = $('new-text').value;
    if (value === decodeHtml(field.value)) changes.delete(field.id);
    else changes.set(field.id, value);
  }
  saveDraft();
  refreshEditor();
});

$('restore-draft').addEventListener('click', () => {
  const draft = readDraft(loadedPage?.key);
  if (!draft || !loadedPage || draft.sha !== loadedPage.sha) return;
  for (const field of draft.changes) if (loadedPage.fields.some(item => item.id === field.id)) changes.set(field.id, field.value);
  fragment = draft.fragment;
  $('saved-draft').hidden = true;
  if (!changes.size && hasFragmentDraft()) $('field').value = 'fragment';
  fillFields();
  if (changes.size && !$('target-field').value) $('changed-fields').querySelector('button')?.click();
});

$('delete-draft').addEventListener('click', () => {
  const key = $('page').value;
  if (!readDraft(key) || !window.confirm(uiText('Удалить черновик этой страницы?'))) return;
  forgetDraft(key);
  $('saved-draft').hidden = true;
  fillFields();
});

function exportDraft() {
  const draft = readDraft(loadedPage?.key || $('page').value);
  if (!draft) return;
  download(JSON.stringify(draft, null, 2), 'application/json;charset=utf-8', 'koroche-draft.json');
}
$('export-draft').addEventListener('click', exportDraft);
$('save-active-draft').addEventListener('click', exportDraft);

$('page-history').addEventListener('click', async () => {
  const entry = pageUrls.get($('page').value);
  const dialog = $('history-dialog');
  if (!entry || dialog.open) return;
  const sequence = ++historySequence;
  $('history-list').replaceChildren();
  message('history-status', 'Загружаем историю…');
  dialog.showModal();
  const result = await request('siteEditHistory', { page: entry.path });
  if (!dialog.open || sequence !== historySequence) return;
  if (!result.ok || !Array.isArray(result.commits)) {
    if (!['github_error','network','no_github_repo'].includes(result.error)) {
      fail('history-status', result);
      return;
    }
    message('history-status', 'Откройте историю страницы в GitHub под своей учётной записью.');
    const item = element('li');
    const link = element('a', '', 'История страницы в GitHub ↗');
    const path = entry.path.split('/').filter(Boolean).map(encodeURIComponent).join('/');
    link.href = 'https://github.com/kostyamoshnikov/koroche/commits/main/' + (path ? path + '/' : '') + 'index.html';
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
    item.append(link);
    $('history-list').append(item);
    return;
  }
  message('history-status', result.commits.length ? entry.title : 'Коммитов для этой страницы нет.');
  for (const commit of result.commits) {
    const item=element('li');
    const en=document.documentElement.lang==='en';
    const label=commit.target===0?(en?'Original version':'Исходная версия'):'#'+commit.target+' · '+new Date(commit.date).toLocaleString(en?'en-GB':'ru-RU',{timeZone:'Europe/Moscow'});
    item.append(element('strong','',label));
    if(commit.restored!=null)item.append(element('p','muted',(en?'Restored from ':'Откат к версии ')+commit.restored));
    if(commit.current)item.append(element('span','muted',en?' · Current':' · Сейчас на сайте'));
    else if(loadedPage&&loadedPage.key===$('page').value){
      const restore=element('button','button',en?'Preview rollback':'Предпросмотр отката');
      restore.type='button';
      restore.onclick=()=>{
        if(publishing||previewBusy||!loadedPage||loadedPage.key!==$('page').value)return;
        if(changes.size||hasFragmentDraft()){message('history-status',en?'Save or discard your local edits first.':'Сначала сохраните или отмените текущие правки.',true);return}
        dialog.close();
        previewData({page:entry.path,sha:loadedPage.sha,target:commit.target});
      };
      item.append(restore);
    }
    $('history-list').append(item);
  }
});

function renderPage(html, href) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('base, script, meta[http-equiv], meta[name="referrer" i], iframe, object, embed, link:not([rel="stylesheet"])')
    .forEach(node => node.remove());
  doc.querySelectorAll('a, area').forEach(node => node.removeAttribute('href'));
  doc.querySelectorAll('video, audio').forEach(node => node.removeAttribute('autoplay'));
  const policy = doc.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content = "default-src 'none'; style-src 'unsafe-inline' " + location.origin +
    " https://fonts.googleapis.com; font-src " + location.origin +
    " https://fonts.gstatic.com; img-src data: https: " + location.origin + "; form-action 'none'; base-uri " + location.origin;
  const referrer = doc.createElement('meta');
  referrer.name = 'referrer';
  referrer.content = 'no-referrer';
  const base = doc.createElement('base');
  base.href = href;
  const style = doc.createElement('style');
  style.textContent = '.reveal{opacity:1!important;transform:none!important}';
  doc.head.prepend(policy, referrer, base);
  doc.head.append(style);
  $('preview-frame').srcdoc = '<!doctype html>' + doc.documentElement.outerHTML;
}

function displayPreview(original) {
  if (!preview) return;
  $('publish').disabled=original||previewOnly||publishing||preview.data.field==='fragment';
  $('original-preview').setAttribute('aria-pressed', original);
  $('updated-preview').setAttribute('aria-pressed', !original);
  renderPage(original ? preview.original : preview.html, pageUrls.get(preview.key).href);
}
$('original-preview').addEventListener('click', () => displayPreview(true));
$('updated-preview').addEventListener('click', () => displayPreview(false));
$('back-to-fields').addEventListener('click', () => {
  if (!$('new-text').disabled) $('new-text').focus();
  else $('field').focus();
});

$('editor').addEventListener('submit', async event => {
  event.preventDefault();
  if (!loadedPage || previewBusy || publishing || $('preview-button').disabled) return;
  await previewData(editData());
});
async function previewData(data){
  clearPreview();
  const sequence = editSequence;
  const key = loadedPage.key;
  $('commit-link').hidden = true;
  previewBusy = true;
  refreshEditor();
  clearFieldError();
  message('edit-status', 'Собираем макет…');
  let failure;
  try {
    const result = await request('siteEditPreview', data);
    if (sequence !== editSequence) return;
    if (!result.ok || !Array.isArray(result.differences) || !result.differences.length ||
        typeof result.html !== 'string' || typeof result.original !== 'string' || typeof result.revision !== 'string') {
      publicationUnconfirmed = result.error === 'page_changed';
      failure = result;
      return;
    }
    preview = { data, key, revision: result.revision, original: result.original, html: result.html };
    const differences = result.differences.map(diff => {
      const row = element('div', 'diff');
      for (const [label, value] of [['Было', diff.before], ['Станет', diff.after]]) {
        const block = element('div');
        block.append(element('strong', '', label + ' · ' + diff.label),
          element('pre', '', (data.changes ? decodeHtml(value) : value) || 'Пусто'));
        row.append(block);
      }
      return row;
    });
    $('preview-differences').replaceChildren(...differences);
    displayPreview(false);
    $('preview-content').hidden = false;
    $('preview-empty').hidden = true;
    sizePreview();
    $('publish').disabled = previewOnly||data.field==='fragment';
    $('publish').textContent = data.target!=null ? (document.documentElement.lang==='en'?'Publish rollback':'Опубликовать откат') : (document.documentElement.lang==='en'?'Publish':'Опубликовать');
    message('edit-status', previewOnly||data.field==='fragment' ? 'Макет готов. Изменения видны только в этой вкладке.' : 'Макет готов. Проверьте правку перед публикацией.');
    if (!$('site').hidden && !$('workspace').hidden) $('preview-heading').focus();
  } finally {
    previewBusy = false;
    refreshEditor();
    if (failure) showEditFailure(failure);
  }
}
$('publish').addEventListener('click', async () => {
  if (previewOnly || !preview || publishing || $('publish').disabled || preview.data.field==='fragment')return;
  const { data, revision } = preview;
  publishing = true;
  protectUnload();
  const controls = [$('page'), $('page-search'), $('publish')];
  controls.forEach(control => { control.disabled = true; });
  refreshEditor();
  message('edit-status');
  let failure;
  try {
    const result = await request('siteEditCommit', { ...data, revision });
    clearPreview();
    if (!result.ok) {
      publicationUnconfirmed = ['network', 'publication_unknown', 'page_changed'].includes(result.error);
      failure = result.error === 'network' ? { error: 'publication_unknown' } : result;
      return;
    }
    if (data.changes||data.target!=null) changes.clear();
    else fragment = { oldText: '', newText: '' };
    // Если открыт второй режим, оставляем его черновик с исходной ревизией.
    saveDraft();
    await loadPage();
    message('edit-status', document.documentElement.lang==='en'?'Published · #'+result.version:'Опубликовано · №'+result.version);
  } finally {
    publishing = false;
    protectUnload();
    controls.filter(control => control !== $('publish')).forEach(control => { control.disabled = false; });
    refreshEditor();
    if (failure) showEditFailure(failure);
  }
});

function sizePreview() {
  const viewport = $('preview-viewport');
  if (!viewport.clientWidth) return;
  const phone = $('phone-preview').getAttribute('aria-pressed') === 'true';
  const width = phone ? 390 : 1200;
  const scale = Math.min(1, viewport.clientWidth / width);
  const frame = $('preview-frame');
  frame.style.width = width + 'px';
  frame.style.height = (phone ? 700 : Math.round(440 / scale)) + 'px';
  frame.style.transform = 'scale(' + scale + ')';
  frame.style.marginLeft = Math.max(0, (viewport.clientWidth - width * scale) / 2) + 'px';
  viewport.style.height = Math.round(parseInt(frame.style.height, 10) * scale) + 'px';
}

function setPreviewWidth(phone) {
  $('phone-preview').setAttribute('aria-pressed', phone);
  $('wide-preview').setAttribute('aria-pressed', !phone);
  sizePreview();
}
$('phone-preview').addEventListener('click', () => setPreviewWidth(true));
$('wide-preview').addEventListener('click', () => setPreviewWidth(false));
let panelWidth = 0;
new ResizeObserver(([entry]) => {
  if (entry.contentRect.width === panelWidth) return;
  panelWidth = entry.contentRect.width;
  sizePreview();
}).observe($('preview-panel'));

if (window.visualViewport) {
  const viewport = window.visualViewport;
  const fitDialogs = () => {
    document.documentElement.style.setProperty('--dialog-max', Math.max(80, viewport.height - 20) + 'px');
    document.documentElement.style.setProperty('--viewport-top', viewport.offsetTop + 'px');
  };
  viewport.addEventListener('resize', fitDialogs);
  viewport.addEventListener('scroll', fitDialogs);
  fitDialogs();
}

const installButton = $('install-team');
const installHelp = $('install-help');
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installPrompt;
installButton.hidden = standalone;
window.addEventListener('beforeinstallprompt', event => {
  if (standalone) return;
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener('appinstalled', () => {
  installButton.hidden = true;
  installHelp.hidden = true;
});
installButton.addEventListener('click', async () => {
  const prompt = installPrompt;
  installPrompt = null;
  if (prompt) {
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === 'accepted') {
        installButton.hidden = true;
        installHelp.hidden = true;
      }
      return;
    } catch { /* Покажем инструкцию для браузера. */ }
  }
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  installHelp.textContent = apple ? 'В Safari откройте «Поделиться» → «На экран Домой».' :
    'В меню браузера выберите «Установить приложение» или «Добавить на главный экран».';
  installHelp.hidden = !installHelp.hidden;
  installButton.setAttribute('aria-expanded', !installHelp.hidden);
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./team-sw.js', { updateViaCache: 'none' }).catch(() => {});

const notice = storage.get('koroche_admin_notice');
storage.remove('koroche_admin_notice');
if (notice) message('login-status', notice, true);
else if (!ADMIN_API_URL) fail('login-status', { error: 'not_configured' });
$('login-submit').disabled = !ADMIN_API_URL;
if (token && ADMIN_API_URL) enterWorkspace();
