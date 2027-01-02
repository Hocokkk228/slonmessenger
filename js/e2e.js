// ════════════════════════════════════════
// ── СКВОЗНОЕ ШИФРОВАНИЕ ЛИЧНЫХ ЧАТОВ (протокол Signal) + СИНК ИСТОРИИ ──
// • У каждого устройства свои ключи (e2e-core.js). Сервер знает только публичные.
// • Сообщение шифруется отдельно для КАЖДОГО устройства собеседника и для
//   других МОИХ устройств (так их видят все мои устройства).
// • Синк истории: расшифрованное сообщение кладётся в «сейф» (vault) на сервере,
//   зашифрованный ключом бэкапа. Ключ бэкапа запечатан паролем — новое
//   устройство после входа по паролю открывает всю историю. Сервер не может.
// • Файлы шифруются своим ключом до загрузки; ключ едет внутри сообщения.
// • Пока нет доступного устройства собеседника, личное сообщение ждёт в очереди.
// ════════════════════════════════════════
let _e2eOn=false;                  // регистрация подтверждена, бэкап может загрузиться позже
let _e2eMe=null;                   // {deviceId, identity, spk, oldSpks, opks, nextOpk}
let _e2eVk=null;                   // ключ бэкапа истории (base64)
let _e2eUser=null,_e2eIniting=false;
const _e2eDevCache={};             // user -> {ts, list:[{d,ik}]}
const _e2eWaiting={};              // ключ журнала -> запись, которую пока нечем расшифровать
let _e2eChain=Promise.resolve();   // все операции с сессиями — строго по очереди (храповик не терпит гонок)
// Две вкладки с одним состоянием храповика = повтор ключей сообщений. Поэтому замок общий для всех
// вкладок (Web Locks), а ключи устройства перечитываются из IDB под замком (другая вкладка могла
// потратить одноразовый предключ или сменить подписанный).
const _e2eQ=fn=>{
  const owner=myUsername;
  const run=async()=>{
    const go=async()=>{if(owner!==myUsername)throw Error('Смена аккаунта');if(_e2eMe&&_e2eUser===myUsername){const f=await _e2eLoad();if(f&&f.deviceId===_e2eMe.deviceId)_e2eMe=f;}return fn();};
    return navigator.locks?navigator.locks.request('slon-e2e:'+owner,go):go();
  };
  const p=_e2eChain.then(run,run);_e2eChain=p.catch(()=>{});return p;
};
const _e2eK=k=>'e2e:'+myUsername+':'+k;
const _e2eAddr=(u,d)=>u+':'+d;
const _e2eEnc=o=>E2E.te.encode(JSON.stringify(o));
const _e2eDec=b=>JSON.parse(E2E.td.decode(b));

