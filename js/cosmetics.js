// Студия оформления. Черновик видит только владелец, до «Готово» профиль не меняется.
const BETA_TESTERS=new Set(['zztest']);
function _cosTester(){return BETA_TESTERS.has(myUsername);}
const LOOK_TABS=[
  ['set','Наборы','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  ['frame','Рамки','M14 3a9 9 0 1 0 7 9M12 6a6 6 0 1 0 6 6M18 2l1.2 3.8L23 7l-3.8 1.2L18 12l-1.2-3.8L13 7l3.8-1.2z'],
  ['fx','Эффекты','M9 4c1 6 2 7 8 8-6 1-7 2-8 8-1-6-2-7-8-8 6-1 7-2 8-8ZM18 2v6m-3-3h6m-2 11v5m-2.5-2.5h5'],
  ['wall','Фоны','M7 3h10q4 0 4 4v10q0 4-4 4H7q-4 0-4-4V7q0-4 4-4ZM3 17l5-5 3 3 6-6 4 4M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z'],
  ['plate','Плашки','M5 5h14q3 0 3 3v8q0 3-3 3H5q-3 0-3-3V8q0-3 3-3ZM11 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM14 10h5m-5 4h3'],
  ['chat','Обои чата','M21 13a7 7 0 0 1-7 7H9l-6 2 1.5-5A7 7 0 0 1 3 13v-2a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8ZM8 10h8m-8 4h5'],
  ['name','Имя','M3 20 9 4h1l6 16M5 15h9m3-8h5m-2.5-2.5v5'],
  ['theme','Тема','M12 2a10 10 0 1 1-9 5M12 6a6 6 0 1 1 0 12V6ZM5 2v5M2.5 4.5h5'],
  ['pattern','Узоры','m12 2 4 4-4 4-4-4zM6 8l4 4-4 4-4-4zM18 8l4 4-4 4-4-4zM12 14l4 4-4 4-4-4z'],
  ['color','Цвет фона','M3 12A9 9 0 1 1 19 18c-2 2-5-1-6 0s1 3-2 3q-8-1-8-9Zm5-1v1m4-5v1m4 2v1'],
  ['profile','Музыка и ссылки','M9 17V5l12-2v12M9 17a3 3 0 1 1-3-3h3m12 1a3 3 0 1 1-3-3h3']
];
const LOOK_MODES=[['profile','Профиль'],['plate','Список чатов'],['chat','Чат']];
const LOOK_PATHS={
  ...Object.fromEntries(LOOK_TABS.map(([k,,d])=>[k,d])),
  profile:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm-12 13q0-7 8-7t8 7',
  like:'M3.3 5.4Q8 1 12 7q4-6 8.7-1.6C25 10 20 15 12 21 4 15-1 10 3.3 5.4Z',
  crown:'M3 6l5 4 4-7 4 7 5-4-2 11H5L3 6ZM6 20h12',
  done:'m5 12 4.5 4.5L19 7',clear:'M7 7l10 10M17 7 7 17',
  undo:'M3 9h11a6 6 0 1 1 0 12h-2M3 9l5-5M3 9l5 5',
  lock:'M8 10V7a4 4 0 1 1 8 0v3M5 10h14v11H5zM12 14v3',
  collapse:'m6 15 6-6 6 6',replay:'M3 4v6h6M3 10a9 9 0 1 1 1 7'
};
function _lkIcon(key,path){
  return `<svg class="lk-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path||LOOK_PATHS[key]}"/></svg>`;
}
let _lk=null;
function _lkInitial(){
  return {
    bg:myProfileBg||'bg0',color:myProfileBgColor||'',pattern:_lookPatternId(myProfilePattern),
    avFrame:_cosJoin(_avFrameParse(myAvFrame)),profileWallpaper:_lookId(myProfileWallpaper),
    profileTheme:myProfileTheme||'',chat:_lookChatId(myChatWallpaper)
  };
}
function _lkDisplay(){
  return _myFullName().trim()||'@'+myUsername;
}
function _lkAv(){
  return `<span class="av-clip">${myAvatar?'<img alt="" src="'+esc(myAvatar)+'">':_avHtml(myUsername,_lkDisplay())}</span>`;
}
function _lkFavKey(){return 'sl_styles_fav_'+myUsername;}
function _lookOpen(tab){
  if(_lk&&_lk.page===_spTopPage())return _lkTab(tab||'set');
  $('spPanel').querySelectorAll('.look-page:not(.in)').forEach(p=>p.remove());
  _spDraft=_lkInitial();
  _pxBeginDraft();
  const name=esc(_lkDisplay()),avatar=_lkAv(),badges=(hasElephantBadge?_badge('slon'):'')+(myPremium?_badge('prem'):'');
  const preview=`<div class="lk-stage" id="lkStage" data-mode="profile">
    <div class="lk-surface" id="spCustPrev">
      <div id="lkBg"></div><div id="spCustPrevWp" class="lk-paper"></div>
      <div class="lk-person">
        <div class="sp-cust-av" id="lkAvatar">${avatar}</div>
        <div class="lk-caption"><strong><span id="lkName">${name}</span>${badges}</strong><small>${_myFullName().trim()?'@'+esc(myUsername):'в сети'}</small></div>
      </div>
    </div>
    <div class="lk-demo" id="lkPlateDemo">
      <div id="cosNpPrev"><div class="lk-small-av">${avatar}</div>
        <div class="lk-line"><strong id="lkPlateName">${name}</strong><small>Как тебе оформление?</small></div>
        <time>14:08</time></div>
    </div>
    <div class="lk-demo" id="lkChatDemo"><div>Как тебе оформление?</div><div>Мне нравится!</div></div>
    <div class="lk-view" role="group" aria-label="Где посмотреть">
      ${LOOK_MODES.map(([k,title])=>`<button data-view="${k}" title="${title}" aria-label="${title}">${_lkIcon(k)}</button>`).join('')}
    </div>
    <button id="lkTry" hidden>${_lkIcon('fx')}Примерить</button>
    <button id="lkReplay" title="Повторить анимацию" aria-label="Повторить анимацию">${_lkIcon('replay')}</button>
    <div id="lkHint" role="status" hidden></div>
  </div>`;
  const tabs=`<div class="lk-sections"><nav class="lk-tabs" id="lkTabs" aria-label="Оформление">${LOOK_TABS.map(([key,title,d])=>
    `<button data-tab="${key}">${_lkIcon(key,d)}${title}</button>`).join('')}</nav>
    <button id="lkExpand" aria-controls="lkTabs" aria-expanded="false" aria-label="Все разделы" title="Все разделы">${_lkIcon('collapse')}</button></div>`;
  const right=`<button id="lkUndo" aria-label="Вернуть как было" title="Вернуть как было" hidden>${_lkIcon('undo')}</button>
    <button id="custSave" onclick="_lookCommit()">Готово</button>`;
  const page=_spPush('Оформление',preview+tabs+
    '<div id="lkTools"></div><div id="lkScroll"><div id="lkGrid"></div><div id="lkProfile" hidden></div></div>',{right});
  page.classList.add('look-page');
  const st=_lk={page,owner:myUsername,base:{..._spDraft},baseName:_pxDraft.name||'',tab:'',mode:'profile',
    filter:'all',layout:'orbit',gradient:true,favs:new Set(),top:{},demo:false};
  try{
    const list=JSON.parse(localStorage.getItem(_lkFavKey()));
    if(Array.isArray(list))st.favs=new Set(list.filter(id=>Object.hasOwn(AV_FRAME_MAP,id)));
  }catch(e){}
  page._onClose=()=>{
    if(_lk!==st)return;
    clearTimeout(_pxQT);_lk=null;_spDraft=null;_pxDraft=null;
  };
  page.addEventListener('click',_lkClick);
  page.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&page.classList.contains('lk-expanded')){
      e.stopPropagation();_lkExpand(false);$('lkExpand').focus();
    }
  });
  for(const strip of page.querySelectorAll('.lk-tabs,#lkTools')){
    strip.addEventListener('wheel',e=>{
      if(!e.deltaY||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||strip.scrollWidth<=strip.clientWidth||page.classList.contains('lk-expanded'))return;
      strip.scrollLeft+=e.deltaY;e.preventDefault();
    },{passive:false});
  }
  _lkTab(LOOK_TABS.some(([k])=>k===tab)?tab:'set');
  return page;
}
function _lkView(view){
  const stage=$('lkStage');_lk.mode=view;stage.dataset.mode=view;
  stage.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  _lkPreview();
}
function _lkValues(d){
  const a=_avFrameParse(d.avFrame);
  return {frame:a.id,fx:a.fx,plate:a.np,wall:d.profileWallpaper,theme:d.profileTheme,chat:d.chat,pattern:d.pattern};
}
function _lkLocked(){
  if(myPremium)return false;
  const old=_lkValues(_lk.base),v=_lkValues(_spDraft);
  for(const k in v){
    if(old[k]===v[k])continue;
    if(k==='pattern'?PREMIUM_BG_PATTERNS.find(p=>p.id===v[k])?.prem:LOOK_MAP.get(v[k])?.prem)return true;
  }
  return _lk.baseName!==(_pxDraft.name||'')&&!!NAME_STYLES.find(n=>n.id===_pxDraft.name)?.prem;
}
function _lkSet(d,id){
  d.avFrame=_cosJoin({id,fx:id,np:id});
  d.profileWallpaper=d.profileTheme=id;d.chat=id||'none';d.pattern='';d.color='';d.bg='bg0';
}
function _lkHasChanged(){
  return _lk.baseName!==(_pxDraft.name||'')||Object.keys(_lk.base).some(k=>_spDraft[k]!==_lk.base[k]);
}
function _lkPreview(){
  const st=_lk,d=_spDraft,a=_cosDraft(),profile=st.mode==='profile';
  const dirty=_lkHasChanged(),locked=_lkLocked();
  // Подсказка при первом входе. Это только пример, к черновику не привязан.
  st.demo=st.tab==='set'&&profile&&!dirty&&!d.avFrame&&!d.profileWallpaper&&!d.color&&!d.pattern&&
    d.bg==='bg0'&&!d.profileTheme&&!st.tried;
  const sample=st.demo?{...d}:d;
  if(st.demo)_lkSet(sample,'souls');
  const name=`<span${_nmStyleAttr(_pxDraft.name)}>${esc(_lkDisplay())}</span>`;
  if(profile){
    $('lkName').innerHTML=name;
    $('lkBg').classList.toggle('has-pattern',!!sample.pattern);
    $('lkBg').style.background=_getProfileBgStyle(sample.bg,sample.color,sample.pattern);
    const el=$('lkAvatar'),was=el.dataset.avframe;
    _profThemeApply($('spCustPrev'),sample.profileTheme);
    _avFrameApply(el,sample.avFrame);_wallpaperApply($('spCustPrevWp'),sample.profileWallpaper);
    _fxApply($('spCustPrev'),sample.avFrame);
    if(was!==el.dataset.avframe)_avFrameReveal(el);
  }else if(st.mode==='plate'){
    $('lkPlateName').innerHTML=name;
    _npApply($('cosNpPrev'),d.avFrame);
  }else _lookPaintChat($('lkChatDemo'),d.chat);
  $('lkTry').hidden=!st.demo;
  $('lkReplay').hidden=!profile||!(a.fx||a.id||sample.profileWallpaper||st.demo)||_reduceMotion.matches||document.body.classList.contains('perf-noanim');
  $('lkUndo').hidden=!dirty;
  const btn=$('custSave');btn.classList.toggle('locked',locked);
  btn.innerHTML=locked?_lkIcon('lock')+'Premium':'Готово';
  btn.setAttribute('aria-label',locked?'Для этого оформления нужен SLON Premium':'Применить оформление');
  $('lkHint').hidden=!locked;
  $('lkHint').textContent=locked?'Примерка Premium':'';
}
function _lookCommit(){
  if(!_lk||!_spDraft||!_pxDraft||_lk.page!==_spTopPage())return;
  if(_lkLocked()){toast('Для выбранных элементов нужен SLON Premium');return;}
  if(_lk.owner!==myUsername||(!_lkHasChanged()&&!_pxDraft.musicChanged&&!_pxDraft.socialsChanged)){_spPop();return;}
  _pxApplyEdit(_lk.baseName!==(_pxDraft.name||''));
  _spSaveCustom();
}

