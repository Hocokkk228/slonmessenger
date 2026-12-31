// Проверяем конечные состояния клиента. Реальных HTTP-запросов и сокетов здесь нет.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const scripts=['api','hub','failover'].map(n=>new vm.Script(fs.readFileSync(path.resolve(__dirname,'../js',n+'.js'),'utf8'),{filename:n+'.js'}));

function app({backup=false,failover=false,manual=false,session=new Map()}={}){
  const sockets=[],events={},pending=new Map(),storage=new Map(),requests=[],notices=[];
  let seq=1,now=1800000000000;
  if(backup)storage.set('sl_srv_fo',String(now));
  if(manual)storage.set('sl_srv','"yc"');
  function schedule(f,ms,repeat=false){
    const id=++seq;pending.set(id,{f,at:now+ms,interval:repeat?ms:0});return id;
  }
  const settle=()=>new Promise(r=>setImmediate(r));
  async function advance(ms){
    const end=now+ms;
    await settle();
    for(;;){
      const item=[...pending].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!item)break;
      const [id,v]=item;now=v.at;
      if(v.interval)v.at+=v.interval;else pending.delete(id);
      v.f();await settle();
    }
    now=end;
  }
  function listen(type,cb){(events[type]||=[]).push(cb);}
  function emit(type){for(const f of events[type]||[])f();}
  class Socket{
    constructor(url){this.readyState=0;this.bg=new URL(url).searchParams.has('bg');this.sent=[];sockets.push(this);}
    open(){this.readyState=1;this.onopen?.();}
    send(s){this.sent.push(JSON.parse(s));}
    message(o){this.onmessage?.({data:JSON.stringify(o)});}
    close(code=1006){this.readyState=3;this.onclose?.({code});}
  }
  const c=vm.createContext({
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},
    sessionStorage:{getItem:k=>session.get(k)??null,setItem:(k,v)=>session.set(k,String(v)),removeItem:k=>session.delete(k)},
    _mlKey:(ts,id)=>ts+'_'+id,_updateMsgStatus(){},
    Date:{now:()=>now},TextEncoder,AbortController,WebSocket:Socket,
    setTimeout:schedule,setInterval:(f,t)=>schedule(f,t,true),clearTimeout:id=>pending.delete(id),clearInterval:id=>pending.delete(id),
    _fbMode:false,_myDeviceId:'demo',_e2eOn:false,_e2eUser:'alice',_e2eK:k=>'alice:'+k,
    _getAccountPrefix:u=>u+':',_e2eOnVault:async()=>{},myUsername:'alice',_hubMode:true,saveAll(){},
    activeChat:'',peerNames:{},activeCall:null,_gc:null,_rec:null,_vr:null,chatHist:{},
    navigator:{onLine:true,connection:{addEventListener:listen}},addEventListener:listen,toast:m=>notices.push(m),
    location:{protocol:'https:',hostname:'slon.invalid',reload(){notices.push('reload');}},
    document:{hidden:false,visibilityState:'visible',addEventListener:listen,getElementById:()=>null,
      querySelector:()=>null,createElement:()=>({}),body:{appendChild(){}}},
    fetch:async(url,options)=>{
      requests.push({url,method:options.method});
      return {ok:true,status:200,json:async()=>({ok:true,service:url.includes('workers.dev')?'slon-api':'slon-yc'})};
    },console:{warn(){}}
  });
  const run=s=>vm.runInContext(s,c);c.window=c;
  scripts[0].runInContext(c);
  c._apiToken=()=> 'local-test-session';c._apiLoadTurn=async()=>{};
  scripts[1].runInContext(c);
  if(failover||backup)scripts[2].runInContext(c);
  return {c,sockets,run,advance,emit,storage,requests,notices};
}
const batch={t:'ml_batch',items:[],full:false};

