// Автоматическая смена сервера. Выбор в настройках имеет приоритет.
// Проверяем именно JSON сервиса. Страница ошибки шлюза тоже может вернуть HTTP 200.
(function(){
  function manual(){
    try{
      const v=JSON.parse(localStorage.getItem('sl_srv')||'null');
      return v==='yc'||v==='cf'||!!window.SLON_SRV&&window.SLON_SRV!=='yc';
    }catch(e){return false;}
  }
  if(manual()||(!SRV_FO&&SRV_KIND!=='yc'))return;
  async function alive(url,service){
    const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
    try{
      const r=await fetch(url,{credentials:'omit',cache:'no-store',signal:c.signal,redirect:'error'});
      if(!r.ok)return false;
      const d=await r.json();return d?.ok===true&&d.service===service;
    }catch(e){return false;}
    finally{clearTimeout(t);}
  }
  async function ycAlive(){
    const checks=await Promise.all([alive(SLON_YC.api+'?p=%2Fapi','slon-yc'),alive(SLON_YC.gw+'/api','slon-yc')]);
    return checks.every(Boolean);
  }
  // Перед возвратом проверяем и канал доставки. Фоновое соединение не
  // меняет «онлайн» и не забирает очередь. Запрос от будущей даты не читает историю.
  function journalReady(user){
    if(!user)return Promise.resolve(true);
    const session=_apiToken(user,false);if(!session)return Promise.resolve(false);
    return new Promise(resolve=>{
      let ws,done=false;
      const timer=setTimeout(()=>finish(false),12000);
      function finish(ok){
        if(done)return;
        done=true;clearTimeout(timer);
        if(ws){
          ws.onclose=ws.onerror=ws.onopen=ws.onmessage=null;
          try{ws.close();}catch(e){}
        }
        resolve(ok&&user===myUsername);
      }
      try{
        const base=SLON_YC.gw.replace(/^http/,'ws')+'/ws';
        ws=new WebSocket(_hubUrl(base,session,true));
        ws.onopen=()=>{try{ws.send(JSON.stringify({t:'ml_sync',since:Number.MAX_SAFE_INTEGER}));}catch(e){finish(false);}};
        ws.onmessage=e=>{
          let msg;try{msg=JSON.parse(e.data);}catch(err){return;}
          if(msg.t==='reauth')finish(false);
          if(msg.t==='ml_batch')finish(Array.isArray(msg.items)&&msg.full===false);
        };
        ws.onerror=ws.onclose=()=>finish(false);
      }catch(e){finish(false);}
    });
  }
  const busy=()=>!!(activeCall||_gc||_vr||_rec||_foAsking||document.getElementById('msgInp')?.value?.trim()||
    document.querySelector('.photo-compose-overlay,.upload-progress:not([style*="display: none"]) svg'));
  const skip=()=>manual()||document.hidden||navigator.onLine===false;
  let checking=false,going=false,attempts=0,next=0;
  function later(ms){
    clearTimeout(next);next=setTimeout(check,ms);
  }
  function change(user){
    going=true;
    const valid=()=>!skip()&&!busy()&&user===myUsername&&(SRV_FO||!_hubUp&&!_hubBlocked);
    if(valid()&&typeof toast==='function')toast(SRV_FO?'Основной сервер снова работает. Возвращаемся…':'Сервер недоступен. Переключаемся на резервный…',2400);
    setTimeout(()=>{
      going=false;
      if(!valid()){attempts=0;later(12000);return;}
      try{
        if(SRV_FO)localStorage.removeItem('sl_srv_fo');
        else localStorage.setItem('sl_srv_fo',String(Date.now()));
      }catch(e){return;}
      location.reload();
    },1500);
  }
  async function check(){
    if(checking||going)return;
    const user=myUsername;
    if(skip()||busy()){later(15000);return;}
    if(!SRV_FO&&(_hubUp||_hubBlocked)){attempts=0;return;}
    checking=true;
    try{
      const ok=await ycAlive();
      if(skip()||busy()||user!==myUsername){attempts=0;later(15000);return;}
      if(SRV_FO){
        if(!ok){attempts=0;later(60000);return;}
        if(++attempts<2){later(10000);return;}
        attempts=0;
        if(!await journalReady(user)){later(60000);return;}
      }else{
        // HTTP может отвечать, когда WebSocket не отдаёт даже пустой журнал.
        const stuck=user&&_apiToken()&&_hubRetry>=2;
        if(_hubUp||_hubBlocked||ok&&!stuck){attempts=0;return;}
        if(++attempts<2){later(5000);return;}
        attempts=0;
        if(!await alive(SLON_CF+'/','slon-api')){later(30000);return;}
      }
      change(user);
    }finally{checking=false;}
  }
  window._foCheck=()=>{if(!SRV_FO&&!checking&&!going)later(800);};
  later(SRV_FO?60000:5000);
  window.addEventListener('online',()=>later(4000));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)later(4500);});
  if(!SRV_FO)return;

  // плашка «резервный сервер»
  function badge(){
    if(document.getElementById('foBadge'))return;
    const b=document.createElement('div');b.id='foBadge';b.className='fo-badge';
    b.textContent='Резервный сервер';b.title='Основной сервер сейчас недоступен. Сообщения и звонки работают; стена и облако музыки вернутся вместе с ним.';
    b.onclick=()=>toast(b.title,6000);
    document.body.appendChild(b);
  }
  // проверка сессии на резерве
  async function checkSession(){
    if(typeof myUsername==='undefined'||!myUsername){setTimeout(checkSession,1500);return;}
    badge();
    if(!_apiToken()){_foNeedLogin();return;}
    try{await api('/auth/me');}catch(e){if(e.status===401)_foNeedLogin();}
  }
  setTimeout(checkSession,1500);
})();