function _lkChoice(){
  const v=_lkValues(_spDraft);
  switch(_lk.tab){
    case 'set':return v.frame&&['fx','plate','wall','theme','chat'].every(k=>v[k]===v.frame)?v.frame:'';
    case 'name':return _pxDraft.name||'';
    case 'color':return LOOKS.find(p=>p.accent+'|'+p.tone===_spDraft.color)?.id||'';
    default:return v[_lk.tab]||'';
  }
}
function _lkSelected(){
  const val=_lkChoice();
  for(const btn of $('lkGrid').querySelectorAll('[data-pick]')){
    const yes=btn.dataset.pick===val;
    if(btn.getAttribute('aria-pressed')!==String(yes))btn.setAttribute('aria-pressed',String(yes));
  }
}
function _lkCard(p){
  const t=_lk.tab,fav=_lk.favs.has(p.id);
  const names=t==='name',pattern=t==='pattern';
  const id=pattern?'weave_'+p.id+'_'+_lk.layout:names?(_lk.gradient?'g:'+p.light+','+p.accent+','+p.light:'s:'+p.light):p.id;
  const paid=p.prem&&(!names||_lk.gradient);
  const frame=t==='set'||t==='frame',art=!['frame','color','name','pattern'].includes(t);
  const thumb=art?`<img class="lk-image" src="${_lookImage(p.id,true)}" alt="" loading="lazy" decoding="async">`:'';
  let detail='';
  if(frame){
    detail=`<span class="lk-dummy avf-${p.id}"><svg class="lk-slon" viewBox="0 0 42 38" aria-hidden="true">
      <path d="M12 9C-1 0-5 25 8 26l3-3C13 30 17 30 19 30V20h4v11c0 3 6 3 6-1a2 2 0 1 1 4 0C33 38 19 40 19 31h5c6-1 7-6 7-8l3 3C47 25 43 0 30 9 27-1 15-1 12 9Z" fill="currentColor"/><circle cx="15" cy="17" r="2"/><circle cx="27" cy="17" r="2"/></svg>${_avFrameInner(p.id,true)}</span>`;
  }else if(t==='plate'){
    detail='<span class="lk-stripes"><i></i><i></i><i></i></span>';
  }else if(t==='theme'||t==='color'){
    detail='<span class="lk-palette"><i></i><i></i><i></i></span>';
  }else if(names){
    detail=`<span class="lk-name-sample"><span${_nmStyleAttr(id)}>${esc(_lkDisplay())}</span></span>`;
  }else if(pattern)detail=`<span class="lk-motif">${_lookGlyph(p)}</span>`;
  else if(t==='fx')detail=`<span class="lk-effect">${_lookGlyph(p)}</span>`;
  const saveBtn=`<button class="lk-fav" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${p.name} в избранном">${_lkIcon('like')}</button>`;
  return `<article class="lk-card" data-id="${p.id}" style="${_lookAssets(p)}">
    <button class="lk-swatch" data-pick="${id}" aria-pressed="false" aria-label="${p.name}${paid?' · Premium':''}">
      <span class="lk-visual">${thumb}${detail}</span>
      <span class="lk-label">${p.name}</span>
      ${paid?'<span class="lk-paid">'+_lkIcon('crown')+'</span>':''}
      <span class="lk-tick">${_lkIcon('done')}</span>
    </button>${saveBtn}
  </article>`;
}
function _lkGrid(){
  const {tab:t,layout,filter,gradient,favs}=_lk;
  const grid=$('lkGrid'),bar=$('lkTools');
  const profile=t==='profile';
  grid.hidden=bar.hidden=profile;$('lkProfile').hidden=!profile;
  $('lkStage').hidden=profile;
  if(profile){
    if(!$('pxMusic')){_pxBeginMusic();$('lkProfile').innerHTML=_pxEditHtml();_pxEditPaint();}
    return;
  }
  const btn=(act,id,title,sel)=>`<button data-${act}="${id}" aria-pressed="${sel}">${title}</button>`;
  let filters='';
  if(t==='pattern')filters=LOOK_LAYOUTS.map(([id,n])=>btn('layout',id,n,layout===id)).join('');
  else if(t==='name')filters=btn('gradient',1,'Перелив',gradient)+btn('gradient',0,'Один цвет',!gradient);
  else if(t==='color')filters='<span>Свой градиент</span>';
  else filters=[['all','Все'],['free','Бесплатные'],['fav',_lkIcon('like')+'Избранное'],
    ['dark','Тёмные'],['nature','Природа'],['soft','Нежные'],['space','Космос'],['street','Город']]
    .map(([id,n])=>btn('filter',id,n,filter===id)).join('');
  const clear=t==='set'?'Снять всё':t==='name'||t==='color'?'Сбросить':'Снять';
  bar.innerHTML=`<button class="lk-clear" data-clear="1">${_lkIcon('clear')}${clear}</button>${filters}`;
  let presets='';
  if(t==='color'){
    const [a,b]=(_spDraft.color||'').split('|');
    const color=(key,title,val)=>`<label class="lk-color">${title}<input type="color" id="lkColor${key}" value="${(/^#[0-9a-f]{6}$/i.test(val)?val:key==='A'?'#844cff':'#142345')}" oninput="_lkColor()"></label>`;
    presets=`<div class="lk-pickers">${color('A','Центр',a)}${color('B','Край',b)}</div>`;
  }
  const arr=t==='frame'?[...LOOK_SPECIAL,...LOOKS]:LOOKS;
  const all=['name','pattern','color'].includes(t)||filter==='all';
  const items=all?arr:arr.filter(p=>filter==='free'?!p.prem:filter==='fav'?favs.has(p.id):p.group===filter);
  grid.dataset.kind=t;
  grid.innerHTML=presets+(items.length?items.map(_lkCard).join(''):
    '<div class="lk-empty">'+_lkIcon('like')+'<b>Здесь появятся любимые оформления</b>Нажми сердечко на карточке.</div>');
  _lkSelected();
}
function _lkToButton(strip,btn){
  if(!btn)return;
  // Прокручиваем только ленту. scrollIntoView сдвигал и весь профиль.
  requestAnimationFrame(()=>{
    if(!strip.isConnected||!strip.contains(btn))return;
    const rect=btn.getBoundingClientRect(),box=strip.getBoundingClientRect();
    const shift=rect.right>box.right-8?rect.right-box.right+32:rect.left<box.left+8?rect.left-box.left-32:0;
    if(shift)strip.scrollBy({left:shift,behavior:_reduceMotion.matches?'instant':'smooth'});
  });
}
function _lkTab(t){
  if(!_lk||!LOOK_TABS.some(([k])=>k===t))return;
  _lkExpand(false);
  const nav=_lk.page.querySelector('.lk-tabs'),scroll=$('lkScroll');
  const prev=_lk.tab;
  if(prev===t)return;
  if(prev)_lk.top[prev]=scroll.scrollTop;
  _lk.tab=t;_lk.filter='all';
  const key=_spDraft.pattern.split('_')[2];
  if(t==='pattern'&&key)_lk.layout=key;
  if(t==='name'&&_pxDraft.name)_lk.gradient=!_pxDraft.name.startsWith('s:');
  for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.tab===t));
  if(prev||t!=='set')_lkToButton(nav,nav.querySelector('[aria-pressed=true]'));
  _lkGrid();
  _lkView(t==='plate'||t==='chat'?t:'profile');
  if(prev){
    $('lkTools').scrollLeft=0;
    scroll.scrollTop=_lk.top[t]||0;
  }
  if(prev)_slideIn(scroll,LOOK_TABS.findIndex(([k])=>k===t)>LOOK_TABS.findIndex(([k])=>k===prev)?14:-14);
}
function _lkExpand(yes){
  if(_lk.page.classList.contains('lk-expanded')===yes)return;
  _lk.page.classList.toggle('lk-expanded',yes);
  $('lkExpand').setAttribute('aria-expanded',String(yes));
  if(yes)$('lkTabs').scrollTop=0;
  else _lkToButton($('lkTabs'),$('lkTabs').querySelector('[aria-pressed=true]'));
}
function _lkColor(){
  _spDraft.profileWallpaper='';
  _spDraft.color=$('lkColorA').value+'|'+$('lkColorB').value;
  _lk.tried=true;_lkView('profile');_lkSelected();
}
function _lkPick(id){
  const d=_spDraft,t=_lk.tab,parts=_cosDraft();
  const p=LOOK_MAP.get(id);
  switch(t){
    case 'set':_lkSet(d,id);if(!id)_pxDraft.name=null;break;
    case 'frame':case 'fx':case 'plate':
      parts[{frame:'id',fx:'fx',plate:'np'}[t]]=id;d.avFrame=_cosJoin(parts);break;
    case 'wall':d.profileWallpaper=id;break;
    case 'theme':d.profileTheme=id;break;
    case 'chat':d.chat=id||'none';break;
    case 'pattern':d.pattern=id;if(id)d.profileWallpaper='';break;
    case 'color':
      d.bg='bg0';d.color=p?p.accent+'|'+p.tone:'';d.profileWallpaper='';
      if(p){$('lkColorA').value=p.accent;$('lkColorB').value=p.tone;}break;
    case 'name':_pxDraft.name=id||null;break;
  }
  _lk.tried=true;
  _lkView(t==='plate'||t==='chat'?t:'profile');
  _lkSelected();
}
function _lkClick(e){
  const btn=e.target.closest('button');
  if(!_lk||!btn||!_lk.page.contains(btn))return;
  const data=btn.dataset;
  if(btn.id==='lkExpand')return _lkExpand(!_lk.page.classList.contains('lk-expanded'));
  if(data.tab)return _lkTab(data.tab);
  if(data.view)return _lkView(data.view);
  if(btn.id==='lkTry')return _lkPick('souls');
  if(btn.id==='lkReplay'){
    for(const a of $('spCustPrev').getAnimations({subtree:true}))a.currentTime=0;
    const iron=$('lkAvatar').querySelector('.avf-iron');
    if(iron)_ironSchedule(iron,70);
    return;
  }
  if(btn.id==='lkUndo'){
    _spDraft={..._lk.base};_pxDraft.name=_lk.baseName;_lk.tried=true;_lkGrid();_lkPreview();return;
  }
  if(data.clear)return _lkPick('');
  if(data.pick)return _lkPick(data.pick);
  if(data.fav){
    const id=data.fav,s=_lk.favs;
    if(s.has(id))s.delete(id);else s.add(id);
    try{localStorage.setItem(_lkFavKey(),JSON.stringify([...s]));}catch(e){}
    btn.setAttribute('aria-pressed',String(s.has(id)));
    if(_lk.filter==='fav')_lkGrid();
    return;
  }
  if(data.layout||data.gradient||data.filter){
    if(data.filter)_lk.filter=data.filter;
    if(data.layout)_lk.layout=data.layout;
    if(data.gradient)_lk.gradient=data.gradient==='1';
    const bar=$('lkTools'),left=bar.scrollLeft;
    _lkGrid();bar.scrollLeft=left;
    _lkToButton(bar,bar.querySelector('[aria-pressed=true]'));
    $('lkScroll').scrollTop=0;
  }
}

