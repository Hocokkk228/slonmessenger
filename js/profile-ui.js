// На старте не собираем сотни скрытых превью. Окно строится при открытии,
// а при смене темы только меняется метка выбранной карточки.
function _themeCurrentLabel(){
  const id=LS.get('sl_theme','dark');
  return id==='liketg'?'Классика':THEMES.find(t=>t.id===id)?.lbl||'Тёмная';
}
function buildThemeGrids(){
  const cur=LS.get('sl_theme','dark');
  if($('spCurrentTheme'))$('spCurrentTheme').textContent=_themeCurrentLabel();
  const basic=['dark','light','liketg'];
  const old=THEMES.find(t=>t.id===cur&&!t.look&&!basic.includes(t.id));
  const signature=String(!!myPremium)+'/'+(old?.id||'');
  for(const grid of [$('profThemeGrid'),$('themePanel')?.classList.contains('show')&&$('mainThemeGrid'),
    $('themeOvOverlay')?.classList.contains('show')&&$('themeOverlayGrid')]){
    if(!grid)continue;
    if(grid.dataset.catalog!==signature){
      const option=t=>{
        const art=t.look;
        const bg=art?_lookAssets(art):'--look-tone:var(--bg3);--look-light:var(--accent);';
        const prev=art?`<img loading="lazy" decoding="async" alt="" src="${_lookImage(art.id,true)}">`:'';
        const paid=t.premium&&!myPremium;
        const name=t.id==='liketg'?'Классика':t.lbl;
        return `<button type="button" class="tp-opt" data-palette="${t.id}" aria-pressed="false"
          aria-label="${esc(name)}${paid?' · Premium':''}" style="${bg}">
          <span class="tp-prev" style="background:${t.grad}">${prev}<i></i><i></i>
          ${paid?'<span class="tp-lock-badge">'+_tpLockSvg+'</span>':''}</span>
          <span class="tp-lbl">${esc(name)}</span></button>`;
      };
      const row=(items,cls='')=>'<div class="tp-grid '+cls+'">'+items.map(option).join('')+'</div>';
      const skins=THEMES.filter(t=>t.look);
      const defaults=basic.map(id=>THEMES.find(t=>t.id===id));
      grid.innerHTML=row(old?[...defaults,old]:defaults,'tp-classics')+
        '<div class="tp-section-hdr free">Коллекции</div>'+row(skins.filter(t=>!t.premium))+
        '<div class="tp-section-hdr premium">'+_tpStarSvg+' SLON Premium</div>'+row(skins.filter(t=>t.premium));
      grid.dataset.catalog=signature;
      grid.onclick=e=>{
        const button=e.target.closest('[data-palette]');
        if(!button)return;
        const theme=THEMES.find(t=>t.id===button.dataset.palette);
        if(!theme)return;
        if(theme.premium&&!myPremium)return toast('Для этой темы нужен SLON Premium');
        setTheme(theme.id,e);
      };
    }
    for(const node of grid.querySelectorAll('[data-palette]')){
      const active=node.dataset.palette===cur;
      node.classList.toggle('sel',active);node.setAttribute('aria-pressed',String(active));
    }
  }
}

window.addEventListener('pointerdown',e=>{
  if(e&&typeof e.clientX==='number'){
    window._lastPointerEv={clientX:e.clientX,clientY:e.clientY};
  }
},{capture:true,passive:true});

