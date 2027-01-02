// ════════ Телефон: док «жидкое стекло» ════════
// Один док на всех экранах, кроме открытого чата. Две страницы, как ярлыки в ОС:
//  • основная — Чаты / Контакты / Музыка / Настройки;
//  • музыка — Главная / Поиск / Медиатека (появляется, когда открыта музыка).
// Выбранная вкладка — «капля», которая перетекает между кнопками с растяжением.
// Свайп по доку влево/вправо — на другую страницу (из музыки — обратно к чатам).
(function(){
  const mob=()=>_compactUI;
  // Единая сетка 24 × 24. Обводка остаётся чёткой при подъёме линзы.
  const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
  const ICO={
    chats:icon('<path class="sdk-solid" d="M21.5 11.2c0 4.7-4.1 8.3-9.5 8.3-1.3 0-2.6-.2-3.8-.6L3 21l1.5-4.7c-1.3-1.4-2-3.1-2-5.1C2.5 6.6 6.8 3 12 3s9.5 3.6 9.5 8.2Z"/>'),
    contacts:icon('<circle cx="9.2" cy="7.5" r="3.9"/><path d="M2 19.2c0-3.4 3.7-5.3 7.2-5.3s7.3 1.9 7.3 5.3c0 .9-.6 1.3-1.6 1.3H3.5c-1 0-1.5-.4-1.5-1.3Zm14-15c3.9.4 4.5 6.2.3 7m1.8 3c2.4.7 4 2.2 4 4.6 0 .9-.6 1.3-1.5 1.3H20"/>'),
    music:icon('<path d="M9 17.4V6.8q0-1.4 1.3-1.7L19 3.2q1.2-.3 1.2.9v11.2M9 9l11.2-2.4"/><g fill="currentColor" stroke="none"><ellipse cx="6.4" cy="18.2" rx="3.7" ry="3" transform="rotate(-16 6.4 18.2)"/><ellipse cx="17.5" cy="15.9" rx="3.7" ry="3" transform="rotate(-16 17.5 15.9)"/></g>'),
    settings:icon('<path d="m10.5 2-1 2.5-1.9.8L5 4.4 3 7.1l1.1 2.3-.6 1.8-2 1.3.8 3.2 2.5.4 1.3 1.6-.2 2.3 3.1 1.4 1.7-1.7h2.6l1.7 1.7 3.1-1.4-.2-2.3 1.3-1.6 2.5-.4.8-3.2-2-1.3-.6-1.8L21 7.1l-2-2.7-2.6.9-1.9-.8-1-2.5Z"/><circle cx="12" cy="12" r="3.6"/>'),
    home:icon('<path class="sdk-solid" d="m2 11 8.7-7.5a2 2 0 0 1 2.6 0L22 11h-2v8a1.5 1.5 0 0 1-1.5 1.5H15V14H9v6.5H5.5A1.5 1.5 0 0 1 4 19v-8Z"/>'),
    search:icon('<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5.5 5.5" stroke-width="2.4"/>'),
    lib:icon('<rect x="3.2" y="7.4" width="17.6" height="13.8" rx="3"/><path d="M6 4.2h12M9 1.4h6m-4.7 16h.8c1.4 0 1.7-.5 1.7-1.5v-4.1l3-.7"/>')
  };
  const PAGES={
    main:[['chats','Чаты'],['contacts','Контакты'],['music','Музыка'],['settings','Настройки']],
    music:[['home','Главная'],['search','Поиск'],['lib','Медиатека']]
  };
  // Всплывающие панели перехватывают ввод. Открытая справа карточка
  // собеседника на широком экране оставляет левую панель доступной.
  const shields=['hbBackdrop','wizardBackdrop','themeOvBackdrop','peerProfBackdrop','modal','photoView'];
  function covered(){
    return shields.some(id=>(id!=='peerProfBackdrop'||!document.body.classList.contains('rp-docked'))
      &&document.getElementById(id)?.classList.contains('show'));
  }
  let side=null,dock=null,page='main',active='chats';
  // На большом экране та же навигация остаётся внутри боковой панели.
  // При открытии медиатеки её место занимает собственный док музыки.
  function sideSync(blocked){
    if(!side){
      side=document.createElement('nav');
      side.id='sideDock';side.className='side-dock';side.setAttribute('aria-label','Разделы');
      side.innerHTML=PAGES.main.map(([k,t])=>`<button type="button" data-k="${k}" onclick="_dockTap('main','${k}')">${ICO[k]}<span>${t}</span></button>`).join('');
      document.getElementById('sidebar').appendChild(side);
      window._glassRefresh?.();
    }
    const st=state();
    const key=st?.p==='main'&&!document.getElementById('arcPanel')?.classList.contains('open')?st.k:'';
    if(side.inert!==blocked)side.inert=blocked;
    if(side.hidden!==!key)side.hidden=!key;
    if(side.dataset.current===key)return;
    side.dataset.current=key;
    for(const b of side.children){
      const selected=b.dataset.k===key;
      b.classList.toggle('on',selected);
      b.setAttribute('aria-current',selected?'page':'false');
    }
  }
  function build(){
    dock=document.createElement('nav');dock.id='sDock';dock.className='sdock off';dock.setAttribute('aria-label','Разделы');
    dock.innerHTML='<div class="sdock-glass"></div><div class="sdock-ind"></div>'+
      Object.entries(PAGES).map(([p,tabs])=>`<div class="sdock-page" data-p="${p}">${tabs.map(([k,t])=>
        `<button data-k="${k}" onclick="_dockTap('${p}','${k}')"><span class="sdk-ico${k==='settings'?' sdk-av':''}">${ICO[k]}${k==='chats'?'<b class="sdk-badge"></b>':''}</span><span class="sdk-lbl">${t}</span></button>`).join('')}</div>`).join('');
    document.body.appendChild(dock);
    dock.dataset.p=page;
    dock.querySelector('[data-p=music]').inert=true;
    swipe();
    window._winterMount?.(dock);
    window._glassRefresh?.();
  }
  // Ширина и шаг вычисляются в CSS. Не измеряем DOM во время анимации.
  let index=-1,gesture=null,frame=0,dirty=true;
  function select(i,preview=false){
    if(i===index&&!preview)return;
    const buttons=dock.querySelectorAll('.sdock-page[data-p="'+page+'"] button');
    for(let n=0;n<buttons.length;n++){
      buttons[n].classList.toggle('on',n===i);
      if(!preview)buttons[n].setAttribute('aria-current',n===i?'page':'false');
    }
    const ind=dock.querySelector('.sdock-ind');
    ind.style.opacity=i<0?'0':'1';
    if(!preview&&i>=0)ind.style.transform='translate3d('+i*100+'%,0,0)';
    index=i;
  }
  function setPage(p){
    if(p===page)return;
    page=p;index=-1;dock.dataset.p=p;
    dock.querySelectorAll('.sdock-page').forEach(el=>{el.inert=el.dataset.p!==p;});
  }
  window._dockTap=function(p,k){
    if(covered())return;
    if(p==='main')_tabGo(k);
    else _mxTab(k);
    // Панель и линза должны начать двигаться в одном кадре.
    if(frame)cancelAnimationFrame(frame);
    sync();
  };
  // что сейчас на экране → страница и вкладка
  function state(){
    // экран входа/регистрации (или ещё не вошли) — дока нет
    const ov=document.getElementById('usernameOverlay');
    if(typeof myUsername==='undefined'||!myUsername||(ov&&ov.classList.contains('show')))return null;
    if([...overlays].some(id=>document.getElementById(id)))return null;
    const cs=document.getElementById('callScreen');
    if(cs&&(cs.classList.contains('show')||cs.classList.contains('active')))return null;

    const sp=document.getElementById('spPanel'),top=sp&&sp.classList.contains('open')?_spTopPage():null;
    if(top?.querySelector('.mxc-page'))return {p:'music',k:_mxS.tab};
    if(top&&(top.classList.contains('mx-page')||top.querySelector('#mmPlPage,#mxLiked,#mxGroup,#mmOfList'))){
      return {p:'music',k:top.classList.contains('mx-page')&&typeof _mxS!=='undefined'?_mxS.tab:''};}
    if(sp&&sp.classList.contains('open'))return {p:'main',k:top?'':'settings'};
    if(document.getElementById('contactsPanel')?.classList.contains('show'))return {p:'main',k:'contacts'};

    const sb=document.getElementById('sidebar');
    if(mob()&&sb&&!sb.classList.contains('open'))return null;                       // открыт чат — дока нет

    return {p:'main',k:'chats'};
  }
  let lastAvatar=null;
  function sync(){
    frame=0;
    const blocked=covered();
    if(!mob()){if(dock)dock.classList.add('off');sideSync(blocked);return;}
    if(!dock)build();
    const st=state();
    dock.classList.toggle('off',!st);
    const inert=!st||blocked;
    if(dock.inert!==inert)dock.inert=inert;
    const mini=document.getElementById('mmMini');
    if(mini&&mini.inert!==inert)mini.inert=inert;
    if(blocked&&gesture)finish(null);
    if(!st){if(gesture)finish(null);return;}
    if(gesture&&(page!==st.p||active!==st.k))finish(null);
    setPage(st.p);active=st.k;
    if(!gesture)select(PAGES[page].findIndex(x=>x[0]===active));
    if(dirty){
      dirty=false;
      let n=0;
      document.querySelectorAll('#sidebar .sb-badge').forEach(el=>{n+=parseInt(el.textContent,10)||0;});
      const bd=dock.querySelector('.sdk-badge'),s=n>99?'99+':n?String(n):'';
      if(bd.textContent!==s)bd.textContent=s;
    }
    if(myAvatar!==lastAvatar){
      const av=dock.querySelector('.sdk-av');lastAvatar=myAvatar;
      av.classList.toggle('has-photo',!!myAvatar);
      if(myAvatar){const img=new Image();img.alt='';img.src=myAvatar;av.replaceChildren(img);}
      else av.innerHTML=ICO.settings;
    }
  }
  function schedule(){
    if(!frame&&!document.hidden)frame=requestAnimationFrame(sync);
  }
  // Наблюдаем только за корнями экранов. Изменения текста и таймера песни сюда не попадают.
  const screens=new MutationObserver(schedule);
  for(const id of ['sidebar','usernameOverlay','callScreen','contactsPanel','spPanel','arcPanel',...shields]){
    const el=document.getElementById(id);
    if(el)screens.observe(el,{attributes:true,attributeFilter:['class'],childList:id==='spPanel'});
  }
  const overlays=new Set(['mmFp','pxKara','stEd','stView','lgGate','updAsk','lgDoc','bgAsk']);
  new MutationObserver(records=>{
    for(const r of records)for(const nodes of [r.addedNodes,r.removedNodes]){
      for(const node of nodes)if(node.id==='mmMini'||overlays.has(node.id)){schedule();return;}
    }
  }).observe(document.body,{childList:true});
  const badges=new MutationObserver(records=>{
    if(dirty)return;
    for(const r of records){
      if(r.target.id?.startsWith('badge-')||r.target.classList?.contains('sb-badge')||r.target===list||r.target===archive){
        dirty=true;schedule();return;
      }
    }
  });
  const list=document.getElementById('sbList'),archive=document.getElementById('archiveList');
  for(const el of [list,archive])if(el)badges.observe(el,{childList:true,subtree:true});
  window._dockSync=schedule;
  matchMedia('(max-width:640px)').addEventListener('change',schedule);
  matchMedia('(min-width:1100px)').addEventListener('change',schedule);
  document.addEventListener('visibilitychange',schedule);
  document.addEventListener('DOMContentLoaded',schedule);
  schedule();

  // Быстрый свайп переключает страницы. Удержание поднимает линзу
  // и даёт тащить её по вкладкам, пока палец не отпущен.
  let suppressUntil=0;
  function drag(){
    const g=gesture;if(!g||!g.held)return;
    g.raf=0;
    const x=(g.x-g.left)/g.step-.5;
    const pos=Math.max(-.12,Math.min(PAGES[page].length-.88,x));
    const i=Math.round(pos);
    if(index!==i)select(i,true);
    const stretch=Math.min(.18,Math.abs(g.x-g.prev)/g.step*.7);
    g.ind.style.transform='translate3d('+pos*100+'%,0,0) scale('+(1.08+stretch)+','+(1.11-stretch/2)+')';
    g.prev=g.x;
  }
  function finish(e){
    const g=gesture;if(!g||(e&&e.pointerId!==g.id))return;
    clearTimeout(g.timer);cancelAnimationFrame(g.raf);
    if(e?.type==='pointerup'){g.x=e.clientX;g.y=e.clientY;}
    const dx=g.x-g.x0,dy=g.y-g.y0;
    const flick=Math.abs(dx)>Math.abs(dy)*1.3&&(Math.abs(dx)>42||Math.abs(dx)>25&&performance.now()-g.t<320);
    if(g.held)drag();
    const target=index;
    gesture=null;
    dock.classList.remove('holding','drag-page');
    dock.style.removeProperty('--sd-drag');
    g.ind.style.removeProperty('transform');
    index=-2;
    select(PAGES[page].findIndex(x=>x[0]===active));
    const tap=!g.held&&!flick&&Math.abs(dx)<18&&Math.abs(dy)<18;
    // У WebView после захвата указателя кнопкой синтетический click бывает потерян.
    // На сенсоре завершаем тап здесь. Обычный click остаётся для мыши и клавиатуры.
    const touch=e?.pointerType==='touch'||e?.pointerType==='pen';
    if(!tap||touch)suppressUntil=performance.now()+450;
    if(!e||e.type!=='pointerup'||Math.abs(dy)>60)return;
    if(g.held&&target>=0){
      const key=PAGES[page][target][0];
      if(key!==active)window._dockTap(page,key);
    }else if(flick){
      if(page==='music'&&dx>0)window._dockTap('main','chats');
      else if(page==='main'&&dx<0)window._dockTap('main','music');
    }else if(touch&&tap)window._dockTap(page,g.key);
  }
  function swipe(){
    dock.addEventListener('click',e=>{
      if(e.detail&&performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}
    },true);
    dock.addEventListener('contextmenu',e=>e.preventDefault());
    dock.addEventListener('pointerdown',e=>{
      const btn=e.target.closest('button');
      if(!btn||gesture||!e.isPrimary||e.button!==0)return;
      suppressUntil=0;
      const r=dock.getBoundingClientRect();
      btn.setPointerCapture(e.pointerId);
      const g=gesture={id:e.pointerId,key:btn.dataset.k,x0:e.clientX,x:e.clientX,y0:e.clientY,y:e.clientY,prev:e.clientX,
        left:r.left+6,step:(r.width-12)/PAGES[page].length,ind:dock.querySelector('.sdock-ind'),t:performance.now()};
      g.timer=setTimeout(()=>{
        if(gesture!==g)return;
        g.held=true;dock.classList.add('holding');drag();
      },165);
    });
    dock.addEventListener('pointermove',e=>{
      const g=gesture;if(!g||g.id!==e.pointerId)return;
      g.x=e.clientX;g.y=e.clientY;
      if(g.held){if(!g.raf)g.raf=requestAnimationFrame(drag);return;}
      if(Math.abs(g.x-g.x0)<8&&Math.abs(g.y-g.y0)<8)return;
      clearTimeout(g.timer);
      dock.classList.add('drag-page');
      dock.style.setProperty('--sd-drag',Math.max(-32,Math.min(32,(g.x-g.x0)*.32))+'px');
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])dock.addEventListener(type,finish);
    addEventListener('blur',()=>finish(null));
  }
})();

