// ════════════════════════════════════════
// ── ЖИВОЕ СОЕДИНЕНИЕ С НАШИМ СЕРВЕРОМ (Cloudflare, хаб аккаунта) ──
// Одно WebSocket-соединение на устройство: через него идут сообщения,
// «печатает», звонки, синк журнала и профиля. Firebase остаётся запасным
// путём (нет токена / нет соединения) и мостом для старых версий приложения.
// ════════════════════════════════════════
let _hubWs=null,_hubUp=false,_hubUser=null,_hubRetry=0,_hubTimer=null,_hubPing=null,_hubAwaitVault=false;
const _hubPres={};   // pid -> {online,ts,ls} с нашего сервера

// У основного и резервного журналов независимые позиции. Иначе новые записи
// на резерве заставляют пропускать более ранние сообщения после возврата.
function _hubMlKey(){return _getAccountPrefix(myUsername)+'hubMlUpd'+(SRV_KIND==='cf'?'_cf':'');}
function _hubVaultKey(){return _e2eK(SRV_KIND==='cf'?'vsince_cf':'vsince');}
function _hubSince(k){try{return +localStorage.getItem(k)||0;}catch(e){return 0;}}
// Только полностью обработанные страницы подтверждают позицию. У каждого
// открытого окна свой прогресс, даже если у них общий localStorage.
let _hubPoints=null;
function _hubRead(ws,kind){
  if(ws!==_hubWs||ws.reads[kind])return false;
  const pos=_hubPoints[kind];
  // Небольшое перекрытие для запоздалой записи с соседним временем.
  return _hubSend({t:kind,since:pos?Math.max(1,pos-5000):0});
}
function _hubReadEnd(ws,kind,items,more,ok=true){
  const pull=ws.reads[kind];
  delete ws.reads[kind];
  if(!pull||!ok)return false;
  const last=items.reduce((n,x)=>Math.max(n,Number(x.upd)||0),0);
  if(last>_hubPoints[kind]){
    _hubPoints[kind]=last;
    const k=kind==='ml_sync'?_hubMlKey():_hubVaultKey();
    try{if(last>_hubSince(k))localStorage.setItem(k,String(last));}catch(e){}
  }
  if(more&&last>pull.since){
    return _hubSend({t:kind,since:last},pull.repeat);
  }
  if(pull.repeat)return _hubSend({t:kind,since:0});
  return false;
}
function _hubWatch(ws,kind,ms){
  if(ws[kind])return;
  ws[kind]=setTimeout(()=>{if(_hubWs===ws)_hubLost(ws);},ms);
}
function _hubClear(ws,kind){clearTimeout(ws[kind]);ws[kind]=0;}

