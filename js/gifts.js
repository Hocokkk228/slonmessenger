// ════════════════════════════════════════
// ── ПОДАРКИ и МИНИ-СЛОНИКИ ──
// Валюта — мини-слоники (100 = 20 ₽). Баланс и цены — на сервере (/wallet, /gift/send).
// Подарить: профиль человека → ⋮ → «Отправить подарок» → выбор → подтверждение.
// В чат уходит сообщение-подарок (k:'gift'), у получателя подарок появляется в профиле:
// вкладка «Подарки» видна, только когда есть хотя бы один подарок.
// ════════════════════════════════════════
let _wal={bal:null,log:[],gifts:{plush:{price:50,title:'Плюшевый слоник'}}};

// ── Значок мини-слоника (валюта) ──
function _msIco(cls){
  return `<svg class="ms-ico${cls?' '+cls:''}" viewBox="0 0 24 24" aria-hidden="true">
    <defs><linearGradient id="msG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ffb627"/><stop offset="1" stop-color="#e5861a"/></linearGradient></defs>
    <path d="M6.2 9.6C4 8.6 2.4 10.4 3 12.6c.5 1.8 2.3 2.4 3.6 1.8M17.8 9.6c2.2-1 3.8.8 3.2 3-.5 1.8-2.3 2.4-3.6 1.8" fill="url(#msG)" stroke="#b86a10" stroke-width=".9"/>
    <path d="M12 4.6c-4 0-6.4 2.8-6.4 6.3 0 2.6 1.4 4.4 3.3 5.2.6 1.6.3 3 1.4 3.6 1 .6 2-.2 2.2-1.4.1-.8-.3-1.5-.3-2.1 3.1-.4 6.2-2.4 6.2-5.3 0-3.5-2.4-6.3-6.4-6.3z" fill="url(#msG)" stroke="#b86a10" stroke-width=".9"/>
    <circle cx="9.6" cy="10.4" r="1" fill="#5a2c05"/><circle cx="14.4" cy="10.4" r="1" fill="#5a2c05"/>
    <path d="M8.6 7.2c1-1 2.2-1.4 3.4-1.4" stroke="#fff6cc" stroke-width="1" fill="none" stroke-linecap="round" opacity=".9"/></svg>`;
}

const GIFT_IMG={
  plush:'img/gifts/plush.webp',
  hw_slon_pumpkin_hat:'img/gifts/hw_slon_pumpkin_hat.png',
  hw_slon_ghost:'img/gifts/hw_slon_ghost.png',
  hw_slon_mummy:'img/gifts/hw_slon_mummy.png',
  hw_slon_witch:'img/gifts/hw_slon_witch.png',
  hw_slon_pumpkin_body:'img/gifts/hw_slon_pumpkin_body.png',
  hw_slon_skeleton:'img/gifts/hw_slon_skeleton.png',
  hw_slon_vampire:'img/gifts/hw_slon_vampire.png',
  hw_slon_devil:'img/gifts/hw_slon_devil.png',
  hw_slon_space:'img/gifts/hw_slon_space.png'
};
// Праздничное оформление того же плюшевого слоника. Цена всегда с сервера.
// В старом формате подарка есть только вид, цена и открытка. Первая строка
// открытки остаётся читаемой в прежних клиентах. Новые распознают её строго
// по разделителю и не смешивают название с подписью отправителя.
const WINTER_GIFT='ny_plush';
const WINTER_TITLE='Новогодний слоник';
const WINTER_HEADING=WINTER_TITLE+'\u2063';
const _giftAsPlush=id=>id===WINTER_GIFT&&!_wal.gifts[WINTER_GIFT];
function _giftRecord(id,text){
  if(!_giftAsPlush(id))return {gift:id,text};
  return {gift:'plush',text:WINTER_HEADING+(text?'\n'+text:'')};
}
function _giftDisplay(g){
  if(g.gift!=='plush'||typeof g.text!=='string'||
    (g.text!==WINTER_HEADING&&!g.text.startsWith(WINTER_HEADING+'\n')))return g;
  return {...g,gift:WINTER_GIFT,text:g.text.slice(WINTER_HEADING.length+1)};
}
function _giftAvailable(){
  const ids=Object.keys(_wal.gifts).filter(id=>!id.startsWith('hw_')&&id!==WINTER_GIFT);
  if(_wal.gifts.plush||_wal.gifts[WINTER_GIFT])ids.unshift(WINTER_GIFT);
  return ids;
}

