// ════════ «Моя музыка» — личная фонотека ════════
// Треки лежат на устройстве (IndexedDB) и синхронизируются между своими устройствами через облако
// (сервер: /mm/list, /mm/presign, /mm/delete; квота на человека). Другим людям файлы не раздаются:
// в профиле гости слушают 30-секундные отрывки из каталога, полный трек можно только переслать в чате.
const _mm={list:[],loaded:false,used:0,quota:0,q:'',queue:[],qi:-1,up:{},urls:{}};
function _mmLineIcon(d,extra=''){
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/>'+extra+'</svg>';
}
const _MM_ICO={
  note:'<svg viewBox="0 0 24 24"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>',
  cloud:'<svg viewBox="0 0 24 24"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.99 5.99 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM10 17l-3.5-3.5 1.41-1.41L10 14.17l5.18-5.18 1.41 1.41L10 17z"/></svg>',
  cloudDl:'<svg viewBox="0 0 24 24"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.99 5.99 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>',
  phone:'<svg viewBox="0 0 24 24"><path d="M17 1H7c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2zm0 18H7V5h10v14z"/></svg>',
  more:'<svg viewBox="0 0 24 24"><path d="M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path d="M6 5.2c0-1.6 1.7-2.5 3.1-1.7l11 6.8a2 2 0 0 1 0 3.4l-11 6.8A2 2 0 0 1 6 18.8Z"/></svg>',
  pause:'<svg viewBox="0 0 24 24"><rect x="5.1" y="3.8" width="5.1" height="16.4" rx="1.55"/><rect x="13.8" y="3.8" width="5.1" height="16.4" rx="1.55"/></svg>',
  next:'<svg viewBox="0 0 24 24"><path d="M2 6.8c0-1.3 1.4-2 2.45-1.25L12 10.83V6.8c0-1.3 1.4-2 2.45-1.25l7.35 5.18a1.54 1.54 0 0 1 0 2.54l-7.35 5.18A1.56 1.56 0 0 1 12 17.2v-4.03l-7.55 5.28A1.56 1.56 0 0 1 2 17.2Z"/></svg>',
  get prev(){return this.next.replace('<path ','<path transform="translate(24 0) scale(-1 1)" ');},
  shuffle:_mmLineIcon('M3 6h1c6 0 9 12 15 12h2m-3 3 3-3-3-3M3 18h1c2.4 0 4.1-1.8 5.7-4M14.4 9C16 7 17.3 6 19 6h2m-3-3 3 3-3 3'),
  plus:'<svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>',
  lyr:'<svg viewBox="0 0 24 24"><path d="M3 5h12v2H3zm0 4h12v2H3zm0 4h8v2H3zm14-8v8.55A3.5 3.5 0 1 0 19 17V9h3V5h-5z"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>'
};
const _mmAudioRe=/\.(mp3|m4a|aac|ogg|oga|opus|flac|wav)$/i;
const _mmSz=b=>b>=1<<30?(b/(1<<30)).toFixed(1)+' ГБ':Math.max(1,Math.round(b/(1<<20)))+' МБ';

// ── IndexedDB ──
let _mmDbP=null;
function _mmDb(){
  if(_mmDbP)return _mmDbP;
  _mmDbP=new Promise((res,rej)=>{
    const r=indexedDB.open('slon_music_'+myUsername,1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('tr',{keyPath:'id'});};
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);
  });
  return _mmDbP;
}
async function _mmTx(mode,fn){
  const db=await _mmDb();
  return new Promise((res,rej)=>{const t=db.transaction('tr',mode),s=t.objectStore('tr');const r=fn(s);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error);});
}
const _mmGetAll=()=>_mmTx('readonly',s=>s.getAll());
const _mmPutRec=rec=>_mmTx('readwrite',s=>s.put(rec));
const _mmDelRec=id=>_mmTx('readwrite',s=>s.delete(id));
const _mmGetRec=id=>_mmTx('readonly',s=>s.get(id));