// Принятый WebSocket.send ещё не означает, что запись дошла до сервера.
// Повторяем тот же закрытый конверт с тем же id. Срок и число повторов
// ограничены, сессии другого аккаунта и другого сервера сюда не попадают.
const _hubPending=new Map();
const _hubPendingKey=u=>_getAccountPrefix(u)+'ack_'+SRV_KIND;
let _hubAckTimer=0;
function _hubForget(key){
  _hubPending.delete(key);
  if(!_hubPending.size){clearTimeout(_hubAckTimer);_hubAckTimer=0;}
}
function _hubAckLater(){
  if(!_hubUp||_hubAckTimer||!_hubPending.size)return;
  _hubAckTimer=setTimeout(()=>{
    _hubAckTimer=0;
    if(!_hubUp||_hubUser!==myUsername)return;
    _hubReplay();
  },15000);
}
function _hubTrack(o){
  if(o.t==='ml_patch'&&(o.patch?.del||o.patch?.gone||o.patch?.e))_hubForget(o.key);
  if(o.t!=='ml_post'||o.retry||o.chat==='saved'||!o.rec?.e||!o.recPeer?.e)return;
  if(_hubPending.size>=200)_hubForget(_hubPending.keys().next().value);
  _hubPending.set(o.key,{packet:o,at:Date.now(),tries:0});
  _hubAckLater();
}
function _hubReplay(previous){
  if(!_hubUp||_hubUser!==myUsername)return;
  for(const [key,item] of _hubPending){
    const o=item.packet,age=Date.now()-item.at;
    if(age>900000||item.tries>=3){_hubForget(key);continue;}
    if(previous?!previous.has(key):(age<15000||item.tries))continue;
    if(!_hubSend({...o,retry:true}))return;
    item.tries++;
  }
  _hubAckLater();
}
window.addEventListener('pagehide',()=>{
  if(!_hubUser||_hubUser!==myUsername)return;
  try{
    const k=_hubPendingKey(_hubUser);
    if(_hubPending.size)sessionStorage.setItem(k,JSON.stringify([..._hubPending.values()]));
    else sessionStorage.removeItem(k);
  }catch(e){}
});
function _hubRestore(){
  _hubPending.clear();
  try{
    const k=_hubPendingKey(myUsername),a=JSON.parse(sessionStorage.getItem(k)||'[]');
    sessionStorage.removeItem(k);
    for(const item of a.slice(-200)){
      const {chat,key,rec,recPeer}=item.packet;
      if(!rec?.e||!recPeer?.e||rec.e.from?.u!==myUsername||rec.k!=='e2e'||recPeer.k!=='e2e')continue;
      if(!/^[a-z0-9_]{3,20}$/.test(chat)||chat==='saved'||key!==_mlKey(rec.ts,rec.id)||!(item.at>Date.now()-900000))continue;
      const base={id:rec.id,ts:rec.ts,k:'e2e'};
      const packet={t:'ml_post',chat,key,rec:{...base,e:rec.e},recPeer:{...base,e:recPeer.e,n:recPeer.n}};
      _hubPending.set(key,{packet,at:item.at,tries:+item.tries||0});
    }
  }catch(e){}
}
function _hubSend(o,repeat=false){
  const ws=_hubWs,control=o.t==='vault_sync'||o.t==='ml_sync';
  if(!ws||ws.readyState!==1||(!_hubUp&&!control)||_hubUser!==myUsername)return false;
  try{
    if(control){
      const active=ws.reads[o.t];
      if(active){
        // Полную перечитку после получения ключа не теряем за инкрементной.
        if(o.since===0&&active.since>0)active.repeat=true;
        return true;
      }
      ws.reads[o.t]={since:o.since,repeat};
      if(o.t==='vault_sync')ws.vaultStarted=true;
    }
    const s=JSON.stringify(o);
    // Лимит шлюза задан в байтах UTF-8, включая кириллицу.
    if(SRV_KIND==='yc'&&(s.length>100000||s.length>33333&&new TextEncoder().encode(s).length>100000)){
      api('/hub',{m:o}).then(d=>{if(d?.reply&&_hubWs===ws)_hubReceive(ws,d.reply);})
        .catch(()=>{if(_hubWs===ws)_hubLost(ws);});
      _hubTrack(o);
      return true;
    }
    ws.send(s);
    _hubTrack(o);
    if(control)_hubWatch(ws,o.t,18000);
    return true;
  }catch(e){_hubLost(ws);return false;}
}
// ── «Обновление…» сверху списка чатов: пока догоняем пропущенное (как Updating… в Telegram) ──
let _updOn=false,_updT=0,_updGuard=0,_updSince=0;
function _updShow(on){
  const el=document.getElementById('sbUpd');if(!el)return;
  clearTimeout(_updT);clearTimeout(_updGuard);
  if(on){
    const show=()=>{
      _updOn=true;_updSince=Date.now();el.classList.remove('done');el.classList.add('on');
      _updGuard=setTimeout(()=>_updShow(false),8000);
    };
    if(_updOn||el.classList.contains('on'))show();else _updT=setTimeout(show,2500);
  }else if(_updOn){
    _updT=setTimeout(()=>{
      _updOn=false;el.classList.toggle('done',_hubUp);
      _updT=setTimeout(()=>el.classList.remove('on'),_hubUp?550:0);
    },Math.max(0,700-(Date.now()-_updSince)));
  }else el.classList.remove('on','done');
}
// ── Пачка из журнала — сохраняем один раз в конце, а не после каждого сообщения ──
let _hubHold=0,_hubHoldDirty=false;
const _hubSave0=saveAll;
saveAll=function(){if(_hubHold){_hubHoldDirty=true;return;}return _hubSave0.apply(this,arguments);};
async function _hubBatch(fn){
  _hubHold++;
  try{return await fn();}
  finally{if(!--_hubHold&&_hubHoldDirty){_hubHoldDirty=false;_hubSave0();}}
}
let _hubLastRx=0,_hubBlocked=false,_hubStarted='';
// Вызывается после входа или восстановления проверенной сессии, в том числе
// если библиотека групп ещё загружается. Одного имени в хранилище недостаточно.
function _hubStart(){
  if(!myUsername)return;
  _hubStarted=myUsername;
  if(_hubUser!==myUsername||!_hubTimer&&!_hubBlocked)_hubConnect();
}
function _hubReset(ws){
  clearTimeout(_hubAckTimer);_hubAckTimer=0;
  clearInterval(_hubPing);clearTimeout(_hubTimer);_hubTimer=null;
  _hubUp=false;_hubAwaitVault=false;_hubWs=null;
  if(ws){
    for(const k of ['opening','ml_sync','vault_sync','heartbeat'])_hubClear(ws,k);
    ws.onmessage=ws.onclose=ws.onerror=ws.onopen=null;
    try{ws.close();}catch(e){}
  }
}
function _hubLost(ws,code){
  if(_hubWs!==ws)return;
  _hubReset(ws);_updShow(false);
  if(!myUsername||_hubUser!==myUsername)return;
  if(!_fbMode&&typeof setNet==='function')setNet(false,'Нет соединения');
  _hubBlocked=code===1008||code===4401;
  if(_hubBlocked&&typeof updateReconBanner==='function')updateReconBanner();
  if((_hubBlocked||_hubRetry===3)&&typeof _apiCheckSession==='function')_apiCheckSession().catch(()=>{});
  if(_hubBlocked)return;
  const wait=Math.min(30000,1000*2**Math.min(_hubRetry++,5));
  if(_hubRetry===1&&typeof updateReconBanner==='function')updateReconBanner();
  _hubTimer=setTimeout(()=>{_hubTimer=null;_hubConnect();},wait);
  if(_hubRetry>=2)window._foCheck?.();
}
function _hubUrl(base,token,bg=false){
  const ls=typeof myPrivacy!=='undefined'&&myPrivacy.lastSeen==='nobody'?'0':'1';
  return base+'?token='+encodeURIComponent(token)+'&dev='+encodeURIComponent(_myDeviceId||'')+'&ls='+ls+(bg?'&bg=1':'');
}
function _hubConnect(){
  if(!myUsername||typeof _apiToken!=='function'||!_apiToken())return;
  if(_hubWs&&_hubWs.readyState<=1&&_hubUser===myUsername)return;
  const changed=_hubUser!==myUsername;
  _hubReset(_hubWs);
  if(changed||!_hubPoints){
    _hubRetry=0;_hubPresInit=false;_hubRestore();
    _hubPoints={ml_sync:_hubSince(_hubMlKey()),vault_sync:_hubSince(_hubVaultKey())};
  }
  _hubBlocked=false;_hubUser=myUsername;_updShow(true);
  let ws;
  try{ws=new WebSocket(_hubUrl(_wsUrl(),_apiToken()));}
  catch(e){_hubLost(null);return;}
  _hubWs=ws;ws.reads={};ws.work={};ws.latest=new Map();ws.keysInFlight=new Map();
  if(typeof _e2eInit==='function')_e2eInit();
  _hubWatch(ws,'opening',14000);
  ws.onopen=()=>{
    if(_hubWs!==ws||_hubUser!==myUsername)return;
    _hubClear(ws,'opening');
    // Открытый транспорт ещё не подтверждает работоспособность журнала.
    _hubAwaitVault=typeof _e2eOn!=='undefined'&&_e2eOn&&_e2eUser===myUsername;
    _hubRead(ws,_hubAwaitVault?'vault_sync':'ml_sync');
  };
  ws.onmessage=e=>{
    if(_hubWs!==ws||_hubUser!==myUsername)return;
    let m;try{m=JSON.parse(e.data);}catch(x){return;}
    _hubReceive(ws,m);
  };
  ws.onclose=e=>_hubLost(ws,e.code);
  ws.onerror=()=>{}; // браузер следом пришлёт close, на зависание есть тайм-аут
}
function _hubReceive(ws,m){
  if(_hubWs!==ws||_hubUser!==myUsername||!m||typeof m.t!=='string')return;
  if(m.t==='reauth'){_hubLost(ws);return;}
  if(m.t==='ml_batch'||m.t==='vault_batch'){
    if(!Array.isArray(m.items))return;
    _hubClear(ws,m.t==='ml_batch'?'ml_sync':'vault_sync');
  }
  _hubLastRx=Date.now();
  if(m.t==='pong'||m.t==='pres'||m.t==='ml_batch')_hubClear(ws,'heartbeat');
  if(m.t==='ml_batch'&&!_hubUp){
    _hubUp=true;_hubRetry=0;ws.checkedAt=Date.now();
    // Инициализация могла завершиться после onopen, но до ml_batch.
    if(!ws.vaultStarted&&typeof _e2eOn!=='undefined'&&_e2eOn&&_e2eUser===myUsername)_hubRead(ws,'vault_sync');
    ws.replaying=new Set(_hubPending.keys());
    if(!_fbMode&&typeof setNet==='function')setNet(true,'@'+myUsername);
    if(typeof updateReconBanner==='function')updateReconBanner();
    _hubPing=setInterval(_hubPulse,SRV_KIND==='yc'?60000:25000);
    _hubPollPresence().catch(()=>{});
    if(typeof _e2eConnected==='function')_e2eConnected();
    setTimeout(()=>{
      if(_hubWs!==ws||_hubUser!==myUsername)return;
      if(typeof _obDrain==='function')_obDrain().catch(()=>{});
      if(typeof _sendRead==='function'&&activeChat)_sendRead(activeChat,true);
    },1000);
  }
  // Порядок внутри журнала важен, но загрузка медиа не должна блокировать
  // приём ключей, звонков, подтверждений или heartbeat.
  const queue=m.t==='ml_batch'?'ml':m.t==='vault'||m.t==='vault_batch'?'vault':'';
  const run=async()=>{
    if(ws!==_hubWs||_hubUser!==myUsername)return;
    try{await _hubDispatch(m,ws);}
    catch(e){if((queue||m.t==='ml')&&_hubWs===ws)_hubLost(ws);}
  };
  if(queue)ws.work[queue]=ws.work[queue]?ws.work[queue].then(run):run();
  else run();
}
function _hubProbe(){
  const ws=_hubWs;
  if(!_hubUp||!ws||ws.readyState!==1||ws.heartbeat)return;
  if(_hubSend({t:'ping'}))_hubWatch(ws,'heartbeat',8500);
}
function _hubPulse(){
  if(!_hubUp)return;
  if(document.hidden&&SRV_KIND==='yc'){
    if(Date.now()-_hubLastRx>455000)_hubProbe();
    return;
  }
  // Сокет может отвечать на ping, но пропустить отдельную рассылку.
  if(!document.hidden&&Date.now()-_hubWs.checkedAt>=180000){
    _hubResume(true);
    return;
  }
  // Обычный запрос статуса заодно проверяет соединение, без второго вызова функции.
  if(!document.hidden&&SRV_KIND==='yc'){
    _hubPollPresence().then(sent=>{
      if(!sent&&Date.now()-_hubLastRx>45000)_hubProbe();
    }).catch(_hubProbe);
  }else{
    _hubProbe();
    if(!document.hidden)_hubPollPresence().catch(()=>{});
  }
}
// Точечное обновление может обогнать страницу со старой версией.
function _hubAccept(ws,kind,it){
  if(!it.key||!it.upd)return true;
  const key=kind+it.key,prev=ws.latest.get(key);
  if(prev>it.upd)return false;
  if(ws.latest.size>=1500)ws.latest.delete(ws.latest.keys().next().value);
  ws.latest.set(key,it.upd);
  return true;
}
// Только версии одной записи ждут друг друга. Загрузка крупного
// вложения не задерживает новое сообщение в соседнем чате.
function _hubRecord(ws,it,batch){
  const prior=ws.keysInFlight.get(it.key);
  const apply=()=>_hubApplyRecord(ws,it,batch);
  const task=(prior?prior.then(apply):apply()).finally(()=>{
    if(ws.keysInFlight.get(it.key)===task)ws.keysInFlight.delete(it.key);
  });
  ws.keysInFlight.set(it.key,task);
  return task;
}
async function _hubApplyRecord(ws,it,batch){
  if(ws!==_hubWs||_hubUser!==myUsername)return;
  const {key,rec}=it;
  if(!rec||!_hubAccept(ws,'m',it))return;
  if(rec.out&&(rec.del||rec.gone||rec.edited||rec.ev))_hubForget(key);
  if(rec.del||rec.gone){await _mlOnChange(key,rec);return;}
  await _mlOnAdd(key,rec);
  if((batch||it.chg)&&ws===_hubWs&&_hubUser===myUsername)await _mlOnChange(key,rec);
}

