// ════════════════════════════════════════
// ── ПРОФИЛЬ+: соцсети, доп. юзернеймы, цвет ника, музыка, дата регистрации,
//    подарки и публикации (архив историй) ──
// Всё лежит в одном поле профиля px и расходится так же, как остальной профиль:
// публичный профиль + hello собеседникам + синхронизация между своими устройствами.
// Музыка — каталог Deezer (обложка, 30-секундный отрывок), тексты — LRCLIB.
// Скачивания треков из каталогов нет: это чужая музыка.
// ════════════════════════════════════════
let myPX={},_pxUser=null;
let peerPX=(()=>{try{return JSON.parse(localStorage.getItem('sl_peerPX')||'{}')||{};}catch(e){return {};}})();
function _pxMe(){
  if(_pxUser!==myUsername){_pxUser=myUsername;try{myPX=JSON.parse(localStorage.getItem('sl_u_'+myUsername+'_px')||'{}')||{};}catch(e){myPX={};}}
  return myPX;
}
function _pxSave(publish){
  try{localStorage.setItem('sl_u_'+myUsername+'_px',JSON.stringify(myPX));}catch(e){}
  if(publish){try{saveAll();}catch(e){} if(_fbMode&&typeof _broadcastHello==='function')_broadcastHello();}
}
function _pxPeerSave(){try{localStorage.setItem('sl_peerPX',JSON.stringify(peerPX));}catch(e){}}
// что видят другие
function _pxPublic(){const p=_pxMe();return {socials:p.socials||[],aliases:p.aliases||[],name:p.name||null,track:p.track||null,playlist:(p.playlist||[]).slice(0,10),reg:p.reg||0};}
const _pxLimitAliases=()=>myPremium?5:1;
const _pxLimitSocials=()=>myPremium?8:3;

// ── синхронизация ──
if(typeof PS_FIELDS==='object')PS_FIELDS.px=[()=>_pxMe(),v=>{if(v&&typeof v==='object'){myPX=v;_pxSave(false);}}];
{const f=_myHelloFor;_myHelloFor=function(pid){const d=f.apply(this,arguments);d.px=_pxPublic();return d;};}
{const f=_myPublicProfile;_myPublicProfile=function(base){const d=f.apply(this,arguments);d.px=_pxPublic();return d;};}
{const f=_applyExtraProfile;_applyExtraProfile=function(pid,d){const r=f.apply(this,arguments);if(d&&d.px&&typeof d.px==='object'){peerPX[pid]=d.px;_pxPeerSave();}return r;};}
// дата регистрации — с сервера, один раз
setTimeout(async function _pxReg(){
  try{
    if(!myUsername||typeof _apiToken!=='function'||!_apiToken()){setTimeout(_pxReg,15000);return;}
    const p=_pxMe();if(p.reg)return;
    const d=await api('/auth/me');
    if(d.created){p.reg=d.created;_pxSave(true);}
  }catch(e){}
},6000);

