/* Короче · CRM. Общая сессия с кабинетом. Данные записываются только сервером. */
'use strict';
window.KCRM = (() => {
  const names={leads:'Заявки',contacts:'Контакты',orgs:'Организации',projects:'Проекты',deals:'Сделки',tasks:'Задачи',journal:'Журнал'};
  const one={leads:'Заявка',contacts:'Контакт',orgs:'Организация',projects:'Проект',deals:'Сделка',tasks:'Задача'};
  const status={
    contacts:['Новый','На связи','Постоянный','Пауза'], orgs:['Новая','Переговоры','Партнёр','Пауза'],
    projects:['План','В работе','Подтверждён','Завершён','Отменён'], deals:['Запрос','Предложение','Переговоры','Согласовано','Отказ'],
    tasks:['К выполнению','В работе','Готово'],leads:['Новая','Разобрана']
  };
  const labels={name:'Название',status:'Статус',group:'Категория',city:'Город',phone:'Телефон',email:'Электронная почта',org:'Организация',project:'Проект',contact:'Контакт',place:'Площадка',date:'Срок',deal:'Сделка',amount:'План, ₽',owner:'Ответственный',source:'Источник',description:'Комментарий'};
  const keys={
    contacts:'group phone email city org project source',orgs:'group city phone email',projects:'date place city org contact',
    deals:'amount date org contact project',tasks:'date project deal org contact',leads:'phone email source contact'
  };
  const link={project:'projects',org:'orgs',contact:'contacts',deal:'deals'};
  const errorsLocal={
    crm_separate:'Для CRM укажите отдельную закрытую таблицу. Таблица отзывов не подходит.',
    crm_invalid:'Проверьте название и заполнение полей.',crm_missing:'Укажите CRM_SHEET_ID в настройках Apps Script и обновите данные.',
    crm_changed:'Карточка изменилась. Скопируйте свой текст, закройте окно и обновите список.',crm_schema:'Проверьте заголовки таблицы CRM.',
    crm_phone:'Проверьте номер телефона.',crm_email:'Проверьте адрес почты.',crm_date:'Укажите корректную дату.',
    crm_link:'Проверьте связи. Проекты задачи и сделки должны совпадать.',crm_amount:'Проверьте сумму. Допустимо до двух знаков после запятой.',
    crm_duplicate:'Контакт с таким телефоном или почтой уже есть. Проверьте также архив.',
    crm_ambiguous:'Есть несколько совпадений или контакт в архиве. Сначала сверьте карточки.',
    server_error:'Сервер не подтвердил запись. Обновите список перед повтором.'
  };
  const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
  const val=(id)=>$(id)?.value||'';
  const date=d=>d?new Date(d).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short',year:'numeric'}):'';
  const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date());
  const money=n=>Number(n||0).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
  const num=p=>String(p||'').replace(/\D/g,'').replace(/^8(?=\d{10}$)/,'7').replace(/^(\d{10})$/,'7$1');
  const error=r=>errorsLocal[r.error]||errors[r.error]||'Операция не подтверждена. Обновите список.';
  const fields=t=>['name','status',...keys[t].split(' '),'owner','description'];
  const label=(t,k)=>k==='name'&&['contacts','leads'].includes(t)?'Имя':k==='date'&&t==='projects'?'Дата проекта':labels[k];
  const path=r=>'#crm/'+r.type+'/'+encodeURIComponent(r.id);
  const a=(r,title)=>`<a ${r.managed?"":"data-user-text"} href="${path(r)}">${esc(title||r.name)}</a>`;
  const btn=(act,text,css='')=>`<button type="button" class="button ${css}" data-do="${act}">${text}</button>`;
  const opts=(arr,v='')=>arr.map(x=>{const [key,text]=Array.isArray(x)?x:[x,x];return `<option value="${esc(key)}" ${key===v?'selected':''}>${esc(text)}</option>`;}).join('');
  let rows=[],type='contacts',id='',role='',actor='',busy=false,ready=false,loadingCrm=false,seq=0,mode='active',filter={},page=0;
  let index=new Map(), problem='', overdueOnly=false;
  const category=()=>Object.hasOwn(names,type)?type:'contacts';
  const limited=()=>!!role&&role!=='owner';
  const editable=()=>role==='owner'||role==='manager';
  const get=(r,k)=>link[k]?index.get(r[k])?.name||'':r[k]||'';
  const active=t=>rows.filter(r=>!r.archived && r.type===t);
  const openTasks=()=>active('tasks').filter(t=>t.status!=='Готово').sort((a,b)=>a.date.localeCompare(b.date));
  const isLate=r=>r.date && r.date<today() && r.type==='tasks' && r.status!=='Готово';
  const tag=r=>`<span class="tag ${isLate(r)?'late':['Готово','Подтверждён','Согласовано','Постоянный','Разобрана'].includes(r.status)?'good':''}">${isLate(r)?'Просрочено':esc(r.status)}</span>`;
  const detail=r=>[r.group,get(r,'org'),get(r,'project'),r.city,r.source,r.type==='deals'&&r.amount?money(r.amount):'',r.type==='contacts'&&(r.phone||r.email)].filter(Boolean).join(' · ');
  function reset(){
    seq++; rows=[];index.clear();role=actor=problem=id='';ready=busy=loadingCrm=false;filter={};page=0;mode='active';overdueOnly=false;
    for(const k of ['crm-tools','crm-body','crm-dash','crm-report','actor','crm-status','crm-dialog'])$(k).replaceChildren();
    if($('crm-dialog').open)$('crm-dialog').close();
  }
  function identity(result){
    role=result.role||'owner';actor=result.actor||'Владелец';
    $('actor').textContent=actor+' · '+({owner:'Администратор',manager:'Менеджер',viewer:'Просмотр'}[role]);
    document.querySelectorAll('[data-owner],.sections a[href="#reviews"],.sections a[href="#site"],.sections a[href="#reports"]').forEach(el=>el.hidden=limited());
    if(limited() && !['overview','crm'].includes(activeView))location.hash='overview';
    else navigate(activeView);
  }
  function navigate(view){
    if(view!=='crm')id='';
    if(!busy && !loadingCrm && ready)message('crm-status');
    const parts=location.hash.slice(1).split('/');
    let pinned='contacts';
    try{pinned=localStorage.getItem('koroche_crm_start')||pinned;}catch{}
    const next=parts[0]==='crm'?parts[1]||'contacts':pinned;
    const valid=Object.hasOwn(names,next)?next:'contacts';
    if(view==='crm'){
      if(type!==valid){filter={};mode='active';page=0;overdueOnly=false;}
      type=valid;
      id=parts[0]==='crm' && /^[\w-]+$/.test(parts[2]||'')?parts[2]:'';
    }
    const selected=view==='crm'?'#crm/'+category():'#'+view;
    document.querySelectorAll('.sections a').forEach(el=>{
      if(el.hash===selected)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
    });
    $('desk-title').textContent=view==='crm'?names[type]:({overview:'Обзор',reviews:'Отзывы',reports:'Отчёты',site:'Редактор'}[view]||'Команда');
    if($('crm-dialog').open && !busy)$('crm-dialog').close();
    $('nav-label').textContent=$('desk-title').textContent;
    $('nav-open').setAttribute('aria-expanded','false');
    if(view==='crm')render();
    const d=new Date().toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'long',timeZone:'Europe/Moscow'});
    $('overview-heading').textContent=d[0].toUpperCase()+d.slice(1);
    window.scrollTo({top:0,behavior:'instant'});
  }
  async function refresh(){
    if(busy||loadingCrm)return;
    const ticket=++seq;loadingCrm=true;
    if(!ready)$('crm-dash').textContent='Загружаем CRM…';
    message('crm-status','Загружаем…');
    const r=await request('crmList');
    if(ticket!==seq)return;
    loadingCrm=false;
    ready=!!r.ok && Array.isArray(r.rows);
    problem=ready?'':error(r);
    rows=ready?r.rows:[];
    index=new Map(rows.map(row=>[row.id,row]));
    message('crm-status',problem,!!problem);
    update();
  }
  function update(){
    if(!ready){
      $('crm-dash').innerHTML=`<div class="panel">${esc(problem||'Загружаем данные…')}</div>`;
      $('crm-report').replaceChildren();
    }else{
      const tasks=openTasks(),leads=active('leads').filter(r=>r.status==='Новая');
      const metrics=[['leads','Новые заявки',leads.length],['contacts','Контакты',active('contacts').length],['projects','Проекты в работе',active('projects').filter(r=>!['Завершён','Отменён'].includes(r.status)).length],['tasks','Открытые задачи',tasks.length]];
      const tiles=metrics.map(([k,t,n])=>`<a class="stat" href="#crm/${k}"><span>${t}</span><b>${n}</b><i>↗</i></a>`).join('');
      const upcoming=tasks.slice(0,5).map(r=>`<div class="mini"><div>${a(r)}<small>${esc([get(r,'project'),r.owner].filter(Boolean).join(' · '))}</small></div><span class="tag ${isLate(r)?'late':''}">${r.date===today()?'Сегодня':date(r.date)}</span></div>`).join('');
      const recent=historyItems(rows).slice(0,4);
      $('crm-dash').innerHTML=`<div class="stat-grid">${tiles}</div>
        <div class="twocol"><div class="panel"><div class="section-head"><h3>Ближайшие задачи</h3><a href="#crm/tasks">Все →</a></div>${upcoming||'<p class="empty">Открытых задач нет.</p>'}${editable()?btn('new-tasks','＋ Задача'):''}</div>
        <div class="panel"><div class="section-head"><h3>Последние действия</h3><a href="#crm/journal">Журнал →</a></div>${recent.map(r=>miniEvent(r)).join('')||'<p class="empty">Здесь появятся первые записи.</p>'}</div></div>`;
      const deals=active('deals');
      $('crm-report').innerHTML=`<div class="stat-grid">${tiles}</div><div class="panel"><h3>Договорённости по сделкам</h3>${status.deals.map(s=>{const set=deals.filter(r=>r.status===s);return `<div class="mini"><span>${s} · ${set.length}</span><strong>${money(set.reduce((n,r)=>n+Number(r.amount||0),0))}</strong></div>`;}).join('')}<small>Суммы указаны по плану. Оплаты здесь не учитываются.</small></div>`;
    }
    if(activeView==='crm')render();
  }
  function historyItems(all){
    return all.flatMap(r=>(r.history||[]).map(h=>({...h,r}))).sort((a,b)=>b.at.localeCompare(a.at));
  }
  function miniEvent(h){
    return `<div class="mini evt"><div>${a(h.r)}<small ${h.userText?"data-user-text":""}>${esc(h.text)}</small></div><small>${esc(h.actor)} · ${date(h.at)}</small></div>`;
  }
  function selected(){
    const text=(filter.q||'').toLowerCase().trim();
    if(type==='journal')return historyItems(rows).filter(h=>[h.r.name,h.text,h.actor].join(' ').toLowerCase().includes(text));
    return rows.filter(r=>r.type===type && !!r.archived===(mode==='archive') &&
      (!overdueOnly||isLate(r)) && (!filter.s||r.status===filter.s) && (!filter.owner||r.owner===filter.owner) &&
      (!filter.city||r.city===filter.city) && (!filter.project||r.project===filter.project) &&
      (!text||fields(type).map(k=>get(r,k)).concat([r.id]).join(' ').toLowerCase().includes(text)||
      (text.replace(/\D/g,'').length>=3 && num(r.phone).includes(text.replace(/\D/g,'')))))
      .sort((a,b)=>type==='tasks'?(Number(a.status==='Готово')-Number(b.status==='Готово')||a.date.localeCompare(b.date)):b.updated.localeCompare(a.updated));
  }
  function resetFilters(){filter={};page=0;overdueOnly=false;}
  function render(){
    $('crm-tools').replaceChildren();$('crm-body').replaceChildren();
    if(!ready){
      if(problem) message('crm-status',problem,true);
      $('crm-tools').innerHTML=btn('refresh','Обновить');return;
    }
    if(id){renderDetail(index.get(id));return;}
    const journal=type==='journal';
    let extra='';
    if(!journal){
      const select=(key,title,values)=>`<select aria-label="${title}" data-filter="${key}">${opts([['',title],...values],filter[key])}</select>`;
      const uniq=k=>[...new Set(rows.filter(r=>r.type===type).map(r=>r[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
      extra=select('s','Все статусы',status[type]);
      if(uniq('owner').length)extra+=select('owner','Все сотрудники',uniq('owner'));
      if(uniq('city').length)extra+=select('city','Все города',uniq('city'));
      if(uniq('project').length)extra+=select('project','Все проекты',uniq('project').map(k=>[k,index.get(k)?.name||k]));
    }
    $('crm-tools').innerHTML=`<div class="control-line">
      <div class="actions">${journal?'':`<div class="seg">${btn('active','Активные',mode==='active'?'picked':'')}${btn('archive','Архив',mode==='archive'?'picked':'')}</div>`}
      ${type==='tasks'?btn('overdue','Просроченные',overdueOnly?'picked':''):''}</div>
      <div class="actions">${btn('refresh','Обновить')}${!journal&&!limited()?btn('export','Скачать CSV'):''}
      ${!journal&&type!=='leads'&&editable()?btn('new-'+type,'＋ '+one[type],'primary'):''}</div></div>
      <div class="crm-filters"><input type="search" aria-label="Поиск" id="crm-q" placeholder="${journal?'Поиск по журналу':'Поиск по карточкам'}" value="${esc(filter.q)}">${extra}${btn('clear','Сбросить','text-btn')}</div>`;
    $('crm-q').oninput=e=>{filter.q=e.target.value;page=0;drawRows();};
    $('crm-tools').querySelectorAll('[data-filter]').forEach(el=>el.onchange=()=>{filter[el.dataset.filter]=el.value;page=0;drawRows();});
    drawRows();
  }
  function drawRows(){
    const all=selected(), journal=type==='journal';
    const end=Math.max(0,Math.ceil(all.length/30)-1);
    page=Math.min(page,end);
    let list=all.slice(30*page,30*(page+1));
    const head=journal?'':`<div class="rec head"><span>${one[type]}</span><span>Статус</span><span>Ответственный</span><span>${keys[type].includes('date')?'Срок':'Обновлено'}</span><span></span></div>`;
    $('crm-body').innerHTML=`<div class="list-caption"><span role="status">Найдено · ${all.length}</span>${end?`<div class="actions">${page?btn('prev','←'):''} ${page+1} / ${end+1} ${page<end?btn('next','→'):''}</div>`:''}</div>
      <div class="panel records">${list.length?head+list.map(r=>journal?miniEvent(r):`<a class="rec" href="${path(r)}"><div><strong ${r.managed?"":"data-user-text"}>${esc(r.name)}</strong><small>${r.managed?'Автоматически · ':''}${esc(detail(r))}</small></div>
      <span>${tag(r)}</span><span>${esc(r.owner||'Не назначен')}</span><span class="${isLate(r)?'warn':''}">${date(keys[type].includes('date')?r.date:r.updated)||'—'}</span><span aria-hidden="true">→</span></a>`).join(''):'<p class="empty">Нет подходящих записей. Измените условия поиска или откройте другой список.</p>'}</div>`;
    const exp=$('crm-tools').querySelector('[data-do="export"]'); if(exp)exp.disabled=!all.length;
  }
  function matches(r){
    return rows.filter(c=>c.type==='contacts' && c.id!==r.id && ((r.phone&&num(c.phone)===num(r.phone))||(r.email&&r.email.toLowerCase()===c.email?.toLowerCase())));
  }
  function renderDetail(r){
    $('crm-tools').innerHTML=`<a class="back" href="#crm/${type}">← ${names[type]}</a>`;
    if(!r||r.type!==type){$('crm-body').textContent='Карточка не найдена. Вернитесь в список.';return;}
    const edit=editable()&&!r.archived;
    const links=rows.filter(x=>Object.keys(link).some(k=>x[k]===id)||x.lead===id);
    const origin=r.autoSource && index.get(r.autoSource);
    const managed=origin?`<div class="intake">${r.managed?'Автоматическая задача':'Ручное ведение'} · ${a(origin)}${r.managed?'<p>После ручного изменения задача больше не будет обновляться автоматически.</p>':''}</div>`:'';
    const info=fields(type).filter(k=>!['name','status'].includes(k)&&r[k]).map(k=>{
      let value=esc(r[k]);
      if(link[k]&&index.has(r[k]))value=a(index.get(r[k]));
      else if(k==='amount')value=money(r[k]);
      else if(k==='phone')value=`<a href="tel:${r[k].replace(/[^\d+]/g,'')}">${value}</a>`;
      else if(k==='email')value=`<a href="mailto:${encodeURIComponent(r[k])}">${value}</a>`;
      else if(k==='date')value=date(r[k]);
      return `<div><dt>${label(type,k)}</dt><dd ${k==="owner"&&r[k]===actor?"":"data-user-text"}>${value}</dd></div>`;
    }).join('');
    let intake='';
    if(type==='leads' && r.status==='Новая' && edit){
      const found=matches(r);
      intake=`<div class="intake">${found.length?'Совпадения · '+found.map(c=>a(c,c.name+(c.archived?' (архив)':''))).join(', '):'Совпадений по телефону и почте нет.'}
      ${found.length>1||found[0]?.archived?'<p>Сначала сверьте карточки контактов.</p>':btn('accept',found.length?'Связать с контактом':'Создать контакт','primary')}</div>`;
    }
    $('crm-body').innerHTML=`<div class="twocol"><div class="panel profile"><div class="actions">${tag(r)}${r.archived?'Архив':''}</div>
      <h2 ${r.managed?"":"data-user-text"}>${esc(r.name)}</h2><dl>${info}</dl>${intake}${managed}
      <div class="actions">${edit&&type!=='leads'?btn('edit','Изменить','primary'):''}${edit&&type==='tasks'?btn('done',r.status==='Готово'?'Вернуть в работу':'Завершить'):''}
      ${edit&&Object.values(link).includes(type)?btn('new-tasks','＋ Задача'):''}${!limited()?btn('toggle',r.archived?'Восстановить':'В архив'):''}</div>
      ${links.length?'<h3>Связанные карточки</h3>'+links.map(x=>`<div class="mini">${a(x)}<small>${one[x.type]}${x.archived?' · Архив':''}</small></div>`).join(''):''}</div>
      <div class="panel"><div class="section-head"><h3>Журнал касаний</h3>${edit?btn('note','＋ Запись'):''}</div>
      ${r.history.map(h=>`<div class="touch"><small>${date(h.at)} · ${new Date(h.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'})} МСК · ${esc(h.actor)}</small><p ${h.userText?"data-user-text":""}>${esc(h.text)}</p></div>`).join('')}</div></div>`;
  }
  function input(k,t,r){
    const v=r[k]||'', required=['status','name'].includes(k)||(k==='date'&&t==='tasks');
    let control;
    if(k==='status')control=`<select name="status">${opts(status[t],v)}</select>`;
    else if(link[k]){
      const list=rows.filter(x=>x.type===link[k]&&(!x.archived||x.id===v)).map(x=>[x.id,x.name+' · '+(x.city||x.email||x.id.slice(0,6))]);
      control=`<select name="${k}">${opts([['','Без связи'],...list],v)}</select>`;
    }else if(k==='description')control=`<textarea name="description" rows="3" maxlength="2000">${esc(v)}</textarea>`;
    else{
      const kind=({email:'email',phone:'tel',date:'date',amount:'number'})[k]||'text';
      control=`<input type="${kind}" name="${k}" value="${esc(v)}" maxlength="${k==='name'?180:250}" ${k==='amount'?'min="0" max="9999999999.99" step="0.01"':''} ${required?'required':''} ${['owner','group','city'].includes(k)?'list="suggest-'+k+'"':''}>`;
    }
    return `<label class="${k==='description'?'wide':''}">${label(t,k)}${required?' *':''}${control}</label>`;
  }
  function dialog(t,op,r){
    const el=$('crm-dialog'),note=op==='note';
    const record=r?{...r}:{owner:actor};
    if(!r&&t==='tasks'&&id&&index.has(id)){
      const parent=index.get(id);
      for(const k in link)if(link[k]===parent.type)record[k]=id;else if(parent[k])record[k]=parent[k];
    }
    const hints={city:['Калуга','Санкт-Петербург','Москва','Казань'],group:t==='contacts'?['Зритель','Артист','Пресса','Партнёр','Организатор']:['Театр','Фестиваль','Площадка','Агентство'],owner:[actor]};
    el.innerHTML=`<div class="section-head"><h2 id="crm-dlg-title">${note?'Запись в журнал':one[t]}</h2>${btn('close','Закрыть')}</div>
      ${!note&&t==='projects'?'<p>Для подтверждённого проекта с датой CRM поставит проверку площадки накануне.</p>':!note&&t==='deals'?'<p>Укажите срок, чтобы создать напоминание о следующем контакте. Согласование или отказ закроет его.</p>':''}
      <form id="crm-form" autocomplete="off"><div class="fields">${note?'<label class="wide">Результат разговора или заметка<textarea name="note" rows="5" maxlength="2000" required></textarea></label>':fields(t).map(k=>input(k,t,record)).join('')}</div>
      ${Object.entries(hints).map(([k,arr])=>`<datalist id="suggest-${k}">${opts([...new Set(arr.concat(rows.filter(x=>k!=='group'||x.type===t).map(x=>x[k]).filter(Boolean)))])}</datalist>`).join('')}
      <p class="message" id="crm-fail" role="alert"></p><button class="button primary" type="submit">Сохранить</button></form>`;
    el.showModal();
    $('crm-form').onsubmit=async ev=>{
      ev.preventDefault();const data=Object.fromEntries(new FormData(ev.target));
      if(!note&&t==='contacts'){
        const duplicates=matches({...data,id:r?.id});
        if(duplicates.length){message('crm-fail','Уже есть контакт · '+duplicates.map(x=>x.name+(x.archived?' (архив)':'')).join(', '),true);return;}
      }
      await save({op,type:t,id:r?.id,rev:r?.rev,...(note?{note:data.note}:{data})});
    };
  }
  async function save(payload){
    if(busy||loadingCrm||!editable())return;
    const ticket=seq;
    busy=true;const el=$('crm-dialog');
    message(el.open?'crm-fail':'crm-status','Сохраняем…');
    const controls=[...document.querySelectorAll('#crm-dialog :is(button,input,select,textarea):not(:disabled),[data-do]:not(:disabled)')];
    controls.forEach(b=>b.disabled=true);
    const res=await request('crmWrite',payload);
    controls.forEach(b=>b.disabled=false);
    if(ticket!==seq)return;
    busy=false;
    if(!res.ok||!res.changed?.length){message(el.open?'crm-fail':'crm-status',error(res),true);return;}
    if(el.open)el.close();
    res.changed.forEach(r=>index.set(r.id,r));
    rows=[...index.values()];
    const saved=res.changed.find(r=>r.id===payload.id)||res.changed[0];
    message('crm-status','Сохранено');
    update();
    if(location.hash!==path(saved))location.hash=path(saved);
  }
  function exportRows(){
    if(limited()||type==='journal')return;
    const all=selected(),cols=fields(type);
    const cell=x=>'"'+String(x??'').replace(/^(\s*[=+@-]|[\r\n\t])/,"'$1").replaceAll('"','""')+'"';
    const result=[['ID',...cols.map(k=>uiText(label(type,k))),uiText('Архив'),uiText('Обновлено')],...all.map(r=>[r.id,...cols.map(k=>k==='status'||(k==='owner'&&r.owner===actor)?uiText(get(r,k)):get(r,k)),uiText(r.archived?'Да':'Нет'),r.updated])];
    download('\ufeff'+result.map(row=>row.map(cell).join(';')).join('\r\n'),'text/csv;charset=utf-8','koroche-'+type+'.csv');
    message('crm-status','Строк в CSV · '+all.length);
  }
  function act(e){
    const button=e.target.closest('[data-do]');
    if(!button||busy)return;
    const action=button.dataset.do,r=index.get(id);
    if(action==='close')return $('crm-dialog').close();
    if(action==='refresh')return refresh();
    if(action==='export')return exportRows();
    if(action==='next'||action==='prev'){page+=action==='next'?1:-1;drawRows();return;}
    if(action.startsWith('new-'))return dialog(action.slice(4),'save',null);
    if(action==='edit'||action==='note')return dialog(type,action==='edit'?'save':'note',r);
    if(action==='toggle'||action==='done'||action==='accept'){
      const payload={id,rev:r.rev};
      if(action==='toggle')payload.op='archive';
      if(action==='done')Object.assign(payload,{op:'save',data:{status:r.status==='Готово'?'В работе':'Готово'}});
      if(action==='accept')Object.assign(payload,{op:'accept',match:matches(r)[0]?.id||''});
      return save(payload);
    }
    if(action==='overdue'){overdueOnly=!overdueOnly;filter.s='';page=0;}
    else{resetFilters();if(['active','archive'].includes(action))mode=action;}
    render();
  }
  const navButton=document.getElementById('nav-open');
  navButton.onclick=()=>navButton.setAttribute('aria-expanded',String(navButton.getAttribute('aria-expanded')!=='true'));
  document.getElementById('team-sections').addEventListener('click',e=>{
    if(e.target.closest('a'))navButton.setAttribute('aria-expanded','false');
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && navButton.getAttribute('aria-expanded')==='true'){
      navButton.setAttribute('aria-expanded','false');navButton.focus();
    }
  });
  document.addEventListener('click',act);
  document.getElementById('crm-dialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  return {reset,identity,navigate,refresh,limited,pinned(){try{return type===localStorage.getItem('koroche_crm_start');}catch{return false;}},start(){reset();$('actor').textContent='Подключение…';}};
})();
