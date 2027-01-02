// Изолированные проверки поиска и чтения тегов. Все ответы и теги синтетические.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('js/profile-extra.js','utf8');
const lib=src.slice(src.indexOf('function _lrcParse('),src.indexOf('async function _pxLyrics('))+
  src.slice(src.indexOf('function _id3Lyrics('),src.indexOf('function _pxCoverJpeg('));
const track={title:'Проверка',artist:'Студия',dur:120};
const lrc=Array.from({length:10},(_,i)=>'['+Math.floor(i/5)+':'+(i%5*12)+'.00] Строка '+i).join('\n');
const row=(options={})=>({trackName:track.title,artistName:track.artist,duration:120,syncedLyrics:lrc,...options});
const res=rows=>({ok:true,json:async()=>rows});
function suite(fetch){
  const calls=[];
  const ctx=vm.createContext({console,AbortController,TextDecoder,Blob,setTimeout,clearTimeout,navigator:{onLine:true},
    fetch:(url,opts)=>{calls.push(url);return fetch(calls.length,opts);}});
  vm.runInContext(lib,ctx);
  return {ctx,calls,find:(t=track)=>ctx._lrcFind(t)};
}
function id3(frames,ver=3){
  const size=n=>[n>>21&127,n>>14&127,n>>7&127,n&127];
  const body=Buffer.concat(frames.map(([key,payload])=>{
    const len=Buffer.alloc(4);len.writeUInt32BE(payload.length);
    return Buffer.concat([Buffer.from(key),ver===4?Buffer.from(size(payload.length)):len,Buffer.alloc(2),payload]);
  }));
  return Buffer.concat([Buffer.from('ID3'),Buffer.from([ver,0,0,...size(body.length)]),body]);
}
(async()=>{
  {
    const {ctx,calls,find}=suite(()=>res([row({artistName:'Другой',syncedLyrics:lrc+' BAD'}),
      row({duration:145,syncedLyrics:lrc+' ALT'}),row({artistName:'Студия, Дуэт'})]));
    const hits=await Promise.all(Array.from({length:8},()=>find()));
    assert.equal(calls.length,1);assert(hits.every(x=>x===hits[0]));
    assert.equal(hits[0].syncedLyrics,lrc);
    ctx.navigator.onLine=false;
    assert.equal((await find()).syncedLyrics,lrc);
    assert.equal(calls.length,1);
    const changed={plainLyrics:'замена с другого устройства'};
    await ctx._lrcPut('студия|проверка',changed);
    assert.equal(await find(),changed);
    for(let i=0;i<35;i++)ctx._lrcRemember('entry'+i,changed);
    assert.equal(vm.runInContext('_lrcHot.size',ctx),24);
    assert(!ctx._lrcPeek('студия|проверка'));
  }
  {
    const {calls,find}=suite(n=>res([n===1?row({artistName:'Чужой'}):row()]));
    assert.equal((await find()).syncedLyrics,lrc);
    assert.equal(calls.length,2);
    assert.equal(new Set(calls).size,calls.length);
    assert.equal(await suite(()=>res([row({artistName:'Другой'})])).find(),null);
    const plainLyrics=Array(8).fill('Строка').join('\n');
    const weak=await suite(()=>res([row({syncedLyrics:'[00:02]Обрывок',plainLyrics})])).find();
    assert.equal(weak.syncedLyrics,'');assert.equal(weak.plainLyrics,plainLyrics);
  }
  {
    let aborted=false;
    const {calls,find}=suite((n,{signal})=>n===1?new Promise((resolve,reject)=>{
      signal.addEventListener('abort',()=>{aborted=true;reject(Error('aborted'));});
    }):res([row()]));
    assert.equal((await find()).syncedLyrics,lrc);
    assert(aborted);assert.equal(calls.length,2);
    const retry=suite(n=>n<3?Promise.reject(Error('offline')):res([row()]));
    await assert.rejects(retry.find());
    assert((await retry.find()).syncedLyrics);
    const limited=suite(()=>({ok:false,status:429,headers:{get:()=> '2'}}));
    await assert.rejects(limited.find());await assert.rejects(limited.find());
    assert.equal(limited.calls.length,1);
  }
  {
    const {ctx,calls,find}=suite(()=>{throw Error('external request');});
    const utf=Buffer.from('\x03rus\0'+lrc);
    const tags=ctx._id3Read(id3([['USLT',utf]],4));
    assert.equal(tags.syncedLyrics,lrc);
    await ctx._lrcImport(track,tags);
    assert.equal((await find()).syncedLyrics,lrc);
    const bytes=Buffer.concat([Buffer.from([1,114,117,115,0,0,255,254]),Buffer.from('Строка','utf16le')]);
    assert.equal(ctx._id3Read(id3([['USLT',bytes]])).plainLyrics,'Строка');
    const chunks=[Buffer.from('\x03rus\x02\x01\0')];
    for(const n of [0,1,2]){
      const stamp=Buffer.alloc(4);stamp.writeUInt32BE(500+3000*n);
      chunks.push(Buffer.from('Строка '+n+'\0'),stamp);
    }
    const sync=ctx._id3Read(id3([['SYLT',Buffer.concat(chunks)]]));
    assert.equal(ctx._lrcParse(sync.syncedLyrics)[2].t,6.5);
    assert(!ctx._id3Read(id3([['USLT',utf]]).subarray(0,40)).syncedLyrics);
    assert.equal(calls.length,0);
  }
  {
    let count=0,max=0;
    const {ctx,find}=suite(async()=>{
      count++;max=Math.max(max,count);await new Promise(r=>setTimeout(r,5));count--;
      return res([row()]);
    });
    ctx.myUsername='first';
    await Promise.all(Array.from({length:15},(_,i)=>find({...track,title:track.title+' ('+i+')'})));
    assert.equal(max,3,'burst import must not start a search for every file at once');
    const k='студия|проверка';
    await ctx._lrcPut(k,{plainLyrics:'Локальный текст'});
    ctx.myUsername='second';ctx.navigator.onLine=false;
    assert.equal(ctx._lrcPeek(k),null);
    await assert.rejects(find(),/Нет сети/);
    ctx.myUsername='first';
    assert.equal((await find()).plainLyrics,'Локальный текст');
  }
  console.log('OK: shared lookup, bounded cache, fallback, artist and duration, offline, cooldown, USLT/LRC/SYLT');
})().catch(err=>{console.error(err);process.exitCode=1;});