function post(){
  const rec={ts:42,id:'msg',k:'e2e',e:{from:{u:'alice'},c:{}}};
  return {t:'ml_post',key:'42_msg',chat:'boris',rec,recPeer:{...rec,e:{...rec.e,c:{demo:'fixture'}}}};
}
test('при потере связи повторяется прежний конверт, после подтверждения повторов нет',async()=>{
  const {c,sockets,run,advance}=app();
  c.chatHist.boris=[{id:'msg',ts:42,status:'sent'}];
  c._hubStart();const old=sockets[0];old.open();old.message(batch);
  await advance(1);const packet=post();assert(c._hubSend(packet));old.close();
  await advance(1100);const next=sockets[1];next.open();
  assert.equal(next.sent.length,1);next.message(batch);await advance(1);
  assert.deepEqual(next.sent.at(-1),{...packet,retry:true});
  next.message({t:'ml_ack',key:packet.key});await advance(1);
  assert.equal(c.chatHist.boris[0].status,'delivered');
  assert.equal(run('_hubPending.size'),0);
  next.close();await advance(1100);sockets[2].open();sockets[2].message(batch);
  await advance(20000);assert(!sockets[2].sent.some(x=>x.t==='ml_post'));
});
test('при восстановлении страницы учитываются сервер, аккаунт и отмена сообщения',async()=>{
  const session=new Map(),a=app({session});
  a.c._hubStart();a.sockets[0].open();a.sockets[0].message(batch);
  await a.advance(1);const p=post();a.c._hubSend(p);a.emit('pagehide');
  for(const mode of ['backup','other','main']){
    const b=app({session,backup:mode==='backup'});
    if(mode==='other')b.c.myUsername='kate';
    b.c._hubStart();const ws=b.sockets[0];ws.open();ws.message(batch);
    await b.advance(1);
    assert.equal(ws.sent.filter(o=>o.t==='ml_post').length,mode==='main'?1:0);
    if(mode==='main'){
      b.c._hubSend({t:'ml_patch',key:p.key,chat:p.chat,patch:{del:true}});
      assert.equal(b.run('_hubPending.size'),0);
      b.emit('pagehide');assert.equal(session.size,0);
    }
  }
});
test('нет дубликата, когда человек отправил сообщение во время загрузки истории',async()=>{
  const {c,sockets,advance}=app();
  c._hubStart();const ws=sockets[0];ws.open();ws.message(batch);
  c._hubSend(post());await advance(1);
  assert.equal(ws.sent.filter(o=>o.t==='ml_post').length,1);
  await advance(36000);
  assert.equal(ws.sent.filter(o=>o.t==='ml_post').length,2);
});

test('подключение и запуск обмена ключами без загрузки Firebase только после входа',async()=>{
  const {c,sockets,run,advance,emit}=app();
  let init=0;c._e2eInit=()=>init++;
  emit('online');await advance(3010);
  assert.equal(sockets.length,0);
  c._hubStart();c._hubStart();
  assert.equal(sockets.length,1);assert.equal(init,1);
  sockets[0].open();sockets[0].message(batch);
  assert.equal(run('_hubUp'),true);
});

test('ошибка места под сейф не блокирует получение новых сообщений',async()=>{
  const {c,sockets,run,advance}=app();
  c._e2eOn=true;c._e2eOnVault=async()=>false;
  c._hubConnect();const ws=sockets[0];ws.open();
  ws.message({t:'vault_batch',items:[{}],more:true});await advance(1);
  assert.deepEqual(ws.sent.map(x=>x.t),['vault_sync','ml_sync']);
  ws.message(batch);assert.equal(run('_hubUp'),true);
});

test('недостаточно OPEN или pong, нужен ответ журнала',async()=>{
  const {c,sockets,run,advance}=app();
  c._hubConnect();const ws=sockets[0];ws.open();
  assert.equal(ws.sent[0].t,'ml_sync');assert.equal(run('_hubUp'),false);
  ws.message({t:'pong'});ws.message({t:'ml_batch'});await advance(19010);
  assert.equal(ws.readyState,3);assert.equal(sockets.length,2);
  const next=sockets[1];next.open();next.message(batch);await advance(1000);
  assert.equal(run('_hubUp'),true);
});