// ── загрузка списка: локальные + облачные с других устройств ──
let _mmUserLoaded=null,_mmCloudPromise=null,_mmCloudUser=null,_mmCloudRevision=0,_mmCloudAt=0;
function _mmCloudKey(u){return 'sl_u_'+u+'_mm_cloud_catalog';}
function _mmCloudRead(u){try{const rows=JSON.parse(localStorage.getItem(_mmCloudKey(u))||'[]');return Array.isArray(rows)?rows:[];}catch(e){return [];}}
function _mmCloudMerge(rows){
  const byId=new Map();for(const it of _mm.list){if(it.id)byId.set(it.id,it);if(it.cid)byId.set(it.cid,it);}
  for(const t of rows||[]){
    if(!t||!t.id)continue;
    const it=byId.get(t.id);
    if(it){if(t.url)it.url=t.url;if(!it.coverUrl&&t.coverUrl)it.coverUrl=t.coverUrl;continue;}
    const item={id:t.id,cid:t.id,title:t.title,artist:t.artist,album:t.album,dur:t.dur,size:t.size,mime:t.mime,ts:t.ts,url:t.url,coverUrl:t.coverUrl,local:false};
    _mm.list.push(item);byId.set(t.id,item);
  }
  _mm.list.sort((a,b)=>(b.ts||0)-(a.ts||0));
}
function _mmCloudRefresh(u){
  if(_mmCloudPromise&&_mmCloudUser===u)return _mmCloudPromise;
  if(typeof _apiToken!=='function'||!_apiToken()||navigator.onLine===false)return Promise.resolve();
  _mmCloudUser=u;const revision=_mmCloudRevision;
  const request=(async()=>{
    let timeout;
    try{
      const d=await Promise.race([api('/mm/list'),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Тайм-аут медиатеки')),8000);})]);
      if(myUsername!==u||_mmUserLoaded!==u||revision!==_mmCloudRevision)return;
      if(!Array.isArray(d.tracks))return;
      const rows=d.tracks;
      _mm.videoSearch=d.videoSearch===true;
      _mmCloudAt=Date.now();
      const available=new Set(rows.map(t=>t&&t.id));
      _mm.list=_mm.list.filter(it=>it.local||!it.cid||available.has(it.cid));
      _mm.used=d.used||0;_mm.quota=d.quota||0;
      const t0=rows.find(t=>t&&t.url&&t.id&&t.url.endsWith(t.id));if(t0)_mm.base=t0.url.slice(0,-t0.id.length);
      try{localStorage.setItem(_mmCloudKey(u),JSON.stringify(rows));}catch(e){console.warn('music catalog cache:',e);}
      const count=_mm.list.length;
      _mmCloudMerge(rows);
      if(_mm.list.length>count)setTimeout(()=>{if(myUsername===u)_lrcPrefetchAll();},100);
      for(const it of _mm.list)if(it.local&&!it.cid&&!it.noCloud)_mmUpload(it.id);
      try{_plRemap();}catch(e){}
      if(typeof _mmPaint==='function')_mmPaint();
      setTimeout(()=>{if(myUsername===u)_mmSyncAll();},500);
    }catch(e){}finally{clearTimeout(timeout);}
  })();
  _mmCloudPromise=request;request.finally(()=>{if(_mmCloudPromise===request){_mmCloudPromise=null;_mmCloudUser=null;}});
  return request;
}
async function _mmLoad(force){
  if(_mmUserLoaded!==myUsername){_mmDbP=null;_mm.list=[];_mm.loaded=false;_mmUserLoaded=myUsername;_mm.videoSearch=false;_mm.base='';_mmCloudAt=0;}
  if(_mm.loaded&&!force)return _mm.list;
  const user=myUsername,local=await _mmGetAll().catch(()=>[]);
  if(user!==myUsername||_mmUserLoaded!==user)return _mm.list;
  _mm.list=local.map(r=>_mmItem(r));
  _mmCloudMerge(_mmCloudRead(user));
  _mm.loaded=true;
  if(typeof _mxWarmArtists==='function')_mxWarmArtists(_mm.list);
  setTimeout(_mmCovFill,500);
  setTimeout(_lrcPrefetchAll,1500);
  setTimeout(_mmSyncAll,2500);
  try{_plRemap();}catch(e){}
  _mmCloudRefresh(user);
  return _mm.list;
}
function _mmItem(r){
  if(r.cover&&!_mm.urls['c'+r.id])_mm.urls['c'+r.id]=URL.createObjectURL(r.cover);
  return {id:r.id,cid:r.cid||'',title:r.title,artist:r.artist,album:r.album||'',dur:r.dur||0,size:r.size||0,mime:r.mime,ts:r.ts,
    coverUrl:_mm.urls['c'+r.id]||r.coverUrl||'',url:r.url||'',local:!!r.audio,noCloud:!!r.noCloud};
}
const _mmFind=id=>_mm.list.find(x=>x.id===id||x.cid===id)||Object.values(_mmFam.of).flat().find(x=>x.id===id);

// ── добавление файлов ──
function _mmPick(){
  const i=document.createElement('input');i.type='file';i.multiple=true;i.accept='audio/*,.mp3,.m4a,.ogg,.flac,.wav,.opus';
  i.onchange=async()=>{const fs=[...(i.files||[])];if(!fs.length)return;
    let n=0;for(const f of fs){_mmSay('Добавляем '+(++n)+' из '+fs.length+'…');try{await _mmAddBlob(f,f.name);}catch(e){toast(f.name+': '+(e.message||'не удалось'));}}
    _mmSay('');toast(fs.length===1?'Трек добавлен':'Добавлено треков: '+fs.length);};
  i.click();
}
// Лишнее из названий: «De Jure (hitmos.fm)» → «De Jure». Вырезаем скобки с сайтами и «скачать/mp3»,
// голые адреса сайтов и www. «(feat. …)», «(prod. …)», «(Remix)» и прочее настоящее — оставляем.
const _MM_JUNK_TLD='fm|net|com|ru|org|me|su|cc|io|pro|biz|info|club|online|site|xyz|to|tv|top|live|music|mp3|uk|ua|kz|by|co|cx|ws|la|in|vip|fun|space|store|link';
const _MM_JUNK_RE=new RegExp('\\b(?:www\\.)?[a-z0-9][a-z0-9-]*\\.(?:'+_MM_JUNK_TLD+')\\b','i');
const _MM_JUNK_WORDS=/скачать|скачай|download|бесплатно|\bfree\b|\bmp3\b|hitmos|hitmo|muzofond|zaycev|musify|lightaudio|drivemusic|mp3party|patefon|primemusic|muzati|zvukm|xn--|vk\.com|t\.me/i;
function _mmClean(s){
  let x=String(s||'');
  // скобки целиком, если внутри сайт или «скачать/mp3»
  x=x.replace(/\s*[\(\[\{]([^\)\]\}]*)[\)\]\}]/g,(m,inner)=>_MM_JUNK_RE.test(inner)||_MM_JUNK_WORDS.test(inner)?'':m);
  // голые адреса и хвосты «| hitmos.fm», «- muzofond.fm»
  x=x.replace(new RegExp('\\s*[|\\-–—_~•·]*\\s*(?:https?:\\/\\/)?(?:www\\.)?[a-z0-9][a-z0-9-]*\\.(?:'+_MM_JUNK_TLD+')(?:\\/\\S*)?','gi'),'');
  x=x.replace(/(?:\s*\(\d{1,2}\))+\s*$/,'');               // «(1)» — повторное скачивание файла
  x=x.replace(/_/g,' ').replace(/\s{2,}/g,' ').replace(/^[\s\-–—|•·.,]+|[\s\-–—|•·.,]+$/g,'').trim();
  return x||String(s||'').trim();
}
// уже добавленные треки — чистим один раз (на устройстве и в облаке)
async function _mmCleanAll(){
  for(const it of _mm.list){
    if(it.friend)continue;
    const t=_mmClean(it.title),a=_mmClean(it.artist),al=_mmClean(it.album);
    if(t===it.title&&a===it.artist&&al===(it.album||''))continue;
    it.title=t;it.artist=a;it.album=al;
    try{const rec=await _mmGetRec(it.id);if(rec){rec.title=t;rec.artist=a;rec.album=al;await _mmPutRec(rec);}}catch(e){}
    if(it.cid&&typeof _apiToken==='function'&&_apiToken())api('/mm/meta',{id:it.cid,title:t,artist:a,album:al}).catch(()=>{});
  }
  _mmPaint();
}
async function _mmAddBlob(blob,name){
  const mime=blob.type&&blob.type.startsWith('audio/')?blob.type:(/\.m4a$/i.test(name)?'audio/mp4':/\.ogg|\.oga|\.opus$/i.test(name)?'audio/ogg':/\.flac$/i.test(name)?'audio/flac':/\.wav$/i.test(name)?'audio/wav':'audio/mpeg');
  const tags=_id3Read(await blob.slice(0,Math.min(blob.size,2*1024*1024)).arrayBuffer());
  const base=String(name||'').replace(/\.[^.]+$/,''),m=base.split(/\s+[-–—]\s+/);
  const title=(_mmClean(tags.title||(m[1]||base))||'Без названия').slice(0,200),artist=_mmClean(tags.artist||(m[1]?m[0]:'')).slice(0,200);
  tags.album=_mmClean(tags.album||'');
  const dup=_mm.list.find(x=>x.title===title&&x.artist===artist&&Math.abs((x.size||0)-blob.size)<1024);
  if(dup)return dup;
  const audio=blob.type===mime?blob:new Blob([blob],{type:mime});
  const meta={title,artist,album:tags.album};
  const duration=_pxDur(audio).then(d=>meta.dur=d);
  _lrcImport(meta,tags).catch(()=>{});
  const cover=tags.cover?await _pxCoverJpeg(tags.cover):null;
  const rec={id:'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),cid:'',title,artist,album:tags.album||'',dur:await duration,size:audio.size,mime,cover,audio,ts:Date.now()};
  await _mmPutRec(rec);
  await _mmLoad();
  const it=_mmItem(rec);_mm.list=[it,..._mm.list.filter(x=>x.id!==it.id)];
  _mmPaint();_mmUpload(rec.id);
  return it;
}
async function _mmAddTrackBlob({ title, artist, coverUrl, audioBlob, dur }){
  const mime=audioBlob.type&&audioBlob.type.startsWith('audio/')?audioBlob.type:'audio/mpeg';
  const t=_mmClean(title||'Без названия').slice(0,200),a=_mmClean(artist||'').slice(0,200);
  const existing=_mm.list.find(x=>x.title.toLowerCase()===t.toLowerCase()&&x.artist.toLowerCase()===a.toLowerCase());
  if(existing)return existing;
  _lrcFind({title:t,artist:a,dur}).catch(()=>{});
  let cover=null;
  if(coverUrl){
    try{
      const cr=await fetch(coverUrl);
      if(cr.ok)cover=await _pxCoverJpeg(await cr.blob());
    }catch(e){}
  }
  const audio=audioBlob.type===mime?audioBlob:new Blob([audioBlob],{type:mime});
  const rec={id:'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),cid:'',title:t,artist:a,album:'',dur:dur||(await _pxDur(audio)),size:audio.size,mime,cover,audio,ts:Date.now()};
  await _mmPutRec(rec);
  await _mmLoad();
  const it=_mmItem(rec);_mm.list=[it,..._mm.list.filter(x=>x.id!==it.id)];
  _mmPaint();_mmUpload(rec.id);
  return it;
}

// ── облако ──
async function _mmUpload(id){
  if(_mm.up[id]!=null||typeof _apiToken!=='function'||!_apiToken())return;
  const rec=await _mmGetRec(id).catch(()=>null);if(!rec||rec.cid||!rec.audio)return;
  _mm.up[id]=0;_mmPaint();
  try{
    const d=await api('/mm/presign',{size:rec.size,mime:rec.mime,title:rec.title,artist:rec.artist,album:rec.album,dur:rec.dur,cover:!!rec.cover});
    await _pxPut(d.put,rec.audio,p=>{_mm.up[id]=p;_mmRowUp(id);});
    if(rec.cover&&d.putCover){try{await _pxPut(d.putCover,rec.cover);}catch(e){}}
    rec.cid=d.id;await _mmPutRec(rec);
    const it0=_mmFind(id);if(it0)it0.cid=d.id;try{_plRemap();}catch(e){}
    const it=_mmFind(id);if(it)it.cid=d.id;_mm.used+=rec.size;
  }catch(e){
    if(e.code==='quota'){rec.noCloud=true;await _mmPutRec(rec);const it=_mmFind(id);if(it)it.noCloud=true;toast(e.message);}
  }
  delete _mm.up[id];_mmPaint();
}
// ссылка для воспроизведения: с устройства, иначе из облака (и сохраняем на устройство)
async function _mmSrc(it){
  const rec=await _mmGetRec(it.id).catch(()=>null);
  if(rec&&rec.audio){if(!_mm.urls['a'+it.id])_mm.urls['a'+it.id]=URL.createObjectURL(rec.audio);return _mm.urls['a'+it.id];}
  if(it.url){if(!it.friend)_mmCache(it);return it.url;}
  throw new Error('Трека нет ни на устройстве, ни в облаке');
}
const _mmCaching=new Set();
async function _mmCache(it){
  if(_mmCaching.has(it.id))return;_mmCaching.add(it.id);
  try{
    const r=await fetch(it.url);if(!r.ok)throw new Error("http "+r.status);const b=await r.blob();
    let cover=null;if(it.coverUrl){try{cover=await (await fetch(it.coverUrl)).blob();}catch(e){}}
    await _mmPutRec({id:it.id,cid:it.cid,title:it.title,artist:it.artist,album:it.album,dur:it.dur,size:b.size,mime:it.mime||b.type,cover,audio:new Blob([b],{type:it.mime||b.type}),ts:it.ts});
    it.local=true;_mmPaint();
  }catch(e){}
  _mmCaching.delete(it.id);
}

// ── воспроизведение (через общий плеер профиля — работает караоке) ──
const _mmTr=it=>({id:'mm_'+it.id,src:'file',url:'',title:it.title,artist:it.artist,cover:it.coverUrl||'',dur:it.dur,mm:it.id});
async function _mmPlay(id,list){
  const it=_mmFind(id);if(!it)return;
  if(!_mm.fromHist&&_mm.cur&&_mm.cur.mm&&_mm.cur.mm!==id){_mm.hist.push(_mm.cur.mm);if(_mm.hist.length>200)_mm.hist.shift();}
  _mm.fromHist=false;
  if(list&&_mm.src==null)_mm.src='lib';
  if(list){_mm.queue=list;_mm.qi=list.indexOf(id);}
  else if(!_mm.queue.includes(id)){_mm.queue=_mmFiltered().map(x=>x.id);_mm.qi=_mm.queue.indexOf(id);}
  else _mm.qi=_mm.queue.indexOf(id);
  if(_pxAudio&&_pxAudioId==='mm_'+id){if(_pxAudio.paused)_pxAudio.play().catch(()=>{});else _pxAudio.pause();return;}
  try{const tr=_mmTr(it);_fpWarmQueue(tr);tr.url=await _mmSrc(it);_mm.cur=tr;
    if($('pxKara')){_pxAudio?.pause();const lp=_pxLyrics(tr);$('pxKara')?.classList.add('swap');await Promise.race([lp,new Promise(r=>setTimeout(r,12000))]);}
    await _pxPlay(tr,null);_mmHook();}
  catch(e){toast(e.message||'Не удалось включить');}
  _mmBar();_mmPaint();
}
function _mmToggle(){if(!_pxAudio||!_mm.cur)return;if(_pxAudio.paused)_pxAudio.play().catch(()=>{});else _pxAudio.pause();}
function _mmStep(d){
  if(!_mm.queue.length)return;
  if(d<0&&_pxAudio&&_pxAudio.currentTime>4){_pxAudio.currentTime=0;return;}
  const cur=_mm.queue[_mm.qi];
  if(_mm.shuffle){
    if(d<0){const prev=_mm.hist.pop();if(prev){_mm.fromHist=true;_mmPlay(prev,_mm.queue);}return;}
    _mm.played=_mm.played||new Set();if(cur)_mm.played.add(cur);
    let left=_mm.queue.filter(x=>!_mm.played.has(x));
    if(!left.length){_mm.played=new Set(cur?[cur]:[]);left=_mm.queue.filter(x=>x!==cur);}   // круг пройден — заново
    if(!left.length){_pxAudio?.pause();return;}
    _mmPlay(left[Math.floor(Math.random()*left.length)],_mm.queue);return;
  }
  const i=_mm.qi+d;if(i<0||i>=_mm.queue.length){if(d>0){_pxAudio?.pause();}return;}
  _mmPlay(_mm.queue[i],_mm.queue);
}
// «Перемешать» — режим, а не кнопка запуска: включает случайный порядок для следующих треков
_mm.shuffle=(()=>{try{return localStorage.getItem('sl_mm_shuf')==='1';}catch(e){return false;}})();_mm.hist=[];
function _mmShufToggle(){
  _mm.shuffle=!_mm.shuffle;_mm.played=new Set();
  try{localStorage.setItem('sl_mm_shuf',_mm.shuffle?'1':'0');}catch(e){}
  toast(_mm.shuffle?'Перемешивание включено':'Перемешивание выключено');_mmPlayBtns();
}
// кнопка «Слушать» ↔ «Пауза» у того списка, который сейчас играет
function _mmPlayBtns(){
  const playing=!!(_mm.cur&&_pxAudio&&!_pxAudio.paused&&String(_pxAudioId)===_mm.cur.id);
  document.querySelectorAll('[data-mmsrc]').forEach(b=>{
    const on=playing&&_mm.src===b.dataset.mmsrc,st=on?'p':'l';
    if(b.dataset.st!==st){
      if(b.dataset.st&&!_reduceMotion.matches&&!document.body.classList.contains('perf-noanim'))
        b.animate?.([{transform:'scale(.92)'},{transform:'scale(1)'}],{duration:160,easing:'ease-out'});
      b.dataset.st=st;
      b.innerHTML=on?_MM_ICO.pause+' Пауза':_MM_ICO.play+(_mm.src===b.dataset.mmsrc&&_mm.cur?' Продолжить':' Слушать');}
  });
  document.querySelectorAll('.mm-shuf').forEach(b=>b.classList.toggle('on',!!_mm.shuffle));
}
// нажали «Слушать»: этот список уже играет — пауза/продолжить; иначе — с начала (или со случайного, если перемешивание)
function _mmSrcPlay(src,ids){
  if(!ids.length)return;
  if(_mm.src===src&&_mm.cur&&_pxAudio&&String(_pxAudioId)===_mm.cur.id){if(_pxAudio.paused)_pxAudio.play().catch(()=>{});else _pxAudio.pause();return;}
  _mm.src=src;_mm.played=new Set();_mm.hist=[];
  _mmPlay(_mm.shuffle?ids[Math.floor(Math.random()*ids.length)]:ids[0],ids);
}
function _mmShuffle(){_mmShufToggle();}

let _mmHooked=null;
function _mmHook(){
  if(!_pxAudio||_mmHooked===_pxAudio)return;_mmHooked=_pxAudio;
  _pxAudio.addEventListener('ended',()=>{if(String(_pxAudioId).startsWith('mm_'))_mmStep(1);});
  ['play','pause','ended'].forEach(ev=>_pxAudio.addEventListener(ev,()=>{_mmBar();_mmPaintPlay();}));
  for(const ev of ['timeupdate','playing','waiting','ratechange','seeking','seeked','durationchange'])_pxAudio.addEventListener(ev,_mmBarProg);
  if(typeof _fadeBind==='function')_fadeBind(_pxAudio);
  if('mediaSession' in navigator){
    const ms=navigator.mediaSession,h=(a,f)=>{try{ms.setActionHandler(a,f);}catch(e){}};
    h('play',()=>_pxAudio?.play().catch(()=>{}));h('pause',()=>_pxAudio?.pause());
    h('nexttrack',()=>_islStep(1));h('previoustrack',()=>_islStep(-1));
    h('seekto',d=>{if(_pxAudio&&d&&isFinite(d.seekTime)){_pxAudio.currentTime=d.seekTime;_msPos(true);}});
    h('seekbackward',d=>{if(_pxAudio)_pxAudio.currentTime=Math.max(0,_pxAudio.currentTime-((d&&d.seekOffset)||10));});
    h('seekforward',d=>{if(_pxAudio)_pxAudio.currentTime=Math.min(_pxAudio.duration||1e9,_pxAudio.currentTime+((d&&d.seekOffset)||10));});
    ['play','pause'].forEach(ev=>_pxAudio.addEventListener(ev,()=>{try{ms.playbackState=_pxAudio.paused?'paused':'playing';}catch(e){}_msPos(true);}));
  }
  ['play','pause','seeked','loadedmetadata'].forEach(ev=>_pxAudio.addEventListener(ev,()=>_nmSync()));
}
function _mmMediaSession(tr){
  if(!('mediaSession' in navigator)||!tr)return;
  try{navigator.mediaSession.metadata=new MediaMetadata({title:tr.title||'',artist:tr.artist||'',artwork:tr.cover?[{src:tr.cover,sizes:'300x300',type:'image/jpeg'}]:[]});}catch(e){}
}
// ════════ «Остров» сверху — плеер для всего, что играет (моя музыка, трек из чата, профиль) ════════
// В компактном состоянии видны обложка и волна. При раскрытии доступны
// перемотка и переключение. Обложка открывает полный плеер.
let _islTr=null,_islOpen=false;
const _islMotion=matchMedia('(prefers-reduced-motion:reduce)');
{const f=_pxPlay;_pxPlay=async function(tr){const r=await f.apply(this,arguments);if(tr&&_pxAudio&&String(_pxAudioId)===String(tr.id)){_islTr=tr;_mmHook();_isl();}return r;};}
const _islQueue=()=>_mm.cur&&_islTr&&_islTr.id===_mm.cur.id&&_mm.queue.length>1;
function _musicPlayIcon(b,playing){
  if(!b||b.dataset.pl===String(playing))return;
  b.dataset.pl=String(playing);
  b.setAttribute('aria-label',playing?'Пауза':'Играть');
  b.innerHTML=playing?_MM_ICO.pause:_MM_ICO.play;
}
// Для кнопки и волны используем цвет уже загруженной миниатюры.
// Не запрашиваем обложку повторно и не меняем реальную скорость звука.
function _setMusicPalette(host,p){
  for(const key of ['tone','fill']){
    if(p)host.style.setProperty('--play-'+key,p[key]);
    else host.style.removeProperty('--play-'+key);
  }
}
function _musicTone(host,cover){
  if(host._toneSrc===cover)return;
  host._toneSrc=cover;
  _setMusicPalette(host,null);
  if(!cover||(!_covColC.has(cover)&&!/^(?:data:image\/|blob:)/.test(cover)))return;
  _covPalette(cover).then(p=>{
    if(p&&host.isConnected&&host._toneSrc===cover)_setMusicPalette(host,p);
  });
}
const _islWave='<span class="isl-eq" aria-hidden="true">'+[.44,.78,.55,1,.73,.46,.86,.54,.32].map((h,i)=>
  '<i style="--level:'+h+';animation-delay:-'+((i*3)%11)*.075+'s"></i>').join('')+'</span>';
function _islLikePaint(){
  const b=$('islLike');if(!b)return;
  const item=_islTr?.mm?_mmFind(_islTr.mm):null,liked=!!item&&_mxLiked(item);
  b.style.visibility=item?'visible':'hidden';
  b.innerHTML=liked?_MX_ICO.heart:_MX_ICO.heartO;
  b.setAttribute('aria-pressed',String(liked));
  b.title=liked?'Убрать из любимых':'В любимые';
}
function _islPlace(w){
  if(!w.isConnected)return;
  const pane=$('chatPane'),wide=!_mobPl()&&pane&&!$('sidebar')?.classList.contains('mx-fullscreen-active');
  const rect=wide?pane.getBoundingClientRect():null;
  const center=rect?.width?rect.x+rect.width/2:innerWidth/2;
  w.style.setProperty('--isl-center',Math.round(center*2)/2+'px');
  w.style.setProperty('--isl-span',Math.max(0,Math.floor((rect?.width||innerWidth)-20))+'px');
}
function _islRemove(w){
  clearTimeout(w._byeT);_progressStop(w);
  w._layout?.disconnect();w._morph?.cancel();
  document.removeEventListener('pointerdown',_islOutside,true);
  $('chatPane')?.classList.remove('has-island');
  w.remove();
}
function _islMount(){
  const w=document.createElement('div');
  w.id='slIsl';w.className='sl-isl isl-enter';
  w.onclick=e=>{
    // Состояние могло поменяться в обработчике кнопки. Старый SVG
    // уже отсоединён, а путь исходного события сохраняется до всплытия.
    if(e.composedPath().some(part=>part.matches?.('button,input')))return;
    if(_islOpen){_islCollapse();return;}
    _islOpen=true;_isl();
  };
  w.onkeydown=e=>{
    if(_islOpen&&e.key==='Escape'){e.preventDefault();_islCollapse();w.focus();}
    else if(e.target===w&&!_islOpen&&(e.key==='Enter'||e.key===' ')){e.preventDefault();w.click();}
  };
  document.body.appendChild(w);
  $('chatPane')?.classList.add('has-island');
  document.addEventListener('pointerdown',_islOutside,true);
  _islPlace(w);
  if(typeof ResizeObserver==='function'&&$('chatPane')){
    w._layout=new ResizeObserver(()=>_islPlace(w));
    w._layout.observe($('chatPane'));
  }
  return w;
}
function _islMorph(w,from){
  // Один переход между двумя готовыми раскладками. Во время движения
  // не меняем размеры текста, линзы и зоны нажатия на каждом кадре.
  w._morph?.cancel();
  // При возврате стекла не запускаем заново появление из нулевой прозрачности.
  w._morph=null;w.classList.remove('isl-morph','isl-enter');
  if(!from?.width||!w.animate||document.body.classList.contains('perf-noanim')||_islMotion.matches)return;
  const to=w.getBoundingClientRect();
  if(!to.width||!to.height)return;
  const open=w.classList.contains('open'),sx=from.width/to.width,sy=from.height/to.height;
  const r=Math.min(from.height/2,open?21:38);
  const duration=open?335:270;
  w.classList.add('isl-morph');
  const flight=w._morph=w.animate([
    {transform:'translateX(-50%) scale('+sx+','+sy+')',borderRadius:r/sx+'px / '+r/sy+'px'},
    {transform:'translateX(-50%) scale(1,1)',borderRadius:(open?38:21)+'px'}
  ],{duration,easing:'cubic-bezier(.2,.8,.2,1)'});
  flight.onfinish=flight.oncancel=()=>{
    if(w._morph!==flight)return;
    w._morph=null;w.classList.remove('isl-morph');
  };
  for(const item of w.children)item.animate([{opacity:0,transform:'translateY(-3px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:166,delay:open?96:76,fill:'backwards',easing:'ease-out'});
}
function _isl(){
  const on=_islTr&&_pxAudio&&String(_pxAudioId)===String(_islTr.id)&&
    (!_pxAudio.paused||_pxAudio.currentTime>0||$('slIsl')?.dataset.track===String(_islTr.id)||$('mmMini')?.dataset.id===String(_islTr.id));
  _fpWarmQueue(on?_islTr:null);
  let w=$('slIsl');
  if(_mobPl()&&!_mobChat()){if(w)_islRemove(w);_islOpen=false;_mini(on);return;}
  const m=$('mmMini');
  document.body.classList.remove('mm-mini-on');
  if(m&&on&&_mobPl()){
    if(!m.classList.contains('suck')){
      _progressStop(m);m.classList.add('suck');clearTimeout(m._t);
      m._t=setTimeout(()=>m.remove(),420);
    }
  }else if(m){_progressStop(m);m.remove();}
  if(!on){if(w&&!w.classList.contains('bye')){w.classList.add('bye');clearTimeout(w._byeT);w._byeT=setTimeout(()=>{if(w.classList.contains('bye'))_islRemove(w);},250);}return;}
  if(!w)w=_islMount();
  clearTimeout(w._byeT);w.classList.remove('bye');
  const t=_islTr,pl=!_pxAudio.paused,q=_islQueue(),key=[t.id,_islOpen,q].join('|');
  const from=w.classList.contains('open')!==_islOpen?w.getBoundingClientRect():null;
  w.classList.toggle('open',_islOpen);w.classList.toggle('playing',pl);
  const changed=w.dataset.track!==String(t.id)||w._toneSrc!==t.cover;
  if(w.dataset.k!==key||changed){
    _progressStop(w);
    w.dataset.k=key;w.dataset.track=String(t.id);
    w.tabIndex=_islOpen?-1:0;
    w.setAttribute('role',_islOpen?'group':'button');
    w.setAttribute('aria-label',(_islOpen?'Сейчас играет':'Развернуть плеер')+' · '+(t.title||'Музыка'));
    const cv=t.cover?`<img src="${esc(t.cover)}" alt="">`:`<span class="mm-cv-none">${_MM_ICO.note}</span>`;
    w.setAttribute('aria-expanded',String(_islOpen));
    w.title=_islOpen?'':(t.title||'Музыка')+(t.artist?' · '+t.artist:'');
    w.innerHTML=_islOpen?`<div class="isl-top">
        <button class="isl-expand" onclick="_islCollapse();_fpOpen()" title="Открыть плеер">${cv}
          <span class="isl-t"><b>${esc(t.title||'')}</b><span>${esc(t.artist||'')}</span></span></button>
        <button class="isl-fold" onclick="_islCollapse()" title="Свернуть" aria-label="Свернуть">${_islWave}</button></div>
      <div class="isl-prog"><span id="islT">0:00</span><div class="isl-track"><div class="isl-rail"><i class="isl-progress-ink"></i></div><input type="range" aria-label="Перемотка" id="islR" min="0" max="1000" value="0" oninput="_islSeek(this.value)"></div><span id="islD">0:00</span></div>
      <div class="isl-ctl">
        <button id="islLike" onclick="_islTr?.mm&&_mxLike(_islTr.mm)"></button>
        <button aria-label="Предыдущий трек" onclick="_islStep(-1)"${q?'':' class="dim"'}>${_MM_ICO.prev}</button>
        <button class="isl-pp" onclick="_islToggle()"></button>
        <button aria-label="Следующий трек" onclick="_islStep(1)"${q?'':' class="dim"'}>${_MM_ICO.next}</button>
        <button class="isl-ly" onclick="_islCollapse();_fpOpen();if(!_fpLyOn)_fpLyToggle()" title="Текст песни">${_MX_ICO.lyrics}</button>
      </div>`
    :cv+_islWave;
    _musicTone(w,t.cover);
    if(_islOpen)_islLikePaint();
    if(from)_islMorph(w,from);
    if(changed)_mmMediaSession(t);
  }
  if(_islOpen)_musicPlayIcon(w.querySelector('.isl-pp'),pl);
  if($('mmFp'))_fpPaint();
  _islProg();
}
function _islProg(){
  if(!_pxAudio)return;
  _miniProg();_fpProg();_msPos();const d=_pxAudio.duration,t=_pxAudio.currentTime;
  _musicProgress('isl',t,d);
  if(_islOpen)_progressInk($('islR')?.parentNode.querySelector('i'));
}
// Размер зоны захвата не зависит от толщины нарисованной дорожки.
// Во время перетягивания ползунок — источник позиции, в том числе у Media3.
function _musicProgress(prefix,t,d){
  const r=$(prefix+'R');if(!r)return;
  const known=Number.isFinite(d)&&d>0;
  if(r.disabled===known)r.disabled=!known;
  if(!r.matches(':active')){
    const next=known&&Number.isFinite(t)?Math.max(0,Math.min(1000,Math.round(t/d*1000))):0;
    if(r.valueAsNumber!==next)r.value=next;
  }
  const pos=r.value/10+'%';
  if(r.style.getPropertyValue('--p')!==pos)r.style.setProperty('--p',pos);
  const a=$(prefix+'T'),b=$(prefix+'D'),now=_rcFmt(known&&r.matches(':active')?r.value*d:(t||0)*1000);
  const end=known?_rcFmt(d*1000):'–:––';
  const display=known&&prefix==='isl'?'−'+_rcFmt(Math.max(0,d-t)*1000):end;
  if(a&&a.textContent!==now)a.textContent=now;
  if(b&&b.textContent!==display)b.textContent=display;
  const label=known?now+' из '+end:now;
  if(r.getAttribute('aria-valuetext')!==label)r.setAttribute('aria-valuetext',label);
}
function _islSeek(v){if(_pxAudio&&isFinite(_pxAudio.duration)){_pxAudio.currentTime=v/1000*_pxAudio.duration;_islProg();}}
function _islToggle(){if(!_pxAudio)return;if(_pxAudio.paused)_pxAudio.play().catch(()=>{});else _pxAudio.pause();}
function _islStep(d){if(_islQueue())_mmStep(d);else if(_pxAudio){_pxAudio.currentTime=d<0?0:(_pxAudio.duration||0);}}
function _islOutside(e){if(_islOpen&&!e.target.closest('#slIsl,#pxKara'))_islCollapse();}
function _islCollapse(){
  if(!_islOpen)return;
  _islOpen=false;_isl();
}
function _islClose(){setTimeout(_nmSync,0);_islOpen=false;_pxAudio?.pause();try{_pxAudio.currentTime=0;}catch(e){}_islTr=null;_mm.cur=null;_isl();_mmPaintPlay();_pxBtns();}
function _mmBar(){_isl();}
function _mmBarProg(){_islProg();}
function _mmStop(){_islClose();}

// ── страница «Моя музыка» в настройках ──
{const f=_spRender;_spRender=function(){
  const r=f.apply(this,arguments);
  try{
    const body=$('spBody'),wal=body?.querySelector('.wal-row');
    if(body&&!body.querySelector('.mm-row')){
      const row=`<div class="sp-row mm-row" onclick="_spMusic()"><div class="sp-ico mm-row-ico">${_MM_ICO.note}</div>
        <div class="sp-row-txt"><div class="sp-row-title">Моя музыка</div></div><div class="sp-row-val mm-row-n"></div></div>`;
      if(wal)wal.insertAdjacentHTML('afterend',row);else body.querySelector('.sp-card')?.insertAdjacentHTML('afterend',`<div class="sp-card">${row}</div>`);
      _mmLoad().then(l=>{const n=body.querySelector('.mm-row-n');if(n)n.textContent=l.length||'';}).catch(()=>{});
    }
    if(!_spRender._mmRetry){_spRender._mmRetry=1;[300,1000,2500].forEach(ms=>setTimeout(()=>{const b=$('spBody');if(b&&!b.querySelector('.mm-row')){const w=b.querySelector('.wal-row'),row=`<div class="sp-row mm-row" onclick="_spMusic()"><div class="sp-ico mm-row-ico">${_MM_ICO.note}</div><div class="sp-row-txt"><div class="sp-row-title">Моя музыка</div></div><div class="sp-row-val mm-row-n"></div></div>`;if(w)w.insertAdjacentHTML('afterend',row);else b.querySelector('.sp-card')?.insertAdjacentHTML('afterend',`<div class="sp-card">${row}</div>`);}if(ms===2500)_spRender._mmRetry=0;},ms));}
  }catch(e){console.warn('[mm] sp',e);}
  return r;
};}
function _mmSay(t){const e=$('mmSay');if(e){e.textContent=t;e.style.display=t?'':'none';}}
function _mmFiltered(){
  const q=_mm.q.trim().toLowerCase();
  return q?_mm.list.filter(x=>(x.title+' '+x.artist+' '+x.album).toLowerCase().includes(q)):_mm.list;
}
function _mmStatus(it){
  if(_mm.up[it.id]!=null)return `<span class="mm-st up" title="Загружается в облако">${_mm.up[it.id]}%</span>`;
  if(it.local&&it.cid)return `<span class="mm-st ok" title="На устройстве и в облаке">${_MM_ICO.cloud}</span>`;
  if(!it.local)return `<span class="mm-st cl" title="В облаке — скачается при прослушивании">${_MM_ICO.cloudDl}</span>`;
  return `<span class="mm-st lo" title="${it.noCloud?'Облако заполнено — только на этом устройстве':'Только на этом устройстве'}">${_MM_ICO.phone}</span>`;
}
function _mmPaint(){
  _mmPlsPaint();
  const box=$('mmList');if(!box)return;
  const l=_mmFiltered();
  const c=$('mmCloud');
  if(c)c.innerHTML=_mm.list.length?`<span>${_mm.list.length} ${_mmPlural(_mm.list.length)}</span>`+(_mm.quota?`<span>Облако: ${_mmSz(_mm.used)} из ${_mmSz(_mm.quota)}</span><div class="mm-cloud-bar"><i style="width:${Math.min(100,_mm.used/_mm.quota*100).toFixed(1)}%"></i></div>`:''):'';
  if(l.length)_uiRows(box,l,it=>`<div class="mm-tr${_pxAudioId==='mm_'+it.id&&_pxAudio&&!_pxAudio.paused?' cur':''}" data-mm="${esc(it.id)}" onclick="_mm.src='lib';_mmPlay('${esc(it.id)}',_mmFiltered().map(x=>x.id))">
      ${it.coverUrl?`<img src="${esc(it.coverUrl)}" alt="" loading="lazy">`:`<span class="mm-cv-none">${_MM_ICO.note}</span>`}
      <div class="mm-tr-t"><b>${esc(it.title)}</b><span>${esc(it.artist||'Неизвестный исполнитель')}${it.dur?' · '+_rcFmt(it.dur*1000):''}</span></div>
      ${_mmStatus(it)}
      <button class="px-mini" onclick="event.stopPropagation();_mmMenu('${esc(it.id)}')" title="Ещё">${_MM_ICO.more}</button></div>`,62);
  else box.innerHTML=`<div class="px-empty">${_mm.list.length?'Ничего не нашли':'Здесь пока пусто. Добавь свои mp3 — они будут на всех твоих устройствах.'}</div>`;
  _mmPaintPlay();
}
function _mmRowUp(id){const s=document.querySelector(`.mm-tr[data-mm="${CSS.escape(id)}"] .mm-st`);if(s&&_mm.up[id]!=null)s.textContent=_mm.up[id]+'%';}
function _mmPaintPlay(){_mmPlayBtns();document.querySelectorAll('.mm-tr').forEach(r=>r.classList.toggle('cur',_pxAudioId==='mm_'+r.dataset.mm&&_pxAudio&&!_pxAudio.paused));}
const _mmPlural=n=>{const a=n%10,b=n%100;return a===1&&b!==11?'трек':a>=2&&a<=4&&(b<12||b>14)?'трека':'треков';};

// ── меню трека ──
function _mmMenu(id){
  const it=_mmFind(id);if(!it)return;
  _pxSheet(`<div class="mm-sh-hd">${it.coverUrl?`<img src="${esc(it.coverUrl)}" alt="">`:`<span class="mm-cv-none">${_MM_ICO.note}</span>`}<div class="mm-tr-t"><b>${esc(it.title)}</b><span>${esc(it.artist)}</span></div></div>
    <div class="mm-acts">
      <button onclick="_pxSheetClose();_mmLyrics('${esc(id)}')">Текст песни</button>
      <button onclick="_mmPlAddPick('${esc(id)}')">Добавить в плейлист</button>
      <button onclick="_pxSheetClose();_mmToProfile(['${esc(id)}'])">Добавить в плейлист профиля</button>
      <button onclick="_mmSendPick('${esc(id)}')">Отправить в чат</button>
      <button class="danger" onclick="_pxSheetClose();_mmDelete('${esc(id)}')">Удалить</button>
    </div>`);
}
async function _mmLyrics(id){
  const it=_mmFind(id);if(!it)return;
  if(_mm.cur&&_mm.cur.mm===id){_pxLyrics(_mm.cur);return;}
  const tr=_mmTr(it);try{tr.url=await _mmSrc(it);}catch(e){}
  _pxLyrics(tr);
}
async function _mmDelete(id){
  const it=_mmFind(id);if(!it)return;
  if(!confirm(`Удалить «${it.title}» из моей музыки на всех устройствах?`))return;
  try{
    if(it.cid)await api('/mm/delete',{id:it.cid});
    await _mmDelRec(it.id).catch(()=>{});
    _mmCloudRevision++;
    if(it.cid){try{localStorage.setItem(_mmCloudKey(myUsername),JSON.stringify(_mmCloudRead(myUsername).filter(t=>t.id!==it.cid)));}catch(e){}}
    _mm.list=_mm.list.filter(x=>x!==it);if(it.cid)_mm.used=Math.max(0,_mm.used-(it.size||0));
    if(_mm.cur&&_mm.cur.mm===id)_mmStop();
    _mmPaint();
  }catch(e){toast(e.message||'Не удалось удалить');}
}

// ── отправить трек в чат (обычным файлом — у получателя будет плеер) ──
function _mmChats(){
  const ids=Object.keys(chatHist||{}).filter(x=>x!=='ai'&&x!=='saved'&&!(typeof _isChannelId==='function'&&_isChannelId(x)));
  const g=Object.keys(typeof grpHist==='object'&&grpHist?grpHist:{}).filter(x=>x.startsWith('g_'));
  const last=id=>{const h=(id.startsWith('g_')?grpHist:chatHist)[id]||[];return h.length?h[h.length-1].ts||0:0;};
  return ['saved',...[...ids,...g].sort((a,b)=>last(b)-last(a))];
}
function _mmChatName(id){if(id==='saved')return 'Избранное';if(id.startsWith('g_'))return (groups[id]||{}).name||'Группа';return peerNames[id]||('@'+id);}
function _mmSendPick(id){
  _pxSheet(`<div class="px-sh-t">Отправить в чат</div><div class="mm-chats">${_mmChats().slice(0,60).map(c=>`<div class="mm-chat" onclick="_mmSendTo('${esc(id)}','${esc(c)}')">
    <span class="mm-chat-av">${c==='saved'?`<span class="av-l" style="background:var(--accent)">${_ico('star')}</span>`:c.startsWith('g_')?_avHtml(c,_mmChatName(c)):(peerAvatars[c]?`<img src="${esc(peerAvatars[c])}" alt="">`:_avHtml(c,_mmChatName(c)))}</span>
    <b>${esc(_mmChatName(c))}</b></div>`).join('')}</div>`);
}
async function _mmSendTo(id,chat){
  const it=_mmFind(id);if(!it)return;
  _pxSheetClose();
  try{
    toast('Готовим трек…');
    const rec=await _mmGetRec(it.id).catch(()=>null);
    const blob=rec&&rec.audio?rec.audio:await (await fetch(it.url)).blob();
    const ext=/mp4|aac/.test(it.mime||'')?'.m4a':/ogg/.test(it.mime||'')?'.ogg':/flac/.test(it.mime||'')?'.flac':/wav/.test(it.mime||'')?'.wav':'.mp3';
    const file=new File([blob],((it.artist?it.artist+' - ':'')+it.title).replace(/[\\/:*?"<>|]+/g,'_')+ext,{type:it.mime||blob.type||'audio/mpeg'});
    if(typeof closeMyProfilePanel==='function')closeMyProfilePanel();
    openChat(chat);
    setTimeout(()=>handleFile({files:[file],value:''}),350);
  }catch(e){toast('Не удалось отправить: '+(e.message||''));}
}

// ════════ Трек в чате: плеер вместо «файла» ════════
const _mmMeta={};   // fdid → {title,artist,cover}
async function _mmChatMeta(fdid,name){
  if(_mmMeta[fdid])return _mmMeta[fdid];
  const base=String(name||'').replace(/\.[^.]+$/,''),m=base.split(/\s+[-–—]\s+/);
  const meta={title:m[1]||base,artist:m[1]?m[0]:'',cover:''};
  try{
    const src=await _resolveFileSrc(fdid);
    if(src){
      const b=await (await fetch(src)).blob();
      const tags=_id3Read(await b.slice(0,Math.min(b.size,2*1024*1024)).arrayBuffer());
      if(tags.title)meta.title=tags.title;if(tags.artist)meta.artist=tags.artist;
      if(tags.cover){const c=await _pxCoverJpeg(tags.cover);if(c)meta.cover=URL.createObjectURL(c);}
    }
  }catch(e){}
  _mmMeta[fdid]=meta;return meta;
}
const _mmChatTr=(msg,meta)=>({id:'ct_'+msg.id,src:'file',url:'',title:meta.title,artist:meta.artist,cover:meta.cover,fdid:msg.fileDataId,name:msg.fileInfo.name});
{const f=_appendBubble;_appendBubble=function(msg,container){
  const r=f.apply(this,arguments);
  try{
    if(msg&&msg.fileInfo&&msg.fileDataId&&_mmAudioRe.test(msg.fileInfo.name||'')){
      const c=container||$('msgs');
      const bub=c&&c.querySelector(`.msg[data-msg-id="${CSS.escape(String(msg.id))}"] .file-bub`);
      if(bub)_mmChatBub(bub,msg);
    }
  }catch(e){console.warn('[mm] bub',e);}
  return r;
};}
function _mmChatBub(bub,msg){
  const prog=bub.querySelector('.upload-progress');
  bub.className='mm-cb';bub.onclick=null;
  const id='ct_'+msg.id;
  bub.innerHTML=`<div class="mm-cb-row"><span class="mm-cb-cv"><span class="mm-cv-none">${_MM_ICO.note}</span></span>
      <div class="mm-cb-t"><b>${esc(String(msg.fileInfo.name).replace(/\.[^.]+$/,''))}</b><span>${esc(msg.fileInfo.size||'')}</span></div>
      <button class="mm-cb-pp" data-trplay="${esc(id)}">${_MM_ICO.play}</button></div>
    <div class="mm-cb-bar"><input type="range" min="0" max="1000" value="0" class="mm-cb-r"><span class="mm-cb-time">0:00</span></div>
    <div class="mm-cb-acts"><button class="mm-cb-ly">Текст</button><button class="mm-cb-add">${_MM_ICO.plus} В мою музыку</button></div>`;
  if(prog)bub.appendChild(prog);
  const tr={id,src:'file',url:'',title:'',artist:'',cover:''};
  _mmChatMeta(msg.fileDataId,msg.fileInfo.name).then(m=>{
    Object.assign(tr,{title:m.title,artist:m.artist,cover:m.cover});
    bub.querySelector('.mm-cb-t b').textContent=m.title;
    bub.querySelector('.mm-cb-t span').textContent=(m.artist||'')+(m.artist&&msg.fileInfo.size?' · ':'')+(msg.fileInfo.size||'');
    if(m.cover)bub.querySelector('.mm-cb-cv').innerHTML=`<img src="${esc(m.cover)}" alt="">`;
  });
  const ensure=async()=>{if(!tr.url){tr.url=await _resolveFileSrc(msg.fileDataId);if(!tr.url)throw new Error('Файл недоступен');}};
  bub.querySelector('.mm-cb-pp').onclick=async e=>{e.stopPropagation();try{await ensure();_mm.cur=null;await _pxPlay(tr,e.currentTarget);_mmChatHook();}catch(x){toast(x.message);}};
  bub.querySelector('.mm-cb-ly').onclick=async e=>{e.stopPropagation();try{await ensure();}catch(x){}_pxLyrics(tr);};
  bub.querySelector('.mm-cb-add').onclick=async e=>{e.stopPropagation();const b=e.currentTarget;if(b.disabled)return;b.disabled=true;
    try{await ensure();const blob=await (await fetch(tr.url)).blob();await _mmLoad();await _mmAddBlob(blob,msg.fileInfo.name);b.innerHTML=_MM_ICO.cloud+' В моей музыке';toast('Трек добавлен в «Мою музыку»');}
    catch(x){b.disabled=false;toast('Не удалось добавить: '+(x.message||''));}};
  const rg=bub.querySelector('.mm-cb-r');
  rg.oninput=e=>{e.stopPropagation();if(_pxAudio&&_pxAudioId===id&&isFinite(_pxAudio.duration))_pxAudio.currentTime=rg.value/1000*_pxAudio.duration;};
  rg.onclick=e=>e.stopPropagation();
  _pxBtns();
}
let _mmChatHooked=null;
function _mmChatHook(){
  if(!_pxAudio||_mmChatHooked===_pxAudio)return;_mmChatHooked=_pxAudio;
  _pxAudio.addEventListener('timeupdate',()=>{
    const id=String(_pxAudioId);if(!id.startsWith('ct_'))return;
    const b=document.querySelector(`.msg[data-msg-id="${CSS.escape(id.slice(3))}"] .mm-cb`);if(!b)return;
    const d=_pxAudio.duration,t=_pxAudio.currentTime;
    const rg=b.querySelector('.mm-cb-r');if(rg&&!rg.matches(':active')&&isFinite(d))rg.value=Math.round(t/d*1000);
    const tm=b.querySelector('.mm-cb-time');if(tm)tm.textContent=_rcFmt(t*1000)+(isFinite(d)?' / '+_rcFmt(d*1000):'');
  });
}

// ════════ Плейлист профиля: безлимит + треки из «Моей музыки» ════════
// В профиле трек из фонотеки — это найденная в каталоге версия (гости слушают отрывок),
// а владелец на своих устройствах слышит свой полный файл (поле lib — только в личных данных).
const _plFull={};    // owner → полный список (если больше 10)
function _plStrip(list){return (list||[]).map(t=>{const x={...t};delete x.lib;delete x.url2;return x;});}
{const f=_pxPublic;_pxPublic=function(){const d=f.apply(this,arguments);const pl=_pxMe().playlist||[];d.playlist=_plStrip(d.playlist);d.track=d.track?_plStrip([d.track])[0]:null;d.pln=pl.length;return d;};}
{const f=_pxOf;_pxOf=function(owner){
  const d=f.apply(this,arguments)||{};
  if(owner===myUsername){const pl=_pxMe().playlist||[];if(pl.length>10)return {...d,playlist:_plStrip(pl)};return d;}
  return _plFull[owner]?{...d,playlist:_plFull[owner]}:d;
};}
{const f=_pxPlaylist;_pxPlaylist=async function(owner){
  const p=_pxOf(owner);
  if(owner!==myUsername&&(p.pln||0)>(p.playlist||[]).length&&!_plFull[owner]){
    try{const d=await api('/plist?u='+encodeURIComponent(owner));if(d.list&&d.list.length)_plFull[owner]=d.list;}catch(e){}
  }
  return f.apply(this,arguments);
};}
// свой трек из фонотеки для записи профиля (по id совпадает с опубликованной)
const _plOwn=tr=>tr?(_pxMe().playlist||[]).find(x=>String(x.id)===String(tr.id)&&x.lib)||null:null;
function _plMine(tr){
  const own=_plOwn(tr);if(!own)return null;
  const n=v=>String(v||'').trim().toLowerCase();
  return _mmFind(own.lib)||_mm.list.find(x=>n(x.title)===n(own.title)&&n(x.artist)===n(own.artist))||null;
}
// lib в плейлисте — локальный id (трек ещё не долетел в облако) → меняем на облачный, чтобы нашли другие устройства
function _plRemap(){
  const pl=_pxMe().playlist||[];let ch=false;
  for(const e of pl){if(!e.lib)continue;const it=_mm.list.find(x=>x.id===e.lib&&x.cid);if(it){e.lib=it.cid;ch=true;}}
  for(const p of _pxMe().mmPl||[])p.tr=(p.tr||[]).map(t=>{const it=_mm.list.find(x=>x.id===t&&x.cid);if(it){ch=true;return it.cid;}return t;});
  if(ch){_pxSave(true);_plPush();}
}
{const f=_pxPlay;_pxPlay=async function(tr,btn){
  if(tr&&!tr.url&&(tr.src==='lib'||tr.lib||_plOwn(tr))){
    try{await _mmLoad();if(_plOwn(tr)&&!_plMine(tr))await _mmLoad(true);}catch(e){}
    const it=_plMine(tr)||(tr.lib?_mmFind(tr.lib):null);
    if(it){try{const t2={...tr,src:'file',url:await _mmSrc(it)};return await f.call(this,t2,btn);}catch(e){}}
    if(tr.src==='lib'){
      if(!tr.dz){toast('Этого трека нет в каталоге — отрывок недоступен');return;}
      try{return await f.call(this,{...tr,src:'file',url:await _dzPreview(tr.dz)},btn);}catch(e){toast('Не удалось включить отрывок');return;}
    }
  }
  return f.apply(this,arguments);
};}
{const f=_pxLyrics;_pxLyrics=async function(tr){
  if(tr&&!tr.url&&tr.src!=='file'&&_plOwn(tr)){try{await _mmLoad();if(!_plMine(tr))await _mmLoad(true);}catch(e){}const it=_plMine(tr);if(it){try{return await f.call(this,{...tr,src:'file',url:await _mmSrc(it)});}catch(e){}}}
  return f.apply(this,arguments);
};}
// запись плейлиста для трека из фонотеки: свой id (не сливается с отрывками), отрывок для гостей — dz
function _plEntry(it,hit,lib){return {id:'lib_'+Math.random().toString(36).slice(2,12),src:'lib',dz:hit?hit.id:null,title:it.title,artist:it.artist||(hit&&hit.artist)||'',cover:(hit&&hit.cover)||'',dur:it.dur||(hit&&hit.dur)||0,lib};}
// найти трек в каталоге (для отрывка гостям и обложки)
// поиск трека в каталоге: несколько запросов, сравнение по похожести (с транслитом: «Егор Крид» = «Egor Kreed»);
// берём только если совпали и название, и исполнитель — чтобы не подтянуть одноимённый чужой хит
const _TR={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
const _tl=s=>String(s||'').toLowerCase().replace(/[а-яё]/g,c=>_TR[c]??c).replace(/ee/g,'i').replace(/oo/g,'u').replace(/ph/g,'f').replace(/w/g,'v');
const _arts=a=>String(a||'').split(/\s*(?:,|&|\/|;|\bfeat\.?|\bft\.?|\bx\b|\bи\b|(?<!\S)и(?!\S))\s*/i).map(x=>_lrcClean(x)).filter(Boolean);
async function _plMatch(title,artist){
  const T=_lrcClean(title)||String(title||'').toLowerCase(),A=_arts(artist);
  const qs=[...new Set([(A[0]?A[0]+' ':'')+T,...A.slice(1).map(x=>x+' '+T),A[0]?`artist:"${A[0]}" track:"${T}"`:'',T].filter(Boolean))];
  const seen=new Map();let best=null;
  for(const q of qs){
    let r=[];try{r=await _dzSearch(q);}catch(e){}
    const withArt=A.length&&q!==T;
    for(const [i,x] of r.entries()){
      if(seen.has(x.id))continue;
      const ts=_lrcSim(_tl(_lrcClean(x.title)),_tl(T));
      const xa=_arts(x.artist);
      let as=A.length?Math.max(0,...A.flatMap(a=>xa.map(b=>_lrcSim(_tl(b),_tl(a))))):0.6;
      if(withArt&&i===0&&ts>=0.9)as=Math.max(as,0.55);   // фиты: каталог пишет только главного артиста, но по запросу с исполнителем трек первый
      const sc={x,ts,as,s:ts*0.6+as*0.4};seen.set(x.id,sc);
      if(ts>=0.7&&as>=0.5&&(!best||sc.s>best.s))best=sc;
    }
    if(best&&best.ts>=0.95&&best.as>=0.8)break;       // уверенно — хватит
  }
  return best?best.x:null;
}
async function _mmToProfile(ids){
  await _mmLoad();
  const p=_pxMe();const pl=p.playlist=p.playlist||[];
  let n=0;
  toast('Добавляем в профиль…');
  for(const id of ids){
    const it=_mmFind(id);if(!it)continue;
    const lib=it.cid||it.id;
    const hit=await _plMatch(it.title,it.artist);
    pl.push(_plEntry(it,hit,lib));
    n++;
  }
  p.track=pl[0]||null;
  _pxSave(true);_plPush();
  try{if(typeof _publishMyProfile==='function')_publishMyProfile();}catch(e){}
  toast(n?'В плейлисте профиля: '+pl.length:'Уже в профиле');
}
// полный список — на сервер (в самом профиле только первые 10)
let _plT=0;
function _plPush(){
  clearTimeout(_plT);
  _plT=setTimeout(()=>{if(typeof _apiToken==='function'&&_apiToken())api('/plist',{list:_plStrip(_pxMe().playlist||[])}).catch(()=>{});},800);
}

// ── в редакторе профиля: «Из моей музыки» и импорт списком ──
{const f=_pxEditHtml;_pxEditHtml=function(){
  return f.apply(this,arguments).replace('<button class="lm-btn primary" onclick="_pxPickFile()">Загрузить свой трек</button>',
    '<button class="lm-btn primary" onclick="_plFromLib()">Из моей музыки</button><button class="lm-btn" onclick="_plImport()">Импорт списком</button><button class="lm-btn" onclick="_pxPickFile()">Загрузить файл</button>')
    .replace('Первая песня видна в профиле с обложкой, остальные — в плейлисте (до 10).','Первая песня видна в профиле с обложкой, остальные — в плейлисте, без ограничения. Треки из «Моей музыки» ты слышишь целиком, гости — отрывком из каталога.');
};}
async function _plFromLib(){
  const l=await _mmLoad();
  if(!l.length){toast('В «Моей музыке» пока пусто — добавь треки в настройках');return;}
  const have=new Set((_pxDraft?.playlist||[]).map(x=>x.lib).filter(Boolean));
  _pxSheet(`<div class="px-sh-t">Из моей музыки</div><div class="mm-pick">${l.map(it=>`<label class="mm-tr"><input type="checkbox" value="${esc(it.id)}"${have.has(it.cid||it.id)?' checked disabled':''}>
      ${it.coverUrl?`<img src="${esc(it.coverUrl)}" alt="">`:`<span class="mm-cv-none">${_MM_ICO.note}</span>`}
      <div class="mm-tr-t"><b>${esc(it.title)}</b><span>${esc(it.artist)}</span></div></label>`).join('')}</div>
    <div class="mm-pick-bar"><button class="lm-btn" onclick="document.querySelectorAll('.mm-pick input:not(:disabled)').forEach(i=>i.checked=true)">Выбрать все</button>
      <button class="lm-btn primary" onclick="_plFromLibGo()">Добавить</button></div>`);
}
async function _plFromLibGo(){
  const ids=[...document.querySelectorAll('.mm-pick input:checked:not(:disabled)')].map(i=>i.value);
  _pxSheetClose();if(!ids.length)return;
  const d=_pxDraft;if(!d)return _mmToProfile(ids);
  const pl=d.playlist=d.playlist||[];
  toast('Ищем треки в каталоге…');
  for(const id of ids){
    const it=_mmFind(id);if(!it)continue;const lib=it.cid||it.id;let n=0;
    const hit=await _plMatch(it.title,it.artist);
    pl.push(_plEntry(it,hit,lib));
  }
  d.track=pl[0]||null;_pxEditPaint();_pxDirty();toast('Добавлено: '+ids.length);
}
function _plImport(){
  _pxSheet(`<div class="px-sh-t">Импорт списком</div>
    <div class="mm-imp-h">Вставь список песен — по одной в строке, «Исполнитель — Название». Например, скопируй из Спотифая или Яндекс Музыки.</div>
    <textarea class="lm-inp mm-imp" id="plImpIn" rows="8" placeholder="9mice — 2017&#10;Kai Angel — LIPSTICK"></textarea>
    <div class="mm-imp-st" id="plImpSt"></div>
    <button class="gift-send" id="plImpGo" onclick="_plImportGo()">Найти и добавить</button>`);
}
async function _plImportGo(){
  const lines=String($('plImpIn')?.value||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,300);
  if(!lines.length||!_pxDraft)return;
  const btn=$('plImpGo');if(btn)btn.disabled=true;
  const pl=_pxDraft.playlist=_pxDraft.playlist||[],miss=[];let ok=0;
  for(let i=0;i<lines.length;i++){
    const st=$('plImpSt');if(st)st.textContent=`Ищем ${i+1} из ${lines.length}…`;
    const m=lines[i].replace(/^\d+[.)]\s*/,'').split(/\s+[-–—]\s+/);
    const artist=m.length>1?m[0]:'',title=m.length>1?m.slice(1).join(' - '):m[0];
    const hit=await _plMatch(title,artist);
    if(hit&&!pl.some(x=>String(x.id)===String(hit.id))){pl.push(hit);ok++;}else if(!hit)miss.push(lines[i]);
  }
  _pxDraft.track=pl[0]||null;_pxEditPaint();_pxDirty();
  const st=$('plImpSt');if(st)st.innerHTML=`Добавлено: ${ok}`+(miss.length?`<br>Не нашли: ${miss.slice(0,20).map(esc).join(', ')}${miss.length>20?' …':''}`:'');
  if(btn)btn.disabled=false;
  if(!miss.length)setTimeout(_pxSheetClose,900);
}

// ════════ Семейный доступ: доверенные друзья слушают мою музыку ════════
const _mmFam={mine:[],withMe:[],max:5,of:{}};
async function _mmFamLoad(){
  try{const d=await api('/mm/shares');_mmFam.mine=d.mine||[];_mmFam.withMe=d.withMe||[];_mmFam.max=d.max||5;}catch(e){}
  _mmFamPaint();
}
const _mmAv=u=>peerAvatars[u]?`<img src="${esc(peerAvatars[u])}" alt="">`:_avHtml(u,peerNames[u]||u);
function _mmFamPaint(){
  const b=$('mmFam');if(!b)return;
  const mine=_mmFam.mine,wm=_mmFam.withMe;
  b.innerHTML=`<div class="mm-fam">${mine.map(u=>`<div class="mm-fam-p"><span class="mm-chat-av">${_mmAv(u)}</span><b>${esc(peerNames[u]||('@'+u))}</b>
      <button class="px-mini" title="Закрыть доступ" onclick="_mmFamSet('${esc(u)}',false)">${_MM_ICO.x}</button></div>`).join('')}
    ${mine.length<_mmFam.max?`<button class="mm-fam-add" onclick="_mmFamPick()">${_MM_ICO.plus} Добавить друга <span>${mine.length}/${_mmFam.max}</span></button>`:''}</div>
    ${wm.length?`<div class="mm-fam-sub">Со мной поделились</div>${wm.map(u=>`<div class="mm-chat" onclick="_spMusicOf('${esc(u)}')"><span class="mm-chat-av">${_mmAv(u)}</span><b>Музыка ${esc(peerNames[u]||('@'+u))}</b></div>`).join('')}`:''}`;
}
function _mmFamPick(){
  const peers=_mmChats().filter(c=>c!=='saved'&&!c.startsWith('g_')&&!_mmFam.mine.includes(c));
  _pxSheet(`<div class="px-sh-t">Семейный доступ</div>
    <div class="px-add"><input class="lm-inp" id="mmFamIn" placeholder="юзернейм друга" autocapitalize="none" onkeydown="if(event.key==='Enter')_mmFamSet(this.value,true)"><button class="lm-btn primary" onclick="_mmFamSet($('mmFamIn').value,true)">Добавить</button></div>
    <div class="mm-chats">${peers.slice(0,50).map(c=>`<div class="mm-chat" onclick="_mmFamSet('${esc(c)}',true)"><span class="mm-chat-av">${_mmAv(c)}</span><b>${esc(_mmChatName(c))}</b></div>`).join('')}</div>`);
}
async function _mmFamSet(u,on){
  u=String(u||'').trim().toLowerCase().replace(/^@/,'');if(!u)return;
  if(on&&!confirm(`Дать @${u} доступ ко всей твоей музыке?`))return;
  try{await api('/mm/share',{friend:u,on});_pxSheetClose();
    if(on){if(!_mmFam.mine.includes(u))_mmFam.mine.push(u);toast('@'+u+' теперь слушает твою музыку');}
    else{_mmFam.mine=_mmFam.mine.filter(x=>x!==u);toast('Доступ закрыт');}
    _mmFamPaint();
  }catch(e){toast(e.message||'Не получилось');}
}
// фонотека друга
function _spMusicOf(owner){
  _spPush('Музыка '+esc(peerNames[owner]||('@'+owner)),`<div class="mm-page">
    <div class="mm-top"><button class="wal-btn" data-mmsrc="fam:${esc(owner)}" onclick="_mmOfPlayAll('${esc(owner)}')">${_MM_ICO.play} Слушать</button>
      <button class="mm-ib mm-shuf${_mm.shuffle?' on':''}" onclick="_mmShufToggle()" title="Перемешивание">${_MM_ICO.shuffle}</button></div>
    <div class="sp-card mm-list" id="mmOfList"><div class="px-empty">Загрузка…</div></div></div>`);
  api('/mm/of?u='+encodeURIComponent(owner)).then(d=>{
    _mmFam.of[owner]=(d.tracks||[]).map(t=>({id:'f_'+t.id,cid:'',title:t.title,artist:t.artist,album:t.album,dur:t.dur,size:t.size,mime:t.mime,ts:t.ts,url:t.url,coverUrl:t.coverUrl,local:false,friend:owner}));
    _mmOfPaint(owner);
  }).catch(e=>{const l=$('mmOfList');if(l)l.innerHTML=`<div class="px-empty">${esc(e.message||'Не удалось загрузить')}</div>`;});
}
function _mmOfPaint(owner){
  const box=$('mmOfList');if(!box)return;const l=_mmFam.of[owner]||[];
  box.innerHTML=l.length?l.map(it=>`<div class="mm-tr" data-mm="${esc(it.id)}" onclick="_mm.src='fam:${esc(owner)}';_mmPlay('${esc(it.id)}',_mmFam.of['${esc(owner)}'].map(x=>x.id))">
      ${it.coverUrl?`<img src="${esc(it.coverUrl)}" alt="" loading="lazy">`:`<span class="mm-cv-none">${_MM_ICO.note}</span>`}
      <div class="mm-tr-t"><b>${esc(it.title)}</b><span>${esc(it.artist||'Неизвестный исполнитель')}${it.dur?' · '+_rcFmt(it.dur*1000):''}</span></div>
      <button class="px-mini" title="Ещё" onclick="event.stopPropagation();_mmOfMenu('${esc(it.id)}')">${_MM_ICO.more}</button></div>`).join('')
    :'<div class="px-empty">Здесь пока пусто</div>';
  _mmPaintPlay();
}
function _mmOfPlayAll(owner){_mmSrcPlay('fam:'+owner,(_mmFam.of[owner]||[]).map(x=>x.id));}
function _mmOfMenu(id){
  const it=_mmFind(id);if(!it)return;
  _pxSheet(`<div class="mm-sh-hd">${it.coverUrl?`<img src="${esc(it.coverUrl)}" alt="">`:`<span class="mm-cv-none">${_MM_ICO.note}</span>`}<div class="mm-tr-t"><b>${esc(it.title)}</b><span>${esc(it.artist)}</span></div></div>
    <div class="mm-acts"><button onclick="_pxSheetClose();_mmLyrics('${esc(id)}')">Текст песни</button>
      <button onclick="_pxSheetClose();_mmOfCopy('${esc(id)}')">Добавить в мою музыку</button></div>`);
}
async function _mmOfCopy(id){
  const it=_mmFind(id);if(!it)return;
  try{toast('Добавляем…');const b=await (await fetch(it.url)).blob();await _mmLoad();await _mmAddBlob(new Blob([b],{type:it.mime||b.type}),(it.artist?it.artist+' - ':'')+it.title+'.mp3');toast('Трек в твоей музыке');}
  catch(e){toast('Не удалось: '+(e.message||''));}
}
// друг открыл доступ — уведомление
{const f=_handleIncoming;_handleIncoming=function(pid,payload){
  if(payload&&payload.type==='mm_share'){toast((peerNames[pid]||('@'+pid))+' открыл(а) тебе свою музыку — Настройки → Моя музыка');if(!_mmFam.withMe.includes(pid))_mmFam.withMe.push(pid);_mmFamPaint();return;}
  return f.apply(this,arguments);
};}

// загрузка своих файлов в редакторе профиля — через «Мою музыку» (без лимита по числу)
_pxPickFile=function(){
  const i=document.createElement('input');i.type='file';i.multiple=true;i.accept='audio/*,.mp3,.m4a,.ogg,.flac,.wav,.opus';
  i.onchange=async()=>{
    const fs=[...(i.files||[])];if(!fs.length||!_pxDraft)return;
    const st=$('pxUpSt');const say=t=>{if(st){st.textContent=t;st.style.display=t?'':'none';}};
    await _mmLoad();
    const pl=_pxDraft.playlist=_pxDraft.playlist||[];let n=0;
    for(const f of fs){
      say('Добавляем '+(n+1)+' из '+fs.length+'…');
      try{const it=await _mmAddBlob(f,f.name);const hit=await _plMatch(it.title,it.artist);pl.push(_plEntry(it,hit,it.cid||it.id));n++;}
      catch(e){toast(f.name+': '+(e.message||'не удалось'));}
    }
    say('');_pxDraft.track=pl[0]||null;_pxEditPaint();_pxDirty();
    if(n)toast(n===1?'Трек добавлен — он же теперь в «Моей музыке»':'Добавлено треков: '+n);
  };
  i.click();
};

// фонотеку подгружаем сразу после входа — чтобы треки и медиатека были готовы мгновенно
setTimeout(function _mmBoot(){
  if(!myUsername){setTimeout(_mmBoot,300);return;}
  _mmLoad().catch(()=>{});
},200);

// ════════ Цвет караоке — по обложке трека ════════
// Берём самый насыщенный заметный цвет обложки и поднимаем яркость, чтобы читался на тёмном фоне.
const _covColC=new Map();
function _covColor(src){return _covPalette(src).then(p=>p?.tone||null);}
// Поднимаем светлоту только до уровня, нужного для тёмного значка.
// Один расчёт при разборе обложки, без чтения стилей во время проигрывания.
function _coverButton(hue,saturation){
  const linear=v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4;
  for(let l=62;l<=84;l+=2){
    const t=l/100,a=(saturation/100)*Math.min(t,1-t);
    const channel=n=>{
      const k=(n+hue/30)%12;
      return linear(t-a*Math.max(-1,Math.min(k-3,9-k,1)));
    };
    if(.2126*channel(0)+.7152*channel(8)+.0722*channel(4)>=.40)
      return 'hsl('+hue+' '+saturation+'% '+l+'%)';
  }
  return '#e7edf5';
}
function _covPalette(src){
  if(!src)return Promise.resolve(null);
  if(_covColC.has(src))return _covColC.get(src);
  // Ссылки на встроенные обложки могут занимать больше самого плеера.
  if(_covColC.size>=24)_covColC.delete(_covColC.keys().next().value);
  const color=new Promise(res=>{
    const img=new Image();img.crossOrigin='anonymous';
    img.onload=()=>{
      try{
        const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.drawImage(img,0,0,32,32);
        const d=x.getImageData(0,0,32,32).data,bins={};
        for(let i=0;i<d.length;i+=4){
          const [h,s,l]=_rgb2hsl(d[i],d[i+1],d[i+2]);
          if(l<.12||l>.92)continue;
          const k=Math.round(h*24)%24,w=s*s*(1-Math.abs(l-.5));
          const b=bins[k]||(bins[k]={k,w:0,s:0,n:0});b.w+=w;b.s+=s;b.n++;
        }
        const colors=Object.values(bins).sort((a,b)=>b.w-a.w),best=colors[0];
        if(!best||best.s/best.n<.12){res(null);return;}
        const h=best.k*15,s=Math.round(Math.max(.5,Math.min(.9,best.s/best.n))*100);
        res({tone:'hsl('+h+' '+s+'% 62%)',fill:_coverButton(h,s)});
      }catch(e){res(null);}
    };
    img.onerror=()=>res(null);img.src=src;
  });
  _covColC.set(src,color);
  return color;
}
function _rgb2hsl(r,g,b){
  r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;
  if(mx===mn)return [0,0,l];
  const d=mx-mn,s=l>.5?d/(2-mx-mn):d/(mx+mn);
  const h=mx===r?((g-b)/d+(g<b?6:0))/6:mx===g?((b-r)/d+2)/6:((r-g)/d+4)/6;
  return [h,s,l];
}
{const f=_pxLyrics;_pxLyrics=function(tr){
  const p=f.apply(this,arguments);
  {const k0=$('pxKara');if(k0)k0.style.setProperty('--kara','#ffffff');}
  if(tr&&tr.cover)_covColor(tr.cover).then(c=>{const k=$('pxKara');if(k&&c)k.style.setProperty('--kara',c);});
  return p;
};}

// ════════ Плейлисты в «Моей музыке» ════════
// Хранятся в личных данных профиля (px.mmPl) — синхронизируются между своими устройствами, другим не видны.
// Обложка плейлиста — обложка последнего добавленного трека.
const _mmPls=()=>{const p=_pxMe();return p.mmPl=p.mmPl||[];};
const _mmPlById=id=>_mmPls().find(p=>p.id===id);
// Одно сопоставление локальных и облачных id вместо полного обхода для каждого трека.
function _mmByIds(ids){
  if(!ids?.length)return [];
  const index=new Map();
  for(const it of _mm.list){
    if(!index.has(it.id))index.set(it.id,it);
    if(it.cid&&!index.has(it.cid))index.set(it.cid,it);
  }
  return ids.map(id=>index.get(id)).filter(Boolean);
}
const _mmPlItems=p=>_mmByIds(p.tr);
function _mmPlCover(p,cls){
  let last;
  for(let i=(p.tr||[]).length-1;i>=0&&!last;i--){
    const id=p.tr[i];last=_mm.list.find(x=>x.id===id||x.cid===id);
  }
  return last&&last.coverUrl?`<img class="${cls||''}" src="${esc(last.coverUrl)}" alt="">`:`<span class="mm-cv-none ${cls||''}">${_MM_ICO.note}</span>`;
}
function _mmPlSave(){_pxSave(true);}
function _mmPlsPaint(){
  const b=$('mmPls');if(!b)return;
  b.innerHTML=`<div class="mm-tr" onclick="_mmPlNew()"><span class="mm-cv-none mm-pl-new">${_MM_ICO.plus}</span><div class="mm-tr-t"><b>Создать плейлист</b><span>Можно сразу из списка песен</span></div></div>`
    +_mmPls().map(p=>`<div class="mm-tr" onclick="_spMusicPl('${esc(p.id)}')">${_mmPlCover(p)}<div class="mm-tr-t"><b>${esc(p.name)}</b><span>Плейлист · ${_mmPlItems(p).length} ${_mmPlural(_mmPlItems(p).length)}</span></div></div>`).join('');
}
function _mmPlNew(){
  _pxSheet(`<div class="px-sh-t">Новый плейлист</div>
    <input class="lm-inp mm-pl-name" id="mmPlName" placeholder="Название" maxlength="60">
    <div class="mm-imp-h">Можно сразу вставить список песен — «Исполнитель — Название» по строке (например, из Спотифая). Треки, которые уже есть в «Моей музыке», встанут в плейлист в этом порядке.</div>
    <textarea class="lm-inp mm-imp" id="mmPlList" rows="6" placeholder="9mice — 2017&#10;Kai Angel — LIPSTICK"></textarea>
    <div class="mm-imp-st" id="mmPlSt"></div>
    <button class="gift-send" onclick="_mmPlCreate()">Создать</button>`);
  setTimeout(()=>$('mmPlName')?.focus(),250);
}
const _mmNorm=v=>String(v||'').toLowerCase().replace(/\(.*?\)|\[.*?\]/g,'').replace(/[^a-zа-яё0-9]+/gi,' ').trim();
function _mmMatchLine(line){
  const m=line.replace(/^\d+[.)]\s*/,'').split(/\s+[-–—]\s+/);
  const artist=m.length>1?m[0]:'',title=_mmNorm(m.length>1?m.slice(1).join(' - '):m[0]),a=_mmNorm(String(artist).split(/,|&| x | feat/i)[0]);
  return _mm.list.find(x=>_mmNorm(x.title)===title&&(!a||_mmNorm(x.artist).includes(a)))||_mm.list.find(x=>_mmNorm(x.title)===title)||null;
}
async function _mmPlCreate(){
  const name=($('mmPlName')?.value||'').trim()||'Мой плейлист';
  const lines=String($('mmPlList')?.value||'').split('\n').map(x=>x.trim()).filter(Boolean);
  await _mmLoad();
  const tr=[],miss=[];
  for(const l of lines){const it=_mmMatchLine(l);if(it){const k=it.cid||it.id;if(!tr.includes(k))tr.push(k);}else miss.push(l);}
  const p={id:'p'+Date.now().toString(36),name,tr,ts:Date.now()};
  _mmPls().unshift(p);_mmPlSave();_mmPlsPaint();
  if(miss.length){const st=$('mmPlSt');if(st)st.innerHTML=`Добавлено: ${tr.length}. Нет в «Моей музыке» (${miss.length}): ${miss.slice(0,15).map(esc).join(', ')}${miss.length>15?' …':''}<br>Добавь эти файлы и потом нажми «Дособрать» в плейлисте.`;
    p.want=miss;_mmPlSave();setTimeout(()=>{_pxSheetClose();_spMusicPl(p.id);},2600);}
  else{_pxSheetClose();_spMusicPl(p.id);}
}
function _spMusicPl(id){
  const p=_mmPlById(id);if(!p)return;
  const page=_spPush(esc(p.name),`<div class="mm-page" id="mmPlPage" data-pl="${esc(id)}"></div>`, typeof _mxPushHdrBtns==='function'?{right:_mxPushHdrBtns()}:{});
  _mmPlPagePaint(id);
  return page;
}
function _mmPlPlay(id){_mmSrcPlay('pl:'+id,_mmPlItems(_mmPlById(id)||{}).map(x=>x.id));}
function _mmPlRemove(id,t){
  const p=_mmPlById(id);if(!p)return;
  p.tr=(p.tr||[]).filter(x=>x!==t);
  const it=_mm.list.find(x=>x.id===t||x.cid===t);if(it)p.tr=p.tr.filter(x=>x!==it.id&&x!==it.cid);
  _mmPlSave();_mmPlPagePaint(id);_mmPlsPaint();
}
function _mmPlMenu(id){
  const p=_mmPlById(id);if(!p)return;
  _pxSheet(`<div class="mm-sh-hd">${_mmPlCover(p)}<div class="mm-tr-t"><b>${esc(p.name)}</b><span>Плейлист</span></div></div>
    <div class="mm-acts"><button onclick="_mmPlRename('${esc(id)}')">Переименовать</button>
      <button onclick="_pxSheetClose();_mmToProfile(_mmPlItems(_mmPlById('${esc(id)}')).map(x=>x.id))">Добавить всё в плейлист профиля</button>
      <button class="danger" onclick="_mmPlDelete('${esc(id)}')">Удалить плейлист</button></div>`);
}
function _mmPlRename(id){
  const p=_mmPlById(id);if(!p)return;
  const n=prompt('Название плейлиста',p.name);if(n==null)return;
  p.name=n.trim().slice(0,60)||p.name;_mmPlSave();_pxSheetClose();
  const hd=$('mmPlPage')?.closest('.sp-page')?.querySelector('.sp-tb-title');if(hd)hd.textContent=p.name;
  _mmPlPagePaint(id);_mmPlsPaint();
}
function _mmPlDelete(id){
  const p=_mmPlById(id);if(!p||!confirm(`Удалить плейлист «${p.name}»? Сами треки останутся в «Моей музыке».`))return;
  const pe=_pxMe();pe.mmPl=_mmPls().filter(x=>x.id!==id);_mmPlSave();_pxSheetClose();
  if($('mmPlPage'))_spPop();
  _mmPlsPaint();
}
function _mmPlAddPick(tid){
  const it=_mmFind(tid);if(!it)return;const k=it.cid||it.id;
  _pxSheet(`<div class="px-sh-t">Добавить в плейлист</div><div class="mm-pick">
    <div class="mm-tr" onclick="_mmPlAddNew('${esc(tid)}')"><span class="mm-cv-none mm-pl-new">${_MM_ICO.plus}</span><div class="mm-tr-t"><b>Новый плейлист</b></div></div>
    ${_mmPls().map(p=>`<div class="mm-tr" onclick="_mmPlAdd('${esc(p.id)}','${esc(tid)}')">${_mmPlCover(p)}<div class="mm-tr-t"><b>${esc(p.name)}</b><span>${(p.tr||[]).includes(k)?'Уже здесь':_mmPlItems(p).length+' '+_mmPlural(_mmPlItems(p).length)}</span></div></div>`).join('')}</div>`);
}
function _mmPlAdd(pid,tid){
  const p=_mmPlById(pid),it=_mmFind(tid);if(!p||!it)return;const k=it.cid||it.id;
  p.tr=(p.tr||[]).filter(x=>x!==k&&x!==it.id);p.tr.push(k);   // в конец — станет обложкой
  _mmPlSave();_pxSheetClose();_mmPlsPaint();toast('Добавлено в «'+p.name+'»');
}
function _mmPlAddNew(tid){
  const n=prompt('Название плейлиста','Мой плейлист');if(n==null)return;
  const p={id:'p'+Date.now().toString(36),name:n.trim().slice(0,60)||'Мой плейлист',tr:[],ts:Date.now()};
  _mmPls().unshift(p);_mmPlAdd(p.id,tid);
}
// треки из списка, которых не было, — дособираем, когда файлы добавлены
async function _mmPlRefill(id){
  const p=_mmPlById(id);if(!p||!p.want)return;
  await _mmLoad(true);
  const still=[];let n=0;
  for(const l of p.want){const it=_mmMatchLine(l);if(it){const k=it.cid||it.id;if(!p.tr.includes(k)){p.tr.push(k);n++;}}else still.push(l);}
  p.want=still;_mmPlSave();_mmPlPagePaint(id);_mmPlsPaint();
  toast(n?'Добавлено: '+n+(still.length?', ещё ждут '+still.length:''):'Новых совпадений нет — ждут '+still.length);
}

// добавить в плейлист сразу несколько треков из «Моей музыки»
async function _mmPlPickTracks(pid){
  const p=_mmPlById(pid);if(!p)return;
  await _mmLoad();
  if(!_mm.list.length){toast('В «Моей музыке» пока пусто');return;}
  const have=new Set(p.tr||[]),on=it=>have.has(it.cid)||have.has(it.id);
  const row=(it,d)=>`<div class="mm-tr mm-pk${d?' done':''}" data-id="${esc(it.id)}"${d?'':` onclick="_mmPlPickOne('${esc(pid)}',this)"`}>
      ${it.coverUrl?`<img src="${esc(it.coverUrl)}" alt="">`:`<span class="mm-cv-none">${_MM_ICO.note}</span>`}
      <div class="mm-tr-t"><b>${esc(it.title)}</b><span>${esc(it.artist)}</span></div>${d?'<i class="mm-pk-ok">уже добавлен</i>':`<span class="mm-pk-plus">${_MM_ICO.plus}</span>`}</div>`;
  _pxSheet(`<div class="px-sh-t">Добавить в «${esc(p.name)}»</div>
    <input class="lm-inp mm-q" placeholder="Поиск" oninput="const q=this.value.toLowerCase();document.querySelectorAll('.mm-pk').forEach(r=>r.style.display=r.textContent.toLowerCase().includes(q)?'':'none')">
    <div class="mm-pick mm-pick-w" id="mmPkList">${_mm.list.filter(x=>!on(x)).map(x=>row(x,false)).join('')}<div class="mm-pk-sep" id="mmPkSep">Уже в плейлисте</div>${_mm.list.filter(on).map(x=>row(x,true)).join('')}</div>`);
  $('pxSheet')?.querySelector('.px-sheet-card')?.classList.add('wide');
}
function _mmPlPickOne(pid,el){
  const p=_mmPlById(pid),it=_mmFind(el.dataset.id);if(!p||!it||el.classList.contains('evap'))return;
  const k=it.cid||it.id;p.tr=p.tr||[];if(!p.tr.includes(k)&&!p.tr.includes(it.id))p.tr.push(k);
  _mmPlSave();
  el.classList.add('evap');el.onclick=null;el.removeAttribute('onclick');
  setTimeout(()=>{
    el.classList.remove('evap');el.classList.add('done');
    el.querySelector('.mm-pk-plus')?.replaceWith(Object.assign(document.createElement('i'),{className:'mm-pk-ok',textContent:'уже добавлен'}));
    $('mmPkSep')?.insertAdjacentElement('afterend',el);
    _mmPlPagePaint(pid);_mmPlsPaint();
  },520);
}
// обложки для треков без обложки — из каталога по названию и исполнителю
const _mmCovMap=(()=>{try{return JSON.parse(localStorage.getItem('sl_mmcov')||'{}')||{};}catch(e){return {};}})();
let _mmCovBusy=false;
async function _mmCovFill(){
  if(_mmCovBusy)return;_mmCovBusy=true;
  try{
    let ch=false;
    for(const it of _mm.list){
      if(it.coverUrl)continue;
      const k=(it.artist+'|'+it.title).toLowerCase();
      const miss=_mmCovMap[k]===''||(typeof _mmCovMap[k]==='number'&&Date.now()-_mmCovMap[k]>864e5);
      if(_mmCovMap[k]===undefined||miss){
        const hit=await _plMatch(it.title,it.artist);
        _mmCovMap[k]=hit&&hit.cover?hit.cover:Date.now();
        try{localStorage.setItem('sl_mmcov',JSON.stringify(_mmCovMap));}catch(e){}
        await new Promise(r=>setTimeout(r,250));
      }
      if(typeof _mmCovMap[k]==='string'&&_mmCovMap[k]){it.coverUrl=_mmCovMap[k];ch=true;}
      if(it.local&&typeof _mmCovMap[k]==='string'&&_mmCovMap[k]){   // обложку — на устройство, чтобы была и без сети
        try{const rec=await _mmGetRec(it.id);if(rec&&!rec.cover){const r=await fetch(_mmCovMap[k]);if(r.ok){rec.cover=await r.blob();await _mmPutRec(rec);it.coverUrl=_mm.urls['c'+it.id]=URL.createObjectURL(rec.cover);}}}catch(e){}
      }
    }
    if(ch){_mmPaint();const pp=$('mmPlPage');if(pp)_mmPlPagePaint(pp.dataset.pl);}
  }catch(e){}
  _mmCovBusy=false;
}

// тексты всех треков — скачиваем заранее в фоне (фонотека + плейлист профиля), по одному, уже найденные пропускаем
let _lrcPfBusy=false,_lrcPfAgain=false;
async function _lrcPrefetchAll(){
  if(typeof _lrcFind!=='function'||navigator.onLine===false)return;
  if(_lrcPfBusy){_lrcPfAgain=true;return;}
  _lrcPfBusy=true;
  const user=typeof myUsername==='string'?myUsername:'';
  try{
    const list=[..._mm.list.map(x=>({title:x.title,artist:x.artist,dur:x.dur})),...(_pxMe().playlist||[]).map(x=>({title:x.title,artist:x.artist,dur:x.dur}))];
    const done=new Set();
    for(const t of list){
      if(user&&user!==myUsername)break;
      const k=_lrcKey(t);if(!t.title||done.has(k))continue;done.add(k);
      const c=await _lrcGet(k);if(c&&(c.syncedLyrics||c.plainLyrics))continue;
      if(_lrcMiss[k]&&Date.now()-_lrcMiss[k]<300000)continue;           // недолго ждём перед повторным поиском
      let h;try{h=await _lrcFind(t,true);}catch(e){break;} // сервис недоступен — не запускаем запросы для каждого трека
      if(!h&&navigator.onLine!==false){_lrcMiss[k]=Date.now();try{localStorage.setItem('sl_lrcmiss',JSON.stringify(_lrcMiss));}catch(e){}}
      await new Promise(r=>setTimeout(r,300));
    }
  }catch(e){}
  _lrcPfBusy=false;
  if(_lrcPfAgain){_lrcPfAgain=false;setTimeout(_lrcPrefetchAll,300);}
}
const _lrcMiss=(()=>{try{return JSON.parse(localStorage.getItem('sl_lrcmiss')||'{}')||{};}catch(e){return {};}})();

// все треки из облака — сразу на устройство (в фоне, по одному), чтобы играли без ожидания и без сети
let _mmSyncBusy=false;
async function _mmSyncAll(){
  if(_mmSyncBusy)return;_mmSyncBusy=true;
  try{
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}
    const todo=_mm.list.filter(it=>!it.local&&it.url&&!it.friend);
    if(!todo.length){_mmSyncBusy=false;return;}
    toast('Скачиваем на устройство треков: '+todo.length);
    let done=0,i=0;
    const say=()=>_mmSay(done<todo.length?'Скачиваем музыку на устройство: '+done+' из '+todo.length:'');
    say();
    const worker=async()=>{while(i<todo.length){const it=todo[i++];await _mmCache(it);done++;say();}};
    await Promise.all([worker(),worker(),worker()]);   // по 3 одновременно
    if(done)toast('Музыка на устройстве: '+_mm.list.filter(x=>x.local).length+' из '+_mm.list.length);
    _mmSay('');
  }catch(e){}
  _mmSyncBusy=false;
}

// ════════ Системный плеер: положение трека (перемотка с экрана блокировки / Dynamic Island) ════════
let _msT=0;
function _msPos(force){
  if(!('mediaSession' in navigator)||!_pxAudio||!navigator.mediaSession.setPositionState)return;
  const now=Date.now();if(!force&&now-_msT<4000)return;_msT=now;
  const d=_pxAudio.duration;if(!isFinite(d)||!d)return;
  try{navigator.mediaSession.setPositionState({duration:d,position:Math.min(d,_pxAudio.currentTime||0),playbackRate:_pxAudio.playbackRate||1});}catch(e){}
}

// ════════ Телефон: плеер снизу + полноэкранный плеер ════════
const _mobPl=()=>_compactUI;
const _FP_ICO={
  down:'<svg viewBox="0 0 24 24"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>',
  dl:_mmLineIcon('M12 3v12m-5-5 5 5 5-5M4 16v2a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-2'),
  del:_mmLineIcon('M4 6h16M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6M5.5 6l.82 12.5A2.66 2.66 0 0 0 9 21h6a2.66 2.66 0 0 0 2.68-2.5L18.5 6M10 10v7m4-7v7'),
  ok:'<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>'
};
function _mini(on){
  document.body.classList.toggle('mm-mini-on',!!on);   // место под плеер в ленте сообщений
  let m=$('mmMini');
  if(!on){if(m){_progressStop(m);m.classList.remove('show');clearTimeout(m._t);m._t=setTimeout(()=>{if(!m.classList.contains('show'))m.remove();},300);}return;}
  if(!m){m=document.createElement('div');m.id='mmMini';m.className='mm-mini';
    m.innerHTML=`<div class="mm-mini-cv"></div><div class="mm-mini-t"><b></b><span></span></div>
      <button class="mm-mini-pp" onclick="event.stopPropagation();_islToggle()"></button><div class="mm-mini-prog"><i></i></div>`;
    m.onclick=()=>_fpOpen();document.body.appendChild(m);requestAnimationFrame(()=>m.classList.add('show'));}
  clearTimeout(m._t);m.classList.remove('suck');m.classList.add('show');
  const t=_islTr,pl=!_pxAudio.paused;
  if(m.dataset.id!==String(t.id)||m._toneSrc!==t.cover){m.dataset.id=String(t.id);
    _musicTone(m,t.cover);
    m.querySelector('.mm-mini-cv').innerHTML=t.cover?`<img src="${esc(t.cover)}" alt="">`:`<span class="mm-cv-none">${_MM_ICO.note}</span>`;
    m.querySelector('b').textContent=t.title||'';m.querySelector('.mm-mini-t span').textContent=t.artist||'';}
  _musicPlayIcon(m.querySelector('.mm-mini-pp'),pl);
  _miniProg();
  if($('mmFp'))_fpPaint();
}
// Дорожка движется на частоте композитора. События аудио только
// сверяют часы, включая перемотку, паузу и редкие отсчёты Media3.
function _progressStop(root){
  const ink=root.querySelector('.isl-progress-ink,.mm-mini-prog i');
  if(ink?._clock){ink._clock.cancel();ink._clock=null;}
}
function _progressInk(ink){
  const audio=_pxAudio;
  if(!ink||!audio)return;
  const d=audio.duration,valid=Number.isFinite(d)&&d>0;
  const time=valid?Math.max(0,Math.min(d,audio.currentTime||0)):0;
  const rate=audio.playbackRate||1;
  let clock=ink._clock;
  if(!valid||!ink.animate||audio.paused||audio.seeking||audio.readyState<3||audio._st?.playing===false||
     document.hidden||document.body.classList.contains('perf-noanim')||_islMotion.matches){
    clock?.cancel();ink._clock=null;
    ink.style.transform='scaleX('+(valid?time/d:0)+')';
    return;
  }
  if(!clock||ink._duration!==d||clock.playState==='finished'&&time<d){
    clock?.cancel();
    ink._duration=d;
    clock=ink._clock=ink.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:d*1000,fill:'both'});
    clock.currentTime=time*1000;
  }
  if(clock.playbackRate!==rate)clock.playbackRate=rate;
  if(Math.abs(clock.currentTime-time*1000)>80)clock.currentTime=time*1000;
}
function _miniProg(){
  const m=$('mmMini');
  if(m&&m.classList.contains('show')&&!m.classList.contains('suck'))_progressInk(m.querySelector('.mm-mini-prog i'));
}
function _islProgressSync(){
  if(!_islTr)return;
  _miniProg();
  if(_islOpen)_progressInk($('islR')?.parentNode.querySelector('i'));
}
document.addEventListener('visibilitychange',_islProgressSync);
_islMotion.addEventListener('change',_islProgressSync);
addEventListener('resize',()=>{if(!_islTr)return;_isl();});

// ── полноэкранный плеер ──
let _fpLyOn=false,_fpLines=null,_fpIdx=-2,_fpKey='';
function _fpClose(){
  const w=$('mmFp');if(!w)return;
  w.style.transform='';w.classList.remove('show');$('mmMini')?.classList.remove('hid');
  setTimeout(()=>{if(!w.classList.contains('show')){w._lySize?.disconnect();w.remove();}},480);
}
// свайп вниз — свернуть
function _fpSwipe(w){
  let y0=null,dy=0;
  w.addEventListener('touchstart',e=>{if(e.target.closest('input,button,.fp-ly,.fp-prog'))return;y0=e.touches[0].clientY;dy=0;w.classList.add('drag');},{passive:true});
  w.addEventListener('touchmove',e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);w.style.transform='translateY('+dy+'px)';},{passive:true});
  w.addEventListener('touchend',()=>{if(y0==null)return;y0=null;w.classList.remove('drag');if(dy>110)_fpClose();else w.style.transform='';});
}
// Библиотека и фон по-прежнему используют миниатюру. На большом экране
// берём только встроенную обложку уже скачанного файла, без сетевого запроса.
async function _fpFullArt(track,thumb){
  if(!thumb||!track.mm||!matchMedia('(min-width:655px)').matches)return;
  const item=_mmFind(track.mm);
  if(!item?.local||item.friend)return;
  let src='';
  try{
    if(thumb.complete&&thumb.decode)await thumb.decode().catch(()=>{});
    if(!thumb.isConnected||thumb.naturalWidth>=850)return;
    const audio=(await _mmGetRec(item.id))?.audio;
    if(!audio?.size||!thumb.isConnected)return;
    const header=await audio.slice(0,10).arrayBuffer(),b=new Uint8Array(header);
    if(b.length!==10||b[0]!==73||b[1]!==68||b[2]!==51)return;
    const size=10+(b[6]<<21)+(b[7]<<14)+(b[8]<<7)+b[9];
    const {cover}=_id3Read(await audio.slice(0,Math.min(size,2*1024*1024)).arrayBuffer());
    if(!cover?.size||!thumb.isConnected||!/^image\/(?:jpeg|png|webp)$/i.test(cover.type))return;
    const full=new Image();full.alt='';full.decoding='async';
    full.src=src=URL.createObjectURL(cover);
    await full.decode();
    if(thumb.isConnected&&full.naturalWidth>(thumb.naturalWidth||0)&&full.naturalHeight>(thumb.naturalHeight||0)){
      thumb.replaceWith(full);
    }
  }catch(e){ /* С миниатюрой плеер работает и без ID3. */ }
  finally{if(src)URL.revokeObjectURL(src);}
}
function _fpPaint(){
  const w=$('mmFp'),t=_islTr;if(!w||!t)return;
  const key=String(t.id),changed=_fpKey!==key,cover=t.cover;
  if(changed){_fpKey=key;_fpLines=null;_fpIdx=-2;}
  // Обложка иногда приходит позже самого трека. Не сбрасываем текст песни.
  if(changed||w._cover!==cover){
    w._cover=cover;
    $('fpCover').innerHTML=t.cover?`<img src="${esc(t.cover)}" alt="">`:`<span class="mm-cv-none">${_MM_ICO.note}</span>`;
    _fpFullArt(t,$('fpCover').firstElementChild);
    $('fpTitle').textContent=t.title||'';$('fpArtist').textContent=t.artist||'';
    $('fpBg').style.background='';w.style.setProperty('--kara','#ffffff');_setMusicPalette(w,null);
    $('fpBg').style.setProperty('--fp-cov',t.cover?'url("'+String(t.cover).replace(/"/g,'%22')+'")':'none');
    if(cover)_covPalette(cover).then(p=>{
      const c=p?.tone;
      if(_fpKey!==key||w._cover!==cover||!c||!w.isConnected)return;
      const m=c.match(/hsl\((\d+) (\d+)%/);if(!m)return;const h=m[1],sa=Math.min(80,+m[2]);
      $('fpBg').style.background=`radial-gradient(120% 70% at 50% 18%,hsl(${h} ${sa}% 38%) 0%,hsl(${h} ${sa}% 20%) 45%,hsl(${h} ${Math.round(sa/2)}% 8%) 100%)`;
      w.style.setProperty('--kara',c);_setMusicPalette(w,p);
      for(const el of [$('slIsl'),$('mmMini')])if(el?._toneSrc===cover)_setMusicPalette(el,p);
    });
    if(changed&&_fpLyOn)_fpLyLoad();
  }
  const pp=$('fpPP'),pl=_pxAudio&&!_pxAudio.paused;
  _musicPlayIcon(pp,!!pl);
  _fpDlPaint();_fpProg();
}
// «Скачать» / «Удалить»: трек из моей музыки — на устройство и обратно; трек из чата — в мою музыку
function _fpDlKind(){
  const t=_islTr;if(!t)return null;
  if(t.mm){const it=_mmFind(t.mm);if(!it||it.friend)return null;return {it,local:!!it.local};}
  if(String(t.id).startsWith('ct_'))return {chat:true};
  return null;
}
function _fpDlPaint(){
  const b=$('fpDl');if(!b)return;const k=_fpDlKind();
  b.style.visibility=k?'':'hidden';if(!k)return;
  const st=k.chat?'dl':k.local?'del':'dl';
  if(b.dataset.st!==st){b.dataset.st=st;b.innerHTML=st==='del'?_FP_ICO.del:_FP_ICO.dl;b.title=st==='del'?'Удалить с устройства':'Скачать';}
}
async function _fpDl(){
  const k=_fpDlKind(),b=$('fpDl');if(!k||!b||b.classList.contains('busy'))return;
  b.classList.add('busy');
  try{
    if(k.chat){
      const t=_islTr,blob=await (await fetch(t.url)).blob();await _mmLoad();await _mmAddBlob(blob,(t.artist?t.artist+' - ':'')+(t.title||'track')+'.mp3');
      b.innerHTML=_FP_ICO.ok;b.dataset.st='ok';toast('Трек в «Моей музыке»');
    }else if(k.local){
      const it=k.it;
      if(!it.cid){if(!confirm('Этот трек есть только на этом устройстве. Удалить его совсем?'))throw 0;await _mmDelete(it.id);}
      else{await _mmDelRec(it.id).catch(()=>{});it.local=false;it.url=it.url||_mm.base&&(_mm.base+it.cid)||'';
        if(!it.url){await _mmLoad(true);}toast('Удалено с устройства — осталось в облаке');}
    }else{toast('Скачиваем…');await _mmCache(k.it);toast(k.it.local?'Скачано на устройство':'Не удалось скачать');}
  }catch(e){if(e)toast(e.message||'Не получилось');}
  b.classList.remove('busy');_fpDlPaint();_mmPaint();
}
function _fpProg(){
  const w=$('mmFp');if(!w||!_pxAudio)return;const d=_pxAudio.duration,t=_pxAudio.currentTime;
  _musicProgress('fp',t,d);
  if(_fpLyOn){_fpLyTick();_fpLyLoop();}
}
// На широком экране обложка остаётся слева от текста.
function _fpLyToggle(){
  const w=$('mmFp');if(!w)return;
  _fpLyOn=!_fpLyOn;w.classList.toggle('ly',_fpLyOn);$('fpLyB')?.setAttribute('aria-pressed',String(_fpLyOn));$('fpLyB')?.classList.toggle('on',_fpLyOn);
  if(_fpLyOn){
    const box=$('fpLy');box._u=0;
    if(!w._lySize&&typeof ResizeObserver==='function'){
      w._lySize=new ResizeObserver(()=>{
        if(_fpLyOn&&w.isConnected&&_fpLines?.length){_fpIdx=-2;_fpLyTick(true);}
      });
      w._lySize.observe(box);
    }
    _fpLyLoop();
  }
  if(_fpLyOn){if(!_fpLines)_fpLyLoad();else{_fpIdx=-2;_fpLyTick(true);}}
}
function _fpOff(){   // сдвиг: полный трек — 0, отрывок — если подстраивали в караоке
  const t=_islTr;if(!t)return null;if(t.src==='file'&&!String(t.url||'').includes('dzcdn'))return 0;
  try{const v=localStorage.getItem('sl_kofs_'+(t.dz||t.id));return v==null?null:+v;}catch(e){return null;}
}
// Держим разобранные строки и готовые к вставке узлы только для ближайших
// песен. Вставка перемещает фрагмент, так что повторное открытие создаёт новый.
const _fpReady=new Map();
function _fpRows(hit){
  const prepared=_fpReady.get(hit);if(prepared)return prepared;
  const {lines,plain}=_lrcParts(hit);
  const template=document.createElement('template');
  if(lines.length){
    template.innerHTML='<div class="fp-ly-pad"></div>'+lines.map((l,i)=>`<div class="fp-kl${l.text?'':' gap'}" data-i="${i}" onclick="_fpLine(${i})">${l.text?esc(l.text):'♪'}</div>`).join('')+'<div class="fp-ly-pad"></div>';
  }else{
    template.innerHTML=plain.split('\n').map(l=>`<div class="fp-kl plain">${esc(l)||'&nbsp;'}</div>`).join('');
  }
  const value={lines,fragment:template.content};
  _fpReady.set(hit,value);
  if(_fpReady.size>3)_fpReady.delete(_fpReady.keys().next().value);
  return value;
}
let _fpWarmKey='',_fpNextTimer=0;
function _fpWarmQueue(t){
  const next=t?.mm&&_mm.queue[_mm.qi]===t.mm
    ?(_mm.shuffle?_mm.upNext?.[0]:_mm.queue[_mm.qi+1]||(_mm.repeat==='all'&&_mm.queue[0]))
    :null;
  const key=t?.title?JSON.stringify([t.id,t.artist,t.title,next]):'';
  if(key===_fpWarmKey)return;
  _fpWarmKey=key;
  clearTimeout(_fpNextTimer);
  if(!key)return;
  function warm(song){
    if(!song?.title)return;
    const k=_lrcKey(song),hit=_lrcPeek(k);
    if(!hit&&Date.now()-(_lrcMiss[k]||0)<300000)return;
    (hit?Promise.resolve(hit):_lrcFind(song)).then(value=>{
      if(!value||key!==_fpWarmKey)return;
      const prepare=()=>{
        if(key===_fpWarmKey&&$('fpLy')?._rendered!==value)_fpRows(value);
      };
      if(window.requestIdleCallback)requestIdleCallback(prepare,{timeout:350});else setTimeout(prepare,20);
    }).catch(()=>{});
  }
  warm(t);
  if(next&&next!==t.mm)_fpNextTimer=setTimeout(()=>warm(_mmFind(next)),420);
}
async function _fpLyLoad(){
  const box=$('fpLy'),t=_islTr,key=_fpKey;if(!box||!t)return;
  const seq=box._load=(box._load||0)+1;
  const current=()=>box._load===seq&&_fpKey===key&&box===$('fpLy');
  box._u=0;box._lyrics=null;box._rendered=null;_fpLines=null;
  let hit=_lrcPeek(_lrcKey(t));
  if(!hit){
    box.replaceChildren();
    const timer=setTimeout(()=>{if(current())box.innerHTML='<div class="fp-ly-msg">Ищем текст…</div>';},140);
    try{hit=await _lrcFind(t);}
    catch(e){
      if(current())box.innerHTML='<div class="fp-ly-msg">Не удалось загрузить текст<br><button type="button" onclick="_fpLyLoad()">Повторить</button></div>';
      return;
    }finally{clearTimeout(timer);}
    if(!current())return;
  }
  if(!hit){box.innerHTML='<div class="fp-ly-msg">Текст не найден<br><button type="button" onclick="_fpLyLoad()">Повторить</button></div>';_fpLines=[];return;}
  const ready=_fpRows(hit);
  _fpReady.delete(hit);
  box.replaceChildren(ready.fragment);
  box._rendered=hit;
  _fpLines=ready.lines;_fpIdx=-2;
  if(!_fpLines.length||_fpOff()==null)box.scrollTop=0;
  _fpLyTick(true);_fpLyLoop();
}
// Общая синхронизация окна караоке и плеера. При нормальном ходе песни
// меняются только две строки. После перемотки позицию находим двоичным поиском.
function _lyricFrame(box,lines,tl,previous,selector,follow,ratio,jump){
  let state=box._lyrics;
  if(!state||state.lines!==lines){
    state=box._lyrics={lines,rows:box.querySelectorAll(selector),current:-1};
    previous=-2;
  }
  const {rows}=state;
  let i=state.current;
  if((i>=0&&tl<lines[i].t)||(i+1<lines.length&&tl>=lines[i+1].t)){
    let a=0,b=lines.length;
    while(a<b){const mid=(a+b)>>>1;if(lines[mid].t<=tl)a=mid+1;else b=mid;}
    i=a-1;
  }
  if(i!==previous){
    const from=Math.max(0,Math.min(i,state.current)),to=Math.max(i,state.current);
    for(let n=from;n<=to;n++){
      const row=rows[n];if(!row)continue;
      row.classList.toggle('past',n<i);
      row.classList.toggle('cur',n===i);
    }
    state.current=i;
    const target=rows[Math.max(i,0)];
    // Слова нужны только для подсветки активной строки. Так в первый кадр
    // не приходится рассчитывать стиль и ширину сотен невидимых элементов.
    if(i>=0&&target&&lines[i].text&&!target.firstElementChild)target.innerHTML=_fpWords(lines[i].text);
    if(follow&&target){
      const align=()=>{
        if(box._lyrics===state&&state.current===i&&box.isConnected)
          box.scrollTo({top:target.offsetTop-box.clientHeight*ratio,behavior:jump?'instant':'smooth'});
      };
      if(jump)requestAnimationFrame(align);else align();
    }
  }
  if(i>=0&&rows[i])_kwFill(rows[i],lines,i,tl);
  return i;
}
function _fpLyTick(jump){
  const box=$('fpLy');if(!box||!_fpLines?.length||!_pxAudio)return;
  if(box._track!==_islTr||box._offset===undefined){
    box._track=_islTr;box._offset=_fpOff();
  }
  if(box._offset==null)return;
  _fpIdx=_lyricFrame(box,_fpLines,_pxAudio.currentTime+box._offset,_fpIdx,'.fp-kl',
    !box._u||Date.now()-box._u>=3000,.36,jump);
}
// строка → слова (заливка идёт по словам, а не одним градиентом по блоку: иначе перенесённая строка
// заливалась обеими половинами сразу и «обгоняла» пение)
function _fpWords(t){
  const ws=String(t).split(/(\s+)/);let n=0;const cnt=ws.filter(w=>w&&!/^\s+$/.test(w)).length;
  return ws.map(w=>{if(!w)return '';if(/^\s+$/.test(w))return ' ';
    const d=(-(1-n/Math.max(1,cnt))*1.1).toFixed(2);n++;
    return `<span class="kw" style="animation-delay:${d}s">${esc(w)}</span>`;}).join('');
}
// сколько строку реально поют: по длине текста (~13 знаков/с), но не дольше паузы до следующей строки
function _fpSungDur(text,gap){const n=String(text||'').replace(/\s+/g,'').length;return Math.max(.7,Math.min(gap*.92,n/13+.35));}
// заливка текущей строки по словам (общая для полного плеера на телефоне и окна караоке на ПК)
function _kwFill(cur,L,i,tl){
  let f=cur._fill;
  if(!f){
    const next=L[i+1]?.t??(L[i].t+4);
    const duration=_fpSungDur(L[i].text,Math.max(.3,next-L[i].t));
    const words=Array.from(cur.querySelectorAll('.kw'));
    let total=0;
    const starts=words.map(w=>{const x=total;total+=w.textContent.length;return x;});
    starts.push(total);
    f=cur._fill={words,starts,total,duration,last:-1};
  }
  const at=Math.max(0,Math.min(1,(tl-L[i].t)/f.duration))*f.total;
  if(f.last===at)return;
  const min=Math.min(at,f.last),max=Math.max(at,f.last);
  for(let n=0;n<f.words.length;n++){
    const a=f.starts[n],b=f.starts[n+1];
    if(a>max)break;
    if(b<min||a===b)continue;
    const word=f.words[n],v=Math.round(Math.max(0,Math.min(1,(at-a)/(b-a)))*1000);
    if(word._wp===v)continue;
    word._wp=v;word.style.setProperty('--wp',v/10+'%');word.classList.toggle('done',v===1000);
  }
  f.last=at;
}
function _fpLine(i){
  if(!_fpLines||!_fpLines[i]||!_pxAudio)return;
  const off=_fpOff();
  if(off===0){_pxAudio.currentTime=_fpLines[i].t;}
  else{const t=_islTr;const v=_fpLines[i].t-_pxAudio.currentTime;try{localStorage.setItem('sl_kofs_'+(t.dz||t.id),v.toFixed(2));}catch(e){}}
  const box=$('fpLy');if(box)box._offset=undefined;
  _fpIdx=-2;_fpLyTick();
}
document.addEventListener('touchmove',e=>{const b=e.target.closest&&e.target.closest('#fpLy');if(b)b._u=Date.now();},{passive:true});
document.addEventListener('wheel',e=>{const b=e.target.closest&&e.target.closest('#fpLy');if(b)b._u=Date.now();},{passive:true});

// ════════ Android: системный плеер (шторка, экран блокировки) через SlonMedia (APK 1.6.4+) ════════
const _NM=()=>typeof IS_NATIVE!=='undefined'&&IS_NATIVE&&window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.SlonMedia;
let _nmKey='',_nmLis=false;
async function _nmCoverOf(src){
  if(!src)return '';if(/^(https?:|data:)/.test(src))return src;
  try{const b=await (await fetch(src)).blob();return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=()=>r('');f.readAsDataURL(b);});}catch(e){return '';}
}
async function _nmSync(){
  const P=_NM();if(!P)return;
  if(!_nmLis){_nmLis=true;
    try{P.addListener('media',e=>{const a=e&&e.action;
      if(a==='play')_pxAudio&&_pxAudio.play().catch(()=>{});else if(a==='pause')_pxAudio&&_pxAudio.pause();
      else if(a==='next')_islStep(1);else if(a==='prev')_islStep(-1);
      else if(a==='seek'&&_pxAudio)_pxAudio.currentTime=(e.pos||0)/1000;else if(a==='stop')_islClose();});}catch(e){}}
  const t=_islTr;
  if(!t||!_pxAudio||String(_pxAudioId)!==String(t.id)){if(_nmKey){_nmKey='';P.stop().catch(()=>{});}return;}
  const k=String(t.id);let cover;
  if(k!==_nmKey){_nmKey=k;cover=await _nmCoverOf(t.cover);}
  const d=_pxAudio.duration;
  P.update(Object.assign({title:t.title||'',artist:t.artist||'',playing:!_pxAudio.paused,pos:Math.round((_pxAudio.currentTime||0)*1000),dur:isFinite(d)?Math.round(d*1000):0},cover!==undefined?{cover}:{})).catch(()=>{});
}

// ════════ Android: музыка играет нативным плеером (Media3/ExoPlayer, APK 1.6.7+) ════════
// Весь интерфейс (остров, плеер снизу, полноэкранный, текст) работает с _pxAudio — подставляем ему
// «нативную обёртку» с тем же поведением (play/pause/currentTime/duration/события), а звук и очередь
// плейлиста живут в системном плеере Android: его видят шторка, экран блокировки и острова оболочек
// (ColorOS, HyperOS, OriginOS, MagicOS, HarmonyOS); следующий трек включается сам при погашенном экране.
// Треки, которых ещё нет в облаке (только на этом устройстве), и треки из чатов играют как раньше.
const _NPL=()=>typeof IS_NATIVE!=='undefined'&&IS_NATIVE&&window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.SlonPlayer;
let _webAudio=null,_npLis=false;const _npBad=new Set();
const _npa={
  _on:{},_st:{playing:false,want:false,pos:0,dur:0,id:''},_stT:Date.now(),_ids:[],
  onplay:null,onpause:null,onended:null,playbackRate:1,volume:1,muted:false,src:'native',
  get paused(){return !this._st.want;},
  get currentTime(){return (this._st.pos+(this._st.playing?Date.now()-this._stT:0))/1000;},
  set currentTime(v){const P=_NPL();if(P)P.seek({pos:Math.max(0,Math.round(v*1000))}).catch(()=>{});this._st.pos=v*1000;this._stT=Date.now();this._fire('seeked');this._fire('timeupdate');},
  get duration(){return this._st.dur?this._st.dur/1000:(_mm.cur&&_mm.cur.dur)||NaN;},
  play(){const P=_NPL();if(P)P.play().catch(()=>{});this._st.want=true;this._fire('play');return Promise.resolve();},
  pause(){const P=_NPL();if(P)P.pause().catch(()=>{});this._st.want=false;this._fire('pause');},
  addEventListener(e,f){(this._on[e]=this._on[e]||[]).push(f);},
  removeEventListener(e,f){this._on[e]=(this._on[e]||[]).filter(x=>x!==f);},
  _fire(e){for(const f of this._on[e]||[])try{f({type:e});}catch(x){}const h=this['on'+e];if(typeof h==='function')try{h({type:e});}catch(x){}}
};
_npa.onplay=_npa.onpause=_npa.onended=()=>{try{_pxBtns();}catch(e){}};
// ссылка на трек для нативного плеера: облако (своё или друга) — да; только на устройстве — нет
function _npUrl(it){
  if(!it||_npBad.has(it.id))return null;
  if(it.url&&/^https?:/.test(it.url))return it.url;
  if(it.cid&&_mm.base)return _mm.base+it.cid;
  return null;
}
function _npCover(it){
  if(!it)return '';
  if(/^https?:/.test(it.coverUrl||''))return it.coverUrl;
  return _npCovC[it.id]||'';
}
const _npCovC={};
// обложки с устройства (blob:) → маленький JPEG 256px в data: (Media3 берёт картинку прямо из данных трека)
async function _npCoversPrep(items){
  await Promise.all(items.map(async it=>{
    if(!it||_npCovC[it.id]||!it.coverUrl||/^https?:/.test(it.coverUrl))return;
    try{
      const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=it.coverUrl;});
      const k=256/Math.max(img.naturalWidth,img.naturalHeight,1),c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(img.naturalWidth*Math.min(1,k)));c.height=Math.max(1,Math.round(img.naturalHeight*Math.min(1,k)));
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);_npCovC[it.id]=c.toDataURL('image/jpeg',.82);
    }catch(e){}
  }));
}
function _npListen(){
  const P=_NPL();if(!P||_npLis)return;_npLis=true;
  P.addListener('state',st=>{
    const was=_npa._st,idCh=st.id&&st.id!==was.id;
    const pred=_npa.currentTime*1000;
    if(!idCh&&st.playing&&was.playing&&Math.abs(pred-st.pos)<600)st=Object.assign({},st,{pos:pred+(st.pos-pred)*0.25});
    _npa._st=st;_npa._stT=Date.now();
    if(_pxAudio!==_npa)return;
    if(idCh){                                           // натив сам перешёл к другому треку
      const it=_mmFind(st.id);
      if(it){const tr=_mmTr(it);tr.url=_npUrl(it)||'';_mm.cur=tr;_islTr=tr;_pxAudioId=tr.id;_mm.qi=_mm.queue.indexOf(it.id);
        _npa._fire('loadedmetadata');_isl();_mmPaint();
        if($('pxKara')&&typeof _kr!=='undefined'&&_kr&&_kr.tr&&_kr.tr.mm!==it.id)_pxLyrics(tr);}
    }
    if(!!st.want!==!!was.want)_npa._fire(st.want?'play':'pause');
    if(st.ended&&!was.ended)_npa._fire('ended');
    _npa._fire('timeupdate');
  });
  P.addListener('error',e=>{                             // нет сети и трек не скачан — пробуем с устройства
    const it=e&&_mmFind(e.id);if(!it)return;
    _npBad.add(it.id);
    if(it.local){toast('Нет сети — включаю с устройства');_mmPlay(it.id,_mm.queue);}
    else toast('Трек не скачан на устройство — нужна сеть');
  });
  P.addListener('cached',e=>{
    if(!e||!e.ok)return;const it=_mm.list.find(x=>_npUrl(x)===e.url);if(it&&!it.ncached){it.ncached=true;_mm._npDone=(_mm._npDone||0)+1;_npSayProg();_mmPaint();}
  });
}
// запуск списка (плейлист, моя музыка, фонотека друга)
{const f=_mmPlay;_mmPlay=async function(id,list){
  const P=_NPL();
  const ids=list||(_mm.queue.includes(id)?_mm.queue:_mmFiltered().map(x=>x.id));
  const items=P?ids.map(x=>_mmFind(x)).filter(Boolean):[];
  const ok=P&&items.length&&items.every(x=>_npUrl(x));
  if(!ok){
    if(_pxAudio===_npa){try{P&&P.pause();}catch(e){}_pxAudio=_webAudio;}
    return f.apply(this,arguments);
  }
  _npListen();
  const it=_mmFind(id);if(!it)return;
  if(!_mm.fromHist&&_mm.cur&&_mm.cur.mm&&_mm.cur.mm!==id){_mm.hist.push(_mm.cur.mm);if(_mm.hist.length>200)_mm.hist.shift();}
  _mm.fromHist=false;
  if(list&&_mm.src==null)_mm.src='lib';
  _mm.queue=ids;_mm.qi=ids.indexOf(id);
  if(_pxAudio===_npa&&_npa._st.id===it.id&&_npa._ids.join()===ids.join()){if(_npa.paused)_npa.play();else _npa.pause();return;}
  if(_pxAudio&&_pxAudio!==_npa){try{_pxAudio.pause();}catch(e){}_webAudio=_pxAudio;}
  _pxAudio=_npa;_mmHook();
  const tr=_mmTr(it);tr.url=_npUrl(it);_mm.cur=tr;_islTr=tr;_pxAudioId=tr.id;
  _fpWarmQueue(tr);
  _npa._ids=ids;_npa._st=Object.assign({},_npa._st,{id:it.id,pos:0,dur:(it.dur||0)*1000,want:true,playing:false});_npa._stT=Date.now();
  if($('pxKara')){const lp=_pxLyrics(tr);$('pxKara')?.classList.add('swap');await Promise.race([lp,new Promise(r=>setTimeout(r,12000))]);}
  await _npCoversPrep(items);
  await P.setQueue({items:items.map(x=>({id:x.id,url:_npUrl(x),title:x.title||'',artist:x.artist||'',cover:_npCover(x)})),
    index:ids.indexOf(id),pos:0,play:true,shuffle:!!_mm.shuffle,repeat:'off'}).catch(e=>toast('Плеер: '+(e.message||e)));
  _npa._fire('play');_isl();_mmBar();_mmPaint();
};}
// назад / вперёд / перемешивание / стоп — командами нативному плееру
{const f=_mmStep;_mmStep=function(d){
  const P=_NPL();
  if(P&&_pxAudio===_npa){
    (d>0?P.next():P.prev()).then(()=>P.play()).catch(()=>{});
    _npa._st=Object.assign({},_npa._st,{want:true});_npa._fire('play');
    return;
  }
  return f.apply(this,arguments);
};}
{const f=_mmShufToggle;_mmShufToggle=function(){const r=f.apply(this,arguments);const P=_NPL();if(P&&_pxAudio===_npa)P.setShuffle({on:!!_mm.shuffle}).catch(()=>{});return r;};}
{const f=_islClose;_islClose=function(){const P=_NPL();if(P&&_pxAudio===_npa){P.stop().catch(()=>{});_pxAudio=_webAudio;}return f.apply(this,arguments);};}
// другой звук (трек из чата, отрывок в профиле) — нативный плеер на паузу, дальше играет браузер
{const f=_pxPlay;_pxPlay=async function(){
  const P=_NPL();
  if(P&&_pxAudio===_npa){try{P.pause();}catch(e){}_pxAudio=_webAudio;}
  return f.apply(this,arguments);
};}
// старое «зеркало» плеера в шторке не нужно, когда играет настоящий нативный плеер
{const f=_nmSync;_nmSync=async function(){
  if(_NPL()&&_pxAudio===_npa){const M=_NM();if(M&&_nmKey){_nmKey='';M.stop().catch(()=>{});}return;}
  return f.apply(this,arguments);
};}
// без сети: в приложении треки скачиваются в кеш нативного плеера (а не в IndexedDB — без дублей на телефоне)
function _npSayProg(){const n=_mm._npTodo||0,d=_mm._npDone||0;_mmSay(n&&d<n?'Скачиваем музыку на устройство: '+d+' из '+n:'');}
{const f=_mmSyncAll;_mmSyncAll=async function(){
  const P=_NPL();if(!P)return f.apply(this,arguments);
  _npListen();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}
  const urls=_mm.list.filter(x=>!x.friend).map(_npUrl).filter(Boolean);if(!urls.length)return;
  let have=[];try{have=(await P.cached({urls})).urls||[];}catch(e){}
  const hs=new Set(have);for(const it of _mm.list)if(hs.has(_npUrl(it)))it.ncached=true;
  const todo=urls.filter(u=>!hs.has(u));_mm._npTodo=todo.length;_mm._npDone=0;
  if(todo.length&&navigator.onLine!==false){toast('Скачиваем на устройство треков: '+todo.length);_npSayProg();P.cache({urls:todo}).catch(()=>{});}
  _mmPaint();
};}
{const f=_mmStatus;_mmStatus=function(it){
  if(_NPL()&&it&&it.ncached&&_mm.up[it.id]==null)return `<span class="mm-st ok" title="На устройстве">${_MM_ICO.cloud}</span>`;
  return f.apply(this,arguments);
};}

