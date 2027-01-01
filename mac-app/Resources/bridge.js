// Ровно один отрисовщик на элемент. WebKit отвечает за текст и поля,
// AppKit забирает целые кнопки и панели без наложения оптики на содержимое.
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
  const mainActions = ['chats','contacts','music','settings'];
  const modal = '#lgGate,#lgDoc,#updAsk,#bgAsk,#stView,#stEd,#pxKara,.slcf-wrap,.modal.show,#callScreen.show,#vrScreen.show,#gcScreen.show,.px-sheet-wrap,.msg-menu-popup';
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const opaque = matchMedia('(prefers-reduced-transparency:reduce)');
  let frame = 0, generation = 0, last = '', active = new Map(), watching = new Set();
  const resize = new ResizeObserver(schedule);
  const state = new MutationObserver(schedule);
  const slots = new MutationObserver(schedule);

  window.__slonMacSelect = key => {
    if (document.querySelector(modal) || id('mmFp')) return;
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
      id('sbSearchInp')?.focus();
    }
    schedule();
  };
  // Измеряем в координатах viewport. Здесь уже учтены zoom и масштаб сайта.
  function measure(el) {
    if (!el || el.hidden) return null;
    const b = el.getBoundingClientRect();
    if (b.width<16 || b.height<16 || b.left<0 || b.top<0 || b.right>innerWidth || b.bottom>innerHeight) return null;
    const hit = f => el.contains(document.elementFromPoint(b.x+b.width*f,b.y+b.height/2));
    if (!hit(.5) || (b.width>135 && (!hit(.1) || !hit(.9)))) return null;
    return {x:b.x,y:b.y,w:b.width,h:b.height};
  }
  function restore(el) {
    el.removeAttribute('data-mac-slot');
    if (el.hasAttribute('data-mac-nav')) {
      el.removeAttribute('data-mac-nav');
      el.removeAttribute('aria-hidden');
      el.querySelectorAll('button').forEach(b=>b.removeAttribute('tabindex'));
    }
  }
  function activate(next) {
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
    const blocked = (splash && !splash.classList.contains('hide') && splash.offsetWidth) || document.querySelector(modal);
    const pop = id('spPanel')?.classList.contains('open');
    const top = pop && typeof _spTopPage==='function' && _spTopPage();
    const light = !login && !player && ['light','liketg','arctic'].includes(body.dataset.theme);
    const glass = !body.matches('.glass-off,.perf-noblur,.glass-lo') && !opaque.matches;
    const motion = !body.matches('.perf-noanim') && !reduced.matches;
    const buttons = [], next = new Map(), targets = new Set([sidebar,auth]);
    let dock = null;
    function nav(el,kind,selected) {
      if (!el) return;
      targets.add(el);
      const b=measure(el);
      if (!b || !selected || b.w<172 || b.w>680 || b.h<30 || b.h>100) return;
      dock={box:b,kind,selected};
      next.set(el,'dock');
    }
    function button(el,role,on=false) {
      if (!glass || !el) return;
      targets.add(el);
      const b=measure(el);
      if (!b) return;
      const item={role,box:b,on};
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
    if (!blocked) {
      if (login) {
        nav(account,'account',id('authLogin')?.offsetWidth?'login':'reg');
      } else if (player) {
        targets.add(player);
        for (const k of ['fpSh','fpRp','fpPP','fpLyB']) if (id(k)) targets.add(id(k));
        if (player.classList.contains('show') && !player.getAnimations().some(a=>a.playState==='running')) {
          const [close,more]=player.querySelectorAll('.fp-hd .fp-ib');
          button(close,'collapse');
          button(more,'more');
          button(id('fpLyB'),'lyrics',!!id('fpLyB')?.classList.contains('on'));
          button(player.querySelector('.fp-ctl2'),'playback',id('fpPP')?.dataset.pl==='true');
        }
      } else if (typeof myUsername==='string' && myUsername && innerWidth>640) {
        if (top?.classList?.contains('mx-page')) {
          const music = top.querySelector('.mx-nav');
          nav(music,'music',music?.querySelector('button.on')?.dataset.t);
          for (const b of music?.querySelectorAll('button')||[]) targets.add(b);
        } else if (!top && !id('arcPanel')?.classList.contains('open')) {
          const main = id('sideDock');
          nav(main,'main',main?.dataset.current);
          if (!pop && !id('contactsPanel')?.classList.contains('show')) {
            button(sidebar.querySelector('.sb-hamburger'),'menu');
            if (!id('fabBtn')?.classList.contains('open')) button(id('fabBtn'),'compose');
          }
        }
      }
    }
    // Слушаем только корни разделов и органы управления. Никаких таймеров
    // или отслеживания дерева сообщений, слов караоке и прогресса песни.
    if (targets.size!==watching.size || [...targets].some(el=>!watching.has(el))) {
      resize.disconnect();slots.disconnect();
      for (const el of targets) {
        resize.observe(el);
        slots.observe(el,{attributes:true,attributeFilter:['class','hidden','data-current','data-pl']});
      }
      watching=targets;
    }
    const scene={width:innerWidth,height:innerHeight,light,english:document.documentElement.lang==='en',motion,glass,buttons,dock};
    const json=JSON.stringify(scene);
    if (json===last && next.size===active.size && [...next.keys()].every(el=>active.has(el))) return;
    last=json;
    const request=++generation;
    host.postMessage(scene).then(accepted=>{
      if (request!==generation) return;
      activate(accepted ? next : new Map());
    },()=>{ if (request===generation) activate(new Map()); });
  }
  for (const el of [document.documentElement,body,auth,sidebar,...['spPanel','contactsPanel','arcPanel','splash','usernameOverlay',
    'authTabs','hbMenu','fabBtn','fabMenu','callScreen','vrScreen','gcScreen','modal'].map(id),...auth.querySelectorAll('.auth-sec')]) {
    if (el) state.observe(el,{attributes:true,attributeFilter:['class','lang','data-theme','style','hidden'],childList:true});
  }
  for (const event of ['transitionend','animationend','transitioncancel']) {
    document.addEventListener(event,e=>{
      if (e.target.matches?.('.auth-sec,.sp-page,.sp-panel,.mx-nav,.sidebar,.contacts-panel,.modal,.splash,.mm-fp,.fp-cap,.fab-btn,.sb-hamburger')) schedule();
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
  addEventListener('pageshow',window.__slonMacRefresh);
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden) window.__slonMacRefresh();
  });
  id('usernameOverlay').addEventListener('scroll',schedule,{passive:true});
  for (const q of [reduced,opaque]) q.addEventListener('change',schedule);
  schedule();
})();