// ════════ Слоники в панели эмодзи + в тексте сообщений ════════
// В тексте слоник — метка «:e-id:», в пузыре рисуется анимированным. Одни слоники без текста — крупно.
const _EL_TOKEN=/:e-([a-z0-9_]+):/g;
function _elTokensHtml(html){
  return html.replace(_EL_TOKEN,(m,id)=>(typeof RX_CUSTOM!=='undefined'&&RX_CUSTOM['e:'+id])?rxHtml('e:'+id):m);
}
const _linkify0=linkify;
linkify=function(text){
  const out=_linkify0(text);
  if(!text||text.indexOf(':e-')<0)return out;
  const only=/^\s*(:e-[a-z0-9_]+:\s*){1,3}$/.test(text);
  const h=_elTokensHtml(out);
  return only?`<span class="el-big">${h}</span>`:h;
};
const _updatePreview0=updatePreview;
updatePreview=function(id,txt,ts){return _updatePreview0.call(this,id,typeof txt==='string'?txt.replace(_EL_TOKEN,'Слоник'):txt,ts);};
const _toggleEmojiPanel0=_toggleEmojiPanel;
_toggleEmojiPanel=function(e){
  const p=$('emojiPanel');
  if(p&&!p.dataset.ready){
    _toggleEmojiPanel0(e);                                 // обычные эмодзи
    if(typeof ELEPHANTS!=='undefined'){
      const els=ELEPHANTS.map(x=>`<button class="ep-el" title="${esc(x[1].split(' ')[0])}" onclick="_insertEmoji(':e-${x[0]}:')">${rxHtml('e:'+x[0])}</button>`).join('');
      p.insertAdjacentHTML('afterbegin',`<div class="ep-sec">Слоники</div><div class="ep-els">${els}</div><div class="ep-sec">Эмодзи</div>`);
    }
    return;
  }
  return _toggleEmojiPanel0(e);
};