// ── Ключи устройства ──
async function _e2eLoad(){return await _idb.get(_e2eK('ident'),true);}
async function _e2eSave(){if(_e2eMe)await _idb.put(_e2eK('ident'),_e2eMe);}
// Новое устройство сообщает своим другим окнам лишь об изменении списка.
// Сам список и закреплённые ключи проверяются обычным путём через справочник.
let _e2eDeviceDirty=false;
function _e2eDeviceNotice(){
  if(!myUsername||_e2eUser!==myUsername)return;
  delete _e2eDevCache[myUsername];
  if(_e2eOn&&!_e2eVk)_e2eAskVkFromDevices();
}
function _e2eAnnounce(){
  if(_e2eDeviceDirty&&_e2eUser===myUsername&&typeof _hubUp!=='undefined'&&_hubUp&&
     _hubSend({t:'self',payload:{type:'e2e_devices_changed'}}))_e2eDeviceDirty=false;
}
async function _e2eRegister(){
  const owner=myUsername;
  const opks=Object.entries(_e2eMe.opks).map(([id,k])=>({id:+id,pub:k.pub,priv:k.priv}));
  const b=E2E.bundleOf(_e2eMe.identity,_e2eMe.spk,opks);
  await api('/e2e/register',{deviceId:_e2eMe.deviceId,ik:b.ik,ikd:b.ikd,spk:b.spk,opks:b.opks});
  if(owner===myUsername&&owner===_e2eUser){
    delete _e2eDevCache[owner];_e2eDeviceDirty=true;_e2eAnnounce();
  }
}
// Самопочинка (то, что раньше давал только перезаход): в справочнике сервера этого устройства нет
// или там чужой ключ личности — собеседники шифруют «мимо», и сообщения сюда не читаются.
// Сверяем при каждом запуске и перерегистрируемся.
async function _e2eVerifyReg(){
  const d=await api('/e2e/devices?u='+encodeURIComponent(myUsername));
  const mine=d.devices?.[myUsername];
  if(!Array.isArray(mine)||!_e2eMe||_e2eUser!==myUsername)throw Error('Справочник устройств недоступен');
  const x=mine.find(v=>+v.d===+_e2eMe.deviceId);
  const ik=E2E.bundleOf(_e2eMe.identity,_e2eMe.spk,[]).ik;
  if(x&&x.ik===ik)return;
  console.warn('[e2e] устройство не в справочнике или ключ другой — перерегистрация');
  await _e2eRegister();
  delete _e2eDevCache[myUsername];
  // сообщения, которые не расшифровались, — просим отправителей перешифровать
  for(const [k,rec] of Object.entries(_e2eWaiting)){delete _e2eAsked[k];_e2eAskResend(k,rec);}
}
const _e2eTopUp=()=>_e2eQ(_e2eTopUp0);          // меняет ключи устройства — только под общим замком
async function _e2eTopUp0(){
  const c=await api('/e2e/count?d='+_e2eMe.deviceId);
  if(!c.registered){await _e2eRegister();return;}
  if(c.count>=20)return;
  const fresh=await E2E.newPreKeys(_e2eMe.nextOpk,50);
  _e2eMe.nextOpk+=50;
  for(const k of fresh)_e2eMe.opks[k.id]={pub:k.pub,priv:k.priv};
  await _e2eSave();
  await api('/e2e/prekeys',{deviceId:_e2eMe.deviceId,opks:fresh.map(k=>({id:k.id,pub:E2E.b64(k.pub)}))});
}
// Подписанный предключ меняем раз в неделю (старый держим месяц — для запоздалых первых сообщений)
const _e2eRotateSpk=()=>_e2eQ(_e2eRotateSpk0);
async function _e2eRotateSpk0(){
  if(_e2eMe.spk.v===2&&Date.now()-(_e2eMe.spk.ts||0)<7*864e5)return;
  const spk=await E2E.newSignedPreKey(_e2eMe.identity,_e2eMe.spk.id+1);
  _e2eMe.oldSpks=[_e2eMe.spk,...(_e2eMe.oldSpks||[])].filter(k=>Date.now()-(k.ts||0)<35*864e5).slice(0,5);
  _e2eMe.spk=spk;await _e2eSave();
  await api('/e2e/prekeys',{deviceId:_e2eMe.deviceId,spk:{id:spk.id,pub:E2E.b64(spk.pub),sig:E2E.b64(spk.sig)}});
}
let _e2eChecked=0,_e2eAttempt=0,_e2eLastInit=0,_e2eVaultFull=false;
function _e2eClearRuntime(){
  _e2eOn=false;_e2eMe=null;_e2eVk=null;_e2ePins=null;_e2eChecked=0;
  _e2eLastInit=0;_e2eVaultFull=false;_e2eDeviceDirty=false;_e2eRepairing=false;
  clearTimeout(_e2eRetryTimer);_e2eRetryTimer=0;_e2eDelay=4000;
  for(const cache of [_e2eDevCache,_e2eWaiting,_e2eWaitRec,_e2eAsked,_e2eResent,_e2eKeyAlert,_nkOk])
    for(const k of Object.keys(cache))delete cache[k];
}
function _e2eInit(){
  if(!myUsername||typeof _apiToken!=='function'||!_apiToken()||typeof E2E==='undefined')return Promise.resolve(false);
  if(_e2eUser===myUsername&&_e2eOn)return Promise.resolve(true);
  if(_e2eIniting&&_e2eUser===myUsername)return _e2eIniting;
  const u=myUsername,attempt=++_e2eAttempt;
  if(_e2eUser!==u)_e2eClearRuntime();
  _e2eUser=u;_e2eLastInit=Date.now();
  const current=()=>u===myUsername&&u===_e2eUser&&attempt===_e2eAttempt;
  _e2eIniting=(async()=>{
    // Первую генерацию тоже сериализуем между вкладками. Пока запись не
    // сохранена, не объявляем временную личность устройством на сервере.
    const created=await _e2eQ(async()=>{
      if(!current())return;
      let me=await _e2eLoad();
      const fresh=!me;
      if(fresh){
        const identity=await E2E.newIdentity();
        const spk=await E2E.newSignedPreKey(identity,1);
        const opks={};for(const k of await E2E.newPreKeys(1,60))opks[k.id]={pub:k.pub,priv:k.priv};
        me={deviceId:1+Math.floor(Math.random()*2147483000),identity,spk,oldSpks:[],opks,nextOpk:61};
        if(!current())return;
        if(!await _idb.put(_e2eK('ident'),me))throw Error('Не удалось сохранить данные устройства');
      }
      if(!current())return;
      _e2eMe=me;
      if(fresh)await _e2eRegister();else await _e2eVerifyReg();
      if(current())_e2eChecked=Date.now();
      return fresh;
    });
    if(!current())return false;
    const vk=await _idb.get(_e2eK('vk'));
    if(!current())return false;
    _e2eVk=vk||_e2eVk;_e2eOn=true;
    _e2eNotifyReady();
    _e2eNotifSync();
    if(!created){
      _e2eTopUp().catch(()=>{});
      _e2eRotateSpk().catch(()=>{});
    }
    if(typeof _hubUp!=='undefined'&&_hubUp&&!_hubAwaitingHistory()){
      _hubSend({t:'vault_sync',since:_hubSince(_hubVaultKey())});
    }
    return true;
  })().catch(()=>false).finally(()=>{if(attempt===_e2eAttempt)_e2eIniting=false;});
  return _e2eIniting;
}
function _hubAwaitingHistory(){
  return typeof _hubAwaitVault!=='undefined'&&_hubAwaitVault;
}
function _e2eNotifyReady(){
  const u=myUsername;
  _e2eAnnounce();
  if(!_e2eVk)_e2eAskVkFromDevices();
  setTimeout(()=>{
    if(_e2eOn&&u===myUsername&&_e2eUser===u){
      _e2eRepairPlaceholders();
      _e2eOutboxFlush().catch(()=>{});
    }
  },500);
}
// При первом подтверждённом ответе журнала повторяем пропущенные запросы.
// Простой переход сети не заменяет локальные ключи устройства.
function _e2eConnected(){
  _e2eDelay=4000;
  if(!_e2eOn||_e2eUser!==myUsername){_e2eInit();return;}
  for(const k of Object.keys(_e2eDevCache))delete _e2eDevCache[k];
  if(Date.now()-_e2eChecked>60000){
    const attempt=_e2eAttempt;
    _e2eQ(_e2eVerifyReg).then(()=>{if(attempt===_e2eAttempt)_e2eChecked=Date.now();})
      .catch(()=>{if(attempt===_e2eAttempt)_e2eOn=false;});
  }
  _e2eNotifyReady();
}