test('тайм-аут открытия, старые события и смена сети',async()=>{
  const {c,sockets,run,advance,emit}=app();
  c._hubConnect();const stale=sockets[0].onmessage;
  await advance(15010);assert.equal(sockets.length,2);
  sockets[1].open();stale({data:JSON.stringify(batch)});assert.equal(run('_hubUp'),false);
  sockets[1].message(batch);assert.equal(run('_hubUp'),true);
  emit('online');emit('change');
  assert.equal(sockets[1].sent.filter(x=>x.t==='ml_sync').length,2);
  await advance(19010);assert.equal(sockets.length,3);
  assert.equal(run('_hubUp'),false);
});

test('история приходит перед журналом, восстановление после потери ping',async()=>{
  const {c,run,sockets,advance}=app();
  c._e2eOn=true;c._hubConnect();const ws=sockets[0];ws.open();
  assert.equal(ws.sent[0].t,'vault_sync');
  ws.message({t:'vault_batch',items:[]});await advance(1);
  assert.equal(ws.sent.at(-1).t,'ml_sync');
  ws.message(batch);await advance(61000);
  assert.equal(ws.sent.at(-1).t,'ping');
  await advance(9000);
  assert.equal(ws.readyState,3);assert.equal(run('_hubUp'),false);
});

test('возврат с резерва возможен лишь после двух проверок сервиса и ответа WebSocket',async()=>{
  const {sockets,advance,notices,storage}=app({backup:true});
  await advance(70100);assert.equal(sockets.length,1);
  let ws=sockets[0];assert(ws.bg);ws.open();assert.equal(ws.sent[0].t,'ml_sync');
  ws.message({t:'pong'});await advance(13000);
  assert(!notices.includes('reload'));assert(storage.has('sl_srv_fo'));
  await advance(70000);ws=sockets.at(-1);ws.open();ws.message(batch);await advance(2000);
  assert(!storage.has('sl_srv_fo'));assert.equal(notices.filter(x=>x==='reload').length,1);
});
test('ошибка 503, страница-заглушка и работающий звонок не вызывают перезагрузку',async()=>{
  const {c,advance,notices,sockets}=app({backup:true});
  const good=c.fetch;
  c.fetch=async()=>({ok:false,status:503});
  await advance(64000);
  c.fetch=async()=>({ok:true,status:200,json:async()=>({ok:true})});
  await advance(64000);
  c.fetch=good;c.activeCall={};
  await advance(71000);
  assert.equal(sockets.length,0);assert(!notices.includes('reload'));
});

test('рабочий HTTP при неработающем канале сообщений приводит к переключению',async()=>{
  const {c,sockets,advance,notices,storage}=app({failover:true});
  c._hubConnect();sockets[0].open();await advance(19010);
  sockets[1].open();await advance(28100);
  assert(storage.has('sl_srv_fo'));assert.equal(notices.filter(x=>x==='reload').length,1);
});

test('ручной выбор, офлайн и просроченная сессия сохраняют выбранный сервер',async()=>{
  for(const mode of ['manual','offline','session']){
    const {c,advance,sockets,notices}=app({failover:true,manual:mode==='manual'});
    if(mode==='offline')c.navigator.onLine=false;
    c._hubConnect();if(mode==='session')sockets[0].close(4401);
    await advance(80000);assert(!notices.includes('reload'));
  }
});

test('зависший ответ API отменяется, побочный эффект не повторяется',async()=>{
  const {c,advance}=app();
  let n=0;
  c.fetch=(_,o)=>new Promise((resolve,reject)=>{
    n++;o.signal.addEventListener('abort',()=>reject(Error('test abort')));
  });
  const result=c.api('/gift/send',{}, {timeoutMs:100}).catch(e=>e.code);
  await advance(1000);
  assert.equal(await result,'timeout');assert.equal(n,1);
});