// В лентах используется небольшая анимация. За пределами экрана,
// в фоне и при отключённых анимациях оставляем одиночный кадр.
(function(){
  if(!window.customElements)return;
  const motion=matchMedia('(prefers-reduced-motion:reduce)');
  const visible=new Set();
  function show(el){
    const img=el.firstElementChild;
    if(!img)return;
    const sheet=document.getElementById('giftSheet');
    const animate=visible.has(el)&&(!sheet||sheet.contains(el))&&!motion.matches&&
      !document.hidden&&!document.body.classList.contains('perf-noanim');
    const which=animate?(el.classList.contains('big')?'full':'small'):'still';
    if(which===el._frame)return;
    el._frame=which;
    const root='img/gifts/ny-plush-';
    const url=root+which+(animate?'.avif':'.webp');
    if(img.getAttribute('src')===url)return;
    img.onerror=animate?()=>{
      if(el._frame!==which)return;
      img.onerror=()=>{img.onerror=null;img.src=root+'still.webp';};
      img.src=root+'loop.webp';
    }:null;
    img.src=url;
  }
  const obs=window.IntersectionObserver&&new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target;
      if(!el.isConnected)continue;
      if(entry.isIntersecting)visible.add(el);else visible.delete(el);
      show(el);
    }
  });
  const refresh=()=>visible.forEach(show);
  document.addEventListener('visibilitychange',refresh);
  motion.addEventListener('change',refresh);
  window._giftMotion=refresh;
  customElements.define('slon-winter-plush',class extends HTMLElement{
    connectedCallback(){
      if(obs)obs.observe(this);else{visible.add(this);show(this);}
    }
    disconnectedCallback(){obs?.unobserve(this);visible.delete(this);}
  });
})();

function _giftSvg(id,cls){
  if(id===WINTER_GIFT)return `<slon-winter-plush class="gift-svg ${cls||''}" aria-hidden="true"><img src="img/gifts/ny-plush-still.webp" alt="" decoding="async" draggable="false"></slon-winter-plush>`;
  const src=GIFT_IMG[id];if(!src)return '';
  return `<svg class="gift-svg gp${cls?' '+cls:''}" viewBox="0 0 120 120" aria-hidden="true">
    <ellipse class="gp-shadow" cx="60" cy="111" rx="36" ry="5.5" fill="#000" opacity=".25"/>
    <g class="gp-all"><g class="gp-wob"><image href="${src}" x="8" y="6" width="104" height="102" preserveAspectRatio="xMidYMid meet"/></g></g>
    <g class="gp-hearts"><path class="gp-h a" d="M16,30c-2-3-6-1-4,2l4,4 4-4c2-3-2-5-4-2z" fill="#ff7aa2"/><path class="gp-h b" d="M104,22c-2-3-6-1-4,2l4,4 4-4c2-3-2-5-4-2z" fill="#ff9ab8"/></g>
  </svg>`;
}
const _giftTitle=id=>id===WINTER_GIFT?WINTER_TITLE:_wal.gifts[id]?.title||'Подарок';
const _giftPrice=id=>(_wal.gifts[id]||(id===WINTER_GIFT?_wal.gifts.plush:null))?.price||0;

// ── Кошелёк ──
let _walCachedBal = (()=>{try{const v=localStorage.getItem('sl_wal_bal');return v!=null?+v:null;}catch(e){return null;}})();
if(_walCachedBal!=null)_wal.bal=_walCachedBal;

