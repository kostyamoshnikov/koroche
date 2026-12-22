// Опубликованные отзывы и форма спектакля. Настройка в _tools/reviews/README.md.
(function () {
  'use strict';

  var REVIEWS_API_URL = 'https://script.google.com/macros/s/ВСТАВЬТЕ_ID_ПОСЛЕ_ДЕПЛОЯ/exec';
  var LEGACY_BACKLOG_KEY = 'koroche_reviews_backlog';
  var LANG = document.documentElement.lang.startsWith('en') ? 'en' : 'ru';

  var TEXT = {
    ru: {
      empty: 'Пока нет опубликованных отзывов — станьте первым.',
      loading: 'Загружаем отзывы…',
      formTitle: 'Оставить отзыв',
      ratingLabel: 'Оценка',
      outOfFive: 'из 5',
      unconfigured: 'Приём отзывов на сайте пока не подключён.',
      loadError: 'Отзывы сейчас недоступны.',
      retry: 'Повторить загрузку',
      sendError: 'Сервер не подтвердил приём. Отзыв остался в форме. Повторите отправку с теми же данными.',
      published: 'Отзыв опубликован.',
      pending: 'Отзыв принят. Он появится после модерации.',
      previous: 'Есть отзыв из предыдущей версии. Восстановите текст и проверьте его перед отправкой.',
      restore: 'Восстановить отзыв',
      contact: 'Написать нам',

      namePh: 'Ваше имя',
      textPh: 'Что вам запомнилось?',
      consent: 'Согласен(на) на публикацию отзыва на сайте',
      pdConsent: 'Согласен(на) на <a href="../privacy/">обработку персональных данных</a>',
      submit: 'Отправить отзыв',
      sending: 'Отправляем…',
      thanksTitle: 'Спасибо!',
      errName: 'Укажите имя',
      errText: 'Текст отзыва — от 10 до 2000 символов',
      errRating: 'Поставьте оценку',
      errConsent: 'Нужно согласие на публикацию',
      errPdConsent: 'Нужно согласие на обработку персональных данных',
    },
    en: {
      empty: 'No published reviews yet — be the first.',
      loading: 'Loading reviews…',
      formTitle: 'Leave a review',
      ratingLabel: 'Rating',
      outOfFive: 'out of 5',
      unconfigured: 'Reviews are not available on the site yet.',
      loadError: 'Reviews are temporarily unavailable.',
      retry: 'Try loading again',
      sendError: 'The server did not confirm receipt. Your review is still in the form. Try again with the same details.',
      published: 'Your review is published.',
      pending: 'Your review was received and will appear after moderation.',
      previous: 'A review from an earlier version is available. Restore and check it before sending.',
      restore: 'Restore review',
      contact: 'Contact us',

      namePh: 'Your name',
      textPh: 'What stayed with you?',
      consent: 'I agree to have my review published on the site',
      pdConsent: 'I agree to the <a href="../privacy/">processing of my personal data</a>',
      submit: 'Submit review',
      sending: 'Sending…',
      thanksTitle: 'Thank you!',
      errName: 'Please enter your name',
      errText: 'Review text — 10 to 2000 characters',
      errRating: 'Please give a rating',
      errConsent: 'Publication consent is required',
      errPdConsent: 'Personal data consent is required',
    },
  };
  var t = TEXT[LANG];

  function esc(s) {
    var d = document.createElement('div');
    d.textContent = String(s == null ? '' : s);
    return d.innerHTML;
  }

  function starsHtml(rating) {
    var out = '';
    for (var i = 1; i <= 5; i++) out += '<span class="aud-star' + (i <= rating ? ' on' : '') + '">★</span>';
    return out;
  }

  // Дописывает aggregateRating в JSON-LD страницы (DanceEvent/CreativeWork
  // с @id вида ".../<slug>/#event", см. отдельные страницы спектаклей) —
  // но ТОЛЬКО когда реально пришли опубликованные отзывы с сервера.
  // Перенесено с AELITA PRODUCTION (см. Site/assets/reviews.js в паке
  // AELITA) — намеренно не пишет нулевые/выдуманные значения: Google и
  // Яндекс штрафуют структурированные данные с рейтингом, который
  // нельзя подтвердить на самой странице. Пока REVIEWS_API_URL не
  // задеплоен (заглушка, см. начало файла) — reviews всегда пустой
  // массив, эта функция не вызывается вообще, схема остаётся как есть.
  function updateAggregateRatingSchema(reviews) {
    if (!reviews || !reviews.length) return;
    try {
      var scripts = document.querySelectorAll('script[type="application/ld+json"]');
      for (var i = 0; i < scripts.length; i++) {
        var data;
        try { data = JSON.parse(scripts[i].textContent); } catch (e) { continue; }
        var nodes = data['@graph'] || [data];
        var found = false;
        for (var j = 0; j < nodes.length; j++) {
          var node = nodes[j];
          if (node && typeof node['@id'] === 'string' && node['@id'].indexOf('#event') !== -1) {
            var sum = 0;
            for (var k = 0; k < reviews.length; k++) sum += Number(reviews[k].rating) || 0;
            var avg = Math.round((sum / reviews.length) * 10) / 10;
            node.aggregateRating = {
              '@type': 'AggregateRating',
              'ratingValue': avg,
              'reviewCount': reviews.length,
              'bestRating': 5,
              'worstRating': 1
            };
            found = true;
          }
        }
        if (found) scripts[i].textContent = JSON.stringify(data);
      }
    } catch (e) { /* структурированные данные — не критично для страницы, тихо пропускаем */ }
  }

  function renderReviews(container, reviews) {
    if (!reviews.length) {
      container.innerHTML = '<p class="aud-reviews-empty">' + t.empty + '</p>';
      return;
    }
    var html = '<div class="aud-reviews-grid">';
    reviews.forEach(function (r) {
      html += '<div class="aud-review-card">' +
        '<div class="aud-stars" role="img" aria-label="' + Math.max(0, Math.min(5, Number(r.rating) || 0)) +
          ' ' + t.outOfFive + '">' + starsHtml(r.rating) + '</div>' +
        '<p class="aud-review-text">' + esc(r.text) + '</p>' +
        '<p class="aud-review-name">' + esc(r.name) + '<span class="aud-review-date">' + esc(r.date) + '</span></p>' +
        '</div>';
    });
    html += '</div>';
    container.innerHTML = html;
    updateAggregateRatingSchema(reviews);
  }

  async function loadReviews(slug, container, formHost) {
    container.textContent = t.loading;
    try {
      var response = await fetch(REVIEWS_API_URL + '?slug=' + encodeURIComponent(slug), {
        cache: 'no-store', signal: AbortSignal.timeout(15000),
      });
      var data = await response.json();
      if (!response.ok || !Array.isArray(data.reviews)) throw new Error('reviews_unavailable');
      renderReviews(container, data.reviews);
      if (formHost && !formHost.firstElementChild) {
        if (data.protocol === 2) formHost.appendChild(buildForm(slug, container));
        else formHost.appendChild(contactNotice(t.unconfigured));
      }
    } catch (err) {
      container.replaceChildren(contactNotice(t.loadError));
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-line';
      button.textContent = t.retry;
      button.addEventListener('click', function () { loadReviews(slug, container, formHost); });
      container.appendChild(button);
    }
  }

  function contactNotice(text) {
    var p = document.createElement('p');
    p.className = 'aud-reviews-empty';
    var link = document.createElement('a');
    link.href = '../contacts/';
    link.textContent = t.contact;
    p.append(text + ' ', link);
    return p;
  }

  function legacyReviews() {
    try {
      var saved = JSON.parse(localStorage.getItem(LEGACY_BACKLOG_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch (err) { return []; }
  }

  function removeRecovered(item) {
    try {
      var remaining = legacyReviews().filter(function (saved) { return JSON.stringify(saved) !== item; });
      if (remaining.length) localStorage.setItem(LEGACY_BACKLOG_KEY, JSON.stringify(remaining));
      else localStorage.removeItem(LEGACY_BACKLOG_KEY);
    } catch (err) { /* Хранилище недоступно. */ }
  }

  function buildForm(slug, container) {
    var wrap = document.createElement('form');
    wrap.className = 'aud-review-form';
    wrap.noValidate = true;
    wrap.innerHTML =
      '<h3>' + t.formTitle + '</h3>' +
      '<div class="aud-review-form-fields">' +
        '<fieldset class="aud-stars-input"><legend>' + t.ratingLabel + '</legend>' +
          [1, 2, 3, 4, 5].map(function (i) {
            return '<label class="aud-star-option"><input type="radio" name="rating" value="' + i +
              '" aria-label="' + i + ' ' + t.outOfFive + '"><span class="aud-star-btn" aria-hidden="true">★</span></label>';
          }).join('') +
        '</fieldset>' +
        '<label for="aud-name">' + t.namePh + '</label>' +
        '<input type="text" class="aud-input ym-disable-keys" id="aud-name" autocomplete="name" maxlength="80" required>' +
        '<label for="aud-text">' + t.textPh + '</label>' +
        '<textarea class="aud-textarea ym-disable-keys" id="aud-text" maxlength="2000" rows="4" required></textarea>' +
        '<label class="aud-consent"><input type="checkbox" id="aud-consent" required><span>' + t.consent + '</span></label>' +
        '<label class="aud-consent"><input type="checkbox" id="aud-pd-consent" required><span>' + t.pdConsent + '</span></label>' +
        '<p class="aud-error" id="aud-error" role="alert" hidden></p>' +
        '<button class="btn btn-solid" id="aud-submit" type="submit">' + t.submit + '</button>' +
        '<input type="text" id="aud-website" tabindex="-1" autocomplete="off" aria-hidden="true" hidden>' +
      '</div>' +
      '<p class="aud-thanks" id="aud-thanks" role="status" tabindex="-1" hidden></p>';

    var fields = wrap.querySelector('.aud-review-form-fields');
    var starInputs = Array.from(wrap.querySelectorAll('input[name="rating"]'));
    var nameInput = wrap.querySelector('#aud-name');
    var textInput = wrap.querySelector('#aud-text');
    var consentInput = wrap.querySelector('#aud-consent');
    var dataConsent = wrap.querySelector('#aud-pd-consent');
    var submit = wrap.querySelector('#aud-submit');
    var error = wrap.querySelector('#aud-error');
    var previous;
    var requestId, submitted;
    function updateStars() {
      var checked = starInputs.find(function (input) { return input.checked; });
      starInputs.forEach(function (input) {
        input.nextElementSibling.classList.toggle('on', !!checked && Number(input.value) <= Number(checked.value));
      });
    }
    starInputs.forEach(function (input) { input.addEventListener('change', updateStars); });

    var recoverable = legacyReviews().filter(function (item) { return item?.payload?.slug === slug; });
    if (recoverable.length) {
      var recovery = document.createElement('div');
      var label = document.createElement('p');
      label.textContent = t.previous;
      recovery.appendChild(label);
      recoverable.forEach(function (item, index) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-line';
        button.textContent = t.restore + (recoverable.length > 1 ? ' ' + (index + 1) : '');
        button.addEventListener('click', function () {
          previous = JSON.stringify(item);
          nameInput.value = item.payload.name || '';
          textInput.value = item.payload.text || '';
          starInputs.forEach(function (input) { input.checked = Number(input.value) === Number(item.payload.rating); });
          updateStars();
          textInput.focus();
        });
        recovery.appendChild(button);
      });
      fields.prepend(recovery);
    }

    function showError(message, field) {
      error.hidden = false;
      error.textContent = message;
      if (field) field.focus();
    }

    wrap.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (submit.disabled) return;
      var selected = starInputs.find(function (input) { return input.checked; });
      var name = nameInput.value.trim();
      var text = textInput.value.trim();
      error.hidden = true;
      if (!name) return showError(t.errName, nameInput);
      if (text.length < 10 || text.length > 2000) return showError(t.errText, textInput);
      if (!selected) return showError(t.errRating, starInputs[0]);
      if (!consentInput.checked) return showError(t.errConsent, consentInput);
      if (!dataConsent.checked) return showError(t.errPdConsent, dataConsent);
      var payload = { slug: slug, name: name, rating: Number(selected.value), text: text,
        consent: true, pdConsent: true, website: wrap.querySelector('#aud-website').value };
      var content = JSON.stringify(payload);
      if (submitted !== content) {
        requestId = crypto.randomUUID();
        submitted = content;
      }
      var controls = Array.from(fields.querySelectorAll('input, textarea, button'));
      controls.forEach(function (input) { input.disabled = true; });
      submit.textContent = t.sending;
      try {
        var response = await fetch(REVIEWS_API_URL, {
          method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(20000),
          body: JSON.stringify(Object.assign(payload, { requestId: requestId })),
        });
        var result = await response.json();
        if (!response.ok || result.ok !== true || !result.id) throw new Error('review_unconfirmed');
        if (previous) removeRecovered(previous);
        fields.hidden = true;
        var thanks = wrap.querySelector('#aud-thanks');
        thanks.textContent = t.thanksTitle + ' ' + (result.published ? t.published : t.pending);
        thanks.hidden = false;
        thanks.focus();
        if (result.published && container) loadReviews(slug, container, null);
        if (window.KOROCHE_track) window.KOROCHE_track('review_submit', { slug: slug, rating: payload.rating });
      } catch (err) {
        showError(t.sendError);
      } finally {
        submit.textContent = t.submit;
        controls.forEach(function (input) { input.disabled = false; });
      }
    });

    return wrap;
  }

  window.KorocheReviews = {
    init: function (slug) {
      var list = document.getElementById('aud-reviews-list');
      var host = document.getElementById('aud-reviews-form-host');
      if (!list) return;
      if (!REVIEWS_API_URL) {
        list.replaceChildren(contactNotice(t.unconfigured));
        return;
      }
      list.setAttribute('aria-live', 'polite');
      loadReviews(slug, list, host);
    },
  };
})();