async function _hubDispatch(m,ws=_hubWs){
  switch(m.t){
    case 'data':_handleIncoming(m.from,m.payload);break;
    case 'pres':for(const [pid,p] of Object.entries(m.presence||{})){_hubPres[pid]=p;_presApply(pid);}break;
    case 'pong':break;
    case 'batch':await _hubBatch(async()=>{for(const i of m.items||[])_handleIncoming(i.from,i.payload);});break;
    case 'self':{
      const p=m.payload||{};
      if(p.type==='profile_sync'){if(typeof _psRemote==='function')_psRemote(p);}
      else if(p.type==='e2e_devices_changed'&&typeof _e2eDeviceNotice==='function')_e2eDeviceNotice();
      else if(p.type==='call_sync'){if(typeof _callSyncApply==='function')_callSyncApply(p.key,p);}
      else if(p.type==='dev_active'){if(typeof _onDevActive==='function')_onDevActive(p);}
      else if(p.type==='mm_sync'){if(typeof _mmLoad==='function'){_mmLoad(true).then(()=>{if(typeof _mxRefresh==='function')_mxRefresh();if(typeof _mmPaint==='function')_mmPaint();});}}
      break;}
    case 'ml':
      await _hubRecord(ws,m,false);break;
    case 'ml_batch':
      if(m.items.length)await _hubBatch(async()=>{
        for(const it of m.items){
          if(ws!==_hubWs||_hubUser!==myUsername)return;
          await _hubRecord(ws,it,true);
        }
      });
      if(ws!==_hubWs||_hubUser!==myUsername)return;
      if(_hubReadEnd(ws,'ml_sync',m.items,m.more||(!m.full&&m.items.length>=1000)))break;
      if(ws.replaying){const pending=ws.replaying;ws.replaying=null;_hubReplay(pending);}
      _updShow(false);
      break;
    case 'vault':if(_hubAccept(ws,'v',m))await _e2eOnVault([m]);break;
    case 'vault_batch':{
      const saved=await _e2eOnVault(m.items.filter(it=>_hubAccept(ws,'v',it)),true);
      if(ws!==_hubWs||_hubUser!==myUsername)return;
      if(_hubReadEnd(ws,'vault_sync',m.items,m.more,saved!==false))break;
      if(_hubAwaitVault){_hubAwaitVault=false;_hubRead(ws,'ml_sync');}
      break;}
    case 'ml_ack':{
      const target=_hubPending.get(m.key)?.packet.chat;
      _hubForget(m.key);
      for(const hist of target?[chatHist[target]]:Object.values(chatHist)){
        const msg=(hist||[]).find(x=>x&&(x._mk===m.key||(_mlKey(x.ts,x.id)===m.key)));
        if(msg){msg._mk=m.key;if(msg.status==='sent'||msg.status==='wait'||!msg.status){msg.status='delivered';_updateMsgStatus(msg.id,'delivered');saveAll();}break;}
      }
      break;}
  }
}