// ════════ Оформление ника ════════
const NAME_STYLES=[
  {id:'',name:'Обычный',prem:false},
  ...LOOKS.map(p=>({id:'s:'+p.light,name:p.name,prem:false})),
  ...LOOKS.map(p=>({id:'g:'+p.light+','+p.accent+','+p.light,name:p.name,prem:p.prem}))
];
function _nmStyleAttr(id){
  if(typeof id!=='string')return '';
  if(/^s:#[0-9a-f]{6}$/i.test(id))return ` class="nm-st" style="color:${id.slice(2)}"`;
  if(id.startsWith('g:')){const c=id.slice(2).split(',').filter(x=>/^#[0-9a-f]{3,8}$/i.test(x));if(!c.length)return '';
    return ` class="nm-st nm-grad" style="--nm:linear-gradient(90deg,${[...c,c[0]].join(',')})"`;}
  return '';
}
function _nmWrap(html,text,id){
  if(!id||!text)return html;
  const e=esc(text),i=html.indexOf(e);if(i<0)return html;
  return html.slice(0,i)+`<span${_nmStyleAttr(id)}>${e}</span>`+html.slice(i+e.length);
}

// ════════ Соцсети ════════
const SOCIALS=[
  [/(^|\.)t\.me$|telegram/i,'Telegram','#2aabee','tg'],[/vk\.com|vk\.ru/i,'VK','#0077ff','VK'],[/instagram/i,'Instagram','#e1306c','IG'],
  [/tiktok/i,'TikTok','#111','TT'],[/youtu/i,'YouTube','#ff0000','yt'],[/twitch/i,'Twitch','#9146ff','TW'],[/github/i,'GitHub','#24292f','GH'],
  [/discord/i,'Discord','#5865f2','DS'],[/(^|\.)x\.com$|twitter/i,'X','#000','X'],[/soundcloud/i,'SoundCloud','#ff5500','SC'],
  [/spotify/i,'Spotify','#1db954','SP'],[/steam/i,'Steam','#1b2838','ST'],[/pinterest/i,'Pinterest','#e60023','P'],[/reddit/i,'Reddit','#ff4500','R'],
];
function _socInfo(url){
  let host='';try{host=new URL(url).hostname.replace(/^www\./,'');}catch(e){}
  const m=SOCIALS.find(s=>s[0].test(host));
  return {host,name:m?m[1]:host||'Ссылка',color:m?m[2]:'#5b6b7c',tag:m?m[3]:''};
}
function _socIco(url){
  const s=_socInfo(url);
  let g;
  if(s.tag==='tg')g='<svg viewBox="0 0 24 24"><path fill="#fff" d="M20.7 4.3 3.2 11c-1.2.5-1.2 1.2-.2 1.5l4.5 1.4 1.7 5.3c.2.6.4.7.8.7s.6-.2.9-.5l2.2-2.1 4.5 3.3c.8.5 1.4.2 1.6-.8l2.9-13.8c.3-1.2-.4-1.8-1.4-1.4zM8.6 13.1l8.4-5.3c.4-.2.7-.1.4.2l-6.8 6.2-.3 3.1z"/></svg>';
  else if(s.tag==='yt')g='<svg viewBox="0 0 24 24"><path fill="#fff" d="M9.5 8.2v7.6l6.5-3.8z"/></svg>';
  else if(s.tag)g=`<b>${s.tag}</b>`;
  else g='<svg viewBox="0 0 24 24"><path fill="#fff" d="M10.6 13.4a1 1 0 0 0 1.4 0l4-4a3 3 0 0 0-4.2-4.2l-1.5 1.5 1.4 1.4 1.5-1.5a1 1 0 0 1 1.4 1.4l-4 4a1 1 0 0 0 0 1.4zm2.8-2.8a1 1 0 0 0-1.4 0l-4 4a3 3 0 0 0 4.2 4.2l1.5-1.5-1.4-1.4-1.5 1.5a1 1 0 0 1-1.4-1.4l4-4a1 1 0 0 0 0-1.4z"/></svg>';
  return `<span class="soc-ico" style="background:${s.color}">${g}</span>`;
}
function _socNorm(u){u=String(u||'').trim();if(!u)return '';if(!/^https?:\/\//i.test(u))u='https://'+u;try{const x=new URL(u);return x.protocol==='https:'||x.protocol==='http:'?x.href:'';}catch(e){return '';}}

// ════════ Музыка: Deezer (JSONP — без ключа и без CORS) ════════
function _dzJsonp(path){
  return new Promise((res,rej)=>{
    const cb='_dz'+Math.random().toString(36).slice(2);
    const s=document.createElement('script');
    const t=setTimeout(()=>{cleanup();rej(new Error('Каталог не отвечает'));},9000);
    function cleanup(){clearTimeout(t);delete window[cb];s.remove();}
    window[cb]=d=>{cleanup();res(d);};
    s.src='https://api.deezer.com'+path+(path.includes('?')?'&':'?')+'output=jsonp&callback='+cb;
    s.onerror=()=>{cleanup();rej(new Error('Каталог недоступен'));};
    document.head.appendChild(s);
  });
}
const _trOf=x=>({id:x.id,title:x.title_short||x.title,artist:x.artist?.name||'',cover:x.album?.cover_medium||x.album?.cover||'',dur:x.duration||0});
async function _dzSearch(q){const d=await _dzJsonp('/search?limit=20&q='+encodeURIComponent(q));return (d.data||[]).map(_trOf);}
// ссылка на отрывок подписана и живёт недолго — берём свежую перед воспроизведением
async function _dzPreview(id){const d=await _dzJsonp('/track/'+encodeURIComponent(id));return d.preview||'';}

let _pxAudio=null,_pxAudioId=null;
async function _pxPlay(tr,btn){
  if(!tr)return;
  if(tr.src==='sc'){_pxAudio?.pause();_pxScSheet(tr);return;}
  if(_pxAudio&&_pxAudioId===tr.id&&!_pxAudio.paused){_pxAudio.pause();_pxBtns();return;}
  try{
    if(!_pxAudio){_pxAudio=new Audio();_pxAudio.onended=_pxAudio.onpause=_pxAudio.onplay=_pxBtns;}
    if(_pxAudioId!==tr.id){_pxAudioId=tr.id;btn?.classList.add('busy');_pxAudio.src=tr.src==='file'?tr.url:tr.src==='au'?await _auStream(tr):await _dzPreview(tr.id);
      if(tr.start){await new Promise(r=>{_pxAudio.onloadedmetadata=r;setTimeout(r,4000);});try{_pxAudio.currentTime=tr.start;}catch(e){}}}
    await _pxAudio.play();
  }catch(e){toast('Не удалось включить отрывок');}
  finally{btn?.classList.remove('busy');_pxBtns();}
}
function _pxBtns(){
  document.querySelectorAll('[data-trplay]').forEach(b=>{
    const on=_pxAudio&&!_pxAudio.paused&&String(_pxAudioId)===b.dataset.trplay;
    b.classList.toggle('on',!!on);
    b.innerHTML=on?'<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
  });
}
// ════════ Текст песни — режим караоке ════════
// Синхронные строки из LRCLIB ([мм:сс.xx] строка). Текущая строка выделена цветом и заливается
// по ходу пения, уже спетые — светлые, будущие — приглушены; окно само прокручивается.
// Нажатие на строку — перемотка. Синхронизация — только у полных треков (свой файл):
// у 30-секундных отрывков неизвестно, с какого места песни они вырезаны.
function _lrcParse(s){
  const out=[];
  for(const line of String(s||'').split('\n')){
    const tags=[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];if(!tags.length)continue;
    const text=line.replace(/\[[^\]]*\]/g,'').trim();
    for(const m of tags)out.push({t:+m[1]*60+ +m[2],text});
  }
  out.sort((a,b)=>a.t-b.t);
  return out;
}
let _kr=null;      // {tr, lines, synced, raf, idx}
// ── поиск текста (LRCLIB) с кешем на устройстве: найденный текст больше не ищется ──
let _lrcDbP=null;
function _lrcDb(){return _lrcDbP||(_lrcDbP=new Promise((res,rej)=>{const r=indexedDB.open('slon_lrc',1);r.onupgradeneeded=()=>r.result.createObjectStore('l');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}).catch(e=>{_lrcDbP=null;throw e;}));}
// Только недавно открытые тексты. Обход всей медиатеки для синхронизации
// не вытесняет играющий трек и не создаёт вторую копию базы в памяти.
const _lrcHot=new Map(),_lrcReads=new Map();
function _lrcPeek(k){
  const key=_lrcScope(k),v=_lrcHot.get(key);if(!v)return null;
  _lrcHot.delete(key);_lrcHot.set(key,v);
  return v;
}
function _lrcRemember(k,v){
  if(!v||!(v.syncedLyrics||v.plainLyrics))return;
  const key=_lrcScope(k);
  _lrcHot.delete(key);_lrcHot.set(key,v);
  if(_lrcHot.size>24)_lrcHot.delete(_lrcHot.keys().next().value);
}
async function _lrcGet(k,warm=false){
  const cached=_lrcPeek(k);if(cached)return cached;
  const key=_lrcScope(k);
  let read=_lrcReads.get(key);
  if(!read){
    read=_lrcDb().then(db=>new Promise(res=>{
      const tx=db.transaction('l'),store=tx.objectStore('l');
      tx.onabort=()=>res(null);
      const q=store.get(key);
      q.onsuccess=()=>{
        // Старые версии сохраняли публичный ответ LRCLIB по названию без имени аккаунта.
        if(q.result||key===k){res(q.result||null);return;}
        const old=store.get(k);old.onsuccess=()=>res(old.result||null);
      };
    })).catch(()=>null).finally(()=>_lrcReads.delete(key));
    _lrcReads.set(key,read);
  }
  const value=await read;
  if(_lrcScope(k)!==key)return null;
  const newer=_lrcPeek(k);if(newer)return newer;
  if(warm)_lrcRemember(k,value);
  return value;
}
async function _lrcPut(k,v){
  const key=_lrcScope(k);
  _lrcRemember(k,v);
  try{
    const db=await _lrcDb();
    await new Promise((res,rej)=>{
      const tx=db.transaction('l','readwrite');tx.objectStore('l').put(v,key);
      tx.oncomplete=res;tx.onerror=tx.onabort=()=>rej(tx.error);
    });
  }catch(e){}
}
const _lrcKey=tr=>(String(tr.artist||'')+'|'+String(tr.title||'')).toLowerCase();
const _lrcScope=k=>typeof myUsername==='string'&&myUsername?myUsername+'\0'+k:k;
// чистка названия от мусора (номер трека, «_», скобки, feat/prod, сайты, mp3)
function _lrcClean(s){
  return String(s||'').toLowerCase().replace(/[_]+/g,' ').replace(/\.(mp3|m4a|flac|ogg|wav)$/,'')
    .replace(/\(.*?\)|\[.*?\]|\{.*?\}/g,' ').replace(/\b(feat|ft|prod|при уч|remix by)\b.*$/,' ')
    .replace(/\b(hitmos|zaycev|zvuk|muzofond|mp3|official|audio|video|lyrics|текст)\b/g,' ')
    .replace(/^\s*\d{1,3}\s*[.)\-–—]?\s+/,'').replace(/[^a-zа-яё0-9 ]+/gi,' ').replace(/\s+/g,' ').trim();
}
// похожесть «по слогам»: доля общих пар букв (коэффициент Дайса)
function _lrcSim(a,b){
  a=a.replace(/ /g,'');b=b.replace(/ /g,'');if(!a||!b)return 0;if(a===b)return 1;
  const bg=s=>{const m=new Map();for(let i=0;i<s.length-1;i++){const k=s.slice(i,i+2);m.set(k,(m.get(k)||0)+1);}return m;};
  const A=bg(a),B=bg(b);let n=0;for(const [k,v] of A)n+=Math.min(v,B.get(k)||0);
  return 2*n/Math.max(1,(a.length-1)+(b.length-1));
}
// Импорт, караоке, обложка плеера и очередь могут одновременно ждать один текст.
const _lrcPending=new Map(),_lrcParsed=new WeakMap();
let _lrcCooldown=0;
function _lrcParts(v){
  let ready=_lrcParsed.get(v);if(ready)return ready;
  let lines=_lrcParse(v.syncedLyrics),plain=String(v.plainLyrics||'').trim();
  const sung=lines.filter(l=>l.text),end=sung[sung.length-1]?.t||0;
  const full=sung.length>=4&&(!v.duration||end>=v.duration*.55);
  // Случается короткий обрывок с метками времени и полный обычный текст.
  if(!sung.length||(!full&&plain.split('\n').filter(l=>l.trim()).length>sung.length*1.35))lines=[];
  ready={lines,plain,full};
  _lrcParsed.set(v,ready);return ready;
}
function _lrcFind(tr,checked=false){
  const k=_lrcKey(tr),key=_lrcScope(k);
  let job=_lrcPending.get(key);
  if(!job){
    job=_lrcLookup(tr,k,key,checked).finally(()=>_lrcPending.delete(key));
    _lrcPending.set(key,job);
  }
  return job;
}
// При массовом импорте одновременно ищем до трёх песен. Чтение с диска
// не занимает сетевое место, а играющий трек проходит первым.
const _lrcWaiting=new Map();
let _lrcBusy=0;
async function _lrcLookup(tr,k,key,checked){
  const saved=checked?null:await _lrcGet(k,true);
  if(_lrcScope(k)!==key)throw Error('Сменился аккаунт');
  if(saved&&(saved.syncedLyrics||saved.plainLyrics))return saved;
  if(_lrcBusy>=3)await new Promise(res=>_lrcWaiting.set(key,res));
  else _lrcBusy++;
  try{
    if(_lrcScope(k)!==key)throw Error('Сменился аккаунт');
    const incoming=typeof _lrcPeek==='function'&&_lrcPeek(k);
    if(incoming)return incoming;
    return await _lrcSearch(tr,k,key);
  }finally{
    const playing=typeof _islTr!=='undefined'&&_islTr&&_lrcScope(_lrcKey(_islTr));
    const next=_lrcWaiting.has(playing)?playing:_lrcWaiting.keys().next().value;
    if(next===undefined)_lrcBusy--;
    else{const resume=_lrcWaiting.get(next);_lrcWaiting.delete(next);resume();}
  }
}
const _lrcNorm=s=>_lrcClean(s).replace(/ё/g,'е')||String(s||'').normalize('NFKC').toLowerCase().trim();
const _lrcArtists=s=>String(s||'').split(/\s*(?:[,;&/]|\bfeat\.?|\bft\.?|\bx\b|(?<!\S)и(?!\S))\s*/i).map(_lrcNorm).filter(Boolean);
function _lrcMatch(x,tr,title,artists){
  if(!x||!(x.syncedLyrics||x.plainLyrics))return null;
  const name=_lrcSim(_lrcNorm(x.trackName||x.name),title);
  if(name<.62)return null;
  const by=_lrcArtists(x.artistName);
  const artist=artists.length?Math.max(0,...artists.flatMap(a=>by.map(b=>_lrcSim(a,b)))):1;
  if(artist<.55)return null;
  const delta=tr.dur>35&&x.duration>0?Math.abs(tr.dur-x.duration):0;
  const parts=_lrcParts(x);
  if(!parts.lines.length&&!parts.plain)return null;
  const version=s=>(String(s||'').toLowerCase().match(/\b(?:remix|sped[ -]?up|slowed|live|acoustic|instrumental)\b/)||[''])[0];
  const different=version(tr.title)!==version(x.trackName||x.name);
  const timed=parts.lines.length>0;
  const score=.65*name+.35*artist-Math.min(.30,delta*.008)-(different ? .18 : 0)+(parts.full ? .12 : timed ? .02 : 0);
  if(score<.72)return null;
  return {x,score,confident:parts.full&&name>=.94&&artist>=.9&&delta<=5&&!different};
}
// Обычный точный ответ требует одного запроса. Для медленного ответа запускаем
// запасной вариант с небольшой задержкой. Устаревший запрос отменяем.
async function _lrcSearch(tr,k,key){
  if(navigator.onLine===false)throw new Error('Нет сети для поиска текста');
  if(_lrcCooldown>Date.now())throw new Error('Поиск текста временно занят');
  const artists=_lrcArtists(tr.artist),artist=artists[0]||'',E=encodeURIComponent;
  let title=_lrcNorm(tr.title);
  if(artist&&title.startsWith(artist+' '))title=title.slice(artist.length+1).trim();
  if(!title)return null;
  const queries=['track_name='+E(title)+(artist?'&artist_name='+E(artist):''),
    ...new Set([artist&&'q='+E(artist+' '+title),'q='+E(title)].filter(Boolean))];
  const pending=new Map();
  let best=null,failed=false,attempt=0;
  function launch(q){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),3500);
    const task=(async()=>{
      try{
        const r=await fetch('https://lrclib.net/api/search?'+q,{signal:c.signal,referrerPolicy:'no-referrer'});
        if(r.status===429){
          const seconds=Number(r.headers?.get('Retry-After'))||60;
          _lrcCooldown=Date.now()+1000*Math.max(1,Math.min(seconds,3600));
        }
        if(!r.ok)throw Error('HTTP '+r.status);
        const data=await r.json();if(!Array.isArray(data))throw Error('Неверный ответ');
        return {c,data};
      }catch(e){return {c,error:true};}
      finally{clearTimeout(timer);}
    })();
    pending.set(c,task);attempt++;
  }
  let timer;
  try{
    launch(queries.shift());
    while(pending.size){
      const tasks=[...pending.values()];
      if(queries.length&&pending.size===1&&attempt===1){
        tasks.push(new Promise(res=>{timer=setTimeout(()=>res(null),320);}));
      }
      const result=await Promise.race(tasks);clearTimeout(timer);
      if(!result){launch(queries.shift());continue;}
      pending.delete(result.c);
      if(result.error)failed=true;
      for(const row of result.data||[]){
        const hit=_lrcMatch(row,tr,title,artists);
        if(hit&&(!best||hit.score>best.score))best=hit;
      }
      if(best?.confident||_lrcCooldown>Date.now())break;
      if(!pending.size&&queries.length&&(!failed||attempt<2))launch(queries.shift());
    }
  }finally{clearTimeout(timer);for(const c of pending.keys())c.abort();}
  if(_lrcScope(k)!==key)throw Error('Сменился аккаунт');
  const newer=typeof _lrcPeek==='function'&&_lrcPeek(k);
  if(newer)return newer;
  if(!best&&failed)throw new Error('Не удалось подключиться к поиску текста');
  if(!best)return null;
  const x=best.x,parts=_lrcParts(x);
  const value={syncedLyrics:parts.lines.length?x.syncedLyrics:'',plainLyrics:parts.plain,duration:x.duration||0};
  _lrcParsed.set(value,parts);
  // Сразу доступен в памяти. Запись в IndexedDB и синхронизация идут отдельно.
  _lrcPut(k,value).catch(()=>{});
  return value;
}
async function _pxLyrics(tr){
  if(!tr)return;
  _pxKaraClose(true);
  const w=document.createElement('div');w.id='pxKara';w.className='px-kara';
  w.innerHTML=`<div class="px-kara-bg"${tr.cover?` style="background-image:url('${esc(tr.cover)}')"`:''}></div>
    <div class="px-kara-hd">${tr.cover?`<img src="${esc(tr.cover)}" alt="">`:''}<div class="px-kara-tt"><b>${esc(tr.title)}</b><span>${esc(tr.artist)}</span></div>
      <button class="px-kara-x" onclick="_pxKaraClose()" title="Закрыть"><svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button></div>
    <div class="px-kara-main">${tr.cover?`<img class="px-kara-art" src="${esc(tr.cover)}" alt="">`:''}<div class="px-kara-body" id="pxKaraBody" onwheel="_kr&&(_kr.userT=Date.now())" ontouchmove="_kr&&(_kr.userT=Date.now())"><div class="px-kara-msg">Ищем текст…</div></div></div>
    <div class="px-kara-bar">
      <div class="px-kara-ctl">
        <button onclick="_pxKaraStep(-1)" title="Прошлый трек"><svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg></button>
        <button class="px-kara-pp" id="pxKaraPP" onclick="_pxKaraToggle()"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button>
        <button onclick="_pxKaraStep(1)" title="Следующий трек"><svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg></button>
      </div>
      <div class="px-kara-prog"><span id="pxKaraT">0:00</span><input type="range" id="pxKaraR" min="0" max="1000" value="0" oninput="_pxKaraScrub(this.value)"><span id="pxKaraD">0:00</span></div>
      <div class="px-kara-note" id="pxKaraNote"></div>
    </div>`;
  document.body.appendChild(w);requestAnimationFrame(()=>w.classList.add('show'));
  document.addEventListener('keydown',_pxKaraKey);
  const full=tr.src==='file';
  _kr={tr,lines:[],synced:false,raf:0,idx:-2,full};
  _kr.key='sl_kofs_'+(tr.dz||tr.id);
  try{const v=localStorage.getItem(_kr.key);_kr.off=full||v==null?null:+v;}catch(e){_kr.off=null;}
  $('pxKaraNote').textContent=full?'':(_kr.off!=null?'Отрывок подстроен под текст · нажми строку, чтобы поправить':'Отрывок: нажми строку, которая сейчас звучит, — текст подстроится');
  try{
    // «Kai Angel, 9mice» в тегах → ищем и по первому исполнителю; из версий берём ближайшую по длине
    const hit=_lrcPeek(_lrcKey(tr))||await _lrcFind(tr);
    if(!_kr||_kr.tr!==tr||w!==$('pxKara'))return;
    const body=$('pxKaraBody');if(!body)return;
    if(!hit){body.innerHTML='<div class="px-kara-msg">Текст не найден</div>';}
    else if(_lrcParts(hit).lines.length){
      _kr.lines=_lrcParts(hit).lines;_kr.synced=full||_kr.off!=null;
      body.innerHTML='<div class="px-kara-pad"></div>'+_kr.lines.map((l,i)=>`<div class="px-kl${l.text?'':' gap'}" data-i="${i}" onclick="_pxKaraLine(${i})">${l.text?esc(l.text):'♪'}</div>`).join('')+'<div class="px-kara-pad"></div>';
    }else{
      body.innerHTML='<div class="px-kara-pad s"></div>'+String(hit.plainLyrics).split('\n').map(l=>`<div class="px-kl plain">${esc(l)||'&nbsp;'}</div>`).join('')+'<div class="px-kara-pad s"></div>';
    }
  }catch(e){if(!_kr||_kr.tr!==tr)return;const b=$('pxKaraBody');if(b)b.innerHTML='<div class="px-kara-msg">Не удалось загрузить текст<br><button type="button" onclick="_pxLyrics(_kr.tr)">Повторить</button></div>';}
  _kr.raf=requestAnimationFrame(_pxKaraTick);
}
function _pxKaraAudioIs(){return _kr&&_pxAudio&&String(_pxAudioId)===String(_kr.tr.id);}
function _pxKaraTick(){
  if(!_kr)return;
  const a=_pxKaraAudioIs()?_pxAudio:null;
  if(a&&!a.paused&&_kr.synced)_kr.raf=requestAnimationFrame(_pxKaraTick);
  else _kr.timer=setTimeout(_pxKaraTick,160);
  const t=a?a.currentTime:0,d=a&&isFinite(a.duration)?a.duration:(_kr.tr.dur||0);
  const pp=$('pxKaraPP');if(pp){const on=a&&!a.paused;if(pp.dataset.on!==String(!!on)){pp.dataset.on=String(!!on);pp.innerHTML=on?'<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';}}
  const pos=d?Math.round(t/d*1000):0;
  if(_kr.pos!==pos){const r=$('pxKaraR');if(r&&!r.matches(':active')){r.value=pos;_kr.pos=pos;}}
  if(_kr.second!==Math.floor(t)){_kr.second=Math.floor(t);$('pxKaraT').textContent=_rcFmt(t*1000);}
  if(_kr.duration!==d){_kr.duration=d;$('pxKaraD').textContent=_rcFmt(d*1000);}
  if(!_kr.synced||!_kr.lines.length)return;
  const tl=t+(_kr.full?0:(_kr.off||0));   // время в песне (у отрывка — со сдвигом)
  const body=$('pxKaraBody');if(!body)return;
  _kr.idx=_lyricFrame(body,_kr.lines,tl,_kr.idx,'.px-kl',
    !_kr.userT||Date.now()-_kr.userT>=3000,.38,false);
}
async function _pxKaraToggle(){
  if(!_kr)return;
  if(_pxKaraAudioIs()&&!_pxAudio.paused){_pxAudio.pause();return;}
  if(_pxKaraAudioIs()&&_pxAudio.paused&&_pxAudio.src){try{await _pxAudio.play();}catch(e){}return;}
  await _pxPlay(_kr.tr,null);
}
function _pxKaraStep(d){if(typeof _mm==='object'&&_mm.cur&&_kr&&String(_kr.tr.id)===String(_mm.cur.id)&&_mm.queue.length>1)_mmStep(d);else _pxKaraSeek(d*10);}
function _pxKaraSeek(ds){if(_pxKaraAudioIs()&&_kr.full){_pxAudio.currentTime=Math.max(0,_pxAudio.currentTime+ds);_kr.idx=-2;}}
function _pxKaraScrub(v){if(_pxKaraAudioIs()&&isFinite(_pxAudio.duration)){_pxAudio.currentTime=v/1000*_pxAudio.duration;_kr.idx=-2;}}
async function _pxKaraLine(i){
  if(!_kr||!_kr.lines.length)return;
  if(!_kr.full){   // отрывок: строка, на которую нажали, звучит сейчас
    if(!_pxKaraAudioIs()||!_pxAudio.src||_pxAudio.paused)await _pxPlay(_kr.tr,null);
    if(!_pxKaraAudioIs())return;
    _kr.off=_kr.lines[i].t-_pxAudio.currentTime;_kr.synced=true;_kr.idx=-2;
    try{localStorage.setItem(_kr.key,String(_kr.off.toFixed(2)));}catch(e){}
    const n=$('pxKaraNote');if(n)n.textContent='Отрывок подстроен под текст · нажми строку, чтобы поправить';
    return;
  }
  if(!_kr.synced)return;
  if(!_pxKaraAudioIs()||!_pxAudio.src)await _pxPlay(_kr.tr,null);
  if(_pxKaraAudioIs()){_pxAudio.currentTime=_kr.lines[i].t;_kr.idx=-2;if(_pxAudio.paused)try{await _pxAudio.play();}catch(e){}}
}
function _pxKaraKey(e){if(e.key==='Escape')_pxKaraClose();else if(e.key===' '&&_kr&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName||'')){e.preventDefault();_pxKaraToggle();}}
function _pxKaraClose(instant){
  document.removeEventListener('keydown',_pxKaraKey);
  if(_kr){clearTimeout(_kr.timer);cancelAnimationFrame(_kr.raf);_kr=null;}
  const w=$('pxKara');if(!w)return;
  if(instant){w.remove();return;}
  w.classList.remove('show');setTimeout(()=>w.remove(),250);
}
function _pxSheet(html){
  document.getElementById('pxSheet')?.remove();
  const w=document.createElement('div');w.id='pxSheet';w.className='px-sheet';
  w.innerHTML=`<div class="px-sheet-bd" onclick="_pxSheetClose()"></div><div class="px-sheet-card"><button class="px-sheet-x" onclick="_pxSheetClose()"><svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>${html}</div>`;
  document.body.appendChild(w);requestAnimationFrame(()=>w.classList.add('show'));
}
function _pxSheetClose(){const w=$('pxSheet');if(!w)return;w.classList.remove('show');setTimeout(()=>w.remove(),220);}