async function _walLoad(force){
  if(_wal.bal!=null)document.querySelectorAll('.wal-bal-v').forEach(el=>el.textContent=_wal.bal);
  try{
    const d=await api('/wallet');
    _wal.bal=d.bal||0;
    _wal.log=d.log||[];
    if(d.gifts)_wal.gifts=d.gifts;
    try{localStorage.setItem('sl_wal_bal',String(_wal.bal));}catch(e){}
  }catch(e){}
  document.querySelectorAll('.wal-bal-v').forEach(el=>el.textContent=_wal.bal==null?'0':_wal.bal);
  return _wal;
}
// Фоновая предзагрузка баланса сразу после старта
setTimeout(function _walBoot(){
  if(!myUsername){setTimeout(_walBoot,400);return;}
  _walLoad().catch(()=>{});
},300);
// строка «Мини-слоники» в настройках
{const f=_spRender;_spRender=function(){
  const r=f.apply(this,arguments);
  try{
    const body=$('spBody');
    if(body&&!body.querySelector('.wal-row')){
      const first=body.querySelector('.sp-card');
      first?.insertAdjacentHTML('afterend',`<div class="sp-card"><div class="sp-row wal-row" onclick="_spWallet()">
        <div class="sp-ico wal-row-ico">${_msIco()}</div>
        <div class="sp-row-txt"><div class="sp-row-title">Мини-слоники</div></div>
        <div class="sp-row-val"><span class="wal-bal-v">${_wal.bal==null?'…':_wal.bal}</span></div></div></div>`);
      _walLoad();
    }
  }catch(e){console.warn('[gifts] sp',e);}
  return r;
};}
function _spWallet(){
  _spPush('Мини-слоники',`<div class="wal-page">
    <div class="wal-hero"><div class="wal-spark">${Array.from({length:18},(_,i)=>`<i style="--x:${(i*53)%100}%;--y:${(i*37)%100}%;--d:${(i*.23)%2.4}s"></i>`).join('')}</div>${_msIco('wal-big')}</div>
    <div class="wal-t">Мини-слоники</div>
    <div class="wal-sub">Мини-слоники нужны, чтобы дарить подарки. 100 мини-слоников — 20 ₽.</div>
    <div class="sp-card wal-card"><div class="wal-bal">${_msIco()}<span class="wal-bal-v">${_wal.bal==null?'…':_wal.bal}</span></div><div class="wal-bal-k">Ваш баланс</div>
      <div class="wal-btns"><button class="wal-btn" onclick="toast('Пополнение появится вместе с оплатой — скоро')"><svg class="ico" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4z"/></svg> Пополнить</button>
        <button class="wal-btn" onclick="_walHistScroll()">История</button></div>
      <div class="wal-admin" id="walAdmin"></div></div>
    <div class="sp-card wal-hist" id="walHist"><div class="px-tabs"><button class="px-tab sel" data-f="all" onclick="_walTab(this)">Все операции</button><button class="px-tab" data-f="in" onclick="_walTab(this)">Зачисления</button><button class="px-tab" data-f="out" onclick="_walTab(this)">Списания</button></div><div id="walList"></div></div>
  </div>`);
  _walLoad().then(()=>_walList('all'));
  if(typeof CHANNEL_ADMINS!=='undefined'&&CHANNEL_ADMINS.has(myUsername))
    $('walAdmin').innerHTML='<button class="wal-link" onclick="_walAdminGrant()">Начислить мини-слоников (админ)</button>';
}
function _walHistScroll(){$('walHist')?.scrollIntoView({behavior:'smooth',block:'start'});}
function _walTab(b){b.parentElement.querySelectorAll('.px-tab').forEach(x=>x.classList.toggle('sel',x===b));_walList(b.dataset.f);}
function _walList(f){
  const el=$('walList');if(!el)return;
  const l=_wal.log.filter(x=>f==='all'||(f==='in'?x.delta>0:x.delta<0));
  if(!l.length){el.innerHTML='<div class="px-gift-hint">Операций пока нет</div>';return;}
  el.innerHTML=l.map(x=>{const who=x.peer?(peerNames[x.peer]||('@'+x.peer)):'SLON';
    const what=x.kind==='gift_out'?'Подарок для '+who:x.kind==='gift_in'?'Подарок от '+who:x.kind==='admin'?'Начисление':(x.note||'Операция');
    return `<div class="wal-op"><div class="wal-op-ico">${x.kind==='gift_out'?_giftSvg('plush','mini'):_msIco()}</div>
      <div class="wal-op-t"><b>${esc(what)}</b><span>${new Date(x.ts).toLocaleString('ru',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span></div>
      <div class="wal-op-v ${x.delta>0?'in':'out'}">${x.delta>0?'+':''}${x.delta} ${_msIco()}</div></div>`;}).join('');
}
async function _walAdminGrant(){
  const u=prompt('Кому начислить? (юзернейм)',myUsername);if(!u)return;
  const n=+prompt('Сколько мини-слоников? (минус — списать)','500');if(!n)return;
  try{const d=await api('/admin/wallet',{u,delta:n});toast('Готово, у @'+u.replace(/^@/,'')+' теперь '+d.bal);_walLoad().then(()=>_walList('all'));}catch(e){toast(e.message);}
}