async function _e2eWrapWith(password){
  const pk=await E2E.passwordKey(password,myUsername);
  return E2E.b64(await E2E.sealBytes(pk,E2E.unb64(_e2eVk),'vk:'+myUsername));
}
async function _e2eUnwrap(password,wrapped){
  const pk=await E2E.passwordKey(password,myUsername);
  return E2E.b64(await E2E.openBytes(pk,E2E.unb64(wrapped),'vk:'+myUsername));
}
// Вход / регистрация / новый пароль после сброса: пароль известен — открываем или создаём ключ
async function _e2eOnPassword(password){
  try{
    if(!_e2eVk&&myUsername)_e2eVk=(await _idb.get(_e2eK('vk')))||null;   // свой ключ уже есть — не теряем
    const d=await api('/e2e/vaultkey');
    if(d.wrapped){_e2eVk=await _e2eUnwrap(password,d.wrapped);}
    else if(_e2eVk){await api('/e2e/vaultkey',{wrapped:await _e2eWrapWith(password)});}
    else{
      _e2eVk=await E2E.randomKey();
      const r=await api('/e2e/vaultkey',{wrapped:await _e2eWrapWith(password)});
      if(r.wrapped&&r.wrapped!==(await _e2eWrapWith(password)))_e2eVk=await _e2eUnwrap(password,r.wrapped); // другое устройство успело первым
    }
    await _idb.put(_e2eK('vk'),_e2eVk);
    if(_e2eOn&&_e2eUser===myUsername)_e2eRepairPlaceholders();else await _e2eInit();
  }catch(e){console.warn('[e2e] vault key:',e);}
}
// ── Ключ бэкапа между своими устройствами (вместо просьбы ввести пароль) ──
// Новое устройство без пароля просит ключ; любое моё устройство с ключом присылает
// его, зашифровав протоколом Signal ТОЛЬКО для этого устройства. Сервер ключ не видит.
function _e2eAskVkFromDevices(){
  if(!_e2eMe||typeof _hubSend!=='function')return;
  _hubSend({t:'send',to:myUsername,payload:{type:'e2e_vk_req',d:_e2eMe.deviceId}});
}
async function _e2eSelfSignal(p){
  if(!_e2eMe||_e2eUser!==myUsername)return;
  const owner=myUsername,device=_e2eMe.deviceId;
  const current=()=>owner===myUsername&&owner===_e2eUser&&device===_e2eMe?.deviceId;
  if(p.type==='e2e_vk_req'&&_e2eVk&&p.d&&p.d!==_e2eMe.deviceId){
    await _e2eQ(async()=>{
      if(!_e2eDevCache[myUsername]?.list.some(x=>+x.d===+p.d))delete _e2eDevCache[myUsername];
      const devs=(await _e2eDevices([myUsername]))[myUsername];
      const dv=devs.find(x=>+x.d===+p.d);if(!dv)return;
      const msg=await _e2eEncryptTo(myUsername,dv.d,dv.ik,_e2eEnc({vk:_e2eVk}));
      if(current())_hubSend({t:'send',to:myUsername,payload:{type:'e2e_vk',to:p.d,from:_e2eMe.deviceId,msg}});
    }).catch(e=>console.warn('[e2e] vk send',e));
  }else if(p.type==='e2e_need'&&p.d&&p.d!==_e2eMe.deviceId&&p.key){
    // другое моё устройство не открыло сообщение — если у меня оно открыто, отдаю ему (только ему)
    await _e2eQ(async()=>{
      let ev=0;for(const h of Object.values(chatHist))for(const m of h||[])if(m&&m._mk===p.key){ev=m._ev||0;}
      const payload=await _idb.get(_e2eK('p:'+p.key+':'+ev));if(!payload)return;
      delete _e2eDevCache[myUsername];
      const dv=((await _e2eDevices([myUsername]))[myUsername]||[]).find(x=>+x.d===+p.d);if(!dv)return;
      await _e2eSetSessions(_e2eAddr(myUsername,dv.d),[]);      // заново через X3DH — сбитая сессия не мешает
      const msg=await _e2eEncryptTo(myUsername,dv.d,dv.ik,_e2eEnc({key:p.key,ev,p:payload}));
      if(current())_hubSend({t:'send',to:myUsername,payload:{type:'e2e_give',to:p.d,from:_e2eMe.deviceId,msg}});
    }).catch(e=>console.warn('[e2e] give',e));
  }else if(p.type==='e2e_give'&&p.to===_e2eMe.deviceId){
    try{
      const plain=await _e2eQ(()=>_e2eDecryptFrom({u:myUsername,d:p.from},p.msg));
      if(!current())return;
      const g=_e2eDec(plain);if(!g||!g.key||!g.p)return;
      await _idb.put(_e2eK('p:'+g.key+':'+(g.ev||0)),g.p);
      if(!current())return;
      if(_e2eWaiting[g.key])_e2eRetry(g.key);
      else{                                                     // заглушка уже в истории — пересобираем
        for(const [chat,h] of Object.entries(chatHist)){const m=(h||[]).find(x=>x&&x._mk===g.key&&x._e2eWait);
          if(m){const rec=_e2eWaitRec[g.key];if(rec){_e2eWaiting[g.key]=rec;_e2eRetry(g.key);}break;}}
      }
    }catch(e){console.warn('[e2e] give recv',e);}
  }else if(p.type==='e2e_vk'&&!_e2eVk&&p.to===_e2eMe.deviceId){
    try{
      const plain=await _e2eQ(()=>_e2eDecryptFrom({u:myUsername,d:p.from},p.msg));
      if(!current())return;
      const vk=_e2eDec(plain).vk;if(!vk)return;
      _e2eVk=vk;await _idb.put(_e2eK('vk'),vk);
      if(!current())return;
      // история: забираем сейф заново и перепроверяем «зашифрованные» сообщения
      try{localStorage.removeItem(_hubVaultKey());}catch(e){}
      if(typeof _hubUp!=='undefined'&&_hubUp)_hubSend({t:'vault_sync',since:0});
      for(const k of Object.keys(_e2eWaiting))_e2eRetry(k);
    }catch(e){console.warn('[e2e] vk recv',e);}
  }
}

