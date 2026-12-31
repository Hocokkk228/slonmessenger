// ════════ Телефон: переходы как в Telegram ════════
// Список чатов — основа; открытый чат въезжает справа ПОВЕРХ списка (список чуть уезжает влево и темнеет),
// назад — чат уезжает вправо. Свайп вправо по чату — назад к списку (палец ведёт экран).
// На ПК ничего не меняется.
(function(){
  const mob=()=>_compactUI;
  let x0=0,y0=0,dx=0,drag=false,locked=false,t0=0,frame=0,width=0;
  const chat=()=>document.getElementById('chatPane'),sb=()=>document.getElementById('sidebar');
  const shade=document.createElement('div');shade.className='nav-shade';sb()?.append(shade);
  function move(){
    frame=0;
    const p=Math.min(1,dx/width);
    chat().style.transform='translate3d('+dx+'px,0,0)';
    sb().style.transform='translate3d('+(-18+18*p)+'%,0,0)';
    shade.style.opacity=String(.34*(1-p));
  }
  document.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){end(e);return;}
    if(!mob()||sb()?.classList.contains('open'))return;
    const t=e.touches[0],c=chat();if(!c||!c.contains(e.target))return;
    // не мешаем горизонтальным штукам внутри чата (ползунки, прокрутка по горизонтали, меню)
    if(e.target.closest('input[type=range],.mx-row,.mx-chips,.st-bar,.ctx-menu,.emoji-panel,.cs-overlay,#callScreen'))return;
    x0=t.clientX;y0=t.clientY;dx=0;drag=true;locked=false;t0=Date.now();width=window.innerWidth;
  },{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!drag)return;
    const t=e.touches[0],ddx=t.clientX-x0,ddy=t.clientY-y0;
    if(!locked){
      if(ddx < -12){drag=false;return;}
      if(Math.abs(ddy)>12&&Math.abs(ddy)>Math.abs(ddx)){drag=false;return;}   // вертикальная прокрутка — не наш жест
      if(ddx>14&&ddx>Math.abs(ddy)*1.4){locked=true;chat().classList.add('mnav-drag');sb().classList.add('mnav-drag');}
      else return;
    }
    dx=Math.min(width,Math.max(0,ddx));
    if(!frame)frame=requestAnimationFrame(move);
  },{passive:true});
  const end=e=>{
    if(!drag)return;drag=false;
    if(frame){cancelAnimationFrame(frame);frame=0;}
    if(!locked)return;
    locked=false;
    const c=chat(),s=sb();if(!c||!s)return;
    c.classList.remove('mnav-drag');s.classList.remove('mnav-drag');
    c.style.transform='';s.style.transform='';shade.style.opacity='';
    const fast=dx>50&&Date.now()-t0<250;
    if(e.type==='touchend'&&(dx>width*0.33||fast))backToList();
  };
  _compactQuery.addEventListener('change',end);
  document.addEventListener('touchend',end,{passive:true});
  document.addEventListener('touchcancel',end,{passive:true});
})();
// назад к списку: подсветку «открытого» чата на телефоне не держим (как в Telegram)
{const f=backToList;backToList=function(){const r=f.apply(this,arguments);if(_compactUI)document.querySelectorAll('.sb-item.active').forEach(el=>el.classList.remove('active'));return r;};}

// ── телефон: нижняя панель вкладок списка чатов ──
function _tabGo(t){
  if(t!=='contacts')closeContactsPanel();
  if(t==='chats'||t==='contacts'){
    closeMyProfilePanel();
    if(t==='contacts')_showContactsList();
    return;
  }
  if(t==='music'&&typeof _spMusic==='function'){_spDockMusic();return;}
  if($('spPanel').classList.contains('open')&&!_spTopPage())return;
  openMyProfilePanel();
}

// При повороте телефона меняется владелец прокрутки. Узлы и их события сохраняем.
function _sbScrollWrap(){
  const sb=$('sidebar'),search=sb?.querySelector('.sb-search'),list=$('sbList');
  if(!sb||!search||!list)return;
  const old=$('sbScroll');
  if(!_compactUI){
    if(old){
      const offset=old.scrollTop-list.offsetTop;
      old.replaceWith(...old.childNodes);
      list.scrollTop=Math.max(0,offset);
    }
    sb.querySelector('.sb-glass-top')?.remove();
    return;
  }
  if(old)return;
  const offset=list.scrollTop;
  const w=document.createElement('div');w.id='sbScroll';w.className='sb-scroll';
  search.before(w);
  let n=w.nextSibling;
  while(n){
    if(n.nodeType===1&&(n.classList.contains('fab-wrap')||n.classList.contains('contacts-panel')))break;
    const nx=n.nextSibling;w.appendChild(n);n=nx;
  }
  if(offset>0)w.scrollTop=list.offsetTop+offset;
  const d=document.createElement('div');d.className='sb-glass-top';sb.appendChild(d);
}
_compactQuery.addEventListener('change',_sbScrollWrap);
_sbScrollWrap();
