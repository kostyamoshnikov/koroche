/* {короче}: creative direction prototype v2. No changes to existing forms,
   payment handlers, booking logic, subscriptions or content. */
(() => {
  const root=document.body;
  if (!root || !root.classList.contains('redesign-v2')) return;
  const slug=root.dataset.v2Page||'home';
  const en=root.dataset.v2Language==='en';
  const showPages=['gogol','balalaykmi','prichitaniya','serebryanye-oblaka','tehnika-vozduhoplavaniya','stories','listen','instruction'];
  const pieces=['gender','ierarhiya','ritual'];
  const profiles=['yulia-bychkova','ivan-sachkov','senokosova'];
  const documents=['oferta','visiting-rules','privacy','security-measures','cookies','bot'];
  const texts={
   home:{num:'№ 01',kicker:en?'DANCE / COMPANY':'ТЕЛО / ЯЗЫК / ДВИЖЕНИЕ',photo:'/assets/img/gender.jpg',small:'/assets/img/ritual.jpg',label:en?'CONTEMPORARY DANCE':'СОВРЕМЕННЫЙ ТАНЕЦ'},
   shows:{num:'№ 02',kicker:en?'THREE STATEMENTS':'ТРИ ВЫСКАЗЫВАНИЯ',photo:'/assets/img/ritual.jpg',small:'/assets/img/gender.jpg',label:en?'BODY / TEXT':'ЧЕЛОВЕК / ДВИЖЕНИЕ'},
   tickets:{num:'№ 17',kicker:en?'PERFORMANCES':'ПОКАЗЫ И СОБЫТИЯ',photo:'/assets/img/ierarhiya.jpg',label:en?'REPERTOIRE':'АФИША / РЕПЕРТУАР'},
   gogol:{num:'09',kicker:en?'DREAM / GOGOL':'СОН / ГОГОЛЬ',glyph:'Г',label:en?'A DREAM':'СОН',shape:'dream'},
   balalaykmi:{num:'10',kicker:en?'VOICES / STORIES':'ГОЛОС / ИСТОРИИ',glyph:'Й',label:en?'STORY DANCING':'СТОРИДЭНСИНГ',shape:'voice'},
   prichitaniya:{num:'11',kicker:en?'VOICE / BODY':'ГОЛОС / ТЕЛО',glyph:'Я',label:en?'LAMENT':'ПРИЧИТАНИЯ',shape:'echo'},
   'serebryanye-oblaka':{num:'12',kicker:en?'ARCHIVE / LIGHT':'АРХИВ / ВОЗДУХ',glyph:'О',label:en?'CLOUDS':'ОБЛАКА',shape:'cloud'},
   'tehnika-vozduhoplavaniya':{num:'13',kicker:en?'ARCHIVE / MOVEMENT':'АРХИВ / ТРАЕКТОРИЯ',glyph:'↗',label:en?'FLIGHT':'ПОЛЁТ',shape:'flight'},
   listen:{num:'07',kicker:en?'WORDS / MOVEMENT':'ГОЛОС / ДВИЖЕНИЕ',glyph:'!',label:en?'LISTEN':'ПОСЛУШАЙТЕ',shape:'sound'},
   instruction:{num:'08',kicker:en?'WAY / PATH':'МАРШРУТ / ПОИСК',glyph:'→',label:en?'JOURNEY':'СТРАНСТВИЕ',shape:'route'},
   stories:{num:'06',kicker:en?'EARTH / SKY':'ЗЕМНОЕ / НЕБЕСНОЕ',glyph:'↕',label:en?'BETWEEN':'МЕЖДУ',shape:'film'},
   contacts:{num:'18',kicker:en?'GET IN TOUCH':'НА СВЯЗИ',glyph:'↗',label:en?'LET’S TALK':'ДАВАЙТЕ ГОВОРИТЬ',shape:'signal'}
  };
  const design=texts[slug];
  if(design && slug!=='home'){
    const base = (en?'../../':'../');
    for (const key of ['photo','small']) if(design[key]) design[key]=base+design[key].slice(1);
    const hero=document.querySelector('main>.hero');
    if(hero){
      // Accessible photos are already credited by the page content; these are
      // decorative preview crops, hidden from AT to avoid duplicate reading.
      const art=document.createElement('aside');
      art.className='v2-hero-art '+(design.photo?'v2-hero-photo':'v2-hero-graphic')+' v2-art-'+(design.shape||slug);
      art.setAttribute('aria-hidden','true');
      const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
      if(design.photo){
        art.innerHTML=`<div class="v2-photo-frame"><img src="${design.photo}" alt="" loading="eager" /></div>${design.small?`<div class="v2-photo-inset"><img src="${design.small}" alt="" loading="eager"></div>`:''}<div class="v2-photo-strap">${esc(design.label)}<br>© {КОРОЧЕ}</div><span class="v2-photo-mark">∗</span>`;
      }else{
        art.innerHTML=`<div class="v2-graphic-grid"></div><span class="v2-graphic-glyph">${esc(design.glyph)}</span><div class="v2-graphic-label">${esc(design.label)}<span> / ${design.num}</span></div>`;
      }
      hero.appendChild(art);
      const stamp=document.createElement('div');stamp.className='v2-hero-index';stamp.textContent=`${design.num} / ${design.kicker}`;
      hero.querySelector('.hero-content')?.prepend(stamp);
    }
  }
  // Show parts need independent editorial identity. Number and labels are from
  // each actual page's existing belonging to the Archaeology triptych.
  if(pieces.includes(slug)){
    const hero=document.querySelector('.piece-hero');
    if(hero){
      const lab=document.createElement('div');lab.className='v2-piece-stamp';lab.setAttribute('aria-hidden','true');
      lab.innerHTML=`<strong>${({'gender':'01','ierarhiya':'02','ritual':'03'})[slug]}</strong><span>${en?'ARCHAEOLOGY OF THE HUMAN':'АРХЕОЛОГИЯ ЧЕЛОВЕЧЕСКОГО'}</span>`;
      hero.appendChild(lab);
    }
  }
  if(profiles.includes(slug)){
    document.querySelector('.bio-photo')?.insertAdjacentHTML('beforeend', `<div class="v2-photo-number" aria-hidden="true">${({'yulia-bychkova':'01','ivan-sachkov':'02','senokosova':'03'})[slug]} / ${en?'PEOPLE':'ЛЮДИ'}</div>`);
  }
  if(documents.includes(slug)){
    const content=document.querySelector('.doc-body .wrap');
    if(content){
      const headings=[...content.querySelectorAll('h2')];
      if(headings.length>=3){
        const list=document.createElement('nav');list.className='v2-doc-toc';list.setAttribute('aria-label',en?'Document contents':'Содержание документа');
        const heading=document.createElement('p');heading.textContent=en?'ON THIS PAGE':'В ЭТОМ ДОКУМЕНТЕ';list.appendChild(heading);
        headings.forEach((h,i)=>{let id=h.id||`v2-topic-${i+1}`;h.id=id;let link=document.createElement('a');link.href='#'+id;link.textContent=h.textContent.trim();list.appendChild(link)})
        const frame=document.createElement('div');frame.className='v2-doc-layout';content.parentNode.insertBefore(frame,content);frame.appendChild(list);frame.appendChild(content);
      }
    }
  }
  // Content-specific labels, without inserting false dates, sold-out status or links.
  if(slug==='mentions'){
    document.querySelectorAll('.doc-item.mention').forEach((el,i)=>el.style.setProperty('--mention-index',`"${String(i+1).padStart(2,'0')}"`));
  }
  if(slug==='home'){
    const fig=document.querySelector('.cover');
    if(fig) {
      const photos=[['gender','Гендер','Gender'],['ierarhiya','Иерархия','Hierarchy'],['ritual','Ритуал','Ritual']];
      let n=0;
      const buttons=fig.querySelector('.cover-buttons');
      buttons.hidden=false;
      buttons.querySelectorAll('button').forEach((btn,i)=>btn.addEventListener('click',()=>{
        n=(n+(i?1:2))%3;
        const slide=photos[n], title=slide[en?2:1], img=fig.querySelector('img');
        img.src=(en?'../':'')+'assets/img/'+slide[0]+'.webp';
        img.alt=title;
        fig.querySelectorAll('a').forEach(link=>link.href=slide[0]+'/');
        fig.querySelector('small').textContent='0'+(n+1)+' / 03';
        fig.querySelector('.cover-title span').textContent=title+' ↗';
      }));
    }
    const a=document.querySelector('#repertoire .sec-head');
    if(a){a.insertAdjacentHTML('beforeend',`<span class="v2-section-side" aria-hidden="true">${en?'CATALOGUE / 2020—2026':'КАТАЛОГ / 2020—2026'}</span>`)}
  }
  // Important: deliberately no handlers on subscription, reviews, payments,
  // bot links, install buttons, or sound control. Existing behavior is reused.
})();
