// Каталог содержит только описания релизов. Звук воспроизводит библиотека
// пользователя или официальный плеер, выбранный в SLON Музыке.
const _mxReleases=(()=>{
  const cache=new Map();
  const id=v=>/^\d+$/.test(String(v))&&Number(v)>0;
  const validArtist=a=>a&&id(a.id)&&typeof a.name==='string'&&a.name.trim();
  const validAlbum=a=>a&&id(a.id)&&typeof a.title==='string'&&a.title.trim();
  const year=a=>/^\d{4}/.test(a.release_date||'')?a.release_date.slice(0,4):'';
  const kind=a=>({single:'Сингл',ep:'EP',compile:'Сборник',compilation:'Сборник'})[a.record_type]||(a.nb_tracks===1?'Сингл':'Альбом');
  const join=(...s)=>s.filter(Boolean).join(' · ');
  function node(tag,cls,text){
    const e=document.createElement(tag);e.className=cls;
    if(text!=null)e.textContent=text;
    return e;
  }
  function button(cls,fn,label){
    const b=node('button',cls,label);b.type='button';b.onclick=fn;return b;
  }
  function request(path,parse){
    const old=cache.get(path);
    if(old&&Date.now()-old.at<240000)return old.value;
    const entry={at:Date.now()};
    entry.value=_dzJsonp(path).then(d=>{
      if(!d||d.error)throw Error('Нет ответа');
      return parse(d);
    }).catch(e=>{if(cache.get(path)===entry)cache.delete(path);throw e;});
    cache.set(path,entry);
    if(cache.size>45)cache.delete(cache.keys().next().value);
    return entry.value;
  }
  function artist(a){
    if(!validArtist(a))return null;
    return {id:a.id,name:a.name,picture_medium:a.picture_medium,picture_big:a.picture_big,picture_small:a.picture_small};
  }
  function album(a,by){
    if(!validAlbum(a))return null;
    const who=artist(a.artist)||by;
    if(!who)return null;
    const {id,title,cover,cover_small,cover_medium,cover_big,cover_xl,nb_tracks,record_type,release_date}=a;
    return {id,title,artist:who,cover,cover_small,cover_medium,cover_big,cover_xl,nb_tracks,record_type,release_date};
  }
  function list(path,start,convert,limit=50){
    return request(path+(path.includes('?')?'&':'?')+'limit='+limit+'&index='+start,d=>{
      if(!Array.isArray(d.data))throw Error('Нет списка');
      const end=start+d.data.length;
      return {items:d.data.map(v=>convert(v)).filter(Boolean),next:d.data.length&&(end<+d.total||d.next)?end:0};
    });
  }
  function release(a){
    return request('/album/'+a.id,d=>{
      if(!validAlbum(d)||String(d.id)!==String(a.id)||!Array.isArray(d.tracks?.data))throw Error('Нет треков');
      const full=album(d,a.artist);
      const tracks=_mxCatalogItems(d.tracks.data,full);
      if(!tracks.length)throw Error('Нет треков');
      return {full,tracks,next:d.tracks.data.length<+d.nb_tracks||d.tracks.next?d.tracks.data.length:0};
    });
  }
  function cover(item,covers,large=false){
    const isArtist=!item.title;
    const art=node('span','mxc-img'+(isArtist?' is-artist':''));
    art.innerHTML=_mxCv('');
    const a=isArtist?{cover_medium:item.picture_medium,cover_big:item.picture_big,cover_small:item.picture_small}:item;
    let urls=_mxCoverSources({album:a});
    if(large&&urls.includes(a.cover_big))urls=[a.cover_big,...urls];
    _mxPutCover(art,{title:item.title||item.name,album:item.title||'',artist:isArtist?item.name:item.artist.name,covers:urls},covers,large);
    return art;
  }
  function tile(a,covers,feature=false){
    const by=a.title?a.artist.name:'';
    const b=button(feature?'mxc-feature':'mxc-tile',()=>{
      _mxRqAdd();if(by)openAlbum(a);else openArtist(a);
    });
    const text=node('span','mxc-info');
    if(feature)text.append(node('span','mxc-type',by?join(kind(a),year(a)):'Исполнитель'));
    text.append(node('b','',a.title||a.name));
    if(by)text.append(node('span','mxc-sub',feature?join(by,a.nb_tracks&&_mxN(a.nb_tracks)):by));
    b.append(cover(a,covers),text);
    if(feature){
      const image=b.querySelector('img');if(image){image.loading='eager';image.fetchPriority='high';}
      b.append(node('i','mxc-chevron'));
    }
    return b;
  }
  function header(box,label,action){
    const h=node('div','mx-h2 mxc-heading',label);
    if(action)h.append(button('mxc-see',action,'Все'));
    box.append(h);
  }
  function grid(box,rows,covers,strip=false){
    const tray=node('div',strip?'mxc-strip':'mxc-grid');
    for(const a of rows)tray.append(tile(a,covers));
    box.append(tray);
  }
  function page(title){
    const root=_spPush(esc(title),'<div class="mm-page mxc-page"></div>',{right:_mxPushHdrBtns()});
    const box=root.querySelector('.mxc-page');
    root._onClose=()=>box.closed=true;
    return box;
  }
  function retry(box,fn){
    const b=button('mx-retry',()=>{b.remove();fn();},'Не загрузилось. Повторить');
    box.append(b);
  }
  function more(box,load){
    const b=button('mx-retry',()=>{b.remove();load();},'Показать ещё');
    box.append(b);
  }
  function hero(box,a,covers,detail){
    const h=node('div','mxc-hero');
    const art=cover(a,covers,true);
    const img=art.querySelector('img');
    if(img)img.addEventListener('load',()=>{
      if(!img.isConnected||typeof _covColor!=='function')return;
      _covColor(img.currentSrc||img.src).then(c=>{if(c&&h.isConnected)h.style.setProperty('--art',c);}).catch(()=>{});
    });
    h.append(art,node('h2','',a.title||a.name));
    if(a.artist)h.append(button('mxc-artist',()=>openArtist(a.artist),a.artist.name));
    if(detail)h.append(node('div','mxc-sub',detail));
    box.append(h);return h;
  }
  // Нумерацию и очередь берём из самого релиза. Для одной песни не подставляем
  // другую с похожим названием, а версии с разными номерами не склеиваем.
  function songs(box,tracks){
    const lib=[..._mm.list,...(_mmFam.withMe||[]).flatMap(name=>_mmFam.of[name]||[])];
    const byTitle=new Map();
    for(const t of lib){
      const k=_mxSearchKey(t.title);
      if(!byTitle.has(k))byTitle.set(k,[]);
      byTitle.get(k).push(t);
    }
    const local=tracks.map(t=>byTitle.get(_mxSearchKey(t.title))?.find(v=>_mxSameTrack(v,t)));
    const queue=local.filter(Boolean),frag=document.createDocumentFragment();
    for(const [i,t] of tracks.entries()){
      const match=local[i];
      const b=button('mxc-track mm-tr',()=>match?_mxPlayLibrary(match,queue):_mxCatalogShow(t));
      const text=node('span','mxc-info');
      text.append(node('b','',t.title),node('span','mxc-sub',t.artist));
      const dur=Math.round(t.dur)||0;
      const end=node('span','mxc-end');end.innerHTML=match?_MM_ICO.play:_mxYTIcon;
      b.setAttribute('aria-label',(i+1)+'. '+t.title+' — '+t.artist+(match?', слушать':', найти запись в YouTube'));
      b.append(node('span','mxc-num',i+1),text,node('span','mx-dz-time',dur?Math.floor(dur/60)+':'+String(dur%60).padStart(2,'0'):''),end);
      frag.append(b);
    }
    box.replaceChildren(frag);
    if(queue.length&&queue.length===tracks.length){
      box.prepend(button('mxc-listen',()=>_mxPlayLibrary(queue[0],queue),'Слушать альбом'));
    }
  }
  function openAlbum(a){
    const box=page('Альбом'),covers=_mxAlbumCovers(),owner=myUsername;
    const current=()=>box.isConnected&&!box.closed&&owner===myUsername;
    const load=async()=>{
      box.replaceChildren();hero(box,a,covers,join(kind(a),year(a),a.nb_tracks&&_mxN(a.nb_tracks)));
      box.append(node('div','px-empty','Загрузка треков…'));
      try{
        const {full,tracks,next}=await release(a);
        if(!current())return;
        const rows=tracks.slice();
        let cursor=next;
        box.replaceChildren();
        const title=hero(box,full,covers,join(kind(full),year(full),_mxN(full.nb_tracks||rows.length)));
        const content=node('div','mxc-content');box.append(content);
        const paint=()=>{
          songs(content,rows);
          if(cursor)more(content,extend);
          else{
            const minutes=Math.round(rows.reduce((n,t)=>n+(+t.dur||0),0)/60);
            title.querySelector('.mxc-sub').textContent=join(kind(full),year(full),_mxN(rows.length),minutes&&minutes+' мин');
          }
        };
        async function extend(){
          try{
            const p=await request('/album/'+a.id+'/tracks?index='+cursor+'&limit=100',d=>{
              if(!d.data?.length)throw Error('Нет страницы');
              return {tracks:_mxCatalogItems(d.data,full),end:cursor+d.data.length,more:!!d.next};
            });
            if(!current())return;
            const extra=p.tracks.filter(t=>!rows.some(x=>x.id===t.id));
            rows.push(...extra);cursor=extra.length&&(p.more||p.end<full.nb_tracks)?p.end:0;
            paint();
          }catch(e){if(current())retry(content,extend);}
        }
        paint();
      }catch(e){if(current()){box.querySelector('.px-empty')?.remove();retry(box,load);}}
    };
    load();
  }
  function releaseGrid(box,path,by){
    let cursor=0;
    const ids=new Set(),covers=_mxAlbumCovers();
    const tray=node('div','mxc-grid');
    box.append(tray);
    const load=async()=>{
      const hint=node('div','px-empty','Загрузка релизов…');box.append(hint);
      try{
        const res=await list(path,cursor,v=>album(v,by));
        if(!box.isConnected||box.closed)return;
        for(const a of res.items){
          if(ids.has(a.id))continue;
          ids.add(a.id);tray.append(tile(a,covers));
        }
        cursor=res.next;
        if(cursor)more(box,load);
        else if(!ids.size)box.append(node('div','px-empty','Релизов пока нет'));
      }catch(e){if(box.isConnected)retry(box,load);}
      finally{hint.remove();}
    };
    load();
  }
  function openArtist(a){
    const box=page('Исполнитель');
    hero(box,a,new Map(),'Исполнитель');
    const content=node('div','mxc-content');box.append(content);
    header(content,'Дискография');
    releaseGrid(content,'/artist/'+a.id+'/albums',a);
  }
  const artistLookup=q=>list('/search/artist?q='+encodeURIComponent(q),0,artist,10);
  async function localArtist(box,name){
    try{
      const data=await artistLookup(name);
      const a=data.items.find(x=>_mxSearchKey(x.name)===_mxSearchKey(name));
      if(!a||!box.isConnected)return;
      const entry=button('mxc-artist-link',()=>openArtist(a),'Вся дискография');
      entry.append(node('i','mxc-chevron'));
      box.querySelector('.mx-hero')?.append(entry);
    }catch(e){}
  }
  async function search(box,q,local){
    const key=_mxSearchKey(q);
    if(!box||key.length<2)return;
    const current=()=>box.isConnected&&q===_mxS.q.trim();
    const artists=node('div','mxc-artists'),results=node('div','mxc-albums');
    box.append(artists,results);
    const path='/search/album?q='+encodeURIComponent(q);
    const covers=_mxAlbumCovers();
    const findArtists=async()=>{
      const data=await artistLookup(q);
      if(!current())return;
      const first=data.items.find(a=>_mxSearchKey(a.name)===key)||
          data.items.find(a=>_mxSearchKey(a.name).startsWith(key+' '));
      if(first)artists.append(tile(first,new Map(),true));
    };
    const findAlbums=async()=>{
      const res=await list(path,0,v=>album(v));
      if(!current())return;
      const exact=res.items.filter(a=>kind(a)!=='Сингл'&&[a.title,a.artist.name+' '+a.title,a.title+' '+a.artist.name].some(s=>_mxSearchKey(s)===key));
      const best=exact[0];
      if(best){
        box.prepend(results);
        results.append(tile(best,covers,true));
        // Одноимённый трек может не попасть в первую страницу глобальной выдачи.
        try{
          const {tracks}=await release(best);
          if(!current())return;
          const song=tracks.find(t=>_mxSearchKey(t.title)===_mxSearchKey(best.title));
          if(song&&!local.some(v=>_mxSameTrack(v,song))){
            const row=node('div','mxc-title-track');
            _mxCatalogRows(row,[song],'',covers);results.append(row);
            box.closest('#mxRes')?.querySelectorAll('#mxDz [data-catalog-id="'+song.id+'"]').forEach(el=>el.remove());
          }
        }catch(e){}
      }
      const rest=res.items.filter(a=>a!==best);
      if(rest.length){
        const tray=node('div','mxc-related');
        header(tray,best?'Другие альбомы':'Альбомы',rest.length>8||res.next?()=>releaseGrid(page('Альбомы'),path):null);
        grid(tray,rest.slice(0,8),covers,true);
        if(best)box.closest('#mxRes')?.append(tray);
        else results.append(tray);
      }
    };
    await Promise.allSettled([findArtists(),findAlbums()]);
  }
  return {search,localArtist};
})();
