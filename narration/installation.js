/* Pre-recorded full page editions. No autoplay, no network speech. */
(() => {
  'use strict';
  const self = document.currentScript;
  const editions = {
  "install-koroche-en": {
    "source": "iPhone · iPad / Safari Add to Home Screen Keep the dance company’s programme, repertoire and team at hand. Open the site in SafariTap “Open website” below. If you’re in Telegram or another app, use the browser menu to open the site in Safari. Tap Share On the project page, look for the square with an upward arrow. You may need to open the page menu first. Choose Add to Home Screen If you see Open as Web App, turn it on. Tap Add. You’ll find the icon on your Home Screen. Open website Can’t find the option?Scroll down in the Share menu and tap Edit Actions. Add “Add to Home Screen”. You don’t need an APK on iPhone or iPad.",
    "lang": "en",
    "lines": [
      "iPhone · iPad / Safari",
      "Add to Home Screen",
      "Keep the dance company’s programme, repertoire and team at hand.",
      "Open the site in Safari",
      "Tap “Open website” below. If you’re in Telegram or another app, use the browser menu to open the site in Safari.",
      "Tap Share",
      "On the project page, look for the square with an upward arrow. You may need to open the page menu first.",
      "Choose Add to Home Screen",
      "If you see Open as Web App, turn it on. Tap Add. You’ll find the icon on your Home Screen.",
      "Open website",
      "Can’t find the option?",
      "Scroll down in the Share menu and tap Edit Actions. Add “Add to Home Screen”. You don’t need an APK on iPhone or iPad."
    ],
    "f5": "install-koroche-en-f5-586e2922.mp3",
    "m3": "install-koroche-en-m3-2432fec9.mp3"
  }
};
  const item = editions[self.dataset.edition];
  if (!item || !window.customElements) return;
  const en = item.lang === 'en', tr = (a,b) => en ? b : a;
  const asset = key => new URL(item[key], self.src).href;
  const normalize = s => s.replace(/\s+/gu,' ').trim();
  const matches = () => {
    const body = document.querySelector('main');
    if (!body || document.documentElement.lang.split('-')[0] !== item.lang ||
        body.querySelector('form,input,textarea,[contenteditable],[data-private]')) return false;
    const clone = body.cloneNode(true);
    for(const n of clone.querySelectorAll('script,style,[hidden],[aria-hidden=true]')) n.remove();
    for(const n of clone.querySelectorAll('img')) n.replaceWith(n.alt);
    return normalize(clone.textContent) === item.source;
  };
  if (!matches()) return;
  function install() {
    const host = document.querySelector('page-narrator'), root = host?.shadowRoot;
    const box = root?.querySelector('dialog'), opener = root?.querySelector('.opener');
    if (!box || !opener || box.querySelector('.recorded') || !matches()) return;
    const style = document.createElement('style');
    style.textContent = `
      dialog.full-audio:not(.pc-copy) > :not(.head,.recorded),
      dialog.pc-copy .recorded, dialog.full-audio:not(.pc-copy) .swap {display:none!important}
      .recorded audio {width:100%;margin:12px 0 2px;display:block}
      .recorded p {overflow-wrap:anywhere;line-height:1.55}
      .recorded .select-voice {display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
      .recorded .select-voice button {flex:1 1 9rem;min-height:46px}
      .recorded button[aria-pressed=true] {background:var(--fg);color:var(--bg);outline-color:var(--fg);font-weight:700}
      .recorded .msg {font-size:.92em;color:var(--soft);margin:.65em 0;min-height:1.5em}
      .recorded .script {font-size:1.03em}
      .recorded summary {font-weight:600;min-height:44px}
      @media(forced-colors:active){.recorded button[aria-pressed=true]{border:3px solid Highlight}}`;
    const section = document.createElement('section');
    section.className = 'recorded';
    section.hidden = true;
    section.innerHTML = '<div class="select-voice" role="group"><button type="button" data-id="f5"></button><button type="button" data-id="m3"></button></div><audio controls preload="none"></audio><p class="msg" role="status" aria-atomic="true"></p><details><summary></summary><div class="script"></div></details>';
    const get = selector => section.querySelector(selector);
    const audio = get('audio'), output = get('.msg'), group = get('.select-voice');
    const buttons = Array.from(group.children);
    const labels = {f5:tr('Ж5 · Женский','F5 · Female'),m3:tr('М3 · Мужской','M3 · Male')};
    const key = 'read-aloud:voice:v1';
    let selected = 'f5', generation = 0, active = false;
    try { if (localStorage.getItem(key) === 'm3') selected = 'm3' } catch {}
    group.setAttribute('aria-label',tr('Голос начитки','Narrator'));
    get('summary').textContent = tr('Текст записи','Transcript');
    for (const line of item.lines) {
      const row = document.createElement('p'); row.textContent = line; get('.script').append(row);
    }
    const fail = () => {output.textContent = tr('Запись недоступна. Проверьте соединение или откройте текст записи.','Recording unavailable. Check your connection or open the transcript.')};
    function select(id, resume=false) {
      const token = ++generation;
      audio.pause();
      selected = id;
      for (const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.id === id));
      audio.setAttribute('aria-label',tr('Слушать страницу. ','Listen to this page. ')+labels[id]);
      audio.src = asset(id);
      audio.load();
      output.textContent = tr('Полная запись. ','Full recording. ')+labels[id];
      if (resume) audio.play().catch(()=>{if(token===generation) fail()});
    }
    for (const b of buttons) {
      const id = b.dataset.id;
      b.textContent = labels[id];
      b.onclick = () => {
        if(id===selected || !active) return;
        try {localStorage.setItem(key,id)} catch {}
        select(id,!audio.paused && !audio.ended);
      };
    }
    function stop() {
      generation++;
      audio.pause();
      active = false;
      section.hidden = true;
      box.classList.remove('full-audio');
      audio.removeAttribute('src'); audio.load();
    }
    audio.addEventListener('error',()=>{if(active && audio.hasAttribute('src')) fail()});
    audio.addEventListener('play',()=>{
      if(!active || !box.open || box.classList.contains('pc-copy') || !matches()) {stop();return}
      output.textContent = tr('Звучит ','Playing ')+labels[selected];
    });
    audio.addEventListener('pause',()=>{if(active && !audio.ended && !audio.error) output.textContent=tr('Пауза. ','Paused. ')+labels[selected]});
    audio.addEventListener('ended',()=>{output.textContent=tr('Чтение завершено','Reading complete')});
    root.append(style);
    box.querySelector('.head').after(section);
    const ac = new AbortController(), options={signal:ac.signal};
    opener.addEventListener('click',()=>{
      if(!matches()) {stop();return}
      section.hidden=false;
      get('details').open=false;
      box.classList.add('full-audio');
      active=true;
      select(selected);
      queueMicrotask(()=>{
        if(box.classList.contains('pc-copy')) {stop();return}
        if(box.open) get('[data-id='+selected+']').focus({preventScroll:true});
      });
    },options);
    box.addEventListener('close',()=>{if(!box.open) stop()},options);
    window.addEventListener('pagehide',stop,options);
    document.addEventListener('visibilitychange',()=>{if(document.hidden) audio.pause()},options);
    document.addEventListener('play',e=>{if(e.target!==audio && e.target!==host)audio.pause()},{...options,capture:true});
    const changes = new MutationObserver(()=>{
      if (!host.isConnected || !box.isConnected || !matches()) {
        changes.disconnect(); ac.abort(); stop(); section.remove();style.remove();
      }
    });
    changes.observe(document.querySelector('main'),{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['alt','hidden','aria-hidden']});
    changes.observe(document.body,{childList:true});
    changes.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    changes.observe(root,{childList:true});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',install,{once:true});
  else if(document.querySelector('page-narrator')) install();
  else document.addEventListener('DOMContentLoaded',install,{once:true});
})();