// ── «Отправить подарок» в меню профиля собеседника ──
{const f=_ppRender;_ppRender=function(pid){
  const r=f.apply(this,arguments);
  try{
    const more=$('peerProfMoreBtn'),orig=more&&more.onclick;
    if(more&&orig)more.onclick=e=>{orig(e);const m=$('ppMenu');
      if(m&&m.classList.contains('show')&&!m.querySelector('.gift-mi'))
        m.insertAdjacentHTML('afterbegin',`<button class="sp-menu-item gift-mi" onclick="_spCloseMenu();_giftPicker('${pid}')"><span class="gift-mi-ico">${_giftSvg('plush','mini')}</span><span>Отправить подарок</span></button>`);};
  }catch(e){}
  return r;
};}

// ── Окно выбора подарка ──
function _giftPicker(pid){
  document.getElementById('giftSheet')?.remove();
  const name=peerNames[pid]||('@'+pid),av=peerAvatars[pid];
  const w=document.createElement('div');w.id='giftSheet';w.className='gift-sheet';
  w.innerHTML=`<div class="gift-bd" onclick="_giftClose()"></div><div class="gift-card">
    <button class="px-sheet-x" aria-label="Закрыть" onclick="_giftClose()"><svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>
    <div class="gift-bal">Баланс <b>${_msIco()}<span class="wal-bal-v">${_wal.bal==null?'…':_wal.bal}</span></b></div>
    <div class="gift-hd"><div class="wal-spark">${Array.from({length:16},(_,i)=>`<i style="--x:${(i*61)%100}%;--y:${(i*29)%100}%;--d:${(i*.3)%2.4}s"></i>`).join('')}</div>
      <div class="gift-av">${av?`<img src="${av}" alt="">`:_avHtml(pid,name)}</div></div>
    <div class="wal-t">Отправить подарок</div>
    <div class="wal-sub">${esc(name)}</div>
    <div class="gift-body" id="giftBody"></div></div>`;
  document.body.appendChild(w);window._giftMotion?.();
  requestAnimationFrame(()=>w.classList.add('show'));
  _giftGrid(pid);
  _walLoad().then(()=>{if(w.isConnected&&w.querySelector('.gift-grid'))_giftGrid(pid);});
}
function _giftGrid(pid){
  const b=$('giftBody');if(!b)return;
  const ids=_giftAvailable();
  const key=JSON.stringify(ids.map(id=>[id,_giftPrice(id),_giftTitle(id)]));
  if(b.querySelector('.gift-grid')&&b._giftGridKey===key)return;
  b._giftGridKey=key;
  b.innerHTML=`<div class="gift-grid">${ids.map(id=>`<button class="gift-cell${id===WINTER_GIFT?' gift-winter':''}" data-item="${esc(id)}">
      ${_giftSvg(id)}<span class="gift-name">${esc(_giftTitle(id))}</span>
      <span class="gift-price">${_msIco()}${_giftPrice(id)}</span></button>`).join('')}</div>`;
  for(const item of b.querySelectorAll('[data-item]'))item.onclick=()=>_giftConfirm(pid,item.dataset.item);
}
function _giftConfirm(pid,id){
  const b=$('giftBody');if(!b||!_giftAvailable().includes(id))return;
  const price=_giftPrice(id),limit=_giftAsPlush(id)?200-WINTER_HEADING.length-1:200;
  b.closest('.gift-card').scrollTop=0;
  b.innerHTML=`<div class="gift-conf">${_giftSvg(id,'big')}
    <div class="gift-conf-t">${esc(_giftTitle(id))}</div>
    <textarea class="lm-inp gift-msg" id="giftMsg" maxlength="${limit}" placeholder="Подпись к подарку (необязательно)"></textarea>
    <button class="gift-send" id="giftSend" onclick="_giftSend('${pid}','${id}')">Подарить за ${_msIco()} ${price}</button>
    <button class="wal-link" onclick="_giftGrid('${pid}')">Назад к подаркам</button>
    <div class="gift-note" id="giftNote"></div></div>`;
  if(_wal.bal!=null&&_wal.bal<price)$('giftNote').textContent='Не хватает мини-слоников: нужно '+price+', у тебя '+_wal.bal+'.';
}
async function _giftSend(pid,id){
  const btn=$('giftSend');if(!btn||btn.disabled)return;
  btn.disabled=true;btn.classList.add('busy');
  const card=$('giftBody');
  const wire=_giftRecord(id,($('giftMsg')?.value||'').trim());
  const {gift,text}=wire;
  try{
    const d=await api('/gift/send',{to:pid,...wire});
    _wal.bal=d.bal;document.querySelectorAll('.wal-bal-v').forEach(el=>el.textContent=d.bal);
    // сообщение-подарок в чат (у обоих)
    const ts=Date.now(),mid='g'+ts;
    const msg={id:mid,sender:'me',ts,time:fmtTime(ts),status:'sent',gift:{id:gift,gid:d.id,text,price:d.price}};
    (chatHist[pid]=chatHist[pid]||[]).push(msg);
    if(activeChat===pid){appendMsg(msg);scrollDown();}
    updatePreview(pid,'Вы: Подарок',ts);saveAll();
    if(typeof _mlPost==='function')_mlPost(pid,{id:mid,k:'gift',gift,gid:d.id,text,price:d.price,ts});
    delete _giftCache[pid];
    if(!card?.isConnected||!btn.isConnected)return;
    card.innerHTML=`<div class="gift-conf gift-done">${_giftSvg(id,'big')}<div class="gift-conf-t">Подарок отправлен!</div><div class="wal-sub">${esc(peerNames[pid]||('@'+pid))} увидит его в чате и в профиле.</div><button class="gift-send" onclick="_giftClose()">Отлично</button></div>`;
  }catch(e){toast(e.message||'Не удалось подарить');btn.disabled=false;btn.classList.remove('busy');
    if(/мини-слоник/i.test(e.message||'')&&btn.isConnected&&$('giftNote'))$('giftNote').textContent=e.message;}
}
function _giftClose(){
  const w=$('giftSheet');if(!w)return;
  w.classList.remove('show');
  setTimeout(()=>{w.remove();window._giftMotion?.();},250);
}

