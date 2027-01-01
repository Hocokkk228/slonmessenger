// ════════ Стекло: качество под силу телефона ════════
// Размытие под стеклом (backdrop-filter) пересчитывается на каждом кадре прокрутки, и цена растёт с радиусом.
// Поэтому всё стекло берёт параметры из общих переменных (style.css, «Жидкое стекло»), а уровень подбирается:
//   max  — полное размытие;  lite — слабее размытие, плотнее подложка;  off — без размытия, только «стекло»-подложка.
// На ПК снижаем качество только на время сеанса. Старые оценки по
// прокрутке не должны навсегда отключать стекло после смены устройства.
(function(){
  const K='sl_glass',KA='sl_glass_auto_v2';
  const desktop=matchMedia('(hover:hover) and (pointer:fine)').matches||/Windows NT|Electron\//.test(navigator.userAgent);
  const opaque=matchMedia('(prefers-reduced-transparency:reduce)');
  const get=k=>{try{return localStorage.getItem(k)||'';}catch(e){return '';}};
  const set=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
  const mode=()=>get(K)||'auto';
  let temporary='';
  function tier(){
    if(opaque.matches||document.body?.classList.contains('perf-noblur'))return 'off';
    const m=mode();
    if(m!=='auto')return m;
    const a=desktop?temporary:get(KA);if(a)return a;
    const weak=(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
    return weak?'lite':'max';
  }
  function status(){
    let s;
    if(opaque.matches)s='Прозрачность отключена в настройках системы';
    else if(mode()==='off')s='Стекло отключено';
    else if(document.body?.classList.contains('perf-noblur'))s='Размытие выключено в настройках производительности';
    else if(tier()==='off')s='Авто отключило размытие для плавной прокрутки';
    else if(tier()==='lite')s='Сейчас включено лёгкое стекло';
    else s='Сейчас включено полное стекло';
    return location.protocol==='file:'?s+' · Локальная версия':s;
  }
  function apply(){
    const t=tier(),b=document.body;if(!b)return;
    b.classList.toggle('glass-lo',t==='lite');
    b.classList.toggle('glass-off',t==='off');
    auto=mode()==='auto'&&t!=='off'&&(!desktop||t!=='lite');frames=[];bad=0;last=0;
    const line=document.getElementById('glassStatus');if(line)line.textContent=status();
    window._glassRefresh?.();
  }
  opaque.addEventListener('change',apply);
  window._glassApply=apply;
  window._glassMode=mode;
  window._glassStatus=status;
  window._glassSet=m=>{
    set(K,m);temporary='';
    if(m==='auto')try{localStorage.removeItem(KA);}catch(e){}
    if(typeof _perfApply!=='function'){apply();return;}
    if((m==='lite'||m==='max')&&!myPerf.blur){myPerf.blur=true;LS.set('sl_perf',myPerf);}
    _perfApply();
  };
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
        if(desktop)temporary='lite';else if(cur!=='off')set(KA,cur==='max'?'lite':'off');
        apply();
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
  if(typeof ResizeObserver!=='function'||!CSS.supports('filter','url("#slonRefraction")'))return;
  const direct=CSS.supports('backdrop-filter','url("#slonRefraction")')&&/(Chrom(e|ium)|Edg)\//.test(navigator.userAgent);
  if(!direct&&!/AppleWebKit/i.test(navigator.userAgent))return;
  $('chatPane')?.classList.toggle('glass-direct',direct);
  // WebKit принимает url() в backdrop-filter, но пропускает смещение.
  // На входе смещаем фрагмент фона. На основных панелях WebKit
  // преломляет отражение цвета темы, размытие остаётся системным.
  let projectionFrame=0;
  const project=()=>{
    if(!direct&&!projectionFrame)projectionFrame=requestAnimationFrame(projectBackground);
  };
  const values=['--proj-size','--proj-offset','--proj-art','--proj-radius','--proj-filter'];
  function clearProjection(el){
    if(!el.hasAttribute('data-lens-src'))return;
    el.removeAttribute('data-lens-src');
    for(const prop of values)el.style.removeProperty(prop);
  }
  function setProjection(el,{filter,radius},src,rect,image){
    const r=el.getBoundingClientRect();
    if(!r.width||!r.height||el.hasAttribute('data-mac-slot')){clearProjection(el);return;}
    const zoom=r.width/el.offsetWidth||1;
    const px=n=>Math.round(n*10/zoom)/10+'px';
    const val=[px(rect.width)+' '+px(rect.height),px(rect.x-r.left)+' '+px(rect.y-r.top),
      image,Math.min(radius,el.offsetHeight/2)+'px',filter.url];
    if(el.dataset.lensSrc!==src)el.dataset.lensSrc=src;
    for(let i=0;i<values.length;i++){
      if(el.style.getPropertyValue(values[i])!==val[i])el.style.setProperty(values[i],val[i]);
    }
  }
  function projectBackground(){
    projectionFrame=0;
    const auth=$('usernameOverlay');
    const login=auth?.classList.contains('show')&&auth.getBoundingClientRect();
    for(const [el,entry] of surfaces){
      if(entry.coat)continue;
      if(!login||el.hasAttribute('data-mac-slot')||!el.offsetWidth){
        release(el,entry);continue;
      }
      if(!entry.filter){
        if(entry.w>=24&&entry.h>=24)paint(el,entry);
        continue;
      }
      setProjection(el,entry,'sky',login,'var(--slon-light)');
    }
  }
  if(!direct){
    const changes=new MutationObserver(project);
    for(const el of [$('usernameOverlay'),$('authLogin'),$('authRegister')]){
      if(el)changes.observe(el,{attributes:true,attributeFilter:['class','style']});
    }
    const layout=new ResizeObserver(project);
    for(const el of [$('usernameOverlay'),$('authCard')])if(el)layout.observe(el,{box:'border-box'});
    $('usernameOverlay')?.addEventListener('scroll',project,{passive:true});
    for(const type of ['transitionend','animationend'])document.addEventListener(type,e=>{
      if(e.target.matches?.('.auth-sec,.username-card,.username-overlay'))project();
    },true);
    addEventListener('resize',project);
  }
  // Профиль выпуклой кромки. На тестовой сетке прозрачный материал
  // смещает фон на радиус у края, на 0.18 радиуса в трети от него
  // и почти не трогает середину. Один LUT на все размеры и оба режима.
  const neutral=new Uint32Array(Uint8Array.of(128,128,0,255).buffer)[0];
  const bend=Float32Array.from({length:128},(_,i)=>127*(1-(i/127)**.64)**2.06);
  // Сгенерировано из engine/glass/lens.cpp. Модуль входит в обычный
  // скрипт, чтобы открытие чата не зависело от дополнительной загрузки.
  const lensWasm='AGFzbQEAAAABDQJgAAF/YAR/f3x8AX8DAwIAAQUEAQEFBQYHAX8BQYAgCwcbAwZtZW1vcnkCAAVjdXJ2ZQAABnJlbmRlcgABCp0JAggAQYCggIAAC5EJCQJ/AXwQfwF8AX8CfAN/BHwEf0EAIQQCQCAAQf93akGAeEkNACABQf93akGAeEkNACABIABsIgVBgIAESw0AIAJEAAAAAAAAAABkRQ0AIAIgAqAiBiAAuGVFDQAgAyACZUUNACAGIAG4ZUUNACADRAAAAAAAAAAAZEUNAAJAIAJEAAAAAAAA4D+g/AMiB0EBdCIIIAFJIgkgB2oiCkUNACAHQQJ0IQsgAEECdCIMQfyjgIAAaiENQQAgDGshDiAFQQJ0QfyjgIAAaiEPIAcgACAIa0EDcSIQakECdCERIAAgEGsgCGshEkGApICAACETIAAgAUF/amxBAnRBgKSAgABqIRQgACAHayAHTSEVIAggAGtBfEshFkQAAAAAAAAAACEXQQAhGANAIAIgF0QAAAAAAADgP6ChRAAAAAAAAAAAIBggB0kbIRkCQCAHRQ0AIBkgGaIhGiAPIQUgDSEEIBMhGyAUIRwgByEdRAAAAAAAAAAAIR4DQEQAAAAAAAAAACEGAkAgAiAeRAAAAAAAAOA/oKG2uyIfIB+iIBqgnyIgRAAAAAAAAAAAZEUNAEQAAAAAAAAAACEGAkAgAiAgoSADoyIhRAAAAAAAAPA/Zg0AQQAgIUQAAAAAAMBfQKJEAAAAAAAA4D+g/AMgIUQAAAAAAAAAAGUbQQJ0QYCggIAAaioCALshBgsgBiAgoyEGCyAbIAYgH6Ke/AIiIkGAAWoiIyAZIAainvwCQQh0IiRBgIACaiIlckGAgIB4cjYCACAEQYABICJrIiIgJXJBgICAeHI2AgAgHCAjQYCAAiAkayIkckGAgIB4cjYCACAFICIgJHJBgICAeHI2AgAgBUF8aiEFIARBfGohBCAbQQRqIRsgHEEEaiEcIB5EAAAAAAAA8D+gIR4gHUF/aiIdDQALC0QAAAAAAAAAACEGAkAgAiAZoSADoyIeRAAAAAAAAPA/Zg0AQQAgHkQAAAAAAMBfQKJEAAAAAAAA4D+g/AMgHkQAAAAAAAAAAGUbQQJ0QYCggIAAaioCALshBgsCQCAVDQBBgIACIAae/AJBCHQiBGtBgIGAeHIhBSAEQYCBAmpBgICAeHIhBAJAIBBFDQAgECEcIAshGwNAIBMgG2ogBDYCACAUIBtqIAU2AgAgG0EEaiEbIBxBf2oiHA0ACwsgESEbIBIhIiAWDQADQCATIBtqIhwgBDYCACAUIBtqIh0gBTYCACAcQQRqIAQ2AgAgHUEEaiAFNgIAIBxBCGogBDYCACAdQQhqIAU2AgAgHEEMaiAENgIAIB1BDGogBTYCACAbQRBqIRsgIkF8aiIiDQALCyAPIA5qIQ8gDSAMaiENIBMgDGohEyAUIA5qIRQgF0QAAAAAAADwP6AhFyAYQQFqIhggCkcNAAsLQYCkgIAAIQQgCkEBdCABTw0AIABBAnQhGyAIIAlBAXRqIRxBgKSAgAAhBCAAIApsQQJ0QYCkgIAAaiEFIApBf2ogAGxBAnRBgKSAgABqIR0DQCAFIB0gG/wKAAAgBSAbaiEFIBxBAWoiHCABSQ0ACwsgBAs=';
  let compiled;
  async function loadKernel(){
    try{
      const bytes=Uint8Array.from(atob(lensWasm),c=>c.charCodeAt(0));
      const {instance}=await WebAssembly.instantiate(bytes);
      const api=instance.exports;
      new Float32Array(api.memory.buffer,api.curve(),bend.length).set(bend);
      return api;
    }catch(e){return null;} // старый WebView, запрет Wasm политикой страницы
  }
  function fallback(W,H,r,bevel){
    const p=new Uint8ClampedArray(W*H*4);
    // У плоской середины нет смещения. Заполняем её одним вызовом,
    // рассчитываем нормали только по периметру.
    new Uint32Array(p.buffer).fill(neutral);
    // Считаем расстояние от ближайшей стороны одинаково для обоих
    // краёв, чтобы округление на границе ступени LUT было симметричным.
    const delta=(i,n)=>Math.max(0,r-(Math.min(i,n-1-i)+.5))*(i*2<n?-1:1);
    const xs=Float32Array.from({length:W},(_,x)=>delta(x,W));
    const cut=Math.ceil(r);
    for(let y=0;y<H;y++){
      const dy=delta(y,H);
      const skip=Math.abs(dy)<=r-bevel&&2*cut<W;
      for(let x=0;x<W;x++){
        if(skip&&x===cut)x=W-cut;
        const dx=xs[x],len=Math.sqrt(dx*dx+dy*dy),at=(y*W+x)*4;
        if(!len||len<=r-bevel)continue;
        const k=bend[Math.round(127*Math.max(0,(r-len)/bevel))]/len;
        p[at]=128-dx*k;p[at+1]=128-dy*k;
      }
    }
    return p;
  }
  // Общий буфер Wasm используется только до синхронного putImageData.
  // На время кодирования PNG у каждой карты уже свой холст.
  function renderMap(api,W,H,r,bevel){
    const offset=api?.render(W,H,r,bevel);
    return offset ? new Uint8ClampedArray(api.memory.buffer,offset,W*H*4) : fallback(W,H,r,bevel);
  }
  async function encode(w,h,radius){
    const api=await (compiled??=loadKernel());
    const scale=Math.min(1,Math.sqrt(64000/(w*h)),1024/Math.max(w,h));
    const c=document.createElement('canvas');
    const W=c.width=Math.max(1,Math.round(w*scale)),H=c.height=Math.max(1,Math.round(h*scale));
    const ctx=c.getContext('2d',{alpha:false,willReadFrequently:true});
    if(!ctx)return '';
    const r=Math.min(W/2,H/2,radius*scale),bevel=Math.min(23*scale,r*.62);
    const p=renderMap(api,W,H,r,bevel);
    ctx.putImageData(new ImageData(p,W,H),0,0);
    return new Promise(resolve=>{
      c.toBlob(blob=>{
        if(!blob){resolve('');return;}
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>resolve('');
        reader.readAsDataURL(blob);
      });
    });
  }
  function lens(w,h,radius){
    const key=w+'x'+h+'r'+radius;
    if(maps.has(key))return maps.get(key);
    const src=encode(w,h,radius).catch(()=>'');
    if(maps.size>=32)maps.delete(maps.keys().next().value);
    maps.set(key,src);
    src.then(value=>{if(!value&&maps.get(key)===src)maps.delete(key);});
    return src;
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
    if(!direct)clearProjection(el);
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
    const {w,h,blur}=entry;
    if(el.hasAttribute('data-mac-slot'))return;
    if(!el.isConnected||!w||!h||document.body.matches('.glass-lo,.glass-off,.perf-noblur'))return;
    const radius=Math.min(entry.radius,w/2,h/2);
    const strength=Math.round(Math.min(radius*2.26,entry.strength));
    const key=w+'x'+h+'r'+radius+'s'+strength;
    if(entry.filter?.key===key)return;
    let filter=filters.get(key);
    if(!filter){
      const src=await lens(w,h,radius);
      if(!src||!el.isConnected||surfaces.get(el)!==entry||entry.w!==w||entry.h!==h||entry.filter?.key===key||document.body.matches('.glass-lo,.glass-off,.perf-noblur'))return;
      filter=filters.get(key)||makeFilter(key,strength,src);
    }
    release(el,entry);
    entry.filter=filter;
    filter.refs++;
    if(entry.coat){
      el.dataset.lensSrc='coat';
      el.style.setProperty('--proj-radius',radius+'px');
      el.style.setProperty('--proj-filter',filter.url);
      return;
    }
    if(!direct){project();return;}
    // Шапка уже получает смягчённый фон. Убираем резкие границы отражения
    // после смещения. На остальных поверхностях сохраняем чёткую кромку.
    const soft='blur('+blur+'px) saturate('+(blur>=5?1.3:1.42)+')';
    el.style.setProperty('--lens',entry.after?filter.url+' '+soft:soft+' '+filter.url);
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
  function watch(el,radius,strength=38,blur=4,after=false){
    if(!el||surfaces.has(el))return;
    surfaces.set(el,{radius,strength,blur,after,coat:!direct&&!el.closest('#usernameOverlay')});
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
        (media.matches?el.matches('#sidebar,#chatHdr,#sideDock'):el.matches('.ch-pill,.ch-back,.ch-acts')))
        forget(el,entry);
      if(!on)return;
      const one=(sel,...params)=>watch(document.querySelector(sel),...params);
      const many=(root,sel,...params)=>{
        if(root)for(const el of root.querySelectorAll(sel))watch(el,...params);
      };
      // Как на доке: одна линза на капсулу. У коротких кнопок уменьшаем
      // смещение, чтобы контур не захватывал фон из соседней кнопки.
      const mac=document.body.classList.contains('mac-slon');
      const top=typeof _spTopPage==='function'&&_spTopPage();
      if(top)watch(top.querySelector('.mx-sbox'),27,56,5);
      watch($('mmMini'),29,57,7);
      one('#peerProfOverlay .pp-hdr',26,56,7);
      watch($('peerProfActions'),32,68,6);
      if(!mac||media.matches){
        if(media.matches){
          one('#chatHdr .ch-pill',26,58,5,true);
          one('#chatHdr .ch-back',26,54,5,true);
          watch($('chActs'),26,58,5,true);
        }else one('#chatHdr',24,54,5,true);
        watch($('slIsl'),38,64,11);
        many($('mmFp'),'.fp-hd .fp-ib',20,45,3);
      }
      if(!direct){
        many($('usernameOverlay'),'.auth-field,.auth-hello',24,54,3);
        if(!mac){
          watch($('authTabs'),24,54,3);
          one('#chatPane .inp-row',26,39);
          one('#sidebar .sb-search-wrap',24,45);
          if(media.matches){
            one('.sdock-glass',33,74);
          }else{
            one('#sideDock',31,63);
            if(top)watch(top.querySelector('.mx-nav'),30,68);
          }
        }
        project();
        return;
      }
      one('#chatPane .inp-row',26,39,7);
      one('#sidebar .sb-search-wrap',24,45,3);
      one('#sidebar .sb-hamburger',24,26,4);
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
      many($('usernameOverlay'),'.auth-glass,.auth-field',24,54,3);
      many($('callScreen'),'.cs-x-btn,.cs-type-pill,.vid-overlay-btn:not(.end),.cbtn:not(.end),.call-peer-mute',30,26);
      many($('vrScreen'),'.cbtn:not(.end)',30,26);
      one('.prof-av2-cam',15,22);
      many($('stEd'),'.st-ib',20,26);
      watch($('stCap'),22);
      watch($('stEmoji'),18,30,6);
      many($('stView'),'.st-ib,.st-v-nav',22,26);
      watch($('stVCap'),12,30);

      watch($('pxSheet')?.querySelector('.px-sheet-card'),24,34,5);
      if(media.matches){
        one('.sdock-glass',33,74,3.3);
      }else{
        one('#sidebar',20,34,5);
        one('#sideDock',31,63,6);
      }
      if(top){
        watch(top.querySelector('.sp-page-hdr'),20,34,4);
        watch(top.querySelector('.mx-nav'),30,68,3.3);
      }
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

// Блик движется только по кромке активного элемента. Нет постоянного цикла
// отрисовки, измерений на каждом кадре и подписки на элементы переписки.
(function(){
  const path='.auth-field,.auth-nav,.side-dock,.sdock,.mx-nav,.fp-hd .fp-ib,.mx-sbox,'+
    '.sb-search-wrap,.sb-hamburger,#sbStoryBtn,.sl-isl,.ch-pill,.ch-acts,.ch-back,#chatHdr,#peerProfActions,.pp-hdr,'+
    '#pinnedBar,.inp-row,.mm-mini,.scroll-down-btn,.sp-page-hdr,#fabBtn';
  const motion=matchMedia('(prefers-reduced-motion:reduce)');
  let host=null,rect=null,x=0,y=0,raf=0;
  function hide(){
    if(!host)return;
    cancelAnimationFrame(raf);raf=0;
    host.style.removeProperty('--gl-x');
    host.style.removeProperty('--gl-y');
    host=null;rect=null;
  }
  function render(){
    raf=0;
    if(!rect?.width||!rect.height||!host?.isConnected){hide();return;}
    host.style.setProperty('--gl-x',Math.round((x-rect.left)*100/rect.width)+'%');
    host.style.setProperty('--gl-y',Math.round((y-rect.top)*100/rect.height)+'%');
  }
  function move(e){
    if(!host)return;
    x=e.clientX;y=e.clientY;
    if(!raf)raf=requestAnimationFrame(render);
  }
  function enter(e){
    if(motion.matches||document.body.matches('.glass-off,.glass-lo,.perf-noanim,.perf-noblur'))return;
    let el=e.target.closest?.(path);
    if(el?.matches('.ch-pill,.ch-acts')&&!_compactUI)el=$('chatHdr');
    if(el===host)return;
    hide();
    if(!el||el.hasAttribute('data-mac-slot'))return;
    host=el;
    rect=el.getBoundingClientRect();
    move(e);
  }
  const passive={passive:true,capture:true};
  document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')enter(e);},passive);
  document.addEventListener('pointerdown',enter,passive);
  document.addEventListener('pointermove',move,passive);
  document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')hide();},passive);
  document.addEventListener('pointercancel',hide,passive);
  document.addEventListener('pointerleave',hide);
  addEventListener('blur',hide);
  addEventListener('resize',hide);
  motion.addEventListener('change',hide);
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
  const opts=[['auto','Авто','Подстраивается под устройство'],['max','Максимум','Преломление фона и блики'],['lite','Лёгкое','Меньше нагрузки'],['off','Без размытия','Самое быстрое']];
  const slider='<label class="glass-tone"><span>Тонировка</span><input type="range" min="0" max="100" value="'+_glassTint()+'" oninput="_glassTintChange(this.value)" onchange="_glassTintChange(this.value,true)"><span>Прозрачно</span><span>Плотно</span></label>';
  return opts.map(([k,t,s])=>`<div class="sp-pick${cur===k?' sel':''}" onclick="_glassPick('${k}',this)">
    <div class="sp-pick-txt">${t}<div class="sp-row-sub">${s}</div></div><div class="sp-pick-radio"></div></div>`).join('')+slider+'<div class="sp-row-sub glass-status" id="glassStatus" role="status">'+_glassStatus()+'</div>';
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