function applyTheme(t,save=true,ev=null){
  const skin=THEMES.find(theme=>theme.id===t)?.look;
  const cur=document.body.dataset.skin?'skin_'+document.body.dataset.skin:document.body.dataset.theme;
  if(!THEMES.some(theme=>theme.id===t))t='dark';
  const doApply=()=>{
    document.body.dataset.theme=skin?'dark':t;
    if(skin){document.body.dataset.skin=skin.id;_lookStyles(document.body,skin);}
    else if(document.body.dataset.skin){
      delete document.body.dataset.skin;
      for(const key of ['tone','light','accent'])document.body.style.removeProperty('--look-'+key);
    }
    if(save){LS.set('sl_theme',t);toast('Тема «'+_themeCurrentLabel()+'»');}
    buildThemeGrids();$('themePanel')?.classList.remove('show');
  };

  if(!save||t===cur||matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('perf-noanim')){
    doApply();
    return;
  }

  // Центр кнопки темы / точка клика (анимация как в Telegram)
  let x=window.innerWidth/2, y=window.innerHeight/2;
  const ptrEv=ev||window._lastPointerEv;
  if(ptrEv&&typeof ptrEv.clientX==='number'){
    x=ptrEv.clientX; y=ptrEv.clientY;
  }else{
    const tbBtn=document.querySelector('.tb-icon-btn[onclick*="toggleThemePanel"]')||document.getElementById('themePanel');
    if(tbBtn){
      const r=tbBtn.getBoundingClientRect();
      x=r.left+r.width/2; y=r.top+r.height/2;
    }
  }

  const endRadius=Math.hypot(
    Math.max(x, window.innerWidth-x),
    Math.max(y, window.innerHeight-y)
  );

  // Плавная круговая анимация View Transition из центра кнопки
  if(typeof document.startViewTransition==='function'){
    try{
      const transition=document.startViewTransition(()=>{
        doApply();
      });
      transition.ready.then(()=>{
        document.documentElement.animate(
          {
            clipPath:[
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`
            ]
          },
          {
            duration:520,
            easing:'cubic-bezier(0.32, 0.72, 0, 1)',
            pseudoElement:'::view-transition-new(root)'
          }
        );
      }).catch(()=>{});
      return;
    }catch(e){}
  }

  // Fallback кругового обволакивания
  try{
    const th=THEMES.find(item=>item.id===t);
    const bg=th?(th.grad||th.bg||'#181e28'):'#181e28';
    const rip=document.createElement('div');
    rip.style.cssText=`position:fixed;left:${x}px;top:${y}px;width:${endRadius*2}px;height:${endRadius*2}px;margin-left:-${endRadius}px;margin-top:-${endRadius}px;border-radius:50%;background:${bg};pointer-events:none;z-index:999999;transform:scale(0);transition:transform 0.48s cubic-bezier(0.32,0.72,0,1),opacity 0.22s ease 0.42s;opacity:0.96;`;
    document.body.appendChild(rip);
    requestAnimationFrame(()=>{
      rip.style.transform='scale(1)';
      setTimeout(()=>{
        doApply();
        rip.style.opacity='0';
        setTimeout(()=>rip.remove(),250);
      },200);
    });
  }catch(e){
    doApply();
  }
}

function setTheme(t,ev=null){applyTheme(t,true,ev);}

function toggleThemePanel(){if($('themePanel').classList.toggle('show'))buildThemeGrids();}

// Мой профиль теперь открывается панелью в сайдбаре (settings-panel.js),
// открытый чат справа остаётся на месте
function openProfile(){openMyProfilePanel();}

// Старый профиль во всю область чата — оставлен на всякий случай, нигде не вызывается
function _openProfileLegacy(){
  currentView='profile';
  document.querySelectorAll('.sb-item').forEach(el=>el.classList.remove('active'));
  showChatElements(false);$('profilePage').style.display='flex';
  const chAvEl=$('chAv');chAvEl.innerHTML='';
  if(myAvatar){const i=document.createElement('img');i.src=myAvatar;chAvEl.appendChild(i);}else chAvEl.innerHTML=_avHtml(myUsername,myNick||myUsername);
  $('chName').textContent='Мой профиль';$('chStatus').textContent='Настройки';
  $('chStatus').className='ch-status';
  // НЕ трогаем innerHTML chActs — это уничтожит search/call/dropdown/post/settings
  // кнопки навсегда, что ломает открытие чатов после посещения профиля.
  // Просто скрываем всё содержимое ch-acts на время просмотра профиля.
  $('chSearchBtn').style.display='none';$('chCallBtn').style.display='none';
  $('chPostBtn').style.display='none';$('chChSettingsBtn').style.display='none';
  $('chMoreBtn').closest('.ch-more-wrap').style.display='none';
  $('reconBanner').classList.remove('show');$('mobCallBar').style.display='none';
  updateProfileDisplay();
  if(window.innerWidth<=640)closeSidebar();
  $('bn-profile')?.classList.add('active');$('bn-chats')?.classList.remove('active');
}

function closeProfilePage(){$('profilePage').style.display='none';showChatElements(true);}

function showPeerProfile(pid){
  if(_isChannelId(pid)){showChannelInfo(pid);return;}
  const hasPremiumPeer=!!peerPremium[pid];
  const isAdmin=CHANNEL_ADMINS.has(myUsername);

  // Шапка, быстрые действия, инфо-карточки и вкладки — settings-panel.js
  _ppRender(pid);

  // Консоль администратора
  const adminSec=$('peerAdminSection');
  if(isAdmin&&pid!==myUsername){
    adminSec.style.display='';
    $('adminGrantBadgeBtn').onclick=()=>adminGrantBadge(pid);
    $('adminRevokeBadgeBtn').onclick=()=>adminRevokeBadge(pid);
    // Premium кнопки
    if(hasPremiumPeer){
      $('adminGrantPremBtn').style.display='none';
      $('adminRevokePremBtn').style.display='';
      $('adminRevokePremBtn').onclick=()=>adminRevokePremium(pid);
    }else{
      $('adminGrantPremBtn').style.display='';
      $('adminRevokePremBtn').style.display='none';
      $('adminGrantPremBtn').onclick=()=>adminGrantPremium(pid);
    }
    // Кнопка выдачи прав администратора
    const isAlreadyAdmin=CHANNEL_ADMINS.has(pid);
    $('adminGrantAdminBtn').textContent='';
    $('adminGrantAdminBtn').innerHTML=`<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:currentColor;flex-shrink:0"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 4l5 2.18V11c0 3.5-2.33 6.79-5 7.93-2.67-1.14-5-4.43-5-7.93V7.18L12 5z"/></svg><span>${isAlreadyAdmin?'Убрать права администратора':'Выдать права администратора'}</span>`;
    $('adminGrantAdminBtn').className='admin-row'+(isAlreadyAdmin?' danger':'');
    $('adminGrantAdminBtn').onclick=()=>isAlreadyAdmin?adminRevokeAdmin(pid):adminGrantAdmin(pid);
    // Сброс пароля
    const rpBtn=$('adminResetPassBtn');if(rpBtn)rpBtn.onclick=()=>adminResetPassword(pid);
    // Обновляем лейбл бана
    const banInfo=bannedUsers[pid];
    if(banInfo&&banInfo.until>Date.now()){
      $('adminBanBtnLabel').textContent='Разбанить пользователя';
      $('adminBanBtn').onclick=()=>adminUnbanUser(pid);
    }else{
      $('adminBanBtnLabel').textContent='Заблокировать пользователя';
      $('adminBanBtn').onclick=()=>adminBanUser(pid);
    }
  }else{
    adminSec.style.display='none';
  }

  $('chInfoOverlay')?.classList.remove('show');
  $('peerProfBackdrop')?.classList.add('show');
  $('peerProfOverlay').scrollTop=0;
  $('peerProfOverlay').classList.add('show');
  if(typeof _avFrameReveal==='function')_avFrameReveal($('peerProfAv'));
  _rpDock(true);
}

function closePeerProfile(){
  $('peerProfOverlay')?.classList.remove('show');
  $('chInfoOverlay')?.classList.remove('show');
  $('peerProfBackdrop')?.classList.remove('show');
  _rpDock(false);
}

function _applyChatWallpaper(){
  if(typeof _lookPaintChat==='function')_lookPaintChat($('msgs'),myChatWallpaper);
}
function showWallpaperPicker(){openMyProfilePanel();_spCustomize('chat');}
function showRgbProfilePicker(){openMyProfilePanel();_spCustomize('color');}
const _patUrlMemo={};
function _getProfileBgStyle(bgId,bgColor,pattern){
  let baseGrad;
  if(bgColor&&bgColor.includes('|')){
    // Двухцветный градиент как в Telegram: светлее в центре (за аватаркой), темнее к краям
    const [c1,c2]=bgColor.split('|');
    baseGrad=`radial-gradient(circle at 50% 38%,${c1} 0%,${c2} 85%)`;
  }else if(bgColor){
    // RGB цвет — делаем градиент из него
    baseGrad=`linear-gradient(135deg,${bgColor},${bgColor}cc)`;
  }else{
    const bg=BG_COLORS.find(b=>b.id===bgId)||BG_COLORS[0];
    baseGrad=bg.grad;
  }
  if(!pattern)return baseGrad;
  // Паттерн поверх
  const key=_lookPatternId(pattern),pat=PREMIUM_BG_PATTERNS.find(p=>p.id===key);
  if(!pat)return baseGrad;
  const url=_patUrlMemo[pat.id]||(_patUrlMemo[pat.id]=`url("data:image/svg+xml,${encodeURIComponent(_lookPatternSvg(pat))}")`);
  // центр узора — центр аватарки (--avy задаёт шапка профиля)
  return url+' calc(50%) calc(var(--avy,110px) - 200px) / 640px 400px no-repeat, '+baseGrad;
}

function setMyLabel(){
  const el=$('myIdLabel');
  if(el)el.innerHTML=esc((myNick?myNick+' · ':'')+'@'+myUsername)+(hasElephantBadge?_badge('slon'):'');
}

function updateProfileDisplay(){
  window._dockSync?.();
  _updateStoryAvatar();
  const bgEl=$('profHeroBg');if(bgEl)bgEl.style.background=_getProfileBgStyle(myProfileBg,myProfileBgColor,myProfilePattern);
  if(typeof _wallpaperApply==='function')_wallpaperApply($('profHeroWp'),myProfileWallpaper||'');
  if(typeof _fxApply==='function')_fxApply($('profHeroWp')?.parentElement,myAvFrame);
  const avEl=$('profAvEl');
  if(avEl){
    avEl.innerHTML='';
    if(myAvatar){const i=document.createElement('img');i.src=myAvatar;avEl.appendChild(i);}
    else avEl.innerHTML=_avHtml(myUsername,(typeof _myFullName==='function'?_myFullName().trim():'')||myNick||myUsername);
  }
  if(typeof _avFrameApply==='function')_avFrameApply(avEl,myAvFrame||'');
  const bioEl=$('profBioEl');
  if(bioEl){bioEl.textContent=myBio||'';bioEl.style.display=myBio?'':'none';}
  const pill=$('profIdPill');if(pill)pill.textContent='@'+myUsername;
  const nv=$('profNickVal');if(nv)nv.textContent=myNick||'Задать имя';
  const bv=$('profBioVal');if(bv)bv.textContent=myBio||'Не задано';
  const iv=$('profIdVal');if(iv)iv.textContent='@'+myUsername;
  const lu=$('profileLogoutUser');if(lu)lu.textContent=myUsername;
  // Консоль администратора — только для admins
  const adminRow=$('adminConsoleRow');
  if(adminRow)adminRow.style.display=CHANNEL_ADMINS.has(myUsername)?'':'none';
  const remRow=$('removeAvRow');if(remRow)remRow.style.display=myAvatar?'':'none';
  // Имя + бейджи
  const nameEl2=$('profNameEl');
  if(nameEl2){
    nameEl2.innerHTML='';nameEl2.textContent=myNick||('@'+myUsername);
    if(hasElephantBadge)nameEl2.appendChild(_badgeEl('slon'));
    if(myPremium)nameEl2.appendChild(_badgeEl('prem'));
  }
  // Profile button
  const btn2=$('profBtn');
  if(btn2){
    btn2.innerHTML='';
    if(myAvatar){const img=document.createElement('img');img.src=myAvatar;img.style.cssText='width:34px;height:34px;object-fit:cover;border-radius:7px';btn2.appendChild(img);}
    else btn2.innerHTML=_avHtml(myUsername,(typeof _myFullName==='function'?_myFullName().trim():'')||myNick||myUsername);
  }
  // Bottom nav avatar
  const bnAv=$('bnProfAv');
  if(bnAv){bnAv.innerHTML='';if(myAvatar){const i=document.createElement('img');i.src=myAvatar;bnAv.appendChild(i);}else bnAv.innerHTML=_avHtml(myUsername,(typeof _myFullName==='function'?_myFullName().trim():'')||myNick||myUsername);}
  const pc=$('profColors');
  if(pc){
    pc.innerHTML='<button class="btn-ok" type="button">Оформление профиля</button>';
    pc.firstElementChild.onclick=()=>{openMyProfilePanel();_spCustomize();};
  }
  const bv2=$('profBioVal2');if(bv2)bv2.textContent=myBio||'Добавить описание…';
  setMyLabel();
  // Панель профиля в сайдбаре — перерисовываем, если открыта
  if(typeof _spRefresh==='function')_spRefresh();
}

function setProfileBg(id){
  myProfileBg=id;saveAll();updateProfileDisplay();toast('Фон профиля изменён');
}

function editNick(){
  showModal(`
    <div class="m-title">Изменить имя</div>
    <input class="m-inp" id="nickInp" placeholder="Твоё имя" maxlength="32" value="${esc(myNick)}" onkeydown="if(event.key==='Enter')saveNick()">
    <div class="m-btns">
      <button class="btn-cancel" onclick="closeModal()">Отмена</button>
      <button class="btn-ok" onclick="saveNick()">Сохранить</button>
    </div>
  `);
  setTimeout(()=>$('nickInp')?.focus(),100);
}

function saveNick(){
  const v=($('nickInp')?.value||'').trim().slice(0,32);
  myNick=v;saveAll();updateProfileDisplay();
  _broadcastHello();
  closeModal();toast('Имя обновлено');
}

function editBio(){
  showModal(`
    <div class="m-title">Биография</div>
    <textarea class="m-ta" id="bioInp" placeholder="Расскажи о себе…" maxlength="200">${esc(myBio)}</textarea>
    <div class="m-btns">
      <button class="btn-cancel" onclick="closeModal()">Отмена</button>
      <button class="btn-ok" onclick="saveBio()">Сохранить</button>
    </div>
  `);
  setTimeout(()=>$('bioInp')?.focus(),100);
}

function saveBio(){
  myBio=($('bioInp')?.value||'').trim().slice(0,200);
  saveAll();updateProfileDisplay();
  _broadcastHello();
  closeModal();toast('Биография обновлена');
}

async function handleAvatarUpload(inp){
  const file=inp.files[0];if(!file)return;inp.value='';
  if(file.size>5*1024*1024){toast('Фото > 5 МБ');return;}
  const reader=new FileReader();
  reader.onload=async e=>{
    const thumb=await makeThumb(e.target.result,200,0.8);
    myAvatar=thumb||e.target.result;
    saveAll();updateProfileDisplay();
    _broadcastHello();
    toast('Фото профиля обновлено');
  };
  reader.readAsDataURL(file);
}

function removeAvatar(){
  myAvatar=null;saveAll();updateProfileDisplay();
  _broadcastHello();
  toast('Фото удалено');
}

function showMyId(){
  if(!myUsername){toast('Сначала выбери юзернейм');return;}
  showModal(`
    <div class="m-title">Мой юзернейм</div>
    <div class="m-info">Поделись этим юзернеймом с друзьями — они найдут тебя через «Контакт»</div>
    <div class="m-idbox">
      <div class="m-id">@${esc(myUsername)}</div>
      <button class="btn-copy" onclick="copyMyId()">Копировать</button>
    </div>
    <div class="m-btns"><button class="btn-cancel" onclick="closeModal()">Закрыть</button></div>
  `);
}

function copyMyId(){
  navigator.clipboard?.writeText('@'+myUsername).then(()=>toast('Юзернейм скопирован!')).catch(()=>toast('@'+myUsername));
  closeModal();
}

function _updateHbProfileRow(){
  const av=$('hbProfileAv'),nm=$('hbProfileName');
  if(av){av.innerHTML='';if(myAvatar){const i=document.createElement('img');i.src=myAvatar;av.appendChild(i);}else av.innerHTML=_avHtml(myUsername,(typeof _myFullName==='function'?_myFullName().trim():'')||myNick||myUsername);}
  if(nm)nm.textContent=myNick||('@'+myUsername);
}

function openThemeOverlay(){
  $('themeOvBackdrop').classList.add('show');
  $('themeOvOverlay').classList.add('show');
  buildThemeGrids();
}

function closeThemeOverlay(){
  $('themeOvBackdrop')?.classList.remove('show');
  $('themeOvOverlay')?.classList.remove('show');
}

// _onStoryRingClick и _updateStoryAvatar — в stories.js
