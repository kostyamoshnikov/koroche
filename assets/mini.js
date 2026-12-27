/* {короче} · публичное приложение для зрителей. У приложения нет сессии команды. */
var MINI_CRM_URL = '';
(function(){
  'use strict';
  const demo=false, tg=window.Telegram?.WebApp;
  const $=id=>document.getElementById(id);
  const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
  const t=(ru,en)=>language==='en'?en:ru;
  const param=new URLSearchParams(location.search).get('lang');
  const storage='koroche.mini.saved.v1';
  const origin='https://koroche-dance.ru/',partner='https://aelita-production.ru/';
  const isScript=u=>/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(u);
  const api=AFISHA_API_URL||MINI_CRM_URL;
  const call=(obj,method,...args)=>{try{return obj?.[method]?.(...args);}catch{return undefined;}};
  const supports=v=>!!call(tg,'isVersionAtLeast',v);
  const buzz=()=>{if(supports('6.1'))call(tg.HapticFeedback,'selectionChanged');};
  const photos=['gender','ierarhiya','ritual'];
  const img=k=>'assets/img/'+k+'.webp';
  const icons={
    date:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 3v4m10-4v4M3 10h18M7 14h2m4 0h3m-9 3h2',
    book:'M3 4c3-1 6-1 9 1 3-2 6-2 9-1v15c-3-1-6-1-9 1-3-2-6-2-9-1zM12 5v15',
    heart:'M12 21 3.8 13A5.9 5.9 0 0 1 12 4.7 5.9 5.9 0 0 1 20.2 13Z',
    people:'M15 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 4 5v1',
    bell:'M5.5 10a6.5 6.5 0 0 1 13 0c0 3.2.6 4.4 2.2 6.5H3.3c1.6-2.1 2.2-3.3 2.2-6.5ZM10 20c1 1.5 3 1.5 4 0M12 3.5V2',
    arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',out:'M6 18 18 6M6 6h12v12',
    left:'M15 5 8 12l7 7',right:'M9 5l7 7-7 7',
    search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    refresh:'M20 7v5h-5M4 17v-5h5M4.6 8a8 8 0 0 1 15.1 3M19.4 16a8 8 0 0 1-15.1-3',
    ticket:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 5v3m0 3v2m0 3v3'
  };
  const icon=k=>`<svg class="symbol-${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
  const langKey='koroche.ui.locale';
  function readLanguage(){if(['en','ru'].includes(param))return param;try{return localStorage.getItem(langKey)==='en'?'en':'ru'}catch{return 'ru'}}
  let language=readLanguage(),route='home',stack=[],photo=0,query='',filter='all',timer,alertTime;
  let feed=null,feedMode='loading',running=false,epoch=0,sending=false,submitted=false;
  const items=()=>window.KOROCHE_PROGRAMME[language];
  const get=key=>items().find(i=>i.key===key);
  const tabs=()=>[['home','date',t('Афиша','Schedule')],['works','book',t('Репертуар','Repertoire')],['saved','heart',t('Избранное','Favourites')],['about','people',t('Компания','Company')]];
  const saved=new Set();
  try{
    if(!demo){
      const ids=JSON.parse(localStorage.getItem(storage)||'[]');
      if(Array.isArray(ids))ids.filter(get).forEach(k=>saved.add(k));
    }
  }catch{}
  const site=path=>origin+t('','en/')+path;
  const partnerPage=()=>partner+t('','en/')+'koroche/?utm_source=koroche_mini&utm_medium=telegram&utm_campaign=programme#afisha';
  const contact=()=>`https://t.me/koroche_dance_bot?start=contacts_${language}`;
  const date=(n,o)=>new Intl.DateTimeFormat(t('ru-RU','en-GB'),{timeZone:'Europe/Moscow',...o}).format(n);
  const link=(url,caption,cls='')=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="${cls}">${esc(caption)}${icon('out')}</a>`;
  const love=key=>`<button class="round love" data-save="${key}" aria-label="${esc(t('В избранное','Favourite')+' · '+get(key).title)}" aria-pressed="${saved.has(key)}">${icon('heart')}</button>`;
  const back=()=>`<button class="back" data-act="back">${icon('back')}${t('Назад','Back')}</button>`;
  const opt=()=>`<button class="subscription" data-go="subscribe">${icon('bell')}<span><strong>${t('Узнать о новых датах','Get new dates')}</strong><small>${t('Оставить заявку на анонсы','Sign up for announcements')}</small></span>${icon('arrow')}</button>`;
  const note=text=>{clearTimeout(alertTime);$('toast').hidden=false;$('toast').textContent=text;alertTime=setTimeout(()=>$('toast').hidden=true,3100);};
  function nav(){
    const active=stack[0]?.key||route;
    $('tabs').setAttribute('aria-label',t('Разделы','Sections'));
    $('tabs').innerHTML=tabs().map(([key,ico,label])=>`<button data-tab="${key}" ${active===key?'aria-current="page"':''}>${icon(ico)}${esc(label)}${key==='saved'&&saved.size?'<i></i>':''}</button>`).join('');
    if(supports('6.1'))call(tg.BackButton,stack.length?'show':'hide');
  }
  function heading(){
    $('mast').innerHTML=`<button class="brand" data-tab="home">${t('{короче}','{koroche}')}</button>
      ${demo?`<span class="demo-badge">${t('Демо','Demo')}</span>`:''}
      <div class="tools"><button class="plain" data-act="lang" aria-label="${t('English','Русский')}">${t('EN','RU')}</button>
      <button class="round" data-go="subscribe" aria-label="${t('Подписка на новые даты','Subscribe to new dates')}">${icon('bell')}</button></div>`;
  }
  function change(key,reset=false){
    if(sending)return;
    if(reset){stack=[];query='';filter='all';}
    else if(key===route)return;
    else stack.push({key:route,y:window.scrollY});
    if(key==='subscribe')submitted=false;
    route=key;draw();
  }
  function previous(){
    if(sending||!stack.length)return;
    const before=stack.pop();route=before.key;draw(before.y);
  }
  function toggle(key){
    if(!get(key))return;
    if(saved.has(key))saved.delete(key);else saved.add(key);
    let persistent=true;
    if(!demo)try{localStorage.setItem(storage,JSON.stringify([...saved]));}catch{persistent=false;}
    buzz();
    document.querySelectorAll('[data-save]').forEach(x=>{if(x.dataset.save===key)x.setAttribute('aria-pressed',String(saved.has(key)));});
    if(route==='saved')$('saved').innerHTML=savedBlocks();
    nav();
    note(!persistent?t('Избранное доступно до закрытия','Saved for this session'):saved.has(key)?t('Добавлено в избранное','Added to favourites'):t('Удалено из избранного','Removed from favourites'));
  }
  function cover(){
    const work=get('shows');
    return `<article class="hero" id="cover">
      <img id="photo" data-photo="${photos[photo]}" src="${img(photos[photo])}" alt="${get(photos[photo]).title}">
      <span class="badge">12+</span>${love(work.key)}
      <div class="hero-copy"><div class="kicker">${t('Вечер современного танца','Contemporary dance')}</div>
        <h1><button class="hero-title" data-go="shows">${esc(work.title)}</button></h1>
        <div class="row"><button class="textlink" data-go="shows">${t('О спектакле','About the show')} ${icon('arrow')}</button>
          <div class="slide-dots" aria-hidden="true">${photos.map((_,i)=>`<span class="${photo===i?'on':''}"></span>`).join('')}</div>
          <div class="arrows"><button class="round" data-act="left" aria-label="${t('Предыдущий кадр','Previous image')}">${icon('left')}</button>
            <button class="round" data-act="right" aria-label="${t('Следующий кадр','Next image')}">${icon('right')}</button></div>
        </div>
      </div>
    </article>`;
  }
  function slide(n){
    if(!$('photo'))return;
    photo=(photo+n+photos.length)%photos.length;
    $('photo').src=img(photos[photo]);$('photo').alt=get(photos[photo]).title;$('photo').dataset.photo=photos[photo];
    document.querySelectorAll('.slide-dots span').forEach((el,i)=>el.classList.toggle('on',i===photo));
    buzz();
  }
  function trip(){
    return `<section class="trip"><div class="heading"><h2>${t('Три части вечера','Three pieces')}</h2>
      <button class="textlink" data-tab="works">${t('Весь репертуар','All shows')} ${icon('arrow')}</button></div>
      <div class="pieces">${photos.map((key,i)=>`<button class="piece" data-go="${key}">
       <img loading="lazy" src="${img(key)}" alt="">
       <span class="caption"><span><span class="kicker">${t('Часть','Part')} 0${i+1}</span>${esc(get(key).title)}</span>${icon('arrow')}</span></button>`).join('')}</div></section>`;
  }
  function home(){
    return `<div class="spread">${cover()}<section class="agenda">
      <div class="heading"><h2>${t('Ближайшие показы','Upcoming shows')}</h2><button class="round" data-act="sync" aria-label="${t('Обновить афишу','Refresh schedule')}">${icon('refresh')}</button></div>
      <div id="schedule" aria-live="polite"></div>${opt()}</section></div>${trip()}`;
  }
  function card(row){
    const c=row.copy,when=date(row.start,{hour:'2-digit',minute:'2-digit'})+t(' МСК',' MSK');
    const venue=[...new Set([c.city,c.venue].filter(Boolean))].join(' · ');
    const day=date(row.start,{day:'2-digit'}),month=date(row.start,{month:'short'}).replace(/\.$/,'');
    const year=date(row.start,{year:'numeric'}),yearTag=year===date(Date.now(),{year:'numeric'})?'':' '+year;
    return `<article class="event">
      <div class="date"><b>${day}</b>${month}${yearTag}</div>
      <div class="event-body"><h3>${esc(c.title)}</h3>
        <small>${esc([when,venue].filter(Boolean).join(' · '))}</small>
        ${!row.url||row.moved?`<small class="state">${esc(row.caption)}</small>`:''}
        ${row.url?`<div class="datebar"><span class="price">${esc(c.price)}</span>
        <button class="cta" data-buy="${esc(row.id)}">${icon('ticket')}${t('Купить','Tickets')} ${icon('out')}</button></div>`:''}
      </div>
    </article>`;
  }
  function events(){
    if(!feed)return [];
    return KAfisha.parse(feed,Date.now(),language);
  }
  function mountEvents(){
    if(!$('schedule'))return;
    let rows=[];
    try{rows=events();}catch{feed=null;feedMode='failed';}
    const msg=feedMode==='loading'?t('Загружаем афишу…','Checking dates…'):
      feedMode==='off'?t('Расписание и билеты у «Аэлиты»','Schedule and tickets at AELITA'):
      feedMode==='failed'?t('Сейчас не удаётся сверить даты','Unable to confirm dates'):
      t('Новые даты скоро объявим','New dates will be announced here');
    $('schedule').innerHTML=rows.length?rows.map(card).join(''):
      `<div class="empty"><h3>${msg}</h3>${feedMode!=='loading'?link(partnerPage(),t('Открыть афишу','Open schedule'),'primary'):''}</div>`;
    if(rows.some(x=>x.url))$('schedule').insertAdjacentHTML('beforeend',`<div class="seller">${t('Билеты продаёт «Аэлита»','Tickets sold by AELITA')}${demo?t(' · Даты и цены тестовые',' · Sample dates and prices'):''}</div>`);
    if(rows.length&&rows.every(x=>!x.url))$('schedule').insertAdjacentHTML('beforeend',link(partnerPage(),t('Афиша «Аэлиты»','AELITA schedule'),'textlink'));
  }
  async function pull(){return KAfisha.load(api);}
  async function sync(manual=false){
    if(running)return;
    clearTimeout(timer);
    if(!demo&&!isScript(api)){feedMode='off';mountEvents();if(manual)note(t('Даты доступны на странице «Аэлиты»','Check dates on AELITA'));return;}
    const current=++epoch;
    running=true;
    try{
      const data=await pull();
      if(current!==epoch)return;
      KAfisha.parse(data,Date.now(),language);
      feed=data;feedMode='ready';
      if(manual)note(t('Афиша обновлена','Schedule updated'));
    }catch{if(current===epoch){feed=null;feedMode='failed';}}
    finally{
      if(current===epoch){running=false;mountEvents();plan();}
    }
  }
  function plan(){
    clearTimeout(timer);
    let rows=[];
    try{rows=events();}catch{feed=null;feedMode='failed';mountEvents();}
    const now=Date.now();
    const next=feed?Math.min(now+90000,feed.checked+149000,...rows.flatMap(r=>r.url?[r.end,r.until]:[r.end])):now+60000;
    timer=setTimeout(()=>{if(!document.hidden){mountEvents();sync();}},Math.max(500,next-now));
  }
  function offline(){
    if(demo)return;
    clearTimeout(timer);running=false;epoch++;feed=null;feedMode='failed';mountEvents();
  }
  function visit(url,isPurchase=false){
    if(demo){note(isPurchase?t('Демо · Оплата отключена','Demo · Payments disabled'):t('Демо · Внешние ссылки отключены','Demo · External links disabled'));return;}
    const u=new URL(url);
    if(u.protocol!=='https:'||!['koroche-dance.ru','aelita-production.ru','yulia-bychkova.ru','vk.com','t.me'].includes(u.hostname))return;
    if(supports('6.1')){
      try{if(u.hostname==='t.me')tg.openTelegramLink(u.href);else tg.openLink(u.href);return;}catch{}
    }
    window.open(u.href,'_blank','noopener,noreferrer');
  }
  function buy(id){
    let row;
    try{row=events().find(r=>r.id===id);}catch{}
    if(!row?.url||(!demo&&navigator.onLine===false)){
      if(navigator.onLine===false)offline();else {mountEvents();sync();}note(t('Проверяем доступность. Попробуйте ещё раз.','Checking availability. Try again.'));return;
    }
    const u=new URL(row.url);
    u.searchParams.set('utm_source','koroche_mini');u.searchParams.set('utm_medium','telegram');
    visit(u.href,true);
  }
  function entry(r){
    const label=r.part?t('Часть ','Part ')+'0'+r.part:r.year;
    return `<div class="entry"><button class="entry-main" data-go="${r.key}"><small>${label}${r.archive?t(' · Архив',' · Archive'):''}</small>${esc(r.title)}<span>${esc(r.about)}</span></button>${love(r.key)}</div>`;
  }
  const normalized=s=>s.toLowerCase().replace(/ё/g,'е').trim();
  function filterResults(){
    const list=items().filter(i=>(!i.part||!!normalized(query))&&(filter==='all'||(filter==='archive')===!!i.archive)&&normalized(i.title+' '+i.about+' '+i.year).includes(normalized(query)));
    $('results').innerHTML=list.map(entry).join('')||`<div class="empty"><p>${t('Ничего не найдено','No results')}</p><button class="outline" data-act="reset">${t('Сбросить фильтры','Clear filters')}</button></div>`;
  }
  function works(){
    return `<section class="page"><div class="heading tall"><h1>${t('Репертуар','Repertoire')}</h1></div>
      <label class="box">${icon('search')}<input type="search" id="search" value="${esc(query)}" aria-label="${t('Поиск','Search')}" placeholder="${t('Название или год','Title or year')}"></label>
      <div class="switches">${[['all',t('Все','All')],['current',t('Спектакли','Shows')],['archive',t('Архив','Archive')]].map(([k,l])=>`<button data-filter="${k}" aria-pressed="${k===filter}">${l}</button>`).join('')}</div><div id="results"></div>${trip()}</section>`;
  }
  function savedBlocks(){
    return saved.size?[...saved].reverse().map(key=>entry(get(key))).join(''):
      `<div class="empty"><h3>${t('Здесь будут ваши спектакли','Your saved shows will appear here')}</h3><p>${t('Нажмите на сердце рядом с названием. Избранное хранится на этом устройстве.','Tap a heart next to a show. Your favourites stay on this device.')}</p>
      <button class="primary" data-tab="works">${t('Смотреть репертуар','Browse repertoire')}${icon('arrow')}</button></div>`;
  }
  function detail(r){
    const key=r.key==='shows'?photos[0]:r.part?r.key:'';
    return `<section class="page">
     <div class="heading">${back()}${love(r.key)}</div>
     ${key?`<img class="poster" data-photo="${key}" src="${img(key)}" alt="${esc(r.title)}">`:''}
     <div class="kicker">${r.part?t('Археология человеческого','Archaeology of the Human')+' · 0'+r.part+' / 03':r.year}${r.archive?t(' · Архив',' · Archive'):''}</div>
     <h1>${esc(r.title)}</h1><p>${esc(r.about)}</p>
     ${(r.credits||[]).map(([k,v])=>`<div class="info"><small>${esc(k)}</small>${esc(v)}</div>`).join('')}
     <div class="switches"><button class="primary" data-tab="home">${icon('ticket')}${t('Афиша и билеты','Schedule and tickets')}</button></div>
     <div class="links">${link(site(r.key+'/'),t('Страница спектакля','Production page'))}</div>
     ${r.key==='shows'?trip():''}
     <div class="block">${opt()}</div></section>`;
  }
  function about(){
    return `<section class="page"><div class="heading tall"><h1>${t('Компания','The company')}</h1></div>
    <p>${t('«Короче» — танцевальная компания Юлии Бычковой. С 2020 года создаёт спектакли в Калуге и Санкт-Петербурге.','Founded by Yulia Bychkova in 2020, {koroche} is a contemporary dance company based in Kaluga and Saint Petersburg.')}</p>
    <div class="links">${link(contact(),t('Написать команде','Message the team'))}${link('https://t.me/koroche_dance','Telegram')}${link('https://vk.com/koroche_dance',t('ВКонтакте','VK'))}
    <a href="mailto:aelita.production@yandex.ru">aelita.production@yandex.ru ${icon('out')}</a>
    <a href="tel:+79605151690">+7 960 515-16-90 ${icon('out')}</a>
    ${link(site(''),t('Сайт компании','Company website'))}${link('https://yulia-bychkova.ru/'+t('','en/')+'?utm_source=koroche_mini&utm_medium=telegram&utm_campaign=programme&utm_content=about',t('Сайт Юлии Бычковой','Yulia Bychkova’s website'))}${link(partnerPage(),t('Билеты · «Аэлита»','Tickets · AELITA'))}
    ${link(site('privacy/'),t('Конфиденциальность','Privacy policy'))}</div><div class="block">${opt()}</div></section>`;
  }
  function subscribe(){
    const intro=`<section class="page form"><div class="heading">${back()}</div>`;
    if(submitted)return intro+`<h1>${t('Заявка принята','Request received')}</h1><p>${demo?t('Демо · Контакты никуда не отправлены.','Demo · No contact details were sent.'):t('Мы получили ваши контакты для анонсов новых дат.','We received your request for announcements.')}</p><button class="primary" data-tab="home">${t('Вернуться к афише','Back to schedule')}</button></section>`;
    const start=intro+`<h1>${t('Новые даты','New dates')}</h1><p>${t('Оставьте контакты, чтобы узнать о следующих показах.','Leave your contact details for future show announcements.')}</p>`;
    if(!demo&&!isScript(MINI_CRM_URL))return start+`<div class="links">${link(site('tickets/#subscribe'),t('Оставить заявку на сайте','Sign up on the website'))}${link(contact(),t('Написать в Telegram','Contact us on Telegram'))}</div></section>`;
    return start+`${demo?`<p class="demo-note">${t('Демо · Введите вымышленные данные.','Demo · Use fictional data.')}</p>`:''}
    <form id="request" novalidate>
      <label for="name">${t('Имя','Name')}</label><input id="name" name="name" maxlength="120" required autocomplete="given-name">
      <label for="phone">${t('Телефон','Phone')}</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="28" required placeholder="+7">
      <label for="email">${t('Почта, по желанию','Email, optional')}</label><input id="email" name="email" autocomplete="email" type="email" maxlength="180">
      <input hidden type="text" name="website" tabindex="-1" autocomplete="off">
      <label class="agree"><input id="consent" type="checkbox" required><span>${t('Согласен на обработку персональных данных по ','I agree to the processing of my data under the ')}<a target="_blank" rel="noopener noreferrer" href="${site('privacy/')}">${t('политике конфиденциальности','privacy policy')}</a></span></label>
      <p role="alert" id="fault"></p><button class="primary wide" type="submit">${t('Подписаться','Sign up')}</button>
      ${link(contact(),t('Связаться с командой','Contact the team'),'textlink')}</form></section>`;
  }
  async function submitLead(data){
    const r=await fetch(MINI_CRM_URL,{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(16000),body:JSON.stringify(data)});
    return r.ok&&(await r.json()).ok===true;
  }
  async function send(ev){
    ev.preventDefault();
    if(sending||(!demo&&!isScript(MINI_CRM_URL)))return;
    const form=ev.target,fault=$('fault'),button=form.querySelector('button');
    const data={action:'crmIntake',source:'mini',name:$('name').value.trim(),phone:$('phone').value.trim(),email:$('email').value.trim(),lang:language.toUpperCase(),consent:$('consent').checked,website:form.elements.website.value};
    function invalid(k,msg){fault.textContent=msg;$(k).focus();}
    if(!data.name)return invalid('name',t('Укажите имя.','Enter your name.'));
    if(!/^[+()\d .-]+$/.test(data.phone)||!/^\d{10,15}$/.test(data.phone.replace(/\D/g,'')))return invalid('phone',t('Проверьте номер телефона.','Check your phone number.'));
    if(data.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))return invalid('email',t('Проверьте почту.','Check your email.'));
    if(!data.consent)return invalid('consent',t('Подтвердите согласие на обработку данных.','Please confirm your consent.'));
    if(data.website)return;
    sending=true;button.disabled=true;button.textContent=t('Отправляем…','Sending…');fault.textContent='';
    try{
      if(!await submitLead(data))throw Error('delivery');
      submitted=true;form.reset();draw();
      if(supports('6.1'))call(tg.HapticFeedback,'notificationOccurred','success');
    }catch{
      fault.textContent=t('Нет подтверждения. Повторите попытку или напишите команде.','No confirmation. Try again or contact the team.');
      button.disabled=false;button.textContent=t('Повторить','Try again');
    }finally{sending=false;}
  }
  function draw(y=0){
    document.documentElement.lang=language;
    document.title=t('{короче} · Афиша','{koroche} · Schedule');
    heading();nav();
    $('stage').innerHTML=route==='home'?home():route==='works'?works():route==='saved'?`<section class="page"><div class="heading tall"><h1>${t('Избранное','Favourites')}</h1></div><div id="saved">${savedBlocks()}</div></section>`:route==='about'?about():route==='subscribe'?subscribe():detail(get(route));
    if(route==='home')mountEvents();
    if(route==='works'){filterResults();$('search').oninput=e=>{query=e.target.value;filterResults();};}
    if($('request'))$('request').onsubmit=send;
    $('stage').focus({preventScroll:true});window.scrollTo(0,y);
  }
  document.addEventListener('click',ev=>{
    const a=ev.target.closest('a');
    if(a){
      if(demo||a.protocol==='https:'){ev.preventDefault();visit(a.href);}
      return;
    }
    const button=ev.target.closest('button');
    if(!button||sending)return;
    const {act,tab,go,save,filter:f,buy:id}=button.dataset;
    if(tab){buzz();change(tab,true);}
    if(go)change(go);
    if(save)toggle(save);
    if(id)buy(id);
    if(f){filter=f;document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(f===b.dataset.filter)));filterResults();}
    if(act==='reset'){query='';filter='all';draw();}
    if(act==='left'||act==='right')slide(act==='left'?-1:1);
    if(act==='lang'){
      const form=$('request'),values=form?['name','phone','email'].map(k=>$(k).value):null;
      language=t('en','ru');try{localStorage.setItem(langKey,language)}catch{}try{const u=new URL(location.href);u.searchParams.set('lang',language);history.replaceState(history.state,'',u)}catch{}query='';draw(window.scrollY);
      if(values)values.forEach((v,i)=>{$(['name','phone','email'][i]).value=v;});
    }
    if(act==='back')previous();
    if(act==='sync')sync(true);
  });
  let touch=null;
  document.addEventListener('touchstart',ev=>{touch=ev.target.closest('#cover')&&ev.touches.length===1?ev.touches[0]:null;},{passive:true});
  document.addEventListener('touchend',ev=>{
    if(!touch||!ev.changedTouches.length)return;
    const dx=ev.changedTouches[0].clientX-touch.clientX,dy=ev.changedTouches[0].clientY-touch.clientY;touch=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)slide(dx>0?-1:1);
  },{passive:true});
  window.addEventListener('keydown',ev=>{if(ev.key==='Escape')previous();});
  const resume=()=>{if(!document.hidden){mountEvents();sync();}};
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('online',resume);
  window.addEventListener('offline',offline);
  window.addEventListener('pageshow',ev=>{if(ev.persisted)resume();});
  if(supports('6.1'))call(tg.BackButton,'onClick',previous);
  if(supports('6.9'))call(tg,'setHeaderColor','#ffffff');
  if(supports('6.1'))call(tg,'setBackgroundColor','#ffffff');
  if(supports('7.10'))call(tg,'setBottomBarColor','#ffffff');
  if(supports('8.0'))call(tg,'onEvent','activated',resume);
  draw();call(tg,'ready');call(tg,'expand');sync();
})();