// ── Сообщение-подарок в чате ──
{const f=_appendBubble;_appendBubble=function(msg,container){
  if(!msg||!msg.gift)return f.apply(this,arguments);
  const c=container||$('msgs');if(!c)return;
  const isOut=msg.sender==='me';
  const wrap=document.createElement('div');wrap.className='msg '+(isOut?'out':'inc')+' msg-gift';wrap.dataset.msgId=msg.id;
  const peer=isOut?activeChat:(msg.senderId||activeChat);
  const card=_giftDisplay({gift:msg.gift.id,from:isOut?myUsername:peer,to:isOut?peer:myUsername,text:msg.gift.text||'',price:msg.gift.price||_giftPrice(msg.gift.id),ts:msg.ts,gid:msg.gift.gid||''});
  const who=(isOut?peerNames[peer]:(msg.name||peerNames[peer]))||('@'+peer);
  wrap.innerHTML=`<div class="msg-body"><div class="gift-bub" onclick="_giftView(${esc(JSON.stringify(card)).replace(/"/g,'&quot;')})">
      ${_giftSvg(card.gift)}<div class="gift-bub-t">${esc(_giftTitle(card.gift))}</div>
      <div class="gift-bub-s">${isOut?'Получатель':'Отправитель'} · ${esc(who)}</div>
      ${card.text?`<div class="gift-bub-m">${esc(card.text)}</div>`:''}
      <div class="gift-bub-b">Посмотреть</div><div class="msg-time">${esc(msg.time||'')}</div></div></div>`;
  c.appendChild(wrap);
};}

