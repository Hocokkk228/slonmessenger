// Два/три изолированных профиля. Данные и тестовый справочник живут только в памяти.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const E2E=require('../js/e2e-core.js');
const source=name=>fs.readFileSync(path.resolve(__dirname,'../js',name+'.js'),'utf8');
const scripts=['sync','e2e'].map(name=>new vm.Script(source(name),{filename:name+'.js'}));

function lab(){
  const directory=new Map();
  function profile(name,db=new Map()){
    const data=new Map(),packets=[],notices=[];
    const calls=[];
    const server=async (route,b)=>{
      const url=new URL(route,'https://fixture.invalid');
      const u=url.searchParams.get('u'),d=+url.searchParams.get('d');
      calls.push(url.pathname);
      switch(url.pathname){
        case '/e2e/register':{
          const devs=directory.get(name)||new Map();
          devs.set(b.deviceId,structuredClone(b));directory.set(name,devs);
          return {ok:true};
        }
        case '/e2e/devices':{
          const devices={};
          for(const user of u.split(','))devices[user]=Array.from(directory.get(user)?.values()||[],x=>({d:x.deviceId,ik:x.ik}));
          return {ok:true,devices};
        }
        case '/e2e/bundle':{
          const device=directory.get(u)?.get(d);
          if(!device)throw Error('missing fixture device');
          const {ik,ikd,spk,opks}=device;
          return {ok:true,bundle:structuredClone({ik,ikd,spk,opk:opks.shift()||null})};
        }
        case '/e2e/count':{
          const device=directory.get(name)?.get(d);
          return {ok:true,registered:!!device,count:device?.opks.length||0};
        }
        default:throw Error('unexpected fixture route '+url.pathname);
      }
    };
    const c=vm.createContext({
      myUsername:name,myNick:name,myAvatar:null,chatHist:{},peerNames:{},peerAvatars:{},crypto:require('node:crypto').webcrypto,
      E2E,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Blob,atob,btoa,
      navigator:{},console:{warn(){},log(){}},_fbMode:true,_hubUp:true,_apiToken:()=>true,
      _hubSend:o=>{packets.push(structuredClone(o));return true;},_hubVaultKey:()=>name+':vsince',
      _hubSince:k=>+(data.get(k)||0),_isChannelId:()=>false,conns:{},saveAll(){},
      _updateMsgStatus(){},_getAccountPrefix:u=>u+':',_apiDevice:()=>name,
      localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)},
      _idb:{get:async k=>structuredClone(db.get(k)??null),put:async(k,v)=>{db.set(k,structuredClone(v));return true;},del:async k=>db.delete(k)},
      _fbSet:()=>{throw Error('unexpected write outside fixture')},api:server,
      setTimeout:(f,ms)=>ms<250?setTimeout(f,ms):0,clearTimeout,setInterval:()=>0,clearInterval,
      addEventListener(){},document:{getElementById:()=>null,querySelector:()=>null},
      toast:s=>notices.push(s),fmtTime:()=>'',sendData:()=>{throw Error('unexpected legacy send');}
    });
    c.window=c;
    for(const s of scripts)s.runInContext(c);
    return {c,db,data,calls,packets,server,notices,run:s=>vm.runInContext(s,c),init:()=>c._e2eInit()};
  }
  return {profile,directory};
}

test('двусторонняя доставка между двумя новыми устройствами',async()=>{
  const {profile}=lab();
  const a=profile('alice'),b=profile('boris');
  await Promise.all([a.init(),b.init()]);
  for(const [sender,target,seq] of [[a,b,1],[b,a,2],[a,b,3]]){
    const text='проверка '+seq;
    await sender.c._mlPost(target.c.myUsername,{id:'m'+seq,text,k:'text',ts:seq});
    const p=sender.packets.find(x=>x.t==='ml_post'&&x.rec.id==='m'+seq);
    assert.ok(p?.recPeer?.e);assert.equal(p.recPeer.text,undefined);
    const msg=await target.c._mlMaterialize(p.key,{...p.recPeer,chat:sender.c.myUsername});
    assert.equal(msg.text,text);
  }
});

