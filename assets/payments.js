/* Короче · Только навигация в кассу AELITA. Здесь нет API создания платежей. */
var AFISHA_API_URL = '';
window.KAfisha = (function(){
  'use strict';
  let en=document.documentElement.lang==='en',lang=en?'en':'ru',locale=en?'en-GB':'ru-RU';
  const root=document.getElementById('events-list'),board=document.getElementById('ticket-monitor');
  const current=document.getElementById('live-events');
  const fallback=document.getElementById('feed-status');
  const saleLabels=en=>({
    outage:en?'Booking temporarily unavailable':'Покупка временно недоступна',
    canceled:en?'Cancelled':'Показ отменён',sold_out:en?'Sold out':'Все билеты проданы',
    closed:en?'Booking closed':'Продажа закрыта',verify:en?'Check with AELITA':'Уточните у «Аэлиты»',
    open:en?'Booking open':'Продажа открыта'
  });
  const labels=()=>({
    loading:en?'Checking the schedule…':'Проверяем расписание…',
    empty:en?'No upcoming performances yet. Subscribe for new dates.':'Ближайших показов пока нет. Оставьте заявку, чтобы узнать о новых датах.',
    error:en?'Unable to confirm dates. Check the AELITA schedule.':'Не удалось проверить даты. Сверьтесь с афишей «Аэлиты».',
    off:board?'Подключите адрес /exec для афиши. До подключения на сайте доступна ссылка на «Аэлиту».':
      en?'AELITA handles ticket sales. Check their schedule for current dates.':'Билеты продаёт «Аэлита». Ближайшие даты смотрите в её афише.'
  });
  const dt=(ts,options)=>new Intl.DateTimeFormat(locale,{timeZone:'Europe/Moscow',...options}).format(ts);
  const el=(tag,cls,value)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(value)x.textContent=value;return x;};
  let lastMode='';
  let timer=0,expiry=0,seq=0,last=null,pending=false,started=false;
  function salesLink(id,en){
    if(!/^[a-z0-9][a-z0-9_-]{0,119}$/i.test(id))throw Error('id');
    return 'https://aelita-production.ru/'+(en?'en/':'')+'tickets-buy/?performance='+encodeURIComponent(id)+'&utm_source=koroche_site&utm_medium=referral&utm_campaign=site&utm_content=tickets';
  }
  function parse(data,now,language=lang){
    const en=language==='en',state=saleLabels(en);
    if(!data || data.schema!=='koroche.afisha/v1'||!Number.isFinite(data.checked)||data.checked<now-150000||data.checked>now+90000||
       !Array.isArray(data.events)||data.events.length>250)throw Error('feed');
    const seen=new Set(),out=[];
    for(const e of data.events){
      if(!e||typeof e.id!=='string'||seen.has(e.id)||!Object.hasOwn(state,e.state)||!Number.isFinite(e.start)||
         !Number.isFinite(e.end)||e.end<=e.start||!Number.isFinite(e.until)||!e[language]||typeof e[language].title!=='string'||!e[language].title.trim())throw Error('event');
      seen.add(e.id);
      if(e.end<=now)continue;
      const link=salesLink(e.id,en);
      const status=e.state==='open'&&e.until<=now?'closed':e.state;
      const copy=e[language];
      out.push({...e,copy,status,url:status==='open'?link:'',caption:(e.moved?(en?'Rescheduled · ':'Перенос · '):'')+state[status]});
    }
    return out.sort((a,b)=>a.start-b.start);
  }
  function eventNode(e){
    const row=el('article','event auto-event'),when=el('div','ev-date',dt(e.start,{day:'2-digit',month:'2-digit'}).replace('/','.'));
    when.append(el('small','',dt(e.start,{year:'numeric'})+' · '+dt(e.start,{hour:'2-digit',minute:'2-digit'})+(en?' MSK':' МСК')));
    const detail=el('div','ev-info'),btns=el('div','ev-actions');
    const venue=[...new Set([e.copy.city,e.copy.venue].filter(Boolean))].join(' · ');
    detail.append(el('h3','',e.copy.title),el('p','',venue),el('p','fest',[e.caption,e.url?e.copy.price:''].filter(Boolean).join(' · ')));
    if(e.url){
      const buy=el('a','btn btn-solid',en?'Tickets at AELITA ↗':'Купить в «Аэлите» ↗');
      buy.href=e.url;buy.rel='noopener noreferrer';buy.target='_blank';
      buy.addEventListener('click',ev=>{
        const now=Date.now();
        if(!last||now>=Math.min(e.until,e.end,last.checked+150000)){
          ev.preventDefault();render('loading');refresh();
        }
      });
      btns.append(buy);
    }else{
      const opt=el('a','btn btn-line',en?'Get new dates':'Узнать о новых датах');
      opt.href='#subscribe';btns.append(opt);
    }
    row.append(when,detail,btns);return row;
  }
  function render(mode,data){
    clearTimeout(expiry);
    const now=Date.now(),events=data?parse(data,now):[],open=events.filter(e=>e.url).length;
    last=data||null;lastMode=mode;
    const message=labels()[mode]||(events.length?'':labels().empty);
    if(board){
      const badge=board.querySelector('.tag');
      badge.className='tag '+(mode==='error'?'late':data?'good':'');
      badge.textContent=data?(en?'Updated at ':'Обновлено в ')+dt(data.checked,{hour:'2-digit',minute:'2-digit'})+(en?' MSK':' МСК'):
        mode==='off'?(en?'Sync off':'Без синхронизации'):mode==='error'?(en?'Offline':'Нет связи'):(en?'Updating':'Обновление');
      const rows=board.querySelector('[data-sales]');
      rows.replaceChildren();
      if(events.length){
        rows.append(el('p','', (en?'Scheduled · ':'Показов в афише · ')+events.length+(en?'   /   On sale · ':'   /   В продаже · ')+open));
        for(const e of events){
          const item=el('div','mini'),block=el('div');
          block.append(el('strong','',e.copy.title),el('small','',[dt(e.start,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),e.copy.city,e.url&&e.copy.price].filter(Boolean).join(' · ')));
          item.append(block,el('span','tag '+(e.url?'good':''),e.caption));rows.append(item);
        }
      }else rows.append(el('p','',data?(en?'No upcoming performances.':'Ближайших показов в афише компании нет.'):message));
    }
    if(root && current){
      current.replaceChildren(...events.map(eventNode));
      root.querySelector('.no-events').hidden=!!events.length;
      fallback.textContent=message;
      const top=document.querySelector('.hero-btns a');
      if(top){
        top.href=events.length?'#events-list':'#subscribe';
        top.textContent=events.length?(en?'Upcoming shows ↓':'Ближайшие показы ↓'):(en?'Get new dates ↓':'Узнать о новых датах ↓');
      }
    }
    if(data){
      const deadline=Math.min(data.checked+150000,...events.flatMap(e=>e.url?[e.end,e.until]:[e.end]));
      expiry=setTimeout(()=>{if(Date.now()>=data.checked+150000){render('error');refresh();}else render('',data);},Math.max(1,deadline-now+10));
    }
  }
  async function load(url){
    const reply=await fetch(url+'?afisha=1',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(14000)});
    if(!reply.ok)throw Error('feed');
    return reply.json();
  }
  async function refresh(){
    if(!root&&!board||pending)return;
    started=true;clearTimeout(timer);
    const url=AFISHA_API_URL || (board&&typeof ADMIN_API_URL==='string'?ADMIN_API_URL:'') ||
      (root&&typeof CRM_INTAKE_URL==='string'?CRM_INTAKE_URL:'');
    if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)&&!(board&&url==='https://koroche-admin.kostyamoshnikov.workers.dev/')){render('off');return;}
    pending=true;
    const run=++seq;
    if(!last)render('loading');
    try{
      const data=await load(url);
      if(run===seq)render('',data);
    }catch(_){if(run===seq)render('error');}
    finally{if(run===seq){pending=false;timer=setTimeout(()=>{if(!document.hidden)refresh();},90000);}}
  }
  function stop(){started=pending=false;seq++;clearTimeout(timer);clearTimeout(expiry);last=null;}
  if(board)document.addEventListener('koroche:language',()=>{
    en=document.documentElement.lang==='en';lang=en?'en':'ru';locale=en?'en-GB':'ru-RU';
    if(started){try{render(lastMode,last);}catch{render('loading');refresh();}}
  });
  if(root&&current)refresh();
  document.addEventListener('visibilitychange',()=>{if(started&&!document.hidden)refresh();});
  window.addEventListener('pageshow',ev=>{if(started&&ev.persisted)refresh();});
  window.addEventListener('online',()=>{if(started)refresh();});
  window.addEventListener('offline',()=>{if(started){stop();started=true;render('error');}});
  return {refresh,stop,parse,load};
})();