// ════════ Блоки профиля (свой и собеседника) ════════
function _pxTrackPill(tr,list,owner){
  if(!tr)return '';
  const n=Math.max((list||[]).length,_pxOf(owner).pln||0);
  const more=n>1?`<button class="px-pl-more" onclick="event.stopPropagation();_pxPlaylist('${owner}')">${n} в плейлисте</button>`:'';
  return `<div class="px-track" onclick="_pxLyrics(_pxTr('${owner}'))" title="Текст песни">
    ${tr.cover?`<img class="px-cover" src="${esc(tr.cover)}" alt="">`:'<span class="px-cover px-cover-none"></span>'}
    <div class="px-tr-t"><b>${esc(tr.title)}</b><span>${esc(tr.artist)}${_pxSrcTag(tr)}</span></div>${more}${_pxCanDl(tr)?`<button class="px-dl" title="Скачать" onclick="event.stopPropagation();_pxDownload(_pxTr('${owner}'))">${_PX_DL}</button>`:''}
    <button class="px-play" data-trplay="${esc(String(tr.id))}" onclick="event.stopPropagation();_pxPlay(_pxTr('${owner}'),this)"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button></div>`;
}
const _PX_DL='<svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>';
const _pxSrcTag=t=>t.src==='sc'?'':t.src==='file'||t.src==='au'||t.lib||(t.src==='lib'&&typeof _plMine==='function'&&_plMine(t))?'':' · отрывок';
const _pxCanDl=t=>t&&(t.src==='file'||(t.src==='au'&&t.dl));
function _pxOf(owner){return owner===myUsername?_pxPublic():(peerPX[owner]||{});}
function _pxTr(owner,i){const p=_pxOf(owner);return i==null?p.track:(p.playlist||[])[i];}
function _pxPlaylist(owner){
  const p=_pxOf(owner),pl=p.playlist||[];
  _pxSheet(`<div class="px-sh-t">Плейлист</div><div class="px-pl">${pl.map((t,i)=>`<div class="px-pl-row">
      ${t.cover?`<img src="${esc(t.cover)}" alt="">`:'<span class="px-cover-none"></span>'}
      <div class="px-tr-t" onclick="_pxLyrics(_pxTr('${owner}',${i}))"><b>${esc(t.title)}</b><span>${esc(t.artist)}${_pxSrcTag(t)}</span></div>${_pxCanDl(t)?`<button class="px-mini" title="Скачать" onclick="_pxDownload(_pxTr('${owner}',${i}))">${_PX_DL}</button>`:''}
      <button class="px-play" data-trplay="${esc(String(t.id))}" onclick="_pxPlay(_pxTr('${owner}',${i}),this)"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button></div>`).join('')}</div>`);
  _pxBtns();
}
function _pxAliasLine(p,nm){
  const a=(p.aliases||[]).filter(Boolean);if(!a.length)return '';
  return `<div class="px-aka">а также ${a.map(x=>`<span${_nmStyleAttr(nm)} onclick="event.stopPropagation();navigator.clipboard?.writeText('@${esc(x)}').then(()=>toast('Скопировано'))">@${esc(x)}</span>`).join(', ')}</div>`;
}
function _pxSocialRows(p){
  const s=(p.socials||[]).filter(Boolean);if(!s.length)return '';
  return `<div class="px-socs">${s.map(u=>{const i=_socInfo(u);return `<a class="px-soc" href="${esc(u)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">${_socIco(u)}<span class="px-soc-t"><b>${esc(i.name)}</b><span>${esc(u.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''))}</span></span></a>`;}).join('')}</div>`;
}
const _pxRegText=ts=>ts?('В SLON с '+new Date(ts).toLocaleDateString('ru',{day:'numeric',month:'short',year:'numeric'})):'';
// «Подарки» / «Публикации» (архив историй)
function _pxGiftsBlock(owner){
  return `<div class="px-gifts" data-owner="${esc(owner)}">
    <div class="px-tabs"><button class="px-tab sel" data-t="gifts" onclick="_pxTab(this)">Подарки</button><button class="px-tab" data-t="posts" onclick="_pxTab(this)">Публикации</button></div>
    <div class="px-tab-body" data-t="gifts"><div class="px-gift-grid"><i></i><i></i><i></i></div><div class="px-gift-hint">${owner===myUsername?'Здесь будут подарки, которые тебе пришлют.':'Подарков пока нет.'}</div></div>
    <div class="px-tab-body" data-t="posts" hidden><div class="px-posts" id="pxPosts_${esc(owner)}"><div class="px-gift-hint">Загрузка…</div></div></div></div>`;
}
function _pxTab(btn){
  const box=btn.closest('.px-gifts'),t=btn.dataset.t;
  box.querySelectorAll('.px-tab').forEach(b=>b.classList.toggle('sel',b===btn));
  box.querySelectorAll('.px-tab-body').forEach(b=>b.hidden=b.dataset.t!==t);
  if(t==='posts')_pxLoadPosts(box.dataset.owner);
  if(t==='wall'&&typeof _wallLoad==='function')_wallLoad(box.dataset.owner);
}
async function _pxLoadPosts(owner){
  const el=document.getElementById('pxPosts_'+owner);if(!el)return;
  if(typeof _stArchive!=='function'){el.innerHTML='<div class="px-gift-hint">Публикаций пока нет.</div>';return;}
  const list=await _stArchive(owner);
  if(!list.length){el.innerHTML='<div class="px-gift-hint">Публикаций пока нет. Истории попадают сюда через 24 часа.</div>';return;}
  el.innerHTML=list.slice().reverse().map((s,i)=>`<button class="px-post" style="background-image:url('${esc(s.thumb||'')}')" onclick="_stOpenArchive('${esc(owner)}',${list.length-1-i})"><span>${new Date(s.ts).toLocaleDateString('ru',{day:'numeric',month:'short'})}</span></button>`).join('');
}

