// Основные кнопки, док и линзы списка и чата находятся под WebKit.
// Всплывающие меню перекрывают их так же, как и обычные элементы страницы.
(() => {
  const host = window.webkit?.messageHandlers?.slonGlass;
  const id = k => document.getElementById(k);
  const body = document.body, sidebar = id('sidebar'), auth = id('authCard');
  if (!host || !auth || !sidebar || typeof _tabGo !== 'function') return;
  const style = document.createElement('style');
  style.textContent = __MAC_CSS__;
  document.head.appendChild(style);
  body.classList.add('mac-slon');
  const account = id('authTabs');
  const search=id('sbSearchInp'),searchWrap=search?.closest('.sb-search-wrap'),notice=id('sbUpd');
  const pane=id('chatPane'),header=id('chatHdr'),list=id('msgs'),composer=id('inpWrap');
  const row=composer?.querySelector('.inp-row'),reply=id('replyBar'),input=id('msgInp');
  const barParts=new Set([header,row,reply]);
  const menu=sidebar.querySelector('.sb-hamburger'),fab=id('fabBtn'),popup=id('hbMenu');
  const backdrops='#hbBackdrop.show,#wizardBackdrop.show,#themeOvBackdrop.show,body:not(.rp-docked) #peerProfBackdrop.show,#pcLock.show';
  const occluders=backdrops+',#chatCtxMenu.show,#hbMenu.show,#spMenu.show,.msg-menu-popup';
  const mainActions = ['chats','contacts','music','settings'];
  const modal = '#lgGate,#lgDoc,#updAsk,#bgAsk,#stView,#stEd,#pxKara,.slcf-wrap,.modal.show,#callScreen.show,#vrScreen.show,#gcScreen.show,.px-sheet-wrap,.msg-menu-popup';
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const opaque = matchMedia('(prefers-reduced-transparency:reduce)');
  let frame = 0, generation = 0, last = '', active = new Map(), watching = new Set();
  const resize = new ResizeObserver(schedule);
  const state = new MutationObserver(schedule);
  const slots = new MutationObserver(schedule);

  window.__slonMacSelect = key => {
    if (document.querySelector(modal) || id('mmFp') || document.querySelector(occluders)) return;
    if (fab?.classList.contains('open')) closeFabMenu();
    if (id('usernameOverlay')?.classList.contains('show')) {
      if ((key==='login'||key==='reg') && account?.offsetWidth &&
          !(key==='login'?id('authLogin'):id('authRegister')).offsetWidth) _authSwitch(key);
    } else if (mainActions.includes(key)) {
      if (typeof _dockTap==='function') _dockTap('main',key);
      else _tabGo(key);
    } else if (['home','search','lib'].includes(key) && id('mxRoot')) {
      _mxTab(key);
    } else if (key==='find') {
      _tabGo('chats');
      search?.focus();
    }
    schedule();
  };
  // Измеряем в координатах viewport. Здесь уже учтены zoom и масштаб сайта.
  function measure(el) {
    if (!el || el.hidden) return null;
    const b = el.getBoundingClientRect();
    if (b.width<16 || b.height<16 || b.left<0 || b.top<0 || b.right>innerWidth || b.bottom>innerHeight) return null;
    return {x:b.x,y:b.y,w:b.width,h:b.height};
  }
  // Прозрачные подложки перехватывают мышь, но не меняют геометрию
  // и не переключают отрисовку обратно на HTML.
  function canClick(el,b) {
    const hit=f=>el.contains(document.elementFromPoint(b.x+b.w*f,b.y+b.h/2));
    return hit(.5) && (b.w<=135 || (hit(.1) && hit(.9)));
  }
  function positionMenu() {
    if (!menu || !popup?.classList.contains('show')) return;
    const b=menu.getBoundingClientRect();
    const px=v=>Math.round(v*2)/2+'px';
    const x=px(b.left),y=px(b.bottom+9);
    if (popup.style.getPropertyValue('--mac-menu-x')!==x) popup.style.setProperty('--mac-menu-x',x);
    if (popup.style.getPropertyValue('--mac-menu-y')!==y) popup.style.setProperty('--mac-menu-y',y);
  }
  // В этом холсте лишь один пиксель краски. WebKit сам разрешает
  // color-mix() пользовательских тем в sRGB. Никаких данных из чата.
  let paletteKey='',palette;
  function colors() {
    const style=getComputedStyle(body);
    const base=body.dataset.theme==='liketg'?'#98bd8a':style.getPropertyValue('--bg1');
    const accent=style.getPropertyValue('--accent');
    const key=base+'|'+accent;
    if (key!==paletteKey) {
      const swatch=document.createElement('canvas');
      swatch.width=swatch.height=1;
      const ctx=swatch.getContext('2d');
      function rgb(value) {
        ctx.fillStyle=value;
        ctx.fillRect(0,0,1,1);
        const [r,g,b]=ctx.getImageData(0,0,1,1).data;
        return r*65536+g*256+b;
      }
      palette={base:rgb(base),accent:rgb(accent)};
      paletteKey=key;
    }
    const density=parseFloat(style.getPropertyValue('--g-density'));
    return {...palette,density:Number.isFinite(density)?density:42};
  }
  function restore(el) {
    el.removeAttribute('data-mac-slot');
    if (el.hasAttribute('data-mac-nav')) {
      el.removeAttribute('data-mac-nav');
      el.removeAttribute('aria-hidden');
      el.querySelectorAll('button').forEach(b=>b.removeAttribute('tabindex'));
    }
  }
  // Над линзой остаются только настоящие кнопки и текст WebKit.
  // В AppKit передаём границы, без трека, позиции и данных обложки.
  function musicHole({box:{x,y,w,h},radius}) {
    const r=Math.min(w/2,h/2,radius),right=x+w,bottom=y+h;
    const curve='A'+r+' '+r+' 0 0 1 ';
    const path=['M0 0 H',innerWidth,'V',innerHeight,'H0 Z M',x+r,y,'H',right-r,curve,right,y+r,
      'V',bottom-r,curve,right-r,bottom,'H',x+r,curve,x,bottom-r,'V',y+r,curve,x+r,y,'Z'].join(' ');
    return 'path(evenodd, "'+path+'")';
  }
  function activate(next,chat=null,side=null,music=null) {
    if (!music) for (const [el,kind] of next) if (kind==='island') next.delete(el);
    if (music) {
      body.setAttribute('data-mac-music','island');
      const hole=musicHole(music);
      if (body.style.getPropertyValue('--mac-music-hole')!==hole) body.style.setProperty('--mac-music-hole',hole);
    } else if (body.hasAttribute('data-mac-music')) {
      body.removeAttribute('data-mac-music');
      body.style.removeProperty('--mac-music-hole');
    }
    if (!chat) for (const el of barParts) next.delete(el);
    if (!side) {next.delete(sidebar);next.delete(searchWrap);}
    body.toggleAttribute('data-mac-rail',!!side && next.has(id('sideDock')));
    body.toggleAttribute('data-mac-side',!!side);
    body.toggleAttribute('data-mac-chat',!!chat);
    if (chat && body.dataset.theme==='liketg') {
      body.style.setProperty('--pattern-left',Math.floor(chat.area.x)+'px');
      body.style.setProperty('--pattern-from',Math.ceil(chat.head.y+chat.head.h)+'px');
      body.style.setProperty('--pattern-to',Math.floor(chat.field?.y??innerHeight)+'px');
    } else if (body.style.getPropertyValue('--pattern-from')) {
      body.style.removeProperty('--pattern-from');
      body.style.removeProperty('--pattern-to');
      body.style.removeProperty('--pattern-left');
    }
    for (const el of active.keys()) if (!next.has(el)) restore(el);
    for (const [el,kind] of next) if (!active.has(el)) {
      el.dataset.macSlot = kind;
      if (kind==='dock') {
        el.dataset.macNav = '';
        el.setAttribute('aria-hidden','true');
        el.querySelectorAll('button').forEach(b=>b.tabIndex=-1);
      }
    }
    active = next;
  }
  function schedule() {
    if (!frame) frame=requestAnimationFrame(paint);
  }
  function paint() {
    frame=0;
    const login = id('usernameOverlay').classList.contains('show');
    const splash = id('splash'), player = id('mmFp');
    const starting=splash && !splash.classList.contains('hide') && splash.offsetWidth;
    const blocked=!!(starting || document.querySelector(modal));
    const shield=blocked || !!document.querySelector(occluders);
    positionMenu();
    const pop = id('spPanel')?.classList.contains('open');
    const top = pop && typeof _spTopPage==='function' && _spTopPage();
    const light = !login && !player && ['light','liketg','arctic','barbie'].includes(body.dataset.theme);
    const glass = !body.matches('.glass-off,.perf-noblur,.glass-lo') && !opaque.matches;
    const motion = !body.matches('.perf-noanim') && !reduced.matches;
    const buttons = [], next = new Map(), targets = new Set([sidebar,auth]);
    let dock = null,chat = null,side=null,music=null;
    const underlay=glass && !login && !player && innerWidth>640 &&
      !sidebar.classList.contains('mx-fullscreen-active');
    if (underlay) {
      if (notice) targets.add(notice);
      if (searchWrap) targets.add(searchWrap);
      const box=measure(sidebar);
      if (box && sidebar.offsetWidth) {
        const radius=(parseFloat(getComputedStyle(sidebar).borderTopLeftRadius)||0)*box.w/sidebar.offsetWidth;
        // При выезде архива и настроек поле движется с веб-панелью.
        // До остановки оставляем штатный фон. Геометрию текста не читаем.
        const visible=!pop && !sidebar.matches('.sp-open,.arc-open,.contact-share-open,.contact-share-closing') &&
          !id('contactsPanel')?.classList.contains('show') && !id('arcPanel')?.classList.contains('open');
        const field=visible ? measure(searchWrap) : null;
        const aligned=field && field.x>=box.x && field.x+field.w<=box.x+box.w &&
          !searchWrap.parentElement.getAnimations().some(a=>a.playState==='running' && a.transitionProperty==='transform');
        side={box,radius,search:aligned?field:null,focus:!!aligned && document.activeElement===search};
        next.set(sidebar,'sidebar');
        if (aligned) next.set(searchWrap,'search');
      }
    }
    if (underlay && pane && header && row && list && !list.classList.contains('look-chat')) {
      for (const el of [pane,header,list,composer,row]) targets.add(el);
      const area=measure(list),head=measure(header),field=measure(composer);
      if (area && head) {
        chat={area,head,field,focus:document.activeElement===input};
        next.set(header,'header');
        if (field) {
          next.set(row,'composer');
          if (reply) next.set(reply,'reply');
        }
      }
    }
    function musicIsland(el) {
      if (!el || !glass || !CSS.supports('clip-path','path(evenodd, "M0 0H2V2Z")')) return;
      targets.add(el);
      const box=measure(el);
      if (!box || el.matches('.bye,.isl-morph')) return;
      const radius=parseFloat(getComputedStyle(el).borderTopLeftRadius);
      if (!Number.isFinite(radius)) return;
      music={box,radius};
      next.set(el,'island');
    }
    if (!starting && !login && !player && innerWidth>640 && !id('pxKara')) {
      musicIsland(id('slIsl'));
    }
    function nav(el,kind,selected) {
      if (!el) return;
      targets.add(el);
      const b=measure(el);
      if (!b || !selected || b.w<172 || b.w>680 || b.h<30 || b.h>100) return;
      dock={box:b,kind,selected,interactive:!shield && canClick(el,b)};
      next.set(el,'dock');
    }
    function button(el,role,on=false) {
      if (!glass || !el) return;
      targets.add(el);
      const b=measure(el);
      if (!b) return;
      const item={role,box:b,on,covered:shield || !canClick(el,b)};
      if (role==='playback') {
        item.centers=[...el.children].map(child=>{
          const r=child.getBoundingClientRect();
          return r.x+r.width/2-b.x;
        });
        if (item.centers.length!==5) return;
        item.shuffle=Number(id('fpSh')?.classList.contains('on') || false);
        item.repeatMode=_mm.repeat==='one'?2:_mm.repeat==='all'?1:0;
      }
      buttons.push(item);
      next.set(el,role);
    }
    if (!starting) {
      if (login) {
        nav(account,'account',id('authLogin')?.offsetWidth?'login':'reg');
      } else if (player) {
        targets.add(player);
        if (player.classList.contains('show') && !player.classList.contains('drag') && !player.getAnimations().some(a=>a.playState==='running')) {
          const [close,more]=player.querySelectorAll('.fp-hd .fp-ib');
          button(close,'collapse');
          button(more,'more');
          if (!player.querySelector('.fp-deck')) {
            // До первого обновления кэша бывает загружен прежний плеер.
            for (const k of ['fpSh','fpRp','fpPP','fpLyB']) if (id(k)) targets.add(id(k));
            button(id('fpLyB'),'lyrics',!!id('fpLyB')?.classList.contains('on'));
            button(player.querySelector('.fp-ctl2'),'playback',id('fpPP')?.dataset.pl==='true');
          }
        }
      } else if (typeof myUsername==='string' && myUsername && innerWidth>640) {
        if (top?.classList?.contains('mx-page')) {
          const music = top.querySelector('.mx-nav');
          nav(music,'music',music?.querySelector('button.on')?.dataset.t);
          for (const b of music?.querySelectorAll('button')||[]) targets.add(b);
        } else if (!top && !id('arcPanel')?.classList.contains('open')) {
          const main = id('sideDock');
          nav(main,'main',main?.dataset.current);
          if (!pop && !sidebar.matches('.contact-share-open,.contact-share-closing') &&
              !id('contactsPanel')?.classList.contains('show') && (!side || side.search)) {
            button(menu,'menu');
            button(fab,'compose',!!fab?.classList.contains('open'));
          }
        }
      }
    }
    // Слушаем только корни разделов и органы управления. Никаких таймеров
    // или отслеживания дерева сообщений, слов караоке и прогресса песни.
    if (targets.size!==watching.size || [...targets].some(el=>!watching.has(el))) {
      resize.disconnect();slots.disconnect();
      for (const el of targets) {
        resize.observe(el,{box:'border-box'});
        slots.observe(el,{attributes:true,attributeFilter:el===player?['class','style']:['class','hidden','data-current','data-pl','data-chat-look']});
      }
      watching=targets;
    }
    const scene={width:innerWidth,height:innerHeight,light,english:document.documentElement.lang==='en',
      motion,glass,buttons,dock,chat,sidebar:side,music,palette:chat||side||music?colors():null};
    const json=JSON.stringify(scene);
    if (json===last && next.size===active.size && [...next.keys()].every(el=>active.has(el))) return;
    last=json;
    const request=++generation;
    host.postMessage(scene).then(accepted=>{
      if (request!==generation) return;
      activate(accepted ? next : new Map(),accepted?.chat?chat:null,accepted?.sidebar?side:null,accepted?.music?music:null);
    },()=>{ if (request===generation) activate(new Map()); });
  }
  for (const el of [document.documentElement,body,auth,sidebar,...['spPanel','contactsPanel','arcPanel','splash','usernameOverlay',
    'authTabs','hbMenu','hbBackdrop','hbFlyout','spMenu','wizardBackdrop','wizardOverlay','themeOvBackdrop',
    'themeOvOverlay','peerProfBackdrop','peerProfOverlay','chatCtxMenu','pcLock','fabBtn','fabMenu','callScreen','vrScreen','gcScreen','modal'].map(id),...auth.querySelectorAll('.auth-sec')]) {
    if (el) state.observe(el,{attributes:true,attributeFilter:['class','lang','data-theme','data-skin','style','hidden'],childList:true});
  }
  for (const event of ['transitionend','animationend','transitioncancel']) {
    document.addEventListener(event,e=>{
      if (e.target.matches?.('.auth-sec,.sp-page,.sp-panel,.mx-nav,.sidebar,.sb-search,.sb-upd,.arc-panel,.contacts-panel,.modal,.splash,.mm-fp,.sl-isl,.fab-wrap,.fab-btn,.sb-hamburger')) schedule();
    },true);
  }
  // WebKit останавливает кадры перекрытого окна. После изменения размера
  // AppKit один раз запрашивает координаты, даже если кадр был пропущен.
  window.__slonMacRefresh=()=>{
    if (frame) cancelAnimationFrame(frame);
    last='';
    paint();
  };
  addEventListener('resize',schedule);
  for (const field of [input,search]) {
    field?.addEventListener('focus',schedule);
    field?.addEventListener('blur',schedule);
  }
  addEventListener('pageshow',window.__slonMacRefresh);
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden) window.__slonMacRefresh();
  });
  id('usernameOverlay').addEventListener('scroll',schedule,{passive:true});
  for (const q of [reduced,opaque]) q.addEventListener('change',schedule);
  schedule();
})();