// Переключатель остаётся на месте, пока меняется содержимое формы.
(function(){
  const strip=document.getElementById('authTabs'),login=document.getElementById('authLogin'),reg=document.getElementById('authRegister');
  if(!strip||!login||!reg)return;
  function update(){
    strip.hidden=login.style.display==='none'&&reg.style.display==='none';
    for(const b of strip.children){
      const on=document.getElementById(b.getAttribute('aria-controls')).style.display!=='none';
      b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
    }
  }
  const observer=new MutationObserver(update);
  for(const form of [login,reg])observer.observe(form,{attributes:true,attributeFilter:['style']});
  update();
})();

// Вкладки музыки на ПК, профиля и кошелька. Двигаем только отражение,
// содержимое переключаем один раз при отпускании. Все координаты берём
// из одного снимка кнопок: CSS zoom и скрытая вкладка подарков учтены.
(function(){
  if(!CSS.supports('selector(:has(*))'))return;
  const strips='.mx-nav,.px-tabs,.ci-tabs,.side-dock,.auth-nav';
  let drag=null,suppressed=null;
  function move(){
    const d=drag;if(!d)return;
    d.frame=0;
    const pos=Math.max(-.08,Math.min(d.buttons.length-.92,(d.x-d.start)/d.step));
    const index=Math.round(pos);
    if(index!==d.index){
      d.buttons[d.index]?.classList.remove('drop-over');
      d.buttons[index].classList.add('drop-over');
      d.index=index;
    }
    const stretch=Math.min(.18,Math.abs(d.x-d.prev)/d.step*.7);
    d.bar.style.setProperty('--drop-at',pos);
    d.bar.style.setProperty('--drop-stretch',1.08+stretch);
    d.prev=d.x;
  }
  function lift(){
    if(!drag||drag.lifted)return;
    drag.lifted=true;
    drag.bar.classList.add('drop-drag');
    move();
  }
  function end(e){
    const d=drag;if(!d||e.pointerId!=null&&e.pointerId!==d.id)return;
    clearTimeout(d.timer);cancelAnimationFrame(d.frame);
    d.abort.abort();
    drag=null;
    if(!d.lifted)return;
    d.bar.classList.remove('drop-drag');
    d.bar.style.removeProperty('--drop-stretch');
    d.bar.style.removeProperty('--drop-at');
    d.buttons[d.index]?.classList.remove('drop-over');
    const guard=suppressed={bar:d.bar};
    setTimeout(()=>{if(suppressed===guard)suppressed=null;},450);
    if(e.type!=='pointerup'||!d.bar.isConnected||Math.abs(e.clientY-d.y)>60)return;
    const i=Math.round((e.clientX-d.start)/d.step);
    const button=d.buttons[Math.max(0,Math.min(d.buttons.length-1,i))];
    if(!button.matches('.on,.sel'))button.click();
  }
  document.addEventListener('click',e=>{
    if(e.detail&&suppressed?.bar.contains(e.target)){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||drag)return;
    suppressed=null;
    const button=e.target.closest?.('button'),bar=button?.parentElement;
    if(!bar?.matches(strips))return;
    const buttons=[...bar.querySelectorAll(':scope > button:not([hidden])')];
    if(buttons.length<2)return;
    const a=buttons[0].getBoundingClientRect(),step=buttons[1].getBoundingClientRect().left-a.left;
    if(step<=0)return;
    const d=drag={bar,buttons,id:e.pointerId,start:a.left+a.width/2,step,x:e.clientX,prev:e.clientX,
      y:e.clientY,index:-1,abort:new AbortController()};
    const opts={signal:d.abort.signal};
    button.setPointerCapture(e.pointerId);
    d.timer=setTimeout(lift,165);
    button.addEventListener('pointermove',p=>{
      if(p.pointerId!==d.id)return;
      d.x=p.clientX;
      if(!d.lifted&&Math.abs(d.x-d.prev)>7)lift();
      if(d.lifted&&!d.frame)d.frame=requestAnimationFrame(move);
    },opts);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,end,opts);
    window.addEventListener('blur',end,opts);
  });
})();
