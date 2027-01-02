// ════════ Музыка: новый интерфейс (медиатека, поиск, главная, плейлист, плеер) ════════
// Раскладка по мотивам современных музыкальных приложений: снизу — Главная / Поиск / Медиатека,
// в медиатеке чипсы «Все / Плейлисты / Исполнители / Альбомы / Треки», любимые треки, исполнители и альбомы
// собираются из тегов своих треков. Логика (плеер, облако, плейлисты) — в music.js.

const _MX_ICO={
  home:'<svg viewBox="0 0 24 24"><path d="M12 3 3 10.5V21h6.5v-6h5v6H21V10.5z"/></svg>',
  search:'<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>',
  lib:'<svg viewBox="0 0 24 24"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z"/></svg>',
  heartO:_mmLineIcon('M12 20.7S2.8 15 2.8 8.82a5.13 5.13 0 0 1 9.2-3.1 5.13 5.13 0 0 1 9.2 3.1C21.2 15 12 20.7 12 20.7Z'),
  dl:'<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm1-12h-2v5H8l4 4 4-4h-3z"/></svg>',
  dlOk:'<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-2 15-5-5 1.4-1.4 3.6 3.6 7.6-7.6L19 8z"/></svg>',
  repeat:_mmLineIcon('M3.3 10V9a3 3 0 0 1 3-3H20m-3-3 3 3-3 3M20.7 14v1a3 3 0 0 1-3 3H4m3 3-3-3 3-3'),
  repeat1:_mmLineIcon('M3.3 10V9a3 3 0 0 1 3-3H20m-3-3 3 3-3 3M20.7 14v1a3 3 0 0 1-3 3H4m3 3-3-3 3-3M11 10l1.5-1v6'),
  queue:_mmLineIcon('M3 6h17M3 11h10M3 16h6M17 17V9.5l4 .8M17 17c0 3.35-5.7 4.3-5.7 1.26S17 15.9 17 15.9'),
  edit:'<svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75zm17.7-10.2a1 1 0 0 0 0-1.42l-2.33-2.33a1 1 0 0 0-1.42 0l-1.83 1.83 3.75 3.75z"/></svg>',
  lyrics:_mmLineIcon('M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5ZM7.5 8.5h9m-9 3.5H15m-7.5 3.5H12'),
  imp:'<svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7zM5 18v2h14v-2z"/></svg>',
  expand:'<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
  collapse:'<svg viewBox="0 0 24 24"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/></svg>'
};
const _mxS={tab:'lib',chip:'all',q:'',edit:false};

// ── любимые, недавние, повтор ──
const _mxLikes=()=>{const p=_pxMe();return p.mmLikes=p.mmLikes||[];};
const _mxKey=it=>it?(it.cid||it.id):'';
const _mxLiked=it=>!!it&&_mxLikes().some(k=>k===it.cid||k===it.id);
function _mxLike(id){
  const it=_mmFind(id);if(!it)return;const k=_mxKey(it),L=_mxLikes();
  const i=L.findIndex(x=>x===it.cid||x===it.id);
  if(i>=0){L.splice(i,1);toast('Убрано из любимых');}else{L.unshift(k);toast('Добавлено в любимые');}
  _pxSave(true);_mxRefresh();_fpExtraPaint();_islLikePaint();
  if(window._fbDb&&typeof window._fbSet==='function'&&myUsername){
    try{window._fbSet(window._fbRef(window._fbDb,'user_music_likes/'+myUsername),L);}catch(e){}
  }
}
function _mxLikedItems(){return _mmByIds(_mxLikes());}
const _mxRecentGet=()=>{try{return JSON.parse(localStorage.getItem('sl_mm_recent_'+myUsername)||'[]');}catch(e){return [];}};
function _mxRecentAdd(it){
  if(!it)return;const k=_mxKey(it);let r=_mxRecentGet().filter(x=>x!==k);r.unshift(k);r=r.slice(0,24);
  try{localStorage.setItem('sl_mm_recent_'+myUsername,JSON.stringify(r));}catch(e){}
  if(window._fbDb&&typeof window._fbSet==='function'&&myUsername){
    try{window._fbSet(window._fbRef(window._fbDb,'user_music_recent/'+myUsername),r);}catch(e){}
  }
}
function _mxSyncRecentFb(){
  if(!window._fbDb||typeof window._fbOnValue!=='function'||!myUsername)return;
  window._fbOnValue(window._fbRef(window._fbDb,'user_music_recent/'+myUsername),snap=>{
    const val=snap.val();
    if(Array.isArray(val)&&val.length){
      try{localStorage.setItem('sl_mm_recent_'+myUsername,JSON.stringify(val));}catch(e){}
      if(typeof _mxS!=='undefined'&&_mxS.tab==='home'&&$('mxBody'))_mxRefresh();
    }
  });
  window._fbOnValue(window._fbRef(window._fbDb,'user_music_likes/'+myUsername),snap=>{
    const val=snap.val();
    if(Array.isArray(val)){
      const p=_pxMe();if(p){p.mmLikes=val;_pxSave(false);if(typeof _mxS!=='undefined'&&_mxS.tab==='home'&&$('mxBody'))_mxRefresh();}
    }
  });
}
setTimeout(_mxSyncRecentFb,2500);
_mm.repeat=(()=>{try{return localStorage.getItem('sl_mm_rep')||'off';}catch(e){return 'off';}})();
function _mxRepeat(){
  _mm.repeat=_mm.repeat==='off'?'all':_mm.repeat==='all'?'one':'off';
  try{localStorage.setItem('sl_mm_rep',_mm.repeat);}catch(e){}
  const P=typeof _NPL==='function'&&_NPL();if(P&&_pxAudio===_npa)P.setRepeat({mode:_mm.repeat}).catch(()=>{});
  toast(_mm.repeat==='off'?'Повтор выключен':_mm.repeat==='all'?'Повтор списка':'Повтор трека');_fpExtraPaint();
}
{const f=_mmStep;_mmStep=function(d){
  const nat=typeof _NPL==='function'&&_NPL()&&_pxAudio===_npa;
  if(!nat&&d>0&&_pxAudio){
    if(_mm.repeat==='one'&&_pxAudio.ended){_pxAudio.currentTime=0;_pxAudio.play().catch(()=>{});return;}
    if(_mm.repeat==='all'&&!_mm.shuffle&&_mm.qi>=_mm.queue.length-1&&_mm.queue.length){_mmPlay(_mm.queue[0],_mm.queue);return;}
  }
  return f.apply(this,arguments);
};}
{const f=_mmPlay;_mmPlay=async function(id){_mxRecentAdd(_mmFind(id));const r=await f.apply(this,arguments);
  const P=typeof _NPL==='function'&&_NPL();if(P&&_pxAudio===_npa&&_mm.repeat!=='off')P.setRepeat({mode:_mm.repeat}).catch(()=>{});
  _fpExtraPaint();return r;};}

// ── исполнители и альбомы — из тегов своих треков ──
const _mxArtistOf=it=>String(it.artist||'').split(/\s*(?:,|&|\/|;|\bfeat\.?|\bft\.?|\bx\b)\s*/i)[0].trim()||'Неизвестный исполнитель';
// ключ группы: одно и то же имя в тегах бывает записано по-разному — невидимые символы, неразрывный пробел,
// латинская X вместо кириллической Х, регистр («королевский XVII» ×2) — сводим к одному виду
const _MX_LOOK={а:'a',в:'b',е:'e',ё:'e',к:'k',м:'m',н:'h',о:'o',р:'p',с:'c',т:'t',у:'y',х:'x'};
const _mxGKey=s=>String(s||'').normalize('NFKC').replace(/[​-‏⁠﻿­]/g,'').replace(/\s+/g,' ').trim().toLowerCase().replace(/[авеёкмнорстух]/g,c=>_MX_LOOK[c]);
const _mxIndex=new WeakMap();
function _mxGroups(kind){
  // Теги и обложки меняются и на тех же объектах. Проверяем их без повторной
  // нормализации, группировки и сортировки каждой песни при каждом тапе.
  const list=_mm.list;
  let state=_mxIndex.get(list);
  if(!state||state.items.length!==list.length||list.some((it,i)=>{
    const saved=state.items[i];
    return it!==saved.it||it.artist!==saved.artist||it.album!==saved.album||
      it.coverUrl!==saved.cover||it.friend!==saved.friend;
  })){
    state={items:list.map(it=>({it,artist:it.artist,album:it.album,cover:it.coverUrl,friend:it.friend}))};
    _mxIndex.set(list,state);
  }
  if(state[kind])return state[kind];
  const m=new Map(),tags=new Map();
  for(const it of list){if(it.friend)continue;
    const raw=it[kind];
    let tag=tags.get(raw);
    if(!tag){
      const name=(kind==='artist'?_mxArtistOf(it):String(raw||'')).replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g,'').replace(/\s+/g,' ').trim();
      tag={name,k:_mxGKey(name)};tags.set(raw,tag);
    }
    const {name,k}=tag;if(!name)continue;
    if(!m.has(k))m.set(k,{names:Object.create(null),items:[]});const g=m.get(k);g.items.push(it);g.names[name]=(g.names[name]||0)+1;}
  // показываем самое частое написание
  return state[kind]=[...m.values()].map(g=>{const name=Object.entries(g.names).sort((a,b)=>b[1]-a[1])[0][0];
    return {name,items:g.items,cover:(g.items.find(x=>x.coverUrl)||{}).coverUrl||''};}).sort((a,b)=>b.items.length-a.items.length||a.name.localeCompare(b.name));
}
// Разбираем теги большой медиатеки в свободном кадре после чтения с диска.
function _mxWarmArtists(list){
  if(list.length<100)return;
  const warm=()=>{if(_mm.list===list&&!_mxIndex.get(list)?.artist)_mxGroups('artist');};
  if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:2000});
  else setTimeout(warm,370);
}
const _mxCv=(url,cls)=>url?`<img class="${cls||''}" src="${esc(url)}" alt="" loading="lazy">`:`<span class="mm-cv-none ${cls||''}">${_MM_ICO.note}</span>`;
const _mxN=n=>n+' '+_mmPlural(n);

// ── полноэкранный режим музыки и хелперы шапки ──
function _mxPushHdrBtns(extraRight=''){
  const isFs = document.body.classList.contains('mx-fullscreen-body') || document.querySelector('.sidebar')?.classList.contains('mx-fullscreen-active');
  return `<button class="sp-tb-btn mx-expand-btn" id="mxExpandBtn" onclick="_mxToggleFullscreen()" title="${isFs?'Свернуть в панель':'Развернуть на весь экран'}">${isFs?_MX_ICO.collapse:_MX_ICO.expand}</button>${extraRight}`;
}

window._mxToggleFullscreen = function(force){
  const sidebar = document.querySelector('.sidebar');
  const spPanel = document.getElementById('spPanel');
  const page = document.querySelector('.mx-page');
  if (!sidebar) return;

  const isFs = typeof force === 'boolean' ? force : !sidebar.classList.contains('mx-fullscreen-active');
  if(!isFs&&!sidebar.classList.contains('mx-fullscreen-active'))return;
  sidebar.classList.toggle('mx-fullscreen-active', isFs);
  if (spPanel) spPanel.classList.toggle('mx-fullscreen-active', isFs);
  if (page) page.classList.toggle('mx-fullscreen', isFs);
  document.body.classList.toggle('mx-fullscreen-body', isFs);

  document.querySelectorAll('.mx-expand-btn').forEach(btn => {
    btn.innerHTML = isFs ? _MX_ICO.collapse : _MX_ICO.expand;
    btn.title = isFs ? 'Свернуть в панель' : 'Развернуть на весь экран';
  });

  window.dispatchEvent(new Event('resize'));
};