// профиль собеседника
{const f=_ppRender;_ppRender=function(pid){
  const r=f.apply(this,arguments);
  try{
    const p=peerPX[pid]||{},nm=p.name||'';
    const n=$('peerProfName');if(n&&nm)n.innerHTML=_nmWrap(n.innerHTML,peerNames[pid]||('@'+pid),nm);
    $('peerProfHero')?.querySelector('.px-track')?.remove();
    $('peerProfStatus')?.insertAdjacentHTML('afterend',_pxTrackPill(p.track,p.playlist,pid));
    const info=$('peerProfInfo');
    if(info){
      const urow=[...info.querySelectorAll('.sp-row')].find(x=>x.querySelector('.sp-row-sub')?.textContent==='Юзернейм');
      if(urow){const t=urow.querySelector('.sp-row-title');if(t&&nm)t.innerHTML=`<span${_nmStyleAttr(nm)}>${t.innerHTML}</span>`;urow.querySelector('.sp-row-txt')?.insertAdjacentHTML('beforeend',_pxAliasLine(p,nm));}
      const cards=info.querySelectorAll(':scope > .sp-card');
      const last=cards[cards.length-1];
      const extra=_pxSocialRows(p)+(p.reg?`<div class="px-reg">${_ico('chat')} ${_pxRegText(p.reg)}</div>`:'');
      (last||info).insertAdjacentHTML('beforebegin',(extra?`<div class="sp-card sp-pad px-card">${extra}</div>`:'')+_pxGiftsBlock(pid));
    }
    _pxBtns();
  }catch(e){console.warn('[px] pp',e);}
  return r;
};}
// свой профиль (шапка настроек)
{const f=_spRender;_spRender=function(){
  const r=f.apply(this,arguments);
  try{
    const p=_pxPublic(),nm=p.name||'';
    const n=$('spName');if(n&&nm)n.innerHTML=_nmWrap(n.innerHTML,typeof _myFullName==='function'&&_myFullName().trim()||myNick||('@'+myUsername),nm);
    $('spHero')?.querySelector('.px-track')?.remove();
    $('spStatus')?.insertAdjacentHTML('afterend',_pxTrackPill(p.track,p.playlist,myUsername));
    const body=$('spBody');
    if(body&&!body.querySelector('.px-card')){
      const extra=_pxAliasLine(p,nm)+_pxSocialRows(p)+(p.reg?`<div class="px-reg">${_ico('chat')} ${_pxRegText(p.reg)}</div>`:'');
      const first=body.querySelector('.sp-card');
      if(extra&&first)first.insertAdjacentHTML('afterend',`<div class="sp-card sp-pad px-card">${extra}</div>`);
      const logout=[...body.querySelectorAll('.sp-card')].find(c=>c.querySelector('.sp-row-danger'));
      (logout||body.lastElementChild)?.insertAdjacentHTML('beforebegin',_pxGiftsBlock(myUsername));
    }
    _pxBtns();
  }catch(e){console.warn('[px] sp',e);}
  return r;
};}