// Смена пароля: тот же ключ бэкапа, запечатанный новым паролем
async function _e2eOnPasswordChange(newPassword){
  try{if(_e2eVk)await api('/e2e/vaultkey',{wrapped:await _e2eWrapWith(newPassword),replace:true});}catch(e){}
}
// ── Устройства собеседника и мои ──
// ── Ключ уведомлений (приложение Android) ──
// Отдельная пара X25519 устройства: собеседник шифрует под неё короткий текст для шторки.
// Приватная половина отдаётся фоновой части приложения (Java) — она показывает текст,
// даже когда приложение закрыто. Сервер и Google видят только шифр.
// Публичная половина подписана identity-ключом устройства — подменить её сервер не может.
const _NK_INFO=new TextEncoder().encode('SLON_Notif_v1');
async function _e2eNotifSync(){
  if(typeof IS_NATIVE==='undefined'||!IS_NATIVE||!_e2eMe||typeof _NP==='undefined'||!_NP.SlonSystem?.setNotifKey)return;
  try{
    const S=crypto.subtle;
    if(!_e2eMe.nk){
      const k=await S.generateKey({name:'X25519'},true,['deriveBits']);
      const pub=new Uint8Array(await S.exportKey('raw',k.publicKey));
      const sk=await S.importKey('jwk',_e2eMe.identity.sign.priv,{name:'Ed25519'},false,['sign']);
      const sig=new Uint8Array(await S.sign({name:'Ed25519'},sk,pub));
      _e2eMe.nk={pub:E2E.b64(pub),sig:E2E.b64(sig),priv:(await S.exportKey('jwk',k.privateKey)).d};
      await _e2eSave();
    }
    const flag=_e2eK('nkreg:'+SRV_KIND);
    if(localStorage.getItem(flag)!==_e2eMe.nk.pub){
      await api('/e2e/nk',{deviceId:_e2eMe.deviceId,nk:_e2eMe.nk.pub,sig:_e2eMe.nk.sig});
      localStorage.setItem(flag,_e2eMe.nk.pub);
    }
    await _NP.SlonSystem.setNotifKey({addr:_e2eAddr(myUsername,_e2eMe.deviceId),priv:_e2eMe.nk.priv});
  }catch(e){console.warn('[e2e] nk',e);}
}
const _nkOk={};                    // проверенные подписи ключей уведомлений
async function _e2eSealNotif(x,text){
  if(!x.nk||!x.nks)return null;
  const S=crypto.subtle,u=E2E.unb64,id=x.ik+x.nk;
  if(_nkOk[id]===undefined){
    try{const vk=await S.importKey('raw',u(x.ik),{name:'Ed25519'},false,['verify']);
      _nkOk[id]=await S.verify({name:'Ed25519'},vk,u(x.nks),u(x.nk));}catch(e){_nkOk[id]=false;}
  }
  if(!_nkOk[id])return null;
  const eph=await S.generateKey({name:'X25519'},true,['deriveBits']);
  const pub=await S.importKey('raw',u(x.nk),{name:'X25519'},false,[]);
  const shared=new Uint8Array(await S.deriveBits({name:'X25519',public:pub},eph.privateKey,256));
  const hk=await S.importKey('raw',shared,'HKDF',false,['deriveBits']);
  const key=await S.importKey('raw',await S.deriveBits({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:_NK_INFO},hk,256),'AES-GCM',false,['encrypt']);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await S.encrypt({name:'AES-GCM',iv},key,E2E.te.encode(String(text).slice(0,150))));
  const ep=new Uint8Array(await S.exportKey('raw',eph.publicKey));
  const out=new Uint8Array(32+12+ct.length);out.set(ep);out.set(iv,32);out.set(ct,44);
  return E2E.b64(out);
}
function _e2ePreviewOf(p){
  const k=p.k||'text';
  if(k==='text')return p.text||'';
  return {photo:'Фото',voice:'Голосовое сообщение',slon:'Слонкружок',file:''+(p.name||'Файл')}[k]||'Новое сообщение';
}

// ── Закреплённые ключи (как в Signal) ──
// pins[user][device]={ik,v2}: ключ устройства с тем же номером смениться не может (переустановка даёт
// новый номер) — если сервер вдруг отдал другой ключ, это подмена, шифровать не будем.
// «must»: у собеседника было шифрование — значит, открытым текстом ему больше не пишем никогда
// (иначе сервер «потеряет» его ключи и получит переписку в открытую).
let _e2ePins=null;
async function _e2ePinsLoad(){if(!_e2ePins)_e2ePins=(await _idb.get(_e2eK('pins')))||{};return _e2ePins;}
async function _e2ePinsSave(){await _idb.put(_e2eK('pins'),_e2ePins);}
function _e2eMust(u){try{return !!u&&localStorage.getItem(_e2eK('must:'+u))==='1';}catch(e){return false;}}
function _e2eSetMust(u){try{if(u&&!_e2eMust(u))localStorage.setItem(_e2eK('must:'+u),'1');}catch(e){}}
const _e2eKeyAlert={};             // user -> true: сервер отдал другой ключ для известного устройства
async function _e2ePinCheck(u,list){
  const pins=await _e2ePinsLoad(),p=pins[u]||(pins[u]={});let ch=false;
  const ok=[];
  for(const x of list){
    const was=p[x.d];
    if(was&&was.ik!==x.ik){console.warn('[e2e] ключ устройства',u,x.d,'изменился — не доверяем');_e2eKeyAlert[u]=true;continue;}
    if(!was){p[x.d]={ik:x.ik,ts:Date.now()};ch=true;}
    ok.push(x);
  }
  if(ch)await _e2ePinsSave();
  if(list.length)_e2eSetMust(u);
  return ok;
}
async function _e2eDevices(users){
  const need=users.filter(u=>!_e2eDevCache[u]?.list.length||Date.now()-_e2eDevCache[u].ts>60000);
  if(need.length){
    const d=await api('/e2e/devices?u='+need.map(encodeURIComponent).join(','),undefined,{retry:false});
    for(const u of need){
      if(!Array.isArray(d.devices?.[u]))throw Error('Справочник устройств недоступен');
      _e2eDevCache[u]={ts:Date.now(),list:await _e2ePinCheck(u,d.devices[u])};
    }
  }
  const out={};for(const u of users)out[u]=_e2eDevCache[u].list;
  return out;
}
async function _e2eSessions(addr){return (await _idb.get(_e2eK('s:'+addr)))||[];}
async function _e2eSetSessions(addr,arr){
  if(!await _idb.put(_e2eK('s:'+addr),arr.slice(0,5)))throw Error('Не удалось сохранить сеанс на устройстве');
}

