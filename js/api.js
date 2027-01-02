// ════════════════════════════════════════
// ── SLON API (Cloudflare Workers + D1) ──
// Переезд с Firebase, этап 1: аккаунты и вход. Пароль проверяет сервер,
// устройство хранит только токен сессии (sl_tok_{username}).
// ════════════════════════════════════════
// Адрес сервера. По умолчанию — Cloudflare. Но:
//  • если приложение открыто С САМОГО сервера SLON (свой хостинг раздаёт и сайт, и API
//    на одном адресе) — берём этот же адрес автоматически;
//  • можно жёстко задать: localStorage['sl_api']='https://мой-сервер' (работает и в APK).
// ── Сервер в Yandex Cloud (доступен в России без VPN; бесплатный уровень) ──
// Функция отвечает на HTTP (маршрут в ?p=), шлюз держит WebSocket, медиа лежат в Object Storage.
const SLON_YC={
  api:'https://functions.yandexcloud.net/d4ep3gski8r58v9am28r',
  gw:'https://d5ddipguuif2klnc52cm.fovt0b64.apigw.yandexcloud.net',
  media:'https://storage.yandexcloud.net/slon-media-86ea6642/m/'
};
// Резервный режим: Яндекс не отвечает — временно работаем через Cloudflare (метку ставит failover.js,
// живёт 12 ч; ручной выбор sl_srv главнее). Токен резерва хранится отдельно — токен Яндекса не трогаем.
const SLON_CF='https://slon-api.hopasup789.workers.dev';
const SRV_FO=(()=>{try{const o=JSON.parse(localStorage.getItem('sl_srv')||'null');if(o==='yc'||o==='cf')return false;
  const f=+localStorage.getItem('sl_srv_fo')||0;return f>0&&Date.now()-f<12*3600e3;}catch(e){return false;}})();