// ════════ Редактирование — в «Кастомизации профиля» ════════
let _pxDraft=null;
function _pxBeginDraft(){
  const p=_pxMe();
  // Для визуальной примерки не копируем библиотеку и обложки треков.
  _pxDraft={name:p.name||null,socials:[...(p.socials||[])],aliases:[...(p.aliases||[])]};
}
function _pxBeginMusic(){
  if(!_pxDraft||_pxDraft.playlist)return;
  const p=_pxMe();
  _pxDraft.playlist=(p.playlist||[]).map(t=>({...t}));
  _pxDraft.track=_pxDraft.playlist[0]||null;
  _pxDraft.fileIds=_pxDraft.playlist.filter(t=>t.src==='file').map(t=>t.id);
}
function _pxApplyEdit(rename){
  const d=_pxDraft;if(!d||!(rename||d.musicChanged||d.socialsChanged))return;
  const p=_pxMe();
  if(rename)p.name=d.name||null;
  if(d.socialsChanged)p.socials=d.socials||[];
  if(d.musicChanged){
    // Удалить можно лишь файл, который пользователь видел в начале правки.
    const after=new Set((d.playlist||[]).filter(t=>t.src==='file').map(t=>t.id));
    for(const id of d.fileIds||[])if(!after.has(id))api('/pmusic/delete',{id}).catch(()=>{});
    p.track=d.track||null;p.playlist=d.playlist||[];
  }
  _pxSave(false);
  if(d.musicChanged&&typeof _plPush==='function')_plPush();
}
function _pxDirty(field='musicChanged'){
  if(!_pxDraft)return;
  _pxDraft[field]=true;
  $('custSave')?.classList.add('show');
}
function _pxEditHtml(){
  return ''+_spSec('Музыка в профиле')+`<div class="sp-card sp-pad"><div id="pxMusic"></div>
      <div class="px-src-btns"><button class="lm-btn primary" onclick="_pxPickFile()">Загрузить свой трек</button></div>
      <div class="px-up-st" id="pxUpSt" style="display:none"></div>
      <div class="px-search"><input class="lm-inp" id="pxQ" placeholder="Найти песню или исполнителя" oninput="_pxSearchSoon()"><div class="px-res" id="pxRes"></div></div></div>`
    +_spHint('Свои файлы добавляются в «Мою музыку» без ограничения по числу — ты слышишь их целиком. В поиске — 30-секундные отрывки из каталога. Первая песня видна в профиле с обложкой, остальные — в плейлисте (до 10).')
    +_spSec('Ссылки')+`<div class="sp-card sp-pad"><div id="pxSocEd"></div>
      <div class="px-add"><input class="lm-inp" id="pxSocIn" placeholder="t.me/… · vk.com/… · tiktok.com/@…" onkeydown="if(event.key==='Enter')_pxSocAdd()"><button class="lm-btn primary" onclick="_pxSocAdd()">Добавить</button></div></div>`
    +_spHint('Значок соцсети определится сам. Без Premium — до 3 ссылок, с Premium — до 8.')
    +_spSec('Дополнительные юзернеймы')+`<div class="sp-card sp-pad"><div id="pxAlEd"></div>
      <div class="px-add"><input class="lm-inp" id="pxAlIn" placeholder="новый_юзернейм" autocapitalize="none" onkeydown="if(event.key==='Enter')_pxAlAdd()"><button class="lm-btn primary" onclick="_pxAlAdd()">Добавить</button></div></div>`
    +_spHint('По ним тебя тоже найдут — в профиле они показаны как «а также @…». Без Premium — 1, с SLON Premium — до 5. Сохраняются сразу.');
}
function _pxEditPaint(){
  const d=_pxDraft;if(!d)return;
  const m=$('pxMusic'),pl=d.playlist||[];
  if(m)m.innerHTML=pl.length?`<div class="px-pl">${pl.map((t,i)=>`<div class="px-pl-row${i===0?' main':''}">
      ${t.cover?`<img src="${esc(t.cover)}" alt="">`:'<span class="px-cover-none"></span>'}
      <div class="px-tr-t"><b>${esc(t.title)}</b><span>${i===0?'В профиле · ':''}${esc(t.artist)}${t.src==='file'||t.lib?' · свой файл':t.src==='au'?' · целиком':_pxSrcTag(t)}${t.start?' · с '+_rcFmt(t.start*1000):''}</span></div>
      ${(t.src==='file'||t.src==='au')?`<button class="px-mini" title="С какого места играть" onclick="_pxSegOpen(${i})"><svg viewBox="0 0 24 24"><path d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.96 8.96 0 0 0 12 4a9 9 0 1 0 9 9c0-2.12-.74-4.07-1.97-5.61zM12 20a7 7 0 1 1 0-14 7 7 0 0 1 0 14z"/></svg></button>`:''}${i?`<button class="px-mini" title="Сделать главной" onclick="_pxMain(${i})"><svg viewBox="0 0 24 24"><path d="M12 17.3 18.2 21l-1.6-7 5.4-4.7-7.2-.6L12 2 9.2 8.7l-7.2.6 5.4 4.7-1.6 7z"/></svg></button>`:''}
      <button class="px-mini" title="Убрать" onclick="_pxDel(${i})"><svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button></div>`).join('')}</div>`
    :'<div class="px-empty">Песни пока нет — найди её ниже.</div>';
  const se=$('pxSocEd');
  if(se)se.innerHTML=(d.socials||[]).map((u,i)=>`<div class="px-ed-row">${_socIco(u)}<span>${esc(u.replace(/^https?:\/\//,''))}</span><button class="px-mini" onclick="_pxSocDel(${i})"><svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button></div>`).join('');
  const ae=$('pxAlEd'),al=_pxMe().aliases||[];
  if(ae)ae.innerHTML=`<div class="px-ed-row main"><b>@${esc(myUsername)}</b><span>основной</span></div>`+al.map((a,i)=>`<div class="px-ed-row"><b>@${esc(a)}</b><span></span><button class="px-mini" onclick="_pxAlDel(${i})"><svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button></div>`).join('');
}
let _pxQT=0;
function _pxSearchSoon(){clearTimeout(_pxQT);_pxQT=setTimeout(_pxSearch,350);}
let _pxRes=[];
async function _pxSearch(){
  const q=($('pxQ')?.value||'').trim(),box=$('pxRes');if(!box)return;
  if(q.length<2){box.innerHTML='';return;}
  box.innerHTML='<div class="px-empty">Ищем…</div>';
  try{
    const [au,dz]=await Promise.allSettled([AU_ON?_auSearch(q):Promise.resolve([]),_dzSearch(q)]);
    const A=au.status==='fulfilled'?au.value:[],D=dz.status==='fulfilled'?dz.value:[];
    _pxRes=[...A,...D];
    if(!_pxRes.length&&au.status==='rejected'&&dz.status==='rejected')throw new Error('Каталоги не отвечают');
    box.innerHTML=_pxRes.length?_pxRes.map((t,i)=>(i===0&&A.length?'<div class="px-res-h">Целиком</div>':'')+(i===A.length&&D.length?'<div class="px-res-h">Отрывки 30 секунд</div>':'')+`<div class="px-pl-row" onclick="_pxAdd(${i})">
        ${t.cover?`<img src="${esc(t.cover)}" alt="">`:'<span class="px-cover-none"></span>'}
        <div class="px-tr-t"><b>${esc(t.title)}</b><span>${esc(t.artist)}${t.dur?' · '+_rcFmt(t.dur*1000):''}</span></div>
        <button class="px-play" data-trplay="${t.id}" onclick="event.stopPropagation();_pxPlay(_pxRes[${i}],this)"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button></div>`).join(''):'<div class="px-empty">Ничего не нашли</div>';
    _pxBtns();
  }catch(e){box.innerHTML=`<div class="px-empty">${esc(e.message)}</div>`;}
}
function _pxAdd(i){
  const t=_pxRes[i];if(!t)return;
  const pl=_pxDraft.playlist=(_pxDraft.playlist||[]).filter(x=>x.id!==t.id);
  pl.push(t);_pxDraft.track=pl[0];
  _pxEditPaint();_pxDirty();toast(pl.length===1?'Песня в профиле':'Добавлено в плейлист');
}
function _pxMain(i){const pl=_pxDraft.playlist;const [t]=pl.splice(i,1);pl.unshift(t);_pxDraft.track=pl[0];_pxEditPaint();_pxDirty();}
function _pxDel(i){const pl=_pxDraft.playlist;pl.splice(i,1);_pxDraft.track=pl[0]||null;_pxEditPaint();_pxDirty();}
function _pxSocAdd(){
  const u=_socNorm($('pxSocIn')?.value);if(!u){toast('Вставь ссылку');return;}
  const s=_pxDraft.socials=_pxDraft.socials||[];
  if(s.length>=_pxLimitSocials()){toast(myPremium?'Не больше 8 ссылок':'Без Premium — до 3 ссылок');return;}
  if(!s.includes(u))s.push(u);$('pxSocIn').value='';_pxEditPaint();_pxDirty('socialsChanged');
}
function _pxSocDel(i){_pxDraft.socials.splice(i,1);_pxEditPaint();_pxDirty('socialsChanged');}
// доп. юзернеймы — сразу на сервер (бронь), переадресация профиля — в Firebase
async function _pxAliasesSave(list){
  const d=await api('/aliases',{aliases:list});
  const p=_pxMe();p.aliases=d.aliases||list;
  if(_pxDraft)_pxDraft.aliases=p.aliases;
  _pxSave(true);
  try{
    for(const a of p.aliases)window._fbSet?.(window._fbRef(window._fbDb,'profiles/'+a),{redirectTo:myUsername,username:myUsername,alias:true,ts:Date.now()});
    for(const a of d.removed||[])window._fbRemove?.(window._fbRef(window._fbDb,'profiles/'+a));
  }catch(e){}
  _pxEditPaint();
}
async function _pxAlAdd(){
  const a=String($('pxAlIn')?.value||'').trim().toLowerCase().replace(/^@/,'');
  if(!/^[a-z0-9_]{3,20}$/.test(a)){toast('3–20 символов: латиница, цифры и _');return;}
  const cur=_pxMe().aliases||[];
  if(cur.includes(a))return;
  if(cur.length>=_pxLimitAliases()){toast(myPremium?'Не больше 5 дополнительных юзернеймов':'Без Premium — 1 дополнительный юзернейм, с SLON Premium — до 5');return;}
  try{await _pxAliasesSave([...cur,a]);$('pxAlIn').value='';toast('@'+a+' — теперь тоже твой');}
  catch(e){toast(e.message||'Не удалось');}
}
async function _pxAlDel(i){
  const cur=(_pxMe().aliases||[]).slice();const [a]=cur.splice(i,1);
  const ok=typeof slonConfirm==='function'?await slonConfirm({title:'Убрать @'+a+'?',text:'Этот юзернейм освободится, и его сможет занять кто угодно.',buttons:[{label:'Убрать',value:true,danger:true},{label:'Отмена',value:null}]}):true;
  if(!ok)return;
  try{await _pxAliasesSave(cur);}catch(e){toast(e.message||'Не удалось');}
}