document.addEventListener('keydown', function(e){
  if (e.key === 'Escape' && document.body.classList.contains('mx-fullscreen-body')) {
    _mxToggleFullscreen(false);
  }
});

// ── страница «Медиатека» с нижней навигацией ──
function _spMusic(musicRoot=false){
  const page=_spPush('Музыка',`<div class="mx" id="mxRoot"><div class="mx-body" id="mxBody"></div>
    <nav class="mx-nav">${[['home','Главная'],['search','Поиск'],['lib','Медиатека']].map(([k,t])=>`<button data-t="${k}" onclick="_mxTab('${k}')">${_MX_ICO[k]}<span>${t}</span></button>`).join('')}</nav></div>`,
    {musicRoot,right:_mxPushHdrBtns(`<button class="sp-tb-btn" onclick="_mmPlNew()" title="Создать плейлист">${_MM_ICO.plus}</button>`)});
  page.classList.add('mx-page');
  page._onClose = function(){
    if (typeof _mxToggleFullscreen === 'function') _mxToggleFullscreen(false);
  };
  const user=myUsername,ready=_mm.loaded&&_mmUserLoaded===user;
  const active=()=>page.isConnected&&user===myUsername&&$('spPanel').classList.contains('open');
  // _mmLoad сбросит чужую медиатеку до первого await при смене аккаунта.
  if(!ready)_mmLoad().then(()=>{if(active())_mxRefresh();}).catch(()=>{});
  _mxS.edit=false;_mxTab('home',true);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!active())return;
    _mmFamLoad();
    if(ready&&Date.now()-_mmCloudAt>30000)_mmCloudRefresh(user);
  }));
  return page;
};
function _mxTab(t,initial=false){
  // Док остаётся доступен и в альбоме. Возвращаемся к его корневой странице.
  if(!initial){
    const root=$('mxRoot')?.closest('.sp-page');
    if(!root||!_spStack.includes(root))return;
    while(_spTopPage()!==root)_spPop(true);
    if(t===_mxS.tab){$('mxBody')?.scrollTo({top:0,behavior:_reduceMotion.matches?'instant':'smooth'});return;}
  }
  const order=['home','search','lib'],dir=order.indexOf(t)>order.indexOf(_mxS.tab)?1:-1;
  clearTimeout(_mxS.rt);clearTimeout(_mxS.t);
  _mxS.tab=t;window._dockSync?.();
  $('mxRoot')?.querySelectorAll('.mx-nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  const hd=$('mxRoot')?.closest('.sp-page')?.querySelector('.sp-tb-title');
  if(hd)hd.textContent=t==='home'?'Главная':t==='search'?'Поиск':'Медиатека';
  const b=$('mxBody');
  if(!initial&&b)b.scrollTop=0;
  _mxRefresh();
  window._glassRefresh?.();
  if(!initial)_slideIn(b,dir*22);
}
function _mxRefresh(soft=false){
  const b=$('mxBody');if(!b)return;
  if(_mxS.tab==='search'){
    b._markup=null;
    if(!b.querySelector('#mxQ'))b.innerHTML=_mxSearchHtml();
    _mxSearchRun();return;
  }
  const lib=_mxS.tab==='lib',html=lib?_mxLib():_mxHome();
  const groups=lib&&['art','alb'].includes(_mxS.chip)?_mxGroups(_mxS.chip==='art'?'artist':'album'):null;
  const tracks=lib&&_mxS.chip==='tracks';
  if(!soft||b._markup!==html||b._groups!==groups){
    b._markup=html;b._groups=groups;
    b.innerHTML=html;
    if(!lib)_mxFillShelves(b);
    if(groups?.length)_uiRows(b.querySelector('.mx-groups'),groups,_mxS.chip==='art'?_mxArtistCard:_mxAlbumCard,100);
    if(tracks)_mmFamPaint();
  }
  if(tracks)_mmPaint();
  else _mmPaintPlay();
}
// карточки
const _mxCard=(on,cv,title,sub,extra)=>`<div class="mx-card" onclick="${on}">${cv}<div class="mx-card-t"><b>${esc(title)}</b><span>${sub}</span></div>${extra||''}</div>`;
function _mxArtistCard(g){
  return _mxCard(`_mxOpenGroup('artist',${esc(JSON.stringify(g.name)).replace(/"/g,'&quot;')})`,_mxArtCv(g),g.name,'Исполнитель · '+_mxN(g.items.length));
}
function _mxAlbumCard(g){
  return _mxCard(`_mxOpenGroup('album',${esc(JSON.stringify(g.name)).replace(/"/g,'&quot;')})`,_mxCv(g.cover),g.name,'Альбом · '+esc(_mxArtistOf(g.items[0])));
}
function _mxLib(){
  const chips=[['all','Все'],['pl','Плейлисты'],['art','Исполнители'],['alb','Альбомы'],['tracks','Треки']];
  let h=`<div class="mx-chips">${chips.map(([k,t])=>`<button class="${_mxS.chip===k?'on':''}" onclick="_mxChipGo('${k}')">${t}</button>`).join('')}</div>`;
  const c=_mxS.chip;h+='<div class="mx-list-view">';
  if(c==='all'||c==='pl'){
    if(c==='all')h+=`<div class="mx-imp" onclick="_mxImport()"><div><b>Импортировать треки</b><span>Свои файлы и плейлист списком из Спотифая или Яндекс Музыки</span></div>${_MX_ICO.imp}</div>`;
    h+=`<div class="mx-card mx-liked" onclick="_mxOpenLiked()"><div class="mx-card-t"><b>Любимые треки</b><span>${_mxN(_mxLikedItems().length)}</span></div><span class="mx-liked-cv">${_MX_ICO.heart}</span></div>`;
    if(c==='pl')h+=_mxCard('_mmPlNew()',`<span class="mm-cv-none mm-pl-new">${_MM_ICO.plus}</span>`,'Создать плейлист','Можно сразу из списка песен');
    h+=_mmPls().map(p=>_mxCard(`_spMusicPl('${esc(p.id)}')`,_mmPlCover(p),p.name,'Плейлист · '+_mxN(_mmPlItems(p).length))).join('');
  }
  if(c==='all'||c==='art'){
    const A=_mxGroups('artist');
    h+=c==='all'?A.slice(0,12).map(_mxArtistCard).join(''):'<div class="mx-groups"></div>';
  }
  if(c==='alb'){
    const A=_mxGroups('album');
    h+=A.length?'<div class="mx-groups"></div>':'<div class="px-empty">Альбомы берутся из тегов треков — у твоих треков их пока нет</div>';
  }
  if(c==='tracks'){
    h+=`<div class="mm-top"><button class="wal-btn" onclick="_mmPick()">${_MM_ICO.plus} Добавить треки</button>
        <button class="mm-ib mm-shuf${_mm.shuffle?' on':''}" onclick="_mmShufToggle()" title="Перемешивание">${_MM_ICO.shuffle}</button></div>
      <div class="mm-say" id="mmSay" style="display:none"></div>
      <input class="lm-inp mm-q" id="mmQ" placeholder="Поиск по моей музыке" value="${esc(_mm.q||'')}" oninput="_mm.q=this.value;_mmPaint()">
      <div class="mm-cloud" id="mmCloud"></div>
      <div class="sp-card mm-list" id="mmList"></div>
      <div class="sp-sec mm-fam-h">Семейный доступ</div>
      <div class="sp-card sp-pad" id="mmFam"></div>
      <div class="sp-hint">Близкие друзья (до 20 человек) могут слушать всю твою музыку целиком.</div>`;
  }
  if(!_mm.list.length&&c!=='tracks')h+=`<div class="mx-empty">${_MM_ICO.note}<b>Здесь будет твоя музыка</b><span>Добавь свои треки — они будут на всех твоих устройствах, с текстом и без интернета.</span><button class="wal-btn" onclick="_mmPick()">${_MM_ICO.plus} Добавить треки</button></div>`;
  return h+'</div>';
}
function _mxImport(){
  _pxSheet(`<div class="px-sh-t">Импорт музыки</div><div class="mm-acts">
    <button onclick="_pxSheetClose();_mmPick()">Добавить файлы с устройства</button>
    <button onclick="_pxSheetClose();_mmPlNew()">Плейлист списком (из Спотифая, Яндекс Музыки)</button></div>
    <div class="mm-imp-h" style="margin-top:10px">Скопируй список песен «Исполнитель — Название» — SLON соберёт плейлист в том же порядке из твоих треков, а недостающие подтянутся, когда добавишь файлы.</div>`);
}
// ── главная ──
// Ближние обложки входят в первый кадр. Остальные не участвуют
// в расчёте геометрии, пока панель начинает выезжать из-за края.
function _mxShelf(items,render){
  // До 640 px помещаются пять карточек. Чтение innerWidth после переключения
  // страницы заставляло браузер делать лишний синхронный расчёт стилей.
  const count=document.body.classList.contains('mx-fullscreen-body')?12:5;
  const visible=items.slice(0,count).map(render).join('');
  return visible+(items.length>count?'<template class="mx-tail">'+items.slice(count).map(render).join('')+'</template>':'');
}
const _mxPendingArtists='<div class="mx-pending-art" aria-hidden="true"><div class="mx-h2">Твои исполнители</div><div class="mx-row"></div></div>';
function _mxArtistShelf(){
  const A=_mxGroups('artist');
  return !A.length?'':`<div class="mx-h2">Твои исполнители</div><div class="mx-row">${_mxShelf(A.slice(0,12),g=>`<div class="mx-sq art" onclick="_mxOpenGroup('artist',${esc(JSON.stringify(g.name)).replace(/"/g,'&quot;')})">${_mxArtCv(g)}<b>${esc(g.name)}</b></div>`)}</div>`;
}
function _mxFillShelves(view){
  const pending=view.querySelector('.mx-pending-art');
  if(!pending&&!view.querySelector('template.mx-tail'))return;
  requestAnimationFrame(()=>setTimeout(()=>{
    if(!view.isConnected||(pending&&!pending.isConnected))return;
    if(pending){
      const html=_mxArtistShelf();
      pending.outerHTML=html;
      if(view._markup)view._markup=view._markup.replace(_mxPendingArtists,()=>html);
    }
    for(const slot of view.querySelectorAll('template.mx-tail'))slot.replaceWith(slot.content);
  },0));
}
function _mxHome(){
  const rec=_mmByIds(_mxRecentGet());
  const h0=new Date().getHours(),hi=h0<5?'Доброй ночи':h0<12?'Доброе утро':h0<18?'Добрый день':'Добрый вечер';
  let h=`<div class="mx-hi">${hi}</div>`;
  if(!_mm.list.length)return h+`<div class="mx-empty">${_MM_ICO.note}<b>Добавь свою музыку</b><span>Файлы с устройства — с текстом, обложками и без интернета.</span><button class="wal-btn" onclick="_mmPick()">${_MM_ICO.plus} Добавить треки</button></div>`;
  const pls=_mmPls();
  h+=`<div class="mx-grid">`+[{on:'_mxOpenLiked()',cv:`<span class="mx-liked-cv sm">${_MX_ICO.heart}</span>`,t:'Любимые треки'},
    ...pls.slice(0,5).map(p=>({on:`_spMusicPl('${esc(p.id)}')`,cv:_mmPlCover(p),t:p.name}))]
    .map(x=>`<div class="mx-tile" onclick="${x.on}">${x.cv}<b>${esc(x.t)}</b></div>`).join('')+`</div>`;
  h+=_slonWaveHomeCard();
  if(rec.length)h+=`<div class="mx-h2">Недавно слушал</div><div class="mx-row">${_mxShelf(rec.slice(0,12),it=>`<div class="mx-sq" onclick="_mm.src='lib';_mmPlay('${esc(it.id)}',_mxRecentGet().map(k=>(_mm.list.find(x=>x.id===k||x.cid===k)||{}).id).filter(Boolean))">${_mxCv(it.coverUrl)}<b>${esc(it.title)}</b><span>${esc(it.artist)}</span></div>`)}</div>`;
  // Не задерживаем первый кадр при холодном открытии большой медиатеки.
  h+=_mm.list.length>=100&&!_mxIndex.get(_mm.list)?.artist?_mxPendingArtists:_mxArtistShelf();
  const fresh=_mm.list.slice(0,12);
  h+=`<div class="mx-h2">Недавно добавлены</div><div class="mx-row">${_mxShelf(fresh,it=>`<div class="mx-sq" onclick="_mm.src='lib';_mmPlay('${esc(it.id)}',_mm.list.map(x=>x.id))">${_mxCv(it.coverUrl)}<b>${esc(it.title)}</b><span>${esc(it.artist)}</span></div>`)}</div>`;
  return h;
}
// ── поиск ──
const _mxRq=()=>{try{return JSON.parse(localStorage.getItem('sl_mm_rq')||'[]');}catch(e){return [];}};
// Каталог содержит только метаданные. Звук своей медиатеки идёт через обычную
// очередь SLON. Видео остаётся в видимом плеере сервиса, без извлечения аудио.
const _mxCatalogCache=new Map(),_mxCatalogInFlight=new Map();
const _mxYTIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>'; // Simple Icons, CC0
const _mxSearchKey=s=>_mxGKey(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const _mxKeywords=q=>_mxSearchKey(q).split(' ').filter(Boolean);
const _mxHasWords=(s,words)=>{const haystack=_mxSearchKey(s);return words.length>0&&words.every(w=>haystack.includes(w));};
function _mxSearchLibrary(q){
  const words=_mxKeywords(q);
  const family=(_mmFam.withMe||[]).flatMap(name=>_mmFam.of[name]||[]);
  const all=[..._mm.list,...family];
  return all.filter(t=>_mxHasWords([t.artist,t.title,t.album].join(' '),words));
}
function _mxSameTrack(a,b){
  if(_mxSearchKey(a.title)!==_mxSearchKey(b.title))return false;
  const left=_mxSearchKey(a.artist),right=_mxSearchKey(b.artist);
  const name=left&&right&&(left===right||_mxSearchKey(_mxArtistOf(a))===_mxSearchKey(_mxArtistOf(b)));
  return name&&(!a.dur||!b.dur||Math.abs(a.dur-b.dur)<=3);
}
function _mxUniqueTracks(items,local=[]){
  const found=local.slice();
  return items.filter(t=>{
    if(found.some(x=>_mxSameTrack(x,t)))return false;
    found.push(t);return true;
  });
}
function _mxPlayLibrary(t,queue){
  if(t.friend&&!_mmFam.withMe.includes(t.friend))return;
  _mxRqAdd();_mxStopEmbed();_mm.src='lib';_mmPlay(t.id,queue.map(x=>x.id));
}
function _mxCoverSources(x){
  const album=x.album||{},urls=[album.cover_medium,album.cover_big,album.cover,album.cover_small,album.cover_xl];
  if(/^\d+$/.test(album.id))urls.push('https://api.deezer.com/album/'+album.id+'/image?size=medium');
  return [...new Set(urls.filter(u=>typeof u==='string'&&/^https?:\/\/(?:[\w.-]+\.dzcdn\.net|api\.deezer\.com|[\w.-]+\.deezer\.com)\/[^"'<>\s]*$/i.test(u))
    .map(u=>u.replace(/^http:/i,'https:')))];
}
// Встроенная картинка из собственной медиатеки для того же альбома/исполнителя.
function _mxAlbumCovers(){
  const index=new Map();
  for(const it of _mm.list){
    if(!it.coverUrl||!it.artist)continue;
    const artist=_mxSearchKey(_mxArtistOf(it));
    if(it.album)index.set(artist+'|'+_mxSearchKey(it.album),it.coverUrl);
    index.set(artist+'@'+_mxSearchKey(it.title),it.coverUrl);
  }
  return index;
}
function _mxPutCover(row,t,covers,eager=false){
  const old=row.querySelector('img,.mm-cv-none');if(!old)return;
  const artist=_mxSearchKey(_mxArtistOf(t));
  const own=covers.get(artist+'|'+_mxSearchKey(t.album))||covers.get(artist+'@'+_mxSearchKey(t.title));
  const urls=[...new Set([own,...t.covers].filter(Boolean))];
  const fallback=document.createElement('span');
  fallback.className='mm-cv-none mx-art-empty';fallback.setAttribute('aria-hidden','true');
  const label=t.album||t.title||t.artist||'';
  fallback.textContent=label.split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]||'').join('').toUpperCase();
  fallback.style.setProperty('--mx-hue',String(Array.from(label).reduce((n,c)=>(n*31+c.codePointAt(0))%360,27)));
  if(!urls.length){old.replaceWith(fallback);return;}
  const image=document.createElement('img');
  image.alt='';image.decoding='async';image.loading=eager?'eager':'lazy';
  image.referrerPolicy='no-referrer';
  let i=0;
  const next=()=>{
    if(i<urls.length)image.src=urls[i++];
    else image.replaceWith(fallback);
  };
  image.onerror=next;
  image.onload=()=>{if(image.naturalWidth<16)next();};
  old.replaceWith(image);next();
}
function _mxCatalogItems(data,album){
  if(!Array.isArray(data))throw Error('Нет результатов');
  const items=[],ids=new Set();
  for(const x of data){
    if(!x?.title||!/^\d+$/.test(x.id)||ids.has(String(x.id)))continue;
    ids.add(String(x.id));
    const record=album?{...x,album,artist:x.artist||album.artist}:x;
    const t=_trOf(record);
    t.title=x.title;t.album=record.album?.title||'';t.albumId=record.album?.id;
    t.covers=_mxCoverSources(record);t.cover=t.covers[0]||'';
    items.push(t);
  }
  return items;
}
function _mxCatalogFetch(q,index=0){
  const key=index+' '+q.toLowerCase(),cached=_mxCatalogCache.get(key);
  if(cached&&Date.now()-cached.at<90000)return Promise.resolve(cached.page);
  if(_mxCatalogInFlight.has(key))return _mxCatalogInFlight.get(key);
  const request=_dzJsonp('/search?limit=50&index='+index+'&q='+encodeURIComponent(q)).then(data=>{
    const tracks=_mxCatalogItems(data?.data);
    const offset=index+data.data.length;
    const page={tracks,next:data.data.length&&offset<data.total?offset:0};
    _mxCatalogCache.set(key,{page,at:Date.now()});
    if(_mxCatalogCache.size>16)_mxCatalogCache.delete(_mxCatalogCache.keys().next().value);
    return page;
  }).finally(()=>_mxCatalogInFlight.delete(key));
  _mxCatalogInFlight.set(key,request);return request;
}
function _mxVideoLink(raw){
  try{
    const u=new URL(raw);
    if(u.protocol!=='https:'||u.port||u.username||u.password)return null;
    const host=u.hostname.replace(/^www\./,'');
    if(!['youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(host))return null;
    const id=host==='youtu.be'?u.pathname.slice(1):u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
    if(/^[\w-]{11}$/.test(id||''))return {id};
    const list=u.searchParams.get('list');
    if(u.pathname==='/playlist'&&/^[\w-]{10,90}$/.test(list||''))return {list};
  }catch(e){}
  return null;
}
function _mxStopEmbed(){
  const frame=$('mxVideoFrame');if(frame){frame.remove();_pxSheetClose();}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)_mxStopEmbed();});
function _mxVideoPlay(video){
  if(!video||!(video.id?/^[\w-]{11}$/.test(video.id):/^[\w-]{10,90}$/.test(video.list||'')))return;
  const url=new URL('https://www.youtube.com/embed/'+(video.id?encodeURIComponent(video.id):''));
  if(!video.id){url.searchParams.set('listType','playlist');url.searchParams.set('list',video.list);}
  url.searchParams.set('playsinline','1');url.searchParams.set('autoplay','1');
  _pxAudio?.pause();
  _pxSheet('<div class="mx-viewer"><b>'+esc(video.title||'Проигрыватель')+'</b></div>');
  const frame=document.createElement('iframe');frame.id='mxVideoFrame';frame.title=video.title||'YouTube';
  frame.allow='autoplay; encrypted-media; fullscreen';frame.allowFullscreen=true;
  frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=url.href;
  $('pxSheet').querySelector('.mx-viewer').append(frame);
  $('pxSheet').querySelectorAll('.px-sheet-bd,.px-sheet-x').forEach(el=>el.addEventListener('click',()=>frame.remove()));
}
function _mxVideoLinkRow(box,link){
  box.innerHTML='<button type="button" class="mx-video-link">'+_mxYTIcon+'<span>Включить '+(link.id?'трек':'плейлист')+' в СЛОНе</span>'+_MM_ICO.play+'</button>';
  box.firstChild.onclick=()=>_mxVideoPlay(link);
}
const _mxNativeMusic=()=>window.webkit?.messageHandlers?.slonMusic;
async function _mxNativeOpen(q){
  if(!_mxNativeMusic())return false;
  try{
    const ok=await _mxNativeMusic().postMessage(q);
    if(ok)_pxAudio?.pause();
    return !!ok;
  }catch(e){return false;}
}
const _mxVideoQueries=new Map(),_mxVideoChosen=new Map();
function _mxPlayChoice(query,v){
  _mxVideoChosen.set(_lrcScope(query),v);
  if(_mxVideoChosen.size>64)_mxVideoChosen.delete(_mxVideoChosen.keys().next().value);
  _mxVideoPlay(v);
}
function _mxVideoExact(track,v){
  const name=_mxSearchKey(track.title),by=_mxSearchKey(track.artist);
  if(!name||!by||!v.channel||!v.title)return false;
  const title=_mxSearchKey(v.title.replace(/\s*[(\[]official (?:audio|video|music video)[)\]]\s*$/i,''));
  const artist=_mxSearchKey(v.channel.replace(/\s*-\s*Topic$/i,''));
  return artist===by&&(title===name||title===by+' '+name);
}
async function _mxVideoSearch(q){
  const key=q.toLowerCase(),cached=_mxVideoQueries.get(key);
  if(cached&&Date.now()-cached.at<300000)return cached.task;
  const task=api('/music/youtube',{q},{retry:false,timeoutMs:8000}).then(data=>{
    if(!Array.isArray(data.items))throw Error('Нет доступа к поиску');
    return data.items.filter(v=>v&&/^[\w-]{11}$/.test(v.id)&&v.title);
  }).catch(e=>{_mxVideoQueries.delete(key);throw e;});
  _mxVideoQueries.set(key,{at:Date.now(),task});
  if(_mxVideoQueries.size>16)_mxVideoQueries.delete(_mxVideoQueries.keys().next().value);
  return task;
}
function _mxVideoChoices(body,items,q){
  body.replaceChildren();
  for(const v of items){
    const row=document.createElement('button');row.type='button';row.className='mx-video-row';
    const img=document.createElement('img');img.alt='';img.src=/^https:\/\/i\.ytimg\.com\//.test(v.cover||'')?v.cover:'https://i.ytimg.com/vi/'+v.id+'/mqdefault.jpg';
    const title=document.createElement('b'),channel=document.createElement('span');
    const text=document.createElement('span');text.className='mx-video-text';
    title.textContent=v.title;channel.textContent=v.channel;text.append(title,channel);
    row.append(img,text);row.onclick=()=>_mxPlayChoice(q,v);body.append(row);
  }
}
async function _mxCatalogShow(track){
  const query=track?[track.artist,track.title].filter(Boolean).join(' '):_mxS.q.trim();
  if(!query){$('mxQ')?.focus();return;}
  const link=_mxVideoLink(query);
  if(link){_mxVideoPlay(link);return;}
  _mxRqAdd();
  if(track){
    const local=_mxSearchLibrary(track.title).find(t=>_mxSameTrack(t,track));
    if(local){_mxPlayLibrary(local,[local]);return;}
  }
  const chosen=track&&_mxVideoChosen.get(_lrcScope(query));
  if(chosen){_mxVideoPlay(chosen);return;}
  // При доступном поиске точное совпадение запускается и на Mac в один клик.
  const nativeLookup=!!(_mxNativeMusic()&&track&&_mm.videoSearch);
  if(!nativeLookup&&_mxNativeMusic()&&await _mxNativeOpen(query))return;
  _pxSheet('<div class="mx-source-sheet"><div class="mx-source-song">'+_mxYTIcon+'<b>'+esc(query)+'</b></div><div id="mxVideoOptions" aria-live="polite">Ищем запись…</div></div>');
  const body=$('mxVideoOptions');
  let items=null,cancelled=false;
  $('pxSheet').querySelectorAll('.px-sheet-bd,.px-sheet-x').forEach(el=>el.addEventListener('click',()=>cancelled=true));
  try{items=await _mxVideoSearch(query);}catch(e){}
  if(cancelled||!body.isConnected||body!==$('mxVideoOptions'))return;
  if(items?.length){
    // Показываем отдельные результаты сервиса. Не заменяем студийную запись
    // случайным кавером, концертной версией или роликом с похожим названием.
    const exact=track&&items.find(item=>_mxVideoExact(track,item));
    if(exact)_mxPlayChoice(query,exact);
    else _mxVideoChoices(body,items,query);
    return;
  }
  if(nativeLookup&&await _mxNativeOpen(query)){
    if(body===$('mxVideoOptions'))_pxSheetClose();
    return;
  }
  body.innerHTML='<div class="mx-v-note">'+(items?'Подходящих записей нет.':'Поиск видео сейчас недоступен.')+' Можно вставить ссылку на трек.</div>'+
    '<form class="mx-v-form"><input type="url" aria-label="Ссылка на трек" placeholder="Ссылка на запись" required><button type="submit" aria-label="Включить">'+_MM_ICO.play+'</button></form>';
  const form=body.querySelector('form');
  form.onsubmit=e=>{
    e.preventDefault();const link=_mxVideoLink(form.querySelector('input').value.trim());
    if(link){_mxPlayChoice(query,link);return;}
    form.querySelector('input').setCustomValidity('Нужна ссылка на видео или плейлист');
    form.reportValidity();
  };
  form.oninput=()=>form.querySelector('input').setCustomValidity('');
}
function _mxCatalogRows(parent,items,label,covers){
  if(!items.length)return;
  if(label){
    const heading=document.createElement('div');heading.className='mx-h2';
    heading.textContent=label;parent.append(heading);
  }
  const frag=document.createDocumentFragment();
  for(const [i,t] of items.entries()){
    const row=document.createElement('button');row.type='button';row.className='mm-tr mx-dz-song';
    if(parent.id==='mxDz'&&parent.closest('#mxRes')?.querySelector('.mxc-title-track [data-catalog-id="'+t.id+'"]'))continue;
    row.dataset.catalogId=String(t.id);
    const sec=Math.round(t.dur)||0;
    const dur=sec>0?Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):'';
    row.innerHTML=_mxCv('')+'<span class="mm-tr-t"><b>'+esc(t.title)+'</b><span>'+esc(t.artist)+'</span></span>'+
      '<span class="mx-dz-time">'+dur+'</span>'+_mxYTIcon;
    row.setAttribute('aria-label',t.artist+' — '+t.title+', найти запись в YouTube');
    _mxPutCover(row,t,covers,i<8);
    row.onclick=()=>_mxCatalogShow(t);
    frag.append(row);
  }
  parent.append(frag);
}
async function _mxCatalogResults(d,q,local){
  const current=()=>d.isConnected&&q===_mxS.q.trim();
  const shown=local.slice(),covers=_mxAlbumCovers();
  let next=0;
  async function load(){
    const page=await _mxCatalogFetch(q,next);
    if(!current())return;
    const rows=[...$('mxRes').querySelectorAll('[data-library-item]')];
    page.tracks.forEach(t=>{
      if(!t.covers.length)return;
      const i=local.findIndex(it=>!it.coverUrl&&_mxSameTrack(it,t));
      if(i>=0&&rows[i]&&!rows[i].querySelector('img'))_mxPutCover(rows[i],t,covers,i<8);
    });
    const tracks=_mxUniqueTracks(page.tracks,shown);
    _mxCatalogRows(d,tracks,d.querySelector('.mx-dz-song')?'':'Каталог',covers);
    shown.push(...tracks);
    next=page.next;
    if(next){
      const more=document.createElement('button');more.type='button';more.className='mx-retry';
      more.textContent='Ещё треки';
      more.onclick=async()=>{
        more.disabled=true;
        try{await load();more.remove();}
        catch(e){more.textContent='Повторить';more.disabled=false;}
      };
      d.append(more);
    }else if(page.tracks.length&&page.tracks.length<6){
      const words=_mxKeywords(q);
      const best=page.tracks.slice().sort((a,b)=>{
        const miss=t=>words.filter(w=>!_mxSearchKey(t.title+' '+t.artist).includes(w)).length*10+_mxKeywords(t.title).length;
        return miss(a)-miss(b);
      })[0];
      if(!/^\d+$/.test(best.albumId))return;
      try{
        const album=await _dzJsonp('/album/'+best.albumId);
        if(!current()||!album?.tracks?.data||!album.title)return;
        const related=_mxUniqueTracks(_mxCatalogItems(album.tracks.data,album),shown);
        _mxCatalogRows(d,related,'Из альбома «'+album.title+'»',covers);
      }catch(e){}
    }
  }
  try{await load();}catch(e){
    if(current())d.innerHTML='<div class="px-empty">Каталог не отвечает. <button class="mx-retry" type="button" onclick="_mxSearchRun()">Повторить</button></div>';
  }
}
function _mxSearchHtml(){return `<div class="mx-sbox">${_MX_ICO.search}<input id="mxQ" placeholder="Трек, альбом, исполнитель" value="${esc(_mxS.q).replace(/"/g,'&quot;')}" oninput="_mxS.q=this.value;clearTimeout(_mxS.t);_mxS.t=setTimeout(_mxSearchRun,250)"><button class="mx-source-more" type="button" aria-label="Поиск музыки на YouTube" onclick="_mxCatalogShow()">${_mxYTIcon}</button></div><div id="mxRes"></div>`;}
async function _mxSearchRun(){
  const box=$('mxRes');if(!box)return;const q=_mxS.q.trim().toLowerCase();
  if(!q){const r=_mxRq();box.innerHTML=r.length?`<div class="mx-h2">Недавно искали</div>`+r.map((x,i)=>`<div class="mm-tr" onclick="_mxS.q=${esc(JSON.stringify(x)).replace(/"/g,'&quot;')};$('mxQ').value=_mxS.q;_mxSearchRun()">${_mxCv('')}<div class="mm-tr-t"><b>${esc(x)}</b><span>Запрос</span></div><button class="px-mini" onclick="event.stopPropagation();_mxRqDel(${i})">${_MM_ICO.x}</button></div>`).join(''):'<div class="px-empty">Ищи по своей музыке и по каталогу</div>';return;}
  const video=_mxVideoLink(_mxS.q.trim());
  if(video){_mxVideoLinkRow(box,video);return;}
  const tr=_mxUniqueTracks(_mxSearchLibrary(q).slice(0,100));
  const ar=_mxGroups('artist').filter(g=>g.name.toLowerCase().includes(q)).slice(0,8);
  const pl=_mmPls().filter(p=>p.name.toLowerCase().includes(q));
  let h='';
  if(ar.length){
    const topAr=ar[0];
    const topTracks=topAr.items.map(x=>x.id);
    const topTracksJ=esc(JSON.stringify(topTracks)).replace(/"/g,'&quot;');
    h+=`<div class="mx-h2">Исполнитель</div>
      <div class="mx-art-card-featured" onclick="_mxRqAdd();_mxOpenGroup('artist',${esc(JSON.stringify(topAr.name)).replace(/"/g,'&quot;')})">
        <div class="mx-art-feat-av">${_mxArtCv(topAr)}</div>
        <div class="mx-art-feat-info">
          <div class="mx-art-feat-badge">Исполнитель</div>
          <div class="mx-art-feat-name">${esc(topAr.name)}</div>
          <div class="mx-art-feat-meta">${_mxN(topAr.items.length)} в медиатеке · нажми для профиля</div>
        </div>
        <button class="mx-art-feat-play" onclick="event.stopPropagation();_mxRqAdd();_mm.src='artist:${esc(topAr.name)}';_mmPlay('${esc(topAr.items[0].id)}',${topTracksJ})" title="Слушать">
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>
        </button>
      </div>`;
    if(ar.length>1){
      h+=`<div class="mx-h2" style="font-size:13px;opacity:0.8;margin-top:4px">Другие исполнители</div>`+ar.slice(1).map(g=>_mxCard(`_mxRqAdd();_mxOpenGroup('artist',${esc(JSON.stringify(g.name)).replace(/"/g,'&quot;')})`,_mxArtCv(g),g.name,'Исполнитель · '+_mxN(g.items.length))).join('');
    }
  }
  if(pl.length)h+=`<div class="mx-h2">Плейлисты</div>`+pl.map(p=>_mxCard(`_mxRqAdd();_spMusicPl('${esc(p.id)}')`,_mmPlCover(p),p.name,'Плейлист · '+_mxN(_mmPlItems(p).length))).join('');
  if(tr.length)h+='<div class="mx-h2">В медиатеке</div>'+tr.map(it=>_mxTrRow(it,'').replace('class="mm-tr','data-library-item class="mm-tr')).join('');
  h='<div id="mxExplore"></div>'+h;
  h+=`<div id="mxDz" aria-live="polite"></div>`;
  h+=`<div class="mx-other-results"><div class="mx-h2">Треки</div><div id="mxHm"><div class="px-empty">Поиск треков…</div></div></div>`;
  box.innerHTML=h||'<div class="px-empty">Ничего не нашли</div>';
  box.querySelectorAll('[data-library-item]').forEach((row,i)=>row.onclick=()=>_mxPlayLibrary(tr[i],tr));
  _mmPaintPlay();
  const my=_mxS.q;
  const catalog=Promise.all([_mxCatalogResults($('mxDz'),my.trim(),tr),_mxReleases.search($('mxExplore'),my.trim(),tr)]);

  // Поиск треков: полные треки без цензуры, прослушивание и добавление в медиатеку
  if(typeof _hmSearch==='function'){
    _hmSearch(my).then(tracks=>{
      if(my!==_mxS.q)return;
      window._mxHm=tracks;
      const d=$('mxHm');
      if(d){
        d.innerHTML=tracks.length?tracks.map((t,i)=>{
          const inLib=_mm.list.some(x=>x.title.toLowerCase()===t.title.toLowerCase()&&x.artist.toLowerCase()===t.artist.toLowerCase());
          return `<div class="mm-tr" onclick="_hmPlay(window._mxHm[${i}],this.querySelector('.px-play'))">
            ${_mxCv(t.cover)}
            <div class="mm-tr-t"><b>${esc(t.title)}</b><span>${esc(t.artist)}${t.durStr?' · '+t.durStr:''}</span></div>
            <div class="hm-acts" onclick="event.stopPropagation()">
              <button class="hm-add-btn${inLib?' added':''}" ${inLib?'disabled':''} onclick="_hmAdd(window._mxHm[${i}],this)">${inLib?'✓ В медиатеке':'+ В медиатеку'}</button>
              <button class="px-play" data-trplay="hm_${t.id}" onclick="_hmPlay(window._mxHm[${i}],this)">
                <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              </button>
            </div>
          </div>`;
        }).join(''):'<div class="px-empty">Ничего не найдено</div>';
        _pxBtns();
      }
    }).catch(e=>{
      const d=$('mxHm');if(d)d.innerHTML='<div class="px-empty">Каталог временно недоступен</div>';
    });
  }
  return catalog;
}
function _mxRqAdd(){const q=_mxS.q.trim();if(!q)return;let r=_mxRq().filter(x=>x!==q);r.unshift(q);try{localStorage.setItem('sl_mm_rq',JSON.stringify(r.slice(0,15)));}catch(e){}}
function _mxRqDel(i){const r=_mxRq();r.splice(i,1);try{localStorage.setItem('sl_mm_rq',JSON.stringify(r));}catch(e){}_mxSearchRun();}

// ── строка трека (обложка, название, «скачано», ⋯) ──
const _mxOnDev=it=>!!(it&&(it.local||it.ncached));
function _mxTrRow(it,on,extra){
  return `<div class="mm-tr mx-tr${_pxAudioId==='mm_'+it.id&&_pxAudio&&!_pxAudio.paused?' cur':''}" data-mm="${esc(it.id)}" onclick="${on}">${_mxCv(it.coverUrl)}
    <div class="mm-tr-t"><b>${esc(it.title)}</b><span>${_mxOnDev(it)?`<i class="mx-ok">${_MX_ICO.dlOk}</i>`:''}${esc(it.artist||'Неизвестный исполнитель')}</span></div>
    ${extra||`<button class="px-mini" onclick="event.stopPropagation();_mmMenu('${esc(it.id)}')" title="Ещё">${_MM_ICO.more}</button>`}</div>`;
}

// ── страница списка: плейлист / любимые / исполнитель / альбом ──
function _mxPlayRow(row){
  const view=row.closest('.mx-list');
  if(!view?._ids)return;
  _mm.src=view._src;
  _mmPlay(row.dataset.mm,view._ids.slice());
}
function _mxRows(view,items,src,ids,editId){
  // Очередь хранится один раз на список, независимо от числа строк в DOM.
  view._ids=ids;view._src=src;
  if(!items.length){view.innerHTML='<div class="px-empty">Пока пусто</div>';return;}
  _uiRows(view,items,it=>_mxTrRow(it,'_mxPlayRow(this)',editId?
    `<button class="px-mini" title="Убрать из плейлиста" onclick="event.stopPropagation();_mmPlRemove('${esc(editId)}','${esc(it.cid||it.id)}')">${_MM_ICO.x}</button>`:null),62);
}
function _mxListPage(box,o){
  // o: {title, cover(url), sub, items, src, pid, owner}
  const ids=o.items.map(x=>x.id),idsJ=esc(JSON.stringify(ids)).replace(/"/g,'&quot;');
  const all=o.items.length&&o.items.every(_mxOnDev);
  box.innerHTML=`<div class="mx-hero" style="--hc:${o.hc||'transparent'}">
      <div class="mx-hero-cv${o.round?' round':''}">${o.coverHtml||_mxCv(o.cover)}</div>
      <div class="mx-hero-t">${esc(o.title)}</div>
      <div class="mx-hero-s">${o.owner?`<span class="mx-own">${_wallAv?_wallAv(myUsername):''}${esc(typeof _myFullName==='function'&&_myFullName().trim()||myNick||('@'+myUsername))}</span> · `:''}${_mxN(o.items.length)}</div>
    </div>
    <div class="mx-acts">
      <button class="mx-ib" title="${all?'Всё на устройстве':'Скачать всё на устройство'}" onclick="_mxDlAll(${idsJ})">${all?_MX_ICO.dlOk:_MX_ICO.dl}</button>
      ${o.menu?`<button class="mx-ib" onclick="${o.menu}" title="Ещё">${_MM_ICO.more}</button>`:''}
      <i></i>
      <button class="mx-ib mm-shuf${_mm.shuffle?' on':''}" onclick="_mmShufToggle()" title="Перемешивание">${_MM_ICO.shuffle}</button>
      <button class="mx-play" data-mmsrc="${esc(o.src)}" onclick="_mmSrcPlay(this.dataset.mmsrc,${idsJ})">${_MM_ICO.play}</button>
    </div>
    ${o.pid?`<div class="mx-edit-row"><button class="mx-pill" onclick="_mxS.edit=!_mxS.edit;_mmPlPagePaint('${esc(o.pid)}')">${_MX_ICO.edit} ${_mxS.edit?'Готово':'Изменить'}</button>${_mxS.edit?`<button class="mx-pill" onclick="_mmPlPickTracks('${esc(o.pid)}')">${_MM_ICO.plus} Добавить треки</button>`:''}</div>`:''}
    ${o.want||''}
    <div class="mx-list"></div>`;
  _mxRows(box.querySelector('.mx-list'),o.items,o.src,ids,_mxS.edit&&o.pid);
}
async function _mxDlAll(ids){
  const items=ids.map(id=>_mmFind(id)).filter(x=>x&&!_mxOnDev(x));
  if(!items.length){toast('Всё уже на устройстве');return;}
  const P=typeof _NPL==='function'&&_NPL();
  if(P){const urls=items.map(_npUrl).filter(Boolean);_mm._npTodo=(_mm._npTodo||0)+urls.length;_npListen();P.cache({urls}).catch(()=>{});toast('Скачиваем: '+urls.length);return;}
  toast('Скачиваем: '+items.length);
  let i=0;const w=async()=>{while(i<items.length){const it=items[i++];if(it.url)await _mmCache(it);}};
  await Promise.all([w(),w(),w()]);_mxRefresh();const pp=$('mmPlPage');if(pp)_mmPlPagePaint(pp.dataset.pl);
}
// цвет шапки — по обложке
function _mxHeroColor(url,sel){
  if(!url)return;_covColor(url).then(c=>{if(!c)return;const m=c.match(/hsl\((\d+) (\d+)%/);if(!m)return;
    const el=document.querySelector(sel);if(el)el.style.setProperty('--hc',`hsl(${m[1]} ${Math.min(60,+m[2])}% 30%)`);});
}
// плейлист — новая страница (та же функция, её зовёт остальной код)
function _mmPlPagePaint(id){
  const box=$('mmPlPage');if(!box||box.dataset.pl!==id)return;
  const p=_mmPlById(id);if(!p){box.innerHTML='<div class="px-empty">Плейлист удалён</div>';return;}
  const l=_mmPlItems(p),last=l[l.length-1];
  _mxListPage(box,{title:p.name,cover:last&&last.coverUrl,items:l,src:'pl:'+id,pid:id,owner:true,menu:`_mmPlMenu('${esc(id)}')`,
    want:p.want&&p.want.length?`<button class="mm-fam-add" onclick="_mmPlRefill('${esc(id)}')">${_MM_ICO.plus} Дособрать из списка <span>ждут ${p.want.length}</span></button>`:''});
  _mxHeroColor(last&&last.coverUrl,'#mmPlPage .mx-hero');
  _mmPaintPlay();
};
{const f=_spMusicPl;_spMusicPl=function(id){_mxS.edit=false;const r=f.apply(this,arguments);$('mmPlPage')?.classList.add('mx-pl');return r;};}
function _mxOpenLiked(){
  const page=_spPush('Любимые треки','<div class="mm-page mx-pl" id="mxLiked"></div>',{right:_mxPushHdrBtns()});
  const paint=()=>{const b=$('mxLiked');if(!b)return;const l=_mxLikedItems();
    _mxListPage(b,{title:'Любимые треки',coverHtml:`<span class="mx-liked-cv big">${_MX_ICO.heart}</span>`,items:l,src:'likes',owner:true});_mmPaintPlay();};
  page._paint=paint;paint();
}
function _mxOpenGroup(kind,name){
  if(kind==='artist'){
    _mxOpenArtistProfile(name);
    return;
  }
  const g=_mxGroups(kind).find(x=>x.name===name);if(!g)return;
  _spPush(esc(name),'<div class="mm-page mx-pl" id="mxGroup"></div>',{right:_mxPushHdrBtns()});
  const b=$('mxGroup');
  const cv=g.cover;
  _mxListPage(b,{title:name,cover:cv,round:false,items:g.items,src:kind+':'+name});
  _mxHeroColor(cv,'#mxGroup .mx-hero');_mmPaintPlay();
}

function _mxOpenArtistProfile(name){
  const g=_mxGroups('artist').find(x=>x.name===name);if(!g)return;
  _spPush(esc(name),'<div class="mm-page mx-pl" id="mxGroup"></div>',{right:_mxPushHdrBtns()});
  const b=$('mxGroup');
  const cv=_mxArtPic(name)||g.cover;

  // Сортировка: самые популярные (лайки, недавние) первыми
  const likes=new Set(_mxLikes());
  const recList=_mxRecentGet();
  const recMap=new Map(recList.map((k,idx)=>[k, recList.length - idx]));
  const sortedItems=[...g.items].sort((a,b)=>{
    const aScore=(likes.has(a.id)||likes.has(a.cid)?1000:0) + (recMap.get(a.id)||recMap.get(a.cid)||0);
    const bScore=(likes.has(b.id)||likes.has(b.cid)?1000:0) + (recMap.get(b.id)||recMap.get(b.cid)||0);
    return bScore - aScore;
  });

  const ids=sortedItems.map(x=>x.id);
  const idsJ=esc(JSON.stringify(ids)).replace(/"/g,'&quot;');
  const all=sortedItems.length&&sortedItems.every(_mxOnDev);

  // Первые 4 трека открыты, остальные — под кнопкой с анимацией
  const topCount=4;
  const firstTracks=sortedItems.slice(0,topCount);
  const moreTracks=sortedItems.slice(topCount);

  // Недавние релизы и альбомы
  const albumGroups={};
  sortedItems.forEach(it=>{
    const alb=it.album||'Синглы';
    if(!albumGroups[alb])albumGroups[alb]=[];
    albumGroups[alb].push(it);
  });
  const releases=Object.entries(albumGroups);

  const allArtistsCount=_mxGroups('artist').length;
  const isWaveArt=_slonWaveGetArtists().some(a=>a.toLowerCase()===name.toLowerCase());

  let h=`<div class="mx-hero" style="--hc:transparent">
      <div class="mx-hero-cv round">${_mxCv(cv)}</div>
      <div class="mx-hero-t">${esc(name)}</div>
      <div class="mx-hero-s">Исполнитель · ${_mxN(sortedItems.length)} в медиатеке</div>
    </div>
    <div class="mx-acts">
      <button class="mx-ib" title="${all?'Всё на устройстве':'Скачать всё на устройство'}" onclick="_mxDlAll(${idsJ})">${all?_MX_ICO.dlOk:_MX_ICO.dl}</button>
      <button class="mx-pill" style="margin-left:8px;font-size:12px;font-weight:600;display:inline-flex;align-items:center;gap:4px;" onclick="_slonWaveToggleArtistQuick(${esc(JSON.stringify(name)).replace(/"/g,'&quot;')},this)">
        🌊 ${isWaveArt?'В SLON Волне':'В SLON Волну'}
      </button>
      <i></i>
      <button class="mx-ib mm-shuf${_mm.shuffle?' on':''}" onclick="_mmShufToggle()" title="Перемешивание">${_MM_ICO.shuffle}</button>
      <button class="mx-play" data-mmsrc="artist:${esc(name)}" onclick="_mmSrcPlay(this.dataset.mmsrc,${idsJ})">${_MM_ICO.play}</button>
    </div>

    <!-- Популярные треки -->
    <div class="mx-h2" style="margin-top:16px;">Популярные треки</div>
    <div class="mx-list"></div>
    ${moreTracks.length ? `
      <div class="mx-art-expand-wrap" id="mxArtMoreWrap">
        <div class="mx-list"></div>
      </div>
      <button class="mx-art-more-btn" id="mxArtMoreBtn" data-orig-text="Показать ещё ${moreTracks.length} треков" onclick="_mxToggleArtistTracks(this)">
        <span>Показать ещё ${moreTracks.length} треков</span>
        <svg class="mx-art-chevron" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z" fill="currentColor"/></svg>
      </button>
    ` : ''}

    <!-- Недавние релизы -->
    <div class="mx-h2" style="margin-top:20px;">Недавние релизы и альбомы</div>
    <div class="mx-row">
      ${releases.map(([albName, tracks])=>{
        const albCv=tracks[0]?.coverUrl||cv;
        const albIdsJ=esc(JSON.stringify(tracks.map(x=>x.id))).replace(/"/g,'&quot;');
        return `<div class="mx-sq" onclick="_mm.src='album:${esc(albName)}';_mmPlay('${esc(tracks[0].id)}',${albIdsJ})">
          ${_mxCv(albCv)}
          <b>${esc(albName)}</b>
          <span>${_mxN(tracks.length)}</span>
        </div>`;
      }).join('')}
    </div>

    <!-- Переход ко всем исполнителям -->
    <div class="mx-all-artists-banner" onclick="_mxOpenAllArtists()">
      <div class="mx-all-art-ico">
        <svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor"/></svg>
      </div>
      <div class="mx-all-art-t">
        <b>Все исполнители</b>
        <span>Открыть вкладку со всеми ${allArtistsCount} артистами в твоей медиатеке</span>
      </div>
      <svg class="mx-arr" viewBox="0 0 24 24"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z" fill="currentColor"/></svg>
    </div>
  `;

  b.innerHTML=h;
  _mxReleases.localArtist(b,name);
  _mxRows(b.querySelector('.mx-list'),firstTracks,'artist:'+name,ids);
  const more=b.querySelector('#mxArtMoreWrap');
  if(more)more._fill=()=>_mxRows(more.querySelector('.mx-list'),moreTracks,'artist:'+name,ids);
  _mxHeroColor(cv,'#mxGroup .mx-hero');
  _mmPaintPlay();
}

function _mxToggleArtistTracks(btn){
  const wrap=$('mxArtMoreWrap');if(!wrap||!btn)return;
  const isExp=wrap.classList.toggle('expanded');
  if(isExp&&wrap._fill){wrap._fill();wrap._fill=null;}
  if(isExp)_slideIn(wrap,16);
  btn.classList.toggle('expanded',isExp);
  const span=btn.querySelector('span');
  if(span){
    span.textContent=isExp?'Свернуть':btn.dataset.origText||'Показать ещё';
  }
}

function _slonWaveToggleArtistQuick(name, btn){
  const chosen=new Set(_slonWaveGetArtists().map(x=>x.toLowerCase()));
  const k=name.toLowerCase();
  let nowIn=false;
  if(chosen.has(k)){chosen.delete(k);nowIn=false;}
  else{chosen.add(k);nowIn=true;}
  const allGroups=_mxGroups('artist');
  const names=allGroups.filter(g=>chosen.has(g.name.toLowerCase())).map(g=>g.name);
  _slonWaveSetArtists(names);
  if(btn)btn.innerHTML=`🌊 ${nowIn?'В SLON Волне':'В SLON Волну'}`;
  toast(nowIn?`«${name}» добавлен в SLON Волну`:`«${name}» убран из SLON Волны`);
}

function _mxOpenAllArtists(){
  _mxTab('lib');
  if(_mxS.tab==='lib')_mxChipGo('art');
}

// ════════ SLON Волна: персональный умный микс любимых артистов ════════
const _slonWaveGetArtists=()=>{
  try{
    const v=JSON.parse(localStorage.getItem('sl_wave_artists')||'[]');
    return Array.isArray(v)?v:[];
  }catch(e){return [];}
};
const _slonWaveSetArtists=(arr)=>{
  try{localStorage.setItem('sl_wave_artists',JSON.stringify(arr));}catch(e){}
};

function _slonWaveHomeCard(){
  const chosen=_slonWaveGetArtists();
  const sub=chosen.length?`${chosen.length} выбр. исполнителей · умный микс без повторов`:'Выбери исполнителей для персональной волны треков';
  const isPlaying=_mm.src==='slon_wave'&&_pxAudio&&!_pxAudio.paused;
  const playIco=isPlaying
    ?'<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" fill="currentColor"/></svg>'
    :'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  return `<div class="mx-wave-card" id="mxWaveCard" onclick="${isPlaying?'_slonWavePause()':'_slonWaveStart()'}">
    <div class="mx-wave-bg"></div>
    <div class="mx-wave-icon">
      <svg class="mx-wave-slon-svg" viewBox="0 0 100 100" width="30" height="30">
        <path d="M42 26C34 15 15 12 9 25 3 39 8 60 18 69c3 2 6 0 7-3 4-9 8-26 8-40z" fill="#fff"/>
        <path d="M58 26c8-11 27-14 33-1 6 14 1 35-9 44-3 2-6 0-7-3-4-9-8-26-8-40z" fill="#fff"/>
        <path d="M50 12c-10 0-16 7-17 17-1 11 0 21 2 28h30c2-7 3-17 2-28-1-10-7-17-17-17z" fill="#fff"/>
        <path d="M42 49c0 11 1 21 3 30 1 6 2 10 2 14 0 4 1 6 3 6s3-2 3-6c0-4 1-8 2-14 2-9 3-19 3-30z" fill="#fff"/>
        <path d="M39 55c-2 9-5 17-9 23-2 3-5 5-6 3-1-2 1-4 3-7 4-6 8-13 10-20z" fill="#fff"/>
        <path d="M61 55c2 9 5 17 9 23 2 3 5 5 6 3 1-2-1-4-3-7-4-6-8-13-10-20z" fill="#fff"/>
      </svg>
      <span class="mx-wave-bars"><i></i><i></i><i></i><i></i></span>
    </div>
    <div class="mx-wave-info">
      <div class="mx-wave-title">SLON Волна</div>
      <div class="mx-wave-sub">${esc(sub)}</div>
    </div>
    <div class="mx-wave-acts" onclick="event.stopPropagation()">
      <button class="mx-wave-tune-btn" onclick="_slonWaveOpenTune()" title="Выбрать исполнителей">
        <svg viewBox="0 0 24 24"><path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" fill="currentColor"/></svg>
      </button>
      <button class="mx-wave-play-btn" id="slonWavePlayBtn" onclick="event.stopPropagation();${isPlaying?'_slonWavePause()':'_slonWaveStart()'}" title="${isPlaying?'Пауза':'Запустить волну'}">
        ${playIco}
      </button>
    </div>
  </div>`;
}

function _slonWavePoolGen(artists){
  let pool=[];
  if(!artists||!artists.length){
    pool=_mm.list.slice();
  }else{
    const artSet=new Set(artists.map(a=>a.toLowerCase().trim()));
    pool=_mm.list.filter(t=>artSet.has((_mxArtistOf(t)||'').toLowerCase().trim()));
  }
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  return pool;
}

function _slonWavePause(){
  if(_pxAudio&&!_pxAudio.paused)_pxAudio.pause();
  _slonWaveUpdateBtn();
}

function _slonWaveUpdateBtn(){
  const btn=$('slonWavePlayBtn');
  const card=$('mxWaveCard');
  const isPlaying=!!(_mm.src==='slon_wave'&&_pxAudio&&!_pxAudio.paused);
  if(btn&&btn._playing===isPlaying)return;
  if(btn){
    btn._playing=isPlaying;
    _musicPlayIcon(btn,isPlaying);
    btn.title=isPlaying?'Пауза':'Запустить волну';
    btn.setAttribute('onclick','event.stopPropagation();'+(isPlaying?'_slonWavePause()':'_slonWaveStart()'));
  }
  if(card){
    card.setAttribute('onclick',isPlaying?'_slonWavePause()':'_slonWaveStart()');
  }
}

// Слушатели событий аудио для точного обновления иконки волны
{const _origMmPB=_mmPlayBtns;
_mmPlayBtns=function(){
  const r=_origMmPB.apply(this,arguments);
  _slonWaveUpdateBtn();
  return r;
};}

if(typeof _mmHook==='function'){
  const _origMmHook=_mmHook;
  _mmHook=function(){
    _origMmHook.apply(this,arguments);
    if(_pxAudio&&!_pxAudio._slonWaveHooked){
      _pxAudio._slonWaveHooked=true;
      ['play','pause','ended'].forEach(ev=>_pxAudio.addEventListener(ev,_slonWaveUpdateBtn));
    }
  };
}

if(typeof _pxPlay==='function'){
  const _origPxPlay=_pxPlay;
  _pxPlay=async function(tr,btn){
    const r=await _origPxPlay.apply(this,arguments);
    if(_pxAudio&&!_pxAudio._slonWaveHooked){
      _pxAudio._slonWaveHooked=true;
      ['play','pause','ended','timeupdate'].forEach(ev=>_pxAudio.addEventListener(ev,_slonWaveUpdateBtn));
    }
    if(tr&&_pxAudio&&String(_pxAudioId)===String(tr.id)){
      if($('mmFp')&&typeof _fpPaint==='function')_fpPaint();
    }
    _slonWaveUpdateBtn();
    return r;
  };
}

// Синхронизация всех компонентов интерфейса при переключении трека
function _mmSyncTrackUI(trObj){
  if(!trObj)return;
  _islTr=trObj;
  _mm.cur=trObj;

  // 1. Полноэкранный плеер (mmFp) — обложка, название, артист, текст караоке
  if($('mmFp')&&typeof _fpPaint==='function'){
    _fpPaint();
  }

  // 2. Караоке-оверлей (pxKara) — загрузка текста и обложки
  if($('pxKara')&&typeof _pxLyrics==='function'){
    if(!window._kr||!window._kr.tr||String(window._kr.tr.id)!==String(trObj.id)){
      _pxLyrics(trObj);
    }
  }

  // 3. Динамический остров (slIsl)
  if(typeof _isl==='function'){
    const w=$('slIsl');
    if(w)w.dataset.k='';
    _isl();
  }

  // 4. Системные медиа-кнопки (MediaSession)
  if(typeof _mmMediaSession==='function'){
    _mmMediaSession(trObj);
  }

  // 5. Списки и кнопки
  if(typeof _mmPaint==='function')_mmPaint();
  if(typeof _mmPaintPlay==='function')_mmPaintPlay();
  _slonWaveUpdateBtn();
}

// Предзагрузка аудиопотока в кэш браузера (без звука)
function _slonWavePrewarmAudio(url){
  if(!url||typeof Audio==='undefined')return;
  try{
    if(!window._slonWaveAudioPreloader){
      window._slonWaveAudioPreloader=new Audio();
      window._slonWaveAudioPreloader.preload='auto';
      window._slonWaveAudioPreloader.volume=0;
      window._slonWaveAudioPreloader.muted=true;
    }
    if(window._slonWaveAudioPreloader.src!==url){
      window._slonWaveAudioPreloader.src=url;
      window._slonWaveAudioPreloader.load();
    }
  }catch(e){}
}

// Мгновенная предзагрузка текстов и аудио для следующих 5 треков в очереди
async function _slonWavePrefetchNext(){
  if(_mm.src!=='slon_wave'||!_mm.queue||!_mm.queue.length)return;
  const curIdx=_mm.qi>=0?_mm.qi:0;
  const len=_mm.queue.length;

  for(let offset=1;offset<=5;offset++){
    const idx=(curIdx+offset)%len;
    const id=_mm.queue[idx];
    const isNext=(offset===1);

    const scItem=window._slonWaveScPool&&window._slonWaveScPool[id];
    const locItem=typeof _mmFind==='function'?_mmFind(id):null;

    const meta=scItem?{artist:scItem.artist,title:scItem.title,dur:scItem.dur}
              :locItem?{artist:locItem.artist,title:locItem.title,dur:locItem.dur}
              :null;

    // 1. Предзагрузка текста песни в кэш IndexedDB (slon_lrc)
    if(meta&&meta.title&&typeof _lrcFind==='function'){
      _lrcFind(meta).catch(()=>{});
    }

    // 2. Предзагрузка аудиопотока
    if(scItem){
      if(!scItem._cachedStreamUrl&&scItem._scRaw&&typeof _hmUrl==='function'){
        _hmUrl(scItem._scRaw).then(u=>{
          if(u){
            scItem._cachedStreamUrl=u;
            if(isNext)_slonWavePrewarmAudio(u);
          }
        }).catch(()=>{});
      }else if(scItem._cachedStreamUrl&&isNext){
        _slonWavePrewarmAudio(scItem._cachedStreamUrl);
      }
    }else if(locItem&&isNext&&typeof _mmSrc==='function'){
      _mmSrc(locItem).then(u=>{
        if(u)_slonWavePrewarmAudio(u);
      }).catch(()=>{});
    }
  }
}

async function _slonWaveStart(){
  // Если волна уже играет — ставим на паузу
  if(_mm.src==='slon_wave'&&_pxAudio&&!_pxAudio.paused){
    _slonWavePause();
    return;
  }
  // Если волна на паузе — возобновляем
  if(_mm.src==='slon_wave'&&_pxAudio&&_pxAudio.paused&&_pxAudio.src){
    try{await _pxAudio.play();}catch(e){}
    _slonWaveUpdateBtn();
    return;
  }

  const chosen=_slonWaveGetArtists();
  if(!chosen.length&&!_mm.list.length){
    toast('Сначала добавь треки в медиатеку');
    return;
  }
  if(!chosen.length){
    toast('Выбери исполнителей для SLON Волны');
    _slonWaveOpenTune();
    return;
  }

  // 1. Локальный пул треков выбранных артистов
  let pool=_slonWavePoolGen(chosen);

  // 2. Подтягиваем треки из SoundCloud / Hitmo для официальных артистов
  toast('Загружаю треки артистов…');
  const scTracks=[];
  if(typeof _hmSearch==='function'){
    const fetches=chosen.slice(0, 10).map(async art=>{
      try{
        const tracks=await _hmSearch(art);
        if(Array.isArray(tracks)&&tracks.length){
          scTracks.push(...tracks.slice(0, 12));
        }
      }catch(e){}
    });
    await Promise.allSettled(fetches);
  }

  // Дедуплицируем треки SoundCloud с уже имеющимися локальными
  const localTitles=new Set(pool.map(t=>(t.title||'').toLowerCase().trim()));
  const uniqueSc=scTracks.filter(t=>!localTitles.has((t.title||'').toLowerCase().trim()));

  // Форматируем треки SoundCloud
  window._slonWaveScPool=window._slonWaveScPool||{};
  const scPlayable=uniqueSc.map(t=>{
    const id='sc_'+(t.id||Math.random().toString(36).slice(2)).replace(/^(sc_|hitmo_)/,'');
    const trObj={
      id,
      title:t.title,
      artist:t.artist,
      coverUrl:t.cover||'',
      dur:t.dur||0,
      isSc:true,
      _scRaw:t
    };
    window._slonWaveScPool[id]=trObj;
    return trObj;
  });

  // Объединенный перемешанный пул (локальные + SoundCloud)
  const combined=[...pool,...scPlayable];
  for(let i=combined.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [combined[i],combined[j]]=[combined[j],combined[i]];
  }

  if(!combined.length){
    toast('Не найдены треки выбранных исполнителей');
    return;
  }

  // Режим последовательного проигрывания перемешанной очереди (без случайных скачков)
  _mm.shuffle=false;
  _mm.played=new Set();
  _mm.src='slon_wave';
  const ids=combined.map(x=>x.id);

  // Предзагружаем первый трек для мгновенного старта
  const firstId=ids[0];
  if(window._slonWaveScPool[firstId]&&!window._slonWaveScPool[firstId]._cachedStreamUrl&&typeof _hmUrl==='function'){
    try{
      window._slonWaveScPool[firstId]._cachedStreamUrl=await _hmUrl(window._slonWaveScPool[firstId]._scRaw);
    }catch(e){}
  }

  _mmPlay(firstId,ids);
  toast(`🐘 SLON Волна запущена: ${combined.length} треков!`);
  _slonWaveUpdateBtn();
  _slonWavePrefetchNext();
}

// Бесшовный шаг в SLON Волне (циклический переход по очереди без зависаний)
{const _origMmStep=_mmStep;
_mmStep=function(d){
  if(_mm.src==='slon_wave'&&_mm.queue&&_mm.queue.length){
    if(d<0&&_pxAudio&&_pxAudio.currentTime>4){_pxAudio.currentTime=0;return;}
    let nextIndex=_mm.qi+d;
    if(nextIndex<0)nextIndex=_mm.queue.length-1;
    if(nextIndex>=_mm.queue.length)nextIndex=0;
    _mmPlay(_mm.queue[nextIndex],_mm.queue);
    return;
  }
  return _origMmStep.apply(this,arguments);
};}

// Бесшовный запуск треков SoundCloud внутри очереди плеера
{const _origMmPlay=_mmPlay;
_mmPlay=async function(id,list){
  if(_mm.src==='slon_wave'&&window._slonWaveScPool&&window._slonWaveScPool[id]){
    const scItem=window._slonWaveScPool[id];
    try{
      let streamUrl=scItem._cachedStreamUrl;
      if(!streamUrl){
        streamUrl=await _hmUrl(scItem._scRaw);
        scItem._cachedStreamUrl=streamUrl;
      }
      const trObj={
        id:'mm_'+id,
        src:'file',
        url:streamUrl,
        title:scItem.title,
        artist:scItem.artist,
        cover:scItem.coverUrl||'',
        dur:scItem.dur||0,
        mm:id,
        isSc:true
      };

      _mm.queue=list||_mm.queue;
      _mm.qi=_mm.queue.indexOf(id);
      if(_mm.qi<0)_mm.qi=0;

      // Моментально переключаем визуальный интерфейс
      _mmSyncTrackUI(trObj);

      await _pxPlay(trObj,null);
      _mmHook();
      _mmSyncTrackUI(trObj);

      // Фоновая предзагрузка следующих 5 треков
      _slonWavePrefetchNext();
    }catch(e){
      toast('Ошибка воспроизведения, переключаю…');
      setTimeout(()=>{if(_mm.src==='slon_wave')_mmStep(1);},700);
    }
    return;
  }

  const res=await _origMmPlay.apply(this,arguments);
  if(_mm.cur){
    _mmSyncTrackUI(_mm.cur);
  }
  if(_mm.src==='slon_wave'){
    _slonWavePrefetchNext();
  }
  return res;
};}

function _slonWaveOpenTune(){
  const allGroups=_mxGroups('artist');
  let chosen=new Set(_slonWaveGetArtists().map(x=>x.toLowerCase()));
  if(!chosen.size&&allGroups.length){
    allGroups.slice(0,5).forEach(g=>chosen.add(g.name.toLowerCase()));
  }

  const renderTune=(filter='')=>{
    const f=filter.trim().toLowerCase();
    const list=f?allGroups.filter(g=>g.name.toLowerCase().includes(f)):allGroups;
    return `
      <div class="slon-wave-tune-head">
        <h3>🐘 Настройка SLON Волны</h3>
      </div>
      <input class="slon-wave-search-inp" id="slonWaveQ" placeholder="Поиск исполнителя…" value="${esc(filter)}" oninput="_slonWaveTuneFilter(this.value)">
      <div class="slon-wave-quick-acts">
        <button class="slon-wave-quick-btn" onclick="_slonWaveSelectAll(true)">Выбрать всех</button>
        <button class="slon-wave-quick-btn" onclick="_slonWaveSelectAll(false)">Снять выбор</button>
      </div>
      <div class="slon-wave-art-list" id="slonWaveList">
        ${list.length?list.map(g=>{
          const isSel=chosen.has(g.name.toLowerCase());
          return `<div class="slon-wave-art-item${isSel?' sel':''}" onclick="_slonWaveToggleArt(${esc(JSON.stringify(g.name)).replace(/"/g,'&quot;')})">
            <div class="slon-wave-art-av">${_mxArtCv(g)}</div>
            <div class="slon-wave-art-name">
              ${esc(g.name)}
              <div class="slon-wave-art-meta">${_mxN(g.items.length)}</div>
            </div>
            <div class="slon-wave-check">
              <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="currentColor"/></svg>
            </div>
          </div>`;
        }).join(''):'<div class="px-empty">Исполнители не найдены</div>'}
      </div>
      <button class="slon-wave-launch-btn" onclick="_slonWaveSaveAndPlay()">Запустить волну (${chosen.size})</button>
    `;
  };

  window._slonWaveChosen=chosen;
  window._slonWaveFilter='';
  _pxSheet(renderTune());
}

function _slonWaveToggleArt(name){
  const k=name.toLowerCase();
  if(window._slonWaveChosen.has(k))window._slonWaveChosen.delete(k);
  else window._slonWaveChosen.add(k);
  _slonWaveTuneUpdateList();
}

function _slonWaveSelectAll(sel){
  const allGroups=_mxGroups('artist');
  if(sel){
    allGroups.forEach(g=>window._slonWaveChosen.add(g.name.toLowerCase()));
  }else{
    window._slonWaveChosen.clear();
  }
  _slonWaveTuneUpdateList();
}

function _slonWaveTuneFilter(q){
  window._slonWaveFilter=q;
  _slonWaveTuneUpdateList();
}

function _slonWaveTuneUpdateList(){
  const f=(window._slonWaveFilter||'').trim().toLowerCase();
  const allGroups=_mxGroups('artist');
  const list=f?allGroups.filter(g=>g.name.toLowerCase().includes(f)):allGroups;
  const box=$('slonWaveList');
  if(box){
    box.innerHTML=list.length?list.map(g=>{
      const isSel=window._slonWaveChosen.has(g.name.toLowerCase());
      return `<div class="slon-wave-art-item${isSel?' sel':''}" onclick="_slonWaveToggleArt(${esc(JSON.stringify(g.name)).replace(/"/g,'&quot;')})">
        <div class="slon-wave-art-av">${_mxArtCv(g)}</div>
        <div class="slon-wave-art-name">
          ${esc(g.name)}
          <div class="slon-wave-art-meta">${_mxN(g.items.length)}</div>
        </div>
        <div class="slon-wave-check">
          <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="currentColor"/></svg>
        </div>
      </div>`;
    }).join(''):'<div class="px-empty">Исполнители не найдены</div>';
  }
  const btn=document.querySelector('.slon-wave-launch-btn');
  if(btn)btn.textContent=`Запустить волну (${window._slonWaveChosen.size})`;
}

function _slonWaveSaveAndPlay(){
  const allGroups=_mxGroups('artist');
  const names=allGroups.filter(g=>window._slonWaveChosen.has(g.name.toLowerCase())).map(g=>g.name);
  _slonWaveSetArtists(names);
  _pxSheetClose();
  _slonWaveStart();
  if(typeof _mxRefreshSoft==='function')_mxRefreshSoft();
}
// меню трека: + «В любимые»
{const f=_mmMenu;_mmMenu=function(id){
  const r=f.apply(this,arguments);
  const it=_mmFind(id),a=document.querySelector('#pxSheet .mm-acts');
  if(it&&a)a.insertAdjacentHTML('afterbegin',`<button onclick="_pxSheetClose();_mxLike('${esc(id)}')">${_mxLiked(it)?'Убрать из любимых':'В любимые'}</button>`);
  return r;
};}
// перерисовка открытых страниц после изменений
{const f=_mmPaint;_mmPaint=function(){const r=f.apply(this,arguments);if($('mxBody')&&_mxS.tab!=='search'&&!(_mxS.tab==='lib'&&_mxS.chip==='tracks')){clearTimeout(_mxS.rt);_mxS.rt=setTimeout(()=>{if(_mxS.tab!=='search')_mxRefreshSoft();},120);}const lk=$('mxLiked');if(lk){const pg=lk.closest('.sp-page');pg&&pg._paint&&pg._paint();}return r;};}
function _mxRefreshSoft(){
  if(_mxS.tab==='home'||(_mxS.tab==='lib'&&_mxS.chip!=='tracks'))_mxRefresh(true);
}

// ── очередь ──
function _mxQueue(){
  const ids=_mm.queue||[];
  _pxSheet(`<div class="px-sh-t">Очередь</div><div class="mm-pick mm-pick-w">${ids.map((id,i)=>{const it=_mmFind(id);if(!it)return '';
    return _mxTrRow(it,`_mxQueueJump(${i})`,'<span></span>');}).join('')||'<div class="px-empty">Очередь пуста</div>'}</div>`);
  $('pxSheet')?.querySelector('.px-sheet-card')?.classList.add('wide');
  setTimeout(()=>{const c=document.querySelector('#pxSheet .mx-tr.cur');c&&c.scrollIntoView({block:'center'});},50);
  _mmPaintPlay();
}
function _mxQueueJump(i){
  const P=typeof _NPL==='function'&&_NPL();
  if(P&&_pxAudio===_npa)P.jump({index:i}).catch(()=>{});else _mmPlay(_mm.queue[i],_mm.queue);
  _pxSheetClose();
}

// ── полноэкранный плеер: «Воспроизводится из …», кнопки в капсулах, любимое, повтор, очередь ──
function _mxSrcName(){
  const s=_mm.src||'';
  if(s.startsWith('pl:')){const p=_mmPlById(s.slice(3));return p?'Плейлист «'+p.name+'»':'Плейлист';}
  if(s==='likes')return 'Любимые треки';
  if(s.startsWith('fam:'))return 'Музыка '+(peerNames[s.slice(4)]||('@'+s.slice(4)));
  if(s.startsWith('artist:'))return 'Исполнитель '+s.slice(7);
  if(s.startsWith('album:'))return 'Альбом «'+s.slice(6)+'»';
  return 'Моя музыка';
}
function _fpOpen(){
  if($('mmFp')||!_islTr)return;
  const w=document.createElement('div');w.id='mmFp';w.className='mm-fp mx-fp';
  w.innerHTML=`<div class="fp-bg" id="fpBg"></div>
    <div class="fp-hd"><button class="fp-ib" onclick="_fpClose()" title="Свернуть">${_FP_ICO.down}</button>
      <div class="fp-src"><span>Воспроизводится из</span><b id="fpSrc"></b></div>
      <button class="fp-ib" onclick="_islTr&&_islTr.mm&&_mmMenu(_islTr.mm)" title="Ещё">${_MM_ICO.more}</button></div>
    <div class="fp-stage"><div class="fp-cover" id="fpCover"></div><div class="fp-ly" id="fpLy"></div></div>
    <section class="fp-deck" aria-label="Плеер">
      <div class="fp-info"><b id="fpTitle"></b><span id="fpArtist"></span></div>
      <div class="fp-prog"><span id="fpT">0:00</span>
        <input type="range" id="fpR" aria-label="Перемотка" min="0" max="1000" value="0" oninput="_islSeek(this.value)">
        <span id="fpD">0:00</span>
      </div>
      <div class="fp-transport">
        <button class="fp-sh" id="fpSh" aria-label="Перемешать" onclick="_mmShufToggle()">${_MM_ICO.shuffle}</button>
        <button aria-label="Предыдущий трек" onclick="_islStep(-1)">${_MM_ICO.prev}</button>
        <button class="fp-pp" id="fpPP" onclick="_islToggle()"></button>
        <button aria-label="Следующий трек" onclick="_islStep(1)">${_MM_ICO.next}</button>
        <button class="fp-rp" id="fpRp" aria-label="Повтор" onclick="_mxRepeat()">${_MX_ICO.repeat}</button>
      </div>
      <div class="fp-tools">
        <button id="fpLike" title="В любимые" onclick="_islTr&&_islTr.mm&&_mxLike(_islTr.mm)">${_MX_ICO.heartO}</button>
        <button id="fpDl" onclick="_fpDl()"></button>
        <button id="fpLyB" onclick="_fpLyToggle()" title="Текст" aria-pressed="false">${_MX_ICO.lyrics}</button>
        <button onclick="_mxQueue()" title="Очередь">${_MX_ICO.queue}</button>
      </div>
    </section>`;
  document.body.appendChild(w);
  _fpLyOn=false;_fpKey='';_fpPaint();
  $('mmMini')?.classList.add('hid');
  requestAnimationFrame(()=>requestAnimationFrame(()=>w.classList.add('show')));
  _fpSwipe(w);
};
function _fpExtraPaint(){
  if(!$('mmFp'))return;
  const s=$('fpSrc');if(s)s.textContent=_islTr&&_islTr.mm?_mxSrcName():'SLON';
  const it=_islTr&&_islTr.mm?_mmFind(_islTr.mm):null;
  const lk=$('fpLike');if(lk){lk.style.visibility=it?'':'hidden';const on=_mxLiked(it);lk.innerHTML=on?_MX_ICO.heart:_MX_ICO.heartO;lk.classList.toggle('on',on);lk.setAttribute('aria-pressed',String(!!on));}
  const sh=$('fpSh');if(sh){sh.classList.toggle('on',!!_mm.shuffle);sh.setAttribute('aria-pressed',String(!!_mm.shuffle));}
  const rp=$('fpRp');if(rp){rp.innerHTML=_mm.repeat==='one'?_MX_ICO.repeat1:_MX_ICO.repeat;rp.classList.toggle('on',_mm.repeat!=='off');rp.setAttribute('aria-pressed',String(_mm.repeat!=='off'));rp.title=_mm.repeat==='one'?'Повтор трека':_mm.repeat==='all'?'Повтор очереди':'Повтор выключен';}
}
{const f=_fpPaint;_fpPaint=function(){const r=f.apply(this,arguments);_fpExtraPaint();return r;};}
{const f=_mmShufToggle;_mmShufToggle=function(){const r=f.apply(this,arguments);_fpExtraPaint();return r;};}
// большая круглая «Играть» — только значок (▶ / ❚❚)
{const f=_mmPlayBtns;_mmPlayBtns=function(){const r=f.apply(this,arguments);
  document.querySelectorAll('.mx-play[data-mmsrc]').forEach(b=>{const st=b.dataset.st==='p'?'p':'l';_musicPlayIcon(b,st==='p');});return r;};}

// анимации кнопок плеера: нажатие — «пружинка», назад/вперёд — толчок в сторону, смена ▶/❚❚ — плавная подмена
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest&&e.target.closest('.fp-deck button,.mm-mini-pp,.isl-ctl button,.mx-play,.px-kara-ctl button,.mm-cb-pp');
  if(!b)return;
  const oc=b.getAttribute('onclick')||'';
  const cls=/Step\(1\)|KaraStep\(1\)/.test(oc)?'tap-r':/Step\(-1\)|KaraStep\(-1\)/.test(oc)?'tap-l':'tap';
  b.classList.remove('tap','tap-r','tap-l');void b.offsetWidth;b.classList.add(cls);
  setTimeout(()=>b.classList.remove(cls),420);
},true);

// смена категории в медиатеке: содержимое уезжает в сторону, новое приезжает с другой (как вкладки в ОС)
const _MX_CHIPS=['all','pl','art','alb','tracks'];
function _mxChipGo(k){
  if(k===_mxS.chip)return;
  const dir=_MX_CHIPS.indexOf(k)>_MX_CHIPS.indexOf(_mxS.chip)?1:-1;
  const b=$('mxBody');if(!b)return;
  const left=b.querySelector('.mx-chips')?.scrollLeft||0;
  b.scrollTop=0;
  _mxS.chip=k;_mxRefresh();
  _slideIn(b.querySelector('.mx-list-view'),dir*22);
  const chips=b.querySelector('.mx-chips'),on=chips?.querySelector('.on');
  if(on)requestAnimationFrame(()=>{
    if(!chips.isConnected)return;
    const x=on.offsetLeft-(chips.clientWidth-on.offsetWidth)/2;
    chips.scrollLeft=left;
    chips.scrollTo({left:x,behavior:_reduceMotion.matches?'instant':'smooth'});
  });
}


// ════════ Фото исполнителей (картинка артиста из каталога Deezer) вместо обложки альбома ════════
// Кэш в localStorage на 30 дней; берём только точное совпадение имени — чтобы не подсунуть чужое лицо.
// Нет фото у артиста (у Deezer пустая заглушка) — остаётся обложка.
const _ART_K='sl_artpic2',_ART_TTL=30*864e5;
let _artMap=null,_artBusy=0;const _artQ=[],_artNames={},_artWait={};
function _artLoad(){if(!_artMap){try{_artMap=JSON.parse(localStorage.getItem(_ART_K)||'{}')||{};}catch(e){_artMap={};}}return _artMap;}
const _artKey=n=>String(n||'').toLowerCase().replace(/\s+/g,' ').trim();
const _artNorm=n=>_artKey(n).replace(/^the /,'').replace(/[^\p{L}\p{N}]/gu,'');
function _mxArtPic(name){
  const k=_artKey(name);if(!k)return '';
  const v=_artLoad()[k];
  if(!v||Date.now()-v.ts>_ART_TTL)_artFetch(name);
  return v&&v.u||'';
}
function _artFetch(name){
  const k=_artKey(name);if(_artWait[k])return;
  _artWait[k]=1;_artNames[k]=name;_artQ.push(k);_artPump();
}
function _artPump(){
  while(_artBusy<2&&_artQ.length){
    const k=_artQ.shift();_artBusy++;
    (async()=>{
      let u='',ok=false;
      // сначала Яндекс Музыка (у СНГ-артистов там настоящие фото; через наш сервер — браузер напрямую не пускают),
      // нет фото — Deezer
      try{
        const r=await fetch(SLON_YC.api+'?p='+encodeURIComponent('/art?q='+_artNames[k]));
        const j=await r.json();if(j&&j.ok){ok=true;if(j.u&&j.photo)u=j.u;}
      }catch(e){}
      if(!u)try{
        const d=await _dzJsonp('/search/artist?q='+encodeURIComponent(_artNames[k])+'&limit=8');
        const want=_artNorm(_artNames[k]);
        const hit=((d&&d.data)||[]).find(x=>_artNorm(x.name)===want);
        const p=hit&&(hit.picture_xl||hit.picture_big)||'';
        if(p&&!/\/artist\/\//.test(p))u=p;      // у Deezer «нет фото» — ссылка с пустым хешем
        ok=true;
      }catch(e){}
      _artBusy--;delete _artWait[k];
      if(ok){
        _artLoad()[k]={u,ts:Date.now()};
        try{localStorage.setItem(_ART_K,JSON.stringify(_artMap));}catch(e){}
        if(u)document.querySelectorAll('[data-art]').forEach(el=>{
          if(el.dataset.art!==k)return;
          if(el.tagName==='IMG')el.src=u;
          else el.outerHTML='<img class="round" data-art="'+esc(k)+'" src="'+esc(u)+'" alt="" loading="lazy">';
        });
      }
      _artPump();
    })();
  }
}
// кружок исполнителя: фото артиста, пока нет — обложка (подменится, когда фото придёт)
function _mxArtCv(g){
  const k=_artKey(g.name),u=_mxArtPic(g.name)||g.cover;
  return u?'<img class="round" data-art="'+esc(k)+'" src="'+esc(u)+'" alt="" loading="lazy">'
    :'<span class="mm-cv-none round" data-art="'+esc(k)+'">'+_MM_ICO.note+'</span>';
}