test('новая сессия получает историю при уже заполненном кэше устройств',async()=>{
  const {profile}=lab();
  const a=profile('alice'),phone=profile('alice');
  await a.init();
  a.c.fakeKey=await E2E.randomKey();
  a.run('_e2eVk=fakeKey');
  await a.c._e2eDevices(['alice']);
  await phone.init();
  const ask=phone.packets.find(p=>p.payload?.type==='e2e_vk_req');
  assert.ok(ask);await a.c._e2eSelfSignal(ask.payload);
  const reply=a.packets.find(p=>p.payload?.type==='e2e_vk');
  assert.ok(reply);await phone.c._e2eSelfSignal(reply.payload);
  assert.ok(phone.run('_e2eVk')===a.c.fakeKey);
});

test('повтор после временной ошибки не создаёт второе устройство',async()=>{
  const {profile,directory}=lab();
  const a=profile('alice');await a.init();
  const next=profile('alice',a.db);
  next.c.api=async()=>{throw Error('offline');};
  await next.init();
  assert.equal(next.run('_e2eOn'),false);
  next.c.api=next.server;await next.init();
  assert.equal(next.run('_e2eOn'),true);assert.equal(directory.get('alice').size,1);
});

test('пока устройство собеседника не зарегистрировано, текст ждёт отправки',async()=>{
  const {profile}=lab();
  const a=profile('alice'),b=profile('boris');
  await a.init();
  const rec={id:'wait',k:'text',text:'ожидаю',ts:23};
  a.c.chatHist.boris=[{...rec,sender:'me'}];
  await a.c._mlPost('boris',rec);
  assert.equal(a.packets.some(p=>p.t==='ml_post'),false);
  assert.equal(a.c.chatHist.boris[0].status,'wait');
  await b.init();await a.c._e2eOutboxFlush();
  const p=a.packets.find(o=>o.t==='ml_post');
  assert.ok(p?.recPeer?.e);
  assert.equal((await b.c._mlMaterialize(p.key,{...p.recPeer,chat:'alice'})).text,rec.text);
});

test('параллельные запуски и временная недоступность локальной базы',async()=>{
  const {profile,directory}=lab(),a=profile('alice');
  await Promise.all(Array.from({length:16},()=>a.init()));
  assert.equal(a.calls.filter(p=>p==='/e2e/register').length,1);
  const app=profile('alice',a.db);
  const read=app.c._idb.get;
  app.c._idb.get=async(k,strict)=>{if(strict)throw Error('offline');return null;};
  assert.equal(await app.init(),false);
  assert.equal(app.calls.length,0);
  app.c._idb.get=read;
  assert.equal(await app.init(),true);
  assert.equal(app.calls.includes('/e2e/register'),false);
  assert.equal(directory.get('alice').size,1);
});

test('отложенный текст можно отредактировать и отменить до доставки',async()=>{
  const {profile}=lab(),a=profile('alice'),b=profile('boris');
  await a.init();
  const first={id:'a',k:'text',text:'черновик',ts:42},second={...first,id:'b',ts:43};
  a.c.chatHist.boris=[first,second].map(x=>({...x,sender:'me'}));
  await a.c._mlPost('boris',first);await a.c._mlPost('boris',second);
  a.c._mlEdit('boris','a',{text:'готово'});
  a.c._mlDelete('boris',second,true);
  await b.init();await a.c._e2eOutboxFlush();
  const posts=a.packets.filter(o=>o.t==='ml_post');assert.equal(posts.length,1);
  const p=posts[0];
  assert.equal((await b.c._mlMaterialize(p.key,{...p.recPeer,chat:'alice'})).text,'готово');
});