// ── «В сети» / «был(а)»: наш сервер + старые версии через Firebase ──
let _hubPresTick=0,_hubPresInit=false;
async function _hubPollPresence(){
  if(!myUsername||!_apiToken())return;
  if(SRV_KIND==='yc'){
    // у Яндекса статусы — через сокет (бесплатно), а не HTTP-запросами.
    // Экономия базы: раз в минуту — только открытый чат, весь список — раз в 5 минут
    _hubPresTick=(_hubPresTick+1)%5;
    const all=_hubPresTick===1||!_hubPresInit;_hubPresInit=true;
    const ids=(all?Object.keys(peerNames):[activeChat]).filter(p=>p&&/^[a-z0-9_]{3,20}$/.test(p)&&!p.startsWith('g_'));
    if(!ids.length)return;
    const ws=_hubWs;
    for(let i=0;i<ids.length;i+=200)if(!_hubSend({t:'pres_q',u:ids.slice(i,i+200)}))return false;
    if(ws&&ws===_hubWs)_hubWatch(ws,'heartbeat',12000);
    return true;
  }
  const ids=Object.keys(peerNames).filter(p=>p&&p!=='ai'&&p!=='saved'&&!p.startsWith('g_')&&!(typeof _isChannelId==='function'&&_isChannelId(p))&&/^[a-z0-9_]{3,20}$/.test(p));
  for(let i=0;i<ids.length;i+=100){
    try{
      const d=await api('/presence?u='+ids.slice(i,i+100).join(','));
      for(const [pid,p] of Object.entries(d.presence||{})){_hubPres[pid]=p;_presApply(pid);}
    }catch(e){}
  }
}
// Пауза приложения и смена сети. Не открываем параллельный сокет и не
// сокращаем экспоненциальную задержку повторов фоновым интервалом.
function _hubResume(force){
  if(document.hidden||_hubBlocked||!myUsername)return;
  if(_hubStarted!==myUsername&&_hubUser!==myUsername&&!_fbMode)return;
  if(!_hubWs||_hubUser!==myUsername||_hubWs.readyState>1){_hubConnect();return;}
  if(!_hubUp)return;
  if(force||Date.now()-_hubLastRx>45000){
    const ws=_hubWs;
    ws.checkedAt=Date.now();
    if(!ws.reads.ml_sync&&!_hubAwaitVault)_hubRead(ws,'ml_sync');
    if(_hubWs===ws&&!ws.reads.vault_sync&&typeof _e2eOn!=='undefined'&&_e2eOn&&_e2eUser===myUsername)_hubRead(ws,'vault_sync');
  }
}
document.addEventListener('visibilitychange',()=>_hubResume(true));
window.addEventListener('pageshow',e=>{if(e?.persisted)_hubResume(true);});
window.addEventListener('online',()=>_hubResume(true));
try{navigator.connection?.addEventListener('change',()=>_hubResume(true));}catch(e){}
setInterval(()=>{
  if(!myUsername){if(_hubWs||_hubTimer)_hubReset(_hubWs);_hubUser=null;_hubBlocked=false;_hubStarted='';return;}
  if((_fbMode||_hubStarted===myUsername)&&(_hubUser!==myUsername||(!_hubWs&&!_hubTimer&&!_hubBlocked)))_hubConnect();
},3000);
