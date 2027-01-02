// MUSIC_SEARCH=1 node tests/ui-perf.cjs. Все ответы синтетические, внешний трафик блокирует ui-perf.
const assert=require('node:assert/strict'),path=require('node:path');
module.exports=async function musicSearch(page,{shot}){
  page.setDefaultTimeout(10000);
  const read=fn=>page.evaluate(fn);
  await page.route('https://cdn-images.dzcdn.net/**',route=>{
    if(route.request().url().endsWith('bad.jpg'))return route.abort();
    return route.fulfill({path:path.join(__dirname,'../icons/icon-512.png')});
  });
  await read(()=>{
    window.mockLyricCalls=[];
    const originalFetch=window.fetch;
    window.fetch=async (url,...args)=>{
      if(!String(url).startsWith('https://lrclib.net/api/'))return originalFetch(url,...args);
      const q=new URL(url).searchParams;
      const title=q.get('track_name');
      mockLyricCalls.push(title);
      if(title==='задержка')await new Promise(r=>setTimeout(r,195));
      const data={trackName:title,artistName:'Студия SLON',duration:212,
        syncedLyrics:Array.from({length:64},(_,i)=>'['+Math.floor(i/20)+':'+i%20*3+'] '+title+' строка для теста '+i).join('\n')};
      return {ok:true,json:async()=>[data]};
    };
    _hmSearch=async()=>[];
    const realApi=api;
    api=async (url,post,opt)=>{
      if(url!=='/music/youtube')return realApi(url,post,opt);
      if(post.q==='нет доступа')throw Error('offline');
      return {items:[{id:'testOnly_01',channel:'Город - Topic',title:'Ночной рейс (Live)'},{id:'testOnly_02',channel:'Студия',title:'Запись 2'}]};
    };
    window.catalogCalls=[];
    _dzJsonp=async path=>{
      if(/^\/search\/(album|artist)/.test(path))return {data:[]};
      const params=new URL('https://slon.invalid'+path).searchParams;
      const q=params.get('q');
      const album={title:'Альбом',id:111,cover_medium:'https://cdn-images.dzcdn.net/bad.jpg',cover_big:'https://cdn-images.dzcdn.net/ok.jpg'};
      if(path==='/album/111')return {...album,tracks:{data:[{id:22,title:'Трек с альбома',artist:{name:'Студия'}}]}};
      if(q==='каталог')return {data:Array.from({length:50},(_,i)=>({id:30+i+Number(params.get('index')),title:'Трек '+(i+Number(params.get('index'))),artist:{name:'Тест'},album:{}})),total:100};
      catalogCalls.push(q);
      if(q==='ошибка')throw Error('offline');
      if(q==='первый')await new Promise(r=>setTimeout(r,160));
      return {data:[{id:20,title:q,artist:{name:'Студия & SLON'},duration:126,album},
        {id:20,title:q},{id:'bad_id',title:'Пропустить'}, {id:21,title:'Ночной рейс (Live)',artist:{name:'Город'},duration:251,album}]};
    };
  });
  await page.addScriptTag({path:path.join(__dirname,'fixtures/music-page.js')});
  await read(()=>{
    _mm.qi=0;_islTr.src='file';_fpWarmQueue(_islTr);
    if(_compactUI)_dockTap('main','music');
    else{openMyProfilePanel();_spMusic();}
    _mxTab('search');
  });
  assert.equal(await read(()=>_mxUniqueTracks([{artist:'A',title:'B',dur:182},{artist:'A',title:'B',dur:212},{artist:'A',title:'B',dur:212}],[{artist:'A',title:'B',dur:180}]).length),1);
  assert(await read(()=>_mxAlbumCovers().get(_mxSearchKey('Студия SLON')+'|'+_mxSearchKey('Полярная ночь'))===_mm.list.at(-1).coverUrl));
  const q='Сигнал & Ветер';
  await page.locator('#mxQ').fill(q);
  await page.locator('.mx-dz-song').first().waitFor();
  await page.waitForFunction(()=>document.querySelectorAll('.mx-dz-song').length===3);
  assert.equal(await page.locator('.mx-dz-song').count(),3);
  await page.waitForFunction(()=>document.querySelector('.mx-dz-song img')?.naturalWidth>=16);
  assert.equal(await page.locator('.mx-dz-time').first().textContent(),'2:06');
  const brands=/spotify|deezer|soundcloud|youtube|дизер|саундклауд|спотифай/i;
  assert.doesNotMatch(await page.locator('#mxBody').innerText(),brands);
  assert.equal(await page.locator('.mx-other-results').isVisible(),false);
  assert.equal(await page.locator('#mxBody .mx-out').count(),0);
  await page.waitForTimeout(420);
  await shot(page,'catalog');
  await page.locator('.mx-source-more').click();
  assert.doesNotMatch(await page.locator('#pxSheet').innerText(),brands);
  assert.equal(await page.locator('.mx-video-row').count(),2);
  assert.equal(await page.locator('#pxSheet a').count(),0);
  await read(()=>_pxSheetClose());
  await page.waitForTimeout(260);
  await page.locator('.mx-dz-song').nth(1).click();
  await page.waitForTimeout(370);
  assert.equal(await page.locator('#mxVideoFrame').count(),1);
  assert.match(await page.locator('#mxVideoFrame').getAttribute('src'),/^https:\/\/www\.youtube\.com\/embed\/testOnly_01\?/);
  const rect=await page.locator('#mxVideoFrame').boundingBox();
  assert(rect.width>=200&&rect.height>=200);
  await read(()=>_mxStopEmbed());
  await page.waitForTimeout(320);
  await read(async()=>{
    _mxS.q='каталог';await _mxSearchRun();
  });
  assert.equal(await page.locator('.mx-dz-song').count(),50);
  await page.locator('#mxDz .mx-retry').evaluate(b=>b.click());
  await page.waitForFunction(()=>document.querySelectorAll('.mx-dz-song').length===100);
  await read(async()=>{
    _mxS.q='https://music.youtube.com/watch?v=testOnly_02&list=testPlaylist';
    await _mxSearchRun();
  });
  await page.locator('.mx-video-link').click();
  assert.match(await page.locator('#mxVideoFrame').getAttribute('src'),/embed\/testOnly_02\?/);
  await read(()=>_mxStopEmbed());
  await page.waitForTimeout(330);
  const bridge=await read(async()=>{
    const oldEnabled=_mm.videoSearch,calls=[];
    const prior=Object.getOwnPropertyDescriptor(window,'webkit');
    Object.defineProperty(window,'webkit',{configurable:true,value:{messageHandlers:{slonMusic:{postMessage(q){calls.push(q);return Promise.resolve(true);}}}}});
    try{
      _mm.videoSearch=false;
      await _mxCatalogShow({artist:'Артист',title:'Трек для поиска'});
      _mm.videoSearch=true;
      await _mxCatalogShow({artist:'Студия',title:'Запись 2'});
      return [calls,document.getElementById('mxVideoFrame')?.getAttribute('src')];
    }finally{
      if(prior)Object.defineProperty(window,'webkit',prior);
      else delete window.webkit;
      _mm.videoSearch=oldEnabled;
      _mxStopEmbed();
    }
  });
  assert.deepEqual(bridge[0],['Артист Трек для поиска']);
  assert.match(bridge[1],/embed\/testOnly_02\?/);
  await page.waitForTimeout(300);
  const playback=await read(async()=>{
    const old=_mmPlay,q=_mxS.q,played=[];
    _mmPlay=(id,queue)=>played.push([id,queue]);
    _mmFam.withMe=['test_friend'];
    _mmFam.of.test_friend=[{friend:'test_friend',title:'Другая запись',artist:'Автор',id:'f_demo'}];
    for(_mxS.q of ['SLON северное','запись автор']){
      await _mxSearchRun();
      document.querySelector('[data-library-item]')?.click();
    }
    _mmFam.withMe=[];_mmFam.of={};_mxS.q=q;_mmPlay=old;
    return played;
  });
  assert.deepEqual(playback,[['demo0',['demo0']],['f_demo',['f_demo']]]);
  await read(async()=>{
    _mxS.q='нет доступа';
    await _mxCatalogShow();
  });
  await page.locator('.mx-v-form input').fill('https://youtu.be/testOnly_02');
  await page.locator('.mx-v-form button').click();
  assert.equal(await page.locator('#pxSheet a').count(),0);
  await read(()=>_mxStopEmbed());
  await page.waitForTimeout(290);
  await read(async()=>{
    _mxS.q='первый';const first=_mxSearchRun();
    _mxS.q='второй';await Promise.all([_mxSearchRun(),_mxSearchRun(),first]);
  });
  assert.equal(await page.locator('.mx-dz-song b').first().textContent(),'второй');
  assert.equal(await read(()=>catalogCalls.filter(q=>q==='второй').length),1);
  await read(async()=>{_mxS.q='ошибка';await _mxSearchRun();});
  assert.equal(await page.locator('.mx-retry').count(),1);
  await read(async()=>{
    _mxS.q='Тест "<strong> & пробел';await _mxSearchRun();
    _mxTab('home');_mxTab('search');
  });
  assert.equal(await page.locator('#mxQ').inputValue(),'Тест "<strong> & пробел');
  assert.equal(await page.locator('#mxRes strong').count(),0);
  await page.waitForFunction(()=>_fpReady.size>=2);
  const outcome=await read(async()=>{
    const initial=mockLyricCalls.slice();
    const before=_lrcGet;let gets=0;
    _lrcGet=(...args)=>{gets++;return before(...args);};
    _fpOpen();
    const t=performance.now();_fpLyToggle();
    const ms=performance.now()-t;
    const early=$('fpLy').querySelector('.cur')?.textContent;
    _mm.qi=1;_mm.cur=_mmTr(_mm.list[1]);_islTr=_mm.cur;_pxAudioId=_islTr.id;
    _fpPaint();
    const next=$('fpLy').querySelector('.cur')?.textContent;
    _lrcGet=before;
    return {initial,ms,early,next,gets,current:mockLyricCalls.slice()};
  });
  assert.equal(outcome.initial.filter(x=>x==='на полюсе').length,1);
  assert.equal(outcome.initial.filter(x=>x==='северное сияние').length,1);
  assert.equal(outcome.early,'северное сияние строка для теста 27');
  assert.equal(outcome.next,'на полюсе строка для теста 27');
  assert.deepEqual(outcome.initial,outcome.current);assert.equal(outcome.gets,0);
  await read(async()=>{
    _islTr={..._islTr,id:'slow',title:'Задержка'};_fpPaint();
    await new Promise(r=>setTimeout(r,30));
    _islTr=_mmTr(_mm.list[0]);_fpPaint();
    await new Promise(r=>setTimeout(r,255));
  });
  assert.equal(await read(()=>$('fpLy').querySelector('.cur')?.textContent),outcome.early);
  const stored=await read(async()=>{
    const key=_lrcKey(_islTr);
    _lrcHot.clear();
    const found=await _lrcGet(key,true);
    return found?.syncedLyrics.includes('северное сияние');
  });
  assert.equal(stored,true);
  console.log('OK: sources, search races, queue, first frame, IndexedDB; 64 lines, no reads on toggle; toggle ms',outcome.ms.toFixed(2));
};