// Вход на резервный сервер тем же паролем (окно один раз; аккаунта там нет — создаётся с тем же паролем)
let _foAsking=false;
function _foNeedLogin(){
  if(_foAsking||!SRV_FO||typeof myUsername==='undefined'||!myUsername)return;
  _foAsking=true;
  const w=document.createElement('div');w.className='fo-login';
  w.innerHTML=`<div class="fo-card"><b>Основной сервер недоступен</b>
    <p>Пока он чинится, SLON работает через резервный. Введи пароль от @${esc(myUsername)}, чтобы войти туда — переписка и ключи шифрования останутся на месте.</p>
    <input type="password" id="foPass" placeholder="Пароль" autocomplete="current-password">
    <div class="fo-err" id="foErr"></div>
    <div class="fo-btns"><button class="fo-later">Позже</button><button class="fo-go">Войти</button></div></div>`;
  document.body.appendChild(w);
  const inp=w.querySelector('#foPass'),err=w.querySelector('#foErr'),btn=w.querySelector('.fo-go');
  setTimeout(()=>inp.focus(),50);
  w.querySelector('.fo-later').onclick=()=>{w.remove();_foAsking=false;};
  const go=async()=>{
    const pass=inp.value;if(!pass)return;
    btn.disabled=true;err.textContent='';
    try{
      const u=myUsername,h=await hashPassword(pass),dev=_apiDevice();
      let tok='';
      try{
        const d=await api('/auth/login',{u,h,device:dev},{token:''});
        if(d.status==='ok')tok=d.token;
        else if(d.status==='set_password'&&d.rt)tok=(await api('/auth/set-password',{u,h,rt:d.rt},{token:''})).token;
      }catch(e){
        if(e.code==='not_found')tok=(await api('/auth/register',{u,h,device:dev},{token:''})).token;
        else throw e;
      }
      if(!tok)throw new Error('Не получилось войти');
      _apiSetToken(u,tok);
      w.remove();_foAsking=false;
      toast('Подключено к резервному серверу',3000);
      // ключи шифрования этого устройства — в справочник резерва; ключ истории — наш же
      if(typeof _e2eOnPassword==='function')_e2eOnPassword(pass);
      if(typeof _hubConnect==='function'){try{_hubWs?.close();}catch(e){}_hubConnect();}
    }catch(e){err.textContent=e.message||'Ошибка';btn.disabled=false;}
  };
  btn.onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go();};
}