// текст в полноэкранном плеере обновляется каждый кадр — заливка строки плавная, строки не запаздывают
let _fpRaf=0;
function _fpLyLoop(){
  if(_fpRaf||!_fpLyOn||!_fpLines?.length||!_pxAudio||_pxAudio.paused)return;
  const step=()=>{
    _fpRaf=0;
    if(!_fpLyOn||!_fpLines?.length||!_pxAudio||_pxAudio.paused||!$('mmFp'))return;
    _fpLyTick();
    _fpRaf=requestAnimationFrame(step);
  };
  _fpRaf=requestAnimationFrame(step);
}

// телефон: открыт ли чат (список спрятан)
function _mobChat(){const sb=document.getElementById('sidebar');return !!sb&&!sb.classList.contains('open');}
// переходы чат ↔ список: плеер сам переезжает (остров сверху / плеер снизу)
{
  const sidebar=$('sidebar'),mq=matchMedia('(max-width:640px)');
  let last=mq.matches&&!_mobChat(),wide=sidebar?.classList.contains('mx-fullscreen-active');
  function movePlayer(){
    const mini=mq.matches&&!_mobChat();
    const full=sidebar?.classList.contains('mx-fullscreen-active');
    if(wide!==full){wide=full;const w=$('slIsl');if(w)_islPlace(w);}
    if(mini===last)return;
    last=mini;
    if(_islTr)_isl();
  }
  if(sidebar)new MutationObserver(movePlayer).observe(sidebar,{attributes:true,attributeFilter:['class']});
  mq.addEventListener('change',movePlayer);
}
// после загрузки фонотеки — вычистить мусор из названий старых треков
{const f=_mmLoad;let busy=false;_mmLoad=async function(){const r=await f.apply(this,arguments);
  if(!busy&&_mm.list.length){busy=true;try{await _mmCleanAll();}catch(e){}busy=false;}return r;};}

// Когда сеть вернулась, обновляем каталог и повторяем только прерванные загрузки.
window.addEventListener('online',()=>{
  if(!myUsername)return;
  setTimeout(()=>{
    if(!myUsername)return;
    _mmCloudRefresh(myUsername);
    _mmSyncAll();
    _lrcPrefetchAll();
    if(typeof _fpLyOn!=='undefined'&&_fpLyOn&&_fpLines===null)_fpLyLoad();
  },1200);
});