// Зашифровать для одного устройства (сессия есть — продолжаем храповик, нет — X3DH)
async function _e2eEncryptTo(u,d,ik,bytes){
  const addr=_e2eAddr(u,d);
  let arr=await _e2eSessions(addr);
  if(arr.length&&arr[0].remoteIk!==ik)arr=[];      // устройство переустановили — новые ключи
  if(!arr.length){
    const b=await api('/e2e/bundle?u='+encodeURIComponent(u)+'&d='+d);
    if(b.bundle.ik!==ik)throw new Error('ключ устройства изменился');
    const pins=await _e2ePinsLoad(),pin=pins[u]&&pins[u][d];
    const st=await E2E.initiate(_e2eMe.identity,b.bundle,{v2only:!!(pin&&pin.v2)});
    if(pin&&st.spkV===2&&!pin.v2){pin.v2=1;await _e2ePinsSave();}
    arr=[st];
  }
  const msg=await E2E.encrypt(arr[0],bytes);
  await _e2eSetSessions(addr,arr);
  return msg;
}
// Зашифровать сообщение: копии для устройств собеседника (recPeer) и моих других (recSelf)
async function _e2eSeal(chat,payload){
  return _e2eQ(async()=>{
    const users=chat==='saved'?[myUsername]:[chat,myUsername];
    const devs=await _e2eDevices(users);
    if(chat!=='saved'&&!devs[chat].length)return null;       // у собеседника старая версия
    const bytes=_e2eEnc(payload),from={u:myUsername,d:_e2eMe.deviceId};
    const peer={},self={},n={},prev=_e2ePreviewOf(payload);
    if(chat!=='saved')for(const x of devs[chat]){
      try{peer[_e2eAddr(chat,x.d)]=await _e2eEncryptTo(chat,x.d,x.ik,bytes);}catch(e){delete _e2eDevCache[chat];continue;}
      try{const s=await _e2eSealNotif(x,prev);if(s)n[_e2eAddr(chat,x.d)]=s;}catch(e){}
    }
    for(const x of devs[myUsername]){
      if(x.d===_e2eMe.deviceId)continue;
      try{self[_e2eAddr(myUsername,x.d)]=await _e2eEncryptTo(myUsername,x.d,x.ik,bytes);}catch(e){delete _e2eDevCache[myUsername];console.warn('[e2e] self',x.d,e);}
    }
    if(chat!=='saved'&&!Object.keys(peer).length)return null;
    return {self:{from,c:self},peer:{from,c:peer},n};
  });
}

// Расшифровать одну копию (сессия есть — пробуем по очереди; первое сообщение — X3DH)
async function _e2eDecryptFrom(from,msg){
  const addr=_e2eAddr(from.u,from.d);
  const arr=await _e2eSessions(addr);
  for(let i=0;i<arr.length;i++){
    try{
      const r=await E2E.decrypt(arr[i],msg);
      arr.splice(i,1);arr.unshift(r.st);await _e2eSetSessions(addr,arr);
      return r.plain;
    }catch(e){}
  }
  if(!msg.x)throw new Error('нет сессии');
  const x=msg.x;
  // отправитель (from) — это устройство из справочника, и его ключ личности совпадает с присланным
  delete _e2eDevCache[from.u];
  const dv=((await _e2eDevices([from.u]))[from.u]||[]).find(v=>+v.d===+from.d);
  if(!dv||dv.ik!==x.ik)throw new Error('ключ отправителя не совпадает со справочником');
  // повтор первого сообщения (без одноразового ключа его можно переиграть) — один ek = одна сессия
  const seen=_e2eMe.seenEk||(_e2eMe.seenEk={});
  if(seen[x.ek])throw new Error('повтор первого сообщения');
  const spk=[_e2eMe.spk,...(_e2eMe.oldSpks||[])].find(k=>k.id===x.spk);
  if(!spk)throw new Error('подписанный предключ устарел');
  const opk=x.opk!=null?_e2eMe.opks[x.opk]:null;
  if(x.opk!=null&&!opk)throw new Error('одноразовый предключ уже использован');
  const st=await E2E.respond(_e2eMe.identity,spk,opk,x);
  const r=await E2E.decrypt(st,msg);
  seen[x.ek]=Date.now();
  for(const [k,t] of Object.entries(seen))if(Date.now()-t>40*864e5)delete seen[k];   // дольше жизни предключа не нужно
  if(x.opk!=null){delete _e2eMe.opks[x.opk];_e2eTopUp().catch(()=>{});}
  await _e2eSave();
  arr.unshift(r.st);await _e2eSetSessions(addr,arr);
  return r.plain;
}