test('вложение с подписью ожидает регистрации второго устройства',async()=>{
  const {profile}=lab(),a=profile('alice'),b=profile('boris');
  await a.init();
  let upload;
  a.c._duParts=url=>({b64:url.split(',').pop()});
  a.c._srvUploadBlob=async blob=>{upload=blob;return 'file-id';};
  const raw='data:application/octet-stream;base64,AAECAwQFBg==';
  const meta={name:'fixture.dat',caption:'вложение',mime:'application/octet-stream',ts:66};
  await a.c._mlSendMedia('boris','att','file',raw,meta);
  assert(upload?.size>7);
  assert(!a.packets.some(o=>o.t==='ml_post'));
  await b.init();await a.c._e2eOutboxFlush();
  const p=a.packets.find(o=>o.t==='ml_post');
  assert.ok(p?.recPeer?.e);assert.equal(p.recPeer.caption,undefined);
  b.c._mediaFetch=async id=>({ok:id==='file-id',arrayBuffer:()=>upload.arrayBuffer()});
  b.c.FileReader=class{async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload();}};
  const payload=await b.c._e2eOpen(p.key,{...p.recPeer,chat:'alice'});
  assert.equal(payload.caption,meta.caption);assert.equal(payload.name,meta.name);
  assert.equal(await b.c._e2eFetchMedia(payload.m,payload.mk,payload.mime),raw);
});

test('при ошибке записи позиция сейфа остаётся на последней успешной пачке',async()=>{
  const a=lab().profile('alice');await a.init();
  const commit=a.c._idb.put,at=()=>a.c._hubSince(a.c._hubVaultKey());
  const batch=[{key:'one',blob:'fixture',upd:12}];
  a.c._idb.put=async()=>false;
  assert.equal(await a.c._e2eOnVault(batch,true),false);assert.equal(at(),0);
  a.c._idb.put=commit;
  await a.c._e2eOnVault([{key:'later',blob:'fixture',upd:17}]);assert.equal(at(),0);
  assert.equal(await a.c._e2eOnVault(batch,true),true);assert.equal(at(),12);
});

test('две установки и собеседник, по 12 сообщений в обе стороны после входа телефона',async()=>{
  const {profile}=lab();
  const pc=profile('alice'),phone=profile('alice'),peer=profile('boris');
  await Promise.all([pc.init(),peer.init()]);
  await pc.c._e2eDevices(['alice']);
  await phone.init();
  const notice=phone.packets.find(x=>x.t==='self'&&x.payload.type==='e2e_devices_changed');
  assert(notice);assert.deepEqual(Object.keys(notice.payload),['type']);
  pc.c._e2eDeviceNotice();
  for(let i=0;i<24;i++){
    const [sender,copy]=i%2?[pc,phone]:[phone,pc];
    const rec={ts:i+1,k:'text',id:'msg'+i,text:'Проверка '+i};
    await sender.c._mlPost('boris',rec);
    const p=sender.packets.find(x=>x.t==='ml_post'&&x.rec.id===rec.id);
    assert.ok(p?.recPeer.e&&p.rec.e);assert.equal(p.rec.text,undefined);
    const received=await peer.c._mlMaterialize(p.key,{...p.recPeer,chat:'alice'});
    const mirror=await copy.c._mlMaterialize(p.key,{...p.rec,out:true,chat:'boris'});
    assert.equal(received.text,rec.text);assert.equal(mirror.text,rec.text);
  }
});
test('оповещение из сейфа не сдвигает отметку истории и открывает запись второго устройства',async()=>{
  const {profile}=lab(),pc=profile('alice'),phone=profile('alice'),peer=profile('boris');
  await Promise.all([pc.init(),peer.init()]);
  pc.c.fixtureKey=await E2E.randomKey();
  pc.run('_e2eVk=fixtureKey');
  await pc.c._mlPost('boris',{k:'text',id:'early',text:'До входа',ts:42});
  await new Promise(r=>setImmediate(r));
  const packet=pc.packets.find(x=>x.t==='ml_post');
  const rec={...packet.rec,chat:'boris',out:true};
  await phone.init();
  assert((await phone.c._mlMaterialize(packet.key,rec))._e2eWait);
  await pc.c._e2eSelfSignal(phone.packets.find(p=>p.payload?.type==='e2e_vk_req').payload);
  await phone.c._e2eSelfSignal(pc.packets.find(p=>p.payload?.type==='e2e_vk').payload);
  const item=pc.packets.find(x=>x.t==='vault_put'&&x.key===packet.key);
  assert(item);
  await phone.c._e2eOnVault([{...item,upd:132}]);
  assert.equal(phone.c._hubSince(phone.c._hubVaultKey()),0);
  assert.equal((await phone.c._mlMaterialize(packet.key,rec)).text,'До входа');
});
test('когда не удаётся сохранить сеанс, отправка ждёт локальную базу',async()=>{
  const {profile}=lab(),a=profile('alice'),b=profile('boris');
  await Promise.all([a.init(),b.init()]);
  const store=a.c._idb.put;
  a.c._idb.put=async(k,v)=>k.includes(':s:')?false:store(k,v);
  const rec={k:'text',id:'hold',text:'Проверь место',ts:43};
  await a.c._mlPost('boris',rec);
  assert.equal(a.packets.some(x=>x.t==='ml_post'),false);
  assert.equal(a.c._e2eObGet().length,1);
  a.c._idb.put=store;
  await a.c._e2eOutboxFlush();
  const p=a.packets.find(x=>x.t==='ml_post');
  assert.equal((await b.c._mlMaterialize(p.key,{...p.recPeer,chat:'alice'})).text,rec.text);
});