// Какой сервер: 'yc' (Яндекс) или 'cf' (Cloudflare). Можно задать вручную: localStorage['sl_srv']='"yc"'.
const SRV_KIND=(()=>{
  try{const o=JSON.parse(localStorage.getItem('sl_srv')||'null');if(o==='yc'||o==='cf')return o;}catch(e){}
  if(SRV_FO)return 'cf';
  if(window.SLON_SRV==='yc'||window.SLON_SRV==='cf')return window.SLON_SRV;   // копия сайта задаёт сама
  return 'yc';                     // основной сервер — Яндекс (работает в РФ без VPN); Cloudflare — только вручную
})();
const API_URL=(()=>{
  if(SRV_KIND==='yc')return SLON_YC.api;
  if(SRV_FO)return SLON_CF;
  try{const o=localStorage.getItem('sl_api');if(o)return String(JSON.parse(o)||o).replace(/\/+$/,'');}catch(e){}
  try{
    const h=location.hostname;
    if(location.protocol!=='file:'&&h&&!/(^|\.)github\.io$/i.test(h)&&!/^(localhost|127\.|\[?::1)/i.test(h))
      return location.origin;      // свой сервер: и сайт, и API тут же
  }catch(e){}
  return SLON_CF;
})();

// Адреса под выбранный сервер
function _apiUrl(path){return SRV_KIND==='yc'?API_URL+'?p='+encodeURIComponent(path):API_URL+path;}
function _wsUrl(){return (SRV_KIND==='yc'?SLON_YC.gw:API_URL).replace(/^http/,'ws')+'/ws';}
function _mediaUrl(id){return SRV_KIND==='yc'?SLON_YC.media+id:API_URL+'/media/'+id;}
// В резерве старые медиа лежат в хранилище Яндекса (оно живо), новые — на Cloudflare: пробуем оба
async function _mediaFetch(id){
  // Не оставляем всю догрузку истории в ожидании зависшего файла.
  const read=url=>fetch(url,{signal:globalThis.AbortSignal?.timeout?.(45000)}).catch(()=>null);
  const r=await read(_mediaUrl(id));
  if((!r||!r.ok)&&SRV_FO){const y=await read(SLON_YC.media+id);if(y&&y.ok)return y;}
  if(!r)throw new Error('нет сети');
  return r;
}
// фоновой службе Android нужен адрес, у которого есть /ws и /push/fcm — у Яндекса это шлюз
const _BG_API=SRV_KIND==='yc'?SLON_YC.gw:API_URL;

// Токен SLON в заголовке. У Яндекса «Authorization: Bearer» перехватывает сама платформа
// (считает облачным токеном и отвечает 403) — поэтому там свой заголовок X-Slon-Auth.
function _authHeader(tok){return SRV_KIND==='yc'?{'X-Slon-Auth':tok}:{Authorization:'Bearer '+tok};}

function _apiToken(u,reserve=SRV_FO){
  u=u||myUsername;
  try{if(reserve){const c=localStorage.getItem('sl_tok_cf_'+u);if(c!=null)return JSON.parse(c)||'';}return JSON.parse(localStorage.getItem('sl_tok_'+u))||'';}catch(e){return '';}
}
function _apiSetToken(u,t){const k=(SRV_FO?'sl_tok_cf_':'sl_tok_')+u;try{if(t)localStorage.setItem(k,JSON.stringify(t));else localStorage.removeItem(k);}catch(e){}}

// Запрос к API. Ошибки бросаются как Error с .code и понятным .message
// Тайм-аут не говорит, успел ли сервер выполнить запрос. Повторяем только чтение
// и записи с известной семантикой замены. Выдача одноразового пакета меняет БД.
const _apiRepeatable=new Set(['/np','/plist','/e2e/nk','/e2e/prekeys','/legal/accept']);
async function api(path,body,opts={}){
  const canRetry=opts.retry??(body===undefined?!path.startsWith('/e2e/bundle'):_apiRepeatable.has(path));
  const user=typeof myUsername==='string'?myUsername:'';
  for(let i=0;;i++){
    try{return await _apiOnce(path,body,opts);}
    catch(e){
      const retry=canRetry&&(e.code==='network'||e.code==='timeout'||(e.status>=500&&e.status<600))&&i<2;
      if(!retry)throw e;
      await new Promise(r=>setTimeout(r,600*(i+1)));
      if(user!==(myUsername||''))throw e;
    }
  }
}
async function _apiOnce(path,body,opts={}){
  const headers={'Content-Type':'application/json'};
  const tok=opts.token!==undefined?opts.token:_apiToken();
  if(tok)Object.assign(headers,_authHeader(tok));
  const control=new AbortController();
  const timer=setTimeout(()=>control.abort(),opts.timeoutMs||(body===undefined?12000:30000));
  let r,d;
  try{
    r=await fetch(_apiUrl(path),{method:body!==undefined?'POST':'GET',headers,body:body!==undefined?JSON.stringify(body):undefined,signal:control.signal});
    try{d=await r.json();}catch(e){if(r.ok||control.signal.aborted)throw e;d={};}
    if(!d||typeof d!=='object')throw new Error();
  }catch(e){
    const timedOut=control.signal.aborted;
    const x=new Error(timedOut?'Сервер не ответил вовремя':'Нет ответа сервера. Проверь соединение');
    x.code=timedOut?'timeout':'network';throw x;
  }finally{clearTimeout(timer);}
  if(!r.ok||d.ok===false){const x=new Error(d.message||('Ошибка сервера ('+r.status+')'));x.code=d.error||('http_'+r.status);x.status=r.status;throw x;}
  return d;
}
function _apiDevice(){return (typeof _myDeviceId!=='undefined'&&_myDeviceId)||'';}

// Устройства, вошедшие ещё до переезда, получают токен сами — без повторного входа
// (по сохранённому на устройстве хешу пароля, после этого он удаляется)
async function _apiEnsureToken(){
  if(!myUsername||_apiToken())return;
  const cached=(()=>{try{return JSON.parse(localStorage.getItem('sl_pass_'+myUsername))||'';}catch(e){return '';}})();
  if(!/^[0-9a-f]{64}$/.test(cached))return;
  try{
    const d=await api('/auth/login',{u:myUsername,h:cached,device:_apiDevice()},{token:''});
    if(d.status==='ok'&&d.token){_apiSetToken(myUsername,d.token);try{localStorage.removeItem('sl_pass_'+myUsername);}catch(e){}}
  }catch(e){
    if(e.code==='wrong_password'){if(SRV_FO){_foNeedLogin();return;}toast('Пароль изменён — войди снова',5000);setTimeout(()=>doLogout(),2000);}
  }
}
// Токен отозван (сменили пароль / сброс админом / выход на другом устройстве)
async function _apiCheckSession(){
  if(!myUsername)return;
  if(!_apiToken()){await _apiEnsureToken();return;}
  const u=myUsername,session=_apiToken();
  try{await api('/auth/me');}
  catch(e){
    if(myUsername!==u||_apiToken()!==session)return;
    // в резерве сессии с Яндекса может не быть — входим туда паролем, а не выходим из аккаунта (ключи бы стёрлись)
    if(e.status===401&&SRV_FO){_foNeedLogin();return;}
    if(e.status===401&&e.code==='unauthorized'){
      _apiSetToken(u,'');toast('Сессия завершена — войди снова',5000);
      setTimeout(()=>{if(myUsername===u&&!_apiToken())doLogout();},2000);
    }
  }
}

// Свой TURN Cloudflare для звонков: подменяем список ICE-серверов «на месте»
// (ICE_SERVERS — общий массив, его читают все звонки). Нет ключа — остаётся старый.
let _turnAt=0;   // когда последний раз получили TURN (0 — ещё нет)
async function _apiLoadTurn(){
  if(!_apiToken())return false;
  try{
    const d=await api('/turn');
    const list=(d.iceServers||[]).filter(s=>s&&s.urls);
    if(list.length){ICE_SERVERS.splice(0,ICE_SERVERS.length,{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.nextcloud.com:3478'},{urls:'stun:stun.zadarma.com:3478'},...list);_turnAt=Date.now();return true;}
  }catch(e){}
  return false;
}
// Перед звонком: TURN обязателен (без него между разными сетями звонок не соединяется). Ждём не дольше 3 с.
async function _apiEnsureTurn(){
  if(_turnAt&&Date.now()-_turnAt<12*3600e3)return;
  await Promise.race([_apiLoadTurn(),new Promise(r=>setTimeout(r,3000))]);
}
setTimeout(_apiLoadTurn,4000);
// пока не получили — пробуем каждую минуту (медленный интернет при запуске, вход позже)
setInterval(()=>{if(!_turnAt||Date.now()-_turnAt>12*3600e3)_apiLoadTurn();},60e3);