// ── Сейф истории: расшифрованное — на сервер под ключом бэкапа ──
async function _e2eVaultPut(key,ev,payload){
  if(!_e2eVk)return;
  const owner=myUsername;
  const blob=E2E.b64(await E2E.sealBytes(_e2eVk,_e2eEnc({ev,p:payload}),'vault:'+myUsername+':'+key));
  if(owner!==myUsername)return;
  await _idb.put(_e2eK('v:'+key),blob);
  if(owner===myUsername&&typeof _hubSend==='function')_hubSend({t:'vault_put',key,blob});
}
async function _e2eVaultGet(key){
  const blob=await _idb.get(_e2eK('v:'+key));
  if(!blob||!_e2eVk)return null;
  try{return _e2eDec(await E2E.openBytes(_e2eVk,E2E.unb64(blob),'vault:'+myUsername+':'+key));}catch(e){return null;}
}
// Пришли записи сейфа (при подключении и живьём с других устройств)
async function _e2eOnVault(items,batch=false){
  const u=myUsername,store=_hubVaultKey();
  let max=_hubSince(store);
  for(const it of items||[]){
    if(u!==myUsername)return false;
    const stored=await _idb.put(_e2eK('v:'+it.key),it.blob).catch(()=>false);
    if(u!==myUsername)return false;
    if(!stored){
      if(!_e2eVaultFull)toast('Не удалось сохранить историю. Проверь свободное место на устройстве');
      _e2eVaultFull=true;
      return false;
    }
    if(it.upd>max)max=it.upd;
    if(_e2eWaiting[it.key])_e2eRetry(it.key);
  }
  // Одиночная рассылка может обогнать ещё не полученные страницы сейфа.
  if(!batch)return !_e2eVaultFull;
  _e2eVaultFull=false;
  try{if(max>_hubSince(store))localStorage.setItem(store,String(max));}catch(e){return false;}
  return true;
}
// Незавершённая запись хранится локально в закрытом виде. После рестарта
// она может уже не входить в последнюю страницу истории на сервере.
let _e2eRepairing=false;
function _e2eDropWait(key,removed=false){
  if(removed||_e2eWaiting[key])_idb.del(_e2eK('wait:'+key)).catch(()=>{});
  delete _e2eWaiting[key];delete _e2eWaitRec[key];delete _e2eAsked[key];
}
async function _e2eRepairPlaceholders(){
  if(_e2eRepairing)return;
  _e2eRepairing=true;
  const owner=myUsername;
  try{
    let needHistory=false;
    for(const [chat,hist] of Object.entries(chatHist)){
      for(const m of hist||[]){
        if(!m||!(m._e2eWait||typeof m.text==='string'&&/^(🔒 )?Зашифрованное сообщение/u.test(m.text)))continue;
        const key=m._mk;
        if(!key){needHistory=true;continue;}
        if(_e2eWaiting[key])continue;
        const rec=await _idb.get(_e2eK('wait:'+key));
        if(owner!==myUsername)return;
        if(!chatHist[chat]?.includes(m))continue;
        if(rec?.e&&rec.chat===chat&&rec.id===m.id)_e2eWaiting[key]=rec;
        else needHistory=true;
      }
    }
    for(const k of Object.keys(_e2eWaiting))_e2eRetry(k);
    if(needHistory&&typeof _hubUp!=='undefined'&&_hubUp)_hubSend({t:'ml_sync',since:0});
  }finally{if(owner===myUsername)_e2eRepairing=false;}
}

// Сообщение было «недоступно» — ключ появился, перерисовываем
function _e2eRetry(key){
  const rec=_e2eWaiting[key];
  if(!rec||!chatHist[rec.chat])return;
  const msg=chatHist[rec.chat].find(m=>m.id===rec.id);
  if(msg&&!msg._e2eWait&&rec.ev>(msg._ev||0))return _mlOnChange(key,rec);
  return _mlOnAdd(key,rec).catch(()=>{});
}

// Открыть запись журнала → расшифрованное содержимое (или null)
// На всю пачку один запуск. Если хранилище недоступно, не добавляем
// по 15 секунд ожидания на каждое сообщение.
async function _e2eWaitReady(){
  if(_e2eMe&&_e2eUser===myUsername)return;
  if(_e2eIniting&&_e2eUser===myUsername)await _e2eIniting;
  else if(_e2eUser!==myUsername||Date.now()-_e2eLastInit>5000)await _e2eInit();
}
async function _e2eOpen(key,rec){
  const ev=rec.ev||0,owner=myUsername;
  await _e2eWaitReady();
  if(!owner||owner!==myUsername)return null;
  const cached=await _idb.get(_e2eK('p:'+key+':'+ev));
  if(owner!==myUsername)return null;
  if(cached){_e2eDropWait(key);return cached;}
  return _e2eQ(async()=>{
    const again=await _idb.get(_e2eK('p:'+key+':'+ev));
    if(owner!==myUsername)return null;
    if(again){_e2eDropWait(key);return again;}
    const my=_e2eMe&&rec.e?.c?.[_e2eAddr(myUsername,_e2eMe.deviceId)];
    let payload=null;
    if(my){
      try{payload=_e2eDec(await _e2eDecryptFrom(rec.e.from,my));}
      catch(e){console.warn('[e2e] decrypt',key,e.message);}
    }
    if(!payload){
      const v=await _e2eVaultGet(key);
      if(v&&(v.ev||0)>=ev)payload=v.p;
    }
    if(owner!==myUsername)return null;
    if(!payload){
      const changed=_e2eWaiting[key]!==rec;
      _e2eWaiting[key]=rec;
      if(changed&&rec.e&&rec.chat){
        const {id,chat,ts,out,e}=rec;
        await _idb.put(_e2eK('wait:'+key),{id,chat,ts,out,e,ev,k:'e2e'});
      }
      if(owner===myUsername&&_e2eWaiting[key]===rec)_e2eAskResend(key,rec);
      return null;
    }
    await _idb.put(_e2eK('p:'+key+':'+ev),payload);
    if(owner!==myUsername)return null;
    _e2eDropWait(key);
    if(my)_e2eVaultPut(key,ev,payload);         // для будущих устройств
    return payload;
  });
}