// ════════ Полные песни: свои файлы (mp3/m4a…) и SoundCloud ════════
// Свой трек: название, исполнитель и обложка берутся из тегов файла (ID3), файл лежит на нашем сервере
// постоянно (до 5 штук по 15 МБ), его можно скачать. SoundCloud — официальный встраиваемый плеер, трек целиком.
// ID3v2 USLT (обычный текст или LRC) и SYLT с миллисекундными метками.
// Повреждённый или обрезанный тег не должен ломать импорт самого файла.
function _id3Lyrics(b,id,a,z,decode){
  const enc=b[a],sync=id==='SYLT',step=enc===1||enc===2?2:1;
  if(enc>3||z-a>160000||z-a<6)return '';
  if(sync&&(b[a+4]!==2||b[a+5]>2))return '';
  let p=a+(sync?6:4);
  function terminated(){
    const start=p;
    while(p+step<=z){
      const end=p;p+=step;
      if(!b[end]&&(step===1||!b[end+1]))return decode(enc,start,end);
    }
    return null;
  }
  if(terminated()==null)return '';
  if(!sync)return decode(enc,p,z).trim();
  const lines=[];
  while(p<z&&lines.length<4000){
    const s=terminated();if(s===null||p+4>z)return '';
    const ms=b[p]*16777216+b[p+1]*65536+b[p+2]*256+b[p+3];p+=4;
    if(!s||ms>86400000)continue;
    const prev=lines[lines.length-1];
    if(prev&&ms>=prev.ms&&ms-prev.last<1400&&ms-prev.ms<6500&&!/[\r\n]/.test(s)&&!/\n$/.test(prev.s)){
      prev.s+=s;prev.last=ms;
    }else lines.push({ms,last:ms,s});
  }
  return lines.map(({ms,s})=>'['+Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3)+']'+s.trim()).join('\n');
}
async function _lrcImport(tr,tags={}){
  const k=_lrcKey(tr),syncedLyrics=tags.syncedLyrics||'',plainLyrics=tags.plainLyrics||'';
  if(syncedLyrics||plainLyrics){
    const key=_lrcScope(k),cached=await _lrcGet(k,true);
    if(key!==_lrcScope(k))return null;
    if(cached?.syncedLyrics&&!syncedLyrics)return cached;
    const value={syncedLyrics,plainLyrics,duration:tr.dur||0};
    _lrcPut(k,value).catch(()=>{});
    return value;
  }
  return _lrcFind(tr);
}
function _id3Read(buf){
  const b=new Uint8Array(buf),out={};
  if(b[0]!==0x49||b[1]!==0x44||b[2]!==0x33)return out;          // «ID3»
  const ver=b[3],ss=i=>(b[i]<<21)|(b[i+1]<<14)|(b[i+2]<<7)|b[i+3];
  const end=10+ss(6);let p=10;
  if(b[5]&0x40)p+=ver===4?ss(10):((b[10]<<24)|(b[11]<<16)|(b[12]<<8)|b[13])+4;   // расширенный заголовок
  const txt=(enc,a,z)=>{const s=b.subarray(a,z);
    try{if(enc===0)return new TextDecoder('latin1').decode(s).replace(/\0+$/,'');
      if(enc===3)return new TextDecoder('utf-8').decode(s).replace(/\0+$/,'');
      return new TextDecoder(enc===1&&!(s[0]===254&&s[1]===255)?'utf-16le':'utf-16be').decode(s).replace(/\0+$/,'');}catch(e){return '';}};
  while(p+10<=end&&p+10<=b.length){
    const id=String.fromCharCode(b[p],b[p+1],b[p+2],b[p+3]);
    const sz=ver===4?ss(p+4):((b[p+4]<<24)|(b[p+5]<<16)|(b[p+6]<<8)|b[p+7]);
    if(!/^[A-Z0-9]{4}$/.test(id)||sz<=0)break;
    const a=p+10,z=Math.min(a+sz,b.length);
    if(id==='TIT2')out.title=txt(b[a],a+1,z).trim();
    else if(id==='TPE1')out.artist=txt(b[a],a+1,z).trim();
    else if(id==='TALB')out.album=txt(b[a],a+1,z).trim();
    else if((id==='USLT'||id==='SYLT')&&a+sz<=b.length&&a+sz<=end){
      const s=_id3Lyrics(b,id,a,z,txt);
      if(s&&s.length<=40000){
        const field=id==='SYLT'||/\[\d+:\d+(?:\.\d+)?\]/.test(s)?'syncedLyrics':'plainLyrics';
        if(!out[field])out[field]=s;
      }
    }
    else if(id==='APIC'&&!out.cover){
      const enc=b[a];let i=a+1;while(i<z&&b[i])i++;const mime=new TextDecoder('latin1').decode(b.subarray(a+1,i))||'image/jpeg';
      i+=2;                                                        // 0 + тип картинки
      if(enc===1||enc===2){while(i+1<z&&(b[i]||b[i+1]))i+=2;i+=2;}else{while(i<z&&b[i])i++;i++;}
      out.cover=new Blob([b.slice(i,z)],{type:/image\//.test(mime)?mime:'image/jpeg'});
    }
    p=a+sz;
  }
  return out;
}
// обложку уменьшаем до 300px jpeg — лёгкая и быстрая
function _pxCoverJpeg(blob){
  return new Promise(res=>{
    const img=new Image(),u=URL.createObjectURL(blob);
    img.onload=()=>{const k=Math.min(1,300/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');
      c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(u);c.toBlob(b=>res(b),'image/jpeg',.85);};
    img.onerror=()=>{URL.revokeObjectURL(u);res(null);};img.src=u;
  });
}
function _pxDur(file){return new Promise(res=>{const a=new Audio(),u=URL.createObjectURL(file);a.preload='metadata';
  a.onloadedmetadata=()=>{const d=a.duration;URL.revokeObjectURL(u);res(isFinite(d)?Math.round(d):0);};a.onerror=()=>{URL.revokeObjectURL(u);res(0);};a.src=u;});}
function _pxPut(url,blob,onProg){
  return new Promise((res,rej)=>{const x=new XMLHttpRequest();x.open('PUT',url);
    if(blob.type)x.setRequestHeader('Content-Type',blob.type);
    x.upload.onprogress=e=>{if(e.lengthComputable&&onProg)onProg(Math.round(e.loaded/e.total*100));};
    x.onload=()=>x.status<300?res():rej(new Error('ошибка загрузки '+x.status));x.onerror=()=>rej(new Error('нет интернета'));x.send(blob);});
}
function _pxPickFile(){
  const i=document.createElement('input');i.type='file';i.accept='audio/*,.mp3,.m4a,.ogg,.flac,.wav';
  i.onchange=()=>{const f=i.files&&i.files[0];if(f)_pxUploadFile(f);};i.click();
}
async function _pxUploadFile(file){
  const pl=_pxDraft.playlist=_pxDraft.playlist||[];
  if(file.size>15*1024*1024){toast('Трек больше 15 МБ');return;}
  const st=$('pxUpSt');const say=t=>{if(st){st.textContent=t;st.style.display=t?'':'none';}};
  try{
    say('Читаем теги…');
    const tags=_id3Read(await file.slice(0,Math.min(file.size,2*1024*1024)).arrayBuffer());
    const base=file.name.replace(/\.[^.]+$/,'');const m=base.split(/\s+[-–—]\s+/);
    const title=(tags.title||(m[1]||base)).slice(0,120),artist=(tags.artist||(m[1]?m[0]:'')).slice(0,80);
    const mime=file.type||(/\.m4a$/i.test(file.name)?'audio/mp4':/\.ogg$/i.test(file.name)?'audio/ogg':'audio/mpeg');
    const d=await api('/pmusic/presign',{size:file.size,mime});
    const dur=await _pxDur(file);
    _lrcImport({title,artist,dur,album:tags.album},tags).catch(()=>{});
    await _pxPut(d.put,file.type?file:new Blob([file],{type:mime}),p=>say('Загрузка '+p+'%'));
    let cover='';
    if(tags.cover){const c=await _pxCoverJpeg(tags.cover);if(c){try{await _pxPut(d.putCover,c);cover=d.cover;}catch(e){}}}
    pl.push({src:'file',id:d.id,url:d.url,title,artist,cover,dur});_pxDraft.track=pl[0];
    say('');_pxEditPaint();_pxDirty();toast(pl.length===1?'Трек в профиле':'Трек добавлен в плейлист');
  }catch(e){say('');toast(e.message||'Не удалось загрузить');}
}
async function _pxScAdd(){
  const raw=String($('pxScIn')?.value||'').trim();
  if(!/soundcloud\.com\//i.test(raw)){toast('Вставь ссылку на трек');return;}
  const url=_socNorm(raw).split('?')[0];
  const pl=_pxDraft.playlist=_pxDraft.playlist||[];
  if(pl.length>=10){toast('В плейлисте до 10 песен');return;}
  try{
    const r=await fetch('https://soundcloud.com/oembed?format=json&url='+encodeURIComponent(url));
    if(!r.ok)throw new Error('Трек не найден или закрыт для встраивания');
    const j=await r.json();
    const artist=j.author_name||'',title=String(j.title||'').replace(new RegExp('\\s+by\\s+'+artist.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$','i'),'');
    if(pl.some(x=>x.url===url))return;
    pl.push({src:'sc',id:'sc:'+url,url,title:title.slice(0,120),artist:artist.slice(0,80),cover:j.thumbnail_url||''});_pxDraft.track=pl[0];
    $('pxScIn').value='';_pxEditPaint();_pxDirty();toast('Трек добавлен');
  }catch(e){toast(e.message||'Сервис не отвечает');}
}
// SoundCloud играет в своём официальном плеере (целиком)
let _pxSheetTr=null;
function _pxScSheet(tr){
  _pxSheetTr=tr;
  _pxSheet(`<div class="px-sh-t">${esc(tr.title)}</div><iframe class="px-sc" allow="autoplay" src="https://w.soundcloud.com/player/?url=${encodeURIComponent(tr.url)}&auto_play=true&visual=true&hide_related=true&show_comments=false"></iframe>
    <button class="lm-btn" style="margin-top:10px" onclick="_pxLyrics(_pxSheetTr)">Текст песни</button>`);
}
async function _pxDownload(tr){
  if(!_pxCanDl(tr))return;
  try{
    toast('Скачивается…');
    const b=await (await fetch(tr.src==='au'?await _auDownloadUrl(tr):tr.url)).blob();
    const a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download=((tr.artist?tr.artist+' - ':'')+tr.title).replace(/[\\/:*?"<>|]+/g,'_')+(/mp4/.test(b.type)?'.m4a':/ogg/.test(b.type)?'.ogg':'.mp3');
    document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
  }catch(e){toast('Не удалось скачать');}
}
// ════════ Audius: поиск и треки целиком (открытый API, без ключа) ════════
// Выдаются только треки, которые автор открыл для прослушивания; скачать — если автор разрешил.
const AU_APP='SLON';
// звук Audius из РФ недоступен (узлы хранения не отвечают ни с телефона, ни с нашего сервера) — поиск выключен
const AU_ON=false;
let _auHostP=null;
function _auHost(){
  if(!_auHostP)_auHostP=fetch('https://api.audius.co').then(r=>r.json()).then(d=>{const l=d.data||[];return l[Math.floor(Math.random()*l.length)]||'https://api.audius.co';}).catch(()=>{_auHostP=null;return 'https://api.audius.co';});
  return _auHostP;
}
async function _auSearch(q){
  const h=await _auHost();
  const r=await fetch(h+'/v1/tracks/search?app_name='+AU_APP+'&query='+encodeURIComponent(q));
  const j=await r.json();
  return (j.data||[]).filter(t=>t.is_streamable!==false&&!t.is_stream_gated&&!t.is_delete).slice(0,15).map(t=>({
    src:'au',id:'au:'+t.id,au:t.id,title:String(t.title||'').slice(0,120),artist:String(t.user?.name||'').slice(0,80),
    cover:t.artwork?.['480x480']||t.artwork?.['150x150']||'',dur:t.duration||0,dl:!!(t.is_downloadable&&!t.is_download_gated)}));
}
async function _auStream(tr){return (await _auHost())+'/v1/tracks/'+encodeURIComponent(tr.au)+'/stream?app_name='+AU_APP;}
async function _auDownloadUrl(tr){return (await _auHost())+'/v1/tracks/'+encodeURIComponent(tr.au)+'/download?app_name='+AU_APP;}

// ════════ Отрывок: с какого места играть трек в профиле (свои файлы и Audius) ════════
let _pxSegI=-1,_pxSegA=null;
function _pxSegOpen(i){
  const t=_pxDraft?.playlist?.[i];if(!t||!(t.src==='file'||t.src==='au'))return;
  _pxSegI=i;const dur=Math.max(1,t.dur||0),st=Math.min(t.start||0,dur-1);
  _pxSheet(`<div class="px-sh-t">С какого места играть</div>
    <div class="px-lyr-hd">${t.cover?`<img src="${esc(t.cover)}" alt="">`:''}<div><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div></div>
    <input type="range" class="px-seg" id="pxSeg" min="0" max="${dur-1}" step="1" value="${st}" oninput="_pxSegLbl()">
    <div class="px-seg-row"><span id="pxSegT">${_rcFmt(st*1000)}</span><span>${_rcFmt(dur*1000)}</span></div>
    <div class="px-src-btns"><button class="lm-btn" onclick="_pxSegTry()">Послушать отсюда</button><button class="lm-btn primary" onclick="_pxSegSave()">Сохранить</button></div>`);
}
function _pxSegLbl(){const v=+($('pxSeg')?.value||0);const e=$('pxSegT');if(e)e.textContent=_rcFmt(v*1000);}
async function _pxSegTry(){
  const t=_pxDraft?.playlist?.[_pxSegI];if(!t)return;
  try{
    if(!_pxSegA){_pxSegA=new Audio();}
    const src=t.src==='file'?t.url:await _auStream(t);
    if(_pxSegA.dataset.src!==src){_pxSegA.src=src;_pxSegA.dataset.src=src;await new Promise(r=>{_pxSegA.onloadedmetadata=r;setTimeout(r,4000);});}
    _pxSegA.currentTime=+($('pxSeg')?.value||0);await _pxSegA.play();
  }catch(e){toast('Не удалось включить');}
}
function _pxSegSave(){
  const t=_pxDraft?.playlist?.[_pxSegI];if(!t)return;
  t.start=+($('pxSeg')?.value||0)||0;_pxSegA?.pause();
  _pxSheetClose();_pxEditPaint();_pxDirty();toast('Будет играть с '+_rcFmt(t.start*1000));
}
