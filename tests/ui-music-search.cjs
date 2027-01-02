// MUSIC_SEARCH=1 node tests/ui-perf.cjs. Все ответы синтетические, внешний трафик блокирует ui-perf.
const assert=require('node:assert/strict'),path=require('node:path');
module.exports=async function musicSearch(page,{shot}){
  page.setDefaultTimeout(5000);
  const read=fn=>page.evaluate(fn);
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
    window.catalogCalls=[];
    _dzJsonp=async path=>{
      const q=new URL('https://slon.invalid'+path).searchParams.get('q');
      catalogCalls.push(q);
      if(q==='ошибка')throw Error('offline');
      if(q==='первый')await new Promise(r=>setTimeout(r,160));
      return {data:[{id:20,title:q,artist:{name:'Студия & SLON'},duration:126,album:{title:'Тестовый альбом'}},
        {id:20,title:q},{id:'bad_id',title:'Пропустить'}, {id:21,title:'Ночной рейс (Live)',artist:{name:'Город'},duration:251}]};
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
  const q='Сигнал & Ветер';
  await page.locator('#mxQ').fill(q);
  await page.locator('.mx-dz-song').first().waitFor();
  assert.equal(await page.locator('.mx-dz-song').count(),2);
  assert.equal(await page.locator('.mx-dz-time').first().textContent(),'2:06');
  const brands=/spotify|deezer|soundcloud|youtube|дизер|саундклауд|спотифай/i;
  assert.doesNotMatch(await page.locator('#mxBody').innerText(),brands);
  assert.equal(await page.locator('.mx-other-results').isVisible(),false);
  assert.equal(await page.locator('#mxBody .mx-out').count(),0);
  await page.waitForTimeout(420);
  await shot(page,'catalog');
  await page.locator('.mx-source-more').click();
  assert.doesNotMatch(await page.locator('#pxSheet').innerText(),brands);
  const links=await page.locator('.mx-sources a').evaluateAll(nodes=>nodes.map(el=>[new URL(el.href).hostname,el.target,el.rel,decodeURIComponent(el.href)]));
  assert.deepEqual(links.map(l=>l[0]),['www.deezer.com','open.spotify.com','soundcloud.com','www.youtube.com']);
  assert(links.every(l=>l[1]==='_blank'&&l[2].includes('noopener')&&l[3].endsWith(q)));
  await read(()=>_pxSheetClose());
  await page.waitForTimeout(260);
  await page.locator('.mx-dz-song').first().click();
  await page.waitForTimeout(370);
  const detail=await page.locator('.mx-source-sheet a').evaluateAll(nodes=>nodes.map(el=>decodeURIComponent(el.href)));
  assert.doesNotMatch(await page.locator('#pxSheet').innerText(),brands);
  assert.equal(await page.locator('.mx-source-sheet a[aria-label] svg').count(),4);
  assert.equal(detail[0],'https://www.deezer.com/track/20');
  assert(detail.slice(1).every(u=>u.endsWith('Студия & SLON '+q)));
  assert(await read(()=>[$('mxRes'),document.querySelector('.px-sheet-card')].every(x=>x.scrollWidth<=x.clientWidth+1)));
  await shot(page,'sources');
  await read(()=>_pxSheetClose());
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