// ── Повторный запрос (как «retry receipt» в Signal) ──
// У получателя сбились ключи (переустановка, очистка данных, сбой храповика) — сообщение
// навсегда оставалось заглушкой, а отправитель ничего не знал. Теперь получатель просит
// перешифровать, отправитель заново делает X3DH с этим устройством и обновляет запись журнала.
const _e2eAsked={};
const _e2eWaitRec={};   // ключ → запись журнала (чтобы пересобрать заглушку, когда придёт расшифровка)
function _e2eAskResend(key,rec){
  const from=rec&&rec.e&&rec.e.from;
  if(!from||!from.u||!_e2eMe)return;
  if(_e2eAsked[key]&&Date.now()-_e2eAsked[key]<30000)return;
  const owner=myUsername;
  _e2eAsked[key]=Date.now();_e2eWaitRec[key]=rec;
  // сейф с другого моего устройства может успеть раньше — подождём немного
  setTimeout(()=>{
    if(!_e2eWaiting[key]||owner!==myUsername||!_e2eMe)return;
    if(typeof _hubUp==='undefined'||!_hubUp){delete _e2eAsked[key];return;}
    // мои другие устройства: у кого сообщение открыто — перешифрует для этого устройства
    if(typeof _hubSend==='function')_hubSend({t:'send',to:myUsername,payload:{type:'e2e_need',key,d:_e2eMe.deviceId}});
    // отправитель (если это не я сам) — перешифрует заново
    if(from.u!==myUsername&&typeof _fbSend==='function')_fbSend(from.u,{type:'e2e_retry',key,d:_e2eMe.deviceId});
  },2500);
}
const _e2eResent={};
async function _e2eResend(pid,key,dev){
  if(!key||!_e2eMe||(_e2eResent[key]||0)>=2)return;
  const m=(chatHist[pid]||[]).find(x=>x._mk===key&&x.sender==='me');
  if(!m)return;                                          // не наше сообщение этому человеку — не трогаем
  const ev=m._ev||0;
  const payload=await _idb.get(_e2eK('p:'+key+':'+ev));
  if(!payload)return;
  _e2eResent[key]=(_e2eResent[key]||0)+1;
  delete _e2eDevCache[pid];                              // свежий список устройств собеседника
  if(dev!=null)await _e2eSetSessions(_e2eAddr(pid,dev),[]);   // сбитую сессию — заново через X3DH
  const sealed=await _e2eSeal(pid,payload).catch(()=>null);
  if(!sealed)return;
  const nev=ev+1;
  await _idb.put(_e2eK('p:'+key+':'+nev),payload);
  m._ev=nev;
  _hubSend({t:'ml_patch',chat:pid,key,patch:{e:sealed.self,ev:nev},patchPeer:{e:sealed.peer,ev:nev}});
}

// ── Отправка ──
// payload — всё содержимое сообщения; снаружи остаются только id/время/тип «e2e»
async function _e2ePost(chat,key,rec){
  const payload={};
  for(const f of ['k','text','name','mime','size','dur','wave','slonShape','m','mk','reply','gift','gid','price','caption'])if(rec[f]!=null)payload[f]=rec[f];
  const owner=myUsername;
  const sealed=await _e2eSeal(chat,payload).catch(()=>null);
  if(!sealed||owner!==myUsername||_e2eUser!==owner)return false;
  if(!await _idb.put(_e2eK('p:'+key+':0'),payload))return false;
  if(owner!==myUsername||_e2eUser!==owner)return false;
  _e2eVaultPut(key,0,payload).catch(()=>{});
  const base={id:rec.id,ts:rec.ts,k:'e2e'};
  const recPeer={...base,e:sealed.peer};if(Object.keys(sealed.n||{}).length)recPeer.n=sealed.n;
  const ok=_hubSend({t:'ml_post',chat,key,rec:{...base,e:sealed.self},recPeer});
  if(!ok)return false;
  // веб-пуш — без текста: сервер и почтальоны пушей не должны видеть переписку
  // (в приложении Android текст приходит зашифрованным под ключ уведомлений — см. выше)
  if(chat!=='saved'&&typeof _pushMsg==='function')_pushMsg(chat,'Новое сообщение');
  const m=(chatHist[chat]||[]).find(x=>x.id===rec.id);if(m){m._e2e=true;m._mk=key;}
  return true;
}
// Правка зашифрованного сообщения: новая зашифрованная версия (ev+1)
async function _e2eEdit(chat,key,msg,text){
  const ev=(msg._ev||0)+1;
  const payload={k:'text',text};
  const sealed=await _e2eSeal(chat,payload).catch(()=>null);
  if(!sealed)return false;
  await _idb.put(_e2eK('p:'+key+':'+ev),payload);
  _e2eVaultPut(key,ev,payload);
  msg._ev=ev;
  return _hubSend({t:'ml_patch',chat,key,patch:{e:sealed.self,ev,edited:true},patchPeer:{e:sealed.peer,ev,edited:true}});
}

