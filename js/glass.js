// ════════ Стекло: качество под силу телефона ════════
// Размытие под стеклом (backdrop-filter) пересчитывается на каждом кадре прокрутки, и цена растёт с радиусом.
// Поэтому всё стекло берёт параметры из общих переменных (style.css, «Жидкое стекло»), а уровень подбирается:
//   max  — полное размытие;  lite — слабее размытие, плотнее подложка;  off — без размытия, только «стекло»-подложка.
// Авто: слабое железо → сразу lite; при прокрутке проседают кадры → шаг вниз (запоминаем).
// Вручную: Настройки → Общие → Стекло (localStorage sl_glass = auto|max|lite|off).
(function(){
  const K='sl_glass',KA='sl_glass_auto_v2';
  const get=k=>{try{return localStorage.getItem(k)||'';}catch(e){return '';}};
  const set=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
  function tier(){
    const m=get(K)||'auto';
    if(m!=='auto')return m;
    const a=get(KA);if(a)return a;
    const weak=(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
    return weak?'lite':'max';
  }
  function apply(){
    const t=tier(),b=document.body;if(!b)return;
    b.classList.toggle('glass-lo',t==='lite');
    b.classList.toggle('glass-off',t==='off');
    auto=(get(K)||'auto')==='auto'&&t!=='off';frames=[];bad=0;
    window._glassRefresh?.();
  }
  window._glassApply=apply;
  window._glassMode=()=>get(K)||'auto';
  window._glassSet=m=>{set(K,m);if(m==='auto')try{localStorage.removeItem(KA);}catch(e){}apply();};
  // Серии реальных жестов. Замер заканчивается вскоре после остановки,
  // иначе кадры простоя скрывают рывки. Размер выборки ограничен и на 120 Гц.
  let on=false,frames=[],last=0,bad=0,until=0,auto=true;
  function loop(t){
    if(!auto||document.hidden||t>until){
      last=0;on=false;
      if(frames.length<12)frames=[];
      return;
    }
    if(last>0&&t>last)frames.push(t-last);
    last=t;
    if(frames.length>=40){
      const sorted=frames.sort((a,b)=>a-b);
      const base=Math.max(7.5,Math.min(1000/60,sorted[5]));
      bad=sorted[28]>base*1.6?bad+1:Math.max(0,bad-1);
      frames=[];
      if(bad>=2){
        bad=0;
        const cur=tier();
        if(cur!=='off'){set(KA,cur==='max'?'lite':'off');apply();}
      }
    }
    requestAnimationFrame(loop);
  }
  function poke(){
    if(!auto||document.hidden)return;
    until=performance.now()+100;
    if(!on){on=true;requestAnimationFrame(loop);}
  }
  addEventListener('touchmove',poke,{passive:true,capture:true});
  addEventListener('wheel',poke,{passive:true,capture:true});
  if(document.body)apply();else document.addEventListener('DOMContentLoaded',apply);
})();

// Преломление на кромках. Карта нормалей зависит только от формы стекла.
// При прокрутке браузер подставляет под неё живой фон, JS к нему не обращается.
(function(){
  const media=matchMedia('(max-width:640px)');
  const surfaces=new Map(),maps=new Map();
  const neutral=new Uint32Array(Uint8Array.of(128,128,0,255).buffer)[0];
  const supported=typeof ResizeObserver==='function'&&CSS.supports('backdrop-filter','url("#slonRefraction")')&&/(Chrom(e|ium)|Edg)\//.test(navigator.userAgent);
  if(!supported)return;
  // Карта для скруглённого прямоугольника. Внутри плоской части смещение
  // нулевое, а к краю растёт по закону преломления. Крупные карты уменьшаем.
  const bend=Float32Array.from({length:128},(_,i)=>{
    const t=1-i/127,a=Math.asin(t*t*.985);
    return 123*Math.tan(a-Math.asin(Math.sin(a)/1.46));
  });
  function lens(w,h,radius){
    const key=w+'x'+h+'r'+radius;
    if(maps.has(key))return maps.get(key);
    const scale=Math.min(1,Math.sqrt(64000/(w*h)),1024/Math.max(w,h));
    const c=document.createElement('canvas');
    const W=c.width=Math.round(w*scale),H=c.height=Math.round(h*scale);
    const ctx=c.getContext('2d',{alpha:false,willReadFrequently:true}),pixels=ctx.createImageData(W,H),p=pixels.data;
    const r=Math.min(W/2,H/2,radius*scale),bevel=Math.min(18*scale,r*.65);
    // У плоской середины нет смещения. Заполняем её одним вызовом,
    // рассчитываем нормали только по периметру.
    new Uint32Array(p.buffer).fill(neutral);
    const xs=Float32Array.from({length:W},(_,x)=>x+.5-Math.max(r,Math.min(W-r,x+.5)));
    const cut=Math.ceil(r);
    for(let y=0;y<H;y++){
      const dy=y+.5-Math.max(r,Math.min(H-r,y+.5));
      const skip=Math.abs(dy)<=r-bevel&&2*cut<W;
      for(let x=0;x<W;x++){
        if(skip&&x===cut)x=W-cut;
        const dx=xs[x],len=Math.sqrt(dx*dx+dy*dy),at=(y*W+x)*4;
        if(!len||len<=r-bevel)continue;
        const k=bend[Math.round(127*Math.max(0,(r-len)/bevel))]/len;
        p[at]=128-dx*k;p[at+1]=128-dy*k;
      }
    }
    ctx.putImageData(pixels,0,0);
    // Асинхронно кодируем только новую геометрию, без чтения GPU на кадре
    // перехода. Общий Promise обслужит одновременно созданные линзы.
    const src=new Promise(resolve=>{
      c.toBlob(blob=>{
        if(!blob){resolve('');return;}
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>resolve('');
        reader.readAsDataURL(blob);
      });
    });
    if(maps.size>=32)maps.delete(maps.keys().next().value);
    maps.set(key,src);return src;
  }
  // Одинаковые кнопки делят один SVG и карту. Удаляем определение,
  // как только последний элемент скрылся, сменил размер или закрылся.
  const filters=new Map();
  let serial=0,pending=0;
  function release(el,entry){
    const f=entry.filter;
    if(!f)return;
    entry.filter=null;
    el.style.removeProperty('--lens');
    if(--f.refs===0){filters.delete(f.key);f.svg.remove();}
  }
  function makeFilter(key,strength,src){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');
    svg.style.position='absolute';
    const id='slonLens'+(++serial);
    svg.innerHTML='<defs><filter id="'+id+'" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">'+
      '<feImage width="100%" height="100%" preserveAspectRatio="none" result="map"/>'+
      '<feDisplacementMap in="SourceGraphic" in2="map" scale="'+strength+'" xChannelSelector="R" yChannelSelector="G"/></filter></defs>';
    svg.querySelector('feImage').setAttribute('href',src);
    document.body.appendChild(svg);
    // В APK <base> указывает на сайт, а SVG находится в локальном документе.
    const ref=new URL(location.href);ref.hash=id;
    const f={key,svg,url:'url("'+ref.href+'")',refs:0};
    filters.set(key,f);
    return f;
  }
  async function paint(el,entry){
    const {w,h,strength,blur}=entry;
    if(!el.isConnected||!w||!h||document.body.matches('.glass-lo,.glass-off,.perf-noblur'))return;
    const radius=Math.min(entry.radius,w/2,h/2);
    const key=w+'x'+h+'r'+radius+'s'+strength;
    if(entry.filter?.key===key)return;
    let filter=filters.get(key);
    if(!filter){
      const src=await lens(w,h,radius);
      if(!src||!el.isConnected||surfaces.get(el)!==entry||entry.w!==w||entry.h!==h||entry.filter?.key===key)return;
      filter=filters.get(key)||makeFilter(key,strength,src);
    }
    release(el,entry);
    entry.filter=filter;
    filter.refs++;
    el.style.setProperty('--lens',(blur?'blur('+blur+'px) saturate(1.25)':'saturate(1.15)')+' '+filter.url);
  }
  const observer=new ResizeObserver(entries=>{
    for(const ev of entries){
      const el=ev.target,entry=surfaces.get(el);
      if(!entry)continue;
      const r=ev.borderBoxSize?.[0];
      const w=Math.round((r?.inlineSize??el.offsetWidth)/4)*4,h=Math.round(r?.blockSize??el.offsetHeight);
      if(entry.w===w&&entry.h===h)continue;
      const again=entry.w&&entry.h;
      entry.w=w;entry.h=h;
      clearTimeout(entry.timer);
      if(!w||!h||h<24||w<24||w*h>850000||el.classList.contains('mx-fullscreen-active')){
        release(el,entry);continue;
      }
      // Перетягивание границы окна, набор многострочного сообщения, анимация острова.
      if(again)entry.timer=setTimeout(()=>paint(el,entry),95);else paint(el,entry);
    }
  });
  function watch(el,radius,strength=38,blur=4){
    if(!el||surfaces.has(el))return;
    surfaces.set(el,{radius,strength,blur});
    observer.observe(el,{box:'border-box'});
  }
  function forget(el,record){
    clearTimeout(record.timer);observer.unobserve(el);release(el,record);surfaces.delete(el);
  }
  // Наблюдаем постоянные панели и корни всплывающих окон. Никаких подписок
  // на строки переписки, тексты песен и список треков.
  function refresh(){
    if(pending)return;
    pending=requestAnimationFrame(()=>{
      pending=0;
      const on=!document.body.matches('.glass-lo,.glass-off,.perf-noblur');
      for(const [el,entry] of surfaces)if(!on||!el.isConnected||
        (media.matches?el.matches('#sidebar,#chatHdr'):el.matches('.ch-pill,.ch-back,.ch-acts')))
        forget(el,entry);
      if(!on)return;
      const one=(sel,...params)=>watch(document.querySelector(sel),...params);
      const many=(root,sel,...params)=>{
        if(root)for(const el of root.querySelectorAll(sel))watch(el,...params);
      };
      // Как на доке: одна линза на капсулу. У коротких кнопок уменьшаем
      // смещение, чтобы контур не захватывал фон из соседней кнопки.
      one('#chatPane .inp-row',26,38,4);
      one('#sidebar .sb-search-wrap',24,34,4);
      one('#sidebar .sb-hamburger',24,26,4);
      one('#peerProfOverlay .pp-hdr',20,32,4);
      one('#contactsPanel .contacts-panel-hdr',20,32,4);
      many($('chInfoOverlay'),'.ci-hdr,.sp-float-menu',20,32);
      many($('gcScreen'),'.gc-top-btn,#gcCamBtn',28,26);
      watch($('gcJoinBar'),22,32);
      watch($('gcIncoming'),20,32);
      for(const id of ['sbStoryBtn','typing','scrollDownBtn','fabBtn'])watch($(id),25,26,4);
      for(const id of ['spTopbar','replyBar','pinnedBar','reconBanner','miniCall'])watch($(id),22,32,4);
      for(const id of ['spMenu','ppMenu','hbMenu','chDropdown','chatCtxMenu','routeMenu','emojiPanel','rxBox'])watch($(id),20,30,6);
      many($('fabMenu'),'.fab-menu-item',22,29);
      many($('spPanel'),':scope > .sp-float-menu',14,30,6);
      for(const el of document.body.children){
        if(el.matches('.toast,.msg-menu-popup,.sp-float-menu'))watch(el,20,30);
        if(el.matches('.slcf-wrap'))watch(el.querySelector('.slcf-box'),16,30,6);
      }
      one('#arcPanel .sp-page-hdr',20,34);
      watch($('mbox'),18,32,6);
      watch($('vrMini'),16,32);
      watch($('ltBadge'),24,32);
      watch($('fxWho'),22,32);
      for(const id of ['spHero','peerProfHero'])many($(id),'.px-track,.prof-id-pill',14,30);
      many($('usernameOverlay'),'.auth-glass,.auth-field',24);
      many($('callScreen'),'.cs-x-btn,.cs-type-pill,.vid-overlay-btn:not(.end),.cbtn:not(.end),.call-peer-mute',30,26);
      many($('vrScreen'),'.cbtn:not(.end)',30,26);
      one('.prof-av2-cam',15,22);
      many($('stEd'),'.st-ib',20,26);
      watch($('stCap'),22);
      watch($('stEmoji'),18,30,6);
      many($('stView'),'.st-ib,.st-v-nav',22,26);
      watch($('stVCap'),12,30);
      watch($('mmMini'),29);
      watch($('slIsl'),26,36,4);
      watch($('pxSheet')?.querySelector('.px-sheet-card'),24,34,5);
      if(media.matches){
        one('.sdock-glass',33,38,4);
        one('.sdock-ind',29,24,0);
        one('#chatHdr .ch-pill',26,38,4);
        one('#chatHdr .ch-back',28,30,4);
        one('#chActs',26,36,4);
      }else{
        one('#sidebar',20,34,5);
        one('#chatHdr',24,38,4);
      }
      const top=typeof _spTopPage==='function'&&_spTopPage();
      if(top){
        watch(top.querySelector('.sp-page-hdr'),20,34,4);
        watch(top.querySelector('.mx-nav'),30,38,4);
      }
      many($('mmFp'),'.fp-cap',30);
      many($('mmFp'),'.fp-hd .fp-ib,#fpLyB',20,26);
      many($('pxKara'),'.px-kara-x,.px-kara-ctl button:not(.px-kara-pp)',20,26);
    });
  }
  const mounts=new Set(['sDock','slIsl','mmMini','pxSheet','mmFp','pxKara','routeMenu','rxBox','ppMenu',
    'stEd','stView','ltBadge','fxWho','gcScreen','gcIncoming','gcJoinBar']);
  const mountObserver=new MutationObserver(records=>{
    for(const rec of records){
      if(rec.target.id==='spPanel'||rec.target.id==='chInfoOverlay'){refresh();return;}
      for(const group of [rec.addedNodes,rec.removedNodes]){
        for(const node of group)if(mounts.has(node.id)||node.matches?.('.toast,.sp-float-menu,.msg-menu-popup,.slcf-wrap,.px-track,.prof-id-pill,.auth-sec')){refresh();return;}
      }
    }
  });
  mountObserver.observe(document.body,{childList:true});
  for(const el of [$('spPanel'),$('spHero'),$('peerProfHero'),$('chInfoOverlay'),$('chatPane'),$('usernameOverlay')?.querySelector('.username-card')])
    if(el)mountObserver.observe(el,{childList:true});
  const pp=$('peerProfOverlay')?.querySelector('.pp-hdr');
  if(pp)mountObserver.observe(pp,{childList:true});
  window._glassRefresh=refresh;
  media.addEventListener('change',refresh);
  refresh();
})();

// Тонировка независима от качества. Упрощённые режимы всегда сохраняют контраст.
function _glassTint(){
  try{const raw=localStorage.getItem('sl_glass_tint');if(raw!=null&&isFinite(+raw))return Math.min(100,Math.max(0,+raw));}catch(e){}
  return 42;
}
function _glassTintChange(value,save){
  const n=Number(value);
  document.body.style.setProperty('--g-density',n+'%');
  if(save)try{localStorage.setItem('sl_glass_tint',String(n));}catch(e){}
}
_glassTintChange(_glassTint());

// Пункт в настройках: Общие → Стекло
function _glassPicks(){
  const cur=_glassMode();
  const opts=[['auto','Авто','Подстраивается под телефон'],['max','Максимум','Преломление фона и блики'],['lite','Лёгкое','Меньше нагрузки'],['off','Без размытия','Самое быстрое']];
  const slider='<label class="glass-tone"><span>Тонировка</span><input type="range" min="0" max="100" value="'+_glassTint()+'" oninput="_glassTintChange(this.value)" onchange="_glassTintChange(this.value,true)"><span>Прозрачно</span><span>Плотно</span></label>';
  return opts.map(([k,t,s])=>`<div class="sp-pick${cur===k?' sel':''}" onclick="_glassPick('${k}',this)">
    <div class="sp-pick-txt">${t}<div class="sp-row-sub">${s}</div></div><div class="sp-pick-radio"></div></div>`).join('')+slider;
}
function _glassPick(k,el){
  _glassSet(k);
  el.parentElement.querySelectorAll('.sp-pick').forEach(x=>x.classList.toggle('sel',x===el));
}

// ── Телефон: поле ввода парит над сообщениями (под ним видно стекло) ──
// Высота поля меняется (несколько строк, ответ, запись) — сообщения получают отступ снизу по факту.
(function _inpFloat(){
  const w=document.getElementById('inpWrap'),pane=document.getElementById('chatPane'),msgs=document.getElementById('msgs')||document.querySelector('#chatPane .msgs');
  if(!w||!pane||!msgs){setTimeout(_inpFloat,400);return;}
  if(typeof ResizeObserver==='undefined')return;
  let h0=0;
  new ResizeObserver(()=>{
    const h=Math.round(w.offsetHeight);if(h===h0)return;
    const near=msgs.scrollHeight-msgs.scrollTop-msgs.clientHeight<90;
    h0=h;pane.style.setProperty('--inp-h',h+'px');
    if(near)requestAnimationFrame(()=>{if(!_rcView?.newer)msgs.scrollTo({top:msgs.scrollHeight,behavior:'instant'});});
  }).observe(w);
})();