test('форма видеосообщения доходит внутри закрытого конверта на телефон и собеседнику',async()=>{
  const {profile}=lab();
  const pc=profile('alice'),phone=profile('alice'),peer=profile('boris');
  await Promise.all([pc.init(),phone.init(),peer.init()]);
  pc.c._duParts=data=>({b64:data.split(',').pop()});
  pc.c._srvUploadBlob=async()=> 'media-ref';
  await pc.c._mlSendMedia('boris','clip','slon','data:video/webm;base64,QUJD',{ts:153,dur:12,mime:'video/webm',slonShape:'hex'});
  const p=pc.packets.find(x=>x.t==='ml_post');
  for(const [client,rec] of [[phone,p.rec],[peer,p.recPeer]]){
    assert.equal(rec.slonShape,undefined);
    const payload=await client.c._e2eOpen(p.key,rec);
    assert.deepEqual([payload.k,payload.dur,payload.slonShape],['slon',12,'hex']);
  }
});

test('после закрытия вкладки старая заглушка открывается без перечитки последней страницы',async()=>{
  const {profile}=lab();
  const pc=profile('alice'),phone=profile('alice'),peer=profile('boris');
  await Promise.all([pc.init(),peer.init()]);
  await pc.c._mlPost('boris',{k:'text',id:'old',ts:42,text:'До перезапуска'});
  const p=pc.packets.find(x=>x.t==='ml_post');
  const rec={...p.rec,chat:'boris',out:true};
  await phone.init();
  const stub=await phone.c._mlMaterialize(p.key,rec);
  assert(stub._e2eWait);
  const pending='e2e:alice:wait:'+p.key;
  assert.ok(phone.db.get(pending).e);
  assert.equal(phone.db.get(pending).text,undefined);
  const restored=profile('alice',phone.db);
  restored.c.chatHist.boris=[stub];
  await restored.init();
  let resolve;
  const done=new Promise(r=>resolve=r);
  restored.c._mlOnAdd=async(k,r)=>{resolve(await restored.c._mlMaterialize(k,r));};
  await pc.c._e2eSelfSignal({type:'e2e_need',d:restored.run('_e2eMe.deviceId'),key:p.key});
  await restored.c._e2eSelfSignal(pc.packets.find(x=>x.payload?.type==='e2e_give').payload);
  await restored.c._e2eRepairPlaceholders();
  assert.equal((await done).text,'До перезапуска');
  assert(!restored.db.has(pending));
  assert(!restored.packets.some(o=>o.t==='ml_sync'));
});