// ── Файлы: шифруем до загрузки, ключ — внутрь сообщения ──
async function _e2eEncryptMedia(dataUrl,mime){
  const b64=_duParts(dataUrl).b64;
  const bytes=E2E.unb64(b64||'');
  const mk=await E2E.randomKey();
  const sealed=await E2E.sealBytes(mk,bytes,'media');
  return {mk,blob:new Blob([sealed],{type:'application/octet-stream'}),mime};
}
async function _e2eFetchMedia(mid,mk,mime){
  const r=await _mediaFetch(mid);
  if(!r.ok)throw new Error('медиа не найдено');
  const plain=await E2E.openBytes(mk,new Uint8Array(await r.arrayBuffer()),'media');
  const blob=new Blob([plain],{type:mime||'application/octet-stream'});
  return await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(blob);});
}

// Выход: устройство убирается из справочника, ключи стираются
async function _e2eLogout(){
  try{if(_e2eMe)await api('/e2e/remove',{deviceId:_e2eMe.deviceId});}catch(e){}
  try{await _idb.del(_e2eK('ident'));await _idb.del(_e2eK('vk'));}catch(e){}
  _e2eAttempt++;_e2eIniting=false;_e2eClearRuntime();_e2eUser=null;
}

// Код безопасности с собеседником (сравнить при встрече — как в Signal)
async function _e2eSafetyCode(peer){
  delete _e2eDevCache[peer];delete _e2eDevCache[myUsername];
  const devs=await _e2eDevices([peer,myUsername]);
  if(!devs[peer].length||!_e2eMe)return null;
  const mine=devs[myUsername].map(x=>x.ik),me=E2E.b64(_e2eMe.identity.sign.pub);
  if(!mine.includes(me))mine.push(me);
  return E2E.fingerprint(mine,devs[peer].map(x=>x.ik));
}

// ── Очередь «ждёт шифрования» ──
// Шифрование сейчас недоступно (нет связи с сервером, ключи ещё грузятся, ключей собеседника не видно),
// а собеседник уже на шифровании — сообщение ждёт, а не уходит открытым текстом.
const _e2eObKey=()=>_e2eK('outbox');
function _e2eObGet(){try{return JSON.parse(localStorage.getItem(_e2eObKey())||'[]');}catch(e){return [];}}
function _e2eObSet(a){
  try{
    if(a.length)localStorage.setItem(_e2eObKey(),JSON.stringify(a));
    else localStorage.removeItem(_e2eObKey());
  }catch(e){toast('Очередь не сохранена. Освободи место на устройстве');return false;}
  if(typeof _obBadge==='function')_obBadge();
  return true;
}
function _e2eUpdateQueued(key,text){
  const a=_e2eObGet(),i=a.findIndex(it=>it.key===key);
  if(i<0)return false;
  if(text==null)a.splice(i,1);else a[i].rec.text=text;
  return _e2eObSet(a);
}
let _e2eObBusy=false,_e2eRetryTimer=0,_e2eDelay=4000;
function _e2eScheduleOutbox(){
  if(_e2eRetryTimer||!myUsername||!_e2eObGet().length)return;
  _e2eRetryTimer=setTimeout(()=>{
    _e2eRetryTimer=0;_e2eOutboxFlush().catch(()=>{});
  },_e2eDelay);
}
function _e2eOutboxAdd(chat,key,rec){
  const a=_e2eObGet();
  if(!a.some(x=>x.key===key))a.push({chat,key,rec});
  const saved=_e2eObSet(a);
  const m=(chatHist[chat]||[]).find(x=>x.id===rec.id);
  if(m){m.status='wait';if(typeof _updateMsgStatus==='function')_updateMsgStatus(rec.id,'wait');}
  if(saved&&_hubUp)_e2eScheduleOutbox();
  return saved;
}
async function _e2eOutboxFlush(){
  if(_e2eObBusy||!_e2eOn||typeof _hubUp==='undefined'||!_hubUp||!myUsername||_e2eUser!==myUsername)return;
  clearTimeout(_e2eRetryTimer);_e2eRetryTimer=0;
  if(!_e2eObGet().length)return;
  const owner=myUsername;
  _e2eObBusy=true;
  const flush=async()=>{
    if(owner!==myUsername)return;
    const pending=_e2eObGet(),waiting=new Set();
    let changed=false;
    for(const it of pending){
      if(owner!==myUsername||!_hubUp||!_e2eOn)return;
      if(waiting.has(it.chat)||!it.rec?.id||!it.key)continue;
      const item=_e2eObGet().find(x=>x.key===it.key);
      if(!item)continue;
      if(!await _e2ePost(item.chat,item.key,item.rec).catch(()=>false)){
        waiting.add(item.chat);continue;
      }
      if(owner!==myUsername)return;
      _e2eUpdateQueued(item.key,null);
      const m=(chatHist[item.chat]||[]).find(x=>x.id===item.rec.id);
      if(m&&m.status==='wait'){m.status='sent';_updateMsgStatus(item.rec.id,'sent');changed=true;}
    }
    _e2eDelay=waiting.size&&!changed?Math.min(_e2eDelay*2,30000):4000;
    if(changed)saveAll();
  };
  try{await (navigator.locks?navigator.locks.request('slon-outbox:'+owner,flush):flush());}
  finally{_e2eObBusy=false;if(_hubUp)_e2eScheduleOutbox();}
}

setInterval(()=>{if((_fbMode||_hubUp)&&myUsername&&!_e2eOn&&!_e2eIniting)_e2eInit();},5000);
// нет ключа бэкапа — периодически просим у своих устройств (вдруг другое устройство появилось в сети)
setInterval(()=>{if(_e2eOn&&!_e2eVk)_e2eAskVkFromDevices();},60000);
setInterval(()=>{if(_e2eOn){_e2eTopUp().catch(()=>{});_e2eRotateSpk().catch(()=>{});}},6*3600e3);