// ── Окно подарка (как в Telegram) ──
function _giftView(g){
  g=_giftDisplay(g);
  document.getElementById('giftSheet')?.remove();
  const mine=g.to===myUsername,fromName=g.from===myUsername?'Вы':(peerNames[g.from]||('@'+g.from));
  const w=document.createElement('div');w.id='giftSheet';w.className='gift-sheet';
  w.innerHTML=`<div class="gift-bd" onclick="_giftClose()"></div><div class="gift-card">
    <button class="px-sheet-x" aria-label="Закрыть" onclick="_giftClose()"><svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>
    <div class="gift-hd tall"><div class="wal-spark">${Array.from({length:16},(_,i)=>`<i style="--x:${(i*61)%100}%;--y:${(i*29)%100}%;--d:${(i*.3)%2.4}s"></i>`).join('')}</div>${_giftSvg(g.gift,'big')}</div>
    <div class="wal-t">${mine?'Подарок вам':'Подарок'}</div>
    <div class="wal-sub">${esc(_giftTitle(g.gift))}</div>
    <div class="gift-tbl">
      <div><span>От</span><b>${esc(fromName)}</b></div>
      <div><span>Дата</span><b>${new Date(g.ts||Date.now()).toLocaleString('ru',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})}</b></div>
      <div><span>Стоимость</span><b>${_msIco()} ${g.price||_giftPrice(g.gift)}</b></div>
      ${g.text?`<div class="gift-tbl-m">${esc(g.text)}</div>`:''}
    </div>
    ${mine&&g.gid?`<div class="gift-vis" id="giftVis">Подарок ${g.hidden?'скрыт из':'виден в'} вашем профиле. <a href="#" onclick="_giftHide('${esc(g.gid)}',${g.hidden?0:1});return false">${g.hidden?'Показать':'Скрыть'}</a></div>`:''}
    <button class="gift-send" onclick="_giftClose()">OK</button></div>`;
  document.body.appendChild(w);window._giftMotion?.();
  requestAnimationFrame(()=>w.classList.add('show'));
}
async function _giftHide(gid,hide){
  try{await api('/gift/hide',{id:gid,hidden:!!hide});toast(hide?'Подарок скрыт из профиля':'Подарок снова в профиле');delete _giftCache[myUsername];_giftClose();}catch(e){toast(e.message);}
}

// ── Подарки в профиле: вкладка только если есть хотя бы один ──
const _giftCache={};
async function _giftsOf(u){
  const c=_giftCache[u];if(c&&Date.now()-c.t<60000)return c.list;
  try{const d=await api('/gifts?u='+encodeURIComponent(u));_giftCache[u]={t:Date.now(),list:d.gifts||[]};return _giftCache[u].list;}catch(e){return c?c.list:[];}
}
_pxGiftsBlock=function(owner){
  setTimeout(()=>_giftsFill(owner),0);
  return `<div class="px-gifts" data-owner="${esc(owner)}">
    <div class="px-tabs"><button class="px-tab sel" data-t="wall" onclick="_pxTab(this)">Стена</button><button class="px-tab gift-tab" data-t="gifts" onclick="_pxTab(this)" hidden>Подарки</button><button class="px-tab" data-t="posts" onclick="_pxTab(this)">Публикации</button></div>
    <div class="px-tab-body" data-t="wall"><div class="wall" id="pxWall_${esc(owner)}"></div></div>
    <div class="px-tab-body" data-t="gifts" hidden><div class="px-gift-grid gift-prof" id="pxGifts_${esc(owner)}"></div></div>
    <div class="px-tab-body" data-t="posts" hidden><div class="px-posts" id="pxPosts_${esc(owner)}"><div class="px-gift-hint">Загрузка…</div></div></div></div>`;
};
async function _giftsFill(owner){
  if(typeof _wallLoad==='function'){if(_wall[owner])_wall[owner].posts=[];_wallLoad(owner);}
  const list=await _giftsOf(owner);
  const box=document.querySelector(`.px-gifts[data-owner="${CSS.escape(owner)}"]`);if(!box)return;
  const shown=list.filter(g=>owner===myUsername||!g.hidden).map(_giftDisplay);
  if(!shown.length)return;                                  // нет подарков — вкладки нет
  const tab=box.querySelector('.gift-tab');tab.hidden=false;tab.textContent='Подарки '+shown.length;
  const grid=box.querySelector('#pxGifts_'+CSS.escape(owner));
  grid.innerHTML=shown.map(g=>`<button class="gift-pcell${g.hidden?' hid':''}" onclick="_giftView(${esc(JSON.stringify({...g,to:owner,gid:g.id})).replace(/"/g,'&quot;')})">${_giftSvg(g.gift)}<span class="gift-pfrom">${esc(peerNames[g.from]||('@'+g.from))}</span></button>`).join('');
}
